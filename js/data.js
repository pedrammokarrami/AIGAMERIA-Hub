/* AIGAMERIA content model: theme names, alias routing and the analysis read. */

import { hash } from './hash.js';

export const THEME_META = {
  tactical: { id: 'tactical', name: 'Tactical Command', accent: '#ff9f43', accent2: '#ff3e8a' },
  mw: { id: 'mw', name: 'Modern Warfare', accent: '#a6e36a', accent2: '#ff8a3d' },
  football: { id: 'football', name: 'EA Sports FC', accent: '#6dffa0', accent2: '#ffd34d' },
  rdr: { id: 'rdr', name: 'Red Dead Redemption 2', accent: '#ffb35a', accent2: '#ff6b52' },
  cs: { id: 'cs', name: 'Counter-Strike 2', accent: '#ffbe2e', accent2: '#5aa2ff' },
  scifi: { id: 'scifi', name: 'Sci-Fi Battlefield', accent: '#c78bff', accent2: '#ff5fa8' },
  crimson: { id: 'crimson', name: 'Crimson Desert', accent: '#f2545b', accent2: '#e6b464' },
  valorant: { id: 'valorant', name: 'Valorant', accent: '#ff4655', accent2: '#7ef0d0' },
  neon: { id: 'neon', name: 'Neon City', accent: '#ff5ad0', accent2: '#5ce1ff' },
  elden: { id: 'elden', name: 'Elden Ring', accent: '#d8b26a', accent2: '#8ac6ff' },
  br: { id: 'br', name: 'Battle Royale', accent: '#ffc247', accent2: '#ff6b52' },
  racing: { id: 'racing', name: 'Motorsport', accent: '#ff6b3d', accent2: '#5ce1ff' },
  horror: { id: 'horror', name: 'Horror Survival', accent: '#9fd8b0', accent2: '#ff5a5f' },
  moba: { id: 'moba', name: 'MOBA Arena', accent: '#57e0c0', accent2: '#ffd166' },
  platform: { id: 'platform', name: 'Stylized Adventure', accent: '#7ad7ff', accent2: '#ffd166' },
  fighting: { id: 'fighting', name: 'Fighting Arena', accent: '#ff7a5c', accent2: '#ffd166' },
};

const ALIASES = {
  mw: ['cod', 'call of duty', 'modern warfare', 'warfare', 'warzone', 'mw', 'mw2', 'mw3', 'resurgence'],
  football: ['football', 'soccer', 'fifa', 'ea fc', 'eafc', 'fc', 'fc24', 'fc25', 'fc26', 'ultimate team'],
  rdr: ['red dead', 'red dead redemption', 'read dead', 'rdr', 'rdr2', 'western', 'cowboy', 'posse'],
  cs: ['cs', 'cs2', 'csgo', 'counter', 'counter strike', 'premier', 'mirage', 'inferno', 'awp'],
  scifi: ['sci fi', 'scifi', 'space', 'halo', 'destiny', 'starfield', 'mech', 'orbital'],
  crimson: ['crimson', 'crimson desert', 'cripson', 'pearl abyss', 'pywel', 'kliff'],
  valorant: ['valorant', 'valo', 'riot', 'jett', 'sova', 'ascent', 'spike rush'],
  neon: ['gta', 'gta 5', 'gta v', 'gta 6', 'grand theft auto', 'cyberpunk', 'night city', 'watch dogs'],
  elden: ['elden', 'elden ring', 'tarnished', 'souls', 'dark souls', 'sekiro', 'witcher'],
  br: ['battle royale', 'royale', 'fortnite', 'apex', 'pubg', 'extraction', 'last circle'],
  racing: ['racing', 'race', 'motorsport', 'f1', 'forza', 'gran turismo', 'rally', 'circuit'],
  horror: ['horror', 'resident evil', 'silent hill', 'dead space', 'outlast', 'asylum', 'survival'],
  moba: ['moba', 'league', 'dota', 'smite', 'mobile legends', 'lane', 'rts', 'strategy'],
  platform: ['platformer', 'mario', 'sonic', 'celeste', 'hollow knight', 'rayman', 'collectathon'],
  fighting: ['fighting', 'street fighter', 'tekken', 'mortal kombat', 'smash', 'brawler', 'combo'],
  tactical: ['tactical', 'command', 'comms', 'hub'],
};

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const NORM = {};
for (const [id, list] of Object.entries(ALIASES)) NORM[id] = list.map(norm).filter(Boolean);

/* Levenshtein distance with two rolling rows. */
function lev(a, b) {
  const n = b.length;
  let prev = new Array(n + 1);
  let cur = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    const t = prev;
    prev = cur;
    cur = t;
  }
  return prev[n];
}

const AUTO = 0.62; // at or above this a query routes to a game on its own

function scoreAlias(n, cand, toks) {
  if (n === cand) return 1;
  if (cand.includes(' ')) {
    if (n.startsWith(cand + ' ')) return 0.96;
    if (n.endsWith(' ' + cand) || n.includes(' ' + cand + ' ')) return 0.94;
    return 0;
  }
  if (toks.includes(cand)) return 0.92;
  if (cand.length < 3) return 0;
  let best = 0;
  for (const t of toks) {
    if (t.length < 3) continue;
    if (cand.startsWith(t)) best = Math.max(best, 0.83);
    if (t.length > cand.length && t.startsWith(cand)) best = Math.max(best, 0.8);
    if (t.length < 4) continue;
    const d = lev(t, cand);
    if (d <= (Math.max(t.length, cand.length) >= 8 ? 2 : 1)) best = Math.max(best, 0.8 - 0.11 * d);
  }
  return best;
}

export function scoreTheme(q, id) {
  const n = norm(q);
  if (!n) return 0;
  const toks = n.split(' ');
  let best = 0;
  for (const cand of NORM[id] || []) {
    const s = scoreAlias(n, cand, toks);
    if (s > best) best = s;
    if (best >= 0.99) break;
  }
  return best;
}

const IDS = Object.keys(THEME_META);

/* The catalogue the artwork rail walks through. */
export const GAMES = IDS.map((id) => ({ id, name: THEME_META[id].name }));

/* Theme id for a query, or null when nothing matches. */
export function matchGame(q) {
  const n = norm(q);
  if (!n) return null;
  let best = null;
  let bestScore = 0;
  for (const id of IDS) {
    const s = scoreTheme(q, id);
    if (s > bestScore) {
      bestScore = s;
      best = id;
    }
  }
  return bestScore >= AUTO ? best : null;
}

export const BRIEFS = {
  tactical: {
    title: 'Your tactical read is ready',
    body: 'Across your last 12 matches you win the first fight but lose map control after minute eight.',
    metrics: [{ v: '41%', l: 'Aim accuracy' }, { v: '214ms', l: 'Reaction' }, { v: '61%', l: 'Map control' }],
  },
  mw: {
    title: 'Warzone review loaded',
    body: 'Late-circle rotations cost you the most. Your slide-cancel timing is already in the top tier.',
    metrics: [{ v: '27%', l: 'Headshot rate' }, { v: '0.62s', l: 'Time to kill' }, { v: '74', l: 'Rotation score' }],
  },
  football: {
    title: 'Match report is ready',
    body: 'You keep the ball well but drop deep after the 70th minute. Pressing triggers are the fix.',
    metrics: [{ v: '86%', l: 'Pass accuracy' }, { v: '58%', l: 'Possession' }, { v: '7.2km', l: 'Sprint load' }],
  },
  rdr: {
    title: 'Frontier ledger is ready',
    body: 'Your Dead Eye windows are clean, but posse fights fall apart without a rally point. Set one.',
    metrics: [{ v: '63%', l: 'Dead Eye use' }, { v: '0.41s', l: 'Draw time' }, { v: '89', l: 'Horse bond' }],
  },
  cs: {
    title: 'Premier demo decoded',
    body: 'Your opening duels win at 58%, but third-round buys lose the economy twice a map. Save once.',
    metrics: [{ v: '58%', l: 'Opening duels' }, { v: '74%', l: 'Utility damage' }, { v: '1.14', l: 'K/D' }],
  },
  scifi: {
    title: 'Battle log decoded',
    body: 'You hold power weapons well but leave shields down between fights. Vehicle entries are your edge.',
    metrics: [{ v: '72%', l: 'Shield uptime' }, { v: '3 of 5', l: 'Power weapons' }, { v: '11', l: 'Best streak' }],
  },
  crimson: {
    title: 'Crimson Desert field log is ready',
    body: 'Your parries land, then stamina drains before the third phase. Trade two hits, breathe, re-engage.',
    metrics: [{ v: '82%', l: 'Parry rate' }, { v: '0.28s', l: 'Dodge window' }, { v: '4 of 7', l: 'Boss phases' }],
  },
  valorant: {
    title: 'Agent review is ready',
    body: 'You win the first contact, then retakes stall without smokes. Bank one utility for the post-plant.',
    metrics: [{ v: '47%', l: 'First blood' }, { v: '0.71', l: 'Util / round' }, { v: '62%', l: 'Retakes' }],
  },
  neon: {
    title: 'Night city report is ready',
    body: 'Your getaways are clean, but heat spikes on the second score. Swap plates before the bridge.',
    metrics: [{ v: '82%', l: 'Clean escapes' }, { v: '3.1', l: 'Heat stars' }, { v: '$41k', l: 'Take' }],
  },
  elden: {
    title: 'Tarnished field log is ready',
    body: 'Your rolls are late in the second phase and flasks run dry. Trade one hit, reset spacing.',
    metrics: [{ v: '74%', l: 'Roll timing' }, { v: '12', l: 'Bosses down' }, { v: '3', l: 'Flasks left' }],
  },
  br: {
    title: 'Drop report is ready',
    body: 'Your landing is contested and your rotate is a minute late. Take the ridge before the storm closes.',
    metrics: [{ v: '21%', l: 'Win rate' }, { v: '1.4', l: 'K/D' }, { v: '68', l: 'Placement avg' }],
  },
  racing: {
    title: 'Telemetry synced',
    body: 'Braking into turn three costs you two tenths a lap. Trail the brake and get on the throttle earlier.',
    metrics: [{ v: '1:42.3', l: 'Best lap' }, { v: '92%', l: 'Throttle' }, { v: '+0.18s', l: 'Delta' }],
  },
  horror: {
    title: 'Survival log is ready',
    body: 'You keep the beam too wide and ammo dies before the second encounter. Sweep, then listen.',
    metrics: [{ v: '41%', l: 'Accuracy' }, { v: '9 min', l: 'Survived' }, { v: '2 of 3', l: 'Items' }],
  },
  moba: {
    title: 'Lane report is ready',
    body: 'Wave control is clean, but rotations arrive four seconds late. Push the wave before you move.',
    metrics: [{ v: '68%', l: 'CS at 10' }, { v: '4.2', l: 'KDA' }, { v: '71', l: 'Vision score' }],
  },
  platform: {
    title: 'Run summary is ready',
    body: 'You collect well, then lose time on the second island. Chain the bounce, skip the low route.',
    metrics: [{ v: '98%', l: 'Collectibles' }, { v: '12:04', l: 'Clear time' }, { v: '3', l: 'Deaths' }],
  },
  fighting: {
    title: 'Match breakdown is ready',
    body: 'Neutral is strong, wake-up is not. Block once more before you press, then take the whiff punish.',
    metrics: [{ v: '62%', l: 'Neutral wins' }, { v: '0.72', l: 'Hitbox rate' }, { v: '3', l: 'Comebacks' }],
  },
};

/* A read for a world the catalogue does not know: its words pick the closest
   theme, and the hash settles the rest. */
const BRIEF_WORDS = [
  [/race|racing|motor|forza|f1|rally/i, 'racing'],
  [/chess|strategy|moba|dota|league|rts|clash/i, 'moba'],
  [/forest|mist|mountain|horror|survival|asylum/i, 'horror'],
  [/west|red dead|cowboy|outlaw|frontier|canyon/i, 'rdr'],
  [/fantasy|soul|elden|sword|dragon|castle|witcher/i, 'elden'],
  [/space|sci|halo|destiny|star|mech|orbit|alien/i, 'scifi'],
  [/football|soccer|fifa|sport|stadium/i, 'football'],
  [/royale|fortnite|apex|pubg/i, 'br'],
  [/platform|jump|mario|sonic/i, 'platform'],
  [/fight|tekken|brawl|arena/i, 'fighting'],
  [/city|gta|cyber|neon|heist/i, 'neon'],
  [/war|shoot|fps|tactical|strike|ops|squad|valor/i, 'tactical'],
];

export function briefFor(title) {
  const text = String(title || '');
  for (const [re, id] of BRIEF_WORDS) {
    if (re.test(text) && BRIEFS[id]) return BRIEFS[id];
  }
  return BRIEFS[IDS[hash(text.toLowerCase()) % IDS.length]] || BRIEFS.tactical;
}


/* The Social page: a full screen of its own, opened by the SOCIAL node.
   Players, posts and clubs, plus the layered artwork tile of each world. */
export const ART = {
  tactical: { a: ['#0f5a72', '#062a38'], short: 'TACTICAL', glyph: 'i-target', online: '12.4k', modes: '5 modes' },
  mw: { a: ['#4b5f2a', '#1f2a0c'], short: 'MODERN', glyph: 'i-bolt', online: '48.2k', modes: '6 modes' },
  football: { a: ['#1f7a4a', '#0a2a1a'], short: 'EA FC', glyph: 'i-star', online: '22.9k', modes: '4 modes' },
  rdr: { a: ['#8a4a1a', '#331708'], short: 'RED DEAD', glyph: 'i-target', online: '9.8k', modes: '5 modes' },
  cs: { a: ['#8a6a12', '#332505'], short: 'CS2', glyph: 'i-arena', online: '31.7k', modes: '5 modes' },
  scifi: { a: ['#4a2a8a', '#170a2c'], short: 'SCI-FI', glyph: 'i-bolt', online: '7.3k', modes: '4 modes' },
  crimson: { a: ['#7a1a20', '#280608'], short: 'CRIMSON', glyph: 'i-coach', online: '14.1k', modes: '5 modes' },
  valorant: { a: ['#7a1a2a', '#2a060e'], short: 'VALORANT', glyph: 'i-target', online: '18.6k', modes: '4 modes' },
  neon: { a: ['#5a1a5a', '#1e0822'], short: 'NEON CITY', glyph: 'i-social', online: '11.2k', modes: '3 modes' },
  elden: { a: ['#6a5220', '#241a06'], short: 'ELDEN RING', glyph: 'i-star', online: '15.9k', modes: '4 modes' },
  br: { a: ['#6a4a1a', '#241706'], short: 'ROYALE', glyph: 'i-play', online: '26.4k', modes: '3 modes' },
  racing: { a: ['#7a2a10', '#280b04'], short: 'MOTORSPORT', glyph: 'i-bolt', online: '8.7k', modes: '4 modes' },
  horror: { a: ['#1a3a2a', '#06120c'], short: 'HORROR', glyph: 'i-coach', online: '5.1k', modes: '3 modes' },
  moba: { a: ['#0f4a40', '#041a16'], short: 'MOBA', glyph: 'i-arena', online: '6.8k', modes: '4 modes' },
  platform: { a: ['#1a4a6a', '#061a28'], short: 'PLATFORMER', glyph: 'i-play', online: '4.2k', modes: '3 modes' },
  fighting: { a: ['#6a2a1a', '#240c06'], short: 'FIGHTING', glyph: 'i-star', online: '3.9k', modes: '3 modes' },
  fallback: { a: ['#2a3a5a', '#0c1224'], short: 'COMMAND', glyph: 'i-play', online: '—', modes: '3 modes' },
};

export const SOCIAL = {
  players: [
    { id: 'p1', name: 'Rhea Voss', handle: 'rhea.voss', theme: 'tactical', status: 'in-game', role: 'IGL · Premier', region: 'EU', vibe: 'Ranked', request: true },
    { id: 'p2', name: 'Hana Sato', handle: 'hana.sato', theme: 'cs', status: 'in-game', role: 'AWPer · Wingman', region: 'APAC', vibe: 'Ranked', request: true },
    { id: 'p3', name: 'Marcus Trell', handle: 'trell', theme: 'mw', status: 'online', role: 'Warzone rotations', region: 'NA', vibe: 'Casual' },
    { id: 'p4', name: 'June Aldridge', handle: 'june.aldridge', theme: 'rdr', status: 'away', role: 'Posse lead', region: 'NA', vibe: 'Chill' },
    { id: 'p5', name: 'Sera Vane', handle: 'sera.vane', theme: 'crimson', status: 'online', role: 'Parry coach', region: 'EU', vibe: 'Coach' },
    { id: 'p6', name: 'Dex Marlowe', handle: 'dex.marlowe', theme: 'racing', status: 'offline', role: 'Trail braking', region: 'EU', vibe: 'Ranked' },
    { id: 'p7', name: 'Kira Solace', handle: 'kira.solace', theme: 'tactical', status: 'online', role: 'Duelist entry', region: 'EU', vibe: 'Casual' },
  ],
  posts: [
    { id: 's1', who: 'p1', theme: 'tactical', time: '12m', score: 48, text: 'First contact at B is cleaner when the whole squad holds the smoke. We won 4 of 5 retakes tonight.', replies: 6 },
    { id: 's2', who: 'p2', theme: 'cs', time: '1h', score: 31, text: 'Wingman ladder climbed to the top 3% on Mirage only. Utility first, aim second.', replies: 3 },
    { id: 's3', who: 'p3', theme: 'mw', time: '2h', score: 22, text: 'The circle ended our buy again. Next run we bank the loadout before the second zone.', replies: 5 },
    { id: 's4', who: 'p4', theme: 'rdr', time: '4h', score: 18, text: 'Dead Eye windows are clean now. Posse fights still fall apart without a rally point.', replies: 2 },
    { id: 's5', who: 'p5', theme: 'crimson', time: '6h', score: 41, text: 'Parry timings logged for all seven phases. Phase three is the wall, two trades then reset.', replies: 7 },
    { id: 's6', who: 'p6', theme: 'racing', time: '1d', score: 27, text: 'Braking 8 m later into turn three found two tenths. Telemetry is in the Grid club.', replies: 4 },
  ],
  clubs: [
    { id: 'c1', tag: 'Tactical Ops', theme: 'tactical', online: 12, members: 48 },
    { id: 'c2', tag: 'Night Watch', theme: 'cs', online: 8, members: 32 },
    { id: 'c3', tag: 'Frontier Posse', theme: 'rdr', online: 5, members: 21 },
    { id: 'c4', tag: 'Grid', theme: 'racing', online: 9, members: 26 },
    { id: 'c5', tag: 'Ashen Keep', theme: 'crimson', online: 6, members: 18 },
  ],
};


/* The account, the notification tray and the social page's artwork, from the
   Petros Connection seed: current user, notifications, players, posts, clubs. */
export const PROFILE = {
  handle: '@petros.kar',
  name: 'Petros Karami',
  mainTag: 'Tactical Command',
  role: 'IGL · Premier',
  region: 'EU',
  level: 62,
  stats: [
    { v: '41%', l: 'Aim accuracy' },
    { v: '214ms', l: 'Reaction' },
    { v: '61%', l: 'Map control' },
    { v: '12', l: 'Matches' },
  ],
};

export const NOTIFICATIONS = [
  { id: 'n1', theme: 'tactical', title: 'Rhea Voss accepted your invite', meta: 'Tactical Ops · 2 min ago', unread: true },
  { id: 'n2', theme: 'cs', title: 'Night Watch starts in 20 minutes', meta: 'Wingman ladder · 18 min ago', unread: true },
  { id: 'n3', theme: 'crimson', title: 'Sera Vane shared a field log', meta: 'Crimson Desert · 1 h ago', unread: true },
  { id: 'n4', theme: 'football', title: 'Match report is ready to review', meta: 'EA Sports FC · 3 h ago', unread: false },
  { id: 'n5', theme: 'racing', title: 'Telemetry from your last stint synced', meta: 'Motorsport · yesterday', unread: false },
  { id: 'n6', theme: 'rdr', title: 'Frontier Posse invited you', meta: 'Red Dead Redemption 2 · 2 days ago', unread: false },
];

