import React, { useEffect, useRef, useState } from 'react';
import { PortalAPI } from '../lib/portalApi';
import { esc } from '../lib/searchCore';
import type { ChapterGraphData, GraphData, SecGraphData } from '../types/portal';

interface GraphViewProps {
  active: boolean;
  graph: GraphData | null;
  onJumpLibrary: (chap: string, sec: string) => void;
  onError: (e: unknown) => void;
}

const GPAL = ['#8B7CF6', '#6EA8FE', '#7DD3A0', '#F0A868', '#E88B8B', '#C39BF5', '#63C7C0'];
const LINE_DEP = { color: '#93A1B8', width: 1.5, opacity: 0.82, curveness: 0.08, type: 'solid' };
const LINE_REF = { color: '#9C89F0', width: 0.75, opacity: 0.3, curveness: 0.34, type: 'dashed' };

function shortSec(nm: string): string {
  return String(nm || '').replace(/^[\d.]+\s*/, '');
}

function bookName(p: any): string {
  let t = String((p && p.data && p.data.title) || '');
  const m = t.match(/《([^》]{2,60})》/);
  if (m) t = m[1];
  else t = t.replace(/^(关于|关于印发)/, '');
  return t.slice(0, 13);
}

export const GraphView: React.FC<GraphViewProps> = ({
  active,
  graph,
  onJumpLibrary,
  onError,
}) => {
  const [nav, setNav] = useState<{ chap: string; sec: string }>({ chap: '', sec: '' });
  const chartBoxRef = useRef<HTMLDivElement>(null);
  const chartInstRef = useRef<any>(null);
  const chCacheRef = useRef<Record<string, ChapterGraphData>>({});
  const secCacheRef = useRef<Record<string, SecGraphData>>({});
  const wobbleTimerRef = useRef<number | null>(null);
  const introTimerRef = useRef<number | null>(null);
  const navRef = useRef(nav);
  navRef.current = nav;

  const stopAnimations = () => {
    if (wobbleTimerRef.current) {
      window.clearInterval(wobbleTimerRef.current);
      wobbleTimerRef.current = null;
    }
    if (introTimerRef.current) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!active) {
      stopAnimations();
      return;
    }
    if (chartInstRef.current) {
      const t = window.setTimeout(() => {
        try {
          chartInstRef.current?.resize();
        } catch {
          // ignore
        }
      }, 80);
      return () => window.clearTimeout(t);
    }
  }, [active]);

  useEffect(() => {
    const onResize = () => {
      try {
        chartInstRef.current?.resize();
      } catch {
        // ignore
      }
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      stopAnimations();
    };
  }, []);

  useEffect(() => {
    if (!active || !graph || !graph.secs || !window.echarts || !chartBoxRef.current) return;

    const echarts = window.echarts;
    const box = chartBoxRef.current;
    const co = chartInstRef.current || (chartInstRef.current = echarts.init(box));

    const chColorOf = (ch: string) => {
      const list = graph.chapters || [];
      for (let i = 0; i < list.length; i++) {
        if (list[i].name === ch) return GPAL[i % 7];
      }
      return '#8892A6';
    };

    const gBase = () => {
      const W = box.clientWidth || 1240;
      const H = box.clientHeight || 820;
      return { W, H, cx: W / 2, cy: H / 2 };
    };

    const startWobble = (base: any[]) => {
      stopAnimations();
      const moving = base.some((nd) => nd.wob || (nd.own && nd.cat === 2));
      if (!moving) return;
      let wt = 0;
      const amp = 3.0;
      wobbleTimerRef.current = window.setInterval(() => {
        if (document.hidden) return;
        wt += 0.11;
        const arr = base.map((nd, k) => {
          if (nd.wob || (nd.cat === 2 && nd.own)) {
            const ph = (k % 23) * 0.53;
            return {
              ...nd,
              x: nd.x + Math.sin(wt * 1.12 + ph) * amp,
              y: nd.y + Math.cos(wt * 0.94 + ph * 1.31) * amp * 0.86,
            };
          }
          return nd;
        });
        let sm: any = null;
        try {
          sm = co.getModel().getSeriesByIndex(0);
        } catch {
          sm = null;
        }
        co.setOption(
          {
            series: [
              {
                data: arr,
                zoom: sm ? sm.option.zoom : undefined,
                center: sm ? sm.option.center : undefined,
              },
            ],
          },
          false,
          true
        );
      }, 110);
    };

    const startIntro = (nodes: any[], links: any[], cx: number, cy: number, after: (() => void) | null) => {
      stopAnimations();
      const order = nodes
        .map((nd, i) => ({ i, d: nd.hub ? -1 : Math.hypot(nd.x - cx, nd.y - cy) }))
        .sort((a, b) => a.d - b.d);
      const rank: Record<number, number> = {};
      order.forEach((o, k) => {
        rank[o.i] = k;
      });
      const T0 = Date.now();
      const DUR = 820;
      const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
      const frame = () => {
        const t = Date.now() - T0;
        const over = t >= DUR;
        const arr = nodes.map((nd, i) => {
          const dl = Math.min(380, rank[i] * 4.2);
          const pr = ease((t - dl) / 240);
          const st = { ...(nd.itemStyle || {}) };
          st.opacity = (st.opacity == null ? 1 : st.opacity) * pr;
          const lb = nd.label ? { ...nd.label, show: pr < 0.55 ? false : nd.label.show } : undefined;
          return { ...nd, itemStyle: st, ...(lb ? { label: lb } : {}) };
        });
        const lp = ease((t - 140) / 300);
        const lk = links.map((L) => ({
          ...L,
          lineStyle: {
            ...(L.lineStyle || {}),
            opacity: ((L.lineStyle && L.lineStyle.opacity != null ? L.lineStyle.opacity : 0.5) as number) * lp,
          },
        }));
        co.setOption({ series: [{ data: arr, links: lk }] }, false, true);
        if (over) {
          if (after) after();
        } else {
          introTimerRef.current = window.setTimeout(frame, 70);
        }
      };
      frame();
    };

    if (!co._gb2) {
      const zr = co.getZr();
      zr.on('mousedown', (e: any) => {
        zr.__dp = [e.offsetX, e.offsetY];
      });
      zr.on('click', (e: any) => {
        if (e.target) return;
        const dp = zr.__dp;
        if (dp && Math.abs(e.offsetX - dp[0]) + Math.abs(e.offsetY - dp[1]) > 6) return;
        const cur = navRef.current;
        if (cur.sec) setNav((n) => ({ ...n, sec: '' }));
        else if (cur.chap) setNav({ chap: '', sec: '' });
      });
      co.on('click', (p: any) => {
        if (p.dataType !== 'node' || !p.data) return;
        const d = p.data;
        const cur = navRef.current;
        if (d.cat === 0) {
          if (cur.chap === d.ch) setNav({ chap: '', sec: '' });
          else setNav({ chap: d.ch, sec: '' });
        } else if (d.cat === 1) {
          if (cur.sec === d.sec) setNav((n) => ({ ...n, sec: '' }));
          else setNav({ chap: d.ch || cur.chap, sec: d.sec });
        } else if (d.cat === 2) {
          onJumpLibrary(d.ch || '', d.sec || '');
        }
      });
      co.on('dblclick', (p: any) => {
        if (p.dataType !== 'node' || !p.data) return;
        const d = p.data;
        onJumpLibrary(d.ch || '', d.cat === 1 || d.cat === 2 ? d.sec || '' : '');
      });
      co._gb2 = true;
    }

    const applySeries = (rawNodes: any[], rawLinks: any[], tip: (p: any) => string) => {
      const seen: Record<string, number> = {};
      const nodes: any[] = [];
      rawNodes.forEach((n) => {
        if (seen[n.id]) return;
        seen[n.id] = 1;
        nodes.push(n);
      });
      const links = rawLinks.filter((l) => seen[l.source] && seen[l.target]);
      co.setOption(
        {
          backgroundColor: 'transparent',
          tooltip: {
            backgroundColor: 'rgba(22,24,30,.96)',
            borderColor: '#3A3D48',
            borderWidth: 1,
            textStyle: { color: '#DDE1EC', fontSize: 11.5 },
            formatter: tip,
          },
          series: [
            {
              type: 'graph',
              layout: 'none',
              roam: true,
              draggable: false,
              animation: true,
              animationDuration: 640,
              animationEasing: 'cubicOut',
              animationDurationUpdate: 900,
              animationEasingUpdate: 'cubicOut',
              categories: [{ name: '章' }, { name: '小节' }, { name: '法规' }],
              labelLayout: { hideOverlap: true, moveOverlap: 'shiftY' },
              emphasis: {
                focus: 'adjacency',
                scale: 1.08,
                lineStyle: { width: 2, opacity: 0.95, color: 'source' },
                itemStyle: { shadowBlur: 22, shadowColor: 'rgba(139,124,246,.9)' },
                label: { show: true },
              },
              blur: { itemStyle: { opacity: 0.07 }, label: { opacity: 0.05 } },
              lineStyle: { color: '#4A5266', curveness: 0.1 },
              data: nodes,
              links,
            },
          ],
        },
        true
      );
      return { nodes, links };
    };

    const paintLevel0 = () => {
      const chs = graph.chapters || [];
      const chSet: Record<string, number> = {};
      chs.forEach((c) => (chSet[c.name] = 1));
      const secs = (graph.secs || []).filter((s) => chSet[s.ch]);
      const nodes: any[] = [];
      const links: any[] = [];
      const B = gBase();

      chs.forEach((c, idx) => {
        const ang = (Math.PI * 2 * idx) / Math.max(1, chs.length) - Math.PI / 2;
        const col = GPAL[idx % 7];
        const rx = Math.min(B.W * 0.25, B.H * 0.4);
        const ry = B.H * 0.24;
        nodes.push({
          id: `C|${c.name}`,
          name: `C|${c.name}`,
          cat: 0,
          ch: c.name,
          label2: c.name,
          value: c.count,
          hub: 1,
          x: B.cx + Math.cos(ang) * rx,
          y: B.cy + Math.sin(ang) * ry,
          symbolSize: Math.min(56, 22 + Math.sqrt(c.count) * 1.25),
          itemStyle: {
            color: col,
            shadowBlur: 26,
            shadowColor: col,
            borderColor: 'rgba(255,255,255,.34)',
            borderWidth: 1.5,
          },
          label: {
            show: true,
            position: 'bottom',
            distance: 12,
            fontSize: 13,
            fontWeight: 'bold',
            color: '#F2F4F8',
            textBorderColor: '#12141A',
            textBorderWidth: 3.5,
            formatter: (p: any) => p.data.label2.replace(/^\d+\.\s*/, ''),
          },
        });
      });

      const secColor: Record<string, string> = {};
      const chPos: Record<string, [number, number]> = {};
      const secChMap: Record<string, string> = {};
      const chSec: Record<string, number> = {};
      nodes.forEach((nd) => {
        if (nd.cat === 0) chPos[nd.ch] = [nd.x, nd.y];
      });
      (graph.secs || []).forEach((s) => {
        secChMap[s.name] = s.ch;
        chSec[s.ch] = (chSec[s.ch] || 0) + 1;
      });
      secs.forEach((s) => {
        const col = chColorOf(s.ch);
        secColor[s.name] = col;
        const cp = chPos[s.ch] || [B.cx, B.cy];
        let hs = 0;
        for (let q = 0; q < s.name.length; q++) hs = (hs * 31 + s.name.charCodeAt(q)) % 9973;
        const cAng = Math.atan2(cp[1] - B.cy, cp[0] - B.cx);
        const sib = chSec[s.ch] || 1;
        const spread = Math.min(2.0, 0.7 + sib * 0.12);
        const a2 = cAng + ((hs % 100) / 100 - 0.5) * spread;
        const dd = 96 + (hs % 74) + ((hs >> 3) % 3) * 20;
        const rel = a2 - cAng;
        const lp2 =
          Math.cos(rel) > 0.3
            ? 'right'
            : Math.cos(rel) < -0.3
              ? 'left'
              : Math.sin(rel) < 0
                ? 'top'
                : 'bottom';
        nodes.push({
          id: `S|${s.name}`,
          name: `S|${s.name}`,
          cat: 1,
          ch: s.ch,
          sec: s.name,
          label2: s.name,
          value: s.count,
          wob: 1,
          x: cp[0] + Math.cos(a2) * dd * 1.18,
          y: cp[1] + Math.sin(a2) * dd * 0.92,
          symbolSize: Math.max(8, Math.min(19, 7 + Math.sqrt(s.count) * 1.45)),
          itemStyle: { color: col, opacity: 0.88, borderColor: 'rgba(255,255,255,.22)', borderWidth: 1 },
          label: {
            show: s.count >= 4,
            position: lp2,
            distance: 6,
            fontSize: 9.6,
            color: '#CBD2DF',
            textBorderColor: '#12141A',
            textBorderWidth: 3,
            formatter: (p: any) => p.data.label2.replace(/^[\d.]+\s*/, '').slice(0, 13),
          },
        });
        links.push({
          source: `C|${s.ch}`,
          target: `S|${s.name}`,
          value: 2,
          lineStyle: {
            color: LINE_DEP.color,
            width: LINE_DEP.width,
            opacity: LINE_DEP.opacity,
            curveness: LINE_DEP.curveness,
            type: 'solid',
          },
        });
      });

      (graph.edges || []).forEach((e) => {
        if (!chSet[secChMap[e.s]] || !chSet[secChMap[e.t]]) return;
        if (!secColor[e.s] || !secColor[e.t]) return;
        links.push({
          source: `S|${e.s}`,
          target: `S|${e.t}`,
          value: e.w,
          lineStyle: {
            color: LINE_REF.color,
            width: Math.min(1.2, 0.45 + e.w * 0.01),
            opacity: Math.min(0.3, 0.12 + e.w * 0.006),
            curveness: LINE_REF.curveness,
            type: 'dashed',
          },
        });
      });

      const applied = applySeries(nodes, links, (p) => {
        const d = p.data;
        if (d.cat === 0) {
          return `<b>${esc(d.label2)}</b><br/>${d.value} 条<br/><span style="color:#8A90A2">单击只看这一章</span>`;
        }
        return `<b>${esc(d.label2)}</b><br/>${d.value} 条<br/><span style="color:#8A90A2">单击查看该节法规</span>`;
      });
      startIntro(applied.nodes, applied.links, B.cx, B.cy, () => startWobble(applied.nodes));
    };

    const paintChapter = (chap: string, d: ChapterGraphData) => {
      const B = gBase();
      const col = chColorOf(chap);
      const { cx, cy } = B;
      const nodes: any[] = [];
      const links: any[] = [];
      const secs = d.secs || [];
      const partners = (d.partners || []).filter((p) => !p.mine);
      const edges = d.edges || [];
      const cold = d.cold || [];
      const chMeta = (graph.chapters || []).find((c) => c.name === chap);
      const chCount = chMeta ? chMeta.count : secs.reduce((a, s) => a + s.c, 0);

      const RX1 = B.W * 0.295;
      const RY1 = B.H * 0.3;
      const RX2 = B.W * 0.425;
      const RY2 = B.H * 0.408;
      const RX3 = B.W * 0.482;
      const RY3 = B.H * 0.472;

      const hotSec: Record<string, number> = {};
      let lbN = 0;
      const secLb: Record<string, number> = {};
      edges.forEach((e) => {
        hotSec[e.s] = 1;
        hotSec[e.t] = 1;
      });

      nodes.push({
        id: `C|${chap}`,
        name: `C|${chap}`,
        cat: 0,
        ch: chap,
        label2: chap,
        value: chCount,
        hub: 1,
        x: cx,
        y: cy,
        symbolSize: Math.min(74, 34 + Math.sqrt(chCount) * 1.2),
        itemStyle: {
          color: col,
          shadowBlur: 36,
          shadowColor: col,
          borderColor: 'rgba(255,255,255,.42)',
          borderWidth: 1.8,
        },
        label: {
          show: true,
          position: 'bottom',
          distance: 17,
          fontSize: 14,
          fontWeight: 'bold',
          color: '#F4F6FA',
          textBorderColor: '#12141A',
          textBorderWidth: 4,
          formatter: (p: any) => String(p.data.label2).replace(/^\d+\.\s*/, ''),
        },
      });

      const m = Math.max(secs.length, partners.length, 1);
      const step = (Math.PI * 2) / m;
      const secPos: Record<string, [number, number]> = {};

      secs.forEach((s, i) => {
        const ang = -Math.PI / 2 + step * i;
        const sx = cx + Math.cos(ang) * RX1;
        const sy = cy + Math.sin(ang) * RY1;
        secPos[s.n] = [sx, sy];
        const hot = !!hotSec[s.n];
        const scol = chColorOf(s.ch) || col;
        const lpos =
          Math.abs(Math.cos(ang)) > 0.42
            ? Math.cos(ang) > 0
              ? 'right'
              : 'left'
            : Math.sin(ang) < 0
              ? 'top'
              : 'bottom';
        nodes.push({
          id: `S|${s.n}`,
          name: `S|${s.n}`,
          cat: 1,
          ch: s.ch,
          sec: s.n,
          label2: s.n,
          value: s.c,
          x: sx,
          y: sy,
          symbolSize: Math.max(9, Math.min(19, 7 + Math.sqrt(s.c) * 1.55)),
          itemStyle: {
            color: scol,
            opacity: hot ? 0.96 : 0.4,
            borderColor: 'rgba(255,255,255,.32)',
            borderWidth: 1,
            shadowBlur: hot ? 13 : 0,
            shadowColor: scol,
          },
          label: {
            show: true,
            position: lpos,
            distance: 9,
            fontSize: 9.8,
            fontWeight: hot ? 'bold' : 'normal',
            color: hot ? '#DFE5F0' : '#8B95A9',
            textBorderColor: '#12141A',
            textBorderWidth: 3,
            formatter: (p: any) => shortSec(p.data.label2).slice(0, 12),
          },
        });
        links.push({
          source: `C|${chap}`,
          target: `S|${s.n}`,
          value: 2,
          lineStyle: {
            color: LINE_DEP.color,
            width: hot ? 1.7 : 1.1,
            opacity: hot ? 0.86 : 0.4,
            curveness: 0.08,
            type: 'solid',
          },
        });

        const its = (s.items || []).filter((x) => x.hot || s.c <= 12).slice(0, 14);
        const m2 = its.length;
        const spread = Math.min(0.78, step * 1.05);
        its.forEach((x, j) => {
          const t = m2 <= 1 ? 0.5 : j / (m2 - 1);
          const a2 = ang + (t - 0.5) * spread;
          const rr = 46 + 62 * Math.pow((j % 3) / 2, 0.8) + (j % 2 ? 0 : 11);
          const px = sx + Math.cos(a2) * rr;
          const py = sy + Math.sin(a2) * rr;
          secPos[`R|${x.i}`] = [px, py];
          const showLbl = !!(x.hot && s.c <= 6 && !secLb[s.n] && lbN < 6 && ((secLb[s.n] = 1), lbN++, true));
          nodes.push({
            id: `R|${x.i}`,
            name: `R|${x.i}`,
            cat: 2,
            ch: s.ch,
            sec: s.n,
            row: x.row,
            idx: x.i,
            title: x.t,
            d: x.d,
            st: x.s,
            value: 1,
            hot: x.hot ? 1 : 0,
            x: px,
            y: py,
            symbolSize: x.hot ? 5.4 : 4,
            itemStyle: { color: scol, opacity: x.hot ? 0.96 : 0.3 },
            label: {
              show: showLbl,
              position: 'right',
              distance: 5,
              fontSize: 8.6,
              color: '#D8DEEA',
              textBorderColor: '#12141A',
              textBorderWidth: 2.6,
              formatter: bookName,
            },
          });
          links.push({
            source: `S|${s.n}`,
            target: `R|${x.i}`,
            value: 0.3,
            lineStyle: {
              color: '#8A98AF',
              width: x.hot ? 1.1 : 0.7,
              opacity: x.hot ? 0.62 : 0.26,
              curveness: 0.05,
              type: 'solid',
            },
          });
        });
      });

      partners.forEach((p, i) => {
        const ang = -Math.PI / 2 + step * (i + 0.5);
        const px = cx + Math.cos(ang) * RX2;
        const py = cy + Math.sin(ang) * RY2;
        const pcol = chColorOf(p.ch);
        const strong = p.c >= 4;
        const lpos2 =
          Math.abs(Math.cos(ang)) > 0.42
            ? Math.cos(ang) > 0
              ? 'right'
              : 'left'
            : Math.sin(ang) < 0
              ? 'top'
              : 'bottom';
        nodes.push({
          id: `S|${p.n}`,
          name: `S|${p.n}`,
          cat: 1,
          ch: p.ch,
          sec: p.n,
          label2: p.n,
          value: p.c,
          other: 1,
          x: px,
          y: py,
          symbolSize: Math.max(10, Math.min(16, 8 + Math.sqrt(p.c) * 0.9)),
          itemStyle: {
            color: pcol,
            opacity: strong ? 0.96 : 0.7,
            borderColor: 'rgba(255,255,255,.36)',
            borderWidth: 1,
            shadowBlur: strong ? 12 : 0,
            shadowColor: pcol,
          },
          label: {
            show: true,
            position: lpos2,
            distance: 8,
            fontSize: 9.6,
            fontWeight: 'bold',
            color: '#D8DEEC',
            textBorderColor: '#12141A',
            textBorderWidth: 3,
            formatter: (p2: any) => String(p2.data.label2).slice(0, 13),
          },
        });
        const gpos: Record<string, [number, number]> = {};
        const pit = (p.items || []).slice(0, 6);
        const m3 = pit.length;
        const sp3 = Math.min(0.72, step * 0.9);
        pit.forEach((x, j) => {
          const t = m3 <= 1 ? 0.5 : j / (m3 - 1);
          const a2 = ang + (t - 0.5) * sp3;
          const rr = 32 + 16 * (j % 2 ? 1 : 0);
          const qx = px + Math.cos(a2) * rr;
          const qy = py + Math.sin(a2) * rr;
          gpos[x.i] = [qx, qy];
          nodes.push({
            id: `R|${x.i}`,
            name: `R|${x.i}`,
            cat: 2,
            ch: p.ch,
            sec: p.n,
            row: x.row,
            idx: x.i,
            title: x.t,
            d: x.d,
            st: x.s,
            value: 1,
            hot: 1,
            other: 1,
            x: qx,
            y: qy,
            symbolSize: 4.4,
            itemStyle: { color: pcol, opacity: 0.9 },
            label: {
              show: false,
              fontSize: 8.4,
              color: '#C6CDDB',
              textBorderColor: '#12141A',
              textBorderWidth: 2.5,
              formatter: (p2: any) =>
                String(p2.data.title || '')
                  .replace(/^(关于|关于印发)/, '')
                  .slice(0, 12),
            },
          });
          links.push({
            source: `S|${p.n}`,
            target: `R|${x.i}`,
            value: 0.2,
            lineStyle: { color: '#8A98AF', width: 0.9, opacity: 0.42, curveness: 0.04, type: 'solid' },
          });
        });
        (p.pairs || []).forEach((e) => {
          const a = secPos[`R|${e[0]}`];
          const b = gpos[e[1]];
          if (!a || !b) return;
          links.push({
            source: `R|${e[0]}`,
            target: `R|${e[1]}`,
            value: 1,
            lineStyle: { color: LINE_REF.color, width: 0.6, opacity: 0.26, curveness: 0.3, type: 'dashed' },
          });
        });
      });

      const allSec: Record<string, number> = {};
      secs.forEach((s) => (allSec[s.n] = 1));
      partners.forEach((p) => (allSec[p.n] = 1));
      edges.forEach((e) => {
        if (!allSec[e.s] || !allSec[e.t]) return;
        links.push({
          source: `S|${e.s}`,
          target: `S|${e.t}`,
          value: e.w,
          lineStyle: {
            color: LINE_REF.color,
            width: Math.min(1.3, 0.5 + Math.sqrt(e.w) * 0.16),
            opacity: Math.min(0.34, 0.13 + Math.sqrt(e.w) * 0.06),
            curveness: 0.26,
            type: 'dashed',
          },
        });
      });

      cold.forEach((s, i) => {
        const ang = -Math.PI / 2 + (Math.PI * 2 * i) / Math.max(1, cold.length) + 0.045;
        nodes.push({
          id: `C|${s.n}`,
          name: `C|${s.n}`,
          cat: 1,
          ch: s.ch,
          cold: 1,
          sec: s.n,
          label2: s.n,
          value: s.c,
          x: cx + Math.cos(ang) * RX3,
          y: cy + Math.sin(ang) * RY3,
          symbolSize: 3,
          itemStyle: { color: '#7C879B', opacity: 0.4 },
          label: {
            show: false,
            fontSize: 9,
            color: '#8F99AC',
            textBorderColor: '#12141A',
            textBorderWidth: 2.5,
            formatter: (p: any) => shortSec(p.data.label2),
          },
        });
      });

      const applied = applySeries(nodes, links, (p) => {
        const x = p.data;
        if (x.cold) {
          return `${esc(shortSec(x.label2))} · ${String(x.ch || '').replace(/^\d+\.\s*/, '')}<br/><span style="color:#8A90A2">与本章无直接关联</span>`;
        }
        if (x.cat === 0) {
          return `<b>${esc(String(x.label2).replace(/^\d+\.\s*/, ''))}</b><br/>${x.value} 条 · ${secs.length} 节<br/><span style="color:#8A90A2">单击章收起</span>`;
        }
        if (x.cat === 1 && x.other) {
          return `<b>${esc(shortSec(x.label2))}</b><br/>与本章 ${x.value} 处法规互引<br/><span style="color:#8A90A2">单击进入该节</span>`;
        }
        if (x.cat === 1) {
          return `<b>${esc(shortSec(x.label2))}</b><br/>${x.value} 条<br/><span style="color:#8A90A2">单击查看该节全部法规</span>`;
        }
        return (
          `<b>${esc((x.title || '').slice(0, 58))}</b><br/>${esc(x.d || '')} · ${esc(x.st || '')}` +
          (x.hot ? '<br/><span style="color:#A08CFF">与其他节有内容引用</span>' : '') +
          '<br/><span style="color:#8A90A2">单击去法规库</span>'
        );
      });
      startIntro(applied.nodes, applied.links, B.cx, B.cy, null);
    };

    const paintLevel2 = (sec: string, ch: string, r: SecGraphData) => {
      const items = r.items || [];
      const refs = r.refs || [];
      const cross = r.cross || [];
      const linked: Record<string, number> = {};
      (r.linked || []).forEach((id) => (linked[id] = 1));
      const col = chColorOf(ch);
      const B = gBase();
      const nodes: any[] = [];
      const links: any[] = [];
      const R1 = Math.min(B.W, B.H) * 0.355;
      const RX = B.W * 0.425;
      const RY = B.H * 0.4;

      nodes.push({
        id: `S|${sec}`,
        name: `S|${sec}`,
        cat: 1,
        ch,
        sec,
        label2: sec,
        value: items.length,
        hub: 1,
        x: B.cx,
        y: B.cy,
        symbolSize: 48,
        itemStyle: {
          color: col,
          shadowBlur: 32,
          shadowColor: col,
          borderColor: 'rgba(255,255,255,.46)',
          borderWidth: 1.8,
        },
        label: {
          show: true,
          position: 'bottom',
          distance: 16,
          fontSize: 12.8,
          fontWeight: 'bold',
          color: '#F5F7FB',
          textBorderColor: '#12141A',
          textBorderWidth: 3.6,
          formatter: (p: any) => shortSec(p.data.label2),
        },
      });

      const n = items.length;
      const own = items.slice().sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')));
      const pos: Record<string, [number, number]> = {};
      const lbOK: Record<string, number> = {};
      const lbMax = n <= 20 ? 999 : n <= 60 ? 20 : 22;
      let lbUsed = 0;
      own
        .slice()
        .sort(
          (a, b) =>
            (linked[b.i] ? 1 : 0) - (linked[a.i] ? 1 : 0) ||
            String(b.d || '').localeCompare(String(a.d || ''))
        )
        .forEach((x) => {
          if (lbUsed >= lbMax) return;
          lbOK[x.i] = 1;
          lbUsed++;
        });

      const bcount: Record<string, number> = {};
      const btext: Record<string, string> = {};
      own.forEach((x) => {
        let t = String(x.t || '');
        const m = t.match(/《([^》]{2,60})》/);
        t = m ? m[1] : t.replace(/^(关于|关于印发)/, '');
        const key = t.slice(0, 14);
        bcount[key] = (bcount[key] || 0) + 1;
        btext[x.i] = key;
      });
      own.forEach((x) => {
        const t = btext[x.i];
        if (bcount[t] > 1 && x.d) btext[x.i] = `${t.slice(0, 10)} ${String(x.d).slice(0, 4)}`;
      });

      const P: Record<string, [number, number, number]> = {};
      const rim: typeof own = [];
      const inner: typeof own = [];
      own.forEach((x) => (lbOK[x.i] && n > 20 ? rim : inner).push(x));
      if (rim.length) {
        rim.forEach((x, k) => {
          const a2 = -Math.PI / 2 + (Math.PI * 2 * k) / rim.length;
          P[x.i] = [B.cx + Math.cos(a2) * R1, B.cy + Math.sin(a2) * R1 * 0.88, a2];
        });
        inner.forEach((x, j) => {
          const a2 = (Math.PI * 2 * j) / Math.max(1, inner.length) - Math.PI / 2 + 0.11;
          const rr = R1 * (0.26 + 0.42 * ((j % 3) / 2));
          P[x.i] = [B.cx + Math.cos(a2) * rr, B.cy + Math.sin(a2) * rr * 0.88, a2];
        });
      } else {
        own.forEach((x, j) => {
          const a2 = (Math.PI * 2 * j) / Math.max(1, n) - Math.PI / 2;
          const rr = R1 * (0.36 + 0.64 * ((j % 7) / 6));
          P[x.i] = [B.cx + Math.cos(a2) * rr, B.cy + Math.sin(a2) * rr * 0.88, a2];
        });
      }

      own.forEach((x) => {
        const [px, py, ga] = P[x.i];
        pos[x.i] = [px, py];
        const isL = !!linked[x.i];
        const lpos = Math.cos(ga) < -0.15 ? 'left' : Math.cos(ga) > 0.15 ? 'right' : Math.sin(ga) < 0 ? 'top' : 'bottom';
        nodes.push({
          id: `R|${x.i}`,
          name: `R|${x.i}`,
          cat: 2,
          ch,
          sec,
          row: x.row,
          idx: x.i,
          title: x.t,
          d: x.d,
          st: x.s,
          value: 1,
          hot: isL ? 1 : 0,
          own: 1,
          x: px,
          y: py,
          symbolSize: n > 200 ? 5.8 : n > 90 ? 6.8 : 8.4,
          itemStyle: {
            color: col,
            opacity: isL ? 1 : 0.72,
            borderColor: 'rgba(255,255,255,.5)',
            borderWidth: isL ? 1 : 0.6,
          },
          lbText: btext[x.i],
          label: {
            show: !!lbOK[x.i],
            position: lpos,
            distance: 6,
            fontSize: 9.4,
            color: '#DDE3EE',
            textBorderColor: '#12141A',
            textBorderWidth: 2.8,
            formatter: (p: any) => p.data.lbText || '',
          },
        });
        links.push({
          source: `S|${sec}`,
          target: `R|${x.i}`,
          value: 1,
          lineStyle: {
            color: isL ? '#9AA8BE' : '#5D6879',
            width: isL ? 1.5 : 1,
            opacity: isL ? 0.85 : 0.45,
            curveness: 0.06,
            type: 'solid',
          },
        });
      });

      const gs = cross.slice().sort((a, b) => b.n - a.n);
      const used: Record<string, number> = {};
      let shownRegs = 0;
      const CAPREG = 170;
      gs.forEach((gp, k) => {
        const ang = -Math.PI / 2 + ((Math.PI * 2 * k) / Math.max(gs.length, 1)) * 0.96;
        const ax = B.cx + Math.cos(ang) * RX;
        const ay = B.cy + Math.sin(ang) * RY;
        used[gp.sec] = 1;
        const gcol = chColorOf(gp.ch);
        const strong = gp.n >= 3;
        const lpos =
          Math.abs(Math.cos(ang)) > 0.42
            ? Math.cos(ang) > 0
              ? 'right'
              : 'left'
            : Math.sin(ang) < 0
              ? 'top'
              : 'bottom';
        nodes.push({
          id: `S|${gp.sec}`,
          name: `S|${gp.sec}`,
          cat: 1,
          ch: gp.ch,
          sec: gp.sec,
          label2: gp.sec,
          value: gp.n,
          other: 1,
          x: ax,
          y: ay,
          symbolSize: Math.max(10, Math.min(17, 8 + Math.sqrt(gp.n) * 1.4)),
          itemStyle: {
            color: gcol,
            opacity: strong ? 0.9 : 0.55,
            borderColor: 'rgba(255,255,255,.28)',
            borderWidth: 1,
            shadowBlur: strong ? 12 : 0,
            shadowColor: gcol,
          },
          label: {
            show: true,
            position: lpos,
            distance: 9,
            fontSize: 9.8,
            fontWeight: strong ? 'bold' : 'normal',
            color: strong ? '#CBD3E2' : '#818CA1',
            textBorderColor: '#12141A',
            textBorderWidth: 3,
            formatter: (p: any) => String(p.data.label2).slice(0, 13),
          },
        });
        links.push({
          source: `S|${sec}`,
          target: `S|${gp.sec}`,
          value: 6,
          lineStyle: {
            color: LINE_REF.color,
            width: Math.min(1.1, 0.45 + Math.sqrt(gp.n) * 0.12),
            opacity: strong ? 0.26 : 0.16,
            curveness: 0.2,
            type: 'dashed',
          },
        });

        const regs = gp.regs || [];
        const m = regs.length;
        const room = Math.max(0, Math.min(m, CAPREG - shownRegs));
        shownRegs += room;
        const rc = Math.min(40, 12 + 3.6 * Math.sqrt(Math.max(m, 1)));
        const gpos: Record<string, [number, number]> = {};
        regs.forEach((x, j) => {
          if (j >= room) return;
          const aa = ang + (Math.PI * 2 * (j + 0.5)) / m;
          const rr = rc * (m <= 3 ? 0.85 : 0.6 + 0.4 * (j % 2 ? 1 : 0.6));
          const px = ax + Math.cos(aa) * rr;
          const py = ay + Math.sin(aa) * rr;
          gpos[x.i] = [px, py];
          nodes.push({
            id: `R|${x.i}`,
            name: `R|${x.i}`,
            cat: 2,
            ch: gp.ch,
            sec: gp.sec,
            row: x.row,
            idx: x.i,
            title: x.t,
            d: x.d,
            st: x.s,
            value: 1,
            hot: 1,
            other: 1,
            x: px,
            y: py,
            symbolSize: 3.8,
            itemStyle: { color: gcol, opacity: 0.62, borderColor: 'rgba(255,255,255,.25)', borderWidth: 0.6 },
            label: {
              show: false,
              position: 'right',
              distance: 4,
              fontSize: 8.4,
              color: '#C6CDDB',
              textBorderColor: '#12141A',
              textBorderWidth: 2.5,
              formatter: (p: any) => {
                const t = String(p.data.title || '');
                const mm = t.match(/《([^》]{2,60})》/);
                return (mm ? mm[1] : t.replace(/^(关于|关于印发)/, '')).slice(0, 12);
              },
            },
          });
          links.push({
            source: `S|${gp.sec}`,
            target: `R|${x.i}`,
            value: 1.1,
            lineStyle: { color: '#7E8BA1', width: 0.8, opacity: 0.38, curveness: 0.04, type: 'solid' },
          });
        });
        (gp.pairs || []).forEach((e) => {
          if (!pos[e[0]] || !gpos[e[1]]) return;
          links.push({
            source: `R|${e[0]}`,
            target: `R|${e[1]}`,
            value: 2.2,
            lineStyle: { color: LINE_REF.color, width: 0.62, opacity: 0.26, curveness: 0.3, type: 'dashed' },
          });
        });
      });

      refs.forEach((e) => {
        if (!pos[e[0]] || !pos[e[1]]) return;
        links.push({
          source: `R|${e[0]}`,
          target: `R|${e[1]}`,
          value: 1.4,
          lineStyle: {
            color: LINE_REF.color,
            width: 1,
            opacity: 0.45,
            curveness: LINE_REF.curveness,
            type: 'dashed',
          },
        });
      });

      const cold = (graph.secs || []).filter((s2) => s2.name !== sec && !used[s2.name]);
      cold.forEach((s2, j) => {
        const a = -Math.PI / 2 + (Math.PI * 2 * j) / Math.max(1, cold.length) + 0.05;
        nodes.push({
          id: `C|${s2.name}`,
          name: `C|${s2.name}`,
          cat: 1,
          ch: s2.ch,
          cold: 1,
          sec: s2.name,
          label2: s2.name,
          value: s2.count,
          x: B.cx + Math.cos(a) * B.W * 0.485,
          y: B.cy + Math.sin(a) * B.H * 0.475,
          symbolSize: 3,
          itemStyle: { color: '#7C879B', opacity: 0.38 },
          label: {
            show: false,
            fontSize: 9,
            color: '#8F99AC',
            textBorderColor: '#12141A',
            textBorderWidth: 2.5,
            formatter: (p: any) => String(p.data.label2),
          },
        });
      });

      const applied = applySeries(nodes, links, (p) => {
        const d = p.data;
        if (d.cold) {
          return `${esc(shortSec(d.label2))}<br/><span style="color:#8A90A2">与本层无直接关联</span>`;
        }
        if (d.cat === 1 && d.other) {
          return `<b>${esc(String(d.label2))}</b><br/>与本层 ${d.value} 处互引<br/><span style="color:#8A90A2">单击进入该节</span>`;
        }
        if (d.cat === 1) {
          return `<b>${esc(shortSec(d.label2))}</b><br/>${d.value} 条 · 本节内 ${refs.length} 条互引<br/><span style="color:#8A90A2">单击空白返回上一级</span>`;
        }
        return (
          `<b>${esc((d.title || '').slice(0, 58))}</b><br/>${esc(d.d || '')} · ${esc(d.st || '')}` +
          (d.hot ? '<br/><span style="color:#A08CFF">与外部有内容引用</span>' : '') +
          '<br/><span style="color:#8A90A2">单击去法规库</span>'
        );
      });
      startIntro(applied.nodes, applied.links, B.cx, B.cy, () => startWobble(applied.nodes));
    };

    let cancelled = false;
    if (nav.sec) {
      const cached = secCacheRef.current[nav.sec];
      if (cached) {
        paintLevel2(nav.sec, nav.chap || '', cached);
      } else {
        co.showLoading('default', { text: '', color: '#8B7CF6', maskColor: 'rgba(20,22,28,.4)' });
        PortalAPI.sec(nav.sec)
          .then((r) => {
            co.hideLoading();
            if (cancelled) return;
            secCacheRef.current[nav.sec] = r;
            paintLevel2(nav.sec, nav.chap || '', r);
          })
          .catch((e) => {
            co.hideLoading();
            onError(e);
          });
      }
    } else if (nav.chap) {
      const cached = chCacheRef.current[nav.chap];
      if (cached) {
        paintChapter(nav.chap, cached);
      } else {
        co.showLoading('default', { text: '', color: '#8B7CF6', maskColor: 'rgba(20,22,28,.4)' });
        PortalAPI.chapter(nav.chap)
          .then((r) => {
            co.hideLoading();
            if (cancelled) return;
            chCacheRef.current[nav.chap] = r;
            paintChapter(nav.chap, r);
          })
          .catch((e) => {
            co.hideLoading();
            onError(e);
          });
      }
    } else {
      paintLevel0();
    }

    return () => {
      cancelled = true;
    };
  }, [active, graph, nav, onJumpLibrary, onError]);

  return (
    <section id="view-graph" className={`view${active ? ' on' : ''}`}>
      <div className="graphgrid solo">
        <div className="gcard gc-obs">
          <div className="gh">
            <span className="dot" />
            <h3>法规关联网络</h3>
          </div>
          <p className="cap">
            进入某章后，一屏展开本章各节、相关法规，以及与本章有引用关系的其他节和它们的法规。
            <b>实线</b>是从属（章 → 节 → 法规），<b>紫色虚线</b>
            是内容关联（法规正文互相引用的次数，越粗联系越紧）。进到某一节时，
            <b>先把本节法规铺满内圈</b>
            （能读出书名的都是有外部引用的），再把它们引用到的其他节与法规挂到外圈。<b>亮</b>
            ＝有跨节引用，<b>暗</b>＝只在节内、与外部无关联；最外圈极暗的小点是与本层无关的节。
            <b>单击节点下钻，单击空白返回上一级</b>，双击直接去法规库。
          </p>
          <div className="gcrumb" id="gCrumb">
            {nav.sec ? (
              <a
                className="up"
                data-up="1"
                onClick={() => setNav((n) => ({ ...n, sec: '' }))}
              >
                ← 返回上级
              </a>
            ) : nav.chap ? (
              <a
                className="up"
                data-up="0"
                onClick={() => setNav({ chap: '', sec: '' })}
              >
                ← 返回上级
              </a>
            ) : null}
            <span className="path">
              {nav.sec ? (
                <>
                  <b>{nav.chap.replace(/^\d+[\.\s]*/, '')}</b>
                  <i>›</i>
                  <b>{nav.sec.replace(/^[\d.]+\s*/, '')}</b>
                </>
              ) : nav.chap ? (
                <b>{nav.chap.replace(/^\d+[\.\s]*/, '')}</b>
              ) : (
                '全部 7 章'
              )}
            </span>
            <span className="hint">单击节点下钻 · 单击空白返回 · 滚轮缩放、拖动平移</span>
          </div>
          <div className="oblegend" id="obsLegend" />
          <div id="chart-obs" className="gobs" ref={chartBoxRef} />
        </div>
      </div>
      <div className="note">图表由本地 ECharts 渲染，无需联网。单击节点下钻，单击空白返回上一级。</div>
    </section>
  );
};
