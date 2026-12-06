import React, { useMemo, useState } from 'react';
import { esc } from '../lib/searchCore';
import type { CdeFaqData } from '../types/portal';

interface CdeFaqViewProps {
  active: boolean;
  faqData: CdeFaqData | null;
}

function highlightFaq(s: string, kw: string): string {
  const safe = esc(s);
  if (!kw) return safe;
  try {
    const pattern = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(`(${pattern})`, 'gi'), '<mark>$1</mark>');
  } catch {
    return safe;
  }
}

export const CdeFaqView: React.FC<CdeFaqViewProps> = ({ active, faqData }) => {
  const [curTab, setCurTab] = useState('');
  const [kw, setKw] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const data = faqData?.data || [];
  const cols = faqData?.cols || [];

  const filtered = useMemo(() => {
    const q = kw.trim().toLowerCase();
    return data.filter((x) => {
      const ts = x.tabs || [x.tab];
      if (curTab && !ts.includes(curTab)) return false;
      if (q && `${x.q} ${x.a}`.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }, [data, curTab, kw]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const latestDate = data.length ? data[0].d : '—';

  return (
    <section id="view-cdefaq" className={`view${active ? ' on' : ''}`}>
      <div className="fq-hd">
        <div>
          <h2>CDE 共性问题汇编</h2>
          <div className="fq-sub">
            国家药监局药品审评中心 · 信息公开 ＞ 共性问题 · 五栏全量，同页查阅
          </div>
        </div>
        <a
          href="https://www.cde.org.cn/main/xxgk/listpage/07edef25f1e7354bfd8490baa0ce056b"
          target="_blank"
          rel="noopener noreferrer"
        >
          查看 CDE 官方栏目 ↗
        </a>
      </div>

      <div className="fq-main">
        <div className="fq-note">
          本汇编汇总国家药监局药品审评中心官网「共性问题」栏目公开问答， 内容与标题均照录官方页面，按官方发布日期倒序排列。
          <b>问答不是法规文件</b>， 未并入药品法规主表（主表仍是 4,011 条，本视图不参与四闸验收）。{' '}
          <b>覆盖口径</b>：官方栏目共 <b>5</b>{' '}
          个子栏目，全部按官方接口逐页取全：受理共性问题 98 条、常见一般性技术问题 279 条、化学仿制药共性问题 45
          条、中药品种保护常见问题与解答 48 条、中药共性问题 25 条，合计 495 人次；其中「受理共性问题」的 98
          条同时收录于「常见一般性技术问题」，<b>去重后 397 条不重复问答</b>
          。各栏目条数与本页实抓条数完全一致，零缺条、未用任何推测内容补齐。
        </div>

        <div className="fq-kpis">
          <div className="fq-kpi">
            <b id="faq-kn">{data.length}</b>
            <span>不重复问答</span>
          </div>
          <div className="fq-kpi">
            <b id="faq-kd">{latestDate}</b>
            <span>最新发布日期</span>
          </div>
          <div className="fq-kpi">
            <b id="faq-kc">{cols.length || 5}</b>
            <span>已收录子栏目 / 官方 5 个</span>
          </div>
        </div>

        <div className="fq-tabs" id="faq-tabs">
          <span
            className={`fq-tab${curTab === '' ? ' on' : ''}`}
            onClick={() => setCurTab('')}
          >
            全部 · {data.length}
          </span>
          {cols.map((c) => (
            <span
              key={c.tab}
              className={`fq-tab${curTab === c.tab ? ' on' : ''}`}
              onClick={() => setCurTab(c.tab)}
            >
              {c.tab} · {c.captured}
            </span>
          ))}
        </div>

        <input
          id="faq-q"
          className="fq-search"
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="搜索问题或解答关键词，例如：参比制剂、网络传输、变更…"
        />

        <div className="fq-hint" id="faq-hint">
          {kw.trim() ? `匹配 ${filtered.length} 条 · 点击展开官方解答` : '点击任意问题可展开官方解答'}
        </div>

        <div className="fq-list" id="faq-list">
          {filtered.length ? (
            filtered.map((x) => {
              const ts = x.tabs || [x.tab];
              const isOpen = !!openIds[x.id];
              return (
                <div key={x.id} className={`fq-item${isOpen ? ' open' : ''}`}>
                  <div className="fq-q" onClick={() => toggleItem(x.id)}>
                    <span className="fq-no">{x.no}</span>
                    <span className="fq-qt">
                      <span className="fq-tag">{ts.join(' / ')}</span>
                      <span dangerouslySetInnerHTML={{ __html: highlightFaq(x.q, kw.trim()) }} />
                    </span>
                    <span className="fq-dt">{x.d}</span>
                  </div>
                  <div
                    className="fq-a"
                    dangerouslySetInnerHTML={{ __html: highlightFaq(x.a, kw.trim()) }}
                  />
                </div>
              );
            })
          ) : (
            <div className="fq-note">没有匹配的问答，换个关键词试试。</div>
          )}
        </div>

        <div className="fq-ft">
          数据来源：https://www.cde.org.cn/main/xxgk/listpage/07edef25f1e7354bfd8490baa0ce056b ｜ 抓取日期 2026-12-05 ｜
          中国药品法规索引 · 同页视图
        </div>
      </div>
    </section>
  );
};
