'use strict';

const memories = [
  { file: '605', title: '笑得眼睛弯弯', alt: 'Nemo 戴着蓝色胸背带，在车里眯起眼睛笑。', star: [450, 180], focal: '50% 42%' },
  { file: '602', title: '太阳晒在脸上', alt: '蓝色的影子里，阳光照着穿蓝衣服的 Nemo，Nemo 闭着眼。', star: [252, 45], focal: '50% 48%' },
  { file: '604', title: '静静望着远处', alt: '穿着蓝衣服的 Nemo 站在树荫里，望向右边。', star: [648, 45], focal: '50% 43%' },
  { file: '603', title: '穿着蓝衣出门', alt: '从斜上方看穿着蓝衣服的 Nemo，身旁有一片蓝绿色的光。', star: [211, 304], focal: '52% 41%' },
  { file: '606', title: '打个大大的哈欠', alt: 'Nemo 在车里张大嘴巴打哈欠，阳光照着耳朵。', star: [689, 304], focal: '46% 44%' },
  { file: '601', title: '门边的小守候', alt: 'Nemo 在红色的门旁趴着，伸着前爪，耳朵竖起来。', star: [450, 580], focal: '48% 59%' },
  { file: '600', title: '趴在门边', alt: '隔着门框，看见 Nemo 把下巴贴在瓷砖上。', star: [453, 375], secondary: true, focal: '42% 60%' },
  { file: '599', title: '靠墙打个盹', alt: 'Nemo 靠着浅色墙壁，闭着眼睛打盹。', star: [280, 470], secondary: true, focal: '52% 46%' },
  { file: '598', title: '地板上的小倒影', alt: '花布前，Nemo 趴在光亮的地板上，地面映出它的倒影。', star: [620, 470], secondary: true, focal: '54% 64%' },
];

// Both ear tips meet at the brow, with a single line down to the nose.
const constellationBeams = [[1, 3], [2, 4], [7, 5], [8, 5], [1, 0], [0, 2], [0, 6]];
const constellationBranches = [[3, 7], [4, 8]];

const byId = (id) => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const announcement = byId('announcement');
const svgNs = 'http://www.w3.org/2000/svg';

function icon(name) {
  const glyph = document.createElementNS(svgNs, 'svg');
  glyph.setAttribute('class', 'icon');
  glyph.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svgNs, 'use');
  use.setAttribute('href', `#i-${name}`);
  glyph.append(use);
  return glyph;
}

function addSkyLights() {
  const flies = document.createDocumentFragment();
  for (let i = 0; i < 27; i += 1) {
    const fly = document.createElement('span');
    fly.className = 'firefly';
    fly.style.setProperty('--x', `${(i * 43.71 + 3) % 99}%`);
    fly.style.setProperty('--y', `${43 + (i * 7.3) % 51}%`);
    fly.style.setProperty('--size', `${2 + i % 3}px`);
    fly.style.setProperty('--time', `${6 + i % 8}s`);
    fly.style.setProperty('--delay', `${-(i * 1.79) % 12}s`);
    fly.style.setProperty('--drift', `${(i % 2 ? 1 : -1) * (7 + (i * 3) % 17)}px`);
    flies.append(fly);
  }
  byId('fireflies').append(flies);
}

function addStarDust() {
  const dust = document.createDocumentFragment();
  for (let i = 0; i < 64; i += 1) {
    const point = document.createElement('span');
    point.style.setProperty('--x', `${(i * 37.32 + 7) % 100}%`);
    point.style.setProperty('--y', `${(i * 25.87 + 9) % 100}%`);
    point.style.setProperty('--size', `${i % 13 === 0 ? 2 : 1}px`);
    point.style.setProperty('--opacity', `${.14 + (i % 7) * .075}`);
    dust.append(point);
  }
  byId('map-dust').append(dust);
}

addSkyLights();
addStarDust();

const hero = document.querySelector('.hero');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => hero.classList.toggle('is-outside', !entry.isIntersecting));
  observer.observe(hero);
}

const header = byId('site-header');
const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 22);
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

const themeButton = byId('theme-button');
const night = byId('scenery');
let day;
// Start with the night scene in the HTML. Only a manual switch loads the daylight image.
themeButton.addEventListener('click', async () => {
  const dark = !document.documentElement.classList.contains('night');
  if (!dark && !day) day = document.importNode(byId('day-scene').content, true).querySelector('picture');
  const next = dark ? night : day;
  const image = next.querySelector('img');
  themeButton.disabled = true;
  try {
    if (image.decode) await image.decode();
    document.querySelector('.hero-scene').replaceChildren(next);
    document.documentElement.classList.toggle('night', dark);
    document.querySelector('meta[name=theme-color]').content = dark ? '#111423' : '#d7eafd';
    themeButton.title = dark ? '切换到白天' : '切换到星夜';
    themeButton.setAttribute('aria-label', themeButton.title);
    themeButton.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
    if (!reducedMotion.matches) image.animate?.([{ opacity: .5 }, { opacity: 1 }], { duration: 360 });
  } catch {
    if (!dark) day = undefined;
    showNotice('暂时无法切换风景，请再试一次。');
  } finally {
    themeButton.disabled = false;
  }
});

function showNotice(message) {
  const status = byId('nemo-status');
  status.textContent = message;
  setTimeout(() => {
    if (status.textContent === message) status.textContent = '在草地上陪 Nemo 一会儿';
  }, 3600);
}

function scatterLight(container, { x, y, count = 9, spread = 80 }) {
  if (reducedMotion.matches) return;
  const sparks = [];
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement('span');
    const angle = (i / count) * Math.PI * 2;
    const radius = spread * (.55 + Math.random() * .45);
    spark.className = 'pet-spark';
    spark.textContent = i % 3 ? '✦' : '·';
    spark.style.setProperty('--x', `${x + (Math.random() - .5) * 12}%`);
    spark.style.setProperty('--y', `${y + (Math.random() - .5) * 9}%`);
    spark.style.setProperty('--dx', `${Math.cos(angle) * radius}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * radius * .55 - 45}px`);
    spark.style.setProperty('--size', `${10 + i % 4 * 4}px`);
    spark.style.setProperty('--delay', `${i * 27}ms`);
    sparks.push(spark);
  }
  container.replaceChildren(...sparks);
  window.setTimeout(() => sparks.forEach((spark) => spark.remove()), 1750);
}

installNemoActivities(byId('nemo-stage'), hero, reducedMotion);

const audio = byId('ambience');
const soundButton = byId('sound-button');
audio.volume = .62;

function updateSoundButton() {
  const on = !audio.paused && !audio.ended;
  soundButton.setAttribute('aria-pressed', String(on));
  soundButton.title = on ? '背景音乐（播放中）' : '背景音乐（关闭）';
  soundButton.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute');
}

soundButton.addEventListener('click', async () => {
  if (!audio.paused) {
    audio.pause();
    return;
  }
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== 'AbortError') showNotice('暂时无法播放背景音乐。');
    updateSoundButton();
  }
});

for (const event of ['playing', 'pause', 'error', 'ended']) {
  audio.addEventListener(event, updateSoundButton);
}

const stars = byId('memory-stars');
const mapViewBox = byId('map-line').ownerSVGElement.viewBox.baseVal;
const filmstrip = byId('filmstrip');
const photoStack = byId('photo-stack');
const dialog = byId('photo-dialog');
const largePhoto = byId('lightbox-image');
const photoPath = (memory, variant = '') => `assets/site/photos/${memory.file}${variant}.webp?v=3`;
const formattedCount = (index) => `${String(index + 1).padStart(2, '0')} / ${String(memories.length).padStart(2, '0')}`;
const album = byId('memories');
for (const link of document.querySelectorAll('a[href="#memories"]')) {
  link.addEventListener('click', loadAlbum);
}
const slideshow = byId('slideshow');
const zoomButton = byId('zoom-photo');
const viewport = largePhoto.parentElement;
let currentMemory = 0;
let slideTimer;
let albumLoaded = false;

function setSlideshow(playing) {
  clearInterval(slideTimer);
  slideTimer = undefined;
  slideshow.setAttribute('aria-pressed', String(playing));
  slideshow.title = playing ? '暂停播放' : '自动播放相册';
  slideshow.setAttribute('aria-label', slideshow.title);
  slideshow.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
  if (playing) slideTimer = setInterval(() => selectMemory(currentMemory + 1, true), 4200);
}

slideshow.addEventListener('click', () => setSlideshow(!slideTimer));
document.addEventListener('visibilitychange', () => { if (document.hidden) setSlideshow(false); });

function makeMemoryControl(memory, index, thumbnail) {
  const control = document.createElement('button');
  control.className = thumbnail ? 'thumb' : 'map-star';
  control.type = 'button';
  control.dataset.index = index;
  control.title = memory.title;
  control.setAttribute('aria-label', thumbnail ? `第 ${index + 1} 张，${memory.title}` : `第 ${index + 1} 颗星，${memory.title}`);

  if (thumbnail) {
    const preview = document.createElement('img');
    preview.alt = '';
    // The album itself is lazy. Once opened, every star needs a preview.
    preview.fetchPriority = 'high';
    preview.decoding = 'async';
    control.style.setProperty('--focal', memory.focal);
    control.append(preview);
  } else {
    control.style.setProperty('--x', `${(memory.star[0] - mapViewBox.x) / mapViewBox.width * 100}%`);
    control.style.setProperty('--y', `${(memory.star[1] - mapViewBox.y) / mapViewBox.height * 100}%`);
    control.classList.toggle('map-star-secondary', Boolean(memory.secondary));
    const rays = document.createElement('span');
    rays.className = 'map-star-rays';
    rays.setAttribute('aria-hidden', 'true');
    control.append(rays, icon('star'));
  }

  control.addEventListener('click', () => {
    setSlideshow(false);
    selectMemory(index, true);
  });
  return control;
}

const starButtons = memories.map((memory, index) => makeMemoryControl(memory, index, false));
const thumbnails = memories.map((memory, index) => makeMemoryControl(memory, index, true));
stars.append(...starButtons);
filmstrip.append(...thumbnails);

const starSegment = ([from, to]) => `M${memories[from].star.join(' ')} L${memories[to].star.join(' ')}`;
const mapHighlight = byId('map-highlight');
byId('map-line').setAttribute('d', constellationBeams.map(starSegment).join(' '));
byId('map-branches').setAttribute('d', constellationBranches.map(starSegment).join(' '));

function lightConstellation(index, animate) {
  const links = [...constellationBeams, ...constellationBranches].filter((pair) => pair.includes(index));
  mapHighlight.setAttribute('d', links.map(([a, b]) => starSegment(a === index ? [a, b] : [b, a])).join(' '));
  mapHighlight.getAnimations().forEach((animation) => animation.cancel());
  if (animate && !reducedMotion.matches) {
    mapHighlight.animate([{ strokeDashoffset: 1, opacity: .08 }, { strokeDashoffset: 0, opacity: .92 }], { duration: 650, easing: 'ease-out' });
  }
}

let photoGesture;

function endPhotoGesture() {
  if (!photoGesture) return;
  if (viewport.hasPointerCapture(photoGesture.id)) viewport.releasePointerCapture(photoGesture.id);
  photoGesture = undefined;
  viewport.classList.remove('is-panning');
}

function sizeZoomedPhoto(point) {
  if (!viewport.classList.contains('zoom') || !largePhoto.naturalWidth) return;
  const { clientWidth: width, clientHeight: height } = viewport;
  const fit = Math.min(width / largePhoto.naturalWidth, height / largePhoto.naturalHeight);
  const fittedWidth = largePhoto.naturalWidth * fit;
  const fittedHeight = largePhoto.naturalHeight * fit;
  // Only the photo grows. The empty space around it must not become draggable.
  largePhoto.style.width = `${2 * fittedWidth}px`;
  const rect = viewport.getBoundingClientRect();
  const x = point ? point.clientX - rect.left : width / 2;
  const y = point ? point.clientY - rect.top : height / 2;
  viewport.scrollTo(x + fittedWidth - width, y + fittedHeight - height);
}

function zoomPhoto(zoomed, point) {
  endPhotoGesture();
  viewport.classList.toggle('zoom', zoomed);
  zoomButton.setAttribute('aria-pressed', String(zoomed));
  zoomButton.title = zoomed ? '还原大小' : '放大细节';
  zoomButton.setAttribute('aria-label', zoomButton.title);
  if (zoomed) sizeZoomedPhoto(point);
  else largePhoto.style.removeProperty('width');
}

largePhoto.addEventListener('load', () => sizeZoomedPhoto());
window.addEventListener('resize', () => sizeZoomedPhoto());

function renderLargePhoto() {
  const memory = memories[currentMemory];
  zoomPhoto(false);
  largePhoto.src = photoPath(memory);
  largePhoto.alt = memory.alt;
  byId('lightbox-caption').textContent = memory.title;
  byId('lightbox-count').textContent = formattedCount(currentMemory);
}

// Each print keeps its own photo and preview, even when it leaves the stack.
const printTemplate = byId('photo-print').content.firstElementChild;
const prints = memories.map((memory, index) => {
  const card = printTemplate.cloneNode(true);
  card.dataset.index = index;
  card.style.setProperty('--focal', memory.focal);
  const image = card.querySelector('img');
  image.alt = memory.alt;
  image.addEventListener('error', () => {
    // Keep the matching preview visible instead of painting a broken image.
    image.hidden = true;
    if (image.getAttribute('src') === photoPath(memory)) image.src = photoPath(memory, '-card');
  });
  image.addEventListener('load', () => { image.hidden = false; });
  card.querySelector('.photo-title').textContent = memory.title;
  card.querySelector('.photo-count').textContent = formattedCount(index);
  card.addEventListener('click', () => {
    setSlideshow(false);
    if (index === currentMemory) {
      dialog.showModal();
      renderLargePhoto();
    } else {
      selectMemory(index, true);
    }
  });
  return card;
});
photoStack.append(...prints);

function loadPrint(index, priority = 'low') {
  const image = prints[index].querySelector('img');
  const original = photoPath(memories[index]);
  image.fetchPriority = priority;
  if (!image.hasAttribute('src') ||
      (image.complete && (!image.naturalWidth || image.getAttribute('src') !== original))) {
    image.src = original;
  }
}

// Measure the current visual position, including any unfinished move. The
// flex layout still decides the final size and position at every screen width.
const printMotions = new Map();
function printPose(card) {
  const rect = card.getBoundingClientRect();
  const style = getComputedStyle(card);
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: parseFloat(style.width) * (parseFloat(style.scale) || 1),
    rotate: style.rotate,
    opacity: style.opacity,
  };
}

function stopPrintMotion(card) {
  printMotions.get(card)?.cancel();
  printMotions.delete(card);
  card.classList.remove('is-leaving');
  card.inert = false;
}

function movePrints(before, direction) {
  const stack = photoStack.getBoundingClientRect();
  const step = direction * Math.min(stack.width * .13, 92);
  const after = new Map(prints.filter(card => !card.hidden).map(card => [card, printPose(card)]));
  const shared = [...after.keys()].some(card => before.has(card));

  function play(card, frames, duration) {
    const animation = card.animate(frames, { duration, easing: 'cubic-bezier(.28,.67,.26,1)', fill: 'both' });
    printMotions.set(card, animation);
    animation.onfinish = () => {
      if (printMotions.get(card) === animation) stopPrintMotion(card);
    };
  }

  // Tuck a departing print under the others. A jump to a completely different
  // trio brings in just the new three, without layering two albums on screen.
  for (const [card, from] of before) {
    if (!shared || !card.hidden) continue;
    card.inert = true;
    card.classList.add('is-leaving');
    const placement = { width: from.width + 'px', left: (from.x - stack.left - from.width / 2) + 'px', rotate: from.rotate };
    play(card, [
      { ...placement, translate: '0 0', scale: 1, opacity: from.opacity },
      { ...placement, translate: `${step}px 8px`, scale: .84, opacity: 0 },
    ], 280);
  }

  for (const [card, to] of after) {
    const from = before.get(card);
    const front = card.getAttribute('aria-current') === 'true';
    const dx = from ? from.x - to.x : shared ? -step * .65 : step * .55;
    const dy = from ? from.y - to.y : 10;
    const scale = from ? from.width / to.width : front ? .84 : .9;
    play(card, [
      { translate: `${dx}px ${dy}px`, scale, rotate: from?.rotate ?? to.rotate, opacity: from?.opacity ?? 1 },
      { translate: `${dx * .22}px ${front ? -8 : 3}px`, scale: 1 + (scale - 1) * .18, offset: .7 },
      { translate: '0 0', scale: 1, rotate: to.rotate, opacity: 1 },
    ], 460);
  }
}

function renderPhotoStack(direction = 0) {
  // Clamp the three-photo window at both ends. Only the navigation wraps.
  const first = Math.max(0, Math.min(currentMemory - 1, prints.length - 3));
  const before = new Map();
  if (direction && !dialog.open && !reducedMotion.matches && photoStack.animate && photoStack.clientWidth) {
    const overlapping = prints.slice(first, first + 3).some(card => !card.hidden);
    prints.forEach((card, index) => {
      const returning = overlapping && index >= first && index < first + 3 && printMotions.has(card);
      if (!card.hidden || returning) before.set(card, printPose(card));
    });
  }
  for (const card of printMotions.keys()) stopPrintMotion(card);
  photoStack.dataset.front = currentMemory - first;
  prints.forEach((card, index) => {
    const slot = index - first;
    card.hidden = slot < 0 || slot > 2;
    if (card.hidden) {
      card.removeAttribute('aria-current');
      return;
    }
    const selected = index === currentMemory;
    const memory = memories[index];
    card.dataset.slot = slot;
    card.setAttribute('aria-current', String(selected));
    card.setAttribute('aria-label', `${selected ? '放大' : '查看'}第 ${index + 1} 张照片，${memory.title}`);
    loadPrint(index, selected ? 'high' : 'auto');
  });
  if (before.size) movePrints(before, direction);
}

function selectMemory(index, notify = false) {
  const previous = currentMemory;
  currentMemory = (index + memories.length) % memories.length;
  const memory = memories[currentMemory];
  renderPhotoStack(currentMemory === previous ? 0 : Math.sign(index - previous));

  for (const controls of [starButtons, thumbnails]) {
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === currentMemory)));
  }
  lightConstellation(currentMemory, notify);

  if (dialog.open) renderLargePhoto();
  if (notify) {
    announcement.textContent = `第 ${currentMemory + 1} 张照片，${memory.title}。`;
    const selected = thumbnails[currentMemory].getBoundingClientRect();
    const strip = filmstrip.getBoundingClientRect();
    if (selected.left < strip.left || selected.right > strip.right) {
      filmstrip.scrollTo({ left: filmstrip.scrollLeft + (selected.left + selected.right - strip.left - strip.right) / 2, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
  }
}

function loadAlbum() {
  if (albumLoaded) return;
  albumLoaded = true;
  const portrait = byId('star-portrait');
  portrait.src = portrait.dataset.src;
  thumbnails.forEach((button, i) => {
    const preview = photoPath(memories[i], '-thumb');
    button.querySelector('img').src = preview;
    prints[i].querySelector('.photo-image').style.backgroundImage = `url("${preview}")`;
  });
  selectMemory(currentMemory);
  // Queue remaining originals only after entering the album, behind the
  // visible trio. A jump between distant stars can replace all three at once.
  if (!navigator.connection?.saveData) {
    prints.forEach((card, i) => { if (card.hidden) loadPrint(i); });
  }
}

function restoreVisiblePrints() {
  if (albumLoaded && !document.hidden) renderPhotoStack();
}
window.addEventListener('online', restoreVisiblePrints);
window.addEventListener('pageshow', restoreVisiblePrints);
document.addEventListener('visibilitychange', restoreVisiblePrints);

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) loadAlbum();
    else if (slideTimer) setSlideshow(false);
  }, { rootMargin: '0px 0px -12%' }).observe(album);
} else loadAlbum();

for (const button of document.querySelectorAll('[data-memory-step]')) {
  button.addEventListener('click', () => {
    setSlideshow(false);
    selectMemory(currentMemory + Number(button.dataset.memoryStep), true);
  });
}

function arrowDirection(key) {
  if (key === 'ArrowLeft') return -1;
  if (key === 'ArrowRight') return 1;
  return 0;
}

for (const [group, controls] of [[stars, starButtons], [filmstrip, thumbnails], [photoStack, prints]]) {
  group.addEventListener('keydown', (event) => {
    if (!event.target.matches('button[data-index]')) return;
    const direction = arrowDirection(event.key);
    if (!direction) return;
    event.preventDefault();
    setSlideshow(false);
    selectMemory(Number(event.target.dataset.index) + direction, true);
    controls[currentMemory].focus({ preventScroll: true });
  });
}

byId('close-photo').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  zoomPhoto(false);
  prints[currentMemory].focus({ preventScroll: true });
});
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) {
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  }
});
// WebKit may move focus to the document after tapping the photo.
document.addEventListener('keydown', (event) => {
  if (!dialog.open || event.defaultPrevented) return;
  const direction = arrowDirection(event.key);
  if (!direction) return;
  event.preventDefault();
  selectMemory(currentMemory + direction, true);
});

function swipeMemory(dx, dy) {
  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.35) return false;
  setSlideshow(false);
  selectMemory(currentMemory - Math.sign(dx), true);
  return true;
}

let stackPress;
photoStack.addEventListener('pointerdown', (event) => {
  stackPress = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined;
});
photoStack.addEventListener('pointercancel', () => { stackPress = undefined; });
photoStack.addEventListener('pointerup', (event) => {
  if (!stackPress) return;
  const changed = swipeMemory(event.clientX - stackPress.x, event.clientY - stackPress.y);
  stackPress = undefined;
  if (!changed) return;
  // A touch swipe can also synthesize a click on the photo.
  const suppress = (click) => click.stopImmediatePropagation();
  photoStack.addEventListener('click', suppress, { capture: true, once: true });
  setTimeout(() => photoStack.removeEventListener('click', suppress, true), 300);
});

zoomButton.addEventListener('click', () => zoomPhoto(!viewport.classList.contains('zoom')));
// Decide once at pointerup. Touch browsers may omit a click after panning, or send one after a drag.
viewport.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) {
    endPhotoGesture();
    return;
  }
  viewport.setPointerCapture(event.pointerId);
  photoGesture = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    left: viewport.scrollLeft, top: viewport.scrollTop,
    zoomed: viewport.classList.contains('zoom'), moved: false,
  };
});
viewport.addEventListener('pointermove', (event) => {
  if (event.pointerId !== photoGesture?.id) return;
  const dx = event.clientX - photoGesture.x;
  const dy = event.clientY - photoGesture.y;
  if (!photoGesture.moved && Math.hypot(dx, dy) < 5) return;
  photoGesture.moved = true;
  if (!photoGesture.zoomed) return;
  viewport.classList.add('is-panning');
  viewport.scrollTo(photoGesture.left - dx, photoGesture.top - dy);
});
viewport.addEventListener('pointerup', (event) => {
  if (event.pointerId !== photoGesture?.id) return;
  const { x, y, moved, zoomed } = photoGesture;
  endPhotoGesture();
  const dx = event.clientX - x;
  const dy = event.clientY - y;
  if (!moved && Math.hypot(dx, dy) < 5) zoomPhoto(!zoomed, event);
  else if (!zoomed) swipeMemory(dx, dy);
});
for (const type of ['pointercancel', 'lostpointercapture']) {
  viewport.addEventListener(type, (event) => {
    if (event.pointerId === photoGesture?.id) endPhotoGesture();
  });
}

const letterPrefix = 'nemo.garden.letter.';
const letterForm = byId('letter-form');
const letterText = byId('letter-text');
const letterSubmit = letterForm.querySelector('[type=submit]');
const letterInfoToggle = byId('letter-privacy-info');
const letterPrivacyInfo = letterInfoToggle.parentElement;
const letterPrivacyNote = byId('letter-privacy');
const letterStatus = byId('letter-status');
const letterSend = byId('letter-send');
const mailbox = byId('mailbox');
const mailboxContent = byId('mailbox-content');
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
let isSendingLetter = false;

function readLetters() {
  try {
    return Object.keys(localStorage).filter((key) => key.startsWith(letterPrefix)).flatMap((key) => {
      try {
        const entry = JSON.parse(localStorage.getItem(key));
        if (typeof entry?.text === 'string' && Number.isFinite(entry?.date) && Number.isFinite(new Date(entry.date).getTime()) && !isBlockedLetterText(entry.text)) {
          return [{ ...entry, key }];
        }
      } catch {
        return [];
      }
      return [];
    }).sort((a, b) => b.date - a.date);
  } catch {
    return [];
  }
}

function renderMailbox() {
  const entries = readLetters();
  byId('mailbox-count').textContent = `${entries.length} 封`;
  if (!entries.length) {
    const empty = document.createElement('p');
    empty.className = 'mailbox-empty';
    empty.textContent = '这里等着你的第一封信。';
    mailboxContent.replaceChildren(empty);
    return;
  }

  mailboxContent.replaceChildren(...entries.map((entry) => {
    const letter = document.createElement('article');
    letter.className = 'saved-letter';
    const words = document.createElement('p');
    words.textContent = entry.text;
    const meta = document.createElement('footer');
    const when = document.createElement('time');
    when.dateTime = new Date(entry.date).toISOString();
    when.textContent = dateFormat.format(entry.date);
    const remove = document.createElement('button');
    remove.className = 'remove-letter';
    remove.type = 'button';
    remove.textContent = '收回';
    remove.setAttribute('aria-label', `收回 ${when.textContent} 的信`);
    remove.addEventListener('click', () => {
      if (!window.confirm('要收回这封信吗？')) return;
      try {
        localStorage.removeItem(entry.key);
        renderMailbox();
        mailbox.querySelector('summary').focus({ preventScroll: true });
        letterStatus.textContent = '这封信已收回。';
      } catch {
        letterStatus.textContent = '当前浏览器无法收回这封信。';
      }
    });
    meta.append(when, remove);
    letter.append(words, meta);
    return letter;
  }));
}

const updateLetterCount = () => { byId('letter-count').textContent = `${letterText.value.length} / ${letterText.maxLength}`; };

async function foldAndSendLetter() {
  if (!letterSend || reducedMotion.matches) return;
  const faces = letterSend.querySelectorAll('.letter-fold-front');
  const ink = document.createElement('div');
  ink.className = 'letter-send-ink';
  const writing = document.createElement('p');
  writing.className = 'letter-send-writing';
  const words = document.createElement('span');
  words.textContent = letterText.value;
  words.style.transform = `translateY(${-letterText.scrollTop}px)`;
  writing.append(words);
  ink.append(letterForm.querySelector('.letter-salutation').cloneNode(true), writing);
  letterSend.style.setProperty('--letter-writing-height', `${letterText.clientHeight}px`);
  for (const face of faces) face.replaceChildren(ink.cloneNode(true));

  letterForm.classList.add('is-sending');
  letterSend.hidden = false;
  try {
    await letterSend.querySelector('.letter-send-flight').getAnimations()[0]?.finished;
  } catch {
    // A change to motion preferences can cancel the flight.
  } finally {
    letterSend.hidden = true;
    letterForm.classList.remove('is-sending');
    for (const face of faces) face.replaceChildren();
  }
}

function showLetterPrivacy(open) {
  letterPrivacyNote.hidden = !open;
  letterInfoToggle.setAttribute('aria-expanded', String(open));
}

letterPrivacyInfo.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') showLetterPrivacy(true);
});
letterPrivacyInfo.addEventListener('pointerleave', (event) => {
  if (event.pointerType === 'mouse') showLetterPrivacy(false);
});
letterInfoToggle.addEventListener('click', (event) => {
  showLetterPrivacy(event.pointerType === 'mouse' || letterPrivacyNote.hidden);
});
letterInfoToggle.addEventListener('focus', () => {
  if (letterInfoToggle.matches(':focus-visible')) showLetterPrivacy(true);
});
letterInfoToggle.addEventListener('blur', () => showLetterPrivacy(false));
document.addEventListener('pointerdown', (event) => {
  if (!letterPrivacyNote.hidden && !letterPrivacyInfo.contains(event.target)) showLetterPrivacy(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !letterPrivacyNote.hidden) showLetterPrivacy(false);
});

letterText.addEventListener('input', () => {
  letterText.setCustomValidity('');
  updateLetterCount();
});

letterForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isSendingLetter) return;
  const text = letterText.value.trim();
  if (!text) {
    letterText.setCustomValidity('写下一点想对 Nemo 说的话吧。');
    letterText.reportValidity();
    return;
  }

  isSendingLetter = true;
  letterText.readOnly = true;
  letterSubmit.setAttribute('aria-disabled', 'true');
  letterStatus.textContent = '正在寄出这封信…';
  try {
    const response = await fetch('/api/letters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout?.(15000),
    });
    if (response.status === 422) {
      letterStatus.textContent = '这封信未通过内容检查。请修改后再试。';
      return;
    }
    if (response.status !== 201) throw new Error('Letter submission failed');
    const { result, id, date } = await response.json();
    if (result !== 'accepted' || typeof id !== 'string' || !Number.isFinite(date)) {
      throw new Error('Invalid letter receipt');
    }

    try {
      localStorage.setItem(`${letterPrefix}${id}`, JSON.stringify({ text, date }));
    } catch {
      letterStatus.textContent = '信件已提交。当前浏览器无法保存，文字仍在输入框里。';
      return;
    }

    letterStatus.textContent = '';
    const flight = foldAndSendLetter();
    letterForm.reset();
    updateLetterCount();
    renderMailbox();
    await flight;
    letterStatus.textContent = '这封信已放进「我的信箱」。';
    scatterLight(byId('letter-glow'), { x: 86, y: 10, count: 8, spread: 54 });
  } catch {
    letterStatus.textContent = '暂时无法寄出这封信。文字仍在输入框里，请稍后重试。';
  } finally {
    isSendingLetter = false;
    letterSubmit.removeAttribute('aria-disabled');
    letterText.readOnly = false;
  }
});

window.addEventListener('storage', (event) => {
  if (event.key === null || event.key.startsWith(letterPrefix)) renderMailbox();
});
renderMailbox();
updateLetterCount();

const remembranceButton = byId('remembrance-button');
const remembranceLabel = byId('remembrance-label');
const remembranceStatus = byId('remembrance-status');
const remembranceCount = byId('remembrance-count');
const remembranceNumber = new Intl.NumberFormat('zh-CN');
let remembrance;
const hugButton = byId('hug-button');
hugButton.addEventListener('click', () => sendHug(hugButton));

function sendHug(originButton = remembranceButton) {
  const stage = byId('nemo-stage');
  const arrive = () => stage.dispatchEvent(new Event('nemo:hug'));
  if (reducedMotion.matches || hero.classList.contains('is-outside')) {
    arrive();
    return;
  }
  const origin = originButton.getBoundingClientRect();
  const dog = stage.getBoundingClientRect();
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;
  const dx = dog.left + dog.width * .5 - x;
  const dy = dog.top + dog.height * .3 - y;
  const heart = icon('heart');
  heart.classList.add('affection-heart');
  heart.style.left = x - 15 + 'px';
  heart.style.top = y + scrollY - 15 + 'px';
  document.body.append(heart);
  const trip = heart.animate([
    { transform: 'scale(.5)', opacity: 0 },
    { transform: `translate(${dx * .4}px, ${dy * .4 - 75}px) scale(1.2) rotate(-15deg)`, opacity: 1, offset: .45 },
    { transform: `translate(${dx}px, ${dy}px) scale(.7)`, opacity: .9 }
  ], { duration: 920, easing: 'ease-in-out' });
  trip.onfinish = () => {
    heart.remove();
    arrive();
  };
}

async function updateRemembrance(send = false) {
  remembranceButton.setAttribute('aria-disabled', 'true');
  remembranceStatus.textContent = '';
  try {
    const response = await fetch('/api/remembrances', {
      method: send ? 'POST' : 'GET',
      headers: send ? { 'Content-Type': 'application/json' } : undefined,
      signal: AbortSignal.timeout?.(15000),
    });
    if (response.status === 409) {
      remembranceStatus.textContent = '请允许此站点使用 Cookie，再刷新页面。';
      return;
    }
    if (!response.ok) throw new Error('Remembrance request failed');
    const state = await response.json();
    if (!Number.isSafeInteger(state.count) || state.count < 0 || typeof state.remembered !== 'boolean') {
      throw new Error('Invalid remembrance count');
    }
    remembrance = state;
    hugButton.hidden = !state.remembered;
    remembranceCount.textContent = remembranceNumber.format(state.count);
    if (send && state.remembered) {
      scatterLight(byId('remembrance-glow'), { x: 50, y: 50, count: 7, spread: 52 });
      sendHug();
    }
  } catch {
    remembranceStatus.textContent = send ? '暂时无法送出思念，请稍后重试。' : '暂时无法读取思念数。';
  } finally {
    remembranceLabel.textContent = remembrance?.remembered ? '已送出思念' : remembrance ? '思念 +1' : '重新载入';
    remembranceButton.setAttribute('aria-disabled', String(remembrance?.remembered ?? false));
  }
}

remembranceButton.addEventListener('click', () => {
  if (remembranceButton.getAttribute('aria-disabled') === 'false') updateRemembrance(Boolean(remembrance));
});
updateRemembrance();
