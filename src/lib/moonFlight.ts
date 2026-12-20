/*
 * The front page's moon flies into the sign-in page.
 *
 * Built with plain DOM and the Web Animations API, outside React, so the overlay survives the
 * page switch underneath it. Phase 1: the moon lifts off and swoops to the middle of the screen
 * while the stars slide past (the camera follows it). Halfway the page underneath switches to the
 * sign-in page. Phase 2: the moon flies to its place in the bedroom window and the sky fades away
 * around it, revealing the sign-in page.
 */

const MOON_SVG = `
<svg viewBox="0 0 120 130" width="100%" height="100%" overflow="visible" aria-hidden="true">
  <g class="mf-face">
    <circle cx="60" cy="66" r="50" fill="#FDE68A"/>
    <circle cx="36" cy="46" r="6" fill="#F5C451" opacity=".55"/>
    <circle cx="86" cy="90" r="5" fill="#F5C451" opacity=".5"/>
    <path d="M30 34 Q60 -4 96 28 Q70 20 46 36 Z" fill="#6366F1"/>
    <path d="M94 28 Q110 40 106 58" stroke="#6366F1" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="106" cy="60" r="7" fill="#fff"/>
    <path d="M28 36 Q60 14 98 30" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="38" cy="80" r="7" fill="#FB923C" opacity=".35"/>
    <circle cx="84" cy="80" r="7" fill="#FB923C" opacity=".35"/>
    <g class="mf-awake"><g fill="#3B2A20"><ellipse cx="46" cy="64" rx="5" ry="6.5"/><ellipse cx="74" cy="64" rx="5" ry="6.5"/>
      <circle cx="48" cy="62" r="1.8" fill="#fff"/><circle cx="76" cy="62" r="1.8" fill="#fff"/></g>
      <path d="M49 82 Q60 96 71 82 Z" fill="#7C2D12"/></g>
    <g class="mf-sleepy" opacity="0" stroke="#3B2A20" stroke-width="3.5" fill="none" stroke-linecap="round">
      <path d="M39 64 q7 5 14 0 M67 64 q7 5 14 0"/><path d="M52 84 q8 6 16 0"/></g>
  </g>
</svg>`;

// Moon circle inside the 120×130 viewBox: centre (60, 66), radius 50.
const VB_W = 120;
const VB_H = 130;
const CIRCLE = { cx: 60, cy: 66, r: 50 };

function stars(count: number) {
  let html = '';
  for (let i = 0; i < count; i++) {
    const x = (i * 37.3) % 100;
    const y = (i * 61.7) % 200;
    const s = 1 + ((i * 13) % 3) * 0.6;
    html += `<i style="position:absolute;left:${x}%;top:${y}%;width:${s}px;height:${s}px;border-radius:50%;background:#fff;opacity:${0.4 + ((i * 7) % 6) / 10}"></i>`;
  }
  return html;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Transform that puts the moon's circle (centre and radius) at a point on screen. */
function place(size: number, x: number, y: number, radius: number, rotate = 0) {
  const s = radius / ((CIRCLE.r / VB_W) * size);
  const tx = x - (CIRCLE.cx / VB_W) * size * s;
  const ty = y - (CIRCLE.cy / VB_H) * (size * (VB_H / VB_W)) * s;
  return `translate(${tx}px, ${ty}px) scale(${s}) rotate(${rotate}deg)`;
}

/**
 * Plays the flight. `from` is the front-page moon (centre and diameter in px); `onSwitch` swaps
 * the page underneath while the sky covers it.
 */
export async function flyMoon(from: { x: number; y: number; size: number }, onSwitch: () => void) {
  const size = 120; // rendered width of the moon element before scaling
  const root = document.createElement('div');
  root.setAttribute('aria-hidden', 'true');
  root.style.cssText = 'position:fixed;inset:0;z-index:95;pointer-events:none;overflow:hidden';
  root.innerHTML = `
    <div class="mf-sky" style="position:absolute;inset:0;opacity:0;background:linear-gradient(180deg,#0a0e28 0%,#141a45 45%,#251f55 78%,#3a2a63 100%)">
      <div class="mf-stars" style="position:absolute;left:0;right:0;top:0;height:200%">${stars(90)}</div>
    </div>
    <div class="mf-trail" style="position:absolute;left:0;top:0;width:${size}px;height:${size * (VB_H / VB_W)}px;transform-origin:0 0;opacity:0;filter:blur(14px)">
      <div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle,rgba(253,230,138,.55),transparent 65%)"></div>
    </div>
    <div class="mf-moon" style="position:absolute;left:0;top:0;width:${size}px;height:${size * (VB_H / VB_W)}px;transform-origin:0 0;filter:drop-shadow(0 0 24px rgba(253,230,138,.55))">${MOON_SVG}</div>`;
  document.body.appendChild(root);
  const sky = root.querySelector('.mf-sky') as HTMLElement;
  const field = root.querySelector('.mf-stars') as HTMLElement;
  const moon = root.querySelector('.mf-moon') as HTMLElement;
  const trail = root.querySelector('.mf-trail') as HTMLElement;

  const W = window.innerWidth;
  const H = window.innerHeight;
  const r0 = from.size / 2;
  const mid = { x: W * 0.5, y: H * 0.42, r: Math.min(W, H) * 0.12 };

  try {
    // Phase 1: lift off, swoop up and over to the middle; the stars rush past.
    sky.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
    field.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-50%)' }], {
      duration: 1700,
      easing: 'cubic-bezier(.45,0,.25,1)',
      fill: 'forwards',
    });
    const arcY = Math.max(40, Math.min(from.y, mid.y) - H * 0.18);
    const keys = [
      { transform: place(size, from.x, from.y, r0, 0) },
      { transform: place(size, from.x - 10, from.y + 14, r0 * 0.94, 4), offset: 0.12 }, // crouch before the jump
      { transform: place(size, (from.x + mid.x) / 2, arcY, (r0 + mid.r) / 2, -14), offset: 0.55 },
      { transform: place(size, mid.x, mid.y, mid.r, 6) },
    ];
    trail.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.5 }, { opacity: 0 }], { duration: 850, fill: 'forwards' });
    trail.animate(keys, { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)', delay: 40, fill: 'forwards' });
    await moon.animate(keys, { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;

    // Swap the page while the sky covers it, then find the moon's seat in the bedroom window.
    onSwitch();
    await nextFrame();
    await nextFrame();
    let target = { x: W * 0.36, y: H * 0.3, r: mid.r * 0.5 };
    for (let i = 0; i < 10; i++) {
      const seat = document.querySelector('.aw-moon circle') as SVGCircleElement | null;
      const rect = seat?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        target = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: rect.width / 2 };
        break;
      }
      await wait(40); // the sign-in page is loaded lazily the first time
    }

    // Phase 2: glide into the window while the sky dissolves around it.
    sky.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 260, easing: 'ease-in', fill: 'forwards' });
    await moon.animate([{ transform: place(size, mid.x, mid.y, mid.r, 6) }, { transform: place(size, target.x, target.y, target.r, 0) }], {
      duration: 760,
      easing: 'cubic-bezier(.3,.9,.3,1)',
      fill: 'forwards',
    }).finished;
    await moon.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished;
  } finally {
    root.remove();
  }
}

// ---------------------------------------------------------------------------------------------
// After signing in: the moon flies like a superhero across the night sky, cape streaming, and
// lands in the top-right corner of the Dashboard's sky. In the light theme the sky turns to day
// on the way and the moon becomes the sun. The Dashboard's items appear once it has landed.
// ---------------------------------------------------------------------------------------------

const CAPE_SVG = `
<svg viewBox="-120 0 240 130" width="200%" height="100%" overflow="visible" style="position:absolute;left:-100%;top:0" aria-hidden="true">
  <g class="mf-cape" style="transform-origin:48px 34px">
    <path d="M50 30 C14 26 -40 40 -96 70 C-62 72 -52 88 -86 112 C-34 106 8 98 52 96 Z" fill="#ef4444"/>
    <path d="M50 30 C20 34 -20 52 -58 80 C-30 80 0 82 52 86 Z" fill="#b91c1c" opacity=".55"/>
  </g>
</svg>`;

const SUN_SVG = `
<svg viewBox="0 0 120 130" width="100%" height="100%" overflow="visible" aria-hidden="true">
  <circle cx="60" cy="66" r="50" fill="#FCD34D"/>
  ${Array.from({ length: 12 }, (_, i) => `<path d="M60 -4 L66 10 L54 10 Z" fill="#FBBF24" transform="rotate(${i * 30} 60 66)"/>`).join('')}
  <circle cx="60" cy="66" r="44" fill="#FDE047"/>
  <circle cx="40" cy="78" r="7" fill="#FB923C" opacity=".4"/><circle cx="80" cy="78" r="7" fill="#FB923C" opacity=".4"/>
  <ellipse cx="47" cy="62" rx="4.5" ry="6" fill="#3B2A20"/><ellipse cx="73" cy="62" rx="4.5" ry="6" fill="#3B2A20"/>
  <path d="M48 80 Q60 92 72 80" stroke="#3B2A20" stroke-width="3.5" fill="none" stroke-linecap="round"/>
</svg>`;

function speedLines(count: number) {
  let html = '';
  for (let i = 0; i < count; i++) {
    const top = 8 + ((i * 47) % 84);
    const w = 60 + ((i * 29) % 140);
    const delay = (i * 83) % 600;
    html += `<i style="position:absolute;left:100%;top:${top}%;width:${w}px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75));animation:mf-speed .55s linear ${delay}ms infinite"></i>`;
  }
  return html;
}

/** Centre and radius of the Dashboard's sky moon/sun, once it is on screen. */
async function findSkyBody(): Promise<{ x: number; y: number; r: number } | null> {
  for (let i = 0; i < 15; i++) {
    // From the box, not the drawn disc: the disc bobs up and down.
    for (const el of Array.from(document.querySelectorAll('[data-sky-body]'))) {
      const b = el.getBoundingClientRect();
      if (b.width > 0) return { x: b.left + b.width * (CIRCLE.cx / VB_W), y: b.top + b.width * (CIRCLE.cy / VB_W), r: b.width * (CIRCLE.r / VB_W) };
    }
    await wait(40);
  }
  return null;
}

export async function flyToDashboard(opts: {
  from: { x: number; y: number; size: number } | null;
  dark: boolean;
  caption: string;
  onSwitch: () => void;
}) {
  const size = 120;
  const H0 = size * (VB_H / VB_W);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;inset:0;z-index:95;pointer-events:none;overflow:hidden';
  root.innerHTML = `
    <style>
      @keyframes mf-speed{from{transform:translateX(0)}to{transform:translateX(-${Math.round(W * 1.4)}px)}}
      @keyframes mf-flap{0%,100%{transform:skewY(0deg) scaleY(1)}50%{transform:skewY(-7deg) scaleY(.92)}}
      .mf-cape{animation:mf-flap .32s ease-in-out infinite}
    </style>
    <div class="mf-night" style="position:absolute;inset:0;opacity:0;background:linear-gradient(180deg,#0a0e28 0%,#141a45 45%,#251f55 78%,#3a2a63 100%)">
      <div class="mf-stars" style="position:absolute;top:0;bottom:0;left:0;width:200%">${stars(120)}</div>
    </div>
    <div class="mf-day" style="position:absolute;inset:0;opacity:0;background:linear-gradient(180deg,#7dd3fc 0%,#bae6fd 55%,#fef3c7 100%)"></div>
    <div class="mf-lines" style="position:absolute;inset:0;opacity:0">${speedLines(26)}</div>
    <div class="mf-hero" style="position:absolute;left:0;top:0;width:${size}px;height:${H0}px;transform-origin:0 0">
      <div class="mf-capewrap" style="position:absolute;inset:0;opacity:0">${CAPE_SVG}</div>
      <div class="mf-moonface" style="position:absolute;inset:0;filter:drop-shadow(0 0 22px rgba(253,230,138,.6))">${MOON_SVG}</div>
      <div class="mf-sunface" style="position:absolute;inset:0;opacity:0;filter:drop-shadow(0 0 26px rgba(251,191,36,.7))">${SUN_SVG}</div>
    </div>
    <p role="status" class="mf-caption" style="position:absolute;left:0;right:0;bottom:12%;margin:0;text-align:center;opacity:0;font:800 clamp(20px,3vw,30px) Montserrat,Inter,sans-serif;color:#fff;text-shadow:0 4px 20px rgba(0,0,0,.45)"></p>`;
  (root.querySelector('.mf-caption') as HTMLElement).textContent = opts.caption;
  document.body.appendChild(root);
  const $ = (s: string) => root.querySelector(s) as HTMLElement;
  const night = $('.mf-night');
  const day = $('.mf-day');
  const field = $('.mf-stars');
  const lines = $('.mf-lines');
  const hero = $('.mf-hero');
  const cape = $('.mf-capewrap');
  const moonFace = $('.mf-moonface');
  const sunFace = $('.mf-sunface');
  const caption = $('.mf-caption');

  // The moon leaves its seat in the sign-in window.
  const seat = document.querySelector('.aw-moon') as SVGGElement | null;
  if (seat) seat.style.visibility = 'hidden';

  const awake = $('.mf-moonface .mf-awake');
  const sleepy = $('.mf-moonface .mf-sleepy');
  const r = Math.min(W, H) * 0.085;
  const start = opts.from ? { x: opts.from.x, y: opts.from.y, r: opts.from.size / 2 } : { x: W * 0.3, y: H * 0.3, r: r * 0.6 };
  const launch = { x: W * 0.16, y: H * 0.52 };

  // The Dashboard mounts with only its sky showing; its items come in after the landing.
  const html = document.documentElement;
  html.classList.add('lt-arriving');
  const reveal = () => {
    html.classList.remove('lt-arriving');
    html.classList.add('lt-reveal');
    setTimeout(() => html.classList.remove('lt-reveal'), 1400);
  };

  try {
    // Phase A: lift off from the window and wind up on the left of the screen.
    night.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out', fill: 'forwards' });
    caption.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 250, fill: 'forwards' });
    await hero.animate(
      [
        { transform: place(size, start.x, start.y, start.r, 0) },
        { transform: place(size, start.x, start.y + 10, start.r * 0.95, 0), offset: 0.15 },
        { transform: place(size, (start.x + launch.x) / 2, Math.min(start.y, launch.y) - 40, (start.r + r) / 2, -8), offset: 0.6 },
        { transform: place(size, launch.x, launch.y, r, 4) },
      ],
      { duration: 760, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }
    ).finished;

    // Swap to the Dashboard under the sky; its items stay hidden until the landing.
    opts.onSwitch();
    await nextFrame();

    // Phase B: the superhero dash to the right, cape streaming, stars and speed lines rushing past.
    const dash = 1500;
    cape.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'forwards' });
    lines.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: dash, fill: 'forwards' });
    field.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-45%)' }], { duration: dash + 400, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
    if (!opts.dark) {
      // Night turns to day on the way; the moon becomes the sun.
      day.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: dash * 0.35, fill: 'forwards' });
      moonFace.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: dash * 0.45, fill: 'forwards' });
      sunFace.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: dash * 0.45, fill: 'forwards' });
    }
    await hero.animate(
      [
        { transform: place(size, launch.x, launch.y, r, 4) },
        { transform: place(size, W * 0.42, H * 0.46, r * 1.05, -6), offset: 0.5 },
        { transform: place(size, W * 0.66, H * 0.34, r, -10) },
      ],
      { duration: dash * 0.6, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' }
    ).finished;
    // Measured only now, once the Dashboard has settled, so the flyer lands exactly on its moon.
    const target = (await findSkyBody()) ?? { x: W * 0.9, y: H * 0.16, r: r * 0.55 };
    await hero.animate(
      [
        { transform: place(size, W * 0.66, H * 0.34, r, -10) },
        { transform: place(size, target.x + 26, target.y - 14, target.r * 1.08, -4), offset: 0.65 },
        { transform: place(size, target.x, target.y, target.r, 0) },
      ],
      { duration: dash * 0.4, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'forwards' }
    ).finished;

    // Phase C: landed. It dozes off, the cape tucks away and the sky melts into the Dashboard's own.
    awake.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    sleepy.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'forwards' });
    cape.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    caption.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    night.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
    day.animate([{ opacity: day.getAnimations().length ? 1 : 0 }, { opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
    await wait(380);
    // The real sky moon/sun is right under the flyer now: hand over to it, then bring the items in.
    document.querySelectorAll<HTMLElement>('[data-sky-body]').forEach((el) => el.classList.add('lt-landed'));
    // Items come in while the flyer still sits on top, so the moon never blinks out.
    reveal();
    await wait(650);
    await hero.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished;
  } finally {
    root.remove();
    if (html.classList.contains('lt-arriving')) reveal();
  }
}
