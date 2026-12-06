/**
 * 批量同步全库 1-to-1 官方链接到 data/links.json（两阶段轮询 + 并发 + 断点续传，自动遵守上游限流）
 * 阶段 1：通过 /api/find 按关键词分轮扫描（每轮每词 10 页，每次返回 20 条链接，优先覆盖高频与高相关性条目）
 * 阶段 2：对阶段 1 未覆盖的剩余条目，按 /api/item/:id 逐条补齐，并顺带补充 items_cache.json
 *
 * 用法：
 *   npm run sync:links                     # 全自动持续抓取并按限流等待，直到全部补齐
 *   node scripts/sync-links.mjs --batch    # 抓取当前时间窗配额后立即保存并退出
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const UPSTREAM = 'https://drug-regulation-portal.app.workbuddy.host';
const SHARECODE = 'MRZG2WXXKZ';
const BATCH_MODE = process.argv.includes('--batch');
const PHASE2_ONLY = process.argv.includes('--phase2');
const CONCURRENCY = 5;
const PAGES_PER_ROUND = 50;

const cat = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'catalog.json'), 'utf8'));
const linksPath = path.join(DATA_DIR, 'links.json');
const cachePath = path.join(DATA_DIR, 'items_cache.json');
const statePath = path.join(__dirname, '.sync_state.json');

const links = fs.existsSync(linksPath) ? JSON.parse(fs.readFileSync(linksPath, 'utf8')) : {};
const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};
const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : { donePages: {} };

const validIds = new Set();
for (const s of cat) {
  for (const it of s.items) validIds.add(it.i);
}

// 启动时先从 items_cache 补录可能已缓存的链接
for (const [id, detail] of Object.entries(cache)) {
  if (validIds.has(id) && detail && typeof detail.link === 'string' && detail.link && !links[id]) {
    links[id] = detail.link;
  }
}

const KEYWORDS = [
  '指导原则',
  '公告',
  '化妆品',
  '参比制剂',
  '通告',
  '通知',
  '规定',
  '办法',
  '审评',
  '意见',
  '注册',
  '临床',
  '麻醉',
  '进口',
  '疫苗',
  '生物制品',
  '化学',
  '质量',
  '标准',
  '检验',
  '生产',
  '目录',
  '批复',
  '条例',
  '药典',
  '核查',
  '备案',
  '不良反应',
  '一致性',
  '原料药',
  '医保',
];

async function getToken() {
  const r = await fetch(`${UPSTREAM}/?sharecode=${SHARECODE}`);
  const html = await r.text();
  return html.match(/window\.__API_TOKEN__="([^"]+)"/)?.[1] || '';
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function saveAll() {
  fs.writeFileSync(linksPath, JSON.stringify(links));
  fs.writeFileSync(cachePath, JSON.stringify(cache));
  fs.writeFileSync(statePath, JSON.stringify(state));
}

let rateLimitedPause = null;
let minRemainingSeen = 999;
let batchQuotaExhausted = false;

async function fetchWithRetry(url, getTk, setTk) {
  while (true) {
    if (rateLimitedPause) await rateLimitedPause;
    if (BATCH_MODE && batchQuotaExhausted) return null;

    const r = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'X-Api-Token': getTk(),
        Referer: `${UPSTREAM}/?sharecode=${SHARECODE}`,
      },
    });
    if (r.status === 403) {
      setTk(await getToken());
      continue;
    }
    const remHeader = r.headers.get('x-ratelimit-remaining');
    if (remHeader !== null) {
      const rem = Number(remHeader);
      if (!Number.isNaN(rem) && rem < minRemainingSeen) {
        minRemainingSeen = rem;
      }
      if (BATCH_MODE && rem <= CONCURRENCY) {
        batchQuotaExhausted = true;
      }
    }
    if (r.status === 429) {
      const resetEpoch = Number(r.headers.get('x-ratelimit-reset'));
      const retryAfter = Number(r.headers.get('Retry-After'));
      const waitFromReset = resetEpoch ? Math.max(2, Math.ceil(resetEpoch - Date.now() / 1000) + 1) : 0;
      const waitSec = Math.max(5, retryAfter || waitFromReset || 62);
      saveAll();
      if (BATCH_MODE) {
        batchQuotaExhausted = true;
        return null;
      }
      if (!rateLimitedPause) {
        console.log(`已暂存 ${Object.keys(links).length}/${validIds.size} 条链接，限流等待 ${waitSec}s...`);
        rateLimitedPause = sleep(waitSec * 1000).then(() => {
          rateLimitedPause = null;
          minRemainingSeen = 999;
        });
      }
      await rateLimitedPause;
      continue;
    }
    return r;
  }
}

async function main() {
  let tk = await getToken();
  const getTk = () => tk;
  const setTk = (v) => {
    if (v) tk = v;
  };

  console.log(`初始已有 1-to-1 链接: ${Object.keys(links).length} / ${validIds.size}`);

  // 阶段 1：/api/find 关键词轮询扫描（每次并发拉取最多 CONCURRENCY 页）
  let progressed = !PHASE2_ONLY;
  while (progressed && Object.keys(links).length < validIds.size && !(BATCH_MODE && batchQuotaExhausted)) {
    progressed = false;

    for (const kw of KEYWORDS) {
      if (Object.keys(links).length >= validIds.size) break;
      if (BATCH_MODE && batchQuotaExhausted) break;
      if (state.donePages[kw] === 'DONE') continue;

      progressed = true;
      let page = Number(state.donePages[kw] || 0) + 1;
      const roundEnd = page + PAGES_PER_ROUND - 1;
      let maxPages = 999;
      let zeroStreak = 0;

      while (page <= roundEnd && page <= maxPages && !(BATCH_MODE && batchQuotaExhausted)) {
        const batchPages = [];
        for (let i = 0; i < CONCURRENCY && page + i <= roundEnd && page + i <= maxPages; i++) {
          batchPages.push(page + i);
        }

        const results = await Promise.all(
          batchPages.map(async (p) => {
            const url = `${UPSTREAM}/api/find?q=${encodeURIComponent(kw)}&ps=20&page=${p}&sharecode=${SHARECODE}`;
            const r = await fetchWithRetry(url, getTk, setTk);
            if (!r || !r.ok) return { page: p, ok: false, hits: [], maxPages: 0 };
            const j = await r.json();
            return {
              page: p,
              ok: true,
              hits: j.hits || [],
              maxPages: Number(j.pages || 1),
            };
          })
        );

        results.sort((a, b) => a.page - b.page);
        let stopKw = false;
        let roundAdded = 0;
        let lastSuccessPage = page - 1;

        for (const res of results) {
          if (!res.ok) {
            stopKw = true;
            break;
          }
          maxPages = res.maxPages || maxPages;
          let pageAdded = 0;
          for (const h of res.hits) {
            if (h.i && h.link && validIds.has(h.i) && !links[h.i]) {
              links[h.i] = h.link;
              pageAdded++;
              roundAdded++;
            }
          }
          lastSuccessPage = res.page;
          if (pageAdded === 0) zeroStreak++;
          else zeroStreak = 0;

          if (res.hits.length === 0 || res.page >= maxPages || zeroStreak >= 6) {
            state.donePages[kw] = 'DONE';
            stopKw = true;
            break;
          }
        }

        if (state.donePages[kw] !== 'DONE' && lastSuccessPage >= page) {
          state.donePages[kw] = lastSuccessPage;
        }
        saveAll();

        if (stopKw) {
          console.log(`[批量] "${kw}" 完成阶段扫描（本批新增 ${roundAdded}），累计 ${Object.keys(links).length}/${validIds.size}`);
          break;
        }
        page = lastSuccessPage + 1;
      }

      if (state.donePages[kw] !== 'DONE') {
        console.log(`[批量] "${kw}" 已扫至第 ${state.donePages[kw]} 页，累计 ${Object.keys(links).length}/${validIds.size}`);
      }
    }
  }

  if (BATCH_MODE && batchQuotaExhausted) {
    saveAll();
    console.log(`已暂存 ${Object.keys(links).length}/${validIds.size} 条链接（本时间窗配额用尽，--batch 安全退出）`);
    return;
  }

  // 阶段 2：逐条补齐剩余条目
  const missing = [...validIds].filter((id) => !links[id]);
  console.log(`阶段 1 完成，剩余待逐条补齐: ${missing.length}`);

  let done = 0;
  for (let i = 0; i < missing.length && !(BATCH_MODE && batchQuotaExhausted); i += CONCURRENCY) {
    const chunk = missing.slice(i, i + CONCURRENCY);
    await Promise.all(
      chunk.map(async (id) => {
        const r = await fetchWithRetry(`${UPSTREAM}/api/item/${id}?sharecode=${SHARECODE}`, getTk, setTk);
        if (r && r.ok) {
          const d = await r.json();
          if (d && d.i) {
            if (d.link) links[id] = d.link;
            if (!cache[id]) cache[id] = d;
          }
        }
        done++;
      })
    );
    saveAll();
    if (done % 25 === 0 || done >= missing.length || batchQuotaExhausted) {
      console.log(`[补齐] ${done}/${missing.length}，累计精确链接 ${Object.keys(links).length}/${validIds.size}`);
    }
  }

  saveAll();
  if (Object.keys(links).length >= validIds.size) {
    console.log(`全量同步完成！共储存 1-to-1 官方链接: ${Object.keys(links).length} / ${validIds.size}`);
  } else {
    console.log(`已暂存 ${Object.keys(links).length}/${validIds.size} 条链接，剩余 ${validIds.size - Object.keys(links).length} 条。`);
  }
}

main().catch((err) => {
  saveAll();
  console.error(err);
  process.exit(1);
});
