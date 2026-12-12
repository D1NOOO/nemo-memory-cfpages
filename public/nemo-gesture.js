'use strict';

function installNemoActivities(stage, hero, reducedMotion) {
  const find = (selector) => stage.querySelector(selector);
  const backdrop = find('.nemo-motion');
  const layers = backdrop.querySelectorAll('svg');
  const frameCanvas = find('#nemo-clip-frames');
  const drawFrame = createNemoFrameRenderer(frameCanvas);
  const videos = [];
  const feedLowerTime = 2.08;
  const feedLandTime = 3.12;
  const feedStillTime = 4.45;
  const feedReply = '食盆放在 Nemo 跟前了';
  const clips = {
    pet: { source: 'pet-reaction', version: 10, pose: 'petRest',
      opening: 'Nemo 趴在草地上，等你摸摸', beat: 3.4,
      props: (time, manual) => ({ hand: petVideoHand(time, manual) }) },
    play: { source: 'play-tennis', version: 10, pose: 'playFrame',
      assets: ['playFrame'], stillTime: 0, opening: 'Nemo 低头看向网球', reply: 'Nemo 伸出前爪拨了拨网球', beat: 2.5 },
    feed: { source: 'feed-reaction', version: 10, pose: 'feedFrame',
      assets: ['feedFrame', 'feedingBowl', 'sleeve'], stillTime: feedStillTime, opening: 'Nemo 转头看向食盆',
      beat: feedLandTime, reply: feedReply, props: feedVideoProps },
  };
  for (const clip of Object.values(clips)) {
    const video = createNemoVideo();
    if (!video) break;
    clip.video = video;
    clip.prepareVideo = loadNemoVideo(video, clip.source, clip.version);
    videos.push(video);
    backdrop.insertBefore(video, frameCanvas);
  }
  const portrait = find('#nemo-pet');
  const portraitArt = find('.nemo-art');
  // Load the eyelids only after the portrait is on screen, or immediately on touch.
  const enableBlink = () => portrait.classList.add('can-blink');
  if (portraitArt.complete) enableBlink();
  else portraitArt.addEventListener('load', enableBlink, { once: true });
  const status = hero.querySelector('#nemo-status');
  const controls = [...hero.querySelectorAll('[data-nemo-action]')];
  const poseImage = find('#nemo-pose');
  const caress = find('#nemo-caress');
  const palm = find('#nemo-pet-palm');
  const fingerBase = find('#nemo-finger-base');
  const fingerTips = find('#nemo-finger-tips');
  const thumb = find('#nemo-pet-thumb');
  const sleeve = find('#nemo-pet-sleeve');
  const contactShade = find('#nemo-touch-shadow');
  const toy = find('#nemo-ball');
  const toyShadow = find('#nemo-ball-shadow');
  const foodBowl = find('#nemo-food-bowl');
  const bowlShadow = find('#nemo-bowl-shadow');
  const bowlGrip = find('#nemo-bowl-grip');
  const bowlSleeve = find('#nemo-bowl-sleeve');
  const gripThumb = find('#nemo-grip-thumb');
  const gripFingers = find('#nemo-grip-fingers');
  const openHand = find('#nemo-open-hand');
  const farFingers = find('#nemo-far-fingers');
  const shadow = find('#nemo-moving-shadow');
  const baseline = 1140;
  const center = 400;
  const topPadding = 142;
  const bottomPadding = 80;
  const feedBowlWidth = 936;
  const idleMessage = status.textContent;
  const actionUnavailable = '这个动作还没加载好，可以再试一次';
  const actionInterrupted = '这次动作中断了，可以再试一次';
  const drawings = {
    sit: { h: 1140, ratio: 801 / 1140, crown: [.41, .153], mouth: [.32, .36] },
    look: { h: 1127, crown: [.49, .145], mouth: [.71, .295] },
    sniff: { h: 1131, mouth: [.707, .143] },
    nuzzle: { h: 1127, crown: [.52, .104] },
    lick: { h: 1117, mouth: [.39, .348] },
    bow: { h: 832 }, pounce: { h: 756 },
    lie: { h: 756, crown: [.24, .15] },
    petRest: { url: 'assets/site/video/pet-rest.webp?v=10', h: NEMO_PET_CLIP.height, ratio: 672 / 510, floorOffset: NEMO_PET_CLIP.floorOffset },
    playFrame: { url: 'assets/site/video/play-frame.webp?v=10', h: 1080, ratio: 1, floorOffset: 44, pivot: .39 },
    feedFrame: { url: 'assets/site/video/feed-frame.webp?v=10', h: 1208, ratio: 1, floorOffset: 19, pivot: .566 },
    sleeve: { url: 'assets/site/art/petting-hand.webp?v=2' },
    feedingBowl: { url: 'assets/site/art/feeding-bowl.webp?v=2' },
    empty: {},
  };

  const petPoses = [[0, 'sit'], [130, 'sit'], [670, 'look'], [1030, 'look'], [1510, 'nuzzle'],
    [2050, 'nuzzle'], [2340, 'look'], [2840, 'nuzzle'], [3220, 'nuzzle'], [3600, 'look'], [4200, 'sit']];
  const feedPoses = [[0, 'sit'], [130, 'sit'], [630, 'look'], [1130, 'sniff'], [feedLowerTime * 1000, 'sniff'],
    [2850, 'look'], [3200, 'lick'], [3460, 'lick'], [4600, 'sit']];
  const playPoses = [[0, 'sit'], [250, 'sit'], [910, 'lie'], [1340, 'bow'], [1480, 'bow'],
    [1720, 'pounce'], [1990, 'bow'], [2450, 'lie'], [3160, 'sit']];

  function base(name) { return name.endsWith('~') ? name.slice(0, -1) : name; }

  function assets(...tracks) {
    return [...new Set(tracks.flatMap((track) => track.map(([, name]) => base(name))))];
  }

  const plans = {
    pet: { length: 4270, still: 1760, beat: 1370, render: pet,
      assets: [...assets(petPoses), 'sleeve'], opening: 'Nemo 抬头看向你的手', reply: 'Nemo 眯着眼蹭了蹭你的手' },
    play: { length: 3540, still: 1720, beat: 1570, render: play,
      assets: assets(playPoses), opening: 'Nemo 盯住了滚过来的小球', reply: 'Nemo 伸出前爪扑向小球' },
    feed: { length: 4750, still: feedStillTime * 1000, beat: feedLandTime * 1000, render: offer,
      assets: [...assets(feedPoses), 'feedingBowl', 'sleeve'], opening: 'Nemo 凑过来闻了闻', reply: feedReply },
  };

  const loaded = new Map();
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const progress = (from, to, value) => clamp((value - from) / (to - from), 0, 1);

  let active;
  let frameId = 0;
  let stillTimer;
  let scene;
  let clipPlacement;
  let lastPaint;
  let lastPaintAt = 0;
  let visible = true;
  let drag;

  function ease(from, to, value) {
    const x = progress(from, to, value);
    return x * x * (3 - 2 * x);
  }

  function imageURL(name) {
    if (name === 'sit') return portraitArt.currentSrc || portraitArt.src;
    return drawings[name].url || 'assets/site/poses/' + name + '.webp?v=2';
  }

  function load(name, priority) {
    if (name === 'sit') return Promise.resolve();
    if (!loaded.has(name)) {
      const ready = loadNemoImage(imageURL(name), { priority }).then((image) => {
        drawings[name].image = image;
        drawings[name].ratio = image.naturalWidth / image.naturalHeight;
      }).catch((error) => {
        loaded.delete(name);
        throw error;
      });
      loaded.set(name, ready);
    }
    return loaded.get(name);
  }

  function readyAssets(names) {
    return Promise.all(names.map((name) => load(name))).then(() => true, () => false);
  }

  function assign(node, attributes) {
    for (const [key, value] of Object.entries(attributes)) {
      const text = String(value);
      if (node.getAttribute(key) !== text) node.setAttribute(key, text);
    }
  }

  function measure() {
    const dog = portrait.getBoundingClientRect();
    const field = hero.getBoundingClientRect();
    const scale = dog.width / 801;
    if (!scale) return;
    const left = Math.min(dog.left - field.left, dog.width * .92);
    const width = field.right - dog.left + left;
    const top = topPadding * scale;
    const height = dog.height + top + bottomPadding * scale;
    backdrop.style.left = -left + 'px';
    backdrop.style.top = -top + 'px';
    backdrop.style.width = width + 'px';
    backdrop.style.height = height + 'px';
    const viewBox = [-left / scale, -topPadding, width / scale, height / scale].join(' ');
    for (const layer of layers) assign(layer, { viewBox });
    scene = { scale, left: -left / scale, right: (width - left) / scale };
    if (lastPaint) paint(lastPaint, lastPaintAt);
    schedule();
  }

  function poseBox(name, x, floor) {
    const drawing = drawings[base(name)];
    const w = drawing.h * drawing.ratio;
    const direction = name.endsWith('~') ? -1 : 1;
    const pivot = drawing.pivot ?? .5;
    return { x: x - w * (direction === -1 ? 1 - pivot : pivot), y: floor - drawing.h + (drawing.floorOffset ?? 0),
      w, h: drawing.h, direction };
  }

  function drawPose(name, box) {
    const x = box.direction === -1 ? -box.x - box.w : box.x;
    assign(poseImage, { href: imageURL(base(name)), x, y: box.y, width: box.w, height: box.h,
      transform: box.direction === -1 ? 'scale(-1 1)' : '' });
  }

  function joint(node, angle, x, y) {
    assign(node, { transform: `rotate(${angle} ${x} ${y})` });
  }

  function drawHand(hand) {
    assign(caress, { opacity: hand?.alpha ?? 0 });
    if (!hand || !hand.alpha) return;
    const { x, y, angle, arm, pressure, bend, tip, size } = hand;
    // Solve back from the pad, so curling the two finger joints never pulls
    // the point of contact off the moving head. Pivots are in the 880 × 250 art.
    const pad = new DOMMatrix()
      .translateSelf(224, 96).rotateSelf(bend).translateSelf(121 - 224, 111 - 96)
      .rotateSelf(tip).translateSelf(-121, -111)
      .transformPoint({ x: 37, y: 169 });
    assign(palm, { transform: `translate(${x} ${y}) rotate(${angle}) scale(${size / 880}) translate(${-pad.x} ${-pad.y})` });
    joint(fingerBase, bend, 224, 96);
    joint(fingerTips, tip, 121, 111);
    joint(thumb, -4 + 8 * pressure, 249, 181);
    joint(sleeve, arm - angle, 415, 157);
    assign(contactShade, { cx: x + 24, cy: y - 2, opacity: pressure * .8 });
  }

  function drawFeedingProp(node, prop) {
    if (prop) {
      const { x, y, angle } = prop;
      assign(node, { transform: `translate(${x} ${y}) rotate(${angle}) scale(${feedBowlWidth / 1200})` });
    }
    assign(node, { opacity: prop?.alpha ?? 0 });
  }

  function placeClip(node, box) {
    if (clipPlacement?.node === node && clipPlacement.scene === scene && clipPlacement.x === box.x &&
        clipPlacement.y === box.y && clipPlacement.w === box.w && clipPlacement.h === box.h) return;
    clipPlacement = { node, scene, ...box };
    node.style.width = box.w * scene.scale + 'px';
    node.style.height = box.h * scene.scale + 'px';
    node.style.transform = `translate(${(box.x - scene.left) * scene.scale}px, ${(box.y + topPadding) * scene.scale}px)`;
  }

  function paint(shot, now) {
    const { a, x = center, floor = baseline, ball, bowl, hand, video, frame } = shot;
    if (!scene) {
      lastPaint = shot;
      lastPaintAt = now;
      return;
    }
    const box = poseBox(a, x, floor);
    // During a replay seek, keep the portrait visible until the first frame is ready.
    if (video && video.hidden && (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.seeking)) return;
    const showingVideo = Boolean(video);
    const showingFrames = Boolean(frame);
    if (showingFrames) {
      placeClip(frameCanvas, box);
      if (!drawFrame || !drawFrame(frame, box.w * scene.scale, box.h * scene.scale)) return false;
    }
    lastPaint = shot;
    lastPaintAt = now;
    if (showingVideo) placeClip(video, box);
    for (const node of videos) {
      const hidden = node !== video || !showingVideo;
      if (node.hidden !== hidden) node.hidden = hidden;
    }
    if (frameCanvas.hidden !== !showingFrames) frameCanvas.hidden = !showingFrames;
    assign(poseImage, { visibility: showingFrames || showingVideo ? 'hidden' : 'visible' });
    if (!showingFrames && !showingVideo) drawPose(a, box);

    const depth = { petRest: 46, feedFrame: 66, playFrame: 37 }[a] ?? 19;
    assign(shadow, {
      cx: x, cy: baseline - depth, rx: box.w * (a === 'feedFrame' ? .39 : .53),
      ry: 42 + depth * 1.55, opacity: 1 - clamp((baseline - floor) / 240, 0, .4),
    });
    assign(toy, { opacity: ball?.alpha ?? 0, transform: ball ? 'translate(' + ball.x + ' ' + ball.y + ') rotate(' + ball.spin + ')' : '' });
    assign(toyShadow, { cx: ball?.x ?? 0, opacity: ball ? ball.alpha * clamp(1 - (baseline - 36 - ball.y) / 150, .28, 1) : 0 });
    drawFeedingProp(foodBowl, bowl);
    assign(bowlShadow, { opacity: bowl?.shadow ?? 0 });
    const grip = hand?.name === 'bowlGrip' ? hand : undefined;
    if (grip) {
      joint(bowlSleeve, grip.arm - grip.angle, 530, 247);
      joint(gripThumb, grip.thumb, 407, 183);
      joint(gripFingers, grip.fingers, 315, 278);
      joint(farFingers, grip.fingers, 315, 278);
    }
    drawFeedingProp(openHand, grip && { ...grip, alpha: grip.alpha * grip.open });
    drawFeedingProp(bowlGrip, grip);
    drawHand(grip ? undefined : hand);
    stage.classList.add('is-animated');
    return showingFrames;
  }

  function poseAt(points, t) {
    const next = points.findIndex(([time]) => time > t);
    if (next < 0) return { a: points[points.length - 1][1] };
    if (next === 0) return { a: points[0][1] };
    const [start, a] = points[next - 1];
    const [end, b] = points[next];
    return { a: t < (start + end) / 2 ? a : b };
  }

  function contact(shot, field) {
    const box = poseBox(shot.a, shot.x ?? center, shot.floor ?? baseline);
    const [x, y] = drawings[shot.a][field];
    return [box.x + box.w * x, box.y + box.h * y];
  }

  // Time-weighted Hermite interpolation keeps velocity continuous at the
  // landmarks, even during the fast section where Nemo raises his head.
  function sampleCaress(time) {
    const points = NEMO_PET_CLIP.caress;
    const i = points.findIndex(([at]) => at >= time);
    if (i <= 0) return points[i === 0 ? 0 : points.length - 1];
    const a = points[i - 1], b = points[i];
    const prev = points[i - 2] ?? a, next = points[i + 1] ?? b;
    const duration = b[0] - a[0];
    const t = (time - a[0]) / duration;
    return a.map((value, k) => {
      const enter = (b[k] - prev[k]) * duration / (b[0] - prev[0]);
      const exit = (next[k] - value) * duration / (next[0] - a[0]);
      return mix(value, b[k], t * t * (3 - 2 * t)) + t * (1 - t) * mix(enter, -exit, t);
    });
  }

  function caressHand(time, manual, x, y, angle, contact, reach, size) {
    const dx = clamp(manual.x, -46, 46) * reach;
    const dy = clamp(manual.y, -30, 32) * reach;
    const pressure = clamp(contact + dy / 95, 0, 1);
    // The fingers uncurl as they meet the fur. The distal joints follow last.
    const bend = -8 + 17 * pressure - dx * .07;
    const tip = -7 + 14 * pressure * pressure + dx * .055;
    const arm = -23 + 14 * ease(2, 3.2, time) - 5 * pressure;
    return {
      x: mix((scene?.right ?? 1100) + 60, x, reach) + dx,
      y: y - 100 * (1 - reach) + dy * .32,
      angle: angle + dx * .08 - dy * .15, arm, pressure, bend, tip, size,
      alpha: ease(0, .36, reach),
    };
  }

  function pet(t, run) {
    const shot = poseAt(petPoses, t);
    const [x, y] = contact(shot, 'crown');
    const reach = ease(30, 1020, t) * (1 - ease(3160, 4160, t));
    const stroke = ease(1020, 1730, t) - ease(1740, 2230, t) + ease(2270, 3030, t);
    shot.hand = caressHand(t / 1000, run.manual, x + 42 - 107 * stroke,
      y + 10 * stroke - 33 * (1 - stroke), -17 + 10 * stroke, reach * (.28 + .7 * stroke), reach, 615);
    return shot;
  }

  function petVideoHand(time, manual) {
    const { width, height, floorOffset } = NEMO_PET_CLIP;
    const [, x, y, pitch, pressure] = sampleCaress(time);
    const reach = ease(.34, 1.14, time) * (1 - ease(3.84, 4.58, time));
    return caressHand(time, manual, center + width * (x / 672 - .5),
      baseline + floorOffset - height + y * height / 510, pitch, pressure, reach, 555);
  }

  function feedVideoProps(time) {
    const box = poseBox('feedFrame', center, baseline);
    // Bowl position in the original 640 × 640 frames.
    return feedProps(time, box.x + box.w * 440 / 640, box.y + box.h * 332 / 640);
  }

  function feedProps(time, sniffX, sniffY) {
    const outside = (scene?.right ?? 1100) + 155;
    const reach = ease(.18, 1.35, time);
    const offer = ease(1.18, 1.77, time) - ease(1.86, 2.36, time);
    const lower = ease(feedLowerTime, feedLandTime, time);
    // Reach in an arc, pause under the muzzle, then bring the bowl around
    // the front paw. Keep the rim almost level while the forearm pivots.
    const x = mix(outside, mix(sniffX, center + 165, lower), reach)
      - 23 * offer + 96 * Math.sin(Math.PI * lower);
    const y = mix(sniffY + 134 * (1 - reach) - 62 * Math.sin(Math.PI * reach) - 18 * offer, baseline - 8, lower);
    const angle = mix(4 - 5 * reach - 2 * offer + 2 * Math.sin(Math.PI * lower), 0, lower);
    const alpha = ease(0, .22, reach);
    const release = ease(feedLandTime - .04, 3.36, time);
    const slide = ease(3.18, 3.67, time);
    const lift = ease(3.53, 4.23, time);
    const withdraw = ease(3.57, 4.35, time);
    const clearance = 243;
    const gripX = x + clearance * slide + (outside - x - clearance) * withdraw;
    const arm = -17 + 19 * reach + 4 * offer - 31 * lower + 16 * lift;
    return {
      bowl: { x, y, angle, alpha, landed: time >= feedLandTime, shadow: ease(.9, 1, lower) },
      hand: { name: 'bowlGrip', x: gripX, y: y - 6 + 16 * release - 177 * lift,
        angle: angle - 3 * release - 14 * slide + 10 * lift, arm,
        thumb: 15 * release - 23 * slide, fingers: -3 * release + 13 * slide + 4 * lift, open: release,
        alpha: alpha * (1 - ease(4.02, 4.31, time)) },
    };
  }

  function offer(t) {
    const shot = poseAt(feedPoses, t);
    const time = t / 1000;
    const [x, y] = contact(time <= feedLowerTime ? shot : { a: 'sniff' }, 'mouth');
    return { ...shot, ...feedProps(time, x + 126, y + 116) };
  }

  function hop(t, start, length, height) {
    const u = progress(start, start + length, t);
    return height * 4 * u * (1 - u);
  }

  function play(t) {
    const shot = poseAt(playPoses, t);
    const start = (scene?.right ?? 1100) + 44;
    const stop = Math.max((scene?.left ?? -490) + 56, -110);
    const chase = ease(1110, 1700, t) * (1 - ease(2100, 3050, t));
    shot.x = mix(center, clamp(stop + 390, center - 155, center), chase);
    shot.floor = baseline - hop(t, 1490, 395, 36);
    const roll = ease(65, 1640, t);
    const time = progress(1680, 3350, t);
    const rebound = time * (2 - time);
    const x = mix(start, stop, roll) + (start - stop) * rebound;
    const bounce = hop(t, 425, 365, 50) + hop(t, 790, 240, 19)
      + hop(t, 1680, 530, 121) + hop(t, 2210, 335, 49) + hop(t, 2545, 205, 16);
    shot.ball = { x, y: baseline - 36 - bounce, spin: (x - start) / 36 * 180 / Math.PI,
      alpha: 1 - ease(3050, 3390, t) };
    return shot;
  }

  function selectControl() {
    for (const control of controls) {
      const selected = control.dataset.nemoAction === active?.kind;
      assign(control, { 'aria-pressed': String(selected) });
    }
    stage.classList.toggle('is-petting', active?.kind === 'pet' && !reducedMotion.matches);
  }

  function showPortrait() {
    lastPaint = undefined;
    frameCanvas.hidden = true;
    for (const video of videos) video.hidden = true;
    stage.classList.remove('is-animated');
  }

  function stop(run) {
    clearTimeout(stillTimer);
    clearTimeout(run.loadingTimer);
    run.controller.abort();
    run.playback?.video?.pause();
  }

  function finish(run, interrupted = false) {
    if (active !== run) return;
    stop(run);
    active = undefined;
    drag = undefined;
    selectControl();
    showPortrait();
    status.textContent = interrupted ? actionInterrupted : idleMessage;
    warmActions();
  }

  async function showStill(run) {
    const { clip, plan } = run;
    const canShowClip = clip.stillTime !== undefined && await readyAssets(clip.assets);
    const ready = canShowClip || (active === run && await readyAssets(plan.assets));
    if (active !== run) return;
    if (!ready) {
      failAction(run);
      return;
    }
    if (canShowClip) {
      paint({ a: clip.pose, ...clip.props?.(clip.stillTime, run.manual) }, performance.now());
      status.textContent = clip.stillTime >= clip.beat ? clip.reply ?? plan.reply : clip.opening;
    } else {
      paint(plan.render(plan.still, run), performance.now());
      status.textContent = plan.reply;
    }
    stillTimer = setTimeout(() => finish(run), 1600);
  }

  function awake() {
    return visible && !document.hidden && !reducedMotion.matches && scene;
  }

  function schedule() {
    if (!frameId && awake() && active?.started !== undefined) frameId = requestAnimationFrame(advance);
  }

  function failAction(run) {
    finish(run);
    status.textContent = actionUnavailable;
  }

  async function resumeIllustratedAction(run) {
    if (run.kind === 'feed' && lastPaint?.bowl?.landed) {
      finish(run);
      return;
    }
    run.playback?.video?.pause();
    run.controller.abort();
    run.playback = undefined;
    run.started = undefined;
    const ready = await readyAssets(run.plan.assets);
    if (active !== run) return;
    if (!ready) {
      failAction(run);
      return;
    }
    const now = performance.now();
    clearTimeout(run.loadingTimer);
    run.started = now;
    run.announced = false;
    status.textContent = run.plan.opening;
    paint(run.plan.render(0, run), now);
    schedule();
  }

  function playbackFailed(run) {
    if (run.played) finish(run, true);
    else resumeIllustratedAction(run);
  }

  async function replaceVideo(run) {
    const playback = run.playback;
    const video = playback?.video;
    if (active !== run || !video || run.started === undefined) return;
    const time = clamp(playback.time ?? video.currentTime, 0, NEMO_CLIP_DURATION);
    video.pause();
    run.started = undefined;
    const frames = drawFrame && await loadNemoFrames(run.clip.source, run.controller.signal, time);
    if (active !== run) return;
    if (!frames) {
      playbackFailed(run);
      return;
    }
    run.playback = { frames, time, previousVideo: video };
    run.started = performance.now();
    schedule();
  }

  function announce(run, time, beat, reply) {
    if (!run.announced && time >= beat) {
      run.announced = true;
      status.textContent = reply;
    }
  }

  function advanceVideo(run, now) {
    const playback = run.playback;
    const { video } = playback;
    const { pose, props, beat, reply } = run.clip;
    const time = video.currentTime;
    if (video.error) {
      replaceVideo(run);
      return;
    }
    if (video.ended && !video.seeking) {
      finish(run);
      return;
    }
    if (time !== playback.time) {
      playback.time = time;
      playback.movingAt = now;
    }
    playback.movingAt ??= now;
    // A slow network can pause the clock while the original clip is still
    // downloading. Don't start a second download for the same motion.
    const buffering = video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA &&
      video.networkState === HTMLMediaElement.NETWORK_LOADING;
    if (now - playback.movingAt > (buffering ? 4500 : 2200)) {
      replaceVideo(run);
      return;
    }
    paint({ a: pose, video, ...props?.(time, run.manual) }, now);
    if (!video.hidden) run.played = true;
    if (!video.hidden && video.paused && !playback.starting) {
      playback.starting = true;
      video.play().catch(() => {
        if (awake()) replaceVideo(run);
      }).finally(() => { playback.starting = false; });
    }
    announce(run, time, beat, reply ?? run.plan.reply);
  }

  function advanceFrames(run, now) {
    const playback = run.playback;
    const { pose, props, beat, reply } = run.clip;
    const elapsed = clamp(now - (playback.tick ?? now), 0, 120);
    const time = Math.min(playback.time + elapsed / 1000, NEMO_CLIP_DURATION);
    playback.tick = now;
    const frame = playback.frames.frameAt(time);
    if (frame?.then) {
      // Keep the last rendered frame and pause the playback clock while the next sheet arrives.
      run.started = undefined;
      playback.tick = undefined;
      frame.then((ready) => {
        if (active !== run) return;
        const resumed = performance.now();
        if (!ready) playbackFailed(run);
        else {
          run.started = resumed;
          schedule();
        }
      });
      return;
    }
    const previous = lastPaint?.frame;
    const changed = frame?.image !== previous?.image || frame?.slot !== previous?.slot;
    // Keep the fingers responsive between 24 fps dog frames. The canvas
    // renderer already skips drawing when the frame and size are unchanged.
    if (!frame || ((changed || props) && !paint({ a: pose, frame, ...props?.(time, run.manual) }, now))) {
      playbackFailed(run);
      return;
    }
    run.played = true;
    if (playback.previousVideo) {
      unloadNemoVideo(playback.previousVideo);
      delete playback.previousVideo;
    }
    playback.time = time;
    announce(run, time, beat, reply ?? run.plan.reply);
    if (time >= NEMO_CLIP_DURATION) finish(run);
  }

  function advance(now) {
    frameId = 0;
    if (!awake() || (active && active.started === undefined)) return;
    if (active) {
      const run = active;
      const t = Math.max(0, now - run.started);
      if (!run.playback && t >= run.plan.length) {
        finish(run);
      } else {
        const weight = 1 - Math.exp(-Math.max(0, now - lastPaintAt) / 68);
        run.manual.x = mix(run.manual.x, run.target.x, weight);
        run.manual.y = mix(run.manual.y, run.target.y, weight);
        if (run.playback?.video) {
          advanceVideo(run, now);
        } else if (run.playback?.frames) {
          advanceFrames(run, now);
        } else {
          paint(run.plan.render(t, run), now);
          announce(run, t, run.plan.beat, run.plan.reply);
        }
      }
    }
    schedule();
  }

  async function preparePlayback(run) {
    const { clip, controller: { signal } } = run;
    // Only an explicit data-saving preference selects the lightweight pose animation.
    if (navigator.connection?.saveData) return;
    if (await clip.prepareVideo?.()) return { video: clip.video };
    if (signal.aborted || !drawFrame) return;
    const frames = await loadNemoFrames(clip.source, signal);
    if (frames) return { frames, time: 0 };
  }

  function prepareProps(kind) {
    if (kind !== 'feed' && kind !== 'pet') return;
    // WebKit may not repaint a <use> when a referenced image loads later.
    // Direct image nodes share the same URL during warm-up and playback.
    const groups = kind === 'feed' ? [foodBowl, bowlGrip] : [caress];
    for (const group of groups) {
      for (const image of group.querySelectorAll('image[data-art]')) {
        assign(image, { href: imageURL(image.dataset.art) });
      }
    }
    if (kind === 'feed' && !reducedMotion.matches) {
      assign(find('#nemo-open-hand-art'), { href: imageURL('empty') });
    }
  }

  // Let the portrait and background finish first. Give an early interaction
  // priority, then resume the queue when playback ends or the tab returns.
  let canStartWarming = false;
  let warming = false;
  let warmed = false;
  let retried = false;
  function canWarm() {
    return canStartWarming && !active && !reducedMotion.matches &&
      !navigator.connection?.saveData && navigator.onLine !== false;
  }

  async function warmActions() {
    if (warming || warmed || !canWarm()) return;
    warming = true;
    try {
      prepareProps('pet');
      prepareProps('feed');
      const frameClips = [];
      let missing = false;
      for (const clip of Object.values(clips)) {
        if (!canWarm()) return;
        if (clip.prepareVideo && nemoAlphaSupported !== false) {
          if (await clip.prepareVideo(true)) continue;
          if (nemoAlphaSupported !== false) {
            missing = true;
            continue;
          }
        }
        if (drawFrame) frameClips.push(clip);
      }
      // Fetch all three openings before the rest of any one animation.
      for (let index = 0; index < NEMO_SHEET_COUNT && frameClips.length; index++) {
        for (let i = 0; i < frameClips.length; i += NEMO_SHEETS_AHEAD) {
          if (!canWarm()) return;
          const batch = frameClips.slice(i, i + NEMO_SHEETS_AHEAD);
          const sheets = await Promise.all(batch.map(clip => cacheNemoSheet(clip.source, index)));
          if (sheets.some(sheet => !sheet)) missing = true;
        }
      }
      warmed = !missing;
      if (missing && !retried) {
        retried = true;
        setTimeout(warmActions, 5000);
      }
    } finally {
      warming = false;
    }
  }

  async function enableActionCache() {
    try {
      const workers = navigator.serviceWorker;
      if (!window.isSecureContext || !workers || workers.controller) return;
      await workers.register('/nemo-actions-sw.js');
      if (!workers.controller) {
        await new Promise(resolve => workers.addEventListener('controllerchange', resolve, { once: true }));
      }
    } catch {
      // Still use the normal HTTP cache if service workers are blocked.
    }
  }

  const cacheReady = enableActionCache();
  async function afterPageLoad() {
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    await delay(1200);
    // Let the first installation claim this tab before prefetching. A slow
    // worker update must never block an interaction or a returning visitor.
    await Promise.race([cacheReady, delay(1800)]);
    canStartWarming = true;
    warmActions();
  }
  if (document.readyState === 'complete') afterPageLoad();
  else window.addEventListener('load', afterPageLoad, { once: true });
  window.addEventListener('online', warmActions);
  navigator.connection?.addEventListener?.('change', warmActions);

  async function start(kind) {
    if (kind === active?.kind) {
      finish(active);
      return;
    }
    const run = { kind, plan: plans[kind], clip: clips[kind], controller: new AbortController(),
      manual: { x: 0, y: 0 }, target: { x: 0, y: 0 } };
    if (active) stop(active);
    active = run;
    drag = undefined;
    selectControl();
    status.textContent = run.clip.opening;
    prepareProps(kind);
    showPortrait();

    if (reducedMotion.matches) {
      showStill(run);
      return;
    }
    run.loadingTimer = setTimeout(() => {
      if (active === run && run.started === undefined) status.textContent = '正在加载动作…';
    }, 450);

    try {
      const playback = await preparePlayback(run);
      if (active !== run) return;
      if (!playback) {
        resumeIllustratedAction(run);
        return;
      }
      if (playback.video && playback.video.currentTime !== 0) playback.video.currentTime = 0;

      clearTimeout(run.loadingTimer);
      status.textContent = run.clip.opening;
      run.playback = playback;
      run.started = performance.now();
      if (playback.frames && awake()) advanceFrames(run, run.started);
      schedule();
    } catch {
      if (active === run) playbackFailed(run);
    }
  }

  // A stroke directly on the portrait works instantly, including offline.
  let lastHeart = -Infinity;
  let release;
  function stroke(x, y) {
    clearTimeout(release);
    portrait.classList.add('is-stroked');
    if (reducedMotion.matches || performance.now() - lastHeart < 125) return;
    lastHeart = performance.now();
    const heart = icon('heart');
    heart.classList.add('affection-heart');
    heart.style.left = x + 'px';
    heart.style.top = y + 'px';
    find('#affection').append(heart);
    const drift = Math.random() * 64 - 32;
    const rise = heart.animate([
      { transform: 'translate(-50%, -40%) scale(.2)', opacity: 0 },
      { transform: 'translate(-50%, -110%) scale(1)', opacity: 1, offset: .25 },
      { transform: `translate(${drift - 15}px, -110px) scale(.65) rotate(18deg)`, opacity: 0 }
    ], { duration: 1050, easing: 'ease-out' });
    rise.onfinish = () => heart.remove();
  }
  function endStroke() {
    drag = undefined;
    release = setTimeout(() => portrait.classList.remove('is-stroked'), 550);
    if (active?.kind === 'pet') active.target = { x: 0, y: 0 };
  }
  stage.addEventListener('nemo:hug', () => {
    if (active || drag) return;
    stroke(portrait.clientWidth * .54, portrait.clientHeight * .25);
    endStroke();
  });
  portrait.addEventListener('click', (event) => {
    if (event.detail === 0) start('pet');
  });
  portrait.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || !scene) return;
    const bounds = portrait.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, bounds };
    portrait.setPointerCapture(event.pointerId);
    if (!active) stroke(event.clientX - bounds.left, event.clientY - bounds.top);
  });
  portrait.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!active) {
      const { left, top, width, height } = drag.bounds;
      stroke(clamp(event.clientX - left, 0, width), clamp(event.clientY - top, 0, height));
    } else if (active.kind === 'pet') {
      active.target.x = clamp((event.clientX - drag.x) / scene.scale, -104, 104);
      active.target.y = clamp((event.clientY - drag.y) / scene.scale, -58, 85);
    }
  });
  portrait.addEventListener('lostpointercapture', (event) => {
    if (drag?.id === event.pointerId) endStroke();
  });
  for (const control of controls) {
    control.addEventListener('click', () => {
      endStroke();
      start(control.dataset.nemoAction);
    });
  }

  // Buttons remain usable with a single tap or the keyboard. A drag is optional.
  function allowGiftDrag(button) {
    const kind = button.dataset.nemoAction;
    const hint = hero.querySelector('#drop-hint');
    let gesture;
    let suppressClick = false;

    button.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      gesture = { x: event.clientX, y: event.clientY, id: event.pointerId };
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return;
      const { clientX: x, clientY: y } = event;
      if (!gesture.toy) {
        if (Math.hypot(x - gesture.x, y - gesture.y) < 10) return;
        gesture.toy = button.firstElementChild.cloneNode(true);
        gesture.toy.classList.add('held-toy');
        document.body.append(gesture.toy);
        suppressClick = true;
        hint.hidden = false;
      }
      const bounds = portrait.getBoundingClientRect();
      gesture.over = x > bounds.left - 24 && x < bounds.right + 24 &&
        y > bounds.top - 24 && y < bounds.bottom + 12;
      hint.textContent = gesture.over ? '松开，交给 Nemo' : kind === 'play' ? '把球拖给 Nemo' : '把食盆拖给 Nemo';
      gesture.toy.style.transform = `translate(${x}px,${y}px) translate(-50%,-60%) rotate(-12deg)`;
    });
    function releaseGift(event) {
      if (gesture?.id !== event.pointerId) return;
      const accepted = gesture.over && event.type === 'pointerup';
      gesture.toy?.remove();
      gesture = undefined;
      hint.hidden = true;
      if (accepted) {
        if (active?.kind === kind) finish(active);
        start(kind);
      }
    }
    button.addEventListener('pointerup', releaseGift);
    button.addEventListener('lostpointercapture', releaseGift);
    button.addEventListener('click', event => {
      if (suppressClick && event.detail) event.stopImmediatePropagation();
      suppressClick = false;
    }, { capture: true });
  }
  controls.filter(button => ['play', 'feed'].includes(button.dataset.nemoAction)).forEach(allowGiftDrag);

  window.addEventListener('resize', measure, { passive: true });
  function visibilityChanged() {
    warmActions();
    if (!awake()) {
      const playback = active?.playback;
      if (playback) {
        playback.video?.pause();
        playback.tick = playback.movingAt = undefined;
      }
    }
    schedule();
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  reducedMotion.addEventListener('change', () => {
    if (active) {
      const { kind } = active;
      finish(active);
      if (reducedMotion.matches) start(kind);
    }
    visibilityChanged();
  });
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibilityChanged();
    });
    observer.observe(stage);
  }
  measure();
}
