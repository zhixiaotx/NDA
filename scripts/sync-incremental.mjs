/**
 * 增量同步脚本：当源站发布新法规或更新法规效力状态时，自动拉取增量数据并同步更新
 *
 * 功能：
 * 1. 自动连接源站网关并获取鉴权 Token
 * 2. 对比源站 /api/latest 与 /api/stats，智能检测是否有新发法规或已有法规状态更替（如征求意见->现行）
 * 3. 对新增条目调用 /api/item/:id 获取官方 1-to-1 直链、正文详情、发文机构与附件列表
 * 4. 自动增量合并至 data/catalog.json、data/links.json、data/items_cache.json、data/stats.json 与 data/tree.json
 * 5. 支持在 CI/CD（GitHub Actions 日常定时任务）中自动输出 changed=true/false 供工作流自动构建与发布
 *
 * 用法：
 *   node scripts/sync-incremental.mjs         # 执行增量同步
 *   node scripts/sync-incremental.mjs --check # 仅检测是否有更新，不修改本地文件
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const UPSTREAM = 'https://drug-regulation-portal.app.workbuddy.host';
const SHARECODE = 'MRZG2WXXKZ';
const CHECK_ONLY = process.argv.includes('--check');

const catalogPath = path.join(DATA_DIR, 'catalog.json');
const linksPath = path.join(DATA_DIR, 'links.json');
const cachePath = path.join(DATA_DIR, 'items_cache.json');
const statsPath = path.join(DATA_DIR, 'stats.json');
const latestPath = path.join(DATA_DIR, 'latest.json');
const treePath = path.join(DATA_DIR, 'tree.json');

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const links = JSON.parse(fs.readFileSync(linksPath, 'utf8'));
const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};
const stats = fs.existsSync(statsPath) ? JSON.parse(fs.readFileSync(statsPath, 'utf8')) : {};
const latest = fs.existsSync(latestPath) ? JSON.parse(fs.readFileSync(latestPath, 'utf8')) : { items: [] };
const tree = fs.existsSync(treePath) ? JSON.parse(fs.readFileSync(treePath, 'utf8')) : { chapters: [] };

// 建立本地已存在 ID 与条目引用索引
const localItemMap = new Map();
for (const s of catalog) {
  for (const it of s.items) {
    localItemMap.set(it.i, it);
  }
}

async function getToken() {
  const r = await fetch(`${UPSTREAM}/?sharecode=${SHARECODE}`);
  const html = await r.text();
  return html.match(/window\.__API_TOKEN__="([^"]+)"/)?.[1] || '';
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchUpstream(path, tk) {
  const sep = path.includes('?') ? '&' : '?';
  const r = await fetch(`${UPSTREAM}${path}${sep}sharecode=${SHARECODE}`, {
    headers: {
      Accept: 'application/json',
      'X-Api-Token': tk,
      Referer: `${UPSTREAM}/?sharecode=${SHARECODE}`,
    },
  });
  if (!r.ok) return null;
  return await r.json();
}

async function main() {
  console.log('正在连接源站网关并检查增量更新...');
  let tk = await getToken();
  if (!tk) {
    console.error('获取源站 Token 失败，稍后重试');
    process.exit(1);
  }

  const [upstreamStats, upstreamLatest] = await Promise.all([
    fetchUpstream('/api/stats', tk),
    fetchUpstream('/api/latest?n=100', tk),
  ]);

  if (!upstreamStats || !upstreamLatest || !Array.isArray(upstreamLatest.items)) {
    console.log('未能获取源站最新大盘或法规数据，跳过本次同步');
    process.exit(0);
  }

  console.log(`源站条目数: ${upstreamStats.rows || upstreamStats.total}，本地条目数: ${localItemMap.size}`);
  console.log(`源站最新发布: ${upstreamLatest.items[0]?.d} 《${upstreamLatest.items[0]?.t?.slice(0, 30)}...》`);

  // 1. 扫描是否有新增法规
  const newItemsToFetch = [];
  const statusUpdates = [];

  for (const upItem of upstreamLatest.items) {
    if (!localItemMap.has(upItem.i)) {
      newItemsToFetch.push(upItem);
    } else {
      const localIt = localItemMap.get(upItem.i);
      if (upItem.s && localIt.s !== upItem.s) {
        statusUpdates.push({ id: upItem.i, oldStatus: localIt.s, newStatus: upItem.s, title: upItem.t });
      }
    }
  }

  console.log(`检测结果：发现新增法规 ${newItemsToFetch.length} 条，效力状态变更 ${statusUpdates.length} 条`);

  if (CHECK_ONLY) {
    console.log('(--check 模式，已完成检测，不写入文件)');
    process.exit(0);
  }

  let hasChanged = false;

  // 2. 处理效力状态更替（如征求意见稿转为正式现行，或被修改废止）
  if (statusUpdates.length > 0) {
    hasChanged = true;
    for (const u of statusUpdates) {
      const it = localItemMap.get(u.id);
      if (it) it.s = u.newStatus;
      if (cache[u.id]) cache[u.id].s = u.newStatus;
      console.log(`[状态变更] 《${u.title.slice(0, 26)}》: ${u.oldStatus} -> ${u.newStatus}`);
    }
  }

  // 3. 拉取新增法规详情并进行增量合并
  if (newItemsToFetch.length > 0) {
    hasChanged = true;
    console.log(`开始抓取新增 ${newItemsToFetch.length} 条法规的官方链接与完整详情...`);

    for (const basic of newItemsToFetch) {
      await sleep(200);
      const detail = await fetchUpstream(`/api/item/${basic.i}`, tk);
      if (!detail || !detail.i) continue;

      // 存储官方链接与详情缓存
      if (detail.link && typeof detail.link === 'string' && detail.link.startsWith('http')) {
        links[detail.i] = detail.link;
      }
      cache[detail.i] = detail;

      // 寻找对应的章节并追加到 catalog.json
      const targetSecName = detail.sec || detail.s2 || '1.13 其他';
      let targetSec = catalog.find((s) => s.name === targetSecName);
      if (!targetSec) {
        targetSec = {
          name: targetSecName,
          ch: detail.ch || '1. 通用法规',
          count: 0,
          items: [],
        };
        catalog.push(targetSec);
      }

      const catalogEntry = {
        i: detail.i,
        t: detail.t,
        d: detail.d || '',
        s: detail.s || '现行',
        row: detail.row || targetSec.items.length + 1,
        g: detail.g || detail.t,
        gt: detail.gt || 's',
        rel: detail.sum || detail.rel || '',
        k: detail.k || '规范性文件',
        lv: detail.lv || '规范性文件',
        o: detail.o || detail.c || '',
        ch: detail.ch || targetSec.ch,
        sec: targetSec.name,
        chains: detail.chains || [],
        w: detail.w || '',
      };

      targetSec.items.unshift(catalogEntry);
      targetSec.count = targetSec.items.length;
      localItemMap.set(detail.i, catalogEntry);

      console.log(`[新增法规] 已收录: 《${detail.t.slice(0, 30)}》 [${detail.sec}]`);
    }

    // 重新排序与更新 latest.json
    latest.items = upstreamLatest.items;

    // 更新 stats.json
    if (upstreamStats && upstreamStats.total) {
      Object.assign(stats, upstreamStats);
    }

    // 更新 tree.json 的计数
    for (const ch of tree.chapters || []) {
      for (const sec of ch.secs || []) {
        const found = catalog.find((s) => s.name === sec.name);
        if (found) sec.n = found.items.length;
      }
    }
  }

  // 4. 若有更新，落盘保存
  if (hasChanged) {
    fs.writeFileSync(catalogPath, JSON.stringify(catalog));
    fs.writeFileSync(linksPath, JSON.stringify(links));
    fs.writeFileSync(cachePath, JSON.stringify(cache));
    fs.writeFileSync(latestPath, JSON.stringify(latest));
    fs.writeFileSync(statsPath, JSON.stringify(stats));
    fs.writeFileSync(treePath, JSON.stringify(tree));
    console.log('增量同步完成！所有本地数据库文件已成功更新！');
  } else {
    console.log('本地数据已与源站完全同步，无需更新。');
  }

  // 5. 支持输出到 GitHub Actions 环境变量
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `has_changed=${hasChanged ? 'true' : 'false'}\n`);
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `new_count=${newItemsToFetch.length}\n`);
  }
}

main().catch((err) => {
  console.error('增量同步出错:', err);
  process.exit(1);
});
