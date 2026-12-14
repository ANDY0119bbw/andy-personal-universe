const UPSTREAM = 'https://andy-personal-universe.andy-universe.workers.dev';

export async function onRequest(context) {
  const { request } = context;
  const incomingUrl = new URL(request.url);
  const targetUrl = `${UPSTREAM}${incomingUrl.pathname}${incomingUrl.search}`;

  const fwdHeaders = new Headers();
  for (const [key, value] of request.headers.entries()) {
    const k = key.toLowerCase();
    if (k === 'host' || k === 'cf-connecting-ip' || k === 'x-forwarded-for' || k === 'x-real-ip') continue;
    fwdHeaders.set(key, value);
  }

  const init = {
    method: request.method,
    headers: fwdHeaders,
    redirect: 'manual'
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.arrayBuffer();
  }

  const upstreamRes = await fetch(targetUrl, init);
  const resHeaders = new Headers(upstreamRes.headers);
  resHeaders.delete('content-encoding');
  resHeaders.delete('content-length');

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers: resHeaders
  });
}

export default onRequest;
