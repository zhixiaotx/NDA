export type PortalView = 'overview' | 'library' | 'graph' | 'cdefaq';

export interface StatsData {
  total: number;
  rows: number;
  current: number;
  orgCount: number;
  years: Record<string, number>;
  orgs: Record<string, number>;
  kinds: Record<string, number>;
  levels: Record<string, number>;
  chains: Record<string, number>;
  status: Record<string, number>;
}

export interface TreeSec {
  name: string;
  count: number;
}

export interface TreeChapter {
  name: string;
  count: number;
  secs: TreeSec[];
  secs2?: TreeSec[];
}

export interface TreeData {
  chapters: TreeChapter[];
}

export interface LatestItem {
  i: string;
  t: string;
  d: string;
  s: string;
  o: string;
  k: string;
}

export interface RegListItem {
  i: string;
  t: string;
  d: string;
  s: string;
  e?: string;
  row: number;
  g: string;
  gt: string;
  rel: string;
  hl: string;
  why: string;
  sec?: string;
  mxt?: number;
  xsum?: string;
}

export interface ListSection {
  name: string;
  ch: string;
  count: number;
  items: RegListItem[];
}

export interface ListResponse {
  total: number;
  secTotal: number;
  page: number;
  pages: number;
  ps: number;
  q: string;
  hits: number;
  secs: ListSection[];
}

export interface FindHit {
  did: number;
  i: string;
  t: string;
  d: string;
  o: string;
  sec: string;
  ch: string;
  link: string;
  s: string;
  g: string;
  row: number;
  how: string;
  score: number;
  matched: string[];
  snippet: string;
}

export interface FindResponse {
  q: string;
  total: number;
  page: number;
  pages: number;
  ps: number;
  terms: string[];
  hits: FindHit[];
  ndoc: number;
  mode: string;
}

export interface AttachmentItem {
  name?: string;
  url?: string;
}

export interface ItemDetail {
  i: string;
  t: string;
  d: string;
  ch: string;
  sec: string;
  s2: string;
  s: string;
  o: string;
  c: string;
  k: string;
  w: string;
  link: string;
  row: number;
  src: string;
  sum: string;
  atts: Array<AttachmentItem | string>;
}

export interface GraphChapter {
  name: string;
  count: number;
  idx: number;
}

export interface GraphSec {
  name: string;
  ch: string;
  count: number;
}

export interface GraphEdge {
  s: string;
  t: string;
  w: number;
}

export interface GraphData {
  chapters: GraphChapter[];
  secs: GraphSec[];
  edges: GraphEdge[];
}

export interface ChapterGraphItem {
  i: string;
  t: string;
  d: string;
  s: string;
  o?: string;
  row: number;
  hot?: number;
}

export interface ChapterGraphSec {
  n: string;
  ch: string;
  c: number;
  items?: ChapterGraphItem[];
  mine?: boolean;
  pairs?: Array<[string, string]>;
}

export interface ChapterGraphData {
  name: string;
  secs: ChapterGraphSec[];
  partners: ChapterGraphSec[];
  edges: GraphEdge[];
  cold: Array<{ n: string; ch: string; c: number }>;
}

export interface SecGraphItem {
  i: string;
  t: string;
  d: string;
  s: string;
  o?: string;
  row: number;
  hasSum?: boolean;
}

export interface SecGraphCross {
  sec: string;
  ch: string;
  n: number;
  regs?: SecGraphItem[];
  pairs?: Array<[string, string]>;
}

export interface SecGraphData {
  name: string;
  total: number;
  items: SecGraphItem[];
  refs: Array<[string, string]>;
  cross: SecGraphCross[];
  linked: string[];
}

export interface GSumNode {
  d: string;
  e: string;
  k?: string;
  br?: string;
}

export interface GSumAllMember {
  r: number;
  i: string;
  d: string;
  s: string;
  e?: string;
  t: string;
  rel?: string;
  sec?: string;
  xm?: string;
  mxt?: number;
  xsum?: string;
}

export interface GSumPart {
  lab: string;
  kind?: string;
  text: string;
}

export interface GSumRel {
  d?: string;
  s?: string;
  t: string;
  why?: string;
}

export interface GSumEntry {
  n: number;
  span?: string;
  stats?: string;
  typ?: string;
  succ?: string;
  cur?: string;
  main?: string;
  nodes?: GSumNode[];
  parts?: GSumPart[];
  rel?: GSumRel[];
  all?: GSumAllMember[];
  drop?: number[];
}

export interface Uiv2Data {
  gsum: Record<string, GSumEntry>;
  dstat: Record<string, string>;
}

export interface FaqItem {
  id: string;
  no: number;
  q: string;
  a: string;
  d: string;
  tab: string;
  tabs?: string[];
}

export interface FaqCol {
  tab: string;
  type: string;
  official: number;
  captured: number;
}

export interface CdeFaqData {
  data: FaqItem[];
  cols: FaqCol[];
}

export interface LocalMapData {
  L: Record<string, { r?: string; m?: string }>;
  A: Record<string, Record<string, string>>;
}

export interface LibraryFilterState {
  q: string;
  chap: string;
  sec: string;
  kind: string;
  level: string;
  chain: string;
  status: string;
  org: string;
  sort: string;
  mode: 'title' | 'full';
  page: number;
}

declare global {
  interface Window {
    echarts?: any;
  }
}
