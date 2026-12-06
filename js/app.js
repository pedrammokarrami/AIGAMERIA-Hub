/*
 * AIGAMERIA — hub with live backend search
 * Uses relative API path so it works on production too
 */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const API_BASE = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:8080' : '';

const panel = $('#panel'), body = $('#panelBody'), input = $('#q'), clearBtn = $('#clear'), form = $('#searchForm');
const root = document.documentElement;
const envName = $('#envName');

let booted = false;

function doneBoot() {
  if (booted) return;
  booted = true;
  const boot = $('#boot');
  if (boot) boot.classList.add('is-done');
}
setTimeout(doneBoot, 3000);
document.addEventListener('DOMContentLoaded', () => setTimeout(doneBoot, 500));

async function searchBackend(q) {
  try {
    const res = await fetch(`${API_BASE}/api/v1/search?q=${encodeURIComponent(q)}`);
    if (!res.ok) throw new Error('Search failed');
    return await res.json();
  } catch (e) {
    console.error('Search error:', e);
    return { success: false, data: { hits: [], query: q } };
  }
}

async function searchGames() {
  try {
    const res = await fetch(`${API_BASE}/api/v1/games`);
    if (!res.ok) throw new Error('Games failed');
    return await res.json();
  } catch (e) {
    console.error('Games error:', e);
    return { success: false, data: { games: [] } };
  }
}

function renderSearchResults(data) {
  body.replaceChildren();
  const hits = data.data?.hits || [];
  const query = data.data?.query || '';

  if (!hits || hits.length === 0) {
    body.appendChild(el('p', 't-body', `نتیجه‌ای برای "${query}" یافت نشد.`));
    return;
  }

  const title = el('h2', 't-title', `نتایج جستجو: "${query}"`);
  body.appendChild(title);

  const list = el('div', 'search-results');
  hits.forEach((hit) => {
    const item = el('div', 'search-result-item glass');
    const game = el('div', 't-data', hit.game_id || '');
    const titleEl = el('div', 't-title', hit.title || '');
    const snippet = el('div', 't-small', hit.snippet || '');
    item.appendChild(game);
    item.appendChild(titleEl);
    item.appendChild(snippet);
    list.appendChild(item);
  });
  body.appendChild(list);
}

function renderGames(data) {
  body.replaceChildren();
  const games = data.data?.games || [];
  if (!games || games.length === 0) {
    body.appendChild(el('p', 't-body', 'بازی یافت نشد.'));
    return;
  }

  const title = el('h2', 't-title', 'بازی‌های موجود');
  body.appendChild(title);

  const grid = el('div', 'games-grid');
  games.forEach((g) => {
    const card = el('div', 'game-card glass');
    const name = el('div', 't-title', g.name || g.game_id || '');
    const realm = el('div', 't-small', `${g.realm} · ${g.genre}`);
    const rating = el('div', 't-data', g.rating_value || '');
    card.appendChild(name);
    card.appendChild(realm);
    card.appendChild(rating);
    grid.appendChild(card);
  });
  body.appendChild(grid);
}

let timer;
form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(timer);
  if (!input.value.trim()) { input.blur(); return; }
  const q = input.value.trim();
  clearBtn.hidden = !input.value;
  searchBackend(q).then(renderSearchResults);
  input.blur();
});

input.addEventListener('input', () => {
  clearBtn.hidden = !input.value;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (input.value.trim()) {
      searchBackend(input.value.trim()).then(renderSearchResults);
    }
  }, 300);
});

clearBtn.addEventListener('click', () => {
  input.value = '';
  clearTimeout(timer);
  applyQuery('');
  input.focus();
});

function applyQuery(q) {
  if (!q || q.trim() === '') {
    body.replaceChildren();
    body.appendChild(el('p', 't-body', 'جستجو کنید...'));
    return;
  }
  searchBackend(q).then(renderSearchResults);
}

function setFold() {
  const min = panel.classList.contains('is-min');
  $('#fold').setAttribute('aria-expanded', String(!min));
  $('#fold').setAttribute('aria-label', min ? 'Expand panel' : 'Collapse panel');
}
$('#fold').addEventListener('click', () => { panel.classList.toggle('is-min'); setFold(); });

const q0 = '';
if (q0) input.value = q0;
clearBtn.hidden = !input.value;
body.replaceChildren();
body.appendChild(el('p', 't-body', 'جستجو کنید...'));

window.__searchBackend = searchBackend;
window.__searchGames = searchGames;
