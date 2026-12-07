/* AIGAMERIA — the hub.

   One screen: a fixed search bar over the 3D stage, a glass analysis panel and
   four display-only nav nodes (they open no page). Typing filters nothing and
   moves nothing; submitting a title, or clearing it, is what changes the world. */

import { Engine } from './engine.js';
import { createSocialPage } from './social.js';
import { THEME_META, matchGame, BRIEFS, briefFor } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const params = new URLSearchParams(location.search);
if (params.get('embed')) document.documentElement.classList.add('embed');

/* ?debug=1 prints errors and stage events on screen (there is no console on a phone). */
const dbg = params.get('debug') ? Object.assign(document.createElement('pre'), { id: 'dbg' }) : null;
if (dbg) {
  dbg.style.cssText = 'position:fixed;left:6px;right:6px;top:280px;z-index:200;margin:0;padding:8px;font:11px/1.35 ui-monospace,Menlo,monospace;color:#9ff;background:rgba(0,0,0,.8);white-space:pre-wrap;max-height:36vh;overflow:auto;pointer-events:none';
  document.body.appendChild(dbg);
}
const log = (m) => { if (dbg) dbg.textContent += m + '\n'; };
addEventListener('error', (e) => log('ERR ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
addEventListener('unhandledrejection', (e) => log('REJ ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
window.__log = log;

const state = {
  q: '',
  base: THEME_META[params.get('theme')] ? params.get('theme') : 'tactical',
  theme: null,
  custom: null,
  brief: null,
  note: '',
  /* The social page's own view state, kept across re-renders. */
  social: {
    mode: 'feed', q: '', sort: 'latest', status: 'any', onlyGame: false,
    votes: {}, myVote: {}, following: new Set(), accepted: new Set(), declined: new Set(),
    joinedClubs: new Set(['c1']), posts: [], replyTo: null, compose: false,
  },
};

const panel = $('#panel'), body = $('#panelBody'), input = $('#q'), clearBtn = $('#clear'), form = $('#searchForm');
const root = document.documentElement;

/* ---------- search routing: alias + fuzzy game match ---------- */
function compute(q) {
  const text = q.trim();
  if (!text) return { theme: state.base, note: '', miss: false };
  const hit = matchGame(text);
  if (hit) return { theme: hit, note: THEME_META[hit].name, miss: false };
  /* A miss never drags the stage to a game that was not asked for. */
  return { theme: state.theme || state.base, note: `No match for "${text}"`, miss: true };
}

/* ---------- stage ---------- */
function stageStatus(s) {
  log('STAGE ' + s.state + ' ' + (s.name || '') + (s.message ? ' :: ' + s.message : ''));
  root.classList.toggle('stage-link', s.state === 'loading');
}

const engine = (() => {
  try { return new Engine($('#scene'), { onStatus: stageStatus }); }
  catch (e) { root.classList.add('no-gl'); log('ENGINE ' + e.message); return null; }
})();

/* The social page, mounted once; `?tab=social` opens it straight away. */
const socialPage = createSocialPage({
  get state() { return state; },
  get theme() { return state.theme || state.base; },
  toast,
  openGame: (name) => runSearch(name, true),
  onClosed: () => renderPanel(false),
});

function applyTheme(id) {
  const m = THEME_META[id] || THEME_META.tactical;
  root.dataset.theme = m.id;
  root.style.setProperty('--accent', m.accent);
  root.style.setProperty('--accent-2', m.accent2);
  $('#envName').textContent = m.name;
}

function setTheme(id) {
  if (id === state.theme && booted && !state.custom) return;
  state.custom = null;
  state.brief = null;
  state.theme = id;
  applyTheme(id);
  if (engine) engine.setTheme(id, THEME_META[id].name).then((ok) => {
    if (!ok) root.classList.add('stage-down');
    else root.classList.remove('stage-down');
  });
  doneBoot();
}

/* A title the catalogue does not know still gets a world: the stage derives its
   family from the words and shows it, while the panel keeps the catalogue read. */
function setCustomWorld(title) {
  const text = String(title || '').trim();
  if (!engine || text.length < 2) return;
  if (state.custom === text) return;
  state.custom = text;
  state.brief = briefFor(text);
  state.note = '';
  $('#envName').textContent = text;
  engine.setCustom(text).then((ok) => {
    if (!ok) root.classList.add('stage-down');
    else root.classList.remove('stage-down');
  });
  doneBoot();
}

let booted = false;
function doneBoot() { if (booted) return; booted = true; setTimeout(() => $('#boot').classList.add('is-done'), 250); }
setTimeout(doneBoot, 9000); // never trap the user behind the loader

/* ---------- rendering ---------- */
function renderHome() {
  const b = state.brief || BRIEFS[state.theme || state.base];
  $('#panelTitle').textContent = b.title;
  $('#panelNote').textContent = state.note;
  body.replaceChildren();
  body.appendChild(el('p', 't-body stag', b.body));
  const mt = el('div', 'metrics stag');
  b.metrics.forEach((m) => {
    const d = el('div', 'metric stag');
    d.append(el('div', 't-data', m.v), el('div', 't-small', m.l));
    mt.appendChild(d);
  });
  body.appendChild(mt);
}

function renderPanel(animate = true) {
  const keep = body.scrollTop;
  renderHome();
  $$('.stag', body).forEach((n, i) => n.style.setProperty('--i', Math.min(i, 3)));
  if (animate) { panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap'); }
  else body.scrollTop = keep;
}

/* ---------- social ---------- */
/* A glass toast on the hub, so a social action always answers. */
let toastT;
function toast(message) {
  let t = $('#toast');
  if (!t) {
    t = el('div', 'toast glass glass--thick');
    t.id = 'toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.textContent = message;
  t.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('is-on'), 1900);
}

/* ---------- search ---------- */
function applyQuery(q) {
  const before = state.theme;
  const r = compute(q);
  state.q = q;
  state.note = r.note;
  clearBtn.hidden = !input.value;
  if (r.miss) {
    if (q.trim()) setCustomWorld(q);
  } else {
    setTheme(r.theme);
  }
  renderPanel(r.miss || r.theme !== before);
}

let timer;
input.addEventListener('input', () => {
  clearBtn.hidden = !input.value;
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(timer);
  if (!input.value.trim()) { input.blur(); return; }
  applyQuery(input.value);
  input.blur();
});
clearBtn.addEventListener('click', () => {
  input.value = '';
  clearTimeout(timer);
  applyQuery('');
  input.focus();
});

/* ---------- nodes and panel fold ---------- */
/* SOCIAL opens the social page; the other three nodes open nothing. */
$$('.node').forEach((n) => n.addEventListener('click', () => {
  if (n.dataset.tab === 'social') socialPage.open();
}));
function setFold() {
  const min = panel.classList.contains('is-min');
  $('#fold').setAttribute('aria-expanded', String(!min));
  $('#fold').setAttribute('aria-label', min ? 'Expand panel' : 'Collapse panel');
}
$('#fold').addEventListener('click', () => { panel.classList.toggle('is-min'); setFold(); });

/* ---------- start ---------- */
const q0 = params.get('q') || '';
if (q0) input.value = q0;
clearBtn.hidden = !input.value;
{
  const r = compute(q0);
  state.q = q0;
  state.note = r.note;
  setTheme(r.theme);
  renderPanel(false);
  if (state.tab === 'social') socialPage.open();
}
