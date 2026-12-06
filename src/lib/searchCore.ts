/* SEARCH-CORE —— 法规门户搜索核心（单一真源）
 * 用于服务端 /api/list 搜索打分排序，以及前端联想与高亮。
 */

export interface SearchItem {
  i: string;
  t: string;
  d?: string;
  s?: string;
  row?: number;
  g?: string;
  gt?: string;
  rel?: string;
  k?: string;
  lv?: string;
  o?: string;
  c?: string;
  ch?: string;
  sec?: string;
  s2?: string;
  w?: string;
  sum?: string;
  src?: string;
  chains?: string[];
  hl?: string;
  why?: string;
  _sc?: number;
  _weak?: number;
  _idx?: BuiltIndex;
}

export interface BuiltIndex {
  t: string;
  g: string;
  w: string;
  sec: string;
  o: string;
  k: string;
  sum: string;
  src: string;
  n1: number;
  n2: number;
  off: number;
}

export interface ParsedQuery {
  raw: string[];
  groups: string[][];
  text: string;
  flat: string;
}

export type PoolEntry =
  | { v: string; n: number; w: number; k?: string }
  | [string, number, number, string?];

const BRACKETS = '()[]{}';

export function norm(s: unknown): string {
  if (s === null || s === undefined) return '';
  const str = String(s);
  let out = '';
  for (let i = 0; i < str.length; i++) {
    let c = str.charAt(i);
    let code = str.charCodeAt(i);
    if (code >= 0xff01 && code <= 0xff5e) {
      code -= 0xfee0;
      c = String.fromCharCode(code);
    } else if (code === 0x3000) {
      c = ' ';
    } else if (code === 0x2014 || code === 0x2013 || code === 0x2015 || code === 0x2500) {
      c = '-';
    } else if (code === 0x201c || code === 0x201d) {
      c = '"';
    } else if (code === 0x2018 || code === 0x2019) {
      c = "'";
    }
    if (
      code === 0x300a ||
      code === 0x300b ||
      code === 0x3008 ||
      code === 0x3009 ||
      code === 0x300c ||
      code === 0x300d ||
      code === 0x3010 ||
      code === 0x3011 ||
      code === 0x3014 ||
      code === 0x3015 ||
      BRACKETS.indexOf(c) >= 0
    ) {
      c = ' ';
    }
    out += c;
  }
  return out.toLowerCase();
}

export const SYN_RAW: string[][] = [
  ['gmp', '药品生产质量管理规范'],
  ['cgmp', '药品生产质量管理规范'],
  ['gcp', '药物临床试验质量管理规范', '药品临床试验管理规范'],
  ['glp', '药物非临床研究质量管理规范'],
  ['gsp', '药品经营质量管理规范'],
  ['gap', '中药材生产质量管理规范'],
  ['gvp', '药物警戒质量管理规范'],
  ['be', '生物等效性'],
  ['mah', '上市许可持有人'],
  ['ich', '国际人用药品注册技术协调会', '人用药品注册技术要求国际协调会'],
  ['nmpa', '国家药品监督管理局', '国家药监局', '药监局'],
  ['cde', '药品审评中心'],
  ['cfdi', '食品药品审核查验中心', '审核查验中心'],
  ['cmde', '医疗器械技术审评中心'],
  ['中检院', '中国食品药品检定研究院'],
  ['药典委', '国家药典委员会'],
  ['卫健委', '国家卫生健康委员会', '国家卫生健康委'],
  ['医保局', '国家医疗保障局'],
  ['一致性评价', '仿制药质量和疗效一致性评价'],
  ['关联审评', '原辅包关联审评', '关联审评审批'],
  ['附条件批准', '附条件上市'],
  ['优先审评', '优先审评审批'],
  ['特别审批', '特别审批程序'],
  ['突破性治疗', '突破性治疗药物'],
  ['真实世界', '真实世界证据', 'rwe', 'rws'],
  ['药物警戒', '不良反应监测'],
  ['cro', '合同研究组织'],
  ['受托生产', '委托生产'],
  ['集采', '集中采购', '带量采购'],
  ['网售', '网络销售'],
  ['经典名方', '古代经典名方'],
  ['追溯码', '药品追溯'],
  ['生物制品', '生物药'],
  ['药包材', '包装材料'],
  ['三品一械', '特殊医学用途配方食品'],
];

const SYN_MAP: Record<string, string[]> = (() => {
  const m: Record<string, string[]> = {};
  for (const g of SYN_RAW) {
    const ng: string[] = [];
    for (const w of g) {
      const n = norm(w);
      if (n && ng.indexOf(n) < 0) ng.push(n);
    }
    for (const w of ng) {
      if (!m[w]) m[w] = ng;
    }
  }
  return m;
})();

const ALIAS_SUB: Array<[string, string]> = [['三品一械', '特殊医学用途配方食品']];

function aliasExpand(t: string, arr: string[]): string[] {
  for (let i = 0; i < ALIAS_SUB.length; i++) {
    const [key, rep] = ALIAS_SUB[i];
    if (t.indexOf(key) < 0) continue;
    const ex = t.split(key).join(rep);
    if (ex !== t && arr.indexOf(ex) < 0) arr.push(ex);
  }
  return arr;
}

export function parse(q: string): ParsedQuery | null {
  const n = norm(q).replace(/\s+/g, ' ').trim();
  if (!n) return null;
  const raw = n.split(/[ ,;/|\\+&]+/).filter(Boolean);
  if (!raw.length) return null;
  const groups: string[][] = [];
  const seen: Record<string, number> = {};
  for (const t of raw) {
    if (seen[t]) continue;
    seen[t] = 1;
    const syn = SYN_MAP[t];
    const arr = syn ? syn.slice() : [t];
    if (arr.indexOf(t) < 0) arr.unshift(t);
    groups.push(aliasExpand(t, arr));
  }
  return { raw, groups, text: n, flat: raw.join('') };
}

const FIELDS: Array<[keyof BuiltIndex, number]> = [
  ['t', 10],
  ['g', 6],
  ['w', 5],
  ['sec', 3],
  ['o', 2],
  ['k', 2],
  ['sum', 1],
  ['src', 1],
];

export function buildIndex(x: SearchItem): BuiltIndex {
  return {
    t: norm(x.t || ''),
    g: norm(x.g || ''),
    w: norm(x.w || ''),
    sec: norm(x.sec || ''),
    o: norm(x.o || ''),
    k: norm(x.k || ''),
    sum: norm(x.sum || ''),
    src: norm(x.src || ''),
    n1: /解读|问答|答问|图解|一图读懂|百问/.test(x.t || '') ? -45 : 0,
    n2: /征求意见|草案|修订稿/.test(x.t || '') ? -22 : 0,
    off: /关于发布|印发|公布/.test(x.t || '') ? 15 : 0,
  };
}

function idxOf(x: SearchItem): BuiltIndex {
  let idx = x._idx;
  if (!idx) {
    idx = buildIndex(x);
    try {
      x._idx = idx;
    } catch {
      // ignore
    }
  }
  return idx;
}

export function warm(list: SearchItem[]): void {
  for (let i = 0; i < list.length; i++) {
    try {
      idxOf(list[i]);
    } catch {
      // ignore
    }
  }
}

const STAT_ADJ: Record<string, number> = {
  现行: 30,
  尚未生效: 15,
  征求意见: 5,
  试点结束: 0,
  已被修改: -25,
  部分失效: -35,
  已废止: -55,
  失效: -45,
};

function scoreOf(
  idx: BuiltIndex,
  p: ParsedQuery,
  x: SearchItem,
  withSum: boolean
): { hit: boolean; score: number } {
  let total = 0;
  let hitAny = false;
  for (let i = 0; i < p.groups.length; i++) {
    const g = p.groups[i];
    let best = 0;
    for (let j = 0; j < g.length; j++) {
      const w = g[j];
      if (!w) continue;
      for (let f = 0; f < FIELDS.length; f++) {
        const [fk, wt] = FIELDS[f];
        const hay = idx[fk] as string;
        if (!hay) continue;
        if (fk === 'sum' && !withSum) continue;
        const pos = hay.indexOf(w);
        if (pos < 0) continue;
        let sc = wt * 10;
        if (fk === 't') {
          if (pos === 0) sc += 60;
          else if (pos < 12) sc += 25;
          sc += Math.round((100 * w.length) / Math.max(hay.length, 1));
        }
        if (fk === 'g') {
          if (hay === w) sc += 90;
          else if (hay.length > w.length && hay.slice(-w.length) === w) sc += 70;
        }
        if (sc > best) best = sc;
      }
    }
    if (!best) return { hit: false, score: 0 };
    hitAny = true;
    total += best;
  }
  if (!hitAny) return { hit: false, score: 0 };
  if (p.groups.length > 1 && idx.t.indexOf(p.flat) >= 0) total += 120;
  if (p.groups.length > 1 && idx.t.indexOf(p.text) >= 0) total += 60;
  total += STAT_ADJ[(x && x.s) || ''] || 0;
  total += idx.off || 0;
  if (!/解读|问答|答问|图解|百问/.test(p.text)) total += idx.n1 || 0;
  if (!/征求|草案/.test(p.text)) total += idx.n2 || 0;
  return { hit: true, score: total };
}

export function run(list: SearchItem[], q: string): { list: SearchItem[]; parsed: ParsedQuery } | null {
  const p = parse(q);
  if (!p) return null;
  let out: SearchItem[] = [];
  const weak: SearchItem[] = [];
  for (let i = 0; i < list.length; i++) {
    const x = list[i];
    const r = scoreOf(idxOf(x), p, x, false);
    if (r.hit) {
      x._sc = r.score;
      x._weak = 0;
      out.push(x);
      continue;
    }
    const r2 = scoreOf(idxOf(x), p, x, true);
    if (r2.hit) {
      x._sc = r2.score;
      x._weak = 1;
      weak.push(x);
    }
  }
  if (!out.length && weak.length) {
    out = weak;
    for (let i = 0; i < out.length; i++) out[i]._sc = (out[i]._sc || 0) - 1000;
  }
  out.sort((a, b) => {
    if ((b._weak || 0) !== (a._weak || 0)) return (a._weak || 0) - (b._weak || 0);
    if ((b._sc || 0) !== (a._sc || 0)) return (b._sc || 0) - (a._sc || 0);
    const wa = STAT_ADJ[a.s || ''] || 0;
    const wb = STAT_ADJ[b.s || ''] || 0;
    if (wb !== wa) return wb - wa;
    const da = String(a.d || '');
    const db = String(b.d || '');
    if (da !== db) return db.localeCompare(da);
    return (a.row || 0) - (b.row || 0);
  });
  return { list: out, parsed: p };
}

export function arrange(
  list: SearchItem[],
  q: string
): { list: SearchItem[]; parsed: ParsedQuery; hits: number } | null {
  const r = run(list, q);
  if (!r) return null;
  const order: Array<{ name: string; max: number; items: SearchItem[] }> = [];
  const map: Record<string, { name: string; max: number; items: SearchItem[] }> = {};
  for (const x of r.list) {
    const sn = x.sec || x.s2 || '未分节';
    let b = map[sn];
    if (!b) {
      b = map[sn] = { name: sn, max: x._sc || 0, items: [] };
      order.push(b);
    }
    b.items.push(x);
  }
  order.sort((a, b) => b.max - a.max);
  const out: SearchItem[] = [];
  for (const b of order) {
    for (let i = 0; i < b.items.length; i++) out.push(b.items[i]);
  }
  return { list: out, parsed: r.parsed, hits: r.list.length };
}

const ESC: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(s: unknown): string {
  return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
}

export function mark(text: string | null | undefined, p: ParsedQuery | null | undefined): string {
  if (text === null || text === undefined) return '';
  if (!p || !p.groups || !p.groups.length) return esc(text);
  const n = norm(text);
  const spans: Array<[number, number]> = [];
  for (const g of p.groups) {
    for (const w of g) {
      if (!w) continue;
      let i = n.indexOf(w);
      let guard = 0;
      while (i >= 0 && guard < 60) {
        spans.push([i, i + w.length]);
        i = n.indexOf(w, i + 1);
        guard++;
      }
    }
  }
  if (!spans.length) return esc(text);
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: Array<[number, number]> = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1]) {
      if (s[1] > last[1]) last[1] = s[1];
    } else {
      merged.push([s[0], s[1]]);
    }
  }
  let out = '';
  let cur = 0;
  for (const s of merged) {
    if (s[0] > cur) out += esc(text.slice(cur, s[0]));
    out += '<mark class="hl">' + esc(text.slice(s[0], s[1])) + '</mark>';
    cur = s[1];
  }
  if (cur < text.length) out += esc(text.slice(cur));
  return out;
}

const FNAME: Record<string, string> = {
  t: '标题',
  g: '规范名',
  w: '文号',
  sec: '章节',
  o: '机关',
  k: '类型',
  sum: '内容说明',
  src: '来源',
};

export function why(x: SearchItem, p: ParsedQuery | null | undefined): string {
  if (!p || !p.groups) return '';
  const idx = idxOf(x);
  for (let i = 0; i < p.groups.length; i++) {
    const g = p.groups[i];
    let inTitle = false;
    let where = '';
    for (let j = 0; j < g.length && !inTitle; j++) {
      if (g[j] && idx.t.indexOf(g[j]) >= 0) inTitle = true;
    }
    if (inTitle) continue;
    for (let f = 0; f < FIELDS.length && !where; f++) {
      const fk = FIELDS[f][0];
      if (fk === 't' || !idx[fk]) continue;
      for (let j = 0; j < g.length; j++) {
        if (g[j] && (idx[fk] as string).indexOf(g[j]) >= 0) {
          where = fk;
          break;
        }
      }
    }
    if (!where) continue;
    const v = (x as unknown as Record<string, unknown>)[where] || '';
    const nm = FNAME[where] || where;
    return '命中' + nm + (v && String(v).length <= 48 ? '：' + String(v) : '');
  }
  return '';
}

export function suggest(pool: PoolEntry[] | null | undefined, q: string, limit = 8): string[] {
  const n = norm(q).trim();
  if (!n || !pool || !pool.length) return [];
  const out: Array<{ v: string; s: number }> = [];
  for (let i = 0; i < pool.length; i++) {
    const c = pool[i];
    const isArr = Array.isArray(c);
    const v = isArr ? c[0] : c.v;
    const cn = isArr ? c[1] : c.n;
    const cw = isArr ? c[2] : c.w;
    let ck: string | undefined = isArr ? c[3] : c.k;
    if (ck === undefined) {
      ck = norm(v);
      if (isArr) c[3] = ck;
      else c.k = ck;
    }
    const pos = ck.indexOf(n);
    if (pos < 0 && (n.length < 2 || n.indexOf(ck) < 0)) continue;
    let sc = 0;
    if (pos === 0) sc += 300;
    else if (pos > 0) sc += 120;
    if (ck === n) sc += 200;
    sc += (cw || 0) * 10 + Math.min(cn || 0, 30);
    sc -= Math.min(v.length, 40);
    out.push({ v, s: sc });
  }
  out.sort((a, b) => b.s - a.s || a.v.length - b.v.length);
  const res: string[] = [];
  const seen: Record<string, number> = {};
  for (let i = 0; i < out.length && res.length < limit; i++) {
    if (seen[out[i].v]) continue;
    seen[out[i].v] = 1;
    res.push(out[i].v);
  }
  return res;
}
