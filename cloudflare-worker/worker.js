/**
 * Cloudflare Worker CORS Proxy for Static Deployments (GitHub Pages / Netlify / 虚拟主机)
 *
 * 部署后即可让纯静态站直连拉取每条法规的 1-to-1 官方原文链接、完整内容说明、官方附件与全文检索。
 * 免费额度：Cloudflare Workers 每日免费 100,000 次请求。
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
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/token') {
      const tk = await getToken(true);
      return new Response(JSON.stringify({ token: tk || 'ok' }), {
        status: 200,
        headers: corsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
      });
    }

    if (!path.startsWith('/api/item/') && path !== '/api/find') {
      return new Response(JSON.stringify({ ok: true, service: 'drug-portal-cors-proxy' }), {
        status: 200,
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
