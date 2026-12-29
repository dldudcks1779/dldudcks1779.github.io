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

  const badge = intro.querySelector('.badge');
  const photo = intro.querySelector('.badge-portrait');
  const bands = intro.querySelectorAll('.lanyard');
  const portrait = document.querySelector('.profile .portrait');
  const image = portrait.querySelector('img').cloneNode();
  const events = new AbortController();
  const listen = (node, type, handler) => node.addEventListener(type, handler, { signal: events.signal });
  let frame, deadline, start, previous, exit, drag;
  let width, height, rest, center, swing;
  let x = 0, y = 0, angle = 0, vx = 0, vy = 0, spin = 0;
  let falling = true, moved = false;

  function close() {
    cancelAnimationFrame(frame);
    events.abort();
    root.classList.remove('intro-pending');
    if (intro.open) intro.close();
    intro.remove();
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
    height = badge.offsetHeight;
    center = intro.clientWidth / 2;
    rest = (intro.clientHeight - height) / 2 - width * .05;
    // Limit the initial swing to the space around the card on narrow screens.
    swing = Math.min(1, (center - width / 2 - 8) / (width * .48));
  }

  // Both woven bands end at the same swivel. Their upper ends stay fixed above the viewport.
  function paint(left, top, tilt, scale = 1) {
    bands.forEach((band, i) => {
      const anchor = (i ? -1 : 1) * width * .35;
      const slope = Math.atan2(left - anchor, Math.max(width * .25, top + width * .52));
      band.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0) rotate(' + slope + 'rad)';
    });
    badge.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0) perspective(1050px)' +
      ' rotate(' + tilt + 'rad) rotateY(' + (-tilt * .72) + 'rad) scale(' + scale + ')';
    badge.style.setProperty('--glint', (80 + tilt * 175) + '%');
  }

  // The initial free fall ends with a tug on the clip. Integrate in small steps
  // so the fast vertical rebound stays stable on low-refresh displays.
  function advance(now, dt) {
    if (falling) {
      const t = Math.min(1, (now - start) / 440);
      x = width * (.33 * t - .2) * swing;
      y = (height + rest + 12) * (t * t - 1);
      angle = (.17 - .33 * t) * swing;
      if (t === 1) {
        falling = false;
        vx = width * .75 * swing;
        vy = (height + rest) * 1.75;
        spin = -.75 * swing;
      }
      return;
    }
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

  function reveal(now) {
    const target = portrait.getBoundingClientRect();
    const scale = target.width / photo.offsetWidth;
    const visible = target.top >= 0 && target.bottom <= intro.clientHeight;
    exit = {
      time: now, visible,
      x: visible ? target.left + target.width / 2 - center : x,
      y: visible ? target.top - photo.offsetTop * scale : rest - height * .35,
      scale: visible ? scale : 1
    };
    intro.classList.add('revealing');
  }

  function tick(now) {
    if (!intro.open) return;
    const dt = Math.min(.05, (now - previous) / 1000);
    previous = now;
    if (!drag && now >= deadline && !exit) reveal(now);
    if (exit) {
      // Hand the circular photo off to the real profile at its current screen position.
      const t = Math.min(1, (now - exit.time) / 420);
      const p = t * t * (3 - 2 * t);
      paint(x + (exit.x - x) * p, rest + y + (exit.y - rest - y) * p,
        angle * (1 - p), 1 + (exit.scale - 1) * p);
      if (!exit.visible) photo.style.opacity = 1 - p;
      if (t === 1) return close();
    } else {
      if (!drag) advance(now, dt);
      paint(x, rest + y, angle);
    }
    frame = requestAnimationFrame(tick);
  }

  function grab(event) {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    if (exit || event.target !== badge) return;
    badge.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, left: event.clientX - x, top: event.clientY - y, time: event.timeStamp };
    falling = false;
    vx = vy = spin = 0;
  }

  function move(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.left - x;
    const dy = event.clientY - drag.top - y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    const dt = Math.max(8, event.timeStamp - drag.time) / 1000;
    const limit = center - width * .23;
    const nextX = Math.max(-limit, Math.min(limit, x + dx));
    const nextY = Math.max(-rest - width * .45, Math.min(width * .35, y + dy));
    vx = (nextX - x) / dt;
    vy = (nextY - y) / dt;
    x = nextX;
    y = nextY;
    angle = -.36 * Math.atan2(x, width);
    drag.time = event.timeStamp;
  }

  function release(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type !== 'pointerup' || event.timeStamp - drag.time > 60) vx = vy = 0;
    vx = Math.max(-width * 3, Math.min(width * 3, vx));
    vy = Math.max(-width * 4, Math.min(width * 4, vy));
    drag = null;
    deadline = performance.now() + 1550;
  }

  async function run() {
    printPass();
    await image.decode();
    if (!root.classList.contains('intro-pending') || motion.matches || document.hidden) return close();
    intro.showModal();
    intro.focus({ preventScroll: true });
    root.classList.remove('intro-pending');
    measure();
    listen(window, 'resize', measure);
    listen(window, 'pagehide', close);
    listen(document, 'visibilitychange', () => { if (document.hidden) close(); });
    listen(motion, 'change', close);
    listen(intro, 'cancel', close);
    listen(intro, 'keydown', event => {
      if (event.target === intro && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        close();
      }
    });
    listen(intro, 'click', event => { if (!moved || !event.detail) close(); });
    listen(intro, 'pointerdown', grab);
    listen(badge, 'pointermove', move);
    listen(badge, 'pointerup', release);
    listen(badge, 'pointercancel', release);
    listen(badge, 'lostpointercapture', release);
    start = previous = performance.now();
    deadline = start + 2150;
    tick(start);
  }
  run().catch(close);
})();
