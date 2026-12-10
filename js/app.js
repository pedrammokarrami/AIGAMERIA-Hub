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

/* ===== AIGAMERIA AI Core — Phase 6 frontend integration =====
 * Connects the hub to the Free AI Gateway on port 8095.
 *
 * Identity flows ONLY through the server-owned session: the gateway's
 * authentication middleware echoes X-Session-Id (and sets the sid cookie).
 * The client captures X-Session-Id from responses and forwards it on every
 * request. The client never supplies or trusts a client-side userId.
 */

const GATEWAY = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ? 'http://localhost:8095' : '';

let aiSessionId = null;

function aiHeaders(extra = {}) {
  const h = {};
  if (aiSessionId) h['X-Session-Id'] = aiSessionId;
  return { ...h, ...extra };
}

async function aiJson(path, { method = 'GET', body, headers = {} } = {}) {
  const opts = { method, headers: aiHeaders(headers) };
  if (body) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${GATEWAY}${path}`, opts);
  const sid = res.headers.get('X-Session-Id');
  if (sid) aiSessionId = sid;
  if (!res.ok) {
    let msg = `AI Core request failed (HTTP ${res.status})`;
    try {
      const e = await res.json();
      msg = e.error?.message || msg;
    } catch {}
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/* ---------- API methods (all -> http://localhost:8095) ---------- */
async function aiChat(message) {
  return aiJson('/api/v1/ai-core/chat', { method: 'POST', body: { message: String(message).trim() } });
}
async function aiMemoryCreate(input) {
  return aiJson('/api/v1/ai-core/memory', { method: 'POST', body: input });
}
async function aiMemoryRelevant(q, limit = 5) {
  return aiJson(`/api/v1/ai-core/memory/relevant?q=${encodeURIComponent(q)}&limit=${limit}`);
}
async function aiMemoryList() {
  return aiJson('/api/v1/ai-core/memory');
}
async function aiSuggestions(q) {
  return aiJson(`/api/v1/ai-core/suggestions?q=${encodeURIComponent(q)}`);
}
async function aiLiveSearch(q) {
  return aiJson('/api/v1/ai-core/search', { method: 'POST', body: { query: q } });
}
async function aiKnowledgeGames(q) {
  return aiJson(`/api/v1/ai-core/knowledge/games/search?q=${encodeURIComponent(q)}`);
}
async function aiKnowledgeGame(gameId) {
  return aiJson(`/api/v1/ai-core/knowledge/games/${encodeURIComponent(gameId)}`);
}
async function aiCoachStrategy(gameId) {
  return aiJson(`/api/v1/ai-core/coach/strategy/${encodeURIComponent(gameId)}`);
}
async function aiCoachRecommendations() {
  return aiJson('/api/v1/ai-core/coach/recommendations');
}
async function aiCoachAnalytics(gameId) {
  return aiJson(`/api/v1/ai-core/coach/player/analytics${gameId ? `?gameId=${encodeURIComponent(gameId)}` : ''}`);
}
async function aiAgentCreate(input) {
  return aiJson('/api/v1/ai-core/agent/missions', { method: 'POST', body: input });
}
async function aiAgentList() {
  return aiJson('/api/v1/ai-core/agent/missions');
}
async function aiAgentProgress(missionId) {
  return aiJson(`/api/v1/ai-core/agent/missions/${encodeURIComponent(missionId)}/progress`);
}
async function aiAgentExecute(missionId, taskId, result) {
  return aiJson(`/api/v1/ai-core/agent/missions/${encodeURIComponent(missionId)}/tasks/${encodeURIComponent(taskId)}/execute`, {
    method: 'POST', body: result,
  });
}
async function aiAnalyticsSummary() {
  return aiJson('/api/v1/ai-core/analytics/summary');
}
async function aiAnalyticsEvents() {
  return aiJson('/api/v1/ai-core/analytics/events');
}
async function aiMediaAnalyze(fileName, mimeType, data) {
  return aiJson('/api/v1/ai-core/media/analyze', { method: 'POST', body: { fileName, mimeType, data } });
}
async function aiHealth() {
  return aiJson('/api/v1/ai-core/health');
}

/* ===== AI Core UI ===== */
const aiHub = $('#ai-core-hub');
const aiBody = $('#ai-core-body');
const aiCloseBtn = $('#ai-core-close');
const aiTabs = $$('.ai-tab');

function openAiHub() { if (aiHub) aiHub.style.display = ''; }
function closeAiHub() { if (aiHub) aiHub.style.display = 'none'; }
function setAiTab(feature) {
  aiTabs.forEach((t) => {
    const active = t.dataset.feature === feature;
    t.setAttribute('aria-selected', String(active));
    if (active) t.classList.add('is-on'); else t.classList.remove('is-on');
  });
}
function renderAi(html) {
  if (!aiBody) return;
  aiBody.innerHTML = html;
}
function aiToast(msg, kind = 'error') {
  let el = $('#ai-core-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ai-core-toast';
    el.className = 'ai-toast';
    el.hidden = true;
    document.body.appendChild(el);
  }
  el.textContent = escapeHtml(msg);
  el.className = `ai-toast ai-toast--${kind}`;
  el.hidden = false;
  setTimeout(() => { el.hidden = true; }, 3000);
}
function aiLoading(el, busy) {
  if (!el) return;
  el.setAttribute('aria-busy', String(busy));
  if (busy) el.style.opacity = '0.55'; else el.style.opacity = '1';
}

/* ---- small UI building blocks ---- */
function aiCard(title, html, extraClass = '') {
  return `<div class="ai-card ${extraClass}"><h3 class="ai-card-title">${escapeHtml(title)}</h3><div class="ai-card-body">${html}</div></div>`;
}
function aiField(label, id, type = 'text', placeholder = '', value = '') {
  return `<div class="ai-field"><label class="ai-field-label">${escapeHtml(label)}</label><input id="${id}" type="${type}" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(value)}" class="ai-input"></div>`;
}
function aiBtn(id, label, disabled = false) {
  return `<button id="${id}" class="btn btn--primary btn--sm" ${disabled ? 'disabled' : ''}>${escapeHtml(label)}</button>`;
}
function aiMsg(role, text, meta = '') {
  const side = role === 'user' ? 'ai-msg--user' : 'ai-msg--ai';
  return `<div class="ai-msg ${side}"><div class="ai-msg-bubble">${escapeHtml(text)}${meta ? `<div class="ai-msg-meta">${escapeHtml(meta)}</div>` : ''}</div></div>`;
}

/* ---------- Feature: Chat ---------- */
let chatHistory = [];
async function renderChat() {
  const items = chatHistory.map((m, i) => aiMsg(m.role, m.text, m.role === 'ai' ? `· ${m.model || ''} · ${m.taskType || ''}` : '')).join('') || '<div class="ai-empty">No conversation yet. Send a message to start.</div>';
  renderAi(aiCard('AI Chat', `
    <div id="ai-chat-messages" class="ai-messages" style="border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:10px;overflow-y:auto;max-height:260px;margin-bottom:10px;background:rgba(0,0,0,0.15);">${items}</div>
    <div class="ai-field" style="margin:0;"><label class="ai-field-label">Message</label><input id="ai-chat-input" type="text" placeholder="Ask about a game (e.g. How do I play Minecraft?)" class="ai-input"></div>
    <div style="display:flex;gap:8px;margin-top:8px;">${aiBtn('ai-chat-send','Send')}${aiBtn('ai-chat-retry','Retry', true)}</div>
    <div id="ai-chat-status" class="ai-status"></div>
  `));
  const input = $('#ai-chat-input');
  const sendBtn = $('#ai-chat-send');
  const retryBtn = $('#ai-chat-retry');
  const status = $('#ai-chat-status');
  const messages = $('#ai-chat-messages');
  async function doSend() {
    const text = (input.value || '').trim();
    if (!text) return;
    sendBtn.disabled = true; retryBtn.disabled = true;
    aiLoading(messages, true);
    status.textContent = 'Sending…';
    chatHistory.push({ role: 'user', text });
    messages.innerHTML = chatHistory.map((m, i) => aiMsg(m.role, m.text, m.role === 'ai' ? `· ${m.model || ''} · ${m.taskType || ''}` : '')).join('');
    messages.scrollTop = messages.scrollHeight;
    input.value = '';
    try {
      const data = await aiChat(text);
      chatHistory.push({ role: 'ai', text: data.text, model: data.model, taskType: data.taskType });
      messages.innerHTML = chatHistory.map((m, i) => aiMsg(m.role, m.text, m.role === 'ai' ? `· ${m.model || ''} · ${m.taskType || ''}` : '')).join('');
      status.textContent = `Reply from ${data.model} (${data.provider}) · ${data.taskType}`;
    } catch (e) {
      status.textContent = 'Error: ' + escapeHtml(e.message);
      aiToast(e.message);
    } finally {
      aiLoading(messages, false);
      sendBtn.disabled = false; retryBtn.disabled = false;
      messages.scrollTop = messages.scrollHeight;
    }
  }
  sendBtn.addEventListener('click', doSend);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSend(); } });
  retryBtn.addEventListener('click', doSend);
}

/* ---------- Feature: Memory ---------- */
async function renderMemory() {
  let memories = [];
  async function load() {
    try {
      const data = await aiMemoryList();
      memories = (data.data && data.data.memories) || [];
      render();
    } catch (e) { aiToast('Memory list failed: ' + e.message); }
  }
  async function searchRelevant() {
    const q = $('#ai-memory-query').value.trim();
    if (!q) return;
    try {
      const data = await aiMemoryRelevant(q);
      const ms = (data.data && data.data.memories) || [];
      $('#ai-memory-results').innerHTML = ms.map(m => `<div class="ai-mem-item"><div class="ai-mem-cat">[${escapeHtml(m.category)}]</div><div class="ai-mem-text">${escapeHtml(m.content)}</div><div class="ai-mem-meta">confidence ${m.confidence} · relevance ${(m.relevance || 0).toFixed(2)}</div></div>`).join('') || '<div class="ai-empty">No matching memories.</div>';
    } catch (e) { aiToast('Memory search failed: ' + e.message); }
  }
  async function createMem() {
    const cat = $('#ai-memory-cat').value;
    const content = $('#ai-memory-content').value.trim();
    if (!content) return;
    try {
      await aiMemoryCreate({ category: cat, content, source: 'explicit', confidence: 0.9 });
      $('#ai-memory-content').value = '';
      await load();
      aiToast('Memory saved.');
    } catch (e) { aiToast('Save failed: ' + e.message); }
  }
  function render() {
    renderAi(aiCard('Personal Memory', `
      ${aiField('Category','ai-memory-cat','text','user-preferences','user-preferences')}
      ${aiField('Content','ai-memory-content','text','e.g. I prefer sniper rifles and stealth play')}
      <div style="margin-top:8px;">${aiBtn('ai-memory-save','Save memory')}</div>
      <div id="ai-memory-status" class="ai-status" style="margin-top:6px;"></div>
      <div style="margin-top:12px;"><label class="ai-field-label">Search memories</label>${aiField('Query','ai-memory-query','text','sniper')}<div style="margin-top:6px;">${aiBtn('ai-memory-search','Search')}</div></div>
      <div id="ai-memory-results" style="margin-top:8px;"></div>
    `));
    $('#ai-memory-save').addEventListener('click', createMem);
    $('#ai-memory-search').addEventListener('click', searchRelevant);
  }
  render();
  await load();
}

/* ---------- Feature: Coach ---------- */
const COACH_GAMES = ['zelda-breath-of-the-wild','stardew-valley','rocket-league','baldurs-gate-3','forza-horizon-5','horizon-forbidden-west','civilization-vi','subnautica'];
async function renderCoach() {
  const gameSelect = `<select id="ai-coach-game" class="ai-input">${COACH_GAMES.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('')}</select>`;
  renderAi(aiCard('Gaming Coach', `
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;"><label class="ai-field-label">Game</label>${gameSelect}${aiBtn('ai-coach-strategy','Strategy')}${aiBtn('ai-coach-recs','Recommendations')}</div>
    <div id="ai-coach-output" class="ai-coach-output"></div>
    <div id="ai-coach-status" class="ai-status"></div>
  `));
  async function strategy() {
    const g = $('#ai-coach-game').value;
    const out = $('#ai-coach-output'); const st = $('#ai-coach-status');
    aiLoading(out, true); st.textContent = 'Loading strategy…';
    try {
      const data = await aiCoachStrategy(g);
      const d = data.data || data;
      out.innerHTML = `<div class="ai-card-body"><div class="ai-coach-title">${escapeHtml(d.title || d.gameId || g)}</div><div class="ai-coach-conf">Confidence: ${(d.confidence || 0).toFixed(2)} · Skill: ${escapeHtml(String(d.skillLevel || '-'))}</div><div class="ai-coach-advice">${escapeHtml(d.advice || d.text || JSON.stringify(d))}</div></div>`;
      st.textContent = `Strategy for ${g}`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  }
  async function recs() {
    const out = $('#ai-coach-output'); const st = $('#ai-coach-status');
    aiLoading(out, true); st.textContent = 'Loading recommendations…';
    try {
      const data = await aiCoachRecommendations();
      const list = data.data || [];
      out.innerHTML = `<div class="ai-card-body">${list.map(r => `<div class="ai-rec">${escapeHtml(r.title || r.gameId || String(r))} — ${escapeHtml(r.reason || '')}</div>`).join('') || '<div class="ai-empty">No recommendations.</div>'}</div>`;
      st.textContent = `Recommendations (${list.length})`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  }
  $('#ai-coach-strategy').addEventListener('click', strategy);
  $('#ai-coach-recs').addEventListener('click', recs);
}

/* ---------- Feature: Agent ---------- */
async function renderAgent() {
  renderAi(aiCard('Autonomous Agent', `
    ${aiField('Goal','ai-agent-goal','text','Master Valorant aim')}
    ${aiField('Game (optional)','ai-agent-game','text','valorant')}
    <div style="margin-top:8px;">${aiBtn('ai-agent-create','Create mission')}${aiBtn('ai-agent-list','List missions')}</div>
    <div id="ai-agent-status" class="ai-status" style="margin-top:6px;"></div>
    <div id="ai-agent-missions" style="margin-top:10px;"></div>
  `));
  async function create() {
    const st = $('#ai-agent-status');
    try {
      const data = await aiAgentCreate({ goal: $('#ai-agent-goal').value.trim(), description: $('#ai-agent-goal').value.trim(), gameId: $('#ai-agent-game').value.trim() || undefined, priority: 'high' });
      const m = (data.data && data.data.mission) || data.mission;
      st.textContent = `Mission created: ${m.missionId} (${m.status})`;
      aiToast('Mission created.');
      await listMissions();
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); }
  }
  async function listMissions() {
    const st = $('#ai-agent-status'); const cont = $('#ai-agent-missions');
    try {
      const data = await aiAgentList();
      const missions = (data.data && data.data.missions) || [];
      cont.innerHTML = `<div class="ai-field-label">Missions</div>${missions.map(m => `<div class="ai-mission"><div class="ai-mission-id">${escapeHtml(m.missionId)}</div><div class="ai-mission-goal">${escapeHtml(m.goal || m.title)}</div><div class="ai-mission-status">status: ${escapeHtml(m.status)} · progress: ${m.progress ? m.progress.percent : 0}%</div><button class="btn btn--sm" onclick="window.__aiAgentProgress('${escapeHtml(m.missionId)}')">Progress</button><button class="btn btn--sm" onclick="window.__aiAgentExecute('${escapeHtml(m.missionId)}','${m.tasks?.[0]?.taskId || 'task_0'}')">Execute task</button></div>`).join('') || '<div class="ai-empty">No missions.</div>'}`;
      st.textContent = `${missions.length} mission(s)`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); }
  }
  window.__aiAgentProgress = async (id) => {
    const st = $('#ai-agent-status');
    try {
      const data = await aiAgentProgress(id);
      const p = data.data || data;
      st.textContent = `Progress for ${id}: ${JSON.stringify(p)}`;
      aiToast('Progress loaded.');
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); }
  };
  window.__aiAgentExecute = async (mid, tid) => {
    const st = $('#ai-agent-status');
    try {
      const data = await aiAgentExecute(mid, tid, { succeeded: true, evidence: { completedBy: 'user' } });
      st.textContent = `Task executed for ${mid}`;
      aiToast('Task executed.');
      await listMissions();
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); }
  };
  $('#ai-agent-create').addEventListener('click', create);
  $('#ai-agent-list').addEventListener('click', listMissions);
}

/* ---------- Feature: Analytics ---------- */
async function renderAnalytics() {
  renderAi(aiCard('Analytics & Usage Control', `
    <div style="margin-bottom:10px;">${aiBtn('ai-analytics-summary','Summary')}${aiBtn('ai-analytics-events','Events')}</div>
    <div id="ai-analytics-output" class="ai-coach-output"></div>
    <div id="ai-analytics-status" class="ai-status"></div>
  `));
  async function summary() {
    const out = $('#ai-analytics-output'); const st = $('#ai-analytics-status');
    aiLoading(out, true);
    try {
      const data = await aiAnalyticsSummary();
      const d = data.data || data;
      out.innerHTML = `<div class="ai-card-body"><div>User: ${escapeHtml(d.userId)}</div><div>Total events: ${d.totalEvents}</div><div>Chat requests: ${d.chatRequests}</div><div>Errors: ${d.errors} · Fallbacks: ${d.fallbacks}</div><div>Estimated tokens: ${d.tokenEstimatedTotal}</div><div>Models: ${escapeHtml(JSON.stringify(d.modelsUsed))}</div><div>Providers: ${escapeHtml(JSON.stringify(d.providersUsed))}</div></div>`;
      st.textContent = 'Summary loaded.';
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  }
  async function events() {
    const out = $('#ai-analytics-output'); const st = $('#ai-analytics-status');
    aiLoading(out, true);
    try {
      const data = await aiAnalyticsEvents();
      const ev = (data.data && data.data.events) || [];
      out.innerHTML = `<div class="ai-card-body">${ev.map(e => `<div class="ai-rec">${escapeHtml(e.feature)} / ${escapeHtml(e.action)} · error: ${e.error} · fallback: ${e.fallback}</div>`).join('') || '<div class="ai-empty">No events.</div>'}</div>`;
      st.textContent = `${ev.length} event(s).`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  }
  $('#ai-analytics-summary').addEventListener('click', summary);
  $('#ai-analytics-events').addEventListener('click', events);
}

/* ---------- Feature: Media ---------- */
async function renderMedia() {
  renderAi(aiCard('Screenshot & Media Intelligence', `
    <div style="margin-bottom:8px;">${aiField('File name','ai-media-file','text','screenshot.png')}${aiField('MIME type','ai-media-mime','text','image/png','image/png')}</div>
    <div style="margin-bottom:8px;">${aiField('Base64 data','ai-media-data','text','base64-encoded image bytes')}</div>
    <div style="margin-top:8px;">${aiBtn('ai-media-analyze','Analyze image')}</div>
    <div id="ai-media-output" class="ai-coach-output"></div>
    <div id="ai-media-status" class="ai-status"></div>
  `));
  $('#ai-media-analyze').addEventListener('click', async () => {
    const out = $('#ai-media-output'); const st = $('#ai-media-status');
    aiLoading(out, true);
    try {
      const data = await aiMediaAnalyze($('#ai-media-file').value || 'screenshot.png', $('#ai-media-mime').value || 'image/png', $('#ai-media-data').value || '');
      const d = data.data || data;
      const a = d.analysis || {};
      out.innerHTML = `<div class="ai-card-body"><div>mediaId: ${escapeHtml(d.mediaId)}</div><div>type: ${escapeHtml(d.type)} · size: ${d.sizeBytes} bytes · ${d.width}x${d.height}</div><div>OCR: ${escapeHtml(d.ocrText || '(none)')}</div><div>verified: ${d.verified} · recognized: ${a.recognized} · game: ${escapeHtml(a.detectedGame || '-')}</div><div>UI: hud=${a.hud} menu=${a.menu} map=${a.mapOrMinimap} inventory=${a.inventoryOrEquipment} quest=${a.questScreen} error=${a.errorScreen}</div><div>notes: ${escapeHtml((a.notes || []).join('; '))}</div></div>`;
      st.textContent = `Media analyzed (verified=${d.verified}).`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  });
}

/* ---------- Feature: Knowledge ---------- */
async function renderKnowledge() {
  renderAi(aiCard('Gaming Knowledge', `
    <div style="margin-bottom:10px;"><label class="ai-field-label">Knowledge games index</label>${aiField('Search games','ai-knowledge-query','text','zelda')}<div style="margin-top:6px;">${aiBtn('ai-knowledge-search','Search')}</div></div>
    <div id="ai-knowledge-output" class="ai-coach-output"></div>
    <div id="ai-knowledge-status" class="ai-status"></div>
    <div style="margin-top:14px;border-top:1px solid rgba(255,255,255,0.06);padding-top:10px;">
      <label class="ai-field-label">Smart suggestions (AI Core)</label>${aiField('Suggestion query','ai-suggest-query','text','mario')}<div style="margin-top:6px;">${aiBtn('ai-suggest-search','Get suggestions')}</div>
      <div id="ai-suggest-output" class="ai-coach-output"></div>
    </div>
    <div style="margin-top:14px;border-top:1px solid rgba(255,255,255,0.06);padding-top:10px;">
      <label class="ai-field-label">Live web search (Wikipedia)</label>${aiField('Search question','ai-live-query','text','minecraft diamond')}<div style="margin-top:6px;">${aiBtn('ai-live-search','Search live')}</div>
      <div id="ai-live-output" class="ai-coach-output"></div>
    </div>
    <div id="ai-knowledge-status2" class="ai-status"></div>
  `));
  $('#ai-knowledge-search').addEventListener('click', async () => {
    const out = $('#ai-knowledge-output'); const st = $('#ai-knowledge-status');
    aiLoading(out, true);
    try {
      const data = await aiKnowledgeGames($('#ai-knowledge-query').value);
      const games = (data.data && data.data.games) || [];
      out.innerHTML = `<div class="ai-card-body">${games.map(g => `<div class="ai-rec">${escapeHtml(g.title)} (${escapeHtml(g.gameId)}) · ${escapeHtml((g.genres||[]).join(', '))}</div>`).join('') || '<div class="ai-empty">No games found.</div>'}</div>`;
      st.textContent = `${games.length} game(s).`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  });
  $('#ai-suggest-search').addEventListener('click', async () => {
    const out = $('#ai-suggest-output'); const st = $('#ai-knowledge-status2');
    aiLoading(out, true);
    try {
      const data = await aiSuggestions($('#ai-suggest-query').value);
      const sugs = (data.data && data.data.suggestions) || [];
      out.innerHTML = `<div class="ai-card-body">${sugs.map(s => `<div class="ai-rec">${escapeHtml(s.label || s.id)} <span style="color:var(--ink-faint);">[${escapeHtml(s.type || '')}]</span></div>`).join('') || '<div class="ai-empty">No suggestions.</div>'}</div>`;
      st.textContent = `${sugs.length} suggestion(s).`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  });
  $('#ai-live-search').addEventListener('click', async () => {
    const out = $('#ai-live-output'); const st = $('#ai-knowledge-status2');
    aiLoading(out, true);
    try {
      const data = await aiLiveSearch($('#ai-live-query').value);
      const d = data.data || data;
      const results = d.results || [];
      const prov = (d.providers || []).map(p => `${p.id}:${p.available ? 'ok' : 'unavailable'}`).join(', ');
      out.innerHTML = `<div class="ai-card-body">${results.map(r => `<div class="ai-rec"><div>${escapeHtml(r.title)}</div><div style="color:var(--ink-faint);font-size:12px;">${escapeHtml(r.source)} · ${escapeHtml(r.url)} · relevance ${r.relevanceScore}</div><div style="color:var(--ink-faint);font-size:12px;">${escapeHtml(r.description || '')}</div></div>`).join('') || '<div class="ai-empty">No results.</div>'}<div style="margin-top:6px;font-size:12px;color:var(--ink-faint);">Providers: ${escapeHtml(prov)}</div></div>`;
      st.textContent = `${results.length} live result(s).`;
    } catch (e) { st.textContent = 'Error: ' + escapeHtml(e.message); aiToast(e.message); } finally { aiLoading(out, false); }
  });
}

/* ---------- Tab wiring ---------- */
function renderAiFeature(feature) {
  setAiTab(feature);
  if (feature === 'chat') renderChat();
  else if (feature === 'memory') renderMemory();
  else if (feature === 'coach') renderCoach();
  else if (feature === 'agent') renderAgent();
  else if (feature === 'analytics') renderAnalytics();
  else if (feature === 'media') renderMedia();
  else if (feature === 'knowledge') renderKnowledge();
}
aiTabs.forEach((t) => t.addEventListener('click', () => { renderAiFeature(t.dataset.feature); }));

const aiHubBtn = document.querySelector('button[data-tab="ai-core"]');
if (aiHubBtn) aiHubBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openAiHub(); renderAiFeature('chat'); });
if (aiCloseBtn) aiCloseBtn.addEventListener('click', closeAiHub);

// Expose for diagnostics
window.__aiCore = { chat: aiChat, memory: { create: aiMemoryCreate, relevant: aiMemoryRelevant }, health: aiHealth, sessionId: () => aiSessionId };

/* ===== PROFILE DROPDOWN (Phase 7 — isolated interaction) ===== */
const profileBtn = $('.avatar');
const profileDropdown = $('#profile-dropdown');
const profileCloseBtn = $('.profile-close-btn');
let profileOpen = false;

function toggleProfileDropdown() {
  profileOpen = !profileOpen;
  if (profileOpen) {
    profileDropdown.hidden = false;
    profileBtn.setAttribute('aria-expanded', 'true');
  } else {
    profileDropdown.hidden = true;
    profileBtn.setAttribute('aria-expanded', 'false');
  }
}

function closeProfileDropdown() {
  if (!profileOpen) return;
  profileOpen = false;
  profileDropdown.hidden = true;
  profileBtn.setAttribute('aria-expanded', 'false');
}

if (profileBtn) profileBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleProfileDropdown(); });
if (profileCloseBtn) profileCloseBtn.addEventListener('click', (e) => { e.stopPropagation(); closeProfileDropdown(); });

// Click outside closes the profile dropdown.
document.addEventListener('click', (e) => {
  if (profileOpen && !profileDropdown.contains(e.target) && !profileBtn.contains(e.target)) closeProfileDropdown();
});

// Escape closes the profile dropdown.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeProfileDropdown();
});

// Toast container (created once)
(function(){
  if ($('#ai-core-toast')) return;
  const t = document.createElement('div');
  t.id = 'ai-core-toast';
  t.className = 'ai-toast';
  t.hidden = true;
  document.body.appendChild(t);
})();
