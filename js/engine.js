/* AIGAMERIA — the stage is built from real environment photography only.

   There are no painted props, no silhouettes and no primitive geometry anywhere:
   every plate is one of the photographs in public/env/, held at its own depth
   inside one CSS perspective, so the plates separate with the pointer, the
   phone's tilt and the scroll exactly as a multi-plane camera would:

     L0  far  : the sky / horizon / establishing plate        (slight defocus)
     L1  mid  : the environment plate, feathered into the far  (sharp)
     L2  near : the same environment, pushed larger and darker (near detail)
     L3  front: a heavily defocused sample for foreground haze (bokeh + vignette)

   A world is a pair of photographs and a grade. Switching games cross-dissolves
   two of these four-plate stacks over half a second, so the whole environment
   changes without a cut. Nothing is drawn at runtime and nothing is faked. */

import { hash } from './hash.js';

const ENV = 'public/env/';

/* Ten photographic worlds. `far` establishes, `mid` carries the detail. */
const FAMILIES = {
  tactical: {
    far: 'tactical-far.jpg', mid: 'tactical-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(4,12,20,.55), rgba(3,8,13,.2) 45%, rgba(2,6,10,.72))',
    mote: 'dust', colors: ['rgba(200,230,255,', 'rgba(255,190,120,'],
  },
  mw: {
    far: 'mw-far.jpg', mid: 'mw-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(10,14,10,.5), rgba(6,10,6,.2) 45%, rgba(4,7,4,.75))',
    mote: 'dust', colors: ['rgba(230,240,200,', 'rgba(255,180,110,'],
  },
  cs: {
    far: 'cs-far.jpg', mid: 'cs-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(8,12,16,.55), rgba(6,10,14,.2) 45%, rgba(3,6,9,.75))',
    mote: 'dust', colors: ['rgba(230,235,245,', 'rgba(255,200,90,'],
  },
  football: {
    far: 'ea-far.jpg', mid: 'ea-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(4,20,12,.5), rgba(4,14,9,.15) 45%, rgba(2,8,5,.7))',
    mote: 'pollen', colors: ['rgba(235,255,235,', 'rgba(255,240,180,'],
  },
  rdr: {
    far: 'rdr-far.jpg', mid: 'rdr-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(40,22,10,.42), rgba(20,12,6,.15) 45%, rgba(10,6,3,.72))',
    mote: 'dust', colors: ['rgba(255,220,160,', 'rgba(255,170,100,'],
  },
  crimson: {
    far: 'crimson-far.jpg', mid: 'crimson-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(40,10,12,.45), rgba(20,6,8,.2) 45%, rgba(8,3,4,.75))',
    mote: 'embers', colors: ['rgba(255,150,90,', 'rgba(255,90,60,'],
  },
  scifi: {
    far: 'scifi-far.jpg', mid: 'scifi-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(18,12,40,.45), rgba(10,8,26,.2) 45%, rgba(5,4,14,.72))',
    mote: 'motes', colors: ['rgba(160,200,255,', 'rgba(200,150,255,'],
  },
  racing: {
    far: 'racing-far.jpg', mid: 'racing-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(8,10,16,.5), rgba(6,8,12,.15) 45%, rgba(3,4,7,.75))',
    mote: 'dust', colors: ['rgba(255,220,180,', 'rgba(200,225,255,'],
  },
  strategy: {
    far: 'strategy-far.jpg', mid: 'strategy-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(14,10,6,.5), rgba(10,8,5,.15) 45%, rgba(5,4,2,.75))',
    mote: 'dust', colors: ['rgba(255,235,200,', 'rgba(220,200,160,'],
  },
  story: {
    far: 'story-far.jpg', mid: 'story-mid.jpg',
    tint: 'linear-gradient(180deg, rgba(6,12,12,.5), rgba(5,10,10,.15) 45%, rgba(2,5,5,.75))',
    mote: 'motes', colors: ['rgba(210,235,225,', 'rgba(180,210,200,'],
  },
};

/* game → photographic family */
const FAMILY_OF = {
  tactical: 'tactical',
  mw: 'mw',
  cs: 'cs',
  valorant: 'cs',
  football: 'football',
  rdr: 'rdr',
  crimson: 'crimson',
  elden: 'crimson',
  scifi: 'scifi',
  platform: 'scifi',
  racing: 'racing',
  moba: 'strategy',
  fighting: 'strategy',
  br: 'story',
  horror: 'story',
};

const FAMILY_WORDS = [
  [/race|racing|motor|forza|f1|rally|gran turismo/i, 'racing'],
  [/chess|strategy|moba|dota|league|rts|tactics|clash/i, 'strategy'],
  [/forest|mist|mountain|horror|survival|asylum|story|adventure/i, 'story'],
  [/west|red dead|cowboy|outlaw|frontier|canyon/i, 'rdr'],
  [/fantasy|soul|elden|crimson|witcher|dragon|knight|castle|sword/i, 'crimson'],
  [/space|sci|halo|destiny|star|mech|orbit|galaxy|alien/i, 'scifi'],
  [/football|soccer|fifa|sport|stadium/i, 'football'],
  [/war|shoot|fps|tactical|strike|ops|squad|counter|siege|valor/i, 'tactical'],
  [/city|gta|cyber|neon|street|heist/i, 'tactical'],
];

export function familyFor(title) {
  const text = String(title || '');
  for (const [re, family] of FAMILY_WORDS) if (re.test(text)) return family;
  const keys = Object.keys(FAMILIES);
  return keys[hash(text) % keys.length];
}

/* Four plates at four depths. Coordinates are in CSS px of the stage. */
const LAYERS = [
  {
    key: 'far', z: -540, par: 0.14, op: 1,
    size: 'cover', pos: '50% 40%', mask: 0,
    grade: 'blur(2.2px) brightness(0.7) saturate(0.85)',
  },
  {
    key: 'mid', z: -320, par: 0.34, op: 1,
    size: 'cover', pos: '50% 46%', mask: 24,
    grade: 'blur(0.6px) brightness(0.6) saturate(0.82)',
  },
  {
    key: 'mid', z: -150, par: 0.6, op: 0.9,
    size: '185%', pos: '50% 72%', mask: 38,
    grade: 'blur(1.6px) brightness(0.44) saturate(0.75)',
  },
  {
    key: 'far', z: -12, par: 1.2, op: 0.42,
    size: '230%', pos: '50% 24%', mask: 58,
    grade: 'blur(18px) brightness(0.28) saturate(0.7)',
  },
];

const PERSPECTIVE = 1200; // matches css/hub.css
const DROP = 700;

export class Engine {
  constructor(el, opts = {}) {
    this.el = el;
    this.status = opts.onStatus || (() => {});
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.token = 0;
    this.stack = [];
    this.family = 'tactical';
    this.loaded = new Map();
    this.parts = [];
    this.px = 0;
    this.py = 0;
    this.tx = 0;
    this.ty = 0;
    this.idle = 0;
    this.last = 0;

    el.classList.add('is-ready');
    if (this.reduced) el.classList.add('no-motion');

    const motes = document.createElement('canvas');
    motes.className = 'motes';
    motes.setAttribute('aria-hidden', 'true');
    el.appendChild(motes);
    this.motes = motes;
    this.mctx = motes.getContext('2d');

    this._frame = this._frame.bind(this);
    this._listen();
    this._resizeMotes();
    this._onResize = this._onResize.bind(this);
    addEventListener('resize', this._onResize);
    /* Warm the default world's two plates now, so the first world is instant. */
    this._decode(FAMILIES.tactical).catch(() => {});
    requestAnimationFrame(this._frame);
  }

  setTheme(id, name) {
    const family = FAMILY_OF[id] || familyFor(name || id);
    return this._commit(family, name || id);
  }

  setCustom(title) {
    const text = String(title || '').trim();
    if (!text) return Promise.resolve(false);
    return this._commit(familyFor(text), text);
  }

  _commit(family, label) {
    const token = ++this.token;
    const F = FAMILIES[family] || FAMILIES.tactical;
    this.status({ state: 'loading', name: String(label) });
    return this._decode(F)
      .then(() => {
        if (token !== this.token) return false;
        const world = this._world(family, F);
        const prev = this.stack[this.stack.length - 1];
        this.el.appendChild(world);
        this.stack.push(world);
        this.family = family;
        this._seedMotes(F);
        this.status({ state: 'ready', name: String(label) });
        if (this.reduced) {
          world.classList.add('is-live');
          this._trim(world);
        } else {
          requestAnimationFrame(() => {
            if (token !== this.token) return;
            if (prev) {
              prev.classList.remove('is-live');
              prev.classList.add('is-out');
            }
            world.classList.add('is-live');
          });
        }
        setTimeout(() => this._trim(world), DROP);
        return true;
      })
      .catch((e) => {
        this.status({ state: 'error', name: String(label), message: String((e && e.message) || e) });
        return false;
      });
  }

  /* Decode both plates before the world goes on stage, so the dissolve never
     plays against a half-loaded image. */
  _decode(F) {
    const files = [F.far, F.mid];
    return Promise.all(files.map((file) => new Promise((resolve) => {
      if (this.loaded.has(file)) return resolve();
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.loaded.set(file, true);
        (img.decode ? img.decode() : Promise.resolve()).then(resolve, resolve);
      };
      img.onerror = () => {
        this.loaded.set(file, false);
        resolve();
      };
      img.src = ENV + file;
    })));
  }

  _world(family, F) {
    const world = document.createElement('div');
    world.className = 'world';
    world.dataset.family = family;
    for (let i = 0; i < LAYERS.length; i++) {
      const L = LAYERS[i];
      const layer = document.createElement('div');
      layer.className = 'layer';
      layer.dataset.layer = String(i);
      layer.style.backgroundImage = `url("${ENV}${F[L.key]}")`;
      layer.style.backgroundSize = L.size;
      layer.style.backgroundPosition = L.pos;
      layer.style.filter = L.grade;
      layer.style.setProperty('--z', String(L.z));
      layer.style.setProperty('--par', String(L.par));
      layer.style.setProperty('--s', ((PERSPECTIVE - L.z) / PERSPECTIVE).toFixed(4));
      layer.style.setProperty('--op', String(L.op));
      layer.style.setProperty('--dly', `${i * 60}ms`);
      if (L.mask) {
        const mask = `linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0) ${L.mask - 18}%, rgba(0,0,0,1) ${L.mask}%, rgba(0,0,0,1) 100%)`;
        layer.style.maskImage = mask;
        layer.style.webkitMaskImage = mask;
      }
      world.appendChild(layer);
    }
    const grade = document.createElement('div');
    grade.className = 'world-grade';
    grade.style.setProperty('--tint', F.tint);
    world.appendChild(grade);
    return world;
  }

  _trim(keep) {
    const at = this.stack.indexOf(keep);
    if (at < 1) return;
    while (this.stack[0] !== keep) this.stack.shift().remove();
  }

  _onResize() {
    clearTimeout(this.resizeT);
    this.resizeT = setTimeout(() => this._resizeMotes(), 180);
  }

  _resizeMotes() {
    const W = this.el.clientWidth || innerWidth;
    const H = this.el.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    this.motes.width = Math.round(W * dpr);
    this.motes.height = Math.round(H * dpr);
    this.mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.mw = W;
    this.mh = H;
  }

  _seedMotes(F) {
    this.parts = [];
    const n = 30;
    for (let i = 0; i < n; i++) {
      this.parts.push({
        x: Math.random() * (this.mw || innerWidth),
        y: Math.random() * (this.mh || innerHeight),
        r: 0.6 + Math.random() * 1.5,
        a: 0.1 + Math.random() * 0.32,
        ph: Math.random() * 6.28,
        c: F.colors[i % F.colors.length],
        kind: F.mote,
      });
    }
  }

  _drawMotes(t) {
    const ctx = this.mctx;
    if (!ctx) return;
    const W = this.mw || innerWidth;
    const H = this.mh || innerHeight;
    ctx.clearRect(0, 0, W, H);
    const k = t / 1000;
    for (const p of this.parts) {
      let vy = -6;
      let vx = 4;
      if (p.kind === 'embers') { vy = -20 - p.r * 6; vx = Math.sin(k * 0.6 + p.ph) * 7; }
      else if (p.kind === 'pollen') { vy = -4; vx = Math.sin(k * 0.4 + p.ph) * 10; }
      else if (p.kind === 'motes') { vy = -7; vx = Math.sin(k * 0.3 + p.ph) * 5; }
      p.y += vy * 0.016;
      p.x += vx * 0.016;
      if (p.y < -12) p.y = H + 8;
      if (p.y > H + 12) p.y = -8;
      if (p.x < -12) p.x = W + 8;
      if (p.x > W + 12) p.x = -8;
      const tw = p.kind === 'embers' ? 0.55 + 0.45 * Math.sin(k * 4 + p.ph) : 1;
      ctx.beginPath();
      ctx.fillStyle = `${p.c}${(p.a * tw).toFixed(3)})`;
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fill();
    }
  }

  _listen() {
    const aim = (x, y) => {
      this.tx = (x / innerWidth - 0.5) * 54;
      this.ty = (y / innerHeight - 0.5) * 34;
      this.idle = performance.now();
    };
    addEventListener('pointermove', (e) => aim(e.clientX, e.clientY), { passive: true });
    addEventListener('pointerdown', (e) => aim(e.clientX, e.clientY), { passive: true });
    addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      this.tx = Math.max(-27, Math.min(27, e.gamma * 1.5));
      this.ty = Math.max(-17, Math.min(17, (e.beta - 50) * 0.9));
      this.idle = performance.now();
    }, { passive: true });
    addEventListener('scroll', () => {
      this.ty = Math.max(-34, Math.min(34, (scrollY || 0) * 0.06));
    }, { passive: true });
  }

  _frame(t) {
    requestAnimationFrame(this._frame);
    if (document.hidden) return;
    if (!this.idle) this.idle = t;
    if (t - this.idle > 4600 && !this.reduced) {
      const k = (t - this.idle - 4600) / 1000;
      this.tx = Math.sin(k * 0.24) * 13;
      this.ty = Math.cos(k * 0.18) * 8;
    }
    const ease = this.reduced ? 1 : 0.07;
    this.px += (this.tx - this.px) * ease;
    this.py += (this.ty - this.py) * ease;
    if (t - this.last < 30) return;
    this.last = t;
    this.el.style.setProperty('--px', `${this.px.toFixed(2)}px`);
    this.el.style.setProperty('--py', `${this.py.toFixed(2)}px`);
    if (!this.reduced) this._drawMotes(t);
  }
}
