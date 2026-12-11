// letter-filter.js 是 CommonJS（`module.exports`），浏览器端当普通脚本加载成全局函数，
// Functions 侧由打包器做 CJS 互操作。这里不假设具体形态，两种都兜住。
import * as letterFilter from '../../public/letter-filter.js';

const isBlockedLetterText = typeof letterFilter.default === 'function'
  ? letterFilter.default
  : typeof letterFilter.isBlockedLetterText === 'function'
    ? letterFilter.isBlockedLetterText
    : globalThis.isBlockedLetterText;

if (typeof isBlockedLetterText !== 'function') {
  throw new Error('letter-filter.js did not export isBlockedLetterText');
}

const maxBodyBytes = 4096;
const maxLetterLength = 600;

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

async function handleLetter(request, env) {
  if (request.method !== 'POST') {
    return sendJson({ result: 'method_not_allowed' }, 405, { Allow: 'POST' });
  }

  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') return sendJson({ result: 'invalid' }, 415);

  // nginx used to enforce this with client_max_body_size; Pages has no equivalent.
  const declaredLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > maxBodyBytes) {
    return sendJson({ result: 'invalid' }, 413);
  }

  let buffer;
  try {
    buffer = await request.arrayBuffer();
  } catch {
    return sendJson({ result: 'invalid' }, 400);
  }
  if (buffer.byteLength > maxBodyBytes) return sendJson({ result: 'invalid' }, 413);

  let text;
  try {
    text = JSON.parse(new TextDecoder().decode(buffer))?.text;
  } catch {
    return sendJson({ result: 'invalid' }, 400);
  }
  if (typeof text !== 'string' || text.length > maxLetterLength || !text.trim()) {
    return sendJson({ result: 'invalid' }, 400);
  }

  const result = isBlockedLetterText(text) ? 'blocked' : 'accepted';
  const date = Date.now();
  const id = crypto.randomUUID();
  const record = {
    id,
    time: new Date(date).toISOString(),
    ip: request.headers.get('cf-connecting-ip'),
    userAgent: request.headers.get('user-agent')?.slice(0, 512) ?? null,
    result,
  };

  try {
    await env.DB.prepare(
      'INSERT INTO submissions (id, time, ip, user_agent, result) VALUES (?, ?, ?, ?, ?)',
    ).bind(record.id, record.time, record.ip, record.userAgent, record.result).run();
  } catch (error) {
    console.error('Could not save letter audit record:', error?.message);
    return sendJson({ result: 'unavailable' }, 503);
  }

  return result === 'blocked'
    ? sendJson({ result }, 422)
    : sendJson({ result, id, date }, 201);
}

export async function onRequest(context) {
  try {
    return await handleLetter(context.request, context.env);
  } catch (error) {
    console.error('Could not process garden request:', error?.message);
    return sendJson({ result: 'unavailable' }, 500);
  }
}
