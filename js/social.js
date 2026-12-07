/* AIGAMERIA — the Social page.

   Social is a screen of its own, opened by the SOCIAL node: it slides up over the
   hub and closes back to it. It carries the repo's composition — a game artwork
   rail, matchmaking for a squad, friend requests, clubs with artwork tiles, and
   the text-post feed with votes, replies and follows.

   All view state (mode, search, sort, votes, follows, joins, posts, replies)
   survives re-renders; actions answer at once. Nothing is a sheet in the panel. */

import { SOCIAL, THEME_META, GAMES, ART } from './data.js';

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

function icon(name, cls = 'ic ic--sm') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', '#' + name);
  svg.appendChild(use);
  return svg;
}

const initials = (name) => String(name).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const meta = (theme) => THEME_META[theme] || THEME_META.tactical;
const gameName = (theme) => meta(theme).name;
const art = (theme) => ART[theme] || ART.fallback;
const statusLabel = { 'in-game': 'Live', online: 'Online', away: 'Away', offline: 'Offline' };

/* The repo's artwork tile: gradient, masked grid, glow, emblem, tag and count. */
function artTile(theme, size = 'md', selected = false) {
  const a = art(theme);
  const tile = el('span', `art-tile art-tile--${size}` + (selected ? ' is-on' : ''));
  tile.style.setProperty('--a1', a.a[0]);
  tile.style.setProperty('--a2', a.a[1]);
  const grid = el('i', 'art-grid');
  const glow = el('i', 'art-glow');
  glow.style.background = a.a[1];
  const inner = el('span', 'art-inner');
  const top = el('span', 'art-top');
  const emblem = el('span', 'art-emblem');
  emblem.appendChild(icon(a.glyph));
  top.appendChild(emblem);
  if (size !== 'sm') top.appendChild(el('span', 'art-online', a.online));
  const foot = el('span', 'art-foot');
  foot.appendChild(el('span', 'art-short', a.short));
  if (size !== 'sm') foot.appendChild(el('span', 'art-modes', a.modes));
  inner.append(top, foot);
  tile.append(grid, glow, inner);
  return tile;
}

function avatar(name, theme) {
  const a = el('span', 'soc-av', initials(name));
  a.style.setProperty('--av', meta(theme).accent);
  return a;
}

export function renderSocial(body, ctx) {
  const s = ctx.state.social;
  const active = ctx.theme || 'tactical';
  const people = SOCIAL.players;
  const person = (id) => people.find((p) => p.id === id) || people[0];

  body.replaceChildren();
  body.classList.add('soc');
  ctx.setTitle(
    s.mode === 'explore' ? 'Find a squad' : 'Your feed',
    s.mode === 'explore' ? 'Players, clubs and artwork for this world' : 'Posts, players and clubs you follow',
  );

  /* ---- game artwork rail: tap a world to make it the stage ---- */
  const rail = el('div', 'soc-rail stag');
  rail.setAttribute('role', 'group');
  rail.setAttribute('aria-label', 'Jump to a game');
  const onStage = GAMES.find((g) => g.id === active);
  (onStage ? [onStage, ...GAMES.filter((g) => g.id !== active)] : GAMES).forEach((g) => {
    const b = el('button', 'rail-item');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(g.id === active));
    b.setAttribute('aria-label', g.name + (g.id === active ? ' (on stage)' : ''));
    b.appendChild(artTile(g.id, 'md', g.id === active));
    b.onclick = () => ctx.openGame(g.name);
    rail.appendChild(b);
  });
  body.appendChild(rail);

  /* ---- mode switch and composer ---- */
  const bar = el('div', 'soc-bar');
  const modes = el('div', 'soc-modes');
  modes.setAttribute('role', 'tablist');
  [['feed', 'Feed'], ['explore', 'Explore']].forEach(([id, label]) => {
    const b = el('button', 'soc-mode' + (s.mode === id ? ' is-on' : ''), label);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(s.mode === id));
    b.onclick = () => { s.mode = id; ctx.rerender(); };
    modes.appendChild(b);
  });
  const write = el('button', 'btn btn--primary btn--sm', s.compose ? 'Close' : 'Post');
  write.type = 'button';
  write.onclick = () => { s.compose = !s.compose; ctx.rerender(); };
  bar.append(modes, write);
  body.appendChild(bar);

  if (s.compose) {
    const form = el('form', 'soc-compose stag');
    const area = document.createElement('textarea');
    area.rows = 2;
    area.maxLength = 240;
    area.placeholder = 'Say something to your squad…';
    area.setAttribute('aria-label', 'New post');
    const send = el('button', 'btn btn--primary btn--sm', 'Post');
    send.type = 'submit';
    form.append(area, send);
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = area.value.trim();
      if (!text) return;
      s.posts.unshift({ id: 'own-' + Date.now(), who: 'you', theme: active, time: 'now', score: 1, text, replies: 0, mine: true });
      s.compose = false;
      ctx.rerender();
    };
    body.appendChild(form);
    requestAnimationFrame(() => area.focus());
  }

  /* ---- search ---- */
  const field = el('label', 'soc-search stag');
  field.appendChild(icon('i-search'));
  const input = document.createElement('input');
  input.type = 'search';
  input.value = s.q;
  input.placeholder = s.mode === 'explore' ? 'Handle, game, role…' : 'Search posts, players, tags…';
  input.setAttribute('aria-label', 'Search the social graph');
  input.oninput = () => {
    s.q = input.value;
    const caret = input.selectionStart;
    ctx.rerender();
    const next = body.querySelector('.soc-search input');
    if (next) { next.focus(); next.setSelectionRange(caret, caret); }
  };
  field.appendChild(input);
  body.appendChild(field);

  const q = s.q.trim().toLowerCase();

  /* ---- chips ---- */
  const chips = el('div', 'soc-sorts stag');
  if (s.mode === 'feed') {
    [['latest', 'Latest'], ['top', 'Top'], ['following', 'Following']].forEach(([id, label]) => {
      const b = el('button', 'chip' + (s.sort === id ? ' is-on' : ''), label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(s.sort === id));
      b.onclick = () => { s.sort = id; ctx.rerender(); };
      chips.appendChild(b);
    });
  } else {
    [['any', 'Any'], ['in-game', 'Live'], ['online', 'Online'], ['away', 'Away']].forEach(([id, label]) => {
      const b = el('button', 'chip' + (s.status === id ? ' is-on' : ''), label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(s.status === id));
      b.onclick = () => { s.status = id; ctx.rerender(); };
      chips.appendChild(b);
    });
  }
  const gameChip = el('button', 'chip chip--game' + (s.onlyGame ? ' is-on' : ''), gameName(active));
  gameChip.type = 'button';
  gameChip.setAttribute('aria-pressed', String(s.onlyGame));
  gameChip.onclick = () => { s.onlyGame = !s.onlyGame; ctx.rerender(); };
  chips.appendChild(gameChip);
  body.appendChild(chips);

  /* ---- explore: find a squad ---- */
  if (s.mode === 'explore') {
    const requests = people.filter((p) => p.request && !s.accepted.has(p.id) && !s.declined.has(p.id));
    if (requests.length) {
      const block = el('section', 'soc-block stag');
      const head = el('div', 'soc-head');
      head.append(el('span', '', 'Friend requests'), el('span', 'soc-count', String(requests.length)));
      block.appendChild(head);
      const rows = el('div', 'soc-rows');
      requests.forEach((p) => {
        const row = el('article', 'soc-row soc-row--request');
        row.appendChild(playerFace(p));
        const info = el('div', 'soc-info');
        info.appendChild(el('div', 'soc-name', '@' + p.handle));
        info.appendChild(el('div', 'soc-meta', gameName(p.theme) + ' · ' + p.role));
        info.onclick = () => showPlayer(p);
        row.appendChild(info);
        const acts = el('div', 'soc-acts');
        const yes = el('button', 'btn btn--primary btn--sm', 'Accept');
        yes.type = 'button';
        const no = el('button', 'soc-iconbtn');
        no.type = 'button';
        no.setAttribute('aria-label', 'Decline request from ' + p.handle);
        no.appendChild(icon('i-x'));
        no.onclick = () => { s.declined.add(p.id); ctx.rerender(); };
        yes.onclick = () => { s.accepted.add(p.id); s.following.add(p.handle); ctx.rerender(); };
        acts.append(yes, no);
        row.appendChild(acts);
        rows.appendChild(row);
      });
      block.appendChild(rows);
      body.appendChild(block);
    }

    const block = el('section', 'soc-block stag');
    block.appendChild(el('h3', 'soc-head soc-head--plain', 'Find a squad'));
    const rows = el('div', 'soc-rows');
    const list = people
      .filter((p) => !(p.request && (!s.accepted.has(p.id) || s.declined.has(p.id))))
      .filter((p) => !s.declined.has(p.id))
      .filter((p) => (s.status === 'any' ? true : p.status === s.status))
      .filter((p) => (s.onlyGame ? p.theme === active : true))
      .filter((p) => (q ? (p.handle + ' ' + p.name + ' ' + p.role + ' ' + gameName(p.theme)).toLowerCase().includes(q) : true))
      .sort((a, b) => (a.theme === active ? -1 : 0) - (b.theme === active ? -1 : 0));

    list.forEach((p) => {
      const followed = s.following.has(p.handle);
      const row = el('article', 'soc-row');
      row.appendChild(playerFace(p));
      const info = el('div', 'soc-info');
      const line = el('div', 'soc-line');
      line.appendChild(el('span', 'soc-name', '@' + p.handle));
      if (p.theme === active) line.appendChild(el('span', 'soc-badge', 'Your game'));
      info.appendChild(line);
      info.onclick = () => showPlayer(p);
      const sub = el('div', 'soc-meta');
      sub.append(el('span', 'soc-game', gameName(p.theme)), ' · ' + p.role);
      info.appendChild(sub);
      const feet = el('div', 'soc-meta');
      const dot = el('i', 'soc-dot');
      dot.dataset.state = p.status;
      feet.append(dot, p.status === 'in-game' ? 'Live' : statusLabel[p.status], ' · ' + p.region + ' · ' + p.vibe);
      info.appendChild(feet);
      row.appendChild(info);

      const acts = el('div', 'soc-acts');
      if (followed) {
        const msg = el('button', 'btn btn--ghost btn--sm');
        msg.type = 'button';
        msg.setAttribute('aria-label', 'Message ' + p.handle);
        msg.append(icon('i-chat'), el('span', '', 'Message'));
        msg.onclick = () => ctx.toast('Opening a message to @' + p.handle);
        acts.appendChild(msg);
      } else {
        const add = el('button', 'btn btn--primary btn--sm');
        add.type = 'button';
        add.setAttribute('aria-label', 'Add ' + p.handle);
        add.append(icon('i-plus'), el('span', '', 'Add'));
        add.onclick = () => { s.following.add(p.handle); ctx.toast('Request sent to @' + p.handle); ctx.rerender(); };
        acts.appendChild(add);
      }
      const inv = el('button', 'soc-iconbtn');
      inv.type = 'button';
      inv.setAttribute('aria-label', 'Invite ' + p.handle + ' to a club');
      inv.appendChild(icon('i-share'));
      inv.onclick = () => inviteSheet(p);
      acts.appendChild(inv);
      row.appendChild(acts);
      rows.appendChild(row);
    });

    if (!list.length) rows.appendChild(el('p', 'soc-empty', 'No players match that. Clear the search or the status filter.'));
    block.appendChild(rows);
    body.appendChild(block);

    const block2 = el('section', 'soc-block stag');
    const chead = el('div', 'soc-head');
    chead.append(el('span', '', 'Clubs'), el('span', 'soc-count', String(SOCIAL.clubs.length)));
    block2.appendChild(chead);
    const grid = el('div', 'soc-clubs');
    SOCIAL.clubs
      .filter((c) => (s.onlyGame ? c.theme === active : true))
      .filter((c) => (q ? (c.tag + ' ' + gameName(c.theme)).toLowerCase().includes(q) : true))
      .forEach((c) => {
        const joined = s.joinedClubs.has(c.id);
        const card = el('article', 'soc-club');
        const tileBtn = el('button', 'club-art');
        tileBtn.type = 'button';
        tileBtn.setAttribute('aria-label', 'Open ' + c.tag);
        tileBtn.appendChild(artTile(c.theme, 'lg'));
        tileBtn.onclick = () => ctx.toast(c.tag + ' · ' + c.online + ' online, ' + c.members + ' members');
        card.appendChild(tileBtn);
        const row = el('div', 'club-row');
        const btn = el('button', 'btn ' + (joined ? 'btn--ghost' : 'btn--primary') + ' btn--sm', joined ? 'Joined' : 'Join');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(joined));
        btn.onclick = () => { joined ? s.joinedClubs.delete(c.id) : s.joinedClubs.add(c.id); ctx.rerender(); };
        row.append(el('span', 'soc-name', c.tag), btn);
        card.appendChild(row);
        card.appendChild(el('div', 'soc-meta', `${c.online} online · ${c.members} members`));
        grid.appendChild(card);
      });
    if (!grid.childElementCount) grid.appendChild(el('p', 'soc-empty', 'No clubs for this world yet.'));
    block2.appendChild(grid);
    body.appendChild(block2);
  }

  /* ---- posts ---- */
  const feed = el('section', 'soc-block stag');
  const list = el('div', 'soc-feed');

  let posts = s.posts.concat(SOCIAL.posts);
  if (q) {
    posts = posts.filter((p) => {
      const w = p.mine ? { handle: 'you' } : person(p.who);
      return (p.text + ' ' + w.handle + ' ' + gameName(p.theme)).toLowerCase().includes(q);
    });
  }
  if (s.onlyGame) posts = posts.filter((p) => p.theme === active);
  if (s.sort === 'top') posts.sort((a, b) => (s.votes[b.id] == null ? b.score : s.votes[b.id]) - (s.votes[a.id] == null ? a.score : s.votes[a.id]));
  if (s.sort === 'following') {
    posts = posts.filter((p) => s.following.has(p.mine ? 'you' : person(p.who).handle));
  }

  const fhead = el('div', 'soc-head');
  fhead.append(el('span', '', 'Text posts'), el('span', 'soc-count', String(posts.length)));
  feed.appendChild(fhead);

  if (!posts.length) {
    const empty = el('div', 'soc-empty');
    empty.appendChild(el('p', '', 'Nothing here yet. Post something or clear the filters.'));
    const reset = el('button', 'btn btn--ghost btn--sm', 'Reset filters');
    reset.type = 'button';
    reset.onclick = () => { s.q = ''; s.onlyGame = false; s.sort = 'latest'; ctx.rerender(); };
    empty.appendChild(reset);
    list.appendChild(empty);
  }

  posts.forEach((post) => {
    const who = post.mine ? { name: 'You', handle: 'you' } : person(post.who);
    const score = s.votes[post.id] == null ? post.score : s.votes[post.id];
    const card = el('article', 'soc-post');

    const head = el('div', 'soc-post-head');
    const faceBtn = el('button', 'soc-facebtn');
    faceBtn.type = 'button';
    faceBtn.setAttribute('aria-label', 'Open @' + who.handle);
    faceBtn.appendChild(avatar(who.name, post.theme));
    faceBtn.onclick = () => { if (!post.mine) showPlayer(person(post.who)); };
    head.appendChild(faceBtn);
    const info = el('div', 'soc-info');
    const line = el('div', 'soc-line');
    line.appendChild(el('span', 'soc-name', '@' + who.handle));
    line.appendChild(el('span', 'soc-time', '· ' + post.time));
    info.appendChild(line);
    if (!post.mine) info.onclick = () => showPlayer(person(post.who));
    info.style.cursor = post.mine ? '' : 'pointer';
    const tagLine = el('div', 'soc-meta');
    tagLine.appendChild(el('span', 'soc-game', gameName(post.theme)));
    if (post.theme === active) tagLine.appendChild(el('span', 'soc-badge', 'Your game'));
    info.appendChild(tagLine);
    head.appendChild(info);

    if (!post.mine) {
      const followed = s.following.has(who.handle);
      const f = el('button', 'soc-iconbtn' + (followed ? ' is-on' : ''));
      f.type = 'button';
      f.setAttribute('aria-pressed', String(followed));
      f.setAttribute('aria-label', (followed ? 'Unfollow ' : 'Follow ') + who.handle);
      f.appendChild(icon('i-bolt'));
      f.onclick = () => { followed ? s.following.delete(who.handle) : s.following.add(who.handle); ctx.rerender(); };
      head.appendChild(f);
    }
    card.appendChild(head);

    card.appendChild(el('p', 'soc-text', post.text));

    const acts = el('div', 'soc-post-actions');
    const vote = (dir) => {
      if (s.myVote[post.id] === dir) {
        delete s.myVote[post.id];
        s.votes[post.id] = post.score;
      } else {
        s.myVote[post.id] = dir;
        s.votes[post.id] = post.score + (dir === 'up' ? 1 : -1);
      }
      ctx.rerender();
    };
    const up = el('button', 'soc-vote' + (s.myVote[post.id] === 'up' ? ' is-on' : ''));
    up.type = 'button';
    up.setAttribute('aria-label', 'Upvote');
    up.setAttribute('aria-pressed', String(s.myVote[post.id] === 'up'));
    up.appendChild(icon('i-up'));
    up.onclick = () => vote('up');
    const down = el('button', 'soc-vote' + (s.myVote[post.id] === 'down' ? ' is-on' : ''));
    down.type = 'button';
    down.setAttribute('aria-label', 'Downvote');
    down.setAttribute('aria-pressed', String(s.myVote[post.id] === 'down'));
    down.appendChild(icon('i-down'));
    down.onclick = () => vote('down');
    acts.append(up, el('span', 'soc-score', String(score)), down);

    const reply = el('button', 'soc-act');
    reply.type = 'button';
    reply.setAttribute('aria-label', 'Reply');
    reply.append(icon('i-chat'), el('span', '', 'Reply'), el('span', 'soc-replies', String(post.replies)));
    reply.onclick = () => { s.replyTo = s.replyTo === post.id ? null : post.id; ctx.rerender(); };

    const share = el('button', 'soc-act soc-act--end');
    share.type = 'button';
    share.setAttribute('aria-label', 'Share post');
    share.appendChild(icon('i-share'));
    share.onclick = () => shareSheet(post);
    acts.append(reply, share);
    card.appendChild(acts);

    if (s.replyTo === post.id) {
      const form = el('form', 'soc-reply');
      const input2 = document.createElement('input');
      input2.type = 'text';
      input2.placeholder = 'Reply to @' + who.handle;
      input2.setAttribute('aria-label', 'Reply to @' + who.handle);
      const send = el('button', 'btn btn--primary btn--sm', 'Send');
      send.type = 'submit';
      form.append(input2, send);
      form.onsubmit = (e) => {
        e.preventDefault();
        if (!input2.value.trim()) return;
        post.replies += 1;
        if (!post.thread) post.thread = [];
        post.thread.push({ who: 'you', text: input2.value.trim() });
        s.replyTo = null;
        ctx.rerender();
      };
      card.appendChild(form);
      requestAnimationFrame(() => input2.focus());
    }
    if (post.thread && post.thread.length) {
      const thread = el('div', 'soc-thread');
      post.thread.forEach((r) => {
        const row = el('p', 'soc-thread-row');
        row.appendChild(el('span', 'soc-name', '@' + r.who));
        row.appendChild(el('span', '', ' ' + r.text));
        thread.appendChild(row);
      });
      card.appendChild(thread);
    }
    list.appendChild(card);
  });
  feed.appendChild(list);
  body.appendChild(feed);
}

/* ---------- the page ---------- */

const PAGE_REST = 320; // ms, matches .sheetpage in css/hub.css

export function createSocialPage(app) {
  const page = document.createElement('section');
  page.className = 'sheetpage';
  page.id = 'socialPage';
  page.hidden = true;
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.setAttribute('aria-labelledby', 'socialTitle');

  const head = document.createElement('header');
  head.className = 'sheet-head';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'sheet-back';
  back.setAttribute('aria-label', 'Close social and go back');
  back.appendChild(icon('i-chev', 'ic'));

  const title = document.createElement('div');
  title.className = 'sheet-title';
  const h2 = document.createElement('h2');
  h2.id = 'socialTitle';
  h2.textContent = 'Social';
  const note = document.createElement('p');
  note.className = 'sheet-note';
  title.append(h2, note);
  head.append(back, title);

  const bodyEl = document.createElement('div');
  bodyEl.className = 'sheet-body';
  page.append(head, bodyEl);
  document.body.appendChild(page);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let open = false;
  let timer = 0;

  const ctx = {
    state: app.state,
    get theme() { return app.theme; },
    rerender: () => renderSocial(bodyEl, ctx),
    toast: app.toast,
    openGame: app.openGame,
    setTitle: (t, n) => { h2.textContent = t; note.textContent = n || ''; },
  };

  function show() {
    clearTimeout(timer);
    page.hidden = false;
    open = true;
    /* A fresh open always lands on the feed; votes and joins are kept. */
    app.state.social.mode = 'feed';
    app.state.social.q = '';
    app.state.social.compose = false;
    document.documentElement.classList.add('social-open');
    bodyEl.scrollTop = 0;
    renderSocial(bodyEl, ctx);
    if (reduced) page.classList.add('is-open');
    else {
      page.classList.remove('is-closing');
      requestAnimationFrame(() => requestAnimationFrame(() => page.classList.add('is-open')));
    }
    back.focus({ preventScroll: true });
  }

  function hide() {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    page.classList.remove('is-open');
    page.classList.add('is-closing');
    document.documentElement.classList.remove('social-open');
    const done = () => {
      if (open) return;
      page.hidden = true;
      page.classList.remove('is-closing');
      app.onClosed();
    };
    if (reduced) done();
    else timer = setTimeout(done, PAGE_REST);
  }

  back.onclick = hide;
  document.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });
  page.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focus = [...page.querySelectorAll('button, input, textarea')].filter((n) => !n.disabled);
    if (!focus.length) return;
    const first = focus[0];
    const last = focus[focus.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  return { open: show, close: hide };
}


/* ---------- Social sheets: player, invite, share ----------
   The repo opens a player profile, an invite-to-club sheet and a share sheet
   over the social page. The page owns those the same way: one modal card over a
   blurred scrim, closed with its ×, the backdrop or Escape. */

let sheet = null;
let sheetT = 0;

function closeSheet() {
  if (!sheet) return;
  const card = sheet;
  sheet = null;
  card.classList.remove('is-on');
  const done = () => card.root.remove();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) done();
  else sheetT = setTimeout(done, 240);
}

function openSheet(title, body) {
  closeSheet();
  const root = el('div', 'modal');
  const scrim = el('div', 'modal-scrim');
  const card = el('section', 'modal-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', title);

  const head = el('header', 'modal-head');
  head.appendChild(el('h2', 'modal-title', title));
  const close = el('button', 'modal-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.appendChild(icon('i-x'));
  close.onclick = closeSheet;
  head.appendChild(close);
  card.append(head, body);
  root.append(scrim, card);
  scrim.onclick = closeSheet;
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('is-on'));
  close.focus({ preventScroll: true });
  sheet = root;
  sheet.root = root;
}

function playerFace(p) {
  const b = el('button', 'soc-facebtn');
  b.type = 'button';
  b.setAttribute('aria-label', 'Open @' + p.handle);
  b.appendChild(avatar(p.name, p.theme));
  b.onclick = () => showPlayer(p);
  return b;
}

function showPlayer(p) {
  const body = el('div', 'modal-body');
  const id = el('div', 'profile-top');
  const face = avatar(p.name, p.theme);
  face.style.width = face.style.height = '58px';
  const who = el('div');
  who.appendChild(el('h3', 'card-title', '@' + p.handle));
  who.appendChild(el('p', 'page-sub', `${p.name} · ${gameName(p.theme)}`));
  who.appendChild(el('p', 'profile-meta', `${p.role} · ${p.region} · ${p.vibe}`));
  id.append(face, who);
  body.appendChild(id);

  const status = el('p', 'profile-meta');
  const dot = el('i', 'soc-dot');
  dot.dataset.state = p.status;
  status.append(dot, p.status === 'in-game' ? 'Live now' : statusLabel[p.status], ' · ' + p.region);
  body.appendChild(status);

  const acted = el('div', 'modal-acts');
  const add = el('button', 'btn ' + (p.friend ? 'btn--ghost' : 'btn--primary'), p.friend ? 'Friends' : 'Add friend');
  add.type = 'button';
  add.onclick = () => { p.friend = !p.friend; closeSheet(); ctx.rerender(); };
  const msg = el('button', 'btn btn--ghost');
  msg.type = 'button';
  msg.append(icon('i-chat'), el('span', '', 'Message'));
  msg.onclick = () => { closeSheet(); ctx.toast('Opening a message to @' + p.handle); };
  acted.append(add, msg);
  body.appendChild(acted);

  openSheet('Player', body);
}

function inviteSheet(p) {
  const body = el('div', 'modal-body');
  body.appendChild(el('p', 'page-sub', 'Invite @' + p.handle + ' to one of your clubs'));
  const list = el('div', 'modal-acts modal-acts--stack');
  SOCIAL.clubs.forEach((c) => {
    const b = el('button', 'btn btn--ghost btn--wide');
    b.type = 'button';
    b.append(artTile(c.theme, 'xs'), el('span', '', c.tag));
    b.onclick = () => { closeSheet(); ctx.toast('Invited @' + p.handle + ' to ' + c.tag); };
    list.appendChild(b);
  });
  body.appendChild(list);
  openSheet('Invite to club', body);
}

function shareSheet(post) {
  const body = el('div', 'modal-body');
  const copy = el('button', 'btn btn--primary btn--wide', 'Copy the post');
  copy.type = 'button';
  copy.onclick = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(post.text)
        .then(() => { closeSheet(); ctx.toast('Copied to the clipboard'); })
        .catch(() => ctx.toast('Could not copy the post'));
    } else ctx.toast('Copy is not available here');
  };
  body.appendChild(copy);
  body.appendChild(el('p', 'side-label', 'Share to a club'));
  const list = el('div', 'modal-acts modal-acts--stack');
  SOCIAL.clubs.forEach((c) => {
    const b = el('button', 'btn btn--ghost btn--wide');
    b.type = 'button';
    b.append(artTile(c.theme, 'xs'), el('span', '', c.tag));
    b.onclick = () => { closeSheet(); ctx.toast('Shared to ' + c.tag); };
    list.appendChild(b);
  });
  body.appendChild(list);
  openSheet('Share', body);
}

/* Escape closes a sheet before it closes the page. */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !sheet) return;
  e.stopPropagation();
  closeSheet();
}, true);
