import type {
  CdeFaqData,
  ChapterGraphData,
  FindResponse,
  GraphData,
  ItemDetail,
  LatestItem,
  ListResponse,
  LocalMapData,
  SecGraphData,
  StatsData,
  TreeData,
  Uiv2Data,
} from '../types/portal';
import { arrange, mark, why, type PoolEntry, type SearchItem } from './searchCore';

export const CHAIN_RULES: Array<[string, string[]]> = [
  ['分段生产', ['分段生产']],
  ['境外MAH', ['境外药品上市许可持有人', '境内责任人', '境外制药厂商', '境外生产药品转移']],
  ['疫苗', ['疫苗']],
  ['生物制品', ['生物制品', '抗体偶联药物', '单克隆抗体']],
  ['中药', ['中药', '饮片', '配方颗粒', '中药材']],
  ['化学药', ['化学药品', '化药', '原料药']],
  ['委托生产', ['委托生产', '受托生产', '委托加工']],
];

export const SEC2NAME: Record<string, string> = {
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

export const ORDER612: string[] = [
  '上市前生物制品变更-药学',
  '上市前化学药品变更-药学',
  '上市前申办者变更',
  '上市前方案变更',
  '上市后变更管理办法',
  '上市后临床变更',
  '上市后生物制品变更-药学',
  '上市后化学药品变更-药学',
  '上市后疫苗变更-药学',
  '上市后中药变更-药学',
  '上市后细胞治疗和基因治疗变更-药学',
  '上市后持有人和生产场地变更',
  '上市后变更受理审查与申报资料',
  '上市后变更申报程序',
  '上市后境内外转移、备案',
];

export const GD_612: Record<string, string> = {
  '上市前生物制品变更-药学':
    '药品尚在临床试验阶段、尚未获批上市时，生物制品药学变更的技术要求。核心问题是已进入临床的样品发生工艺或质量变更后，如何证明前后可比、是否需要补充研究或重新申报。收录自 2020 年首轮征求意见起至 2024 年试行稿的全部节点。',
  '上市前化学药品变更-药学':
    '临床试验期间化学药品（创新药）药学变更的技术要求，解决临床阶段样品变更后桥接与非临床/临床数据补充的问题。对应参照图「技术指南·临床方向」中的化药一支。',
  '上市前申办者变更':
    '临床试验期间更换申办者的处理规则。图上归入「申办者变更——不影响受试者安全的，进行临床期间报告」，本节目前只有 CDE 2026 年发布的问题与解答一份。',
  '上市前方案变更':
    '临床试验方案本身发生变更时的技术要求与审评程序，含方案变更技术指导原则及其征求意见稿、以及方案提交与审评的工作规范。注意与「上市后临床变更」区分：一个改试验方案，一个改已上市药品的用法用量与适应症。',
  '上市后变更管理办法':
    '上市后变更管理的纲领性文件。确立变更分类管理（审批类、备案类、报告类）、持有人主体责任与变更控制原则，是本节其余所有技术指南与程序文件的依据。',
  '上市后临床变更':
    '已上市药品在用法用量、适应症、适用人群等临床相关事项上的变更要求。图中标注该指导原则一份文件同时覆盖化学药品与生物制品，因此不按品种拆分。',
  '上市后生物制品变更-药学':
    '已上市生物制品（含血液制品、重组产品等）的生产工艺与质量变更技术要求，覆盖从 2008 年早期工艺变更管理、2011 年进口产品药典版本切换，到 2019 年药学变更指导原则、2021 年试行稿，再到 2025 年批准后变更管理方案（PACMP）。',
  '上市后化学药品变更-药学':
    '已上市化学药品的药学变更技术要求，是本节体量最大的一组。从 2008 年首版变更研究指导原则、2017 年生产工艺变更、2019 年药学变更指导原则及试行稿，延伸出溶出曲线问答、原料药变更问答、补充申请药学自评估报告与 2025 年 PACMP，形成一条完整的演化链。',
  '上市后疫苗变更-药学':
    '已上市疫苗的药学变更要求。疫苗虽属生物制品，但因监管要求最严而单列一支：从 2019 年上市后生产工艺变更征求意见，到 2024 年《已上市疫苗药学变更研究技术指导原则（试行）》。',
  '上市后中药变更-药学':
    '已上市中药的药学变更要求，含变更研究技术指导原则（2011 年版及其 2019—2021 年修订）、变更规格研究、以及变更说明书中安全性内容的申报资料撰写要求。中药按中医药理论体系单列一支，不并入化药或生物制品。',
  '上市后细胞治疗和基因治疗变更-药学':
    '细胞治疗与基因治疗产品（CGT）的药学变更要求。这类产品因个体化制备、无法完全重复生产，变更可比性判断逻辑与常规生物制品不同，故单列一支，含细胞治疗药学变更指导原则与自体 CAR-T 变更问答。',
  '上市后持有人和生产场地变更':
    '变更持证主体或生产场地的规则，与药学变更是两条线：前者动的是「谁持有、在哪生产」，后者动的是「怎么生产」。收录从 2003 年生产企业名称与场地变更审批、2010 年技术转让规定，到 2017—2018 年场地变更简化审批、2019 年 MAH 批文转移场地复函、2024 年血液制品场地变更指导原则。场地变更的收载时间早于其他类别，可追到 2003 年。',
  '上市后变更受理审查与申报资料':
    '变更申请「进得了门、交得对料」这一环，由两类文件组成：受理审查指南管形式审查（化学药品、中药、生物制品各一份，另有药品变更受理审查通用稿与受理时启动注册检验情形的说明表）；变更事项及申报资料要求管提交哪些资料项目（三类各一份）。二者合为一组，是因为在实际申报中总是配套使用。',
  '上市后变更申报程序':
    '变更申请在审评期间的流程性规则，目前收录 CDE《药品注册申请审评期间变更工作程序（试行）》，规定注册申请处于审评阶段时，申请人如何就变更事项另行提出申请、与原申请如何衔接。',
  '上市后境内外转移、备案':
    '跨境与跨境的另一侧：境外生产药品上市后备案类变更的办理程序，以及境外生产的药品转移至境内生产的注册申请申报资料要求。属图中「4.2 境内外转移、备案」一支。',
  '优化中药补充申请审评审批程序改革试点':
    '中药补充申请审评审批程序的改革试点工作方案，与化学药品、生物制品的同类试点并行，属审评程序改革而非变更技术标准，因此单列并置于末尾，不干扰技术指南主线。',
  '优化药品补充申请审评审批程序改革试点':
    '药品补充申请审评审批程序的改革试点，含 2024 年国药监药注〔2024〕10 号工作方案与后续各省级药监局开展试点的批复。图上未列此类，归入「其他」是因其性质为审评程序改革，而非变更技术要求。',
  '优化境外生产药品补充申请审评审批程序试点工作':
    '针对境外生产药品的补充申请审评审批程序优化试点，是上述改革在境外生产品种上的延伸。',
  '补充申请和进口再注册技术审评工作程序':
    '2008 年发布的补充申请与进口再注册技术审评工作程序，是变更审评在早期阶段的程序性文件，用于对照现行程序的演变。',
  '血袋执行新标准重新注册及有效期变更标注':
    '2004 年关于血袋执行新标准后重新注册、以及有效期变更如何标注的通知。属早期个案性要求，保留以备追溯。',
};

export const EFF_DATE: Record<string, string> = {
  中华人民共和国医疗保障法: '2027-01-01',
  '国家药监局关于发布药品生产质量管理规范（2010 年修订）血液制品附录修订稿的公告（2024 年第70 号）': '2027-01-01',
  '国家药监局药审中心关于发布《化学药生物等效性试验备案范围和程序》及共性问题解答的通告（2026年第51号）': '2027-02-01',
  '国家药监局关于全面开展医疗器械临床试验方案前置咨询服务的通告（2026年第40号）': '2027-01-01',
  '国家药监局关于优化海南离岛免税进口化妆品注册备案试点工作的公告（2026年第114号）': '2027-01-01',
  '国家药监局关于发布牙膏分类目录的公告（2026年第100号）': '2027-05-01',
  '国家药监局关于将眼部化妆品口唇化妆品和儿童化妆品中菌落总数限值等18项标准制修订项目纳入化妆品安全技术规范（2015年版）的公告（2026年第6号）':
    '2027-01-01',
  '国家医保局 人力资源社会保障部关于印发《国家基本医疗保险、生育保险和工伤保险药品目录》以及《商业健康保险创新药品目录》（2026年）的通知（医保发〔2026〕29号）':
    '2027-01-01',
};

export const SHORT_ORG: Record<string, string> = {
  国家药品监督管理局: '药监局',
  国家药监局药审中心: '药审中心',
  国家卫生健康委员会: '卫健委',
  国家卫生健康委: '卫健委',
  国家药监局药品评价中心: '评价中心',
  国家药典委员会: '药典委',
  国家市场监督管理总局: '市场监管总局',
  中国食品药品检定研究院: '中检院',
  国家中医药管理局: '中医药局',
  国家医保局: '医保局',
  国家药监局信息中心: '信息中心',
  工业和信息化部: '工信部',
  国务院: '国务院',
  国家药监局核查中心: '核查中心',
  外交部: '外交部',
  国家药监局药品审评中心: '药审中心',
};

export function numKey(t: string): number[] {
  const m = String(t || '').match(/^\s*(\d+(?:\.\d+)*)/);
  return m ? m[1].split('.').map(Number) : [9999];
}

export function cmpNum(a: string, b: string): number {
  const x = numKey(a);
  const y = numKey(b);
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) {
    const p = x[i] || 0;
    const q = y[i] || 0;
    if (p !== q) return p - q;
  }
  return String(a).localeCompare(String(b));
}

export function stCls(v?: string): string {
  return v === '现行'
    ? 'ok'
    : v === '征求意见'
      ? 'draft'
      : v === '已废止'
        ? 'dead'
        : v === '已被修改'
          ? 'mod'
          : v === '试点结束'
            ? 'trial'
            : v === '尚未生效'
              ? 'pending'
              : v === '部分失效'
                ? 'part'
                : 'dead';
}

export function stLabel(x: { s?: string; t?: string; e?: string }): { txt: string; tip: string } {
  const s = x.s || '';
  if (s === '尚未生效') {
    const e = (x.t && EFF_DATE[x.t]) || x.e || '';
    if (e) return { txt: e, tip: `尚未生效 · ${e} 起施行` };
  }
  return { txt: s, tip: s };
}

const LF_BASE = 'http://127.0.0.1:8899';

export function lfEnc(p: string): string {
  return String(p)
    .replace(/\\/g, '/')
    .split('/')
    .map(encodeURIComponent)
    .join('/');
}

export function lfUrl(r?: string): string {
  return r ? `${LF_BASE}/files/${lfEnc(r)}` : '';
}

export function lfDir(r?: string): string {
  const a = String(r || '').split('/');
  a.pop();
  return a.join('/');
}

export function lfRaw(r?: string): string {
  return `D:\\06 法规文件\\${String(r || '').replace(/\//g, '\\')}`;
}

const SEC2PREFIX: Record<string, string> = Object.fromEntries(
  Object.entries(SEC2NAME).map(([k, v]) => [v, `${k}.`])
);

export class ApiError extends Error {
  rate?: boolean;
  retry?: number;
  stale?: boolean;
  http?: number;
}

let apiToken = 'local-portal-token';
let staticMode: boolean | null = null;

interface StaticCatalogSec {
  name: string;
  ch: string;
  count: number;
  items: SearchItem[];
}

const staticCache: {
  stats?: Promise<StatsData>;
  tree?: Promise<TreeData>;
  sugpool?: Promise<{ pool: PoolEntry[] }>;
  graph?: Promise<GraphData>;
  latest?: Promise<{ items: LatestItem[] }>;
  chapters?: Promise<Record<string, ChapterGraphData>>;
  graphSecs?: Promise<Record<string, SecGraphData>>;
  catalog?: Promise<StaticCatalogSec[]>;
  itemsCache?: Promise<Record<string, ItemDetail>>;
  links?: Promise<Record<string, string>>;
  localmap?: Promise<LocalMapData>;
} = {};

export function buildOfficialFallbackLink(org?: string, title?: string, docNo?: string): string {
  const o = String(org || '');
  const rawQ = String(docNo || title || '')
    .replace(/[《》【】（）()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const cleanTitle = String(title || '')
    .replace(/[《》]/g, '')
    .trim()
    .slice(0, 60);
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

function fetchStaticJson<T>(relPath: string): Promise<T> {
  return fetch(relPath).then(async (res) => {
    if (!res.ok) throw new ApiError(`HTTP ${res.status}`);
    return (await res.json()) as T;
  });
}

function getStaticCatalog(): Promise<StaticCatalogSec[]> {
  if (!staticCache.catalog) {
    staticCache.catalog = fetchStaticJson<StaticCatalogSec[]>('./data/portal/catalog.json');
  }
  return staticCache.catalog;
}

function getStaticItemsCache(): Promise<Record<string, ItemDetail>> {
  if (!staticCache.itemsCache) {
    staticCache.itemsCache = fetchStaticJson<Record<string, ItemDetail>>(
      './data/portal/items_cache.json'
    ).catch(() => ({}));
  }
  return staticCache.itemsCache;
}

function getStaticLinks(): Promise<Record<string, string>> {
  if (!staticCache.links) {
    staticCache.links = fetchStaticJson<Record<string, string>>('./data/portal/links.json').catch(
      () => ({})
    );
  }
  return staticCache.links;
}

function getStaticLocalmap(): Promise<LocalMapData> {
  if (!staticCache.localmap) {
    staticCache.localmap = fetch('./localmap.json', { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<LocalMapData>) : { L: {}, A: {} }))
      .catch(() => ({ L: {}, A: {} }));
  }
  return staticCache.localmap;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const API_BASE_KEY = 'drug_portal_api_base';

export function resolveApiBase(): string {
  try {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const qp = sp.get('api');
      if (qp !== null) {
        if (qp === '' || qp === 'off' || qp === 'none') {
          window.localStorage.removeItem(API_BASE_KEY);
          return '';
        }
        const cleaned = qp.trim().replace(/\/+$/, '');
        window.localStorage.setItem(API_BASE_KEY, cleaned);
        return cleaned;
      }
      const saved = window.localStorage.getItem(API_BASE_KEY);
      if (saved) return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore storage/url errors
  }
  const envBase = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE || '';
  return envBase.trim().replace(/\/+$/, '');
}

function isValidApiPayload<T>(data: unknown, validate?: (d: T) => boolean): data is T {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const obj = data as Record<string, unknown>;
  if (obj.service === 'drug-portal-cors-proxy' || obj.error) return false;
  if (validate && !validate(data as T)) return false;
  return true;
}

async function apiGet<T>(
  path: string,
  staticFallback: () => Promise<T>,
  retried = false,
  validate?: (d: T) => boolean
): Promise<T> {
  if (staticMode === true) {
    return staticFallback();
  }
  try {
    const res = await fetch(path, {
      headers: { Accept: 'application/json', 'X-Api-Token': apiToken },
    });
    if (res.status === 403 && !retried) {
      const tkRes = await fetch('./api/token', {
        headers: { Accept: 'application/json', 'X-Api-Token': apiToken },
      });
      if (tkRes.ok) {
        const tkJson = (await tkRes.json()) as { token?: string };
        if (tkJson.token) {
          apiToken = tkJson.token;
          return apiGet<T>(path, staticFallback, true, validate);
        }
      }
    }
    if (res.status === 429) {
      try {
        return await staticFallback();
      } catch {
        const e = new ApiError('rate');
        e.rate = true;
        e.retry = Number(res.headers.get('Retry-After')) || 60;
        throw e;
      }
    }
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      staticMode = true;
      return staticFallback();
    }
    const json = (await res.json()) as unknown;
    if (!isValidApiPayload<T>(json, validate)) {
      staticMode = true;
      return staticFallback();
    }
    staticMode = false;
    return json;
  } catch (err) {
    if (err instanceof ApiError && err.rate) throw err;
    staticMode = true;
    return staticFallback();
  }
}

async function apiGetWithProxy<T>(
  apiPath: string,
  staticFallback: () => Promise<T>,
  validate?: (d: T) => boolean
): Promise<T> {
  const base = resolveApiBase();
  if (base) {
    try {
      const res = await fetch(`${base}/${apiPath.replace(/^\.?\//, '')}`, {
        headers: { Accept: 'application/json', 'X-Api-Token': apiToken },
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = (await res.json()) as unknown;
        if (isValidApiPayload<T>(json, validate)) {
          return json;
        }
      }
    } catch {
      // Fall through to local/static handling
    }
  }
  return apiGet<T>(apiPath, staticFallback, false, validate);
}

async function staticList(params: Record<string, string | number | undefined>): Promise<ListResponse> {
  const catalogSecs = await getStaticCatalog();
  const page = Math.max(1, parseInt(String(params.page || '1'), 10) || 1);
  const ps = Math.max(1, Math.min(50, parseInt(String(params.ps || '3'), 10) || 3));
  const q = String(params.q || '').trim();
  const ch = String(params.ch || '').trim();
  const sec = String(params.sec || '').trim();
  const kind = String(params.kind || '').trim();
  const level = String(params.level || '').trim();
  const chain = String(params.chain || '').trim();
  const status = String(params.status || '').trim();
  const org = String(params.org || '').trim();
  const secPrefix = sec ? SEC2PREFIX[sec] || '' : '';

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

  const secBuckets: ListResponse['secs'] = [];
  let hits = filtered.length;

  if (q) {
    const arranged = arrange(filtered.map((x) => ({ ...x })), q);
    if (arranged) {
      hits = arranged.hits;
      const map = new Map<string, ListResponse['secs'][number]>();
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
    const map = new Map<string, ListResponse['secs'][number]>();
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
  return {
    total: q ? hits : total,
    secTotal,
    page: safePage,
    pages,
    ps,
    q,
    hits,
    secs: secBuckets.slice((safePage - 1) * ps, safePage * ps),
  };
}

async function staticItem(id: string): Promise<ItemDetail> {
  const [cache, links, catalogSecs, lm] = await Promise.all([
    getStaticItemsCache(),
    getStaticLinks(),
    getStaticCatalog(),
    getStaticLocalmap(),
  ]);
  if (cache[id]) {
    const cached = cache[id];
    const resolvedLink =
      links[id] || cached.link || buildOfficialFallbackLink(cached.o || cached.c, cached.t, cached.w);
    if (resolvedLink === cached.link) return cached;
    return {
      ...cached,
      link: resolvedLink,
    };
  }
  for (const sec of catalogSecs) {
    const it = sec.items.find((x) => x.i === id);
    if (it) {
      const attMap = (lm.A && lm.A[id]) || {};
      const resolvedLink = links[id] || buildOfficialFallbackLink(it.o, it.t, it.w);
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
        link: resolvedLink,
        row: it.row || 0,
        src: it.o || '',
        sum: it.rel || '',
        atts: Object.keys(attMap).map((name) => ({ name, url: '' })),
      };
    }
  }
  throw new ApiError('not_found');
}

async function staticFind(params: Record<string, string | number | undefined>): Promise<FindResponse> {
  const q = String(params.q || '').trim();
  const page = Math.max(1, parseInt(String(params.page || '1'), 10) || 1);
  const ps = Math.max(1, Math.min(30, parseInt(String(params.ps || '10'), 10) || 10));
  if (!q) {
    return { q: '', total: 0, page: 1, pages: 1, ps, terms: [], hits: [], ndoc: 8165, mode: 'fulltext' };
  }
  const [catalogSecs, cache, links, lm] = await Promise.all([
    getStaticCatalog(),
    getStaticItemsCache(),
    getStaticLinks(),
    getStaticLocalmap(),
  ]);
  const terms: string[] = [];
  if (q.length <= 2) terms.push(q);
  else {
    for (let i = 0; i < q.length - 1; i++) {
      const bg = q.slice(i, i + 2).trim();
      if (bg && !terms.includes(bg)) terms.push(bg);
    }
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  const lowerQ = q.toLowerCase();
  const scored: Array<{ item: SearchItem; score: number; snippet: string }> = [];

  for (const sec of catalogSecs) {
    for (const it of sec.items) {
      const cached = cache[it.i];
      const sumText = (cached && typeof cached.sum === 'string' ? cached.sum : '') || it.rel || '';
      const lmEntry = lm.L && lm.L[it.i];
      const lmText = lmEntry ? `${lmEntry.r || ''} ${lmEntry.m || ''}` : '';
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
      let snippet = escapeHtml(sourceBody.slice(start, start + 180));
      for (const tk of tokens) {
        const escapedTk = tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        snippet = snippet.replace(new RegExp(`(${escapedTk})`, 'gi'), '<mark>$1</mark>');
      }
      scored.push({ item: it, score, snippet });
    }
  }

  scored.sort((a, b) => b.score - a.score || (b.item.d || '').localeCompare(a.item.d || ''));
  const total = scored.length;
  const pages = Math.max(1, Math.ceil(total / ps));
  const safePage = Math.min(Math.max(1, page), pages);
  const slice = scored.slice((safePage - 1) * ps, safePage * ps);

  return {
    q,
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
      link: links[item.i] || (cache[item.i]?.link as string) || '',
      s: item.s || '',
      g: item.g || '',
      row: item.row || 0,
      how: 'static',
      score,
      matched: tokens,
      snippet,
    })),
    ndoc: 8165,
    mode: 'fulltext',
  };
}

export const PortalAPI = {
  stats: () =>
    apiGet<StatsData>(
      './api/stats',
      () => {
        if (!staticCache.stats) staticCache.stats = fetchStaticJson<StatsData>('./data/portal/stats.json');
        return staticCache.stats;
      },
      false,
      (d) => typeof d.total === 'number' && typeof d.rows === 'number'
    ),
  tree: () =>
    apiGet<TreeData>(
      './api/tree',
      () => {
        if (!staticCache.tree) staticCache.tree = fetchStaticJson<TreeData>('./data/portal/tree.json');
        return staticCache.tree;
      },
      false,
      (d) => Array.isArray(d.chapters)
    ),
  sugpool: () =>
    apiGet<{ pool: PoolEntry[] }>(
      './api/sugpool',
      () => {
        if (!staticCache.sugpool) {
          staticCache.sugpool = fetchStaticJson<{ pool: PoolEntry[] }>('./data/portal/sugpool.json');
        }
        return staticCache.sugpool;
      },
      false,
      (d) => Array.isArray(d.pool)
    ),
  graph: () =>
    apiGet<GraphData>(
      './api/graph',
      () => {
        if (!staticCache.graph) staticCache.graph = fetchStaticJson<GraphData>('./data/portal/graph.json');
        return staticCache.graph;
      },
      false,
      (d) => Array.isArray(d.secs)
    ),
  latest: (n = 20) =>
    apiGet<{ items: LatestItem[] }>(
      `./api/latest?n=${n}`,
      async () => {
        if (!staticCache.latest) {
          staticCache.latest = fetchStaticJson<{ items: LatestItem[] }>('./data/portal/latest.json');
        }
        const d = await staticCache.latest;
        return { items: (d.items || []).slice(0, n) };
      },
      false,
      (d) => Array.isArray(d.items)
    ),
  chapter: (name: string) =>
    apiGet<ChapterGraphData>(
      `./api/chapter?name=${encodeURIComponent(name)}`,
      async () => {
        if (!staticCache.chapters) {
          staticCache.chapters = fetchStaticJson<Record<string, ChapterGraphData>>(
            './data/portal/chapters.json'
          );
        }
        const all = await staticCache.chapters;
        return all[name] || { name, secs: [], partners: [], edges: [], cold: [] };
      },
      false,
      (d) => Array.isArray(d.secs)
    ),
  sec: (name: string) =>
    apiGet<SecGraphData>(
      `./api/sec?name=${encodeURIComponent(name)}`,
      async () => {
        if (!staticCache.graphSecs) {
          staticCache.graphSecs = fetchStaticJson<Record<string, SecGraphData>>(
            './data/portal/graph_secs.json'
          );
        }
        const all = await staticCache.graphSecs;
        return all[name] || { name, total: 0, items: [], refs: [], cross: [], linked: [] };
      },
      false,
      (d) => Array.isArray(d.items)
    ),
  item: async (id: string) => {
    const [detail, links] = await Promise.all([
      apiGetWithProxy<ItemDetail>(
        `./api/item/${encodeURIComponent(id)}`,
        () => staticItem(id),
        (d) => typeof d.t === 'string' || typeof d.i === 'string'
      ),
      getStaticLinks(),
    ]);
    const localLink = links[id];
    if (localLink && detail.link !== localLink) {
      return { ...detail, link: localLink };
    }
    return detail;
  },
  list: (params: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) q.set(k, String(v));
    });
    return apiGet<ListResponse>(
      `./api/list?${q.toString()}`,
      () => staticList(params),
      false,
      (d) => Array.isArray(d.secs)
    );
  },
  find: async (params: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) q.set(k, String(v));
    });
    const [res, links] = await Promise.all([
      apiGetWithProxy<FindResponse>(
        `./api/find?${q.toString()}`,
        () => staticFind(params),
        (d) => Array.isArray(d.hits)
      ),
      getStaticLinks(),
    ]);
    if (Array.isArray(res.hits) && res.hits.length > 0) {
      return {
        ...res,
        hits: res.hits.map((hit) => ({
          ...hit,
          link: links[hit.i] || hit.link || '',
        })),
      };
    }
    return res;
  },
  uiv2: async (): Promise<Uiv2Data> => {
    const res = await fetch('./data/uiv2.json');
    if (!res.ok) return { gsum: {}, dstat: {} };
    return (await res.json()) as Uiv2Data;
  },
  cdefaq: async (): Promise<CdeFaqData> => {
    const res = await fetch('./data/cdefaq.json');
    if (!res.ok) return { data: [], cols: [] };
    return (await res.json()) as CdeFaqData;
  },
  localmap: async (): Promise<LocalMapData> => {
    return getStaticLocalmap();
  },
};
