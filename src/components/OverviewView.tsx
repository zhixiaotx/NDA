import React, { useEffect, useRef, useState } from 'react';
import { SHORT_ORG } from '../lib/portalApi';
import { mark, parse, suggest, type PoolEntry } from '../lib/searchCore';
import type { LatestItem, StatsData, TreeData } from '../types/portal';
import { ChapMindMap } from './ChapMindMap';

interface OverviewViewProps {
  active: boolean;
  stats: StatsData | null;
  tree: TreeData | null;
  latest: LatestItem[];
  sugpool: PoolEntry[] | null;
  onSearch: (q: string) => void;
  onSelectChapter: (chap: string) => void;
  onSelectSection: (chap: string, sec: string) => void;
  onOpenDetail: (id: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  active,
  stats,
  tree,
  latest,
  sugpool,
  onSearch,
  onSelectChapter,
  onSelectSection,
  onOpenDetail,
  searchInputRef,
}) => {
  const [query, setQuery] = useState('');
  const [sugList, setSugList] = useState<string[]>([]);
  const [sugOpen, setSugOpen] = useState(false);
  const [sugIdx, setSugIdx] = useState(-1);

  const yearsRef = useRef<HTMLDivElement>(null);
  const orgsRef = useRef<HTMLDivElement>(null);
  const kindsRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const chartsRef = useRef<Record<string, any>>({});
  const sugTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active || !stats || !window.echarts) return;
    const echarts = window.echarts;

    const initChart = (key: string, el: HTMLDivElement | null) => {
      if (!el) return null;
      if (!chartsRef.current[key]) {
        chartsRef.current[key] = echarts.init(el);
      }
      return chartsRef.current[key];
    };

    const c1 = initChart('years', yearsRef.current);
    if (c1) {
      const years = stats.years || {};
      c1.setOption(
        {
          grid: { left: 44, right: 16, top: 16, bottom: 46 },
          tooltip: { trigger: 'axis' },
          xAxis: {
            type: 'category',
            data: Object.keys(years),
            axisLabel: { fontSize: 9.5, rotate: 50, interval: 4 },
            axisLine: { lineStyle: { color: '#E3E8EF' } },
          },
          yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: '#EEF2F7' } },
            axisLabel: { fontSize: 10 },
          },
          series: [
            {
              type: 'bar',
              data: Object.values(years),
              itemStyle: { color: '#2F6FB2', borderRadius: [3, 3, 0, 0] },
              barMaxWidth: 22,
            },
          ],
        },
        true
      );
    }

    const c2 = initChart('orgs', orgsRef.current);
    if (c2) {
      const orgs = stats.orgs || {};
      const top12 = Object.entries(orgs)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12);
      const fullName: Record<string, string> = {};
      top12.forEach(([k]) => {
        fullName[SHORT_ORG[k] || k] = k;
      });
      c2.setOption(
        {
          grid: { left: 48, right: 18, top: 18, bottom: 66 },
          tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (p: any) => {
              const f = fullName[p[0].name] || p[0].name;
              return `${f}<br/>${p[0].value} 条`;
            },
          },
          xAxis: {
            type: 'category',
            data: top12.map(([k]) => SHORT_ORG[k] || k),
            axisLabel: { fontSize: 10, rotate: 46, interval: 0, color: '#5A6E8C' },
            axisLine: { lineStyle: { color: '#DDE6F2' } },
            axisTick: { show: false },
          },
          yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: '#EEF3F9' } },
            axisLabel: { fontSize: 10, color: '#8A98AD' },
          },
          series: [
            {
              type: 'bar',
              data: top12.map(([, v]) => v),
              barMaxWidth: 26,
              itemStyle: {
                borderRadius: [5, 5, 0, 0],
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: '#5C9BE8' },
                  { offset: 1, color: '#2F6FB2' },
                ]),
              },
              label: { show: true, position: 'top', fontSize: 9.5, color: '#3D5A80' },
            },
          ],
        },
        true
      );
    }

    const c3 = initChart('kinds', kindsRef.current);
    if (c3) {
      const kinds = stats.kinds || {};
      c3.setOption(
        {
          tooltip: { trigger: 'item' },
          legend: {
            type: 'plain',
            bottom: 0,
            textStyle: { fontSize: 9 },
            itemWidth: 9,
            itemHeight: 7,
            itemGap: 6,
          },
          series: [
            {
              type: 'pie',
              roseType: 'radius',
              radius: ['26%', '62%'],
              center: ['50%', '44%'],
              data: Object.entries(kinds)
                .sort((a, b) => b[1] - a[1])
                .map(([name, value]) => ({ name, value })),
              label: { fontSize: 10 },
            },
          ],
        },
        true
      );
    }

    const c4 = initChart('status', statusRef.current);
    if (c4) {
      const sts = stats.status || {};
      c4.setOption(
        {
          tooltip: { trigger: 'item' },
          legend: {
            type: 'plain',
            bottom: 0,
            textStyle: { fontSize: 9 },
            itemWidth: 9,
            itemHeight: 7,
            itemGap: 6,
          },
          series: [
            {
              type: 'pie',
              radius: ['40%', '64%'],
              center: ['50%', '44%'],
              data: Object.entries(sts)
                .sort((a, b) => b[1] - a[1])
                .map(([name, value]) => ({ name, value })),
              label: { fontSize: 10, formatter: '{b} {c}' },
            },
          ],
        },
        true
      );
    }

    const handleResize = () => {
      Object.values(chartsRef.current).forEach((c) => {
        try {
          c.resize();
        } catch {
          // ignore
        }
      });
    };
    window.addEventListener('resize', handleResize);
    // Ensure resize once view becomes visible
    const t = window.setTimeout(handleResize, 40);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(t);
    };
  }, [active, stats]);

  const handleInputChange = (val: string) => {
    setQuery(val);
    if (sugTimerRef.current) window.clearTimeout(sugTimerRef.current);
    if (val.trim().length >= 2 && sugpool) {
      sugTimerRef.current = window.setTimeout(() => {
        const list = suggest(sugpool, val, 8);
        setSugList(list);
        setSugOpen(list.length > 0);
        setSugIdx(-1);
      }, 70);
    } else {
      setSugOpen(false);
      setSugList([]);
      setSugIdx(-1);
    }
  };

  const triggerGo = (overrideQ?: string) => {
    const q = (overrideQ !== undefined ? overrideQ : query).trim();
    if (!q) {
      searchInputRef.current?.focus();
      return;
    }
    setSugOpen(false);
    setQuery(q);
    onSearch(q);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setSugOpen(false);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (sugOpen && sugIdx >= 0 && sugList[sugIdx]) {
        triggerGo(sugList[sugIdx]);
      } else {
        triggerGo();
      }
      return;
    }
    if (!sugOpen || !sugList.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setSugIdx((prev) =>
        e.key === 'ArrowDown' ? Math.min(prev + 1, sugList.length - 1) : Math.max(prev - 1, 0)
      );
    }
  };

  const parsedQuery = parse(query);
  const yearSpan = stats ? Object.keys(stats.years || {}).length : 0;

  return (
    <section id="view-overview" className={`view${active ? ' on' : ''}`}>
      <div className="herosearch" id="herosearch">
        <div className="hs-in">
          <div className="hs-sw">
            <svg className="hs-ico" width="17" height="17" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="#7A8CA3" strokeWidth="1.8" />
              <path d="M15.8 15.8l4.4 4.4" stroke="#7A8CA3" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <input
              ref={searchInputRef}
              id="hsearch"
              type="search"
              autoComplete="off"
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              onBlur={() => window.setTimeout(() => setSugOpen(false), 160)}
              onKeyDown={handleKeyDown}
              placeholder="搜法规名、文号、机关、内容；多个词用空格分开，如「疫苗 生产」"
            />
            <div
              className="sugbox"
              id="hsugbox"
              style={{ display: sugOpen && sugList.length ? 'block' : 'none' }}
            >
              {sugList.map((s, idx) => (
                <div
                  key={s}
                  className={`sugit${idx === sugIdx ? ' on' : ''}`}
                  data-v={s}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    triggerGo(s);
                  }}
                  dangerouslySetInnerHTML={{ __html: mark(s, parsedQuery) }}
                />
              ))}
            </div>
          </div>
          <button id="hs-go" className="hs-go" type="button" onClick={() => triggerGo()}>
            搜索
          </button>
        </div>
      </div>

      <div className="dl-banner" data-dl-v2="1" role="region" aria-label="全量法规包下载">
        <span className="dl-ico" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3v11m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
              stroke="#fff"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="dl-txt">
          <div className="dl-title">全量法规包下载</div>
          <div className="dl-sub">百度网盘 · 含全部法规 PDF 原文与附件</div>
        </div>
        <a
          className="dl-go"
          href="https://pan.baidu.com/s/1NlGsT0-aKBQwcspd2bRH5A?pwd=3rfi"
          target="_blank"
          rel="noopener noreferrer"
        >
          前往下载 <span aria-hidden="true">&#8594;</span>
        </a>
      </div>

      <div className="kpis">
        <div className="kpi kp-a">
          <div className="kt">法规文件</div>
          <div className="kn" id="k-reg">
            {stats ? (stats.total || 0).toLocaleString() : ''}
          </div>
          <svg className="ki" viewBox="0 0 48 48" fill="none">
            <rect x="9" y="7" width="24" height="30" rx="3" stroke="#6C5CE7" strokeWidth="2" />
            <path d="M15 15h12M15 21h12M15 27h8" stroke="#6C5CE7" strokeWidth="2" strokeLinecap="round" />
            <path d="M33 15h6v26H15v-4" stroke="#6C5CE7" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div className="kpi kp-b">
          <div className="kt">现行有效</div>
          <div className="kn" id="k-cur">
            {stats ? (stats.current || 0).toLocaleString() : ''}
          </div>
          <svg className="ki" viewBox="0 0 48 48" fill="none">
            <path
              d="M24 7l14 5v12c0 9-6 15-14 17-8-2-14-8-14-17V12l14-5z"
              stroke="#E8804A"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M17 24l5 5 9-9"
              stroke="#E8804A"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="kpi kp-c">
          <div className="kt">发文机关</div>
          <div className="kn" id="k-org">
            {stats ? (stats.orgCount || 0).toLocaleString() : ''}
          </div>
          <svg className="ki" viewBox="0 0 48 48" fill="none">
            <path d="M8 40h32M12 40V18l12-8 12 8v22" stroke="#3D7EFF" strokeWidth="2" strokeLinejoin="round" />
            <path d="M19 40V28h10v12M19 22h2M27 22h2" stroke="#3D7EFF" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div className="kpi kp-d">
          <div className="kt">时间跨度（年）</div>
          <div className="kn" id="k-year">
            {stats ? yearSpan : ''}
          </div>
          <svg className="ki" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="25" r="15" stroke="#2BAA9E" strokeWidth="2" />
            <path
              d="M24 16v9l6 4"
              stroke="#2BAA9E"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M14 9l4 4M34 9l-4 4" stroke="#2BAA9E" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <div className="chapwrap">
        <h2>章节目录 · 点击进入</h2>
        <div className="mt-hint" data-hmap="1">
          ← 左右滑动查看完整分章导图 →
        </div>
        <div className="chapcards" id="chapCards" style={{ display: 'none' }} />
        <ChapMindMap tree={tree} onSelectChapter={onSelectChapter} onSelectSection={onSelectSection} />
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>历年发布数量</h2>
          <div id="chart-years" className="chart" ref={yearsRef} />
        </div>
        <div className="panel">
          <h2>发文机关分布（前 12）</h2>
          <div id="chart-orgs" className="chart" ref={orgsRef} />
        </div>
      </div>

      <div className="grid2" style={{ marginTop: 10 }}>
        <div className="panel">
          <h2>类型分布</h2>
          <div id="chart-kinds" className="chart" ref={kindsRef} />
        </div>
        <div className="panel">
          <h2>状态分布</h2>
          <div id="chart-status" className="chart" ref={statusRef} />
        </div>
      </div>

      <div className="panel" style={{ marginTop: 10 }}>
        <h2>最新发布（近 20 条）</h2>
        <ul className="latest" id="latest-list">
          {latest.map((x) => (
            <li key={x.i}>
              <span className="d">{x.d}</span>
              <span className="t" data-id={x.i} onClick={() => onOpenDetail(x.i)}>
                {x.t}
              </span>
              <span className="k">{x.k}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
