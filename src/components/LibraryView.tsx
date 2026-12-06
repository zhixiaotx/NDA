import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHAIN_RULES,
  GD_612,
  ORDER612,
  SEC2NAME,
  cmpNum,
  stCls,
  stLabel,
} from '../lib/portalApi';
import { esc, mark, parse, suggest, type PoolEntry } from '../lib/searchCore';
import type {
  FindResponse,
  GSumEntry,
  LibraryFilterState,
  ListResponse,
  RegListItem,
  StatsData,
  TreeData,
  TreeSec,
  Uiv2Data,
} from '../types/portal';

interface LibraryViewProps {
  active: boolean;
  stats: StatsData | null;
  tree: TreeData | null;
  sugpool: PoolEntry[] | null;
  uiv2: Uiv2Data;
  filterState: LibraryFilterState;
  listData: ListResponse | null;
  findData: FindResponse | null;
  onUpdateFilter: (patch: Partial<LibraryFilterState>) => void;
  onOpenDetail: (id: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

function BYROW612(name: string): boolean {
  return String(name || '') === '6.12 变更专题';
}

function ord612(g: string): number {
  const i = ORDER612.indexOf(g);
  return i < 0 ? 999 : i;
}

function secParent(s: string): string {
  const m = String(s || '').match(/^(\d+(?:\.\d+)+)/);
  if (!m) return '';
  const parts = m[1].split('.');
  for (let k = parts.length; k >= 2; k--) {
    const p = parts.slice(0, k).join('.');
    if (SEC2NAME[p]) return p;
  }
  return '';
}

function groupSecs(secs: TreeSec[]): Array<{ name: string; count: number; kids: TreeSec[] | null }> {
  const out: Array<{ name: string; count: number; kids: TreeSec[] | null }> = [];
  const idx: Record<string, { name: string; count: number; kids: TreeSec[] }> = {};
  secs.forEach((sc) => {
    const p = secParent(sc.name);
    if (!p) {
      out.push({ name: sc.name, count: sc.count, kids: null });
      return;
    }
    if (!idx[p]) {
      idx[p] = { name: SEC2NAME[p], count: 0, kids: [] };
      out.push(idx[p]);
    }
    idx[p].count += sc.count;
    idx[p].kids.push(sc);
  });
  out.sort((a, b) => cmpNum(a.name, b.name));
  return out;
}

function gSumHTML(
  g: { g: string; items: RegListItem[] },
  secOnly: boolean,
  gsumMap: Record<string, GSumEntry>
): string {
  const d = gsumMap[g.g];
  if (!d) return '';
  const q = esc;
  const ns = secOnly ? [] : d.nodes || [];
  const hasBr = ns.some((n) => n.br);
  const renderNode = (n: { d: string; e: string; k?: string }, i: number) =>
    `${i ? '<i class="garr">→</i>' : ''}<span class="gnode k${q(n.k || 'ok')}" style="--i:${i}"><b>${q(n.d)}</b>${q(n.e)}</span>`;

  let nd = '';
  if (hasBr) {
    const ord: string[] = [];
    const by: Record<string, typeof ns> = {};
    ns.forEach((n) => {
      const b = n.br || '其他';
      if (!by[b]) {
        by[b] = [];
        ord.push(b);
      }
      by[b].push(n);
    });
    nd = ord
      .map(
        (b) =>
          `<span class="gbrrow"><i class="gbrlab" title="${q(b)}">${q(b)}</i>${by[b].map(renderNode).join('')}</span>`
      )
      .join('');
  } else {
    nd = ns.map(renderNode).join('');
  }

  const ord = ['现行', '已被修改', '已废止', '征求意见', '尚未生效', '部分失效', '试点结束'];
  const counts: Record<string, number> = {};
  const listForStats = secOnly ? g.items || [] : d.all && d.all.length ? d.all : g.items || [];
  listForStats.forEach((it) => {
    const k = it.s || '未标状态';
    counts[k] = (counts[k] || 0) + 1;
  });
  const stStr = ord
    .filter((k) => counts[k])
    .map((k) => `${k} ${counts[k]}`)
    .join(' · ');

  const rl = d.rel || [];
  const rels = rl.length
    ? `<div class="grel"><div class="grel-h"><span class="gsum-lab">关联法规</span><span class="grel-n">正文引用关系 · ${rl.length} 条</span></div>${rl
        .map((z) => {
          const k =
            z.s === '现行'
              ? 'ko'
              : z.s === '征求意见'
                ? 'kd'
                : z.s === '已被修改'
                  ? 'kx'
                  : z.s === '已废止'
                    ? 'kz'
                    : '';
          return `<div class="grel-row"><i class="grel-d">${q(z.d || '')}</i><i class="grel-s ${k}">${q(z.s || '')}</i><span class="grel-t" title="${q(z.t)}">${q(z.t)}</span><span class="grel-w" title="${q(z.why || '')}">${q(z.why || '')}</span></div>`;
        })
        .join('')}</div>`
    : '';

  const secs = (d.parts || [{ lab: '主要内容', kind: 'now', text: d.main || '' }])
    .map(
      (p, i) =>
        `<div class="gsum-sec k${q(p.kind || 'now')}" style="--i:${i}"><span class="gsum-lab ${q(p.kind || 'now')}">${q(p.lab)}</span><span class="gsum-main">${q(p.text)}</span></div>`
    )
    .join('');

  const cnt = secOnly ? `本节 ${(g.items || []).length} 条 · 完整沿革见 1.2 药品管理` : `全库 ${d.n} 条`;
  const mega = d.typ === 'mega';
  const head = mega
    ? `<div class="gsum-line"><span class="gsum-lab">收录概况</span><span class="gsum-span">${secOnly ? cnt : `${q(d.span || '')} · ${cnt}`}</span><span class="gsum-stats">${q(stStr)}</span></div>`
    : `<div class="gsum-line"><span class="gsum-lab">${secOnly ? '本节成员' : '历史沿革'}</span><span class="gsum-span">${secOnly ? cnt : `${q(d.span || '')} · ${cnt}`}</span><span class="gsum-stats">${q(stStr)}</span></div>${d.succ ? `<div class="gsum-dead">${q(d.succ)}</div>` : ''}<div class="gsum-nodes">${nd}</div>`;

  return `<div class="gsum">${head}${secs}${rels}${d.cur ? `<div class="gsum-cur">${q(d.cur)}</div>` : ''}</div>`;
}

function buildSecBlockHTML(
  name: string,
  rawItems: RegListItem[],
  gsumMap: Record<string, GSumEntry>,
  dstatMap: Record<string, string>
): string {
  let items = rawItems;
  if (name === '1.8.2 MAH 全面实施') {
    const flat: Record<string, number> = {
      中华人民共和国药品管理法: 1,
      药品注册管理办法: 1,
      药品生产监督管理办法: 1,
      药品经营和使用质量监督管理办法: 1,
    };
    items = items
      .filter((x) => !(x.g === '中华人民共和国药品管理法' && String(x.t || '').includes('贯彻实施')))
      .map((x) => (flat[x.g] ? { ...x, g: '' } : x));
  }

  const gmap: Record<string, { g: string; gt: string; gtx: string; items: RegListItem[] }> = {};
  const gorder: string[] = [];
  items.forEach((x) => {
    const k = x.g ? `G|${x.g}` : `S|${x.i}`;
    if (!gmap[k]) {
      gmap[k] = { g: x.g || '', gt: x.gt || 's', gtx: '独立', items: [] };
      gorder.push(k);
    }
    gmap[k].items.push(x);
  });

  const gs = gorder.map((k) => {
    const o = gmap[k];
    o.items.sort(
      BYROW612(name)
        ? (a, b) => (a.d || '').localeCompare(b.d || '')
        : (a, b) => (b.d || '').localeCompare(a.d || '')
    );
    const ga = (o.g && gsumMap[o.g]) || undefined;
    const n = (ga && ga.n) || o.items.length;
    const gm = o.items.length > 1 || ((ga && ga.all ? ga.all.length : 0) > 1) ? 1 : 0;
    const mx = o.items.length ? o.items[0].d || '' : '';
    const mn = o.items.length ? o.items[0].row || 0 : 9e9;
    return { ...o, n, gm, mx, mn };
  });

  gs.sort(
    BYROW612(name)
      ? (a, b) => ord612(a.g) - ord612(b.g)
      : (a, b) => String(b.mx || '').localeCompare(String(a.mx || ''))
  );

  const multi = gs.filter((g) => g.gm).length;
  let h = `<div class="sec"><div class="sechd"><h2>${esc(name)}</h2><div class="m">${items.length} 行 · ${gs.length} 组（多成员 ${multi}）</div></div>`;

  gs.forEach((g) => {
    const secOnly = name === '1.8.2 MAH 全面实施' && g.g === '中华人民共和国药品管理法';
    h +=
      `<div class="grp g${esc(g.gt || 's')}${g.gm ? ' many' : ''}"><div class="ghd"><span class="gdot"></span>` +
      (g.g
        ? `<span class="gname" title="${esc(g.g)}">${esc(g.g.length > 34 ? `${g.g.slice(0, 32)}…` : g.g)}</span>`
        : '') +
      `<span class="gmeta">${g.n || g.items.length} 条</span></div>` +
      (g.g && GD_612[g.g] ? `<div class="gdesc">${esc(GD_612[g.g])}</div>` : '') +
      (g.gm ? gSumHTML(g, secOnly, gsumMap) : '') +
      '<table><tbody>';

    const d = (g.g && gsumMap[g.g]) || undefined;
    const all = secOnly ? [] : (d && d.all) || [];
    const drop: Record<number, number> = {};
    if (!secOnly && d && d.drop) d.drop.forEach((r) => (drop[r] = 1));

    const xm: Record<number, string> = {};
    const xa: Record<number, { m: number; s: string }> = {};
    all.forEach((a) => {
      if (a.xm) xm[a.r] = a.xm;
      if (a.xsum || a.mxt) xa[a.r] = { m: a.mxt || 0, s: a.xsum || '' };
    });

    const have: Record<number, number> = {};
    g.items.forEach((x) => {
      if (!drop[x.row]) have[x.row] = 1;
    });

    const rows: Array<{ x: RegListItem; here: number; sec: string }> = [];
    g.items.forEach((x) => {
      if (!drop[x.row]) rows.push({ x, here: 1, sec: x.sec || '' });
    });
    all.forEach((a) => {
      if (have[a.r]) return;
      rows.push({
        x: {
          i: a.i,
          row: a.r,
          d: a.d,
          s: a.s,
          e: a.e || '',
          t: a.t,
          rel: a.rel || '',
          mxt: a.mxt || 0,
          xsum: a.xsum || '',
          g: g.g,
          gt: g.gt,
          hl: '',
          why: '',
        },
        here: 0,
        sec: a.sec || '',
      });
    });

    rows.sort((p, q) => {
      const k = String(q.x.d || '').localeCompare(String(p.x.d || ''));
      return k !== 0 ? k : (q.x.row || 0) - (p.x.row || 0);
    });

    const dk = (t: string) => {
      let k = String(t || '').replace(/\s+/g, '');
      k = k.replace(/[（(]国发〔\d{4}〕\d+号[）)]/g, '').replace(/国发〔\d{4}〕\d+号/g, '');
      k = k.replace(/[（(]\d{4}年第\d+号[）)]/g, '');
      return k.replace(/[（）()《》〈〉\[\]【】〔〕,，。:：;；、\-—_]/g, '');
    };
    const seenD: Record<string, number> = {};
    const deduped: typeof rows = [];
    rows.forEach((r) => {
      const key = `${dk(r.x.t)}|${r.x.d || ''}|${r.x.s || ''}`;
      if (seenD[key] !== undefined) {
        if (r.here && !deduped[seenD[key]].here) deduped[seenD[key]] = r;
        return;
      }
      seenD[key] = deduped.length;
      deduped.push(r);
    });

    deduped.forEach((r) => {
      const x = r.x;
      const sl = stLabel(x);
      const xmText = (xm[x.row] || '').replace(/\s*定稿状态：[^。]*。/g, '');
      const ai = xa[x.row] || { m: 0, s: '' };
      const mxt = x.mxt || ai.m;
      const xsum = x.xsum || ai.s;
      const ds = dstatMap[String(x.row)];
      const xsum2 = (xsum || '').replace(/\s*定稿状态：[^。]*。/g, '');
      const relBody =
        (xmText
          ? xmText + (xsum2 ? `\n\n${xsum2}` : mxt ? '' : `\n\n本条要点：${x.rel || '暂无说明'}`)
          : (x.rel || '').replace(/\s*定稿状态：[^。]*。/g, '')) + (ds ? `\n\n定稿状态：${ds}` : '');
      const rt = xmText ? '为何在本组' : '章节关联';
      const cls = `${relBody ? 'hasrel ' : ''}${r.here ? '' : 'xsec'}`;
      h +=
        `<tr data-id="${esc(x.i)}"${cls ? ` class="${cls}"` : ''}${relBody ? ` data-rel="${esc(relBody)}" data-relt="${rt}"` : ''}>` +
        `<td class="no">${x.row - 1}</td>` +
        `<td class="dt">${esc(x.d || '—')}</td>` +
        `<td class="st">${x.s ? `<span class="sp sp-${stCls(x.s)}" title="${esc(sl.tip)}">${esc(sl.txt)}</span>` : ''}</td>` +
        `<td class="ti">${x.hl || esc(x.t)}${x.why ? `<span class="whytip">${esc(x.why)}</span>` : ''}</td>` +
        `</tr>`;
    });

    h += '</tbody></table></div>';
  });

  return `${h}</div>`;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  active,
  stats,
  tree,
  sugpool,
  uiv2,
  filterState,
  listData,
  findData,
  onUpdateFilter,
  onOpenDetail,
  searchInputRef,
}) => {
  const [localQ, setLocalQ] = useState(filterState.q);
  const [sugList, setSugList] = useState<string[]>([]);
  const [sugOpen, setSugOpen] = useState(false);
  const [sugIdx, setSugIdx] = useState(-1);
  const [openChapMobile, setOpenChapMobile] = useState('');
  const [openGrp, setOpenGrp] = useState('');
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width:760px)').matches : false
  );

  const searchTimerRef = useRef<number | null>(null);
  const sugTimerRef = useRef<number | null>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    setLocalQ(filterState.q);
  }, [filterState.q]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width:760px)');
    const onResize = () => {
      setIsMobile(mq.matches);
      if (!mq.matches) setOpenChapMobile('');
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Hover floating popover (#relpop) for tr[data-rel]
  useEffect(() => {
    let pop: HTMLDivElement | null = document.getElementById('relpop') as HTMLDivElement | null;
    let hideT = 0;
    let cur: HTMLElement | null = null;

    const build = () => {
      if (pop) return pop;
      pop = document.createElement('div');
      pop.id = 'relpop';
      pop.innerHTML =
        '<div class="rph"><span class="rpt">章节关联</span><span class="rpx">移开收起 · 点击整行看完整详情</span></div><div class="rpb"></div>';
      document.body.appendChild(pop);
      pop.addEventListener('mouseenter', () => window.clearTimeout(hideT));
      pop.addEventListener('mouseleave', () => hide());
      return pop;
    };

    const place = (tr: HTMLElement) => {
      const r = tr.getBoundingClientRect();
      const p = build();
      p.classList.remove('on');
      const rpb = p.querySelector('.rpb');
      const rpt = p.querySelector('.rpt');
      if (rpb) rpb.textContent = tr.getAttribute('data-rel') || '';
      if (rpt) rpt.textContent = tr.getAttribute('data-relt') || '章节关联';
      const w = Math.min(600, Math.max(300, r.width * 0.82));
      p.style.width = `${w}px`;
      const left = Math.min(Math.max(12, r.left + 56), window.innerWidth - w - 12);
      const below = r.bottom + 9;
      const ph = p.offsetHeight || 150;
      const above = below + ph > window.innerHeight - 12;
      p.classList.toggle('above', above);
      p.classList.toggle('below', !above);
      p.style.left = `${Math.max(12, left)}px`;
      p.style.top = `${above ? Math.max(12, r.top - ph - 9) : below}px`;
      window.requestAnimationFrame(() => p.classList.add('on'));
    };

    const hide = () => {
      hideT = window.setTimeout(() => {
        if (pop) pop.classList.remove('on');
        cur = null;
      }, 130);
    };

    const show = (tr: HTMLElement) => {
      window.clearTimeout(hideT);
      if (cur === tr && pop && pop.classList.contains('on')) return;
      cur = tr;
      place(tr);
    };

    const onOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const tr = target?.closest?.('#cards tr[data-rel]') as HTMLElement | null;
      if (tr) show(tr);
    };
    const onOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const tr = target?.closest?.('#cards tr[data-rel]') as HTMLElement | null;
      if (!tr) return;
      const to = e.relatedTarget as Node | null;
      if (to && (tr.contains(to) || (pop && pop.contains(to)))) return;
      hide();
    };
    const onScroll = () => {
      if (pop) pop.classList.remove('on');
    };

    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseout', onOut);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(hideT);
      if (pop) pop.classList.remove('on');
    };
  }, []);

  const chapters = useMemo(
    () => (tree?.chapters || []).slice().sort((a, b) => cmpNum(a.name, b.name)),
    [tree]
  );

  const filterOptions = useMemo(() => {
    const kk = stats?.kinds || {};
    const ss = stats?.status || {};
    const oo = stats?.orgs || {};
    const ll = stats?.levels || {};
    const cc = stats?.chains || {};
    const LVL: Record<string, number> = {
      法律: 1,
      行政法规: 2,
      部门规章: 3,
      规范性文件: 4,
      '指导原则/工作文件': 5,
    };
    return {
      kinds: Object.keys(kk)
        .sort((a, b) => kk[b] - kk[a])
        .map((k) => ({ value: k, label: `${k}（${kk[k]}）` })),
      levels: Object.keys(ll)
        .sort((a, b) => (LVL[a] || 9) - (LVL[b] || 9))
        .map((k) => ({ value: k, label: `${k}（${ll[k]}）` })),
      chains: CHAIN_RULES.filter((r) => cc[r[0]]).map((r) => ({
        value: r[0],
        label: `${r[0]}（${cc[r[0]]}）`,
      })),
      statuses: Object.keys(ss)
        .sort((a, b) => ss[b] - ss[a])
        .map((k) => ({ value: k, label: `${k}（${ss[k]}）` })),
      orgs: Object.keys(oo)
        .sort((a, b) => oo[b] - oo[a])
        .map((k) => ({ value: k, label: `${k}（${oo[k]}）` })),
    };
  }, [stats]);

  const cardsHtml = useMemo(() => {
    if (filterState.mode === 'full') return '';
    if (!listData || !listData.secs) return '';
    return listData.secs
      .map((sec) => buildSecBlockHTML(sec.name, sec.items, uiv2.gsum || {}, uiv2.dstat || {}))
      .join('');
  }, [filterState.mode, listData, uiv2]);

  // Delegate clicks on dynamically generated #cards rows
  useEffect(() => {
    const el = cardsRef.current;
    if (!el || filterState.mode === 'full') return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const tr = target?.closest?.('tbody tr[data-id], tr[data-id]') as HTMLElement | null;
      if (tr && tr.dataset.id) {
        onOpenDetail(tr.dataset.id);
      }
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [cardsHtml, filterState.mode, onOpenDetail]);

  const handleSearchInput = (v: string) => {
    setLocalQ(v);
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    searchTimerRef.current = window.setTimeout(() => {
      onUpdateFilter({ q: v, page: 1 });
    }, 320);

    if (sugpool && filterState.mode !== 'full') {
      if (sugTimerRef.current) window.clearTimeout(sugTimerRef.current);
      sugTimerRef.current = window.setTimeout(() => {
        if (v.trim().length >= 2) {
          const list = suggest(sugpool, v, 8);
          setSugList(list);
          setSugOpen(list.length > 0);
          setSugIdx(-1);
        } else {
          setSugOpen(false);
        }
      }, 70);
    } else {
      setSugOpen(false);
    }
  };

  const pickSug = (v: string) => {
    setLocalQ(v);
    setSugOpen(false);
    onUpdateFilter({ q: v, page: 1 });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setSugOpen(false);
      return;
    }
    if (!sugOpen || !sugList.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setSugIdx((prev) =>
        e.key === 'ArrowDown' ? Math.min(prev + 1, sugList.length - 1) : Math.max(prev - 1, 0)
      );
    } else if (e.key === 'Enter' && sugIdx >= 0 && sugList[sugIdx]) {
      e.preventDefault();
      pickSug(sugList[sugIdx]);
    }
  };

  const isFullEmptyQuery = filterState.mode === 'full' && !filterState.q.trim();
  const parsedQ = parse(localQ);

  // Count line & pager
  let countLineText = '';
  let pages = 1;
  let pagerInfo = '';
  let showEmpty = false;
  let emptyMode: 'none' | 'fullHint' | 'fullNoHit' | 'listNoHit' = 'none';

  if (filterState.mode === 'full') {
    if (isFullEmptyQuery) {
      countLineText =
        '全文检索：在上方搜索框输入正文里的词（如「安慰剂」「生物利用度」），会搜法规原文并标出出处。';
      showEmpty = true;
      emptyMode = 'fullHint';
    } else if (findData) {
      pages = findData.pages || 1;
      countLineText = `“${findData.q || ''}” 在正文中命中 ${findData.total} 处 · 第 ${findData.page}/${pages} 页（全文检索 ${findData.ndoc} 份原文）`;
      pagerInfo = `${findData.total} 处 / ${pages} 页`;
      if (!findData.hits?.length) {
        showEmpty = true;
        emptyMode = 'fullNoHit';
      }
    }
  } else if (listData) {
    pages = listData.pages || 1;
    const ps = listData.ps || 3;
    const scope = filterState.sec
      ? ` · 章节：${filterState.sec}`
      : filterState.chap
        ? ` · ${filterState.chap}`
        : '';
    const qq = (listData.q || '').trim();
    if (qq) {
      countLineText = `“${qq}” 命中 ${listData.hits} 条索引条目 · ${listData.secTotal} 节${scope} · 第 ${listData.page}/${pages} 页（每页 ${ps} 节）`;
    } else {
      countLineText = `共 ${listData.total} 条索引条目 · ${listData.secTotal} 节${scope} · 第 ${listData.page}/${pages} 页（每页 ${ps} 节）`;
    }
    pagerInfo = `${listData.secTotal} 节 / ${pages} 页`;
    if (!listData.total) {
      showEmpty = true;
      emptyMode = 'listNoHit';
    }
  }

  const pageNumbers: number[] = [];
  const lo = Math.max(1, filterState.page - 3);
  const hi = Math.min(pages, filterState.page + 3);
  for (let i = lo; i <= hi; i++) pageNumbers.push(i);

  const sideCurLabel = isMobile ? filterState.sec || filterState.chap || '全部法规' : '';

  return (
    <section id="view-library" className={`view${active ? ' on' : ''}`}>
      <div className="lib">
        <aside className={`side${isMobile && openChapMobile ? ' hasopen' : ''}`} id="side">
          <h3 id="sideTog">
            章节目录
            <span className="cur" id="sideCur">
              {sideCurLabel}
            </span>
            <i className="arw" />
          </h3>
          <ul className="tree" id="tree" ref={treeRef}>
            <li
              className={`allrow${filterState.sec === '' && filterState.chap === '' ? ' on' : ''}`}
              onClick={() => {
                if (isMobile) setOpenChapMobile('');
                onUpdateFilter({ chap: '', sec: '', page: 1 });
              }}
            >
              全部法规<span className="cnt">{stats?.total || 0}</span>
            </li>
            {chapters.map((c) => {
              const ex = isMobile && openChapMobile === c.name;
              const sortedSecs = c.secs.slice().sort((a, b) => cmpNum(a.name, b.name));
              const grouped = groupSecs(sortedSecs);
              return (
                <React.Fragment key={c.name}>
                  <li
                    className={`chaprow${filterState.chap === c.name && filterState.sec === '' ? ' on' : ''}${ex ? ' exp' : ''}`}
                    onClick={() => {
                      if (isMobile) {
                        setOpenChapMobile((prev) => (prev === c.name ? '' : c.name));
                      }
                      onUpdateFilter({ chap: c.name, sec: '', page: 1 });
                    }}
                  >
                    {c.name}
                    <span className="cnt">{c.count}</span>
                  </li>
                  {grouped.map((g) => {
                    if (!g.kids) {
                      return (
                        <li
                          key={g.name}
                          className={`secrow${filterState.sec === g.name ? ' on' : ''}${ex ? ' show' : ''}`}
                          onClick={() => {
                            onUpdateFilter({ chap: '', sec: g.name, page: 1 });
                            if (isMobile) {
                              const lh2 = document.querySelector('.listhead');
                              if (lh2) {
                                const off2 = lh2.getBoundingClientRect().top + window.pageYOffset - 96;
                                window.scrollTo({ top: off2, behavior: 'smooth' });
                              }
                            }
                          }}
                        >
                          {g.name}
                          <span className="cnt">{g.count}</span>
                        </li>
                      );
                    }
                    const isGrpOpen =
                      openGrp === g.name || g.kids.some((k) => k.name === filterState.sec);
                    return (
                      <React.Fragment key={g.name}>
                        <li
                          className={`grprow${isGrpOpen ? ' exp' : ''}`}
                          onClick={() => setOpenGrp((prev) => (prev === g.name ? '' : g.name))}
                        >
                          {g.name}
                          <span className="cnt">{g.count}</span>
                        </li>
                        {g.kids.map((sc) => (
                          <li
                            key={sc.name}
                            className={`secrow sec3${filterState.sec === sc.name ? ' on' : ''}${isGrpOpen ? ' show' : ''}`}
                            onClick={() => {
                              onUpdateFilter({ chap: '', sec: sc.name, page: 1 });
                              if (isMobile) {
                                const lh2 = document.querySelector('.listhead');
                                if (lh2) {
                                  const off2 = lh2.getBoundingClientRect().top + window.pageYOffset - 96;
                                  window.scrollTo({ top: off2, behavior: 'smooth' });
                                }
                              }
                            }}
                          >
                            {sc.name}
                            <span className="cnt">{sc.count}</span>
                          </li>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </ul>
        </aside>

        <div>
          <div className="listhead">
            <div className="sw">
              <input
                ref={searchInputRef}
                id="search"
                type="search"
                autoComplete="off"
                value={localQ}
                onChange={(e) => handleSearchInput(e.target.value)}
                onBlur={() => window.setTimeout(() => setSugOpen(false), 160)}
                onKeyDown={handleSearchKeyDown}
                placeholder={
                  filterState.mode === 'full'
                    ? '搜法规正文里的词，如「安慰剂」「生物利用度」'
                    : '搜法规名、文号、机关；多个词用空格分开'
                }
              />
              <div
                className="sugbox"
                id="sugbox"
                style={{ display: sugOpen && sugList.length ? 'block' : 'none' }}
              >
                {sugList.map((s, idx) => (
                  <div
                    key={s}
                    className={`sugit${idx === sugIdx ? ' on' : ''}`}
                    data-v={s}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickSug(s);
                    }}
                    dangerouslySetInnerHTML={{ __html: mark(s, parsedQ) }}
                  />
                ))}
              </div>
            </div>

            <span className="ftmode">
              <button
                type="button"
                data-m="title"
                className={filterState.mode === 'title' ? 'on' : ''}
                title="按法规名、文号、机关检索"
                onClick={() => onUpdateFilter({ mode: 'title', page: 1 })}
              >
                法规名
              </button>
              <button
                type="button"
                data-m="full"
                className={filterState.mode === 'full' ? 'on' : ''}
                title="搜索法规原文正文，并标出出处"
                onClick={() => onUpdateFilter({ mode: 'full', page: 1 })}
              >
                全文
              </button>
            </span>

            <select
              id="sort"
              title="分组明细按表内顺序展示"
              value={filterState.sort}
              onChange={(e) => onUpdateFilter({ sort: e.target.value, page: 1 })}
            >
              <option value="row">表内顺序（分组视图）</option>
            </select>
          </div>

          <div className="filters">
            <select
              id="f-kind"
              value={filterState.kind}
              onChange={(e) => onUpdateFilter({ kind: e.target.value, page: 1 })}
            >
              <option value="">全部类型</option>
              {filterOptions.kinds.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              id="f-level"
              value={filterState.level}
              onChange={(e) => onUpdateFilter({ level: e.target.value, page: 1 })}
            >
              <option value="">全部效力层级</option>
              {filterOptions.levels.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              id="f-chain"
              value={filterState.chain}
              onChange={(e) => onUpdateFilter({ chain: e.target.value, page: 1 })}
            >
              <option value="">全部专题链</option>
              {filterOptions.chains.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              id="f-status"
              value={filterState.status}
              onChange={(e) => onUpdateFilter({ status: e.target.value, page: 1 })}
            >
              <option value="">全部状态</option>
              {filterOptions.statuses.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              id="f-org"
              value={filterState.org}
              onChange={(e) => onUpdateFilter({ org: e.target.value, page: 1 })}
            >
              <option value="">全部机关</option>
              {filterOptions.orgs.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="count-line" id="count-line">
            {countLineText}
          </div>

          {filterState.mode === 'full' ? (
            <div className="cards" id="cards">
              {!isFullEmptyQuery &&
                (findData?.hits || []).map((h, idx) => {
                  const src = h.sec || h.ch || '未分节';
                  const meta = [src, h.d, h.o].filter(Boolean).join(' · ');
                  return (
                    <div key={`${h.i}-${h.did}-${idx}`} className="ftcard">
                      <div className="ft-h">
                        <span
                          className="ft-t"
                          data-id={h.i || ''}
                          onClick={() => h.i && onOpenDetail(h.i)}
                        >
                          {h.t || '（未入索引的独立文档）'}
                        </span>
                        {h.s ? <span className="ft-badge">{h.s}</span> : null}
                      </div>
                      <div className="ft-src">
                        来源：<b>{meta}</b>
                      </div>
                      <div className="ft-snip" dangerouslySetInnerHTML={{ __html: h.snippet }} />
                      {h.i ? (
                        <div className="ft-go" onClick={() => onOpenDetail(h.i)}>
                          查看法规详情 →
                        </div>
                      ) : null}
                    </div>
                  );
                })}
            </div>
          ) : (
            <div
              className="cards"
              id="cards"
              ref={cardsRef}
              dangerouslySetInnerHTML={{ __html: cardsHtml }}
            />
          )}

          <div className="empty" id="empty" style={{ display: showEmpty ? 'block' : 'none' }}>
            {emptyMode === 'fullHint' && '输入关键词，搜索 8,165 份法规原文的正文内容'}
            {emptyMode === 'fullNoHit' &&
              `正文里没有找到「${findData?.q || ''}」。换个词试试，或切回「法规名」模式按标题搜。`}
            {emptyMode === 'listNoHit' &&
              (listData?.q ? (
                <>
                  没有匹配「{listData.q}」的法规。
                  <div className="ehint">
                    多个词要用空格分开，且每个词都要命中；去掉括号与年份往往能捞回更多；机关可试简称（药监局、CDE）。
                  </div>
                </>
              ) : (
                '未找到匹配的法规'
              ))}
          </div>

          {!isFullEmptyQuery && (
            <div className="pager" id="pager">
              <button
                type="button"
                disabled={filterState.page <= 1}
                onClick={() => {
                  onUpdateFilter({ page: 1 });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                首页
              </button>
              <button
                type="button"
                disabled={filterState.page <= 1}
                onClick={() => {
                  onUpdateFilter({ page: filterState.page - 1 });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                上一页
              </button>
              {pageNumbers.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={p === filterState.page ? 'on' : ''}
                  onClick={() => {
                    onUpdateFilter({ page: p });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                disabled={filterState.page >= pages}
                onClick={() => {
                  onUpdateFilter({ page: filterState.page + 1 });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                下一页
              </button>
              <button
                type="button"
                disabled={filterState.page >= pages}
                onClick={() => {
                  onUpdateFilter({ page: pages });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                末页
              </button>
              <span className="info">{pagerInfo}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
