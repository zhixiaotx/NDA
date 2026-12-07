/**
 * Cloudflare Worker (支持 Static Assets 同域部署 与 纯 CORS 代理双模式)
 *
 * 1. 若同时托管前端静态资源 (env.ASSETS)：静态文件直接透传，未知 /api/* 路由返回 404，
 *    使前端自动读取 dist/data/portal/*.json 中的 4,680 条离线全量数据。
 * 2. /api/item/:id 与 /api/find 可按需代理至源站（也可由前端静态缓存兜底）。
 */

const UPSTREAM_BASE = 'https://drug-regulation-portal.app.workbuddy.host';
const SHARECODE = 'MRZG2WXXKZ';

let cachedToken = '';
let tokenAt = 0;

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Api-Token',
    ...extra,
  };
}

async function getToken(force = false) {
  if (!force && cachedToken && Date.now() - tokenAt < 10 * 60 * 1000) {
    return cachedToken;
  }
  const res = await fetch(`${UPSTREAM_BASE}/?sharecode=${SHARECODE}`);
  if (!res.ok) return cachedToken;
  const html = await res.text();
  const m = html.match(/window\.__API_TOKEN__="([^"]+)"/);
  if (m) {
    cachedToken = m[1];
    tokenAt = Date.now();
  }
  return cachedToken;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith('/api/')) {
      if (env && env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return new Response(JSON.stringify({ ok: true, service: 'drug-portal-cors-proxy' }), {
        status: 200,
        headers: corsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
      });
    }

    if (path === '/api/token') {
      const tk = await getToken(true);
      return new Response(JSON.stringify({ token: tk || 'ok' }), {
        status: 200,
        headers: corsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
      });
    }

    if (!path.startsWith('/api/item/') && path !== '/api/find') {
      return new Response(JSON.stringify({ error: 'not_found' }), {
        status: 404,
        headers: corsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
      });
    }

    const upstreamParams = new URLSearchParams(url.searchParams);
    upstreamParams.set('sharecode', SHARECODE);
    const targetUrl = `${UPSTREAM_BASE}${path}?${upstreamParams.toString()}`;

    let tk = await getToken(false);
    let upstreamRes = await fetch(targetUrl, {
      headers: {
        Accept: 'application/json',
        'X-Api-Token': tk,
        Referer: `${UPSTREAM_BASE}/?sharecode=${SHARECODE}`,
      },
    });

    if (upstreamRes.status === 403) {
      tk = await getToken(true);
      upstreamRes = await fetch(targetUrl, {
        headers: {
          Accept: 'application/json',
          'X-Api-Token': tk,
          Referer: `${UPSTREAM_BASE}/?sharecode=${SHARECODE}`,
        },
      });
    }

    const body = await upstreamRes.text();
    return new Response(body, {
      status: upstreamRes.status,
      headers: corsHeaders({
        'Content-Type': upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8',
        'Cache-Control': upstreamRes.ok ? 'public, max-age=86400' : 'no-store',
      }),
    });
  },
};
