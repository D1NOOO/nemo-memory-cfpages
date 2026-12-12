'use strict';

// This cache belongs only to the three garden activities. Keep its name stable
// across site releases. Each file's own ?v= controls when it is replaced.
const ACTION_CACHE = 'nemo-actions-v1';
const actionPaths = [
  /^video\/(?:pet-reaction|play-tennis|feed-reaction)\.webm$/,
  /^video\/frames-hd\/(?:pet-reaction|play-tennis|feed-reaction)-\d+\.webp$/,
  /^video\/(?:pet-rest|play-frame|feed-frame)\.webp$/,
  /^art\/(?:petting-hand|feeding-bowl)\.webp$/,
  /^poses\/(?:look|sniff|nuzzle|lick|bow|pounce|lie|empty)\.webp$/,
];

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function saveAction(cache, url, response) {
  await cache.put(url, response);
  // Only drop the previous version once the new download has completed.
  const versions = await cache.keys(url, { ignoreSearch: true });
  const current = Number(new URL(url).searchParams.get('v'));
  for (const entry of versions) {
    // An older tab may finish a download after a newer one.
    if (Number(new URL(entry.url).searchParams.get('v')) < current) await cache.delete(entry);
  }
}

// An early click or a seek can ask for a byte range, even for a local file.
async function cachedRange(response, match) {
  const blob = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), blob.size - 1) : blob.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
  }
  return new Response(blob.slice(start, end + 1, blob.type), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
      'Content-Length': String(end - start + 1),
    },
  });
}

async function serveAction(event) {
  const { request } = event;
  const url = request.url;
  const range = request.headers.get('Range');
  let cache;
  try {
    cache = await caches.open(ACTION_CACHE);
    const hit = await cache.match(url);
    if (hit) {
      if (!range) return hit;
      const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
      if (match && (match[1] || match[2])) return await cachedRange(hit, match);
    }
  } catch {
    // Private browsing and storage limits must not prevent normal playback.
    return fetch(request);
  }

  // A native player usually starts at bytes=0-. Stream the complete response
  // to it and save a copy. Partial responses cannot populate the full cache.
  if (range && range !== 'bytes=0-') return fetch(request);
  const response = await fetch(range ? url : request);
  const type = url.includes('.webm?') ? 'video/webm' : 'image/webp';
  if (response.status === 200 && !response.redirected && !response.headers.has('Content-Range') &&
      response.headers.get('Content-Length') !== '0' &&
      response.headers.get('Content-Type')?.split(';')[0] === type) {
    event.waitUntil(saveAction(cache, url, response.clone()).catch(() => {}));
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.mode === 'navigate') return;
  const url = new URL(request.url);
  const root = '/assets/site/';
  if (url.origin !== self.location.origin || !url.pathname.startsWith(root) || !/^\?v=\d+$/.test(url.search)) return;
  if (actionPaths.some(pattern => pattern.test(url.pathname.slice(root.length)))) {
    event.respondWith(serveAction(event));
  }
});
