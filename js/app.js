/* AIGAMERIA — the hub, laid out like the Petros Connection social app.

   A side rail (Home, Discover, Feed, Notifications, Profile and your clubs), a
   top bar with the live state, and one main column. The photographic stage
   runs behind everything and changes when a world is picked from the Discover
   artwork rail or a search. */

import { Engine } from './engine.js';
import { renderSocial, artTile } from './social.js';
import { THEME_META, matchGame, BRIEFS, briefFor, SOCIAL, PROFILE, NOTIFICATIONS } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function icon(name, cls = 'ic ic--sm') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#' + name);
  svg.appendChild(use);
  return svg;
}

const params = new URLSearchParams(location.search);
if (params.get('embed')) document.documentElement.classList.add('embed');

/* ?debug=1 prints errors and stage events on screen (there is no console on a phone). */
const dbg = params.get('debug') ? Object.assign(document.createElement('pre'), { id: 'dbg' }) : null;
if (dbg) {
  dbg.style.cssText = 'position:fixed;left:6px;right:6px;top:80px;z-index:200;margin:0;padding:8px;font:11px/1.35 ui-monospace,Menlo,monospace;color:#9ff;background:rgba(0,0,0,.8);white-space:pre-wrap;max-height:36vh;overflow:auto;pointer-events:none';
  document.body.appendChild(dbg);
}
const log = (m) => { if (dbg) dbg.textContent += m + '\n'; };
addEventListener('error', (e) => log('ERR ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
addEventListener('unhandledrejection', (e) => log('REJ ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
window.__log = log;

const VIEWS = ['home', 'discover', 'feed', 'notifications', 'profile'];
const EYEBROW = {
  home: 'Command',
  discover: 'Squads',
  feed: 'Feed',
  notifications: 'Alerts',
  profile: 'Profile',
};

const state = {
  view: VIEWS.includes(params.get('view')) ? params.get('view') : 'home',
  q: '',
  base: THEME_META[params.get('theme')] ? params.get('theme') : 'tactical',
  theme: null,
  custom: null,
  brief: null,
  note: '',
  sound: true,
  clubs: new Set(SOCIAL.clubs.map((c) => c.id)),
  read: new Set(),
  social: {
    mode: 'feed', q: '', sort: 'latest', status: 'any', onlyGame: false,
    votes: {}, myVote: {}, following: new Set(), accepted: new Set(), declined: new Set(),
    joinedClubs: new Set(['c1']), posts: [], replyTo: null, compose: false,
  },
};

const viewEl = $('#view');
const shell = $('.shell');
const menuBtn = $('#menuBtn');
const modal = $('#modal');

/* ---------- stage ---------- */
function stageStatus(s) {
  log('STAGE ' + s.state + ' ' + (s.name || '') + (s.message ? ' :: ' + s.message : ''));
  document.documentElement.classList.toggle('stage-link', s.state === 'loading');
}

const engine = (() => {
  try { return new Engine($('#scene'), { onStatus: stageStatus }); }
  catch (e) { log('ENGINE ' + e.message); return null; }
})();

function applyTheme(id) {
  const m = THEME_META[id] || THEME_META.tactical;
  document.documentElement.dataset.theme = m.id;
  document.documentElement.style.setProperty('--accent', m.accent);
  document.documentElement.style.setProperty('--accent-2', m.accent2);
}

function setTheme(id) {
  if (id === state.theme && booted && !state.custom) return;
  state.custom = null;
  state.brief = null;
  state.theme = id;
  applyTheme(id);
  if (engine) engine.setTheme(id, THEME_META[id].name).then((ok) => {
    if (!ok) document.documentElement.classList.add('stage-down');
    else document.documentElement.classList.remove('stage-down');
  });
  doneBoot();
}

/* A title the catalogue does not know still gets a world, derived from its words. */
function setCustomWorld(title) {
  const text = String(title || '').trim();
  if (!engine || text.length < 2) return;
  if (state.custom === text) return;
  state.custom = text;
  state.brief = briefFor(text);
  state.note = '';
  engine.setCustom(text).then((ok) => {
    if (!ok) document.documentElement.classList.add('stage-down');
    else document.documentElement.classList.remove('stage-down');
  });
  doneBoot();
}

let booted = false;
function doneBoot() { if (booted) return; booted = true; setTimeout(() => $('#boot').classList.add('is-done'), 250); }
setTimeout(doneBoot, 9000); // never trap the user behind the loader

function compute(q) {
  const text = q.trim();
  if (!text) return { theme: state.base, note: '', miss: false };
  const hit = matchGame(text);
  if (hit) return { theme: hit, note: THEME_META[hit].name, miss: false };
  return { theme: state.theme || state.base, note: `No match for "${text}"`, miss: true };
}

function applyQuery(q) {
  const before = state.theme;
  const r = compute(q);
  state.q = q;
  state.note = r.note;
  if (r.miss) { if (q.trim()) setCustomWorld(q); }
  else setTheme(r.theme);
  if (r.miss || r.theme !== before) render();
}

/* ---------- drawer, top bar and sound ---------- */
function openDrawer() {
  shell.classList.add('is-open');
  menuBtn.setAttribute('aria-expanded', 'true');
  $('#drawerScrim').hidden = false;
}
function closeDrawer() {
  shell.classList.remove('is-open');
  menuBtn.setAttribute('aria-expanded', 'false');
  $('#drawerScrim').hidden = true;
}
menuBtn.addEventListener('click', () => {
  shell.classList.contains('is-open') ? closeDrawer() : openDrawer();
});
$('#drawerScrim').addEventListener('click', closeDrawer);
$('#sideClose').addEventListener('click', closeDrawer);
$$('.side-node').forEach((n) => n.addEventListener('click', () => setView(n.dataset.view)));
$('#profileBtn').addEventListener('click', () => setView('profile'));

$('#soundBtn').addEventListener('click', () => {
  state.sound = !state.sound;
  const b = $('#soundBtn');
  b.setAttribute('aria-pressed', String(state.sound));
  b.setAttribute('aria-label', state.sound ? 'Mute sounds' : 'Unmute sounds');
  b.classList.toggle('is-off', !state.sound);
  b.querySelector('use').setAttribute('href', state.sound ? '#i-sound' : '#i-mute');
  toast(state.sound ? 'Sounds on' : 'Sounds muted');
});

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

/* ---------- modal: player profile, invite and share ---------- */
let lastFocus = null;
function openModal(title, content) {
  const card = $('#modalCard');
  card.replaceChildren();
  const head = el('div', 'modal-head');
  head.appendChild(el('h2', 'modal-title', title));
  head.id = 'modalTitle';
  const close = el('button', 'modal-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.appendChild(icon('i-x'));
  head.appendChild(close);
  card.append(head, content);
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add('is-on'));
  lastFocus = document.activeElement;
  close.focus({ preventScroll: true });
  close.onclick = closeModal;
  $('#modalScrim').onclick = closeModal;
}

function closeModal() {
  modal.classList.remove('is-on');
  const done = () => { modal.hidden = true; };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
  else setTimeout(done, 220);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) { e.preventDefault(); closeModal(); }
});

function personCard(p) {
  const body = el('div', 'modal-body');
  const top = el('div', 'profile-top');
  const face = el('span', 'profile-face', p.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase());
  face.style.setProperty('--av', (THEME_META[p.theme] || THEME_META.tactical).accent);
  const who = el('div');
  who.appendChild(el('h3', 'card-title', '@' + p.handle));
  who.appendChild(el('p', 'page-sub', `${p.name} · ${THEME_META[p.theme].name}`));
  who.appendChild(el('p', 'profile-meta', `${p.role} · ${p.region} · ${p.vibe}`));
  top.append(face, who);
  body.appendChild(top);

  const line = el('div', 'soc-meta');
  const dot = el('i', 'soc-dot');
  dot.dataset.state = p.status;
  line.append(dot, p.status === 'in-game' ? 'Live now' : { online: 'Online', away: 'Away', offline: 'Offline' }[p.status], ' · ' + p.region);
  body.appendChild(line);

  const acts = el('div', 'modal-acts');
  const followed = state.social.following.has(p.handle);
  const add = el('button', 'btn ' + (followed ? 'btn--ghost' : 'btn--primary'), followed ? 'Following' : 'Add friend');
  add.type = 'button';
  add.onclick = () => { followed ? state.social.following.delete(p.handle) : state.social.following.add(p.handle); closeModal(); render(); toast(followed ? 'Removed @' + p.handle : 'Request sent to @' + p.handle); };
  const msg = el('button', 'btn btn--ghost');
  msg.type = 'button';
  msg.append(icon('i-chat'), el('span', '', 'Message'));
  msg.onclick = () => { closeModal(); toast('Opening a message to @' + p.handle); };
  acts.append(add, msg);
  body.appendChild(acts);
  return body;
}

function openProfile(handle) {
  const p = SOCIAL.players.find((x) => x.handle === handle);
  if (p) openModal('Player', personCard(p));
}

function openInvite(p) {
  const body = el('div', 'modal-body');
  body.appendChild(el('p', 'page-sub', 'Invite @' + p.handle + ' to one of your clubs'));
  const list = el('div', 'soc-clubs');
  SOCIAL.clubs.forEach((c) => {
    const b = el('button', 'btn btn--ghost btn--sm');
    b.type = 'button';
    b.append(artTile(c.theme, 'xs'), el('span', '', c.tag));
    b.onclick = () => { closeModal(); toast('Invited @' + p.handle + ' to ' + c.tag); };
    list.appendChild(b);
  });
  body.appendChild(list);
  openModal('Invite to club', body);
}

function openShare(post) {
  const body = el('div', 'modal-body');
  const copy = el('button', 'btn btn--primary', 'Copy the post');
  copy.type = 'button';
  copy.onclick = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(post.text).then(() => { closeModal(); toast('Copied to the clipboard'); }).catch(() => toast('Could not copy'));
    else toast('Copy is not available here');
  };
  body.appendChild(copy);
  const label = el('p', 'side-label', 'Share to a club');
  body.appendChild(label);
  const list = el('div', 'soc-clubs');
  SOCIAL.clubs.slice(0, 4).forEach((c) => {
    const b = el('button', 'btn btn--ghost btn--sm');
    b.type = 'button';
    b.append(artTile(c.theme, 'xs'), el('span', '', c.tag));
    b.onclick = () => { closeModal(); toast('Shared to ' + c.tag); };
    list.appendChild(b);
  });
  body.appendChild(list);
  openModal('Share', body);
}

/* ---------- side rail clubs ---------- */
function renderSideClubs() {
  const host = $('#sideClubs');
  host.replaceChildren();
  SOCIAL.clubs.forEach((c) => {
    const b = el('button', 'side-club');
    b.type = 'button';
    b.setAttribute('aria-label', 'Open ' + c.tag);
    b.appendChild(artTile(c.theme, 'xs'));
    const text = el('span', 'side-club-text');
    text.appendChild(el('span', 'side-club-name', c.tag));
    text.appendChild(el('span', 'side-club-meta', `${c.online} online`));
    b.appendChild(text);
    b.onclick = () => runSearch(THEME_META[c.theme].name, true);
    host.appendChild(b);
  });
}

$('#createClub').addEventListener('click', () => toast('Create club opens a five-step flow in the full app'));

/* ---------- views ---------- */
function pageHead(title, sub) {
  const head = el('div', 'page-head');
  head.append(el('h1', 'page-title', title), el('p', 'page-sub', sub));
  return head;
}

function renderHome(host) {
  const b = state.brief || BRIEFS[state.theme || state.base];
  host.appendChild(pageHead('Command deck', 'Your read from the last session, ready to act on'));

  const hero = el('article', 'card card--hero');
  const head = el('div', 'card-head');
  head.appendChild(el('h2', 'card-title', b.title));
  head.appendChild(el('span', 'pill', THEME_META[state.theme || state.base].name));
  hero.appendChild(head);
  hero.appendChild(el('p', 'card-body', b.body));
  const metrics = el('div', 'metrics');
  b.metrics.forEach((m) => {
    const d = el('div', 'metric');
    d.append(el('div', 't-data', m.v), el('div', 't-small', m.l));
    metrics.appendChild(d);
  });
  hero.appendChild(metrics);
  const actions = el('div', 'card-actions');
  const squad = el('button', 'btn btn--primary', 'Find a squad');
  squad.type = 'button';
  squad.onclick = () => setView('discover');
  const feed = el('button', 'btn btn--ghost', 'Open the feed');
  feed.type = 'button';
  feed.onclick = () => setView('feed');
  actions.append(squad, feed);
  hero.appendChild(actions);
  host.appendChild(hero);

  const block = el('section', 'card');
  block.appendChild(el('h2', 'card-title', 'Jump back in'));
  const grid = el('div', 'game-grid');
  const order = [state.theme || state.base, ...Object.keys(THEME_META)];
  const seen = new Set();
  order.forEach((id) => {
    if (seen.has(id) || seen.size >= 4) return;
    seen.add(id);
    const tile = el('button', 'game-tile');
    tile.type = 'button';
    tile.setAttribute('aria-label', 'Open ' + THEME_META[id].name);
    tile.appendChild(artTile(id, 'md', id === (state.theme || state.base)));
    tile.appendChild(el('span', 'game-tile-name', THEME_META[id].name));
    tile.onclick = () => runSearch(THEME_META[id].name, true);
    grid.appendChild(tile);
  });
  block.appendChild(grid);
  host.appendChild(block);
}

function renderNotifications(host) {
  const unread = NOTIFICATIONS.filter((n) => n.unread && !state.read.has(n.id)).length;
  const head = pageHead('Notifications', unread ? `${unread} unread` : 'All caught up');
  const mark = el('button', 'btn btn--ghost btn--sm', 'Mark all read');
  mark.type = 'button';
  mark.disabled = !unread;
  mark.onclick = () => { NOTIFICATIONS.forEach((n) => state.read.add(n.id)); render(); };
  head.appendChild(mark);
  host.appendChild(head);

  const list = el('div', 'card stack');
  NOTIFICATIONS.forEach((n) => {
    const row = el('article', 'note-row' + (n.unread && !state.read.has(n.id) ? ' is-unread' : ''));
    row.appendChild(artTile(n.theme, 'sm'));
    const info = el('div', 'note-info');
    info.appendChild(el('p', 'note-title', n.title));
    info.appendChild(el('p', 'note-meta', n.meta));
    row.appendChild(info);
    const go = el('button', 'btn btn--ghost btn--sm', 'Open');
    go.type = 'button';
    go.onclick = () => {
      state.read.add(n.id);
      const theme = THEME_META[n.theme];
      if (theme) runSearch(theme.name, true);
    };
    row.appendChild(go);
    list.appendChild(row);
  });
  host.appendChild(list);
}

function renderProfile(host) {
  host.appendChild(pageHead('Profile', 'Your account and the clubs you belong to'));

  const card = el('section', 'card profile-card');
  const top = el('div', 'profile-top');
  const face = el('span', 'profile-face', 'KR');
  const who = el('div');
  who.appendChild(el('h2', 'card-title', PROFILE.handle));
  who.appendChild(el('p', 'page-sub', `${PROFILE.name} · ${PROFILE.mainTag}`));
  who.appendChild(el('p', 'profile-meta', `${PROFILE.role} · ${PROFILE.region} · level ${PROFILE.level}`));
  top.append(face, who);
  card.appendChild(top);
  const stats = el('div', 'metrics');
  PROFILE.stats.forEach((m) => {
    const d = el('div', 'metric');
    d.append(el('div', 't-data', m.v), el('div', 't-small', m.l));
    stats.appendChild(d);
  });
  card.appendChild(stats);
  host.appendChild(card);

  const clubs = el('section', 'card');
  clubs.appendChild(el('h2', 'card-title', 'Your clubs'));
  const grid = el('div', 'club-grid');
  SOCIAL.clubs.forEach((c) => {
    const joined = state.clubs.has(c.id);
    const row = el('article', 'club-card');
    row.appendChild(artTile(c.theme, 'sm'));
    const body = el('div', 'club-body');
    const line = el('div', 'club-row');
    line.appendChild(el('span', 'card-title', c.tag));
    const b = el('button', 'btn ' + (joined ? 'btn--ghost' : 'btn--primary') + ' btn--sm', joined ? 'Joined' : 'Join');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(joined));
    b.onclick = () => { joined ? state.clubs.delete(c.id) : state.clubs.add(c.id); render(); };
    line.appendChild(b);
    body.appendChild(line);
    body.appendChild(el('p', 'note-meta', `${c.online} online · ${c.members} members`));
    row.appendChild(body);
    grid.appendChild(row);
  });
  clubs.appendChild(grid);
  host.appendChild(clubs);
}

function setView(view) {
  const changed = view !== state.view;
  state.view = view;
  closeDrawer();
  if (changed) viewEl.scrollTop = 0;
  render();
}

const socialPage = {
  state,
  get theme() { return state.theme || state.base; },
  rerender: () => render(),
  toast,
  openGame: (name) => runSearch(name),
  openProfile,
  openInvite,
  openShare,
  acceptRequest: (p) => { state.social.accepted.add(p.id); state.social.following.add(p.handle); render(); },
  declineRequest: (p) => { state.social.declined.add(p.id); render(); },
};

function runSearch(q) {
  const before = state.theme;
  const r = compute(q);
  state.q = q;
  state.note = r.note;
  if (r.miss) { if (q.trim()) setCustomWorld(q); }
  else setTheme(r.theme);
  if (r.miss || r.theme !== before) render();
}

function render() {
  const view = viewEl;
  view.replaceChildren();
  $('#tbEyebrow').textContent = EYEBROW[state.view] || EYEBROW.home;
  $$('.side-node').forEach((n) => n.setAttribute('aria-current', n.dataset.view === state.view ? 'page' : 'false'));
  const unread = NOTIFICATIONS.filter((n) => n.unread && !state.read.has(n.id)).length;
  $('#noteBadge').textContent = unread ? String(unread) : '';
  renderSideClubs();

  if (state.view === 'discover') {
    state.social.mode = 'explore';
    renderSocial(view, socialPage);
  } else if (state.view === 'feed') {
    state.social.mode = 'feed';
    renderSocial(view, socialPage);
  } else if (state.view === 'notifications') renderNotifications(view);
  else if (state.view === 'profile') renderProfile(view);
  else renderHome(view);
}

/* ---------- start ---------- */
{
  const q0 = params.get('q') || '';
  const r = compute(q0);
  state.q = q0;
  state.note = r.note;
  setTheme(r.theme);
  render();
  $('#ping').textContent = String(28 + Math.round(Math.random() * 20));
  $('#peers').textContent = String(8 + Math.round(Math.random() * 9));
}
