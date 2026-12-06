import { useCallback, useEffect, useRef, useState } from 'react';
import { CdeFaqView } from './components/CdeFaqView';
import { DetailDrawer } from './components/DetailDrawer';
import { GraphView } from './components/GraphView';
import { LibraryView } from './components/LibraryView';
import { OverviewView } from './components/OverviewView';
import { ApiError, PortalAPI } from './lib/portalApi';
import type { PoolEntry } from './lib/searchCore';
import type {
  CdeFaqData,
  FindResponse,
  GraphData,
  ItemDetail,
  LatestItem,
  LibraryFilterState,
  ListResponse,
  LocalMapData,
  PortalView,
  StatsData,
  TreeData,
  Uiv2Data,
} from './types/portal';

const DEFAULT_FILTER: LibraryFilterState = {
  q: '',
  chap: '',
  sec: '',
  kind: '',
  level: '',
  chain: '',
  status: '',
  org: '',
  sort: 'row',
  mode: 'title',
  page: 1,
};

function parseInitialHash(): { view: PortalView; filter: LibraryFilterState } {
  const raw = (typeof window !== 'undefined' ? window.location.hash : '').replace(/^#/, '');
  const qi = raw.indexOf('?');
  const v = qi > 0 ? raw.slice(0, qi) : raw;
  const ps = qi > 0 ? raw.slice(qi + 1) : '';
  const filter: LibraryFilterState = { ...DEFAULT_FILTER };
  if (ps) {
    ps.split('&').forEach((kv) => {
      const eq = kv.indexOf('=');
      if (eq < 0) return;
      const k = kv.slice(0, eq);
      const val = decodeURIComponent(kv.slice(eq + 1));
      if (k === 'sec') filter.sec = val;
      else if (k === 'chap') filter.chap = val;
      else if (k === 'q') filter.q = val;
      else if (k === 'kind') filter.kind = val;
      else if (k === 'level') filter.level = val;
      else if (k === 'chain') filter.chain = val;
      else if (k === 'status') filter.status = val;
      else if (k === 'org') filter.org = val;
      else if (k === 'sort') filter.sort = val;
      else if (k === 'page') filter.page = parseInt(val, 10) || 1;
    });
  }
  const view: PortalView =
    v === 'library' || v === 'graph' || v === 'cdefaq' ? v : 'overview';
  return { view, filter };
}

export default function App() {
  const initial = useRef(parseInitialHash());

  const [view, setView] = useState<PortalView>(initial.current.view);
  const [filterState, setFilterState] = useState<LibraryFilterState>(initial.current.filter);

  const [stats, setStats] = useState<StatsData | null>(null);
  const [tree, setTree] = useState<TreeData | null>(null);
  const [latest, setLatest] = useState<LatestItem[]>([]);
  const [sugpool, setSugpool] = useState<PoolEntry[] | null>(null);
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [uiv2, setUiv2] = useState<Uiv2Data>({ gsum: {}, dstat: {} });
  const [cdeFaq, setCdeFaq] = useState<CdeFaqData | null>(null);
  const [localmap, setLocalmap] = useState<LocalMapData>({ L: {}, A: {} });

  const [listData, setListData] = useState<ListResponse | null>(null);
  const [findData, setFindData] = useState<FindResponse | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [detailItem, setDetailItem] = useState<ItemDetail | null>(null);

  const [tipMsg, setTipMsg] = useState('');
  const [tipOn, setTipOn] = useState(false);
  const tipTimerRef = useRef<number | null>(null);

  const overviewSearchRef = useRef<HTMLInputElement | null>(null);
  const librarySearchRef = useRef<HTMLInputElement | null>(null);

  const showTip = useCallback((msg: string, ms = 4000) => {
    setTipMsg(msg);
    setTipOn(true);
    if (tipTimerRef.current) window.clearTimeout(tipTimerRef.current);
    tipTimerRef.current = window.setTimeout(() => setTipOn(false), ms);
  }, []);

  const handleApiError = useCallback(
    (err: unknown) => {
      console.error(err);
      const ae = err as ApiError;
      if (ae && ae.rate) {
        showTip(`请求过于频繁，请稍候 ${ae.retry || 60} 秒再试`, 6000);
        return;
      }
      if (ae && ae.stale) {
        showTip('访问凭据已失效，请稍后重试；若仍失败请刷新页面', 8000);
        return;
      }
      showTip('读取失败，请刷新页面重试', 5000);
    },
    [showTip]
  );

  // Initial base data load
  useEffect(() => {
    Promise.all([PortalAPI.stats(), PortalAPI.tree()])
      .then(([st, tr]) => {
        setStats(st);
        setTree(tr);
        const totalStr = (st.total || 0).toLocaleString();
        document.title = `中国药品法规索引 · 全量 ${totalStr} 条`;
      })
      .catch(handleApiError);

    PortalAPI.latest(20)
      .then((r) => setLatest(r.items || []))
      .catch(() => {});

    PortalAPI.sugpool()
      .then((r) => setSugpool(r.pool || null))
      .catch(() => {});

    PortalAPI.uiv2()
      .then((u) => setUiv2(u))
      .catch(() => {});

    PortalAPI.localmap()
      .then((lm) => setLocalmap(lm))
      .catch(() => {});

    PortalAPI.cdefaq()
      .then((fq) => setCdeFaq(fq))
      .catch(() => {});
  }, [handleApiError]);

  // Lazy-load graph data when entering graph view
  useEffect(() => {
    if (view !== 'graph' || graph) return;
    PortalAPI.graph()
      .then((g) => setGraph(g))
      .catch(handleApiError);
  }, [view, graph, handleApiError]);

  // Fetch library list or fulltext results when in library view or filter changes
  useEffect(() => {
    if (view !== 'library') return;
    const ps = window.innerWidth < 760 ? 4 : 3;
    let cancelled = false;
    if (filterState.mode === 'full') {
      const q = filterState.q.trim();
      if (!q) return;
      PortalAPI.find({ page: filterState.page, ps, q })
        .then((res) => {
          if (!cancelled) setFindData(res);
        })
        .catch(handleApiError);
    } else {
      PortalAPI.list({
        page: filterState.page,
        ps,
        q: filterState.q.trim(),
        ch: filterState.chap,
        sec: filterState.sec,
        kind: filterState.kind,
        level: filterState.level,
        chain: filterState.chain,
        status: filterState.status,
        org: filterState.org,
        sort: filterState.sort,
      })
        .then((res) => {
          if (!cancelled) setListData(res);
        })
        .catch(handleApiError);
    }
    return () => {
      cancelled = true;
    };
  }, [view, filterState, handleApiError]);

  // URL hash sync
  useEffect(() => {
    let h = '#overview';
    if (view === 'cdefaq') {
      h = '#cdefaq';
    } else if (view === 'library' || view === 'graph') {
      const p: string[] = [];
      if (filterState.sec) p.push(`sec=${encodeURIComponent(filterState.sec)}`);
      else if (filterState.chap) p.push(`chap=${encodeURIComponent(filterState.chap)}`);
      if (filterState.q) p.push(`q=${encodeURIComponent(filterState.q)}`);
      if (filterState.kind) p.push(`kind=${encodeURIComponent(filterState.kind)}`);
      if (filterState.level) p.push(`level=${encodeURIComponent(filterState.level)}`);
      if (filterState.chain) p.push(`chain=${encodeURIComponent(filterState.chain)}`);
      if (filterState.status) p.push(`status=${encodeURIComponent(filterState.status)}`);
      if (filterState.org) p.push(`org=${encodeURIComponent(filterState.org)}`);
      if (filterState.sort && filterState.sort !== 'row')
        p.push(`sort=${encodeURIComponent(filterState.sort)}`);
      if (filterState.page > 1) p.push(`page=${filterState.page}`);
      h = `#${view}${p.length ? `?${p.join('&')}` : ''}`;
    }
    if (h !== (window.location.hash || '')) {
      try {
        window.history.replaceState(null, '', h);
      } catch {
        window.location.hash = h;
      }
    }
  }, [view, filterState]);

  // Global keyboard shortcuts: Escape closes detail; / or Ctrl/Cmd+K focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetailOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = (target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;
      if (e.key === '/' || ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k')) {
        e.preventDefault();
        if (view === 'overview' && overviewSearchRef.current) {
          overviewSearchRef.current.focus();
          overviewSearchRef.current.select();
          return;
        }
        if (view !== 'library') setView('library');
        window.setTimeout(() => {
          librarySearchRef.current?.focus();
          librarySearchRef.current?.select();
        }, 60);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [view]);

  const openDetail = useCallback(
    (id: string) => {
      if (!id) return;
      setDetailOpen(true);
      setDetailLoading(true);
      setDetailError(false);
      setDetailItem(null);
      PortalAPI.item(id)
        .then((it) => {
          setDetailItem(it);
          setDetailLoading(false);
        })
        .catch((e) => {
          setDetailLoading(false);
          setDetailError(true);
          handleApiError(e);
        });
    },
    [handleApiError]
  );

  const handleOverviewSearch = useCallback((q: string) => {
    setFilterState({
      ...DEFAULT_FILTER,
      q,
      page: 1,
    });
    setView('library');
  }, []);

  const handleSelectChapter = useCallback((chap: string) => {
    setFilterState((prev) => ({
      ...prev,
      chap,
      sec: '',
      page: 1,
    }));
    setView('library');
  }, []);

  const handleSelectSection = useCallback((_chap: string, sec: string) => {
    setFilterState((prev) => ({
      ...prev,
      chap: '',
      sec,
      page: 1,
    }));
    setView('library');
  }, []);

  const handleJumpLibraryFromGraph = useCallback((chap: string, sec: string) => {
    setFilterState((prev) => ({
      ...prev,
      chap: sec ? '' : chap,
      sec,
      page: 1,
    }));
    setView('library');
  }, []);

  const handleUpdateFilter = useCallback((patch: Partial<LibraryFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...patch }));
  }, []);

  const totalLabel = stats ? `全量 ${(stats.total || 0).toLocaleString()} 条` : '全量 4,011 条';

  return (
    <>
      <header className="hdr">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
              <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.6" stroke="#fff" strokeWidth="1.7" />
              <path d="M8 9h8M8 12.4h8M8 15.8h4.6" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </span>
          <h1>中国药品法规索引</h1>
          <span className="pill" id="hero-sub">
            {totalLabel}
          </span>
          <span className="upd" id="hdr-upd" title="数据更新于 12-05 22:42">
            更新于 <b>12-05 22:42</b>
          </span>
        </div>
        <nav className="topnav">
          <button
            type="button"
            data-view="overview"
            className={view === 'overview' ? 'on' : ''}
            onClick={() => setView('overview')}
          >
            总览
          </button>
          <button
            type="button"
            data-view="library"
            className={view === 'library' ? 'on' : ''}
            onClick={() => setView('library')}
          >
            法规库
          </button>
          <button
            type="button"
            data-view="graph"
            className={view === 'graph' ? 'on' : ''}
            onClick={() => setView('graph')}
          >
            图谱
          </button>
          <button
            type="button"
            data-view="cdefaq"
            className={view === 'cdefaq' ? 'on' : ''}
            onClick={() => setView('cdefaq')}
          >
            CDE 共性问题
          </button>
        </nav>
      </header>

      <main className={view === 'graph' ? 'wide' : ''}>
        <OverviewView
          active={view === 'overview'}
          stats={stats}
          tree={tree}
          latest={latest}
          sugpool={sugpool}
          onSearch={handleOverviewSearch}
          onSelectChapter={handleSelectChapter}
          onSelectSection={handleSelectSection}
          onOpenDetail={openDetail}
          searchInputRef={overviewSearchRef}
        />

        <LibraryView
          active={view === 'library'}
          stats={stats}
          tree={tree}
          sugpool={sugpool}
          uiv2={uiv2}
          filterState={filterState}
          listData={listData}
          findData={findData}
          onUpdateFilter={handleUpdateFilter}
          onOpenDetail={openDetail}
          searchInputRef={librarySearchRef}
        />

        <GraphView
          active={view === 'graph'}
          graph={graph}
          onJumpLibrary={handleJumpLibraryFromGraph}
          onError={handleApiError}
        />

        <CdeFaqView active={view === 'cdefaq'} faqData={cdeFaq} />
      </main>

      <footer>
        <span className="cr">
          © 2026 中国药品法规索引　章节分类、沿革归组与内容说明均为人工整理成果，受著作权保护。禁止整站镜像、批量抓取与商业转载；引用请注明来源。
        </span>
      </footer>

      <div id="rateTip" className={tipOn ? 'on' : ''}>
        {tipMsg}
      </div>

      <DetailDrawer
        open={detailOpen}
        loading={detailLoading}
        error={detailError}
        item={detailItem}
        localmap={localmap}
        onClose={() => setDetailOpen(false)}
        onJumpSec={(sec) => {
          setDetailOpen(false);
          setFilterState((prev) => ({ ...prev, chap: '', sec, page: 1 }));
          setView('library');
        }}
        onJumpOrg={(org) => {
          setDetailOpen(false);
          setFilterState((prev) => ({ ...prev, org, sec: '', chap: '', page: 1 }));
          setView('library');
        }}
      />
    </>
  );
}
