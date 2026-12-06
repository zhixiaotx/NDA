import React, { useEffect, useMemo, useRef } from 'react';
import { cmpNum } from '../lib/portalApi';
import type { TreeData } from '../types/portal';

interface ChapMindMapProps {
  tree: TreeData | null;
  onSelectChapter: (chap: string) => void;
  onSelectSection: (chap: string, sec: string) => void;
}

const PAL = ['#6C5CE7', '#E8804A', '#3D7EFF', '#2BAA9E', '#C2559B', '#B98A1E', '#3D7A52'];

function tint(h: string, a: number): string {
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function tw(t: string, fs: number): number {
  const s = String(t == null ? '' : t);
  let w = 0;
  for (let i = 0; i < s.length; i++) {
    w += s.charCodeAt(i) > 255 ? fs : fs * 0.55;
  }
  return w;
}

function cut(t: string, fs: number, mw: number): string {
  if (tw(t, fs) <= mw) return t;
  let s = String(t);
  while (s.length > 1 && tw(`${s}\u2026`, fs) > mw) s = s.slice(0, -1);
  return `${s}\u2026`;
}

interface MapItem {
  name: string;
  nm: string;
  no: string;
  secs: string[];
  cnt: number;
  lw: number;
  nw: number;
  cw: number;
  bw: number;
  h: number;
  col: string;
  i: number;
  bc?: number;
  bx?: number;
  side?: 'L' | 'R';
  gx?: number;
  tx?: number;
}

export const ChapMindMap: React.FC<ChapMindMapProps> = ({
  tree,
  onSelectChapter,
  onSelectSection,
}) => {
  const boxRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => {
    const byCh: Record<string, Record<string, number>> = {};
    for (const c of tree?.chapters || []) {
      byCh[c.name] = {};
      for (const sc of c.secs2 || c.secs) {
        byCh[c.name][sc.name] = sc.count;
      }
    }
    const chs = Object.keys(byCh).sort(cmpNum);
    if (!chs.length) return null;

    const FS = 12;
    const FS2 = 11;
    const FS3 = 9.8;
    const ROW = 16.6;
    const GAP = 20;
    const LABGAP = 16;
    const PADL = 30;
    const BR = 64;
    const STEM = 34;
    const CR = 52;
    const MAXLBL = 180;

    const items: MapItem[] = chs.map((c, i) => {
      const secs = Object.keys(byCh[c]).sort(cmpNum);
      const mm = String(c).match(/^\s*(\d+)\s*[\.\u3001\uff0e]\s*(.+)$/);
      const no = mm ? mm[1] : String(i + 1);
      const nm = mm ? mm[2] : String(c);
      let cnt = 0;
      secs.forEach((s) => {
        cnt += byCh[c][s];
      });
      let nw = 0;
      let lw = 0;
      secs.forEach((s) => {
        nw = Math.max(nw, tw(String(byCh[c][s]), FS3));
        lw = Math.max(lw, tw(cut(s, FS2, MAXLBL), FS2));
      });
      const cw = Math.max(26, tw(String(cnt), 11) + 16);
      const bw = 11 + 22 + 9 + tw(nm, FS) + 12 + cw + 11;
      const h = Math.max(46, (secs.length - 1) * ROW + 24);
      return { name: c, nm, no, secs, cnt, lw, nw, cw, bw, h, col: PAL[i % PAL.length], i };
    });

    let best: { score: number; L: MapItem[]; R: MapItem[] } | null = null;
    const N = items.length;
    for (let mask = 1; mask < (1 << N) - 1; mask++) {
      const L: MapItem[] = [];
      const R: MapItem[] = [];
      let hL = 0;
      let hR = 0;
      for (let k = 0; k < N; k++) {
        if (mask & (1 << k)) {
          L.push(items[k]);
          hL += items[k].h + GAP;
        } else {
          R.push(items[k]);
          hR += items[k].h + GAP;
        }
      }
      const dd = Math.abs(hL - hR);
      let cross = 0;
      for (let k2 = 1; k2 < N; k2++) {
        if (((mask >> (k2 - 1)) & 1) !== ((mask >> k2) & 1)) cross++;
      }
      const score = dd + 48 * cross;
      if (!best || score < best.score) best = { score, L, R };
    }
    if (!best) best = { score: 0, L: items, R: [] };

    const left = best.L;
    const right = best.R;
    const mx = (a: MapItem[], f: (x: MapItem) => number, d: number) =>
      a.length ? Math.max(...a.map(f)) : d;

    const bwL = mx(left, (x) => x.bw, 100);
    const lwL = mx(left, (x) => x.lw, 50);
    const nwL = mx(left, (x) => x.nw, 10);
    const bwR = mx(right, (x) => x.bw, 100);
    const lwR = mx(right, (x) => x.lw, 50);
    const nwR = mx(right, (x) => x.nw, 10);

    const labL0 = PADL;
    const labL1 = PADL + lwL + 7 + nwL;
    const cardL1 = labL1 + LABGAP + bwL;
    const sxL = cardL1 + BR;
    const cx = sxL + STEM + CR;
    const sxR = cx + STEM + CR;
    const cardR0 = sxR + BR;
    const labR0 = cardR0 + bwR + LABGAP;
    const W = labR0 + nwR + 7 + lwR + PADL;

    let HL = 0;
    let HR = 0;
    left.forEach((x) => {
      HL += x.h + GAP;
    });
    if (left.length) HL -= GAP;
    right.forEach((x) => {
      HR += x.h + GAP;
    });
    if (right.length) HR -= GAP;
    const H = Math.max(HL, HR, 200) + 28;
    const yL = (H - HL) / 2;
    const yR = (H - HR) / 2;
    const cy = H / 2;

    let y = yL;
    left.forEach((it) => {
      it.bc = y + it.h / 2;
      it.bx = cardL1 - bwL;
      it.side = 'L';
      it.gx = labL1;
      it.tx = labL1 - nwL - 7;
      y += it.h + GAP;
    });
    let y2 = yR;
    right.forEach((it) => {
      it.bc = y2 + it.h / 2;
      it.bx = cardR0;
      it.side = 'R';
      it.gx = labR0;
      it.tx = labR0 + nwR + 7;
      y2 += it.h + GAP;
    });

    return {
      W,
      H,
      cx,
      cy,
      CR,
      BR,
      sxL,
      sxR,
      cardL1,
      cardR0,
      labL0,
      labR0,
      lwL,
      nwL,
      lwR,
      nwR,
      FS,
      FS2,
      FS3,
      ROW,
      MAXLBL,
      items,
      byCh,
    };
  }, [tree]);

  useEffect(() => {
    let userInteracted = false;
    const b = boxRef.current;
    if (!b) return;
    const markUser = (e: Event) => {
      if (b.contains(e.target as Node)) userInteracted = true;
    };
    const events = ['touchstart', 'pointerdown', 'mousedown', 'wheel'];
    events.forEach((t) => document.addEventListener(t, markUser, true));

    const center = () => {
      const svg = b.querySelector('svg');
      const small = document.documentElement.clientWidth <= 900;
      if (svg && small) {
        const w0 = parseFloat(svg.getAttribute('width') || '0') || 0;
        if (w0 > 0 && Math.abs(svg.getBoundingClientRect().width - w0) > 1) {
          svg.style.width = `${w0}px`;
          svg.style.maxWidth = 'none';
          svg.style.height = 'auto';
        }
      } else if (svg) {
        svg.style.width = '';
        svg.style.maxWidth = '';
        svg.style.height = '';
      }
      if (userInteracted) return;
      const w = b.clientWidth;
      const need = (b.scrollWidth - w) / 2;
      if (need > 4 && Math.abs(b.scrollLeft - need) > 4) {
        b.scrollLeft = Math.round(need);
      }
    };

    center();
    const timer = window.setInterval(center, 400);
    const stopTimer = window.setTimeout(() => window.clearInterval(timer), 8000);
    const onResize = () => {
      userInteracted = false;
      window.setTimeout(center, 150);
    };
    window.addEventListener('resize', onResize);

    return () => {
      events.forEach((t) => document.removeEventListener(t, markUser, true));
      window.clearInterval(timer);
      window.clearTimeout(stopTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [layout]);

  if (!layout) {
    return <div className="maptree" id="chapTree" ref={boxRef} />;
  }

  const {
    W,
    H,
    cx,
    cy,
    CR,
    BR,
    sxL,
    sxR,
    cardL1,
    cardR0,
    labL0,
    labR0,
    lwL,
    nwL,
    lwR,
    nwR,
    FS,
    FS2,
    FS3,
    ROW,
    MAXLBL,
    items,
    byCh,
  } = layout;

  return (
    <div className="maptree" id="chapTree" ref={boxRef}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="mtBg" cx="50%" cy="50%" r="62%">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#F7FAFE" />
          </radialGradient>
          <radialGradient id="mtGlow">
            <stop offset="0" stopColor="#CFE1F7" stopOpacity=".55" />
            <stop offset="0.55" stopColor="#DCEAF9" stopOpacity=".22" />
            <stop offset="1" stopColor="#DCEAF9" stopOpacity="0" />
          </radialGradient>
          <pattern id="mtDot" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="#D9E3F0" />
          </pattern>
          <filter id="mtSh" x="-25%" y="-60%" width="150%" height="240%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.6" floodColor="#27476F" floodOpacity="0.14" />
          </filter>
          <filter id="mtShC" x="-60%" y="-60%" width="220%" height="220%">
            <feDropShadow dx="0" dy="5" stdDeviation="9" floodColor="#2F6FB2" floodOpacity="0.20" />
          </filter>
          <radialGradient id="coreBg" cx="38%" cy="30%" r="78%">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.62" stopColor="#FBFDFF" />
            <stop offset="1" stopColor="#E8F1FB" />
          </radialGradient>
          <linearGradient id="coreRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={tint('#2F6FB2', 0.42)} />
            <stop offset="0.5" stopColor={tint('#2F6FB2', 0.14)} />
            <stop offset="1" stopColor={tint('#2F6FB2', 0.4)} />
          </linearGradient>
          {items.map((it) => {
            const gx0 = it.side === 'L' ? sxL : sxR;
            const gx1 = it.side === 'L' ? cardL1 : cardR0;
            return (
              <React.Fragment key={it.i}>
                <linearGradient id={`cb${it.i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={tint(it.col, 0.8)} />
                  <stop offset="1" stopColor={it.col} />
                </linearGradient>
                <linearGradient id={`cg${it.i}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#FFFFFF" />
                  <stop offset="0.5" stopColor="#FFFFFF" />
                  <stop offset="1" stopColor={tint(it.col, 0.13)} />
                </linearGradient>
                <linearGradient
                  id={`gln${it.i}`}
                  gradientUnits="userSpaceOnUse"
                  x1={gx0}
                  y1={cy}
                  x2={gx1}
                  y2={it.bc}
                >
                  <stop offset="0" stopColor={tint('#2F6FB2', 0.26)} />
                  <stop offset="0.55" stopColor={tint(it.col, 0.4)} />
                  <stop offset="1" stopColor={tint(it.col, 0.8)} />
                </linearGradient>
              </React.Fragment>
            );
          })}
        </defs>

        <rect x="0" y="0" width={W} height={H} fill="url(#mtBg)" />
        <rect x="0" y="0" width={W} height={H} fill="url(#mtDot)" opacity=".42" />
        <circle cx={cx} cy={cy} r={CR * 3.3} fill="url(#mtGlow)" />

        <path
          d={`M${cx - CR} ${cy} L${sxL} ${cy}`}
          fill="none"
          stroke={tint('#2F6FB2', 0.44)}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d={`M${cx + CR} ${cy} L${sxR} ${cy}`}
          fill="none"
          stroke={tint('#2F6FB2', 0.44)}
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {items.map((it) => {
          const x0 = it.side === 'L' ? sxL : sxR;
          const x1 = it.side === 'L' ? cardL1 : cardR0;
          const sg = x1 > x0 ? 1 : -1;
          const bc = it.bc || 0;
          const c1x = x0 + sg * BR * 0.46;
          const c1y = cy + (bc - cy) * 0.26;
          const c2x = x1 - sg * BR * 0.4;
          const c2y = bc;
          const d = `M${x0} ${cy} C${c1x} ${c1y} ${c2x} ${c2y} ${x1} ${bc}`;
          return (
            <React.Fragment key={`path-${it.i}`}>
              <path
                className="mtp"
                pathLength={100}
                d={d}
                fill="none"
                stroke={`url(#gln${it.i})`}
                strokeWidth="6"
                opacity=".11"
                strokeLinecap="round"
              />
              <path
                className="mtp"
                pathLength={100}
                d={d}
                fill="none"
                stroke={`url(#gln${it.i})`}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </React.Fragment>
          );
        })}

        {items.map((it) => {
          const bx = it.bx || 0;
          const bc = it.bc || 0;
          const cxb = bx + it.bw - 11 - it.cw;
          return (
            <g
              key={`node-${it.i}`}
              className="mtn"
              data-ch={it.name}
              onClick={() => onSelectChapter(it.name)}
            >
              <title>{`${it.name} \u00b7 ${it.cnt} \u6761`}</title>
              <rect
                className="mtcard"
                x={bx}
                y={bc - 20}
                width={it.bw}
                height="40"
                rx="11"
                fill={`url(#cg${it.i})`}
                stroke={tint(it.col, 0.36)}
                strokeWidth="1"
                filter="url(#mtSh)"
              />
              <rect x={bx + 11} y={bc - 11} width="22" height="22" rx="7" fill={`url(#cb${it.i})`} />
              <text
                x={bx + 22}
                y={bc + 4}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#FFFFFF"
              >
                {it.no}
              </text>
              <text x={bx + 42} y={bc + 4.4} fontSize={FS} fontWeight="600" fill="#22303F">
                {it.nm}
              </text>
              <rect
                x={cxb}
                y={bc - 8.5}
                width={it.cw}
                height="17"
                rx="8.5"
                fill={tint(it.col, 0.15)}
              />
              <text
                className="mtc"
                x={cxb + it.cw / 2}
                y={bc + 3.9}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill={it.col}
              >
                {it.cnt}
              </text>
            </g>
          );
        })}

        {items.map((it) => {
          const x1 = it.side === 'L' ? cardL1 : cardR0;
          return (
            <circle
              key={`dot-${it.i}`}
              cx={x1}
              cy={it.bc}
              r="3.1"
              fill="#FFFFFF"
              stroke={tint(it.col, 0.78)}
              strokeWidth="1.5"
            />
          );
        })}

        {items.map((it) => {
          const n = it.secs.length;
          const top = (it.bc || 0) - ((n - 1) * ROW) / 2;
          const hx = it.side === 'L' ? labL0 - 6 : labR0 - 6;
          const hw = (nwL + nwR > 0 ? (it.side === 'L' ? lwL + nwL + 7 : lwR + nwR + 7) : 100) + 14;
          return (
            <React.Fragment key={`secs-${it.i}`}>
              {it.secs.map((sn, k) => {
                const ty = top + k * ROW;
                const c = byCh[it.name][sn];
                const label = cut(sn, FS2, MAXLBL);
                return (
                  <g
                    key={`${it.i}-${sn}`}
                    className="mtsg"
                    data-ch={it.name}
                    data-sec={sn}
                    onClick={() => onSelectSection(it.name, sn)}
                  >
                    <title>{`${sn} \u00b7 ${c} \u6761`}</title>
                    <rect
                      className="mthl"
                      x={hx}
                      y={ty - 7.6}
                      width={hw}
                      height="15.2"
                      rx="4"
                      fill="transparent"
                    />
                    {it.side === 'L' ? (
                      <>
                        <text
                          className="mts"
                          x={it.tx}
                          y={ty + 3.6}
                          textAnchor="end"
                          fontSize={FS2}
                          fill="#46566C"
                        >
                          {label}
                        </text>
                        <text
                          className="mtc"
                          x={it.gx}
                          y={ty + 3.6}
                          textAnchor="end"
                          fontSize={FS3}
                          fill="#8CA0B8"
                        >
                          {c}
                        </text>
                      </>
                    ) : (
                      <>
                        <text className="mtc" x={it.gx} y={ty + 3.6} fontSize={FS3} fill="#8CA0B8">
                          {c}
                        </text>
                        <text className="mts" x={it.tx} y={ty + 3.6} fontSize={FS2} fill="#46566C">
                          {label}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </React.Fragment>
          );
        })}

        <g className="mtcore">
          <circle cx={cx} cy={cy} r={CR + 21} fill="none" stroke="#E1E9F3" strokeWidth="1" />
          <circle
            cx={cx}
            cy={cy}
            r={CR + 13}
            fill="none"
            stroke={tint('#2F6FB2', 0.17)}
            strokeWidth="1"
            strokeDasharray="1.5 6"
          />
          <circle
            cx={cx}
            cy={cy}
            r={CR}
            fill="url(#coreBg)"
            stroke="url(#coreRing)"
            strokeWidth="1.2"
            filter="url(#mtShC)"
          />
          <circle cx={cx} cy={cy} r={CR - 8} fill="none" stroke={tint('#2F6FB2', 0.08)} strokeWidth="1" />
          <text
            x={cx}
            y={cy - 13}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="22"
            fontWeight="700"
            fill="#1B2A3D"
            letterSpacing="1"
          >
            药品
          </text>
          <text
            x={cx}
            y={cy + 14}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="22"
            fontWeight="700"
            fill="#1B2A3D"
            letterSpacing="1"
          >
            法规
          </text>
        </g>
      </svg>
    </div>
  );
};
