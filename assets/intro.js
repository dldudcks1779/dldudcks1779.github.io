(() => {
  'use strict';

  const root = document.documentElement;
  const intro = document.getElementById('intro');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!root.classList.contains('intro-pending') || !intro.showModal || motion.matches) {
    root.classList.remove('intro-pending');
    intro.remove();
    return;
  }

  const access = intro.querySelector('.access');
  const badge = intro.querySelector('.badge');
  const photo = intro.querySelector('.badge-portrait');
  const band = intro.querySelector('.lanyard');
  const reel = intro.querySelector('.reel');
  const reader = intro.querySelector('.reader');
  const door = intro.querySelector('.door-left');
  const hint = intro.querySelector('#intro-help');
  const portrait = document.querySelector('.profile .portrait');
  const image = portrait.querySelector('img').cloneNode();
  const events = new AbortController();
  const listen = (node, type, handler) => node.addEventListener(type, handler, { signal: events.signal });
  const dropDuration = 560;
  let frame, start, previous, drag, scan, fallback;
  let width, rest, dropHeight, swing, threshold, travel, reach;
  let x = 0, y = 0, angle = 0, vx = 0, vy = 0, spin = 0;
  let falling = true, caught = false;

  function close() {
    cancelAnimationFrame(frame);
    clearTimeout(fallback);
    events.abort();
    root.classList.remove('intro-pending');
    if (intro.open) intro.close();
    intro.remove();
  }

  function enter(skipMotion = false) {
    // Prepare the first view while the doors still cover the document.
    intro.dispatchEvent(new Event('enterportfolio'));
    if (skipMotion) close();
    else intro.classList.add('opening');
  }

  // The pass shares the public profile's photo, name and contact details.
  function printPass() {
    photo.append(image);
    const title = document.querySelector('.profile h1');
    const name = document.createElement('strong');
    name.textContent = title.firstChild.textContent.trim();
    intro.querySelector('.badge-name').append(name, title.querySelector('span').cloneNode(true));
    for (const link of document.querySelectorAll('#contact a')) {
      const row = document.createElement('span');
      row.append(link.querySelector('svg').cloneNode(true), link.textContent);
      intro.querySelector('.badge-contact').append(row);
    }
  }

  function measure() {
    width = badge.offsetWidth;
    const height = badge.offsetHeight;
    rest = badge.offsetTop - reel.offsetHeight / 2;
    dropHeight = access.offsetTop + badge.offsetTop + height + width * .2;
    const gap = reader.offsetTop - badge.offsetTop - height;
    // When the case overlaps the top of the antenna, guide it over the contact symbol.
    threshold = gap + reader.offsetHeight * .34;
    travel = gap + reader.offsetHeight * .75;
    reach = (access.clientWidth - width) / 2;
    swing = Math.max(0, Math.min(1, (reach - 8) / (width * .48)));
    requestPaint();
  }

  // Lower the whole assembly together. The reader stays mounted on the door.
  function lowerPass(now) {
    const t = Math.min(1, Math.max(0, (now - start) / dropDuration));
    const remaining = (1 - t) ** 3 * (1 + 3 * t);
    access.style.setProperty('--drop', -dropHeight * remaining + 'px');
    falling = t < 1;
    // Grabbing the pass mid-drop hands the swing over to the pointer.
    if (caught || scan) return;
    x = width * (.33 * t - .2) * swing;
    angle = (.17 - .33 * t) * swing;
    // The clip pulls a little extra tape as the reel comes to a stop.
    y = Math.min(rest * .32, threshold * .25) * t ** 10;
    if (!falling) {
      vx = width * .75 * swing;
      vy = y * 10 * 1000 / dropDuration;
      spin = -.75 * swing;
    }
  }

  // The tape always runs from the reel's centre to the pin on the moving clip.
  function paint() {
    const drop = Math.max(0, rest + y);
    band.style.height = drop > 0 ? Math.hypot(x, drop) + 'px' : '0px';
    band.style.transform = 'rotate(' + -Math.atan2(x, drop) + 'rad)';
    badge.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) perspective(1050px)' +
      ' rotate(' + angle + 'rad) rotateY(' + (-angle * .72) + 'rad)';
    const lift = Math.min(1, Math.max(0, y) / travel + Math.abs(angle) * 1.8);
    badge.style.setProperty('--lift', lift.toFixed(2));
    badge.style.setProperty('--glint', (82 + angle * 165 - lift * 39).toFixed(1) + '%');
  }

  // Small steps keep the rebound stable on low-refresh displays.
  function advance(dt) {
    while (dt > 0) {
      const step = Math.min(dt, 1 / 120);
      const lean = -Math.atan2(x, rest + width * .7);
      vx += (-68 * x - 6.4 * vx) * step;
      vy += (-1050 * y - 21 * vy) * step;
      spin += (165 * (lean - angle) - 13 * spin) * step;
      x += vx * step;
      y += vy * step;
      angle += spin * step;
      dt -= step;
    }
  }

  function tag() {
    if (scan) return;
    const ready = Math.max(performance.now(), start + dropDuration);
    scan = { start: ready, x, y, angle, duration: drag ? 125 : 320 };
    drag = null;
    requestPaint();
  }

  function scanFrame(now) {
    const elapsed = now - scan.start;
    const t = Math.min(1, Math.max(0, elapsed / scan.duration));
    const p = t * t * (3 - 2 * t);
    x = scan.x * (1 - p);
    y = scan.y + (travel - scan.y) * p;
    angle = scan.angle * (1 - p);
    paint();
    if (t < 1) return requestPaint();
    if (intro.classList.contains('approved')) return;

    intro.classList.add('approved');
    hint.textContent = '출입 승인';
    // Hold the card over the reader before the reel winds it up.
    fallback = setTimeout(() => {
      vx = vy = spin = 0;
      intro.classList.add('retracting');
      previous = performance.now();
      requestPaint();
      fallback = setTimeout(() => {
        enter();
        // Also release the modal if the transition is cancelled by the browser.
        fallback = setTimeout(close, 1300);
      }, 270);
    }, 310);
  }

  // Once the badge settles, leave it on screen without running an idle animation.
  function requestPaint() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    if (!intro.open) return;
    const dt = Math.min(.05, Math.max(0, now - previous) / 1000);
    previous = now;
    if (falling) lowerPass(now);
    if (scan && !intro.classList.contains('retracting')) return scanFrame(now);
    if (!drag && (!falling || caught)) advance(dt);
    const atRest = !drag && !falling && Math.hypot(x, y, angle * width, vx / 8, vy / 32, spin * width / 12) < .15;
    if (atRest) x = y = angle = vx = vy = spin = 0;
    paint();
    if (falling || (!atRest && !drag)) requestPaint();
  }

  function grab(event) {
    if (!event.isPrimary || event.button !== 0 || scan || drag) return;
    badge.setPointerCapture(event.pointerId);
    caught = true;
    drag = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, x, y, time: event.timeStamp };
    vx = vy = spin = 0;
  }

  function move(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.fromX;
    const dy = event.clientY - drag.fromY;
    const dt = Math.max(8, event.timeStamp - drag.time) / 1000;
    const nextX = Math.max(-reach, Math.min(reach, drag.x + dx * .55));
    const nextY = Math.max(-rest * .5, Math.min(travel, drag.y + dy));
    vx = (nextX - x) / dt;
    vy = (nextY - y) / dt;
    x = nextX;
    y = nextY;
    angle = -.24 * Math.atan2(x, width);
    drag.time = event.timeStamp;
    if (y >= threshold && dy > Math.abs(dx) && Math.abs(x) < width * .35) return tag();
    requestPaint();
  }

  function release(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type !== 'pointerup' || event.timeStamp - drag.time > 60) vx = vy = 0;
    vx = Math.max(-width * 2, Math.min(width * 2, vx));
    vy = Math.min(0, Math.max(-width * 3, vy));
    drag = null;
    previous = performance.now();
    requestPaint();
  }

  async function run() {
    printPass();
    await image.decode();
    if (!root.classList.contains('intro-pending') || motion.matches) return close();
    intro.showModal();
    intro.focus({ preventScroll: true });
    root.classList.remove('intro-pending');
    start = previous = performance.now();
    measure();
    lowerPass(start);
    paint();
    listen(window, 'resize', measure);
    listen(window, 'pagehide', close);
    listen(motion, 'change', () => enter(true));
    listen(intro, 'cancel', () => enter(true));
    listen(intro, 'keydown', event => {
      if (event.target === intro && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        tag();
      }
    });
    listen(intro.querySelector('.intro-open'), 'click', tag);
    listen(door, 'transitionend', event => {
      if (event.target === door && event.propertyName === 'transform') close();
    });
    listen(badge, 'pointerdown', grab);
    listen(badge, 'pointermove', move);
    listen(badge, 'pointerup', release);
    listen(badge, 'pointercancel', release);
    listen(badge, 'lostpointercapture', release);
  }
  run().catch(close);
})();
