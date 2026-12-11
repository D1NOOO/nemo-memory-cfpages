const visitorPattern = /(?:^|;\s*)nemo_remembrance=([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})(?:;|$)/;

function sendJson(body, status, extraHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

async function handleRemembrance(request, env) {
  if (request.method !== 'GET' && request.method !== 'POST') {
    return sendJson({ result: 'method_not_allowed' }, 405, { Allow: 'GET, POST' });
  }

  let visitor = request.headers.get('cookie')?.match(visitorPattern)?.[1];
  const headers = {};

  if (request.method === 'POST') {
    if (request.headers.get('content-type') !== 'application/json') {
      return sendJson({ result: 'invalid' }, 415);
    }
    if (!visitor) return sendJson({ result: 'cookie_required' }, 409);
    await env.DB.prepare('INSERT INTO remembrances (visitor) VALUES (?) ON CONFLICT DO NOTHING')
      .bind(visitor).run();
  } else if (!visitor) {
    visitor = crypto.randomUUID();
    headers['Set-Cookie'] = `nemo_remembrance=${visitor}; Path=/api/remembrances; Max-Age=31536000; HttpOnly; SameSite=Lax`;
  }

  const [count, remembered] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS count FROM remembrances').first(),
    env.DB.prepare('SELECT 1 AS hit FROM remembrances WHERE visitor = ?').bind(visitor).first(),
  ]);

  return sendJson({ count: count.count, remembered: Boolean(remembered) }, 200, headers);
}

export async function onRequest(context) {
  try {
    return await handleRemembrance(context.request, context.env);
  } catch (error) {
    console.error('Could not process garden request:', error?.message);
    return sendJson({ result: 'unavailable' }, 500);
  }
}
