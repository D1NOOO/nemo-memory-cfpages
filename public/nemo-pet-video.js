'use strict';

const NEMO_PET_CLIP = {
  width: 940,
  height: 940 * 510 / 672,
  floorOffset: 35,
  // Finger pad on the visible 672 × 510 frames. Each stroke follows the fur
  // back toward the ears. The wrist rises as Nemo lifts his muzzle.
  // seconds, x, y, wrist pitch (degrees), contact pressure
  caress: [
    [.45, 535, 236, -22, 0], [.94, 515, 260, -16, 0],
    [1.16, 498, 295, -10, .45], [1.42, 461, 298, -6, 1],
    [1.74, 409, 291, -7, .82], [1.88, 408, 274, -14, .26],
    [2.06, 477, 252, -17, .08], [2.18, 486, 240, -11, .56],
    [2.36, 450, 211, -9, .95], [2.56, 423, 161, -14, .68],
    [2.73, 457, 116, -20, .18], [2.91, 479, 94, -23, .58],
    [3.08, 450, 67, -28, .9], [3.32, 401, 63, -31, .78],
    [3.48, 418, 61, -30, .5], [3.66, 393, 69, -31, .77],
    [3.82, 425, 68, -27, .15], [4.04, 467, 32, -17, 0],
    [4.54, 524, 16, -10, 0],
  ],
};

const NEMO_CLIP_DURATION = 5;
const NEMO_FRAME_RATE = 24;
const NEMO_SHEET_COLUMNS = 6;
const NEMO_OPENING_ROWS = 2;
const NEMO_SHEET_ROWS = 3;
const NEMO_OPENING_FRAMES = NEMO_SHEET_COLUMNS * NEMO_OPENING_ROWS;
const NEMO_SHEET_FRAMES = NEMO_SHEET_COLUMNS * NEMO_SHEET_ROWS;
const NEMO_FRAME_COUNT = NEMO_FRAME_RATE * NEMO_CLIP_DURATION;
const NEMO_FRAME_VERSION = 10;
const NEMO_SHEETS_AHEAD = 2;

function createNemoVideo() {
  const { userAgent, platform, maxTouchPoints } = navigator;
  // Alook can open its own player for a page video. iPad can identify itself as a Mac.
  // iOS/Alook keep the frame-sheet fallback; Android and other browsers may use the
  // higher-resolution alpha video when their decoder actually supports VP9 alpha.
  const device = userAgent + ' ' + platform;
  const touchWebKit = maxTouchPoints > 1 && (/Mac/.test(device) || CSS.supports('-webkit-touch-callout', 'none'));
  if (/\b(iPhone|iPad|iPod|Alook)\b/i.test(device) || touchWebKit) return;

  const video = document.createElement('video');
  if (!video.canPlayType('video/webm; codecs="vp9"')) return;
  video.muted = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.disableRemotePlayback = true;
  video.preload = 'none';
  video.hidden = true;
  return video;
}

function loadNemoVideo(video, name, version) {
  const source = 'assets/site/video/' + name + '.webm' + (version ? '?v=' + version : '');
  let supportsAlpha;

  return async (signal) => {
    if (supportsAlpha === false) return false;
    const ready = await loadNemoSource(video, source, signal);
    if (signal.aborted) return false;
    if (ready) supportsAlpha ??= nemoVideoHasAlpha(video);
    if (ready && supportsAlpha) return true;
    unloadNemoVideo(video);
    return false;
  };
}

function unloadNemoVideo(video) {
  if (!video.hasAttribute('src')) return;
  video.removeAttribute('src');
  video.load();
}

function loadNemoSource(video, source, signal) {
  if (video.getAttribute('src') === source && !video.error && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    if (signal.aborted) return resolve(false);
    // A cold download can take longer than the first frame on a replay.
    // Give it time while data is arriving, with a hard limit for stalled decoders.
    const requested = performance.now();
    const timeout = setTimeout(deadline, 12000);
    let firstFrame;
    let bufferLimit;
    let stalled;
    function progress() {
      clearTimeout(stalled);
      stalled = setTimeout(deadline, 4500);
      if (firstFrame) loaded();
    }
    function complete(ready) {
      clearTimeout(timeout);
      clearTimeout(stalled);
      clearTimeout(bufferLimit);
      video.removeEventListener('progress', progress);
      video.removeEventListener('loadeddata', loaded);
      video.removeEventListener('error', failed);
      signal.removeEventListener('abort', aborted);
      resolve(ready);
    }
    function loaded() {
      const now = performance.now();
      const end = video.buffered.length ? video.buffered.end(0) : 0;
      if (now - requested < 450 || end >= NEMO_CLIP_DURATION - .05 ||
          video.networkState !== HTMLMediaElement.NETWORK_LOADING) return complete(true);
      // On a slow cold start, estimate delivery from the growing buffer.
      // Leave a second of margin for jitter, but bound the wait for a first play.
      if (!firstFrame) {
        firstFrame = { at: now, end };
        bufferLimit = setTimeout(deadline, 4500);
        return;
      }
      const elapsed = (now - firstFrame.at) / 1000;
      const rate = (end - firstFrame.end) / Math.max(elapsed, .1);
      if (end >= NEMO_CLIP_DURATION / 2 && end + rate * (NEMO_CLIP_DURATION - 1) >= NEMO_CLIP_DURATION) {
        complete(true);
      }
    }
    function deadline() { complete(Boolean(firstFrame) && !video.error); }
    function failed() { complete(false); }
    function aborted() {
      complete(false);
      unloadNemoVideo(video);
    }
    progress();
    video.addEventListener('progress', progress);
    video.addEventListener('loadeddata', loaded);
    video.addEventListener('error', failed);
    signal.addEventListener('abort', aborted, { once: true });
    video.preload = 'auto';
    video.src = source;
    video.load();
  });
}

function nemoVideoHasAlpha(video) {
  try {
    const sample = document.createElement('canvas');
    const size = 16;
    sample.width = sample.height = size;
    const context = sample.getContext('2d');
    // A decoder can recognize VP9 and still omit the alpha plane.
    context.drawImage(video, 0, 0, size, size);
    const pixels = context.getImageData(0, 0, size, size).data;
    let transparent = false;
    let opaque = false;
    for (let i = 3; i < pixels.length; i += 4) {
      transparent ||= pixels[i] <= 5;
      opaque ||= pixels[i] >= 250;
    }
    return transparent && opaque;
  } catch {
    return false;
  }
}

function loadNemoImage(source, { signal, priority = 'auto', timeout = 4500 } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const image = new Image();
    const timer = setTimeout(failed, timeout);
    function cleanup() {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      signal?.removeEventListener('abort', failed);
    }
    function failed() {
      cleanup();
      image.removeAttribute('src');
      reject(new Error('Could not load ' + source));
    }
    function loaded() {
      cleanup();
      resolve(image);
    }
    image.onload = () => image.decode ? image.decode().then(loaded, loaded) : loaded();
    image.onerror = failed;
    signal?.addEventListener('abort', failed, { once: true });
    image.fetchPriority = priority;
    image.src = source;
  });
}

async function readNemoSheet(url, { signal, priority, timeout }) {
  if (typeof createImageBitmap === 'function' && AbortSignal.timeout && AbortSignal.any) {
    const deadline = AbortSignal.timeout(timeout);
    const request = signal ? AbortSignal.any([signal, deadline]) : deadline;
    let blob;
    try {
      const response = await fetch(url, { signal: request, priority });
      if (!response.ok) return;
      blob = await response.blob();
    } catch { return; }
    try {
      const bitmap = await createImageBitmap(blob);
      if (!request.aborted) return bitmap;
      bitmap.close();
      return;
    } catch {}
  }
  return loadNemoImage(url, { signal, priority, timeout }).catch(() => undefined);
}

async function loadNemoSheet(name, index, options) {
  const url = `assets/site/video/frames-hd/${name}-${index}.webp?v=${NEMO_FRAME_VERSION}`;
  const image = await readNemoSheet(url, options);
  if (!image) return;
  const width = image.naturalWidth ?? image.width;
  const height = image.naturalHeight ?? image.height;
  const rows = index === 0 ? NEMO_OPENING_ROWS : NEMO_SHEET_ROWS;
  if (width && height && width % NEMO_SHEET_COLUMNS === 0 && height % rows === 0) {
    return { image, width: width / NEMO_SHEET_COLUMNS, height: height / rows };
  }
  image.close?.();
}

async function loadNemoFrames(name, signal, time = 0) {
  const indexAt = (t) => Math.min(Math.floor(t * NEMO_FRAME_RATE), NEMO_FRAME_COUNT - 1);
  const sheetAt = (frame) => frame < NEMO_OPENING_FRAMES ? 0 : 1 + Math.floor((frame - NEMO_OPENING_FRAMES) / NEMO_SHEET_FRAMES);
  const lastSheet = sheetAt(NEMO_FRAME_COUNT - 1);

  // Use a single resolution for the whole action, including retries. A network
  // estimate can change between the first click and replay even on the same Wi-Fi.
  async function loadSheet(index) {
    for (let attempt = 0; attempt < 2 && !signal.aborted; attempt += 1) {
      const sheet = await loadNemoSheet(name, index, { signal, priority: 'high', timeout: 6000 });
      if (sheet && !signal.aborted) return sheet;
      sheet?.image.close?.();
    }
    return null;
  }

  let current = sheetAt(indexAt(time));
  const first = await loadSheet(current);
  if (!first) return;
  if (signal.aborted) {
    first.image.close?.();
    return;
  }

  const sheets = new Map([[current, { data: first }]]);
  let queuedThrough = current;
  function bufferAhead() {
    // Give the opening sheet the connection first. After that, let both
    // upcoming sheets load in parallel, without keeping more decoded frames.
    while (queuedThrough < lastSheet && queuedThrough < current + NEMO_SHEETS_AHEAD) {
      const index = ++queuedThrough;
      const sheet = {};
      sheet.ready = loadSheet(index).then((data) => {
        sheet.data = data;
        return Boolean(data);
      });
      sheets.set(index, sheet);
    }
  }

  function frameAt(t) {
    const frame = indexAt(t);
    const index = sheetAt(frame);
    const sheet = sheets.get(index);
    if (!sheet || sheet.data === null) return null;
    if (!sheet.data) return sheet.ready;
    if (index !== current) {
      const old = sheets.get(current).data;
      old.image.close?.();
      sheets.delete(current);
      current = index;
      bufferAhead();
    }
    const slot = index === 0 ? frame : (frame - NEMO_OPENING_FRAMES) % NEMO_SHEET_FRAMES;
    return { ...sheet.data, slot };
  }

  signal.addEventListener('abort', () => {
    for (const { data } of sheets.values()) {
      data?.image.close?.();
    }
    sheets.clear();
  }, { once: true });
  bufferAhead();
  return { frameAt };
}

function createNemoFrameRenderer(canvas) {
  let context;
  try { context = canvas.getContext('2d'); } catch {}
  if (!context) return;
  let lastImage;
  let lastSlot;
  canvas.addEventListener('contextrestored', () => { lastImage = undefined; });
  return (frame, displayWidth, displayHeight) => {
    if (context.isContextLost?.()) return false;
    const { image, slot, width: w, height: h } = frame;
    // Match the display without allocating pixels beyond the source resolution.
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cssWidth = Number.isFinite(displayWidth) && displayWidth > 0 ? displayWidth : w;
    const cssHeight = Number.isFinite(displayHeight) && displayHeight > 0 ? displayHeight : h;
    const targetWidth = Math.min(w, Math.max(1, Math.round(cssWidth * dpr)));
    const targetHeight = Math.min(h, Math.max(1, Math.round(cssHeight * dpr)));
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      lastImage = undefined;
    }
    if (image === lastImage && slot === lastSlot) return true;
    try {
      context.globalCompositeOperation = 'copy';
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, slot % NEMO_SHEET_COLUMNS * w, Math.floor(slot / NEMO_SHEET_COLUMNS) * h,
        w, h, 0, 0, canvas.width, canvas.height);
    } catch {
      return false;
    }
    lastImage = image;
    lastSlot = slot;
    return true;
  };
}
