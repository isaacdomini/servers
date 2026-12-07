'use strict';
/* Kitchen display: an Apple Home-style touch dashboard for the kitchen Nest Hub. */

// ------------------------------------------------------------------ icons (SF Symbols-ish line icons)
const I = {
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  ceiling: '<path d="M12 2v5"/><path d="M4.5 15a7.5 7.5 0 0 1 15 0z"/><path d="M10 18a2 2 0 0 0 4 0"/>',
  counter: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M7 12l-1.2 3M12 12v3M17 12l1.2 3"/><path d="M3 20h18"/>',
  hood: '<path d="M10 3h4v5h-4z"/><path d="M10 8l-6 7h16l-6-7"/><path d="M8 19v1M12 19v1M16 19v1"/>',
  dining: '<path d="M6 3v6a3 3 0 0 0 6 0V3M9 12v9"/><path d="M18 21V3c-2 1-3.5 4-3.5 9H18"/>',
  sofa: '<path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3"/><path d="M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/><path d="M5 19v2M19 19v2"/>',
  fan: '<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4C11 7 12 3.5 15 3.8c2.6.3 2.4 4-1.6 6.2M13.6 12.6c3.4 1 5.9 3.6 4.1 6-1.5 2.1-4.7.2-5.2-4.3M10.5 12.8c-2.5 2.5-6 3.2-7.1.4-.9-2.4 2.5-4 6.5-2.6"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  xmas: '<path d="M12 2l4 6h-2.5l4 5H15l4.5 6h-15L9 13H6.5l4-5H8z"/><path d="M12 19v3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  lockopen: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 7.7-1.5"/>',
  garage: '<path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-9h10v9M7 15h10M7 18h10"/>',
  garageopen: '<path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-9h10M7 15h10"/>',
  porch: '<path d="M12 2v2M8 6h8l-1 2H9z"/><rect x="8.5" y="8" width="7" height="10" rx="1"/><path d="M10 21h4M12 18v3"/>',
  tree: '<path d="M12 22v-5"/><path d="M12 2a5 5 0 0 0-4.6 7A4.5 4.5 0 0 0 8 17h8a4.5 4.5 0 0 0 .6-9A5 5 0 0 0 12 2z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  off: '<path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
  thermo: '<path d="M10 4a2 2 0 0 1 4 0v10.3a4 4 0 1 1-4 0z"/><path d="M12 9v8"/>',
  flame: '<path d="M12 22c4 0 7-2.7 7-6.8 0-3.3-2.2-5.7-4-7.7-.4 2-1.5 3.3-3 3.8.4-3.6-1.4-6.8-4-9.3C8 6.5 5 9.6 5 15.2 5 19.3 8 22 12 22z"/>',
  snow: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/>',
  auto: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
  next: '<path d="M4 6l8 6-8 6zM12 6l8 6-8 6z" fill="currentColor" stroke="none"/>',
  prev: '<path d="M20 6l-8 6 8 6zM12 6l-8 6 8 6z" fill="currentColor" stroke="none"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  speaker: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><circle cx="12" cy="14.5" r="3.2"/><circle cx="12" cy="7" r="1"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="2.5"/><path d="M16 10l6-3v10l-6-3"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  car: '<path d="M3 17v-4l2.2-5.2A2 2 0 0 1 7 6.5h10a2 2 0 0 1 1.8 1.3L21 13v4H3z"/><path d="M3 13h18"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2.5M9.5 2.5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor" stroke="none"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/>',
};
const svg = (name, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[name] || I.bulb}</svg>`;

// Colored weather glyphs
const SUN = '<circle cx="12" cy="12" r="4.2" fill="#ffd60a"/><g stroke="#ffd60a" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g>';
const CLOUD = (y = 0, c = '#f2f2f7') => `<path transform="translate(0 ${y})" d="M7.5 19h9.6a3.9 3.9 0 0 0 .5-7.8 5.6 5.6 0 0 0-10.8 1.3A3.3 3.3 0 0 0 7.5 19z" fill="${c}"/>`;
function wxIcon(c, cls = 'wx') {
  const night = c === 'clear-night';
  const map = {
    sunny: SUN,
    'clear-night': '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5z" fill="#e5e5ea"/>',
    partlycloudy: '<g transform="translate(-3.5 -4) scale(.8)">' + SUN + '</g>' + CLOUD(1.5),
    cloudy: '<path d="M10 13h7.5a3 3 0 0 0 .3-6 4.2 4.2 0 0 0-8.1 1A2.6 2.6 0 0 0 10 13z" fill="#aeaeb2"/>' + CLOUD(1.5),
    fog: CLOUD(-3) + '<g stroke="#c7c7cc" stroke-width="1.8" stroke-linecap="round"><path d="M5 19.5h14M7 22h10"/></g>',
    rainy: CLOUD(-3) + '<g stroke="#64d2ff" stroke-width="1.8" stroke-linecap="round"><path d="M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5"/></g>',
    pouring: CLOUD(-3) + '<g stroke="#0a84ff" stroke-width="2" stroke-linecap="round"><path d="M7.5 18l-1.5 4M11.5 18l-1.5 4M15.5 18l-1.5 4M19 18l-1 2.5"/></g>',
    snowy: CLOUD(-3) + '<g fill="#fff"><circle cx="8" cy="19.5" r="1.1"/><circle cx="12" cy="21" r="1.1"/><circle cx="16" cy="19.5" r="1.1"/></g>',
    'snowy-rainy': CLOUD(-3) + '<g fill="#fff"><circle cx="8" cy="19.5" r="1.1"/><circle cx="16" cy="19.5" r="1.1"/></g><path d="M12.5 18.5l-1 2.5" stroke="#64d2ff" stroke-width="1.8" stroke-linecap="round"/>',
    lightning: CLOUD(-3) + '<path d="M12.5 16l-2.5 4h2.5l-1 3.5 3.5-5h-2.5l1-2.5z" fill="#ffd60a"/>',
    'lightning-rainy': CLOUD(-3) + '<path d="M12.5 16l-2.5 4h2.5l-1 3.5 3.5-5h-2.5l1-2.5z" fill="#ffd60a"/><path d="M7.5 18.5l-1 2.5M17.5 18.5l-1 2.5" stroke="#64d2ff" stroke-width="1.8" stroke-linecap="round"/>',
    windy: '<g stroke="#e5e5ea" stroke-width="1.9" stroke-linecap="round" fill="none"><path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h8"/></g>',
    hail: CLOUD(-3) + '<g fill="#d1d1d6"><circle cx="8" cy="19.5" r="1.2"/><circle cx="12" cy="21" r="1.2"/><circle cx="16" cy="19.5" r="1.2"/></g>',
  };
  map['windy-variant'] = map.windy; map.exceptional = map.cloudy;
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${map[c] || (night ? map['clear-night'] : map.cloudy)}</svg>`;
}
const WX_NAME = { 'clear-night': 'Clear', cloudy: 'Cloudy', exceptional: 'Unusual Weather', fog: 'Fog', hail: 'Hail', lightning: 'Thunderstorms',
  'lightning-rainy': 'Thunderstorms', partlycloudy: 'Partly Cloudy', pouring: 'Heavy Rain', rainy: 'Rain', snowy: 'Snow', 'snowy-rainy': 'Sleet',
  sunny: 'Sunny', windy: 'Windy', 'windy-variant': 'Windy' };

// ------------------------------------------------------------------ helpers
const $ = (s, el = document) => el.querySelector(s);
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
             set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
async function api(path, body) {
  const r = await fetch(path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
  return j;
}
let toastT;
function toast(msg, ic = 'warn') {
  const t = $('#toast'); t.innerHTML = svg(ic) + '<span></span>'; t.lastChild.textContent = msg;
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200);
}
const fmtTime = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const hour12 = d => { let hh = d.getHours() % 12 || 12; return { hm: `${hh}:${String(d.getMinutes()).padStart(2, '0')}`, ap: d.getHours() < 12 ? 'AM' : 'PM' }; };
const deg = v => (v == null || isNaN(v)) ? '--' : Math.round(Number(v)) + '°';
const firstName = n => (n || '').split(' ')[0];

// Press feedback, tap vs long-press, and drag-safe taps inside a scrolling view.
function pressable(el, { tap, hold }) {
  el.classList.add('pressable');
  let t0, timer, held, x0, y0, moved = true;
  el.addEventListener('pointerdown', e => {
    held = false; moved = false; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); el.classList.add('down');
    if (hold) timer = setTimeout(() => { held = true; el.classList.remove('down'); navigator.vibrate?.(15); hold(); }, 480);
  });
  el.addEventListener('pointermove', e => {
    if (Math.abs(e.clientX - x0) > 12 || Math.abs(e.clientY - y0) > 12) { moved = true; clearTimeout(timer); el.classList.remove('down'); }
  });
  const end = () => { clearTimeout(timer); el.classList.remove('down'); };
  el.addEventListener('pointerup', () => { end(); const ok = !held && !moved; moved = true; if (ok && tap) tap(); });
  el.addEventListener('pointercancel', () => { end(); moved = true; });
  el.addEventListener('pointerleave', end);
  el.addEventListener('contextmenu', e => e.preventDefault());
  return el;
}

// ------------------------------------------------------------------ state
const S = {
  cfg: null, st: {}, tab: 'home', binds: [], railBinds: [], weather: null, events: [], todo: [], pending: new Map(),
  speaker: null, playlists: null, live: false, version: null,
};
const st = id => S.st[id];
const isDead = id => { const s = st(id); return !s || s.s === 'unavailable' || s.s === 'unknown' && !/^(script|button|scene)\./.test(id); };
const nameOf = id => (S.cfg.names || {})[id] || (st(id)?.friendly_name || id.split('.')[1].replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())).replace(/\s+lights?$/i, '') || id;
// Rebuild a widget only when its inputs change (rebuilding under a finger swallows taps).
const memoBind = (key, fn, rail) => { let last; bind(() => { const k = JSON.stringify(key()); if (k === last) return; last = k; fn(); }, rail); };
function bind(fn, rail = false) { (rail ? S.railBinds : S.binds).push(fn); try { fn(); } catch (e) { console.error(e); } }
function refresh() {
  for (const f of [...S.railBinds, ...S.binds]) { try { f(); } catch (e) { console.error(e); } }
}
let rq = false;
const scheduleRefresh = () => { if (rq) return; rq = true; requestAnimationFrame(() => { rq = false; refresh(); }); };

// ------------------------------------------------------------------ live connection (SSE)
function connect() {
  const es = new EventSource('/api/k/stream');
  es.onmessage = ev => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.type === 'snapshot') {
      if (S.version && m.version !== S.version) return location.reload();  // server updated → load new page
      S.version = m.version; S.st = m.states; S.live = true;
    } else if (m.type === 'state') {
      const prev = S.st[m.id];
      if (m.s) S.st[m.id] = m.s; else delete S.st[m.id];
      S.pending.delete(m.id);
      onStateChange(m.id, prev, m.s);
    }
    scheduleRefresh();
  };
  es.onerror = () => { S.live = false; scheduleRefresh(); };
}
function onStateChange(id, prev, cur) {
  const db = S.cfg.doorbell;
  if (db && db.triggers.includes(id) && cur?.s === 'on' && prev?.s !== 'on') doorbell(id);
}

// ------------------------------------------------------------------ actions
async function act(id, action, value) {
  try { await api('/api/k/action', { id, action, value }); }
  catch (e) {
    S.pending.delete(id); scheduleRefresh();
    toast(/no response/i.test(e.message) ? `${nameOf(id)} isn't responding` : e.message);
    throw e;
  }
}
function tileTap(t) {
  const id = t.id, s = st(id), d = id.split('.')[0];
  if (isDead(id)) return toast(`${t.name || nameOf(id)} isn't responding right now`);
  if (d === 'lock') {
    if (s.s === 'locked') return confirmSheet({ title: `Unlock ${t.name}?`, text: 'The door will be unlocked.', ok: 'Unlock', cls: 'danger', icon: 'lockopen' }, () => act(id, 'unlock').catch(() => {}));
    S.pending.set(id, 'locking'); scheduleRefresh(); return act(id, 'lock').catch(() => {});
  }
  if (d === 'cover') {
    const open = s.s === 'open' || s.s === 'opening';
    return confirmSheet({ title: `${open ? 'Close' : 'Open'} ${t.name}?`, text: open ? 'Make sure nothing is in the way.' : 'The door will open.',
      ok: open ? 'Close' : 'Open', cls: open ? 'go' : 'danger', icon: open ? 'garage' : 'garageopen' }, () => act(id, open ? 'close' : 'open').catch(() => {}));
  }
  if (d === 'script') {
    S.pending.set(id, 'run'); scheduleRefresh(); setTimeout(() => { S.pending.delete(id); scheduleRefresh(); }, 1500);
    return act(id, 'run').then(() => toast(`${t.name} sent`, 'check')).catch(() => {});
  }
  if (d === 'climate') return go('climate');
  // lights / switches / fans: optimistic toggle
  S.pending.set(id, s.s === 'on' ? 'off' : 'on'); scheduleRefresh();
  navigator.vibrate?.(10);
  act(id, 'toggle').catch(() => {});
}
function tileHold(t) {
  const s = st(t.id), d = t.id.split('.')[0];
  if (isDead(t.id)) return tileTap(t);
  if (d === 'light' && s.dimmable) return brightnessSheet(t);
  if (d === 'fan') return fanSheet(t);
  tileTap(t);
}

// ------------------------------------------------------------------ tiles
function tileState(t) {
  const id = t.id, s = st(id), d = id.split('.')[0], p = S.pending.get(id);
  if (isDead(id)) return { on: false, dead: true, text: 'No Response' };
  const on = p ? p === 'on' : s.s === 'on';
  switch (d) {
    case 'light': return { on, text: on ? (s.dimmable && s.brightness && !p ? Math.round(s.brightness / 2.55) + '%' : 'On') : 'Off' };
    case 'fan': return { on, text: on ? (s.percentage && !p ? s.percentage + '%' : 'On') : 'Off' };
    case 'switch': case 'input_boolean': return { on, text: on ? 'On' : 'Off' };
    case 'script': return { on: s.s === 'on' || p === 'run', busy: s.s === 'on' || p === 'run', text: s.s === 'on' || p === 'run' ? 'Sending…' : (t.status || 'Tap to run') };
    case 'lock': {
      const v = p || s.s;
      return { on: v === 'locked', busy: /ing$/.test(v), icon: v === 'locked' || v === 'locking' ? 'lock' : 'lockopen',
        text: { locked: 'Locked', unlocked: 'Unlocked', locking: 'Locking…', unlocking: 'Unlocking…', jammed: 'Jammed', open: 'Open' }[v] || v, warn: v === 'unlocked' || v === 'jammed' };
    }
    case 'cover': {
      const open = s.s !== 'closed';
      return { on: open, busy: /ing$/.test(s.s), icon: open ? 'garageopen' : 'garage', text: s.s[0].toUpperCase() + s.s.slice(1), warn: open };
    }
    default: return { on, text: s.s };
  }
}
function tile(t, showRoom = true) {
  const d = t.id.split('.')[0];
  const ic = h('div', { class: 'ti' }), name = h('div', { class: 'tn' }, t.name || nameOf(t.id)), sub = h('div', { class: 'ts' });
  const el = pressable(h('button', { class: `tile k-${t.icon === 'xmas' ? 'xmas' : d}` }, ic, h('div', { class: 'tt' }, name, sub)),
    { tap: () => tileTap(t), hold: () => tileHold(t) });
  let lastIcon;
  bind(() => {
    const v = tileState(t);
    el.classList.toggle('on', !!v.on); el.classList.toggle('dead', !!v.dead); el.classList.toggle('busy', !!v.busy);
    const icn = v.icon || t.icon || (d === 'fan' ? 'fan' : 'bulb');
    if (icn !== lastIcon) { ic.innerHTML = svg(icn); lastIcon = icn; }
    sub.textContent = (showRoom && t.room ? t.room + ' · ' : '') + v.text;
    if (!t.name) name.textContent = nameOf(t.id);
  });
  return el;
}

// ------------------------------------------------------------------ sheets
function sheet(panelKids, { wide, cls, onClose } = {}) {
  const panel = h('div', { class: 'panel glass' + (wide ? ' wide' : '') }, panelKids);
  const el = h('div', { class: 'sheet ' + (cls || '') }, panel);
  const close = () => { el.remove(); S.binds = S.binds.filter(b => !b.sheet); onClose?.(); };
  el.addEventListener('pointerdown', e => { if (e.target === el) close(); });
  el.close = close;
  $('#sheets').append(el);
  return el;
}
function sheetBind(fn) { fn.sheet = true; bind(fn); }
function confirmSheet({ title, text, ok, cls = 'primary', icon }, fn) {
  let el;
  el = sheet([
    icon ? h('div', { class: 'alert-ic', html: svg(icon) }) : null,
    h('h2', {}, title), text ? h('p', {}, text) : null,
    h('div', { class: 'acts' },
      pressable(h('button', { class: 'btn' }, 'Cancel'), { tap: () => el.close() }),
      pressable(h('button', { class: 'btn ' + cls }, ok), { tap: () => { el.close(); fn(); } })),
  ]);
}
function vslider(get, set, iconName = 'bulb') {
  const fill = h('i'), pct = h('div', { class: 'pct' });
  const el = h('div', { class: 'vslider' }, fill, h('span', { html: svg(iconName) }), pct);
  let dragging = false, val = 0;
  const show = v => { fill.style.height = v + '%'; pct.textContent = Math.round(v) + '%'; };
  const at = e => { const r = el.getBoundingClientRect(); return Math.max(1, Math.min(100, (1 - (e.clientY - r.top) / r.height) * 100)); };
  el.addEventListener('pointerdown', e => { dragging = true; el.setPointerCapture(e.pointerId); val = at(e); show(val); });
  el.addEventListener('pointermove', e => { if (dragging) { val = at(e); show(val); } });
  el.addEventListener('pointerup', () => { if (dragging) { dragging = false; set(Math.round(val)); } });
  sheetBind(() => { if (!dragging) show(get()); });
  return el;
}
function brightnessSheet(t) {
  const id = t.id;
  let el;
  const sub = h('p');
  el = sheet([
    h('button', { class: 'x', html: svg('close'), onclick: () => el.close() }),
    h('h2', {}, t.name || nameOf(id)), sub,
    vslider(() => { const s = st(id); return s?.s === 'on' ? (s.brightness || 255) / 2.55 : 0; }, v => act(id, 'brightness', v).catch(() => {})),
    h('div', { class: 'acts' }, pressable(h('button', { class: 'btn' }, 'Turn Off'), { tap: () => act(id, 'off').catch(() => {}) }),
      pressable(h('button', { class: 'btn primary' }, 'Turn On'), { tap: () => act(id, 'on').catch(() => {}) })),
  ]);
  sheetBind(() => { sub.textContent = (t.room ? t.room + ' · ' : '') + tileState(t).text; });
}
function fanSheet(t) {
  const id = t.id;
  let el;
  el = sheet([
    h('button', { class: 'x', html: svg('close'), onclick: () => el.close() }),
    h('h2', {}, t.name || nameOf(id)), h('p', {}, t.room || 'Fan speed'),
    vslider(() => { const s = st(id); return s?.s === 'on' ? (s.percentage || 100) : 0; }, v => act(id, 'percentage', v).catch(() => {}), 'fan'),
    h('div', { class: 'acts' }, pressable(h('button', { class: 'btn' }, 'Turn Off'), { tap: () => act(id, 'off').catch(() => {}) }),
      pressable(h('button', { class: 'btn primary' }, 'Turn On'), { tap: () => act(id, 'on').catch(() => {}) })),
  ]);
}

// ------------------------------------------------------------------ rail: clock, weather, timers
function renderRail() {
  const rail = $('#rail'); rail.innerHTML = ''; S.railBinds = [];
  const time = h('div', { class: 'time num' }), date = h('div', { class: 'date' });
  rail.append(h('div', { class: 'clock' }, time, date));
  bind(() => {
    const n = new Date(), t = hour12(n);
    time.innerHTML = `${t.hm}<small>${t.ap}</small>`;
    date.textContent = n.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  }, true);

  // weather
  const wx = h('div', { class: 'card' });
  rail.append(pressable(wx, { tap: () => go('climate') }));
  memoBind(() => [st(S.cfg.weather), S.weather, S.live, new Date().getHours()], () => {
    const w = st(S.cfg.weather);
    if (!w) { wx.innerHTML = '<h3>Weather</h3><div class="empty">Loading…</div>'; return; }
    const today = S.weather?.daily?.[0];
    const now = Date.now() - 3600e3;
    const hours = (S.weather?.hourly || []).filter(x => new Date(x.t).getTime() >= now).slice(0, 6);
    wx.innerHTML = `<h3>${svg('home')} <span class="grow">Home</span>${S.live ? '' : '<span class="offline-dot" title="Reconnecting"></span>'}</h3>
      <div class="wx-now">${wxIcon(w.s, 'wx ic')}<div class="temp num">${deg(w.temperature)}</div>
        <div><div class="desc">${WX_NAME[w.s] || w.s}</div><div class="hl">${today ? `H:${deg(today.temp)} L:${deg(today.lo)}` : ''}</div></div></div>
      ${hours.length ? `<div class="wx-hours">${hours.map((x, i) => {
        const d = new Date(x.t); const l = i === 0 ? 'Now' : d.toLocaleTimeString([], { hour: 'numeric' }).replace(/\s/g, '');
        return `<div><span>${l}</span>${wxIcon(x.c)}<b class="num">${deg(x.temp)}</b></div>`; }).join('')}</div>` : ''}`;
  }, true);

  // timers
  const card = h('div', { class: 'card timers' });
  rail.append(card);
  renderTimers(card);
}

// ------------------------------------------------------------------ kitchen timers
const T = { list: ls.get('k_timers', []), ctx: null, alarm: null };
const saveTimers = () => ls.set('k_timers', T.list);
const leftMs = t => t.paused ? t.left : Math.max(0, t.end - Date.now());
function fmtLeft(ms) {
  const s = Math.ceil(ms / 1000), hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
  return hh ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
}
function audio() {
  try { T.ctx = T.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (T.ctx.state === 'suspended') T.ctx.resume(); } catch {}
  return T.ctx;
}
function chime() {
  const ctx = audio(); if (!ctx) return;
  const t0 = ctx.currentTime;
  [[880, 0], [1175, .18], [1568, .36], [1175, .9], [1568, 1.08], [2093, 1.26]].forEach(([f, dt]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0, t0 + dt); g.gain.linearRampToValueAtTime(.35, t0 + dt + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + dt + .55);
    o.start(t0 + dt); o.stop(t0 + dt + .6);
  });
}
function addTimer(min) {
  audio();  // unlock audio on this tap
  const ms = min * 60e3;
  T.list.push({ id: Date.now(), label: min >= 60 ? `${min / 60} hr` : `${min} min`, total: ms, end: Date.now() + ms, paused: false });
  saveTimers(); renderTimers(); navigator.vibrate?.(10);
}
function renderTimers(card = $('.timers')) {
  if (!card) return;
  card.innerHTML = '';
  const list = h('div', { class: 'tlist' });
  card.append(h('h3', { html: `${svg('timer')}<span class="grow">Timers</span>` }));
  if (!T.list.length) card.append(h('div', { class: 'empty' }, 'Tap to start a kitchen timer'));
  card.append(list);
  const C = 2 * Math.PI * 16;
  for (const t of T.list) {
    const fg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const ring = h('div', { html: `<svg class="ring" viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="16"/></svg>` });
    fg.setAttribute('class', 'fg'); fg.setAttribute('cx', 20); fg.setAttribute('cy', 20); fg.setAttribute('r', 16); fg.setAttribute('stroke-dasharray', C);
    ring.firstChild.append(fg);
    const left = h('div', { class: 'left num' });
    const pp = h('button', { html: svg(t.paused ? 'play' : 'pause') });
    const row = h('div', { class: 'trow' + (t.paused ? ' paused' : '') }, ring.firstChild, left, pp, h('button', { class: 'x', html: svg('close') }));
    pressable(pp, { tap: () => { if (t.paused) { t.end = Date.now() + t.left; t.paused = false; } else { t.left = leftMs(t); t.paused = true; } saveTimers(); renderTimers(); } });
    pressable(row.lastChild, { tap: () => { T.list = T.list.filter(x => x !== t); saveTimers(); renderTimers(); } });
    t._upd = () => { const ms = leftMs(t); left.innerHTML = `${fmtLeft(ms)}<span class="lbl">${t.label} timer</span>`; fg.style.strokeDashoffset = C * (1 - ms / t.total); };
    t._upd();
    list.append(row);
  }
  const presets = h('div', { class: 'presets' });
  for (const m of [1, 3, 5, 10, 15, 20, 30, 60])
    presets.append(pressable(h('button', { html: m >= 60 ? `1<small>hr</small>` : `${m}<small>m</small>` }), { tap: () => addTimer(m) }));
  card.append(presets);
}
setInterval(() => {
  for (const t of [...T.list]) {
    t._upd?.();
    if (!t.paused && t.end <= Date.now()) { T.list = T.list.filter(x => x !== t); saveTimers(); renderTimers(); timerDone(t); }
  }
}, 500);
function timerDone(t) {
  wake();
  let n = 0;
  const loop = () => { chime(); if (++n < 40) T.alarm = setTimeout(loop, 2500); };
  clearTimeout(T.alarm); loop();
  navigator.vibrate?.([300, 200, 300]);
  let el;
  el = sheet([
    h('div', { class: 'alert-ic', html: svg('timer') }),
    h('h2', {}, 'Timer Done'), h('p', {}, `Your ${t.label} timer has finished.`),
    h('div', { class: 'acts' },
      pressable(h('button', { class: 'btn' }, '+1 min'), { tap: () => { el.close(); addTimer(1); } }),
      pressable(h('button', { class: 'btn primary' }, 'Stop'), { tap: () => el.close() })),
  ], { cls: 'ring-alert', onClose: () => clearTimeout(T.alarm) });
}

// ------------------------------------------------------------------ status chips
function renderChips() {
  const box = $('#chips'); box.innerHTML = '';
  const chip = (icon, color, tap) => {
    const el = pressable(h('button', { class: 'chip' }, h('div', { class: 'ci', style: { color }, html: svg(icon) }), h('div', {}, h('b'), h('span'))), { tap });
    box.append(el); return (title, sub, warn) => { el.querySelector('b').textContent = title; el.querySelector('span').textContent = sub; el.classList.toggle('warn', !!warn); };
  };
  const cl = chip('thermo', '#ff9f0a', () => go('climate'));
  bind(() => {
    const c = st(S.cfg.climate);
    if (!c) return cl('Climate', 'Unavailable');
    const act = c.hvac_action === 'heating' ? `Heating to ${deg(c.temperature)}` : c.hvac_action === 'cooling' ? `Cooling to ${deg(c.temperature)}` : c.s === 'off' ? 'Off' : `Set to ${deg(c.temperature ?? c.target_temp_low)}`;
    cl('Climate', `${deg(c.current_temperature)} · ${act}`);
  }, true);
  const lights = (S.cfg.lightGroups || []).flatMap(g => g.ids);
  const li = chip('bulb', '#ffd60a', () => go('lights'));
  bind(() => { const n = lights.filter(id => st(id)?.s === 'on').length; li('Lights', n ? `${n} On` : 'All Off'); }, true);
  const lockId = S.cfg.sections.flatMap(s => s.tiles).find(t => t.id.startsWith('lock.'))?.id;
  const garId = S.cfg.sections.flatMap(s => s.tiles).find(t => t.id.startsWith('cover.'))?.id;
  const se = chip('shield', '#30d158', () => go('cameras'));
  bind(() => {
    const l = st(lockId)?.s, g = st(garId)?.s;
    const parts = [l ? (l === 'locked' ? 'Door Locked' : 'Door ' + l[0].toUpperCase() + l.slice(1)) : null, g ? 'Garage ' + g[0].toUpperCase() + g.slice(1) : null].filter(Boolean);
    se('Security', parts.join(' · ') || '—', (l && l !== 'locked') || (g && g !== 'closed'));
  }, true);
  if ((S.cfg.people || []).length) {
    const pe = chip('person', '#64d2ff', () => {});
    bind(() => {
      const ps = S.cfg.people.map(id => st(id)).filter(Boolean);
      const home = ps.filter(p => p.s === 'home' || /home/i.test(p.s));
      pe('People', home.length ? home.map(p => firstName(p.friendly_name)).join(' & ') + ' Home' : 'Nobody Home');
    }, true);
  }
}

// ------------------------------------------------------------------ views
const TABS = [
  { id: 'home', name: 'Home', icon: 'home', title: 'Home' },
  { id: 'lights', name: 'Lights', icon: 'bulb', title: 'Lights' },
  { id: 'climate', name: 'Climate', icon: 'thermo', title: 'Climate' },
  { id: 'music', name: 'Music', icon: 'music', title: 'Music' },
  { id: 'jellyfin', name: 'Jellyfin', icon: 'film', title: 'Jellyfin' },
  { id: 'cameras', name: 'Cameras', icon: 'video', title: 'Cameras' },
];
function renderDock() {
  const dock = $('#dock'); dock.innerHTML = '';
  for (const t of TABS) dock.append(pressable(h('button', { class: S.tab === t.id ? 'on' : '', html: svg(t.icon) + `<span>${t.name}</span>` }), { tap: () => go(t.id) }));
}
let camTimer;
const onLeave = [];  // cleanup for the tab being left (observers, polls)
function go(tab) {
  S.tab = tab; S.binds = [];
  clearInterval(camTimer);
  for (const f of onLeave.splice(0)) { try { f(); } catch {} }
  const view = $('#view'); view.innerHTML = ''; view.scrollTop = 0;
  view.classList.remove('fade'); void view.offsetWidth; view.classList.add('fade');
  $('#title').textContent = TABS.find(t => t.id === tab).title;
  renderDock();
  ({ home: viewHome, lights: viewLights, climate: viewClimate, music: viewMusic, jellyfin: viewJellyfin, cameras: viewCameras })[tab](view);
}
const sec = (title, kids, extra) => h('div', { class: 'sec' }, h('h2', {}, title, extra || null), kids);

function viewHome(v) {
  const C = S.cfg;
  for (const [i, s] of C.sections.entries()) {
    v.append(sec(s.name, h('div', { class: 'grid' }, s.tiles.map(t => tile(t, false)))));
    if (i === 0) v.append(nowPlayingStrip());
    if (i === 0 && C.scenes?.length) v.append(sec('Scenes', h('div', { class: 'grid' }, C.scenes.map(scene))));
  }
  v.append(sec('At a Glance', glance()));
}
function scene(sc) {
  const el = h('button', { class: 'scene' }, h('div', { class: 'ti', style: { background: sc.color || '#8e8e93' }, html: svg(sc.icon || 'home') }), sc.name);
  return pressable(el, { tap: async () => {
    el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 700); navigator.vibrate?.(12);
    try { await api('/api/k/scene', { id: sc.id }); } catch (e) { toast(e.message); }
  } });
}
function nowPlayingStrip() {
  const id = S.cfg.speaker;
  const art = h('div', { class: 'art' }), meta = h('div', { class: 'meta' }), pp = h('button', { class: 'round big' });
  const el = h('div', { class: 'card np' }, art, meta,
    h('div', { class: 'ctl' }, pressable(pp, { tap: () => act(id, 'play_pause').catch(() => {}) }),
      pressable(h('button', { class: 'round', html: svg('next') }), { tap: () => act(id, 'next').catch(() => {}) })));
  pressable(art, { tap: () => go('music') }); pressable(meta, { tap: () => go('music') });
  bind(() => {
    const s = st(id);
    const playing = s?.s === 'playing', active = playing || s?.s === 'paused';
    art.style.backgroundImage = active && s.picture ? `url("${s.picture}")` : '';
    art.innerHTML = active && s.picture ? '' : svg('music');
    meta.innerHTML = `<small>${svg('speaker')} Kitchen</small><b></b><span></span>`;
    meta.querySelector('b').textContent = active ? (s.media_title || 'Playing') : 'Not Playing';
    meta.querySelector('span').textContent = active ? (s.media_artist || s.media_album_name || '') : 'Tap to pick a playlist';
    pp.innerHTML = svg(playing ? 'pause' : 'play');
  });
  return h('div', { class: 'sec' }, el);
}
function glance() {
  const C = S.cfg;
  const cal = h('div', { class: 'card' }), todo = h('div', { class: 'card' }), cars = h('div', { class: 'card' });
  memoBind(() => [S.events, new Date().getMinutes()], () => {
    const now = Date.now();
    const evs = S.events.filter(e => new Date(e.end).getTime() > now).slice(0, 3);
    const dayName = d => { const t = new Date(); t.setHours(0, 0, 0, 0); const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - t) / 864e5);
      return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : new Date(d).toLocaleDateString([], { weekday: 'long' }); };
    cal.innerHTML = `<h3>${svg('cal')} Up Next</h3>` + (evs.length ? '' : '<div class="empty">Nothing on the calendar</div>');
    for (const e of evs) {
      const s = new Date(e.allDay ? e.start + 'T00:00' : e.start), en = new Date(e.allDay ? e.end + 'T00:00' : e.end);
      cal.append(h('div', { class: 'ev' }, h('div', { class: 'bar' }), h('div', { style: { minWidth: 0 } }, h('b', {}, e.title),
        h('span', {}, `${dayName(s)} · ${e.allDay ? 'All day' : fmtTime(s) + ' – ' + fmtTime(en)}`))));
    }
  });
  memoBind(() => S.todo, () => {
    const open = S.todo.filter(t => !t.done), done = S.todo.filter(t => t.done).slice(0, Math.max(0, 4 - open.length));
    todo.innerHTML = `<h3>${svg('list')} <span class="grow">Shopping List</span>${open.length ? `<span>${open.length}</span>` : ''}</h3>`;
    if (!S.todo.length || !open.length && !done.length) todo.append(h('div', { class: 'empty' }, 'All caught up'));
    for (const it of [...open.slice(0, 5), ...done]) {
      todo.append(pressable(h('button', { class: 'todo' + (it.done ? ' done' : '') }, h('i'), h('span', {}, it.name)), { tap: async () => {
        it.done = !it.done; scheduleRefresh();
        try { await api('/api/k/todo', { uid: it.uid, done: it.done }); } catch (e) { it.done = !it.done; toast(e.message); scheduleRefresh(); }
      } }));
    }
  });
  memoBind(() => (C.cars || []).map(c => [st(c.battery)?.s, st(c.range)?.s, st(c.charging)?.s]), () => {
    cars.innerHTML = `<h3>${svg('car')} Cars</h3>`;
    for (const c of C.cars || []) {
      const b = Number(st(c.battery)?.s), r = st(c.range)?.s, ch = st(c.charging)?.s;
      const charging = ch === 'charging';
      cars.append(h('div', { class: 'car' },
        h('div', { class: 'row' }, c.name, h('span', { html: (charging ? svg('bolt') : '') + `${isNaN(b) ? '--' : b + '%'}${r && !isNaN(r) ? ' · ' + Math.round(r) + ' mi' : ''}` })),
        h('div', { class: 'batt' }, h('i', { class: b < 25 ? 'low' : '', style: { width: (isNaN(b) ? 0 : b) + '%' } }))));
    }
  });
  return h('div', { class: 'glance' }, cal, todo, cars);
}

function viewLights(v) {
  for (const g of S.cfg.lightGroups) {
    const tiles = g.ids.map(id => ({ id, icon: iconFor(id) }));
    const count = h('span', { class: 'sub' });
    const off = pressable(h('button', { class: 'pill' }, 'Turn Off'), { tap: () => {
      const on = g.ids.filter(id => st(id)?.s === 'on');
      if (!on.length) return toast('They\'re already off', 'check');
      on.forEach(id => { S.pending.set(id, 'off'); act(id, 'off').catch(() => {}); }); scheduleRefresh();
    } });
    bind(() => { const n = g.ids.filter(id => st(id)?.s === 'on').length; count.textContent = n ? `${n} on` : 'all off'; off.style.visibility = n ? '' : 'hidden'; });
    v.append(sec(g.name, h('div', { class: 'grid' }, tiles.map(t => tile(t, false))), [count, h('span', { class: 'grow' }), off]));
  }
}
function iconFor(id) {
  const t = S.cfg.sections.flatMap(s => s.tiles).find(x => x.id === id);
  if (t?.icon) return t.icon;
  if (/kitchen/.test(id)) return 'ceiling';
  if (/bed|baby/.test(id)) return 'moon';
  if (/bath|shower|toilet/.test(id)) return 'drop';
  if (/porch|door|lamp|garage|flood/.test(id)) return 'porch';
  if (/backyard|tree/.test(id)) return /christmas/.test(id) ? 'xmas' : 'tree';
  if (/fan/.test(id)) return 'fan';
  if (/media/.test(id)) return 'tv';
  if (/living/.test(id)) return 'sofa';
  if (/dining/.test(id)) return 'dining';
  return 'bulb';
}

function viewClimate(v) {
  const id = S.cfg.climate;
  // dial: 270° arc
  const R = 100, CX = 120, CY = 118, START = 135, SWEEP = 270;
  const pt = a => [CX + R * Math.cos(a * Math.PI / 180), CY + R * Math.sin(a * Math.PI / 180)];
  const arc = (a0, a1) => { const [x0, y0] = pt(a0), [x1, y1] = pt(a1); return `M${x0} ${y0} A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
  const L = Math.PI * R * SWEEP / 180;
  const dial = h('div', { class: 'card dial', html: `<svg class="arc" viewBox="0 0 240 212"><defs><linearGradient id="gh" x1="0" x2="1"><stop offset="0" stop-color="#ffb340"/><stop offset="1" stop-color="#ff6a1a"/></linearGradient><linearGradient id="gc" x1="0" x2="1"><stop offset="0" stop-color="#5ac8fa"/><stop offset="1" stop-color="#0a84ff"/></linearGradient></defs>
      <path class="track" d="${arc(START, START + SWEEP)}"/><path class="val" d="${arc(START, START + SWEEP)}" stroke-dasharray="0 ${L}"/><circle class="knob" r="9" cx="0" cy="0"/></svg>
      <div class="center"><div class="act"></div><div class="tgt num"></div><div class="cur"></div></div>` });
  const minus = pressable(h('button', { class: 'round', html: svg('minus') }), { tap: () => nudge(-1) });
  const plus = pressable(h('button', { class: 'round', html: svg('plus') }), { tap: () => nudge(1) });
  const seg = h('div', { class: 'seg' });
  dial.append(h('div', { class: 'pm' }, minus, plus), seg);
  let local = null, sendT;
  function nudge(d) {
    const c = st(id); if (!c || c.temperature == null) return toast('Set a mode first');
    local = (local ?? c.temperature) + d; scheduleRefresh();
    clearTimeout(sendT); sendT = setTimeout(() => { act(id, 'temp', local).catch(() => {}).finally(() => setTimeout(() => { local = null; scheduleRefresh(); }, 1500)); }, 900);
  }
  const MODES = { off: ['Off', 'off'], heat: ['Heat', 'flame'], cool: ['Cool', 'snow'], heat_cool: ['Auto', 'auto'], auto: ['Auto', 'auto'] };
  bind(() => {
    const c = st(id);
    if (!c) { $('.tgt', dial).textContent = '--'; return; }
    const tgt = local ?? c.temperature;
    const lo = c.min_temp || 50, hi = c.max_temp || 90;
    const f = tgt == null ? 0 : Math.max(0, Math.min(1, (tgt - lo) / (hi - lo)));
    const val = $('.val', dial), knob = $('.knob', dial);
    const heat = c.s === 'heat' || c.hvac_action === 'heating';
    val.setAttribute('stroke', c.s === 'off' ? 'rgba(255,255,255,.35)' : heat ? 'url(#gh)' : 'url(#gc)');
    val.setAttribute('stroke-dasharray', `${L * f} ${L}`);
    const [kx, ky] = pt(START + SWEEP * f); knob.setAttribute('cx', kx); knob.setAttribute('cy', ky);
    const a = $('.act', dial);
    a.textContent = { heating: 'Heating', cooling: 'Cooling', idle: 'Idle', off: 'Off', fan: 'Fan' }[c.hvac_action] || (c.s === 'off' ? 'Off' : c.s);
    a.style.color = c.hvac_action === 'heating' ? '#ff9f0a' : c.hvac_action === 'cooling' ? '#64d2ff' : 'var(--txt2)';
    $('.tgt', dial).textContent = c.s === 'off' ? 'Off' : deg(tgt);
    $('.cur', dial).textContent = `Now ${deg(c.current_temperature)}${c.current_humidity != null ? ` · ${Math.round(c.current_humidity)}% humidity` : ''}`;
    if (!seg.childNodes.length || seg.dataset.m !== (c.hvac_modes || []).join()) {
      seg.dataset.m = (c.hvac_modes || []).join(); seg.innerHTML = '';
      for (const m of c.hvac_modes || []) {
        const [n, ic] = MODES[m] || [m, 'thermo'];
        seg.append(pressable(h('button', { 'data-m': m, html: svg(ic) + n }), { tap: () => act(id, 'mode', m).catch(() => {}) }));
      }
    }
    for (const b of seg.children) b.classList.toggle('on', b.dataset.m === c.s);
  });

  const rooms = h('div', { class: 'card rooms' });
  memoBind(() => (S.cfg.temps || []).map(r => [st(r.id)?.s, r.humidity && st(r.humidity)?.s]), () => {
    rooms.innerHTML = `<h3>${svg('thermo')} Rooms</h3>`;
    for (const r of S.cfg.temps || []) {
      const t = st(r.id), hu = r.humidity && st(r.humidity);
      if (!t || isNaN(Number(t.s))) continue;
      rooms.append(h('div', { class: 'room' }, h('span', { class: 'n' }, r.name),
        h('span', { class: 'hum', html: hu && !isNaN(Number(hu.s)) ? svg('drop') + Math.round(hu.s) + '%' : '' }), h('span', { class: 't num' }, deg(t.s))));
    }
  });
  const days = h('div', { class: 'card days' });
  memoBind(() => S.weather, () => {
    const d = S.weather?.daily || [];
    days.innerHTML = `<h3>${svg('cal')} ${d.length}-Day Forecast</h3>`;
    const lo = Math.min(...d.map(x => x.lo ?? x.temp)), hi = Math.max(...d.map(x => x.temp));
    d.forEach((x, i) => {
      const a = ((x.lo ?? x.temp) - lo) / (hi - lo || 1) * 100, b = (x.temp - lo) / (hi - lo || 1) * 100;
      days.append(h('div', { class: 'd' }, h('span', {}, i ? new Date(x.t).toLocaleDateString([], { weekday: 'short' }) : 'Today'),
        h('span', { html: wxIcon(x.c) }), h('span', { class: 'lo num' }, deg(x.lo)),
        h('div', { class: 'rng' }, h('i', { style: { left: a + '%', right: (100 - b) + '%' } })), h('span', { class: 'num' }, deg(x.temp))));
    });
  });
  const fans = (S.cfg.fans || []).map(id => ({ id, icon: 'fan' }));
  v.append(h('div', { class: 'climate' }, dial, h('div', { style: { display: 'flex', flexDirection: 'column', gap: '.6rem' } }, rooms, days)));
  if (fans.length) v.append(h('div', { class: 'sec', style: { marginTop: '.8rem' } }, h('h2', {}, 'Fans'), h('div', { class: 'grid' }, fans.map(t => tile(t, false)))));
}

function viewMusic(v) {
  const C = S.cfg;
  S.speaker = S.speaker || C.speaker;
  const bg = h('div', { class: 'bgart' }), art = h('div', { class: 'art' }), title = h('b'), sub = h('span'), pp = h('button', { class: 'round big' });
  const vfill = h('i'), vtxt = h('span'), vol = h('div', { class: 'slider' }, vfill, vtxt);
  const ctl = (a) => () => api('/api/music/control', { player: S.speaker, action: a }).catch(e => toast(e.message));
  const player = h('div', { class: 'card player' }, bg, art, h('div', { class: 'meta' }, title, sub,
    h('div', { class: 'ctl' }, pressable(h('button', { class: 'round', html: svg('prev') }), { tap: ctl('previous') }),
      pressable(pp, { tap: ctl('play_pause') }), pressable(h('button', { class: 'round', html: svg('next') }), { tap: ctl('next') })),
    h('div', { class: 'vol', html: svg('vol') }, vol)));
  let drag = false, vv = 0;
  const showVol = x => { vfill.style.width = x * 100 + '%'; vtxt.textContent = Math.round(x * 100) + '%'; };
  const at = e => { const r = vol.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  vol.addEventListener('pointerdown', e => { drag = true; vol.setPointerCapture(e.pointerId); vv = at(e); showVol(vv); });
  vol.addEventListener('pointermove', e => { if (drag) { vv = at(e); showVol(vv); } });
  vol.addEventListener('pointerup', () => { if (!drag) return; drag = false; api('/api/music/control', { player: S.speaker, action: 'volume', value: vv }).catch(e => toast(e.message)); });
  bind(() => {
    const s = st(S.speaker), active = s && (s.s === 'playing' || s.s === 'paused');
    const pic = active && s.picture ? `url("${s.picture}")` : '';
    art.style.backgroundImage = pic; bg.style.backgroundImage = pic; art.innerHTML = pic ? '' : svg('music');
    title.textContent = active ? (s.media_title || 'Playing') : 'Not Playing';
    sub.textContent = active ? [s.media_artist, s.media_album_name].filter(Boolean).join(' — ') : (C.speakers.find(x => x.id === S.speaker)?.name || '') + ' speaker';
    pp.innerHTML = svg(s?.s === 'playing' ? 'pause' : 'play');
    if (!drag) showVol(s?.volume_level ?? 0);
  });
  const spk = h('div', { class: 'spk' });
  memoBind(() => [S.speaker, C.speakers.map(x => st(x.id)?.s)], () => {
    spk.innerHTML = '';
    for (const x of C.speakers) {
      const playing = st(x.id)?.s === 'playing';
      spk.append(pressable(h('button', { class: x.id === S.speaker ? 'on' : '', html: (playing ? '<span class="dot"></span>' : '') + svg('speaker') }, x.name),
        { tap: () => { S.speaker = x.id; scheduleRefresh(); } }));
    }
  });
  const grid = h('div', { class: 'grid' });
  v.append(player, spk, sec('Playlists', grid));
  (async () => {
    if (!S.playlists) {
      try {
        const r = await api('/api/music/playlists');
        const want = (C.playlists || []).map(n => n.toLowerCase());
        const all = [...r.playlists];
        S.playlists = want.length ? want.map(n => all.find(p => p.name.toLowerCase() === n)).filter(Boolean) : all.slice(0, 8);
      } catch (e) { grid.append(h('div', { class: 'empty' }, 'Couldn\'t load playlists')); return; }
    }
    for (const p of S.playlists) {
      grid.append(pressable(h('button', { class: 'card pl' }, h('div', { class: 'art', style: p.image ? { backgroundImage: `url("${p.image}")` } : {}, html: p.image ? '' : svg('music') }), h('b', {}, p.name)),
        { tap: async () => { try { await api('/api/music/play', { uri: p.uri, player: S.speaker, type: p.type }); toast(`Playing ${p.name}`, 'music'); } catch (e) { toast(e.message); } } }));
    }
  })();
}

function viewCameras(v) {
  const box = h('div', { class: 'cams' });
  const imgs = [];
  for (const c of S.cfg.cameras || []) {
    const img = h('img', { alt: '' });
    imgs.push([img, c.id]);
    box.append(pressable(h('div', { class: 'cam' }, img, h('div', { class: 'lbl' }, h('i'), c.name)), { tap: () => camSheet(c) }));
  }
  const load = () => { for (const [img, id] of imgs) { const n = new Image(); n.onload = () => { img.src = n.src; }; n.src = `/api/k/cam/${id}?t=${Date.now()}`; } };
  load(); camTimer = setInterval(load, 3000);
  const security = S.cfg.sections.flatMap(s => s.tiles).filter(t => /^(lock|cover)\./.test(t.id));
  v.append(box, sec('Doors', h('div', { class: 'grid g2' }, security.map(t => tile(t, false)))));
}
function camSheet(c, { title, subtitle, actions, timeout } = {}) {
  const img = h('img', { class: 'bigcam', alt: '' });
  let el, tm, auto;
  const load = () => { const n = new Image(); n.onload = () => { img.src = n.src; }; n.src = `/api/k/cam/${c.id}?t=${Date.now()}`; };
  load(); tm = setInterval(load, 1200);
  el = sheet([h('button', { class: 'x', html: svg('close'), onclick: () => el.close() }), h('h2', {}, title || c.name), subtitle ? h('p', {}, subtitle) : null, img,
    actions ? h('div', { class: 'acts' }, actions(() => el.close())) : null], { wide: true, onClose: () => { clearInterval(tm); clearTimeout(auto); } });
  if (timeout) auto = setTimeout(() => el.close(), timeout);
  return el;
}
let lastBell = 0;
function doorbell(trigger) {
  if (Date.now() - lastBell < 30_000) return;
  lastBell = Date.now();
  wake(); chime();
  const cam = (S.cfg.cameras || []).find(c => c.id === S.cfg.doorbell.camera) || { id: S.cfg.doorbell.camera, name: 'Front Door' };
  const lock = S.cfg.sections.flatMap(s => s.tiles).find(t => t.id.startsWith('lock.'));
  const isVisitor = /visitor|ring|press/.test(trigger);
  camSheet(cam, {
    title: isVisitor ? 'Someone\'s at the Door' : 'Person at the Front Door', subtitle: fmtTime(new Date()),
    actions: close => [pressable(h('button', { class: 'btn' }, 'Dismiss'), { tap: close }),
      lock ? pressable(h('button', { class: 'btn primary' }, 'Unlock Door'), { tap: () => { close(); tileTap(lock); } }) : null],
    timeout: 60_000,
  });
}

// ------------------------------------------------------------------ Jellyfin (movies, shows, live TV)
// Uses the same server-side Jellyfin login as the phone app (/api/jf/*): the page never sees the credentials.
const JF = { cfg: null, tvName: 'TV', views: null, seg: ls.get('k_jfSeg', 'malayalam'), lib: ls.get('k_jfLib', null),
  obs: [], hls: null, player: null, tvRefresh: null };
const jfImg = (id, type = 'Primary', q = 'fillHeight=300') => id ? `/jf/Items/${id}/Images/${type}?${q}&quality=80&format=Jpg` : '';
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
const fmtClock = s => { s = Math.max(0, Math.floor(s || 0)); const hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0');
  return hh ? `${hh}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`; };
const fill = (el, ...kids) => { el.textContent = ''; el.append(...kids.flat(Infinity).filter(k => k != null && k !== false)); return el; };
const jfLib = name => name ? JF.views.find(v => v.name.toLowerCase().includes(name.toLowerCase())) : null;
const jfNote = text => h('div', { class: 'empty' }, text);
const jfStop = () => { for (const o of JF.obs.splice(0)) o.disconnect(); };

function viewJellyfin(v) {
  const SEGS = [['malayalam', 'Malayalam'], ['live', 'Live TV'], ['shows', 'Shows'], ['movies', 'Hindi & English']];
  const seg = h('div', { class: 'seg jfseg' }), tvBox = h('div'), body = h('div');
  let gen = 0;
  const show = async () => {
    const my = ++gen;
    for (const b of seg.children) b.classList.toggle('on', b.dataset.s === JF.seg);
    jfStop(); fill(body, jfNote('Loading…'));
    try {
      if (!JF.cfg) { const c = await api('/api/config'); JF.cfg = c.jellyfin || {}; JF.tvName = c.tv?.name || 'TV'; }
      if (!JF.views) JF.views = await api('/api/jf/views');
      const el = await (JF_SEGS[JF.seg] || JF_SEGS.malayalam)();
      if (my === gen) fill(body, el);
    } catch (e) { if (my === gen) fill(body, jfNote(`Couldn't reach Jellyfin. ${e.message}`)); }
  };
  for (const [id, label] of SEGS)
    seg.append(pressable(h('button', { 'data-s': id }, label), { tap: () => { if (JF.seg === id) return; JF.seg = id; ls.set('k_jfSeg', id); $('#view').scrollTop = 0; show(); } }));
  v.append(seg, tvBox, body);
  show();

  // What the TV's Jellyfin app is playing, with pause / stop.
  let tvKey;
  const tvCtl = cmd => () => api('/api/jf/tvcontrol', { command: cmd }).then(() => setTimeout(loadTv, 1200)).catch(e => toast(e.message));
  const loadTv = async () => {
    let s; try { s = await api('/api/jf/tvstatus'); } catch { return; }
    const np = s.nowPlaying, key = JSON.stringify(np);
    if (key === tvKey) return;
    tvKey = key; tvBox.textContent = '';
    if (!np) return;
    tvBox.append(h('div', { class: 'sec' }, h('div', { class: 'card np' }, h('div', { class: 'art', html: svg('tv') }),
      h('div', { class: 'meta' }, h('small', { html: svg('tv') + ' ' }, `On the ${JF.tvName}`), h('b', {}, np.series || np.name), h('span', {}, np.series ? np.name : '')),
      h('div', { class: 'ctl' }, pressable(h('button', { class: 'round big', html: svg('pause') }), { tap: tvCtl('pause') }),
        pressable(h('button', { class: 'round', html: svg('stop') }), { tap: tvCtl('stop') })))));
  };
  JF.tvRefresh = loadTv; loadTv();
  const tvTimer = setInterval(loadTv, 15e3);
  onLeave.push(jfStop, () => { clearInterval(tvTimer); JF.tvRefresh = null; gen++; });
}

const JF_SEGS = {
  async malayalam() {
    const lib = jfLib(JF.cfg.featuredLibrary);
    if (!lib) return jfNote('Malayalam library not found');
    const q = `/api/jf/items?parent=${lib.id}&types=Movie&limit=20`;
    return h('div', {},
      jfRow('Continue Watching', () => api('/api/jf/resume').then(d => d.items), true),
      jfRow('Recently Added', () => api(q + '&sort=DateCreated&order=Descending').then(d => d.items)),
      jfRow('Top Rated', () => api(q + '&sort=CommunityRating&order=Descending').then(d => d.items)),
      sec('All Malayalam Movies', jfGrid({ parent: lib.id, types: 'Movie', sort: 'SortName', order: 'Ascending' })));
  },
  async live() {
    const { groups } = await api('/api/jf/channels');
    if (!groups.length) return jfNote('No live channels found');
    return h('div', {}, groups.map(g => {
      // "More channels" can hold hundreds: add them a page at a time.
      const grid = h('div', { class: 'jfgrid ch' }), more = pressable(h('button', { class: 'pill jfmorebtn' }, 'Show More'), { tap: () => add(48) });
      let n = 0;
      const add = k => { grid.append(...g.items.slice(n, n + k).map(jfChannel)); n += k; if (n >= g.items.length) more.remove(); };
      add(24);
      return h('div', { class: 'sec' }, h('h2', {}, g.name, h('span', { class: 'sub' }, g.items.length)), grid, n < g.items.length ? more : null);
    }));
  },
  async shows() {
    const lib = jfLib(JF.cfg.showsLibrary);
    return h('div', {},
      jfRow('Continue Watching', () => api('/api/jf/resume').then(d => d.items.filter(i => i.type === 'Episode')), true),
      lib ? jfRow('New Episodes', () => api(`/api/jf/items?parent=${lib.id}&types=Series&sort=DateLastContentAdded&order=Descending&limit=20`).then(d => d.items)) : null,
      sec('All Shows', jfGrid({ ...(lib ? { parent: lib.id } : {}), types: 'Series', sort: 'SortName', order: 'Ascending' })));
  },
  async movies() {
    const libs = (JF.cfg.otherMovieLibraries || []).map(jfLib).filter(Boolean);
    if (!libs.length) return jfNote('No other movie libraries');
    if (!libs.some(l => l.id === JF.lib)) JF.lib = libs[0].id;
    const pick = h('div', { class: 'spk jfpick' }), box = h('div');
    const draw = () => {
      for (const b of pick.children) b.classList.toggle('on', b.dataset.l === JF.lib);
      jfStop(); fill(box, jfGrid({ parent: JF.lib, types: 'Movie', sort: 'DateCreated', order: 'Descending' }));
    };
    for (const l of libs) pick.append(pressable(h('button', { 'data-l': l.id }, l.name), { tap: () => { JF.lib = l.id; ls.set('k_jfLib', l.id); draw(); } }));
    draw();
    return h('div', {}, libs.length > 1 ? pick : null, box);
  },
};

function jfArt(src, name, progress) {
  return h('div', { class: 'art' }, h('span', {}, name), src ? h('img', { src, loading: 'lazy', alt: '', onload: e => e.target.parentNode?.classList.add('ok'), onerror: e => e.target.remove() }) : null,
    progress > 1 && progress < 97 ? h('div', { class: 'bar' }, h('i', { style: { width: progress + '%' } })) : null);
}
function jfCard(i, wide) {
  const ep = i.type === 'Episode';
  const src = wide ? (i.thumb ? jfImg(i.thumb, 'Thumb', 'fillWidth=400') : i.backdrop ? jfImg(i.backdrop, 'Backdrop', 'fillWidth=400') : jfImg(i.img, 'Primary', 'fillWidth=400'))
                   : jfImg(ep && i.seriesId ? i.seriesId : i.img);
  return pressable(h('button', { class: 'jfc' + (wide ? ' wide' : '') }, jfArt(src, i.name, i.progress),
    h('b', {}, ep ? i.series : i.name), h('small', {}, ep ? `S${i.season} · E${i.episode} · ${i.name}` : (i.year || ''))), { tap: () => jfOpen(i) });
}
function jfChannel(c) {
  const art = jfArt(jfImg(c.img, 'Primary', 'maxWidth=260'), c.name);
  art.append(h('em', {}, 'LIVE'));
  return pressable(h('button', { class: 'jfc ch' }, art, h('b', {}, c.name), h('small', {}, c.program?.name || 'Live now')), { tap: () => jfOpen({ ...c, type: 'TvChannel' }) });
}
function jfRow(title, loader, wide) {
  const r = h('div', { class: 'jfrow' }), box = sec(title, r);
  box.hidden = true;
  loader().then(items => { if (!items.length) return box.remove(); r.append(...items.map(i => jfCard(i, wide))); box.hidden = false; }).catch(() => box.remove());
  return box;
}
function jfGrid(params) {
  const grid = h('div', { class: 'jfgrid' }), more = jfNote('Loading…');
  more.classList.add('jfmore');
  let start = 0, done = false, busy = false;
  const io = new IntersectionObserver(async es => {
    if (!es.some(e => e.isIntersecting) || busy || done) return;
    busy = true;
    try {
      const d = await api('/api/jf/items?' + new URLSearchParams({ ...params, start, limit: 30 }));
      start += d.items.length;
      grid.append(...d.items.map(i => jfCard(i)));
      if (start >= d.total || !d.items.length) { done = true; more.textContent = start ? '' : 'Nothing here yet'; }
    } catch (e) { done = true; more.textContent = e.message; }
    busy = false;
    if (done) io.disconnect(); else { io.unobserve(more); io.observe(more); }  // still on screen? load the next page
  }, { root: $('#view'), rootMargin: '500px' });
  io.observe(more); JF.obs.push(io);
  return h('div', {}, grid, more);
}

// Details sheet: movie / series (with episodes) / episode / live channel.
async function jfOpen(i) {
  const body = h('div', { class: 'jfbody' }, jfNote('Loading…'));
  let el;
  el = sheet([h('button', { class: 'x', html: svg('close'), onclick: () => el.close() }), body], { wide: true, cls: 'jfsheet' });
  let it = i;
  if (i.type !== 'Episode' && i.type !== 'TvChannel') {
    try { it = await api('/api/jf/item/' + i.id); } catch (e) { fill(body, jfNote(e.message)); return; }
  }
  const live = it.type === 'TvChannel', ep = it.type === 'Episode';
  const src = live ? jfImg(it.img, 'Primary', 'maxWidth=360') : ep ? jfImg(it.img || it.thumb, 'Primary', 'fillWidth=400') : jfImg(it.img, 'Primary', 'fillHeight=420');
  const meta = live ? [it.program?.name ? `Now: ${it.program.name}` : 'Live TV']
    : ep ? [`Season ${it.season}, Episode ${it.episode}`, it.runtime ? fmtMin(it.runtime) : null]
    : [it.year, it.runtime ? fmtMin(it.runtime) : null, it.official, it.rating ? `★ ${it.rating.toFixed(1)}` : null, (it.genres || []).slice(0, 3).join(', ')];
  const info = h('div', {}, h('h2', {}, ep ? it.series : it.name), ep ? h('p', { class: 'jfsub' }, it.name) : null,
    h('div', { class: 'jfmeta' }, meta.filter(Boolean).map(m => h('span', {}, m))),
    it.overview ? h('p', { class: 'jfover' }, it.overview) : null,
    it.cast?.length ? h('p', { class: 'jfcast' }, 'Starring ' + it.cast.join(', ')) : null,
    it.type === 'Series' ? null : jfWatch(it));
  fill(body, h('div', { class: 'jfhead' + (live ? ' ch' : ep ? ' land' : '') }, jfArt(src, it.name, it.progress), info));
  if (it.type !== 'Series' || !it.seasons?.length) return;
  const eps = h('div', { class: 'jfeps' }), pick = h('div', { class: 'spk jfpick' });
  const season = async sid => {
    for (const b of pick.children) b.classList.toggle('on', b.dataset.s === sid);
    fill(eps, jfNote('Loading…'));
    try {
      const d = await api(`/api/jf/episodes/${it.id}?season=${sid}`);
      fill(eps, d.items.length ? d.items.map(e => pressable(h('button', { class: 'jfep' }, jfArt(jfImg(e.img || e.thumb, 'Primary', 'fillWidth=300'), '', e.progress),
        h('div', {}, h('b', {}, `${e.episode ? e.episode + '. ' : ''}${e.name}`), h('small', {}, e.played ? '✓ Watched' : (e.runtime ? fmtMin(e.runtime) : '')))), { tap: () => jfOpen(e) }))
        : jfNote('No episodes'));
    } catch (e) { fill(eps, jfNote(e.message)); }
  };
  for (const s of it.seasons) pick.append(pressable(h('button', { 'data-s': s.id }, s.name), { tap: () => season(s.id) }));
  body.append(h('h3', { class: 'jfh3' }, 'Episodes'), ...(it.seasons.length > 1 ? [pick] : []), eps);
  season(it.seasons[0].id);
}
function jfWatch(item) {
  const canResume = item.type !== 'TvChannel' && item.resumeTicks > 0 && !item.played;
  let fromStart = false;
  const ticks = () => (canResume && !fromStart ? item.resumeTicks : 0);
  const tv = h('button', { class: 'btn', html: svg('tv') + '<span></span>' });
  tv.lastChild.textContent = `Play on ${JF.tvName}`;
  const box = h('div', {});
  if (canResume) {
    const a = h('button', { class: 'on' }, `Resume from ${fmtMin(Math.round(item.resumeTicks / 600e6))}`), b = h('button', {}, 'From the Beginning');
    const set = v => () => { fromStart = v; a.classList.toggle('on', !v); b.classList.toggle('on', v); };
    box.append(h('div', { class: 'seg' }, pressable(a, { tap: set(false) }), pressable(b, { tap: set(true) })));
  }
  box.append(h('div', { class: 'acts' },
    pressable(h('button', { class: 'btn primary', html: svg('play') + '<span>Watch Here</span>' }), { tap: () => jfPlay(item, ticks()) }),
    pressable(tv, { tap: () => jfPlayOnTv(item, ticks(), tv) })));
  return box;
}
async function jfPlayOnTv(item, startTicks, btn) {
  if (btn.classList.contains('busy')) return;
  const label = btn.lastChild.textContent;
  btn.classList.add('busy'); btn.lastChild.textContent = 'Starting on the TV…';
  toast(`Starting on the ${JF.tvName}. This can take up to a minute…`, 'tv');
  try { await api('/api/jf/playontv/' + item.id, { startTicks }); toast(`Playing on the ${JF.tvName}`, 'check'); JF.tvRefresh?.(); }
  catch (e) { toast(e.message); }
  btn.classList.remove('busy'); btn.lastChild.textContent = label;
}

// Full-screen player on this display (hls.js, loaded on first use).
function jfHls() {
  if (!JF.hls) JF.hls = new Promise((ok, fail) => {
    const s = h('script', { src: '/vendor/hls.min.js' });
    s.onload = ok; s.onerror = () => { JF.hls = null; s.remove(); fail(new Error('The player could not be loaded')); };
    document.head.append(s);
  });
  return JF.hls;
}
function jfPlay(item, startTicks) {
  if (JF.player) return;
  const title = item.type === 'Episode' ? `${item.series} · ${item.name}` : item.name;
  const video = h('video', { preload: 'auto', playsinline: true });
  const msg = h('div', { class: 'pmsg' }, 'Starting…');
  const pp = h('button', { class: 'round big' }), cur = h('span', { class: 'num' }), dur = h('span', { class: 'num' }), bar = h('i'), scrub = h('div', { class: 'scrub' }, bar);
  const back = pressable(h('button', { class: 'round txt' }, '−10'), { tap: () => skip(-10) }), fwd = pressable(h('button', { class: 'round txt' }, '+30'), { tap: () => skip(30) });
  const seekRow = h('div', { class: 'seek' }, cur, scrub, dur);
  const el = h('div', { class: 'sheet jfplayer' }, video, msg,
    h('div', { class: 'ptop' }, h('b', {}, title), pressable(h('button', { class: 'round', html: svg('close') }), { tap: () => close() })),
    h('div', { class: 'pbot' }, seekRow, h('div', { class: 'pctl' }, back, pressable(pp, { tap: () => { video.paused ? video.play().catch(() => {}) : video.pause(); } }), fwd)));
  let hls, session, started = false, closed = false, hideT, drag = null, pausedAt = Date.now(), n = 0;
  const report = event => session && api('/api/jf/progress', { event, itemId: item.id, positionTicks: (video.currentTime || 0) * 1e7, paused: video.paused,
    playSessionId: session.playSessionId, mediaSourceId: session.mediaSourceId, liveStreamId: session.liveStreamId, playMethod: session.playMethod }).catch(() => {});
  const onHide = () => { if (session) navigator.sendBeacon?.('/api/jf/progress', new Blob([JSON.stringify({ event: 'stop', itemId: item.id,
    positionTicks: (video.currentTime || 0) * 1e7, playSessionId: session.playSessionId, mediaSourceId: session.mediaSourceId, liveStreamId: session.liveStreamId })], { type: 'application/json' })); };
  function close() {
    if (closed) return;
    closed = true; clearInterval(timer); clearTimeout(hideT); removeEventListener('pagehide', onHide);
    report('stop');  // also ends the transcode on the server
    try { hls?.destroy(); } catch {}
    video.pause(); video.removeAttribute('src'); video.load();
    el.remove(); JF.player = null; wake();
  }
  const seekable = () => !session?.isLive && isFinite(video.duration) && video.duration > 0;
  const skip = d => { if (seekable()) video.currentTime = Math.max(0, Math.min(video.duration - 2, video.currentTime + d)); showCtl(); };
  const draw = () => {
    pp.innerHTML = svg(video.paused ? 'play' : 'pause');
    const ok = seekable();
    seekRow.style.visibility = back.style.visibility = fwd.style.visibility = ok ? '' : 'hidden';
    if (!ok) return;
    const t = drag ?? video.currentTime;
    cur.textContent = fmtClock(t); dur.textContent = fmtClock(video.duration); bar.style.width = t / video.duration * 100 + '%';
  };
  const showCtl = () => { el.classList.remove('hidectl'); clearTimeout(hideT); hideT = setTimeout(() => { if (!video.paused && drag == null) el.classList.add('hidectl'); }, 4000); };
  // Tap the picture to show / hide the controls.
  el.addEventListener('pointerdown', e => {
    if (el.classList.contains('hidectl')) showCtl();
    else if (e.target === video || e.target === msg) { if (!video.paused) el.classList.add('hidectl'); }
    else showCtl();
  });
  const at = e => { const r = scrub.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * video.duration; };
  scrub.addEventListener('pointerdown', e => { if (!seekable()) return; scrub.setPointerCapture(e.pointerId); drag = at(e); draw(); });
  scrub.addEventListener('pointermove', e => { if (drag != null) { drag = at(e); draw(); } });
  const drop = () => { if (drag == null) return; video.currentTime = Math.min(drag, video.duration - 2); drag = null; draw(); showCtl(); };
  scrub.addEventListener('pointerup', drop); scrub.addEventListener('pointercancel', () => { drag = null; draw(); });
  for (const ev of ['timeupdate', 'durationchange', 'play', 'seeking']) video.addEventListener(ev, draw);
  video.addEventListener('pause', () => { pausedAt = Date.now(); draw(); showCtl(); if (started) report('progress'); });
  video.addEventListener('playing', () => {
    msg.textContent = ''; draw(); showCtl();
    if (!started) { started = true; report('start'); }
  });
  video.addEventListener('waiting', () => { msg.textContent = 'Loading…'; });
  video.addEventListener('ended', close);
  video.addEventListener('error', () => { if (!closed) { msg.textContent = `Sorry, this couldn't be played here. Try “Play on ${JF.tvName}”.`; showCtl(); } });
  // Report progress every 10 s; close a player left paused (or stuck) for 15 minutes so the display can rest.
  const timer = setInterval(() => {
    if (started && !video.paused && ++n % 20 === 0) report('progress');
    if (video.paused && Date.now() - pausedAt > 15 * 60e3) close();
  }, 500);
  addEventListener('pagehide', onHide);
  el.close = close; JF.player = el;
  $('#sheets').append(el);
  draw(); showCtl();
  (async () => {
    try {
      const [s] = await Promise.all([api('/api/jf/stream/' + item.id, {}), jfHls()]);
      session = s;
      if (closed) return report('stop');
      const pos = startTicks > 0 && !session.isLive ? startTicks / 1e7 : 0;
      if (session.kind === 'hls' && window.Hls?.isSupported()) {
        hls = new Hls({ startPosition: pos || -1, maxBufferLength: 30, backBufferLength: 30,
          ...(session.isLive ? { liveSyncDurationCount: 3, liveMaxLatencyDurationCount: 10 } : {}) });
        hls.on(Hls.Events.ERROR, (_, d) => {
          if (!d.fatal) return;
          if (d.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad();
          else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
          else { msg.textContent = 'Sorry, playback stopped. Please close and try again.'; showCtl(); }
        });
        hls.loadSource(session.src); hls.attachMedia(video);
      } else {
        video.src = session.src;
        if (pos) video.addEventListener('loadedmetadata', () => { video.currentTime = pos; }, { once: true });
      }
      video.play().catch(() => { if (!closed && video.paused) { msg.textContent = 'Tap play to start'; showCtl(); } });
    } catch (e) { if (!closed) { msg.textContent = e.message; showCtl(); } }
  })();
}

// ------------------------------------------------------------------ standby (idle clock) + time-of-day wallpaper
let idleT, sbTimer;
const IDLE_MS = (Number(new URLSearchParams(location.search).get('idle')) || 180) * 1000;
function wake() {
  const sb = $('#standby');
  if (!sb.hidden) { sb.hidden = true; clearInterval(sbTimer); }
  clearTimeout(idleT); idleT = setTimeout(standby, IDLE_MS);
}
function standby() {
  if ($('#sheets').children.length) { idleT = setTimeout(standby, 30e3); return; }
  if (S.tab !== 'home') go('home');
  const sb = $('#standby'); sb.hidden = false;
  const draw = () => {
    const n = new Date(), t = hour12(n), hr = n.getHours(), night = hr >= 22 || hr < 6;
    sb.classList.toggle('nightmode', night);
    const w = st(S.cfg.weather), today = S.weather?.daily?.[0];
    const ev = S.events.find(e => new Date(e.end).getTime() > Date.now());
    const sp = st(S.cfg.speaker);
    const shift = (n.getMinutes() % 5) * 3 - 6;  // tiny drift against burn-in
    sb.innerHTML = `<div style="transform:translate(${shift}px,${-shift}px)"><div class="big">${t.hm}<small>${t.ap}</small></div>
      <div class="sd">${n.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</div></div>
      <div class="side">${w ? `<div class="card wbig">${wxIcon(w.s)}<div><b class="num">${deg(w.temperature)}</b><span>${WX_NAME[w.s] || w.s}${today ? ` · H:${deg(today.temp)} L:${deg(today.lo)}` : ''}</span></div></div>` : ''}
      ${T.list.length ? `<div class="card"><h3>${svg('timer')} Timer</h3><div style="font-size:2.2rem;font-weight:600" class="num">${fmtLeft(leftMs(T.list[0]))}</div></div>` : ''}
      ${sp?.s === 'playing' ? `<div class="card"><h3>${svg('music')} Now Playing</h3><div style="font-weight:700;font-size:1.05rem" class="sbt"></div></div>` : ''}
      ${!night && ev ? `<div class="card"><h3>${svg('cal')} Up Next</h3><div style="font-weight:700;font-size:1.05rem" class="sbe"></div></div>` : ''}</div>`;
    const sbt = $('.sbt', sb); if (sbt) sbt.textContent = [sp.media_title, sp.media_artist].filter(Boolean).join(' — ');
    const sbe = $('.sbe', sb); if (sbe) sbe.textContent = `${ev.title} · ${ev.allDay ? 'All day' : fmtTime(new Date(ev.start))}`;
  };
  draw(); clearInterval(sbTimer); sbTimer = setInterval(draw, 1000);
}
function wallpaper() {
  const hr = new Date().getHours();
  const p = hr >= 21 || hr < 5 ? 'night' : hr < 8 ? 'dawn' : hr < 17 ? 'day' : 'dusk';
  document.body.classList.remove('night', 'dawn', 'day', 'dusk'); document.body.classList.add(p);
}

// ------------------------------------------------------------------ data refresh
async function loadWeather() { try { S.weather = await api('/api/k/weather'); scheduleRefresh(); } catch {} }
async function loadCal() { try { S.events = (await api('/api/k/calendar')).events; scheduleRefresh(); } catch {} }
async function loadTodo() { try { S.todo = (await api('/api/k/todo')).items; scheduleRefresh(); } catch {} }

// ------------------------------------------------------------------ boot
(async function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('blur') === '0') document.body.classList.add('noblur');
  wallpaper(); setInterval(wallpaper, 60e3);
  for (;;) { try { S.cfg = await api('/api/k/config'); break; } catch { await new Promise(r => setTimeout(r, 3000)); } }
  S.version = S.cfg.version;
  renderRail(); renderChips(); go(TABS.some(t => t.id === q.get('tab')) ? q.get('tab') : 'home');
  connect();
  loadWeather(); loadCal(); loadTodo();
  setInterval(loadWeather, 10 * 60e3); setInterval(loadCal, 5 * 60e3); setInterval(loadTodo, 60e3);
  setInterval(() => { for (const f of S.railBinds) try { f(); } catch {} }, 5000);
  for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, e => {
    const sb = $('#standby');
    if (!sb.hidden && ev === 'pointerdown') { e.stopPropagation(); e.preventDefault(); }
    wake();
  }, true);
  wake();
  // Fresh start every night at ~3:30 to keep the long-running page healthy.
  // Heartbeat for the cast keeper: is this page visible and still drawing? (The hub's ambient screen can cover it.)
  let frames = 0; const tickF = () => { frames++; requestAnimationFrame(tickF); }; requestAnimationFrame(tickF);
  const beat = () => { const f = frames; frames = 0; api('/api/k/beat', { visible: document.visibilityState === 'visible', frames: f }).catch(() => {}); };
  beat(); setInterval(beat, 20e3); document.addEventListener('visibilitychange', beat);
  setInterval(() => { const n = new Date(); if (n.getHours() === 3 && n.getMinutes() === 30 && performance.now() > 3600e3 && !JF.player) location.reload(); }, 60e3);
})();
