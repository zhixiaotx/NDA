import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { arrange, mark, why, type SearchItem } from './src/lib/searchCore.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');

interface CatalogSection {
  name: string;
  ch: string;
  count: number;
  items: SearchItem[];
}

const SEC2NAME: Record<string, string> = {
  '1.5': '1.5 GxPs',
  '1.8': '1.8 上市许可持有人（MAH）',
  '2.6': '2.6 临床试验相关要求',
  '6.1': '6.1 药品注册核查和检验',
  '6.3': '6.3 仿制药一致性评价',
  '6.4': '6.4 治疗领域',
  '6.5': '6.5 药品类型',
  '6.6': '6.6 e-CTD 和 CTD',
  '6.8': '6.8 药品进出口',
  '6.9': '6.9 化妆品',
  '7.1': '7.1 药学指导原则',
  '7.2': '7.2 临床指导原则',
  '7.3': '7.3 非临床指导原则',
};

const SEC2PREFIX: Record<string, string> = Object.fromEntries(
  Object.entries(SEC2NAME).map(([k, v]) => [v, `${k}.`])
);

function readJson<T>(filePath: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

const statsData = readJson<Record<string, unknown>>(path.join(DATA_DIR, 'stats.json'), {});
const treeData = readJson<Record<string, unknown>>(path.join(DATA_DIR, 'tree.json'), { chapters: [] });
const sugpoolData = readJson<Record<string, unknown>>(path.join(DATA_DIR, 'sugpool.json'), { pool: [] });
const graphData = readJson<Record<string, unknown>>(path.join(DATA_DIR, 'graph.json'), { chapters: [], secs: [], edges: [] });
const latestData = readJson<{ items: SearchItem[] }>(path.join(DATA_DIR, 'latest.json'), { items: [] });
const chaptersData = readJson<Record<string, unknown>>(path.join(DATA_DIR, 'chapters.json'), {});
const graphSecsData = readJson<Record<string, unknown>>(path.join(DATA_DIR, 'graph_secs.json'), {});
const catalogSecs = readJson<CatalogSection[]>(path.join(DATA_DIR, 'catalog.json'), []);
const itemsCachePath = path.join(DATA_DIR, 'items_cache.json');
const itemsCache = readJson<Record<string, Record<string, unknown>>>(itemsCachePath, {});
const linksData = readJson<Record<string, string>>(path.join(DATA_DIR, 'links.json'), {});
const localmap = readJson<{
  L?: Record<string, { r?: string; m?: string }>;
  A?: Record<string, Record<string, string>>;
}>(path.join(PUBLIC_DIR, 'localmap.json'), { L: {}, A: {} });

const allItems: SearchItem[] = [];
const itemById = new Map<string, SearchItem>();
for (const sec of catalogSecs) {
  for (const it of sec.items) {
    allItems.push(it);
    if (!itemById.has(it.i)) itemById.set(it.i, it);
  }
}

// Upstream proxy helper for fulltext search & full item summaries (with automatic token refresh + local fallback)
const UPSTREAM_BASE = 'https://drug-regulation-portal.app.workbuddy.host';
const SHARECODE = 'MRZG2WXXKZ';
let upstreamToken = '';

async function refreshUpstreamToken(): Promise<string> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(`${UPSTREAM_BASE}/?sharecode=${SHARECODE}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return upstreamToken;
    const html = await res.text();
    const m = html.match(/window\.__API_TOKEN__="([^"]+)"/);
    if (m) upstreamToken = m[1];
  } catch {
    // ignore
  }
  return upstreamToken;
}

async function fetchUpstreamJson(apiPath: string): Promise<Record<string, unknown> | null> {
  try {
    if (!upstreamToken) await refreshUpstreamToken();
    const sep = apiPath.includes('?') ? '&' : '?';
    const doFetch = async (tk: string) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(`${UPSTREAM_BASE}${apiPath}${sep}sharecode=${SHARECODE}`, {
        headers: { Accept: 'application/json', 'X-Api-Token': tk },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      return res;
    };
    let res = await doFetch(upstreamToken);
    if (res.status === 403) {
      const tk2 = await refreshUpstreamToken();
      if (tk2) res = await doFetch(tk2);
    }
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

let cacheWritePending = false;
function persistItemsCache() {
  if (cacheWritePending) return;
  cacheWritePending = true;
  setTimeout(() => {
    cacheWritePending = false;
    try {
      fs.writeFileSync(itemsCachePath, JSON.stringify(itemsCache));
    } catch {
      // ignore
    }
  }, 1500);
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildOfficialFallbackLink(org?: string, title?: string, docNo?: string): string {
  const o = String(org || '');
  const cleanTitle = String(title || '')
    .replace(/[《》]/g, '')
    .trim()
    .slice(0, 60);
  const rawQ = String(docNo || cleanTitle || '').trim();
  const qt = encodeURIComponent(cleanTitle || rawQ);

  if (o.includes('药审中心') || o.includes('CDE')) {
    return String(title || '').includes('指导原则')
      ? 'https://www.cde.org.cn/zdyz/listpage/9cd8db3b7530c6fa0c86485e563f93c7'
      : 'https://www.cde.org.cn/main/news/listpage/2f78f372d351d6851af7431c7710a7bf';
  }
  if (o.includes('国务院')) {
    return `https://sousuo.www.gov.cn/sousuo/search.shtml?code=17da70961a7&searchWord=${qt}`;
  }
  if (o.includes('卫生健康')) return 'https://www.nhc.gov.cn/';
  if (o.includes('医保局')) return 'https://www.nhsa.gov.cn/';
  if (o.includes('检定研究院') || o.includes('中检院')) return 'https://www.nifdc.org.cn/';
  if (o.includes('药典')) return 'https://www.chp.org.cn/';
  if (o.includes('核查中心')) return 'https://www.cfdi.org.cn/';
  if (o.includes('评价中心')) return 'https://www.cdr-adr.org.cn/';
  if (o.includes('市场监管')) return 'https://www.samr.gov.cn/';
  if (o.includes('中医药')) return 'https://www.natcm.gov.cn/';
  if (o.includes('人大')) return 'https://flk.npc.gov.cn/';
  return `https://www.nmpa.gov.cn/so/s?qt=${qt}`;
}

function buildFallbackItem(id: string): Record<string, unknown> | null {
  const it = itemById.get(id);
  if (!it) return null;
  const attMap = (localmap.A && localmap.A[id]) || {};
  const atts = Object.keys(attMap).map((name) => ({ name, url: '' }));
  return {
    i: it.i,
    t: it.t,
    d: it.d || '',
    ch: it.ch || '',
    sec: it.sec || '',
    s2: it.sec || '',
    s: it.s || '',
    o: it.o || '',
    c: it.o || '',
    k: it.k || '其他',
    w: it.w || '',
    link: linksData[id] || buildOfficialFallbackLink(it.o, it.t, it.w),
    row: it.row || 0,
    src: it.o || '',
    sum: it.rel || '',
    atts,
  };
}

function localFulltextSearch(q: string, page: number, ps: number) {
  const clean = q.trim();
  const terms: string[] = [];
  if (clean.length <= 2) {
    if (clean) terms.push(clean);
  } else {
    for (let i = 0; i < clean.length - 1; i++) {
      const bg = clean.slice(i, i + 2).trim();
      if (bg && !terms.includes(bg)) terms.push(bg);
    }
  }
  const tokens = clean.split(/\s+/).filter(Boolean);
  const scored: Array<{ item: SearchItem; score: number; snippet: string }> = [];
  const lowerQ = clean.toLowerCase();

  for (const it of allItems) {
    const cached = itemsCache[it.i] as Record<string, unknown> | undefined;
    const sumText = (cached && typeof cached.sum === 'string' ? cached.sum : '') || it.rel || '';
    const lm = localmap.L && localmap.L[it.i];
    const lmText = lm ? `${lm.r || ''} ${lm.m || ''}` : '';
    const hay = `${it.t}\n${sumText}\n${lmText}`;
    const hayLower = hay.toLowerCase();

    let matchCount = 0;
    for (const tk of tokens) {
      if (hayLower.includes(tk.toLowerCase())) matchCount++;
    }
    if (matchCount < tokens.length) continue;

    let score = 1;
    if (hayLower.includes(lowerQ)) score += 5;
    if (it.t.toLowerCase().includes(lowerQ)) score += 4;
    if (sumText.toLowerCase().includes(lowerQ)) score += 3;

    const sourceBody = sumText || it.t;
    const idx = sourceBody.toLowerCase().indexOf(tokens[0].toLowerCase());
    const start = Math.max(0, idx - 35);
    const rawSnip = sourceBody.slice(start, start + 180);
    let snippet = escapeHtml(rawSnip);
    for (const tk of tokens) {
      const escapedTk = tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      snippet = snippet.replace(new RegExp(`(${escapedTk})`, 'gi'), '<mark>$1</mark>');
    }

    scored.push({ item: it, score, snippet });
  }

  scored.sort((a, b) => b.score - a.score || (b.item.d || '').localeCompare(a.item.d || ''));
  const total = scored.length;
  const pages = Math.max(1, Math.ceil(total / ps));
  const safePage = Math.min(Math.max(1, page), pages);
  const slice = scored.slice((safePage - 1) * ps, safePage * ps);

  return {
    q: clean,
    total,
    page: safePage,
    pages,
    ps,
    terms,
    hits: slice.map(({ item, score, snippet }, idx) => ({
      did: (safePage - 1) * ps + idx + 1,
      i: item.i,
      t: item.t,
      d: item.d || '',
      o: item.o || '',
      sec: item.sec || '',
      ch: item.ch || '',
      link: linksData[item.i] || (itemsCache[item.i]?.link as string) || '',
      s: item.s || '',
      g: item.g || '',
      row: item.row || 0,
      how: 'local',
      score,
      matched: tokens,
      snippet,
    })),
    ndoc: 8165,
    mode: 'fulltext',
  };
}

async function startServer() {
  const app = express();

  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Api-Token');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/token', (_req, res) => {
    res.json({ token: 'local-portal-token' });
  });

  app.get('/api/sync/check', async (_req, res) => {
    try {
      const upStats = await fetchUpstreamJson('/api/stats');
      const upLatest = await fetchUpstreamJson('/api/latest?n=10');
      const localCount = allItems.length;
      const upCount = (upStats && (typeof upStats.rows === 'number' ? upStats.rows : (typeof upStats.total === 'number' ? upStats.total : localCount))) || localCount;
      const upLatestDate = (upLatest && Array.isArray(upLatest.items) && (upLatest.items[0] as Record<string, string>)?.d) || '';
      res.json({
        synced: upCount === localCount,
        localCount,
        upstreamCount: upCount,
        upstreamLatestDate: upLatestDate,
      });
    } catch {
      res.json({ synced: true, localCount: allItems.length, upstreamCount: allItems.length });
    }
  });

  app.get('/api/stats', (_req, res) => {
    res.json(statsData);
  });

  app.get('/api/tree', (_req, res) => {
    res.json(treeData);
  });

  app.get('/api/sugpool', (_req, res) => {
    res.json(sugpoolData);
  });

  app.get('/api/graph', (_req, res) => {
    res.json(graphData);
  });

  app.get('/api/latest', (req, res) => {
    const n = Math.max(1, Math.min(100, parseInt(String(req.query.n || '20'), 10) || 20));
    res.json({ items: (latestData.items || []).slice(0, n) });
  });

  app.get('/api/chapter', (req, res) => {
    const name = String(req.query.name || '');
    const found = chaptersData[name];
    if (found) {
      res.json(found);
      return;
    }
    res.json({ name, secs: [], partners: [], edges: [], cold: [] });
  });

  app.get('/api/sec', (req, res) => {
    const name = String(req.query.name || '');
    const found = graphSecsData[name];
    if (found) {
      res.json(found);
      return;
    }
    res.json({ name, total: 0, items: [], refs: [], cross: [], linked: [] });
  });

  app.get('/api/list', (req, res) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const ps = Math.max(1, Math.min(50, parseInt(String(req.query.ps || '3'), 10) || 3));
    const q = String(req.query.q || '').trim();
    const ch = String(req.query.ch || '').trim();
    const sec = String(req.query.sec || '').trim();
    const kind = String(req.query.kind || '').trim();
    const level = String(req.query.level || '').trim();
    const chain = String(req.query.chain || '').trim();
    const status = String(req.query.status || '').trim();
    const org = String(req.query.org || '').trim();

    const secPrefix = sec ? SEC2PREFIX[sec] || '' : '';

    // Filter items
    const filtered: SearchItem[] = [];
    for (const section of catalogSecs) {
      if (ch && section.ch !== ch) continue;
      if (sec) {
        if (secPrefix) {
          if (!section.name.startsWith(secPrefix) && section.name !== sec) continue;
        } else if (section.name !== sec) {
          continue;
        }
      }
      for (const it of section.items) {
        if (kind && it.k !== kind) continue;
        if (level && it.lv !== level) continue;
        if (chain && (!it.chains || !it.chains.includes(chain))) continue;
        if (status && it.s !== status) continue;
        if (org && it.o !== org) continue;
        filtered.push(it);
      }
    }

    let secBuckets: Array<{ name: string; ch: string; count: number; items: Record<string, unknown>[] }> = [];
    let hits = filtered.length;

    if (q) {
      const cloneList = filtered.map((x) => ({ ...x }));
      const arranged = arrange(cloneList, q);
      if (arranged) {
        hits = arranged.hits;
        const map = new Map<string, { name: string; ch: string; count: number; items: Record<string, unknown>[] }>();
        for (const it of arranged.list) {
          const sn = it.sec || '未分节';
          let bucket = map.get(sn);
          if (!bucket) {
            bucket = { name: sn, ch: it.ch || '', count: 0, items: [] };
            map.set(sn, bucket);
            secBuckets.push(bucket);
          }
          bucket.count += 1;
          bucket.items.push({
            i: it.i,
            t: it.t,
            d: it.d || '',
            s: it.s || '',
            row: it.row || 0,
            g: it.g || '',
            gt: it.gt || 's',
            rel: it.rel || '',
            hl: mark(it.t, arranged.parsed),
            why: why(it, arranged.parsed),
          });
        }
      }
    } else {
      const map = new Map<string, { name: string; ch: string; count: number; items: Record<string, unknown>[] }>();
      for (const it of filtered) {
        const sn = it.sec || '未分节';
        let bucket = map.get(sn);
        if (!bucket) {
          bucket = { name: sn, ch: it.ch || '', count: 0, items: [] };
          map.set(sn, bucket);
          secBuckets.push(bucket);
        }
        bucket.count += 1;
        bucket.items.push({
          i: it.i,
          t: it.t,
          d: it.d || '',
          s: it.s || '',
          row: it.row || 0,
          g: it.g || '',
          gt: it.gt || 's',
          rel: it.rel || '',
          hl: '',
          why: '',
        });
      }
    }

    const total = filtered.length;
    const secTotal = secBuckets.length;
    const pages = Math.max(1, Math.ceil(secTotal / ps));
    const safePage = Math.min(page, pages);
    const pagedSecs = secBuckets.slice((safePage - 1) * ps, safePage * ps);

    res.json({
      total: q ? hits : total,
      secTotal,
      page: safePage,
      pages,
      ps,
      q,
      hits,
      secs: pagedSecs,
    });
  });

  app.get('/api/item/:id', async (req, res) => {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'missing id' });
      return;
    }
    if (itemsCache[id]) {
      const cached = itemsCache[id];
      const prefLink = linksData[id] || (typeof cached.link === 'string' ? cached.link : '');
      res.json(prefLink === cached.link ? cached : { ...cached, link: prefLink });
      return;
    }
    const upstream = await fetchUpstreamJson(`/api/item/${encodeURIComponent(id)}`);
    if (upstream && upstream.i) {
      itemsCache[id] = upstream;
      persistItemsCache();
      const prefLink = linksData[id] || (typeof upstream.link === 'string' ? upstream.link : '');
      res.json(prefLink === upstream.link ? upstream : { ...upstream, link: prefLink });
      return;
    }
    const fallback = buildFallbackItem(id);
    if (fallback) {
      res.json(fallback);
      return;
    }
    res.status(404).json({ error: 'not_found' });
  });

  app.get('/api/find', async (req, res) => {
    const q = String(req.query.q || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const ps = Math.max(1, Math.min(30, parseInt(String(req.query.ps || '10'), 10) || 10));
    if (!q) {
      res.json({ q: '', total: 0, page: 1, pages: 1, ps, terms: [], hits: [], ndoc: 8165, mode: 'fulltext' });
      return;
    }
    const qs = new URLSearchParams({ q, page: String(page), ps: String(ps) });
    const upstream = await fetchUpstreamJson(`/api/find?${qs.toString()}`);
    if (upstream && Array.isArray(upstream.hits)) {
      res.json({
        ...upstream,
        hits: upstream.hits.map((h) => {
          const hit = h as Record<string, unknown>;
          const id = String(hit.i || '');
          const localLink = id ? linksData[id] : '';
          return localLink ? { ...hit, link: localLink } : hit;
        }),
      });
      return;
    }
    res.json(localFulltextSearch(q, page, ps));
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
