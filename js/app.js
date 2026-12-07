/*
 * AIGAMERIA — hub with two-character gaming autocomplete.
 * Suggestions: GET /api/search/suggest (static gaming index on the gateway —
 * no AI, no fabrication). Answers: GET /api/search/answer (domain-filtered AI).
 * Relative API path on production; gateway port 8095 on localhost.
 */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const API_BASE = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:8080' : '';
const SUGGEST_BASE = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:8095' : '';

const panel = $('#panel'), body = $('#panelBody'), input = $('#q'), clearBtn = $('#clear'), form = $('#searchForm');
const suggestionsEl = $('#search-suggestions');
const root = document.documentElement;
const envName = $('#envName');

const MIN_CHARS = 2;
const DEBOUNCE_MS = 100;

let booted = false;

function doneBoot() {
  if (booted) return;
  booted = true;
  const boot = $('#boot');
  if (boot) boot.classList.add('is-done');
}
setTimeout(doneBoot, 3000);
document.addEventListener('DOMContentLoaded', () => setTimeout(doneBoot, 500));

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function highlightHtml(label, hl) {
  if (!hl) return escapeHtml(label);
  const [s, e] = hl;
  return escapeHtml(label.slice(0, s)) + '<mark>' + escapeHtml(label.slice(s, e)) + '</mark>' + escapeHtml(label.slice(e));
}

/* ---------- Autocomplete state ---------- */
let debounceTimer;
let controller;          // AbortController for the in-flight suggest request
const cache = new Map(); // normalized query -> suggest result (immediate hits)
let items = [];          // currently rendered suggestions
let selectedIndex = -1;

function abortCurrent() {
  if (controller) {
    try { controller.abort(); } catch {}
    controller = null;
  }
}

function closeDropdown() {
  suggestionsEl.hidden = true;
  input.setAttribute('aria-expanded', 'false');
  suggestionsEl.removeAttribute('aria-activedescendant');
  selectedIndex = -1;
  $$('.search-suggestion').forEach((n) => n.classList.remove('is-active'));
}

function setActive(index) {
  $$('.search-suggestion').forEach((n) => n.classList.remove('is-active'));
  if (index < 0 || index >= items.length) { selectedIndex = -1; suggestionsEl.removeAttribute('aria-activedescendant'); return; }
  selectedIndex = index;
  const node = suggestionsEl.children[index];
  if (node) {
    node.classList.add('is-active');
    node.setAttribute('aria-selected', 'true');
    suggestionsEl.setAttribute('aria-activedescendant', node.id);
    node.scrollIntoView({ block: 'nearest' });
  }
}

function renderSuggestions(data) {
  items = data.suggestions || [];
  suggestionsEl.replaceChildren();
  if (!items.length) { closeDropdown(); return; }
  items.forEach((item, i) => {
    const btn = el('button', 'search-suggestion');
    btn.type = 'button';
    btn.role = 'option';
    btn.id = `sugg-${i}`;
    btn.innerHTML = `<span class="sugg-label">${highlightHtml(item.label, item.hl)}</span><span class="sugg-cat">${escapeHtml(item.category || '')}</span>`;
    if (item.gameId) btn.dataset.gameId = item.gameId;
    if (item.category) btn.dataset.category = item.category;
    btn.addEventListener('click', () => selectSuggestion(item));
    suggestionsEl.appendChild(btn);
  });
  suggestionsEl.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  setActive(-1);
}

function selectSuggestion(item) {
  input.value = item.label;
  clearBtn.hidden = !input.value;
  closeDropdown();
  loadAnswer(input.value.trim());
}

/* ---------- Suggest: 2-char trigger, 100ms debounce, cached immediate, cancellable ---------- */
async function fetchSuggest(q) {
  window.__api.suggestCalls += 1;
  const key = q.toLowerCase();
  if (cache.has(key)) {
    if (input.value.trim().toLowerCase() === key) renderSuggestions(cache.get(key));
    return;
  }
  abortCurrent();
  controller = new AbortController();
  try {
    const res = await fetch(`${SUGGEST_BASE}/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`Suggest failed: ${res.status}`);
    const data = await res.json();
    cache.set(key, data);
    if (controller.signal.aborted) return;
    if (input.value.trim().toLowerCase() === key) renderSuggestions(data);
  } catch (e) {
    if (e.name === 'AbortError') return;
    console.error('Suggest error:', e);
    closeDropdown();
  }
}

function scheduleSuggest() {
  clearTimeout(debounceTimer);
  abortCurrent();
  const q = input.value.trim();
  if (q.length < MIN_CHARS) { closeDropdown(); return; }
  const key = q.toLowerCase();
  if (cache.has(key)) { renderSuggestions(cache.get(key)); return; } // cached result: immediate
  debounceTimer = setTimeout(() => {
    const current = input.value.trim();
    if (current.length < MIN_CHARS) { closeDropdown(); return; }
    fetchSuggest(current);
  }, DEBOUNCE_MS);
}

/* ---------- Answer: AI answer for the selected/typed gaming query ---------- */
async function loadAnswer(q) {
  if (!q) { body.replaceChildren(); body.appendChild(el('p', 't-body', 'جستجو کنید...')); return; }
  body.replaceChildren();
  const title = el('h2', 't-title', 'پاسخ');
  body.appendChild(title);
  const status = el('p', 't-body', 'در حال دریافت پاسخ…');
  body.appendChild(status);
  try {
    const res = await fetch(`${SUGGEST_BASE}/api/search/answer?q=${encodeURIComponent(q)}`);
    if (res.status === 403) {
      const err = await res.json();
      status.textContent = err.error?.message || 'این استعلام خارج از حوزهٔ بازی است.';
      return;
    }
    if (res.status === 400) {
      const err = await res.json();
      status.textContent = err.error?.message || 'بازی شناسایی نشد. نام بازی را بگویید.';
      return;
    }
    if (!res.ok) throw new Error(`Answer failed: ${res.status}`);
    const data = await res.json();
    status.remove();
    const card = el('div', 'glass answer-card');
    const head = el('div', 't-sub');
    head.textContent = `${data.game.name} — ${data.category}`;
    const text = el('div', 't-body', data.answer);
    const meta = el('div', 't-small', `مدل: ${data.model} · ارائه‌کننده: ${data.provider}`);
    card.appendChild(head); card.appendChild(text); card.appendChild(meta);
    body.appendChild(card);
  } catch (e) {
    status.textContent = 'پاسخ AI در دسترس نیست (هیچ ارائه‌کنندهٔ آزاد پیکربندی نشده است). پیشنهادات بالا همچنان فوری کار می‌کنند.';
  }
}

/* ---------- Legacy games list endpoint (unchanged) ---------- */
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
    card.appendChild(name); card.appendChild(realm); card.appendChild(rating);
    grid.appendChild(card);
  });
  body.appendChild(grid);
}

/* ---------- Wiring ---------- */
form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(debounceTimer);
  abortCurrent();
  closeDropdown();
  if (!input.value.trim()) { body.replaceChildren(); body.appendChild(el('p', 't-body', 'جستجو کنید...')); input.blur(); return; }
  clearBtn.hidden = !input.value;
  loadAnswer(input.value.trim());
  input.blur();
});

input.addEventListener('input', () => {
  clearBtn.hidden = !input.value;
  scheduleSuggest();
});

input.addEventListener('keydown', (e) => {
  const open = !suggestionsEl.hidden && items.length;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (!open) { scheduleSuggest(); return; }
    setActive((selectedIndex + 1) % items.length);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (!open) { scheduleSuggest(); return; }
    setActive(selectedIndex <= 0 ? items.length - 1 : selectedIndex - 1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (open && selectedIndex >= 0) { selectSuggestion(items[selectedIndex]); }
    else { loadAnswer(input.value.trim()); }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeDropdown();
  }
});

clearBtn.addEventListener('click', () => {
  input.value = '';
  clearTimeout(debounceTimer);
  abortCurrent();
  closeDropdown();
  body.replaceChildren();
  body.appendChild(el('p', 't-body', 'جستجو کنید...'));
  input.focus();
});

// Click/tap outside closes the dropdown.
document.addEventListener('click', (e) => {
  if (!suggestionsEl.hidden && !form.contains(e.target) && !suggestionsEl.contains(e.target)) closeDropdown();
});

const q0 = '';
if (q0) input.value = q0;
clearBtn.hidden = !input.value;
body.replaceChildren();
body.appendChild(el('p', 't-body', 'جستجو کنید...'));

window.__api = { suggestCalls: 0 };
