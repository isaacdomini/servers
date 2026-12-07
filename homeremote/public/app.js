'use strict';
/* Home Remote — a simple, big-button remote for the house. */

// ------------------------------------------------------------------ icons
const P = {
  bulb: 'M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z',
  music: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
  remote: 'M15 9H9c-.55 0-1 .45-1 1v12c0 .55.45 1 1 1h6c.55 0 1-.45 1-1V10c0-.55-.45-1-1-1zm-3 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM7.05 6.05l1.41 1.41C9.37 6.56 10.62 6 12 6s2.63.56 3.54 1.46l1.41-1.41C15.68 4.78 13.93 4 12 4s-3.68.78-4.95 2.05zM12 0C8.96 0 6.21 1.23 4.22 3.22l1.41 1.41C7.26 3.01 9.51 2 12 2s4.74 1.01 6.36 2.64l1.41-1.41C17.79 1.23 15.04 0 12 0z',
  tv: 'M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z',
  tvplay: 'M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12zM9.5 7.5v7l6-3.5z',
  power: 'M13 3h-2v10h2V3zm4.83 2.17l-1.42 1.42C17.99 7.86 19 9.81 19 12c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-2.19 1.01-4.14 2.58-5.42L6.17 5.17C4.23 6.82 3 9.26 3 12c0 4.97 4.03 9 9 9s9-4.03 9-9c0-2.74-1.23-5.18-3.17-6.83z',
  play: 'M8 5v14l11-7z',
  pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  playpause: 'M2 5v14l9-7zM13 5h3v14h-3zM18 5h3v14h-3z',
  next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  volup: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  voldown: 'M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z',
  mute: 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  up: 'M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z',
  down: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z',
  left: 'M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6z',
  right: 'M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z',
  search: 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  phone: 'M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z',
  live: 'M21 6h-7.59l3.29-3.29L16 2l-4 4-4-4-.71.71L10.59 6H3c-1.1 0-2 .89-2 2v12c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.11-.9-2-2-2zm0 14H3V8h18v12zM9 10v8l7-4z',
  film: 'M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z',
  speaker: 'M17 2H7c-1.1 0-2 .9-2 2v16c0 1.1.9 1.99 2 1.99L17 22c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-5 2c1.1 0 2 .9 2 2s-.9 2-2 2c-1.11 0-2-.9-2-2s.89-2 2-2zm0 16c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
  bed: 'M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z',
  sofa: 'M21 9V7c0-1.65-1.35-3-3-3H6C4.35 4 3 5.35 3 7v2c-1.65 0-3 1.35-3 3v5c0 1.65 1.35 3 3 3v1c0 .55.45 1 1 1s1-.45 1-1v-1h14v1c0 .55.45 1 1 1s1-.45 1-1v-1c1.65 0 3-1.35 3-3v-5c0-1.65-1.35-3-3-3zM5 7c0-.55.45-1 1-1h12c.55 0 1 .45 1 1v2.78c-.61.55-1 1.34-1 2.22v2H6v-2c0-.88-.39-1.67-1-2.22V7z',
  dining: 'M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z',
  kitchen: 'M18 2.01L6 2c-1.1 0-2 .89-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.11-.9-1.99-2-1.99zM18 20H6v-9.02h12V20zm0-11H6V4h12v5zM8 5h2v3H8zm0 7h2v5H8z',
  stairs: 'M3 21h6v-5h5v-5h5V6h3V4h-5v5h-5v5H7v5H3z',
  hall: 'M19 19V5c0-1.1-.9-2-2-2H7c-1.1 0-2 .9-2 2v14H3v2h18v-2h-2zm-2 0H7V5h10v14zm-4-8h2v2h-2z',
  door: 'M19 19V4h-4V3H5v16H3v2h12V6h2v15h4v-2h-2zm-6 0H7V5h6v14zm-3-8h2v2h-2z',
  bath: 'M7 7c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm13 6V4.83C20 3.27 18.73 2 17.17 2c-.75 0-1.47.3-2 .83l-1.25 1.25c-.16-.05-.33-.08-.51-.08-.4 0-.77.12-1.08.32l2.76 2.76c.2-.31.32-.68.32-1.08 0-.18-.03-.34-.07-.51l1.25-1.25c.15-.15.36-.24.58-.24.46 0 .83.37.83.83V13h-6.85c-.3-.21-.57-.45-.82-.72l-1.4-1.55c-.19-.21-.43-.38-.69-.5-.31-.15-.65-.23-1-.23C6 10.01 5 11.01 5 12.25V13H2v6c0 1.1.9 2 2 2 0 .55.45 1 1 1h14c.55 0 1-.45 1-1 1.1 0 2-.9 2-2v-6h-2z',
  fan: 'M12 11c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1zm.5-9C17 2 17.11 5.57 14.75 6.75c-.99.49-1.43 1.54-1.62 2.47.48.2.9.51 1.22.91 3.7-2 7.68-1.21 7.68 2.37 0 4.5-3.57 4.6-4.75 2.23-.5-.99-1.56-1.43-2.49-1.62-.2.48-.51.89-.91 1.22 1.99 3.69 1.2 7.67-2.38 7.67-4.5 0-4.59-3.58-2.23-4.76.98-.49 1.42-1.53 1.62-2.45-.49-.2-.92-.52-1.24-.92C5.96 15.85 2 15.07 2 11.5 2 7 5.56 6.89 6.74 9.26c.5.99 1.55 1.42 2.48 1.61.19-.48.51-.9.92-1.22C8.15 5.96 8.94 2 12.5 2z',
  laundry: 'M9.17 16.83c1.56 1.56 4.1 1.56 5.66 0 1.56-1.56 1.56-4.1 0-5.66l-5.66 5.66zM18 2.01L6 2c-1.11 0-2 .89-2 2v16c0 1.11.89 2 2 2h12c1.11 0 2-.89 2-2V4c0-1.11-.89-1.99-2-1.99zM10 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM7 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm5 16c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z',
  tree: 'M17 12h2L12 2 5.05 12H7l-3.9 6h6.92v4h3.95v-4H21z',
  n: 'M6 3h3.6l4.8 11.2V3H18v18h-3.4L9.6 9.6V21H6z',
  prime: 'M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z',
  chev: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z',
  restart: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z',
  lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
  lockopen: 'M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6h1.9c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10z',
  garage: 'M20 9.55V20h-2v-8H6v8H4V9.55l8-3.6 8 3.6zM22 8l-10-4.5L2 8v14h6v-8h8v8h6V8zm-5 7H7v2h10v-2zm0 3H7v2h10v-2z',
  podcast: 'M12 1a9 9 0 0 0-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h3c1.66 0 3-1.34 3-3v-7a9 9 0 0 0-9-9z',
};
const NS = 'http://www.w3.org/2000/svg';
function icon(name) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[name] || P.bulb); s.append(p);
  return s;
}

// ------------------------------------------------------------------ tiny DOM helper
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const $ = (s, el = document) => el.querySelector(s);
// Element.append(null) inserts the text "null", so skip empty kids.
const add = (el, ...kids) => el.append(...kids.flat().filter(k => k != null && k !== false));
const buzz = (ms = 12) => { try { navigator.vibrate?.(ms); } catch {} };
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
             set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ------------------------------------------------------------------ API
async function api(path, body) {
  const r = await fetch(path, { method: body ? 'POST' : 'GET', credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401 && !path.startsWith('/api/auth')) { showPin(); throw new Error('Please enter the PIN'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
  return d;
}

let toastTimer;
function toast(msg, { err = false, ms = 3200, action, spinner = false } = {}) {
  const t = $('#toast');
  t.replaceChildren(...[spinner ? h('span', { class: 'spin' }) : null, h('span', {}, msg),
    action ? h('button', { onclick: () => { action.fn(); t.classList.remove('show'); } }, action.label) : null].filter(Boolean));
  t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// ------------------------------------------------------------------ overlays + Android back button
const overlays = [];
function openOverlay(el, onClose) {
  $('#overlays').append(el);
  overlays.push({ el, onClose });
  history.pushState({ ov: overlays.length }, '');
  document.body.style.overflow = 'hidden';
}
function closeOverlay() { if (overlays.length) history.back(); }
function closeAllOverlays() { if (overlays.length) history.go(-overlays.length); }
addEventListener('popstate', () => {
  const o = overlays.pop();
  if (o) { try { o.onClose?.(); } catch {} o.el.remove(); }
  if (!overlays.length) document.body.style.overflow = '';
});
function sheet(content, { full = false } = {}) {
  const s = h('div', { class: 'sheet' + (full ? ' full' : '') },
    full ? null : h('div', { class: 'grab' }),
    h('button', { class: 'close', 'aria-label': 'Close', onclick: closeOverlay }, icon('close')),
    content);
  const wrap = h('div', { class: 'sheet-wrap', onclick: e => { if (e.target === wrap) closeOverlay(); } }, s);
  openOverlay(wrap);
  return s;
}

// ------------------------------------------------------------------ state
const S = {
  tab: new URLSearchParams(location.search).get('tab') || ls.get('tab', 'lights'),
  config: null, states: {}, busy: new Set(),
  speaker: ls.get('speaker', null),
  tvSeg: new URLSearchParams(location.search).get('seg') || ls.get('tvSeg', 'malayalam'),
  views: null, update: null, observers: [],
  playlists: null,
};
const TABS = [
  { id: 'lights', label: 'Home', ml: 'വീട്', icon: 'home' },
  { id: 'music', label: 'Music', ml: 'പാട്ട്', icon: 'music' },
  { id: 'remote', label: 'Remote', ml: 'റിമോട്ട്', icon: 'remote' },
  { id: 'tv', label: 'TV', ml: 'ടിവി', icon: 'tv' },
];

function renderTabs() {
  $('#tabs').replaceChildren(...TABS.map(t => h('button', {
    class: 'tab', role: 'tab', 'data-tab': t.id, 'aria-selected': String(S.tab === t.id),
    onclick: () => { buzz(8); go(t.id); },
  }, icon(t.icon), h('b', {}, t.label), h('small', {}, t.ml))));
}
function go(tab) {
  S.tab = tab; ls.set('tab', tab);
  S.observers.forEach(o => o.disconnect()); S.observers = [];
  clearInterval(S.heroTimer);
  S.update = null;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  const v = $('#view');
  v.replaceChildren(({ lights: viewLights, music: viewMusic, remote: viewRemote, tv: viewTv })[tab]());
  scrollTo(0, 0);
  if (tab !== 'tv') refreshStates();
}
async function refreshStates() {
  try { S.states = await api('/api/states'); S.update?.(); } catch (e) { /* offline blip: keep last state */ }
}
const st = id => S.states[id] || {};
const isOn = id => { const s = st(id).state; return s && !['off', 'unavailable', 'unknown', 'standby'].includes(s); };

function header(title, ml, sub, right) {
  return h('div', { class: 'head' },
    h('div', {}, h('h1', {}, title), h('div', { class: 'sub' }, sub || '', ml ? h('span', { class: 'ml' }, ml) : null)),
    right || null);
}
function greeting() {
  const hr = new Date().getHours();
  return hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
}

// ================================================================== LIGHTS
function viewLights() {
  const lights = S.config.lights;
  const tiles = new Map();
  const sub = h('span', {});
  const tile = l => {
    const nm = h('div', { class: 'nm' }, l.name), stx = h('div', { class: 'st' });
    const el = h('div', { class: 'light', role: 'button', tabindex: '0', 'aria-label': l.name,
      onclick: () => toggleLight(l.id) },
      h('div', { class: 'ic' }, icon(l.icon || 'bulb')), h('div', {}, nm, stx));
    tiles.set(l.id, { el, stx, l });
    return el;
  };
  const updTile = id => {
    const t = tiles.get(id); if (!t) return;
    const s = st(id), on = isOn(id), una = s.state === 'unavailable';
    t.el.classList.toggle('on', on);
    t.el.classList.toggle('unavailable', !!una);
    t.el.classList.toggle('busy', S.busy.has(id));
    t.el.setAttribute('aria-pressed', String(on));
    const pct = s.brightness ? Math.round(s.brightness / 2.55) : null;
    t.stx.textContent = una ? 'Not available' : on ? (pct && s.dimmable ? `On · ${pct}%` : 'On') : 'Off';
    let slider = t.el.querySelector('.dim');
    if (on && s.dimmable) {
      if (!slider) {
        slider = h('input', { class: 'dim', type: 'range', min: '5', max: '100', step: '5', 'aria-label': `${t.l.name} brightness`,
          onclick: e => e.stopPropagation(), onpointerdown: e => e.stopPropagation(),
          onchange: e => setBrightness(id, Number(e.target.value)),
          oninput: e => { t.stx.textContent = `On · ${e.target.value}%`; } });
        t.el.append(slider);
      }
      if (document.activeElement !== slider && pct) slider.value = pct;
    } else if (slider) slider.remove();
  };
  const main = lights.filter(l => l.group !== 'more'), more = lights.filter(l => l.group === 'more');
  let moreOpen = ls.get('moreLights', false);
  const moreGrid = h('div', { class: 'grid2', style: { marginTop: '12px', display: moreOpen ? '' : 'none' } }, more.map(tile));
  const moreBtn = h('button', { class: 'more-btn', onclick: () => {
    moreOpen = !moreOpen; ls.set('moreLights', moreOpen);
    moreGrid.style.display = moreOpen ? '' : 'none';
    moreBtn.lastChild.textContent = moreOpen ? 'Fewer rooms' : `More rooms (${more.length})`;
  } }, icon('chev'), h('span', {}, moreOpen ? 'Fewer rooms' : `More rooms (${more.length})`));
  const allOff = h('button', { class: 'alloff', onclick: async () => {
    const on = lights.filter(l => isOn(l.id));
    if (!on.length) return toast('All the lights are already off');
    buzz(20);
    on.forEach(l => { S.states[l.id] = { ...st(l.id), state: 'off' }; updTile(l.id); });
    updSub();
    await Promise.all(on.map(l => api('/api/light', { entity_id: l.id, on: false }).catch(() => {})));
    toast('Turned off all the lights');
    setTimeout(refreshStates, 900);
  } }, 'All off');
  const updSub = () => {
    const n = lights.filter(l => isOn(l.id)).length;
    sub.textContent = n === 0 ? 'All lights are off' : n === 1 ? '1 light is on' : `${n} lights are on`;
  };
  const doorTiles = (S.config.doors || []).map(d => {
    const stx = h('div', { class: 'st' }), ic = h('div', { class: 'ic' });
    const el = h('div', { class: 'light door', role: 'button', tabindex: '0', 'aria-label': d.name, onclick: () => doorAction(d) },
      ic, h('div', {}, h('div', { class: 'nm' }, d.name), stx));
    return { d, el, stx, ic };
  });
  const updDoors = () => doorTiles.forEach(({ d, el, stx, ic }) => {
    const s = st(d.id).state || 'unknown';
    const secure = s === 'locked' || s === 'closed';
    const moving = ['locking', 'unlocking', 'opening', 'closing'].includes(s);
    el.classList.toggle('secure', secure); el.classList.toggle('open', !secure && !moving && s !== 'unavailable' && s !== 'unknown');
    el.classList.toggle('busy', moving || S.busy.has(d.id));
    el.classList.toggle('unavailable', s === 'unavailable');
    ic.replaceChildren(icon(d.kind === 'lock' ? (s === 'locked' ? 'lock' : 'lockopen') : 'garage'));
    const label = { locked: 'Locked', unlocked: 'Unlocked', open: 'Open', closed: 'Closed', locking: 'Locking…', unlocking: 'Unlocking…',
      opening: 'Opening…', closing: 'Closing…', jammed: 'Jammed!', unavailable: 'Not available' }[s] || s;
    const bat = st(d.id).battery;
    stx.textContent = label + (bat != null && bat <= 25 ? ` · battery ${bat}%` : '');
  });
  S.update = () => { tiles.forEach((_, id) => updTile(id)); updSub(); updDoors(); };
  S.updTile = updTile;
  const frag = h('div', {},
    header(greeting(), null, null, allOff),
    doorTiles.length ? h('div', {}, h('div', { class: 'section-title', style: { marginTop: '8px' } }, 'Doors', h('span', { class: 'ml' }, 'വാതിലുകൾ')),
      h('div', { class: 'grid2' }, doorTiles.map(t => t.el))) : null,
    h('div', { class: 'section-title' }, 'Lights', h('span', { class: 'ml' }, 'ലൈറ്റുകൾ'), h('span', { class: 'count' }, sub)),
    h('div', { class: 'grid2' }, main.map(tile)),
    more.length ? moreBtn : null, moreGrid);
  S.update();
  return frag;
}
function doorAction(d) {
  const s = st(d.id).state;
  if (!s || s === 'unavailable') return toast(`${d.name} is not available right now`, { err: true });
  buzz(15);
  const isLock = d.kind === 'lock';
  const secure = s === 'locked' || s === 'closed' || s === 'closing' || s === 'locking';
  const action = isLock ? (secure ? 'unlock' : 'lock') : (secure ? 'open' : 'close');
  const verb = { lock: 'Lock', unlock: 'Unlock', open: 'Open', close: 'Close' }[action];
  const warn = action === 'unlock' || action === 'open';
  const yes = h('button', { class: 'wbtn', style: { background: warn ? 'var(--red)' : 'var(--green)', color: warn ? '#fff' : '#032412' },
    onclick: async () => {
      buzz(30); yes.disabled = true; yes.replaceChildren(h('span', { class: 'spin' }), `${verb}ing…`);
      S.busy.add(d.id);
      try { await api('/api/door', { entity_id: d.id, action }); closeOverlay(); toast(`${d.name}: ${verb.toLowerCase()} command sent`); }
      catch (e) { closeOverlay(); toast(e.message, { err: true, ms: 6000 }); }
      S.busy.delete(d.id);
      [800, 3000, 8000, 15000].forEach(t => setTimeout(refreshStates, t));
    } }, icon(action === 'unlock' ? 'lockopen' : isLock ? 'lock' : 'garage'), `Yes, ${verb.toLowerCase()} it`);
  sheet(h('div', { class: 'pad choose' },
    h('h3', {}, `${verb} the ${d.name.toLowerCase()}?`),
    h('p', {}, `It is ${({ locked: 'locked', unlocked: 'unlocked', open: 'open', closed: 'closed' })[s] || s} right now.`),
    h('div', { class: 'watch' }, yes, h('button', { class: 'wbtn ghost', onclick: closeOverlay }, 'Cancel'))));
}
async function toggleLight(id) {
  if (S.busy.has(id) || st(id).state === 'unavailable') return;
  buzz(15);
  const was = isOn(id);
  S.states[id] = { ...st(id), state: was ? 'off' : 'on' };
  S.busy.add(id); S.updTile?.(id);
  try { await api('/api/light', { entity_id: id, on: !was }); }
  catch (e) { S.states[id] = { ...st(id), state: was ? 'on' : 'off' }; toast(e.message, { err: true }); }
  finally { S.busy.delete(id); S.update?.(); setTimeout(refreshStates, 700); }
}
async function setBrightness(id, pct) {
  buzz(8);
  S.states[id] = { ...st(id), brightness: Math.round(pct * 2.55) };
  try { await api('/api/light', { entity_id: id, on: true, brightness_pct: pct }); } catch (e) { toast(e.message, { err: true }); }
  setTimeout(refreshStates, 700);
}

// ================================================================== MUSIC
function viewMusic() {
  const speakers = S.config.speakers;
  if (!speakers.some(s => s.id === S.speaker)) S.speaker = speakers[0].id;
  const chips = h('div', { class: 'chips' });
  const art = h('div', { class: 'np-art' }, icon('music'));
  const title = h('div', { class: 'np-title' }), artist = h('div', { class: 'np-artist' });
  const ppBtn = h('button', { class: 'round big', 'aria-label': 'Play or pause', onclick: () => musicCtl('play_pause') }, icon('play'));
  const vol = h('input', { class: 'range', type: 'range', min: '0', max: '100', step: '2', 'aria-label': 'Volume',
    onchange: e => musicCtl('volume', Number(e.target.value) / 100) });
  const results = h('div', {});
  const featuredBox = h('div', { class: 'pl-grid' }, Array.from({ length: 4 }, () => h('div', { class: 'pl skeleton', style: { aspectRatio: '0.8' } })));
  const allBox = h('div', {});

  const renderChips = () => chips.replaceChildren(...speakers.map(s => h('button', {
    class: 'chip', 'aria-pressed': String(s.id === S.speaker),
    onclick: () => { buzz(8); S.speaker = s.id; ls.set('speaker', s.id); renderChips(); updNp(); },
  }, st(s.id).state === 'playing' ? h('span', { class: 'dot' }) : null, s.name)));
  const updNp = () => {
    const s = st(S.speaker), playing = s.state === 'playing', has = !!s.title && ['playing', 'paused'].includes(s.state);
    title.textContent = has ? s.title : 'Nothing playing';
    artist.textContent = has ? (s.artist || '') : 'Tap a playlist below to start';
    art.style.backgroundImage = has && s.picture ? `url("${s.picture}")` : '';
    art.replaceChildren(has && s.picture ? '' : icon('music'));
    ppBtn.replaceChildren(icon(playing ? 'pause' : 'play'));
    if (document.activeElement !== vol && s.volume != null) vol.value = Math.round(s.volume * 100);
  };
  S.update = () => { renderChips(); updNp(); };

  const plCard = (p, showSub) => h('button', { class: 'pl', onclick: () => playMusic(p) },
    h('div', { class: 'art', style: p.image ? { backgroundImage: `url("${p.image}")` } : {} },
      p.image ? null : icon(p.type === 'podcast' ? 'podcast' : 'music'),
      h('span', { class: 'playfab' }, icon('play'))),
    h('div', { class: 't' }, p.name, showSub && p.sub ? h('small', {}, p.sub) : p.type === 'podcast' ? h('small', {}, 'Podcast') : null));

  (async () => {
    try {
      S.playlists ||= await api('/api/music/playlists');
      const all = [...S.playlists.playlists, ...S.playlists.podcasts];
      const featNames = S.config.featuredPlaylists.map(n => n.toLowerCase());
      const featured = featNames.map(n => all.find(p => p.name.toLowerCase() === n)).filter(Boolean);
      const rest = S.playlists.playlists.filter(p => !featured.includes(p));
      featuredBox.replaceChildren(...featured.map(p => plCard(p)));
      let shown = 12;
      const grid = h('div', { class: 'pl-grid' });
      const moreBtn = h('button', { class: 'more-btn', onclick: () => { shown += 24; draw(); } }, icon('chev'), h('span', {}, 'Show more'));
      const draw = () => { grid.replaceChildren(...rest.slice(0, shown).map(p => plCard(p))); moreBtn.style.display = shown >= rest.length ? 'none' : ''; };
      draw();
      allBox.replaceChildren(h('div', { class: 'section-title' }, 'All playlists', h('span', { class: 'count' }, String(rest.length))), grid, moreBtn);
    } catch (e) { featuredBox.replaceChildren(h('div', { class: 'empty' }, 'Could not load music. ', e.message)); }
  })();

  let searchT;
  const search = h('div', { class: 'search' }, icon('search'), h('input', { type: 'search', placeholder: 'Search songs, singers, playlists', enterkeyhint: 'search',
    oninput: e => {
      clearTimeout(searchT);
      const q = e.target.value.trim();
      if (!q) return results.replaceChildren();
      searchT = setTimeout(async () => {
        results.replaceChildren(h('div', { class: 'loadmore' }, h('span', { class: 'spin' })));
        try {
          const d = await api('/api/music/search?q=' + encodeURIComponent(q));
          results.replaceChildren(d.results.length
            ? h('div', {}, h('div', { class: 'section-title' }, 'Results'), h('div', { class: 'pl-grid' }, d.results.slice(0, 24).map(p => plCard(p, true))))
            : h('div', { class: 'empty' }, `Nothing found for “${q}”`));
        } catch (err) { results.replaceChildren(h('div', { class: 'empty' }, err.message)); }
      }, 500);
    } }));

  const frag = h('div', {},
    header('Music', 'പാട്ടുകൾ', 'Play songs in any room ·'),
    h('div', { class: 'section-title', style: { marginTop: '8px' } }, 'Play on', h('span', { class: 'ml' }, 'ഏത് മുറിയിൽ?')),
    chips,
    h('div', { class: 'np' },
      h('div', { class: 'np-top' }, art, h('div', { class: 'np-txt' }, title, artist)),
      h('div', { class: 'np-ctrls' },
        h('button', { class: 'round', 'aria-label': 'Previous', onclick: () => musicCtl('previous') }, icon('prev')),
        ppBtn,
        h('button', { class: 'round', 'aria-label': 'Next', onclick: () => musicCtl('next') }, icon('next'))),
      h('div', { class: 'vol' }, icon('voldown'), vol, icon('volup'))),
    h('div', { style: { marginTop: '22px' } }, search),
    results,
    h('div', { class: 'section-title' }, 'Malayalam & Christian', h('span', { class: 'ml' }, 'മലയാളം')),
    featuredBox,
    allBox);
  S.update();
  return frag;
}
const speakerName = id => S.config.speakers.find(s => s.id === id)?.name || 'speaker';
async function playMusic(p) {
  buzz(20);
  toast(`Starting “${p.name}” in ${speakerName(S.speaker)}…`, { spinner: true, ms: 0 });
  try {
    await api('/api/music/play', { uri: p.uri, player: S.speaker, type: p.type });
    toast(`Playing “${p.name}” in ${speakerName(S.speaker)}`);
    scrollTo({ top: 0, behavior: 'smooth' });
  } catch (e) { toast(e.message, { err: true, ms: 5000 }); }
  setTimeout(refreshStates, 1500); setTimeout(refreshStates, 4000);
}
async function musicCtl(action, value) {
  buzz(12);
  if (action === 'play_pause') { const s = st(S.speaker); S.states[S.speaker] = { ...s, state: s.state === 'playing' ? 'paused' : 'playing' }; S.update?.(); }
  try { await api('/api/music/control', { player: S.speaker, action, value }); } catch (e) { toast(e.message, { err: true }); }
  setTimeout(refreshStates, 800);
}

// ================================================================== REMOTE
function viewRemote() {
  const tv = S.config.tv;
  const mp = tv.media_player;
  const lbl = h('span', {});
  const pwr = h('button', { class: 'power', onclick: () => {
    buzz(30);
    const on = isOn(mp);
    S.states[mp] = { ...st(mp), state: on ? 'off' : 'on' }; S.update();
    tvCmd(on ? 'off' : 'on');
    setTimeout(refreshStates, 2500);
  } });
  S.update = () => {
    const on = isOn(mp), s = st(mp);
    lbl.textContent = on ? (s.app ? `On · ${s.app}` : 'The TV is on') : 'The TV is off';
    pwr.className = 'power' + (on ? ' off' : '');
    pwr.replaceChildren(icon('power'), on ? 'Turn off' : 'Turn on');
  };
  // Hold-to-repeat buttons (D-pad + volume)
  const hold = (key, cls, content, label) => {
    let t1, t2;
    const stop = () => { clearTimeout(t1); clearInterval(t2); };
    return h('button', { class: cls, 'aria-label': label,
      onpointerdown: e => { e.preventDefault(); stop(); key && tvKey(key); t1 = setTimeout(() => { t2 = setInterval(() => tvKey(key, 6), 200); }, 450); },
      onpointerup: stop, onpointerleave: stop, onpointercancel: stop, oncontextmenu: e => e.preventDefault(),
    }, content);
  };
  const tap = (key, content, label) => h('button', { class: 'rbtn', onclick: () => tvKey(key) }, content, label);
  const frag = h('div', {},
    header('Remote', 'റിമോട്ട്', tv.name + ' ·'),
    h('div', { class: 'tvstatus' },
      h('div', { class: 'iconbtn', style: { color: 'var(--rose)' } }, icon('tv')),
      h('div', { class: 'lbl' }, h('b', {}, tv.name), lbl), pwr),
    h('div', { class: 'rrow one' }, tap('MEDIA_PLAY_PAUSE', icon('playpause'), 'Play / Pause')),
    h('div', { class: 'dpad' },
      hold('DPAD_UP', 'up', icon('up'), 'Up'), hold('DPAD_DOWN', 'down', icon('down'), 'Down'),
      hold('DPAD_LEFT', 'left', icon('left'), 'Left'), hold('DPAD_RIGHT', 'right', icon('right'), 'Right'),
      h('button', { class: 'ok', onclick: () => tvKey('DPAD_CENTER', 25) }, 'OK')),
    h('div', { class: 'rrow two' }, tap('BACK', icon('back'), 'Back'), tap('HOME', icon('home'), 'Home')));
  S.update();
  return frag;
}
function tvKey(key, vib = 12) { buzz(vib); api('/api/tv', { action: 'key', value: key }).catch(e => toast(e.message, { err: true })); }
function tvCmd(action, value) { return api('/api/tv', { action, value }).catch(e => toast(e.message, { err: true })); }

// ================================================================== TV (Jellyfin)
const img = (id, type = 'Primary', q = 'fillHeight=420') => id ? `/jf/Items/${id}/Images/${type}?${q}&quality=82&format=Jpg` : '';
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
async function getViews() {
  S.views ||= await api('/api/jf/views');
  return S.views;
}
const viewByName = name => S.views?.find(v => v.name.toLowerCase().includes(name.toLowerCase()));

function posterCard(i, { wide = false } = {}) {
  const imgSrc = wide ? (i.thumb ? img(i.thumb, 'Thumb', 'fillWidth=460') : i.backdrop ? img(i.backdrop, 'Backdrop', 'fillWidth=460') : img(i.img, 'Primary', 'fillWidth=460'))
                      : img(i.type === 'Episode' && i.seriesId ? i.seriesId : i.img);
  const p = h('div', { class: 'p' },
    imgSrc ? h('img', { src: imgSrc, loading: 'lazy', alt: '', style: { width: '100%', height: '100%', objectFit: 'cover' },
      onerror: e => e.target.replaceWith(h('div', { class: 'fallback' }, i.name)) }) : h('div', { class: 'fallback' }, i.name),
    i.progress > 1 && i.progress < 97 ? h('div', { class: 'bar' }, h('i', { style: { width: i.progress + '%' } })) : null);
  const name = i.type === 'Episode' ? i.series : i.name;
  const sub = i.type === 'Episode' ? `S${i.season} · E${i.episode} · ${i.name}` : (i.year || '');
  return h('button', { class: 'poster' + (wide ? ' wide' : ''), onclick: () => (i.type === 'Episode' ? chooseWatch(i) : openItem(i.id)) },
    p, h('div', { class: 'n' }, name), sub ? h('div', { class: 'y' }, sub) : null);
}
function row(title, ml, loader, opts = {}) {
  const r = h('div', { class: 'row' }, Array.from({ length: 4 }, () => h('div', { class: 'poster' + (opts.wide ? ' wide' : '') }, h('div', { class: 'p skeleton' }))));
  const box = h('div', {}, h('div', { class: 'section-title' }, title, ml ? h('span', { class: 'ml' }, ml) : null), r);
  loader().then(items => {
    if (!items.length) return box.remove();
    r.replaceChildren(...items.map(i => posterCard(i, opts)));
  }).catch(() => box.remove());
  return box;
}
function infiniteGrid(params) {
  const grid = h('div', { class: 'pgrid' });
  const sentinel = h('div', { class: 'loadmore' }, h('span', { class: 'spin' }));
  let start = 0, total = Infinity, loading = false;
  const io = new IntersectionObserver(async es => {
    if (!es.some(e => e.isIntersecting) || loading || start >= total) return;
    loading = true;
    try {
      const d = await api('/api/jf/items?' + new URLSearchParams({ ...params, start, limit: 30 }));
      total = d.total; start += d.items.length;
      grid.append(...d.items.map(i => posterCard(i)));
      if (start >= total || !d.items.length) { io.disconnect(); sentinel.replaceChildren(total ? '' : 'Nothing here yet'); }
    } catch (e) { sentinel.replaceChildren(e.message); io.disconnect(); }
    loading = false;
    if (start < total) { io.unobserve(sentinel); io.observe(sentinel); }
  }, { rootMargin: '800px' });
  io.observe(sentinel);
  S.observers.push(io);
  return h('div', {}, grid, sentinel);
}
function sortChips(options, current, onPick) {
  const box = h('div', { class: 'chips', style: { marginBottom: '14px' } });
  const draw = cur => box.replaceChildren(...options.map(o => h('button', { class: 'chip', 'aria-pressed': String(o.id === cur),
    onclick: () => { buzz(8); draw(o.id); onPick(o.id); } }, o.label)));
  draw(current);
  return box;
}

function viewTv() {
  const content = h('div', {});
  const SEGS = [
    { id: 'malayalam', label: 'Malayalam' },
    { id: 'live', label: 'Live TV' },
    { id: 'shows', label: 'Shows' },
    { id: 'movies', label: 'Hindi & English' },
  ];
  const seg = h('div', { class: 'seg' });
  const drawSeg = () => seg.replaceChildren(...SEGS.map(s => h('button', { 'aria-pressed': String(S.tvSeg === s.id),
    onclick: () => { buzz(8); S.tvSeg = s.id; ls.set('tvSeg', s.id); drawSeg(); showSeg(); } }, s.label)));
  const showSeg = async () => {
    S.observers.forEach(o => o.disconnect()); S.observers = []; clearInterval(S.heroTimer);
    content.replaceChildren(h('div', { class: 'loadmore' }, h('span', { class: 'spin' })));
    try {
      await getViews();
      const fn = { malayalam: segMalayalam, live: segLive, shows: segShows, movies: segMovies }[S.tvSeg] || segMalayalam;
      content.replaceChildren(await fn());
    } catch (e) { content.replaceChildren(h('div', { class: 'empty' }, 'Could not reach the TV library. ', e.message)); }
  };
  drawSeg(); showSeg();
  return h('div', {},
    header('TV', 'ടിവി', 'Movies, shows & live channels ·', h('button', { class: 'iconbtn', 'aria-label': 'Search', onclick: openSearch }, icon('search'))),
    seg, content);
}

async function segMalayalam() {
  const lib = viewByName(S.config.jellyfin.featuredLibrary);
  if (!lib) return h('div', { class: 'empty' }, 'Malayalam library not found');
  const heroBox = h('div', { class: 'row', style: { scrollSnapType: 'x mandatory' } }, h('div', { class: 'hero skeleton' }));
  const dots = h('div', { class: 'herodots' });
  api(`/api/jf/items?parent=${lib.id}&types=Movie&sort=DateCreated&order=Descending&limit=8`).then(d => {
    const items = d.items.filter(i => i.backdrop || i.img).slice(0, 6);
    heroBox.replaceChildren(...items.map(i => h('button', { class: 'hero', style: { flex: 'none', width: '100%', scrollSnapAlign: 'center',
      backgroundImage: `url("${i.backdrop ? img(i.backdrop, 'Backdrop', 'fillWidth=900') : img(i.img, 'Primary', 'fillWidth=700')}")` },
      onclick: () => openItem(i.id) },
      h('div', { class: 'in' }, h('span', { class: 'tag' }, 'New Malayalam movie'), h('h2', {}, i.name),
        h('div', { class: 'meta' }, [i.year, i.runtime ? fmtMin(i.runtime) : null, i.genres?.slice(0, 2).join(', ')].filter(Boolean).join('  ·  '))))));
    heroBox.style.gap = '12px';
    let idx = 0, touched = false;
    const drawDots = () => dots.replaceChildren(...items.map((_, k) => h('i', { class: k === idx ? 'on' : '' })));
    drawDots();
    heroBox.addEventListener('scroll', () => { const w = heroBox.clientWidth; const n = Math.round(heroBox.scrollLeft / (w + 12)); if (n !== idx) { idx = n; drawDots(); } }, { passive: true });
    heroBox.addEventListener('touchstart', () => { touched = true; }, { passive: true });
    S.heroTimer = setInterval(() => {
      if (touched || !heroBox.isConnected) return;
      idx = (idx + 1) % items.length;
      heroBox.scrollTo({ left: idx * (heroBox.clientWidth + 12), behavior: 'smooth' });
    }, 6500);
  }).catch(() => heroBox.remove());

  let sort = ls.get('mollySort', 'new');
  const SORTS = { new: { sort: 'DateCreated', order: 'Descending' }, year: { sort: 'PremiereDate,ProductionYear', order: 'Descending' }, az: { sort: 'SortName', order: 'Ascending' } };
  const gridBox = h('div', {});
  const drawGrid = () => gridBox.replaceChildren(infiniteGrid({ parent: lib.id, types: 'Movie', ...SORTS[sort] }));
  drawGrid();
  return h('div', {},
    h('div', { style: { position: 'relative' } }, heroBox, dots),
    row('Continue watching', 'തുടർന്നു കാണുക', () => api('/api/jf/resume').then(d => d.items), { wide: true }),
    row('Recently added', 'പുതിയ സിനിമകൾ', () => api(`/api/jf/items?parent=${lib.id}&types=Movie&sort=DateCreated&order=Descending&limit=20&start=6`).then(d => d.items)),
    row('Top rated', null, () => api(`/api/jf/items?parent=${lib.id}&types=Movie&sort=CommunityRating&order=Descending&limit=20`).then(d => d.items)),
    h('div', { class: 'section-title' }, 'All Malayalam movies', h('span', { class: 'ml' }, 'മലയാളം സിനിമകൾ')),
    sortChips([{ id: 'new', label: 'Newest added' }, { id: 'year', label: 'Release year' }, { id: 'az', label: 'A – Z' }], sort,
      v => { sort = v; ls.set('mollySort', v); drawGrid(); }),
    gridBox);
}

async function segLive() {
  const { groups } = await api('/api/jf/channels');
  if (!groups.length) return h('div', { class: 'empty' }, 'No live channels found');
  const chTile = c => h('button', { class: 'ch', onclick: () => chooseWatch({ ...c, type: 'TvChannel' }) },
    h('div', { class: 'logo' }, h('span', { class: 'live' }, 'LIVE'),
      c.img ? h('img', { src: img(c.img, 'Primary', 'maxWidth=320'), loading: 'lazy', alt: '', onerror: e => e.target.replaceWith(h('div', { class: 'fallback' }, c.name)) })
            : h('div', { class: 'fallback' }, c.name)),
    h('div', { class: 't' }, h('b', {}, c.name), h('span', {}, c.program?.name || 'Live now')));
  return h('div', {}, groups.map(g => h('div', {},
    h('div', { class: 'section-title' }, g.name, g.sub ? h('span', { class: 'ml' }, g.sub) : null, h('span', { class: 'count' }, String(g.items.length))),
    h('div', { class: 'ch-grid' }, g.items.map(chTile)))));
}

async function segShows() {
  const lib = viewByName(S.config.jellyfin.showsLibrary);
  return h('div', {},
    row('Continue watching', 'തുടർന്നു കാണുക', () => api('/api/jf/resume').then(d => d.items.filter(i => i.type === 'Episode')), { wide: true }),
    lib ? row('New shows', null, () => api(`/api/jf/items?parent=${lib.id}&types=Series&sort=DateLastContentAdded&order=Descending&limit=20`).then(d => d.items)) : null,
    h('div', { class: 'section-title' }, 'All shows', h('span', { class: 'ml' }, 'പരമ്പരകൾ')),
    infiniteGrid({ ...(lib ? { parent: lib.id } : {}), types: 'Series', sort: 'SortName', order: 'Ascending' }));
}

async function segMovies() {
  const libs = S.config.jellyfin.otherMovieLibraries.map(viewByName).filter(Boolean);
  if (!libs.length) return h('div', { class: 'empty' }, 'No other movie libraries');
  let cur = ls.get('otherLib', libs[0].id);
  if (!libs.some(l => l.id === cur)) cur = libs[0].id;
  const gridBox = h('div', {});
  const draw = () => gridBox.replaceChildren(infiniteGrid({ parent: cur, types: 'Movie', sort: 'DateCreated', order: 'Descending' }));
  draw();
  return h('div', { style: { marginTop: '14px' } },
    sortChips(libs.map(l => ({ id: l.id, label: l.name.replace(/ movies$/i, '') })), cur, v => { cur = v; ls.set('otherLib', v); draw(); }),
    gridBox);
}

function openSearch() {
  const results = h('div', { class: 'pgrid', style: { marginTop: '18px' } });
  let t;
  const input = h('input', { type: 'search', placeholder: 'Search movies and shows', enterkeyhint: 'search',
    oninput: e => {
      clearTimeout(t);
      const q = e.target.value.trim();
      if (q.length < 2) return results.replaceChildren();
      t = setTimeout(async () => {
        try {
          const d = await api('/api/jf/items?' + new URLSearchParams({ search: q, types: 'Movie,Series', limit: 40, sort: 'SortName' }));
          results.replaceChildren(...(d.items.length ? d.items.map(i => posterCard(i)) : [h('div', { class: 'empty', style: { gridColumn: '1/-1' } }, `Nothing found for “${q}”`)]));
        } catch (err) { results.replaceChildren(h('div', { class: 'empty' }, err.message)); }
      }, 400);
    } });
  sheet(h('div', { class: 'pad', style: { paddingTop: 'calc(var(--safe-t) + 72px)' } },
    h('div', { class: 'search' }, icon('search'), input), results), { full: true });
  setTimeout(() => input.focus(), 250);
}

async function openItem(id) {
  buzz(8);
  const body = h('div', {}, h('div', { class: 'det-hero skeleton' }));
  sheet(body, { full: true });
  let it;
  try { it = await api('/api/jf/item/' + id); } catch (e) { body.replaceChildren(h('div', { class: 'empty', style: { paddingTop: '90px' } }, e.message)); return; }
  const meta = [it.year, it.runtime ? fmtMin(it.runtime) : null, it.official, it.rating ? `★ ${it.rating.toFixed(1)}` : null].filter(Boolean);
  const content = h('div', { class: 'pad' });
  body.replaceChildren(
    h('div', { class: 'det-hero', style: { backgroundImage: it.backdrop ? `url("${img(it.backdrop, 'Backdrop', 'fillWidth=1000')}")` : `url("${img(it.img, 'Primary', 'fillWidth=800')}")` } }),
    h('div', { class: 'pad' },
      h('div', { class: 'det-top' },
        h('div', { class: 'p', style: { backgroundImage: `url("${img(it.img)}")` } }),
        h('div', {}, h('h2', {}, it.name), h('div', { class: 'meta' }, meta.map(m => h('span', {}, m))))),
      it.genres?.length ? h('div', { class: 'cast' }, it.genres.join(' · ')) : null),
    content);
  if (it.type === 'Series') {
    add(content, it.overview ? h('p', { class: 'overview' }, it.overview) : null);
    const eps = h('div', { style: { marginTop: '8px' } });
    const loadSeason = async sid => {
      eps.replaceChildren(h('div', { class: 'loadmore' }, h('span', { class: 'spin' })));
      const d = await api(`/api/jf/episodes/${it.id}?season=${sid}`);
      eps.replaceChildren(...d.items.map(e => h('button', { class: 'ep', onclick: () => chooseWatch(e) },
        h('div', { class: 'th', style: { backgroundImage: `url("${img(e.img || e.thumb, 'Primary', 'fillWidth=300')}")` } },
          e.progress > 1 && e.progress < 97 ? h('div', { class: 'bar' }, h('i', { style: { width: e.progress + '%' } })) : null),
        h('div', {}, h('b', {}, `${e.episode ? e.episode + '. ' : ''}${e.name}`),
          h('span', {}, e.played ? h('span', { class: 'seen' }, '✓ Watched') : (e.runtime ? fmtMin(e.runtime) : ''))))));
    };
    if (it.seasons?.length) {
      const first = it.seasons[0].id;
      add(content, h('div', { class: 'section-title' }, 'Episodes'),
        it.seasons.length > 1 ? sortChips(it.seasons.map(s => ({ id: s.id, label: s.name })), first, loadSeason) : null, eps);
      loadSeason(first);
    }
  } else {
    add(content, watchButtons(it), it.overview ? h('p', { class: 'overview' }, it.overview) : null,
      it.cast?.length ? h('div', { class: 'cast' }, 'Starring ', it.cast.join(', ')) : null);
  }
}

function watchButtons(item) {
  const live = item.type === 'TvChannel';
  let fromStart = false;
  const canResume = !live && item.resumeTicks > 0 && !item.played;
  const note = h('div', { class: 'resume-note' });
  const startOver = h('button', { class: 'wbtn ghost', onclick: () => { fromStart = !fromStart; drawNote(); } });
  const drawNote = () => {
    if (!canResume) return;
    const min = Math.round(item.resumeTicks / 600_000_000);
    note.textContent = fromStart ? 'It will start from the beginning.' : `It will continue from where you stopped (${fmtMin(min)}).`;
    startOver.replaceChildren(icon('restart'), fromStart ? 'Continue where I stopped' : 'Start from the beginning');
  };
  drawNote();
  const ticks = () => (canResume && !fromStart ? item.resumeTicks : 0);
  const tvBtn = h('button', { class: 'wbtn tv', onclick: () => playOnTv(item, ticks(), tvBtn) },
    icon('tvplay'), h('span', {}, 'Play on Media Room TV'));
  return h('div', { class: 'watch' },
    h('button', { class: 'wbtn phone', onclick: () => playOnPhone(item, ticks()) }, icon('phone'), h('span', {}, 'Watch on this phone')),
    tvBtn,
    canResume ? note : null, canResume ? startOver : null);
}
function chooseWatch(item) {
  buzz(8);
  const live = item.type === 'TvChannel';
  const title = item.type === 'Episode' ? `${item.series} — ${item.name}` : item.name;
  const sub = live ? (item.program?.name ? `Now: ${item.program.name}` : 'Live TV') : item.type === 'Episode' ? `Season ${item.season}, Episode ${item.episode}` : '';
  sheet(h('div', { class: 'pad choose' },
    live && item.img ? h('div', { style: { background: '#000', borderRadius: '18px', height: '110px', display: 'grid', placeItems: 'center', marginTop: '18px', padding: '16px' } },
      h('img', { src: img(item.img, 'Primary', 'maxWidth=360'), alt: '', style: { maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' } })) : null,
    h('h3', {}, title), sub ? h('p', {}, sub) : null,
    h('p', { class: 'ml', style: { fontSize: '14px', color: 'var(--dim)' } }, 'എവിടെ കാണണം?'),
    watchButtons(item)));
}

async function playOnTv(item, startTicks, btn) {
  buzz(25);
  if (btn) { btn.disabled = true; btn.replaceChildren(h('span', { class: 'spin' }), h('span', {}, 'Starting on the TV…')); }
  toast('Starting on the Media Room TV. This can take up to 30 seconds…', { spinner: true, ms: 0 });
  try {
    await api('/api/jf/playontv/' + item.id, { startTicks });
    toast('Playing on the Media Room TV', { ms: 6000, action: { label: 'Open remote', fn: () => { closeAllOverlays(); setTimeout(() => go('remote'), 50); } } });
  } catch (e) { toast(e.message, { err: true, ms: 8000 }); }
  if (btn) { btn.disabled = false; btn.replaceChildren(icon('tvplay'), h('span', {}, 'Play on Media Room TV')); }
}

function playOnPhone(item, startTicks) {
  buzz(25);
  const title = item.type === 'Episode' ? `${item.series} · ${item.name}` : item.name;
  const video = h('video', { controls: true, autoplay: true, preload: 'auto' });
  video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
  const msg = h('div', { class: 'pmsg' }, h('span', { class: 'spin', style: { width: '36px', height: '36px', borderWidth: '4px' } }));
  const top = h('div', { class: 'ptop' }, h('button', { class: 'pclose', onclick: closeOverlay }, icon('close'), 'Close'), h('b', {}, title));
  const el = h('div', { class: 'player' }, video, msg, top);
  let hls, session, timer, started = false, closed = false, hideT;
  const report = event => session && api('/api/jf/progress', { event, itemId: item.id, positionTicks: (video.currentTime || 0) * 1e7,
    paused: video.paused, playSessionId: session.playSessionId, mediaSourceId: session.mediaSourceId, liveStreamId: session.liveStreamId, playMethod: session.playMethod }).catch(() => {});
  const cleanup = () => {
    closed = true; clearInterval(timer); clearTimeout(hideT);
    if (started) report('stop');
    try { hls?.destroy(); } catch {}
    video.pause(); video.removeAttribute('src'); video.load();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    try { screen.orientation?.unlock?.(); } catch {}
    removeEventListener('pagehide', onHide);
  };
  const onHide = () => { if (started && session) navigator.sendBeacon?.('/api/jf/progress', new Blob([JSON.stringify({ event: 'stop', itemId: item.id,
    positionTicks: video.currentTime * 1e7, playSessionId: session.playSessionId, mediaSourceId: session.mediaSourceId, liveStreamId: session.liveStreamId })], { type: 'application/json' })); };
  addEventListener('pagehide', onHide);
  openOverlay(el, cleanup);
  // Go fullscreen + landscape while we still have the tap gesture (Android).
  el.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  const showTop = () => { top.classList.remove('hide'); clearTimeout(hideT); hideT = setTimeout(() => { if (!video.paused) top.classList.add('hide'); }, 3500); };
  el.addEventListener('pointerdown', showTop);
  video.addEventListener('pause', () => { showTop(); top.classList.remove('hide'); });
  video.addEventListener('playing', () => {
    msg.replaceChildren(); showTop();
    if (!started) { started = true; report('start'); timer = setInterval(() => report('progress'), 10000); }
  });
  video.addEventListener('waiting', () => msg.replaceChildren(h('span', { class: 'spin', style: { width: '36px', height: '36px', borderWidth: '4px' } })));
  video.addEventListener('error', () => { if (!closed) msg.replaceChildren('Sorry, this could not be played on the phone. Try “Play on Media Room TV”.'); });
  (async () => {
    try {
      session = await api('/api/jf/stream/' + item.id, {});
      if (closed) return report('stop');
      const seek = () => { if (startTicks > 0 && !session.isLive) video.currentTime = startTicks / 1e7; };
      // Use hls.js wherever it works. Only Apple devices get native HLS: Chrome (Android and desktop) also claims
      // native HLS support, but its player fails on Jellyfin live TV streams (DEMUXER_ERROR_COULD_NOT_PARSE).
      const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && video.canPlayType('application/vnd.apple.mpegurl');
      if (session.kind === 'hls' && window.Hls?.isSupported() && !apple) {
        hls = new Hls({ startPosition: startTicks > 0 && !session.isLive ? startTicks / 1e7 : -1, maxBufferLength: 30, backBufferLength: 30,
          ...(session.isLive ? { liveSyncDurationCount: 3, liveMaxLatencyDurationCount: 10 } : {}) });
        hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { if (d.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad(); else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError(); else msg.replaceChildren('Sorry, playback stopped. Please close and try again.'); } });
        hls.loadSource(session.src); hls.attachMedia(video);
      } else {
        video.src = session.src;
        video.addEventListener('loadedmetadata', seek, { once: true });
      }
      video.play().catch(() => msg.replaceChildren(h('button', { class: 'wbtn phone', style: { padding: '0 28px', pointerEvents: 'auto' }, onclick: e => { e.target.closest('.pmsg').replaceChildren(); video.play(); } }, icon('play'), 'Tap to play')));
    } catch (e) { msg.replaceChildren(e.message); }
  })();
}

// ================================================================== PIN
let pinShown = false;
function showPin(len = 4) {
  if (pinShown) return; pinShown = true;
  let v = '';
  const dots = h('div', { class: 'dots' }), err = h('div', { class: 'err' });
  const draw = () => dots.replaceChildren(...Array.from({ length: len }, (_, k) => h('i', { class: k < v.length ? 'on' : '' })));
  const press = async d => {
    buzz(10);
    if (d === 'del') v = v.slice(0, -1); else if (v.length < len) v += d;
    draw(); err.textContent = '';
    if (v.length === len) {
      try { await api('/api/auth', { pin: v }); el.remove(); pinShown = false; boot(); }
      catch (e) { buzz(80); err.textContent = e.message; v = ''; draw(); }
    }
  };
  const el = h('div', { class: 'pin' }, h('div', { class: 'iconbtn', style: { width: '72px', height: '72px', fontSize: '38px', color: 'var(--amber)' } }, icon('home')),
    h('h2', {}, 'Enter the PIN'), h('p', {}, 'You only need to do this once.'), dots, err,
    h('div', { class: 'keys' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k =>
      k ? h('button', { onclick: () => press(k), 'aria-label': k === 'del' ? 'Delete' : k }, k === 'del' ? icon('back') : k) : h('span'))));
  draw();
  document.body.append(el);
}

// ================================================================== boot
async function boot() {
  try {
    const a = await fetch('/api/auth', { credentials: 'same-origin' }).then(r => r.json());
    if (!a.ok) return showPin(a.pinLength || 4);
    S.config = await api('/api/config');
  } catch (e) {
    $('#view').replaceChildren(h('div', { class: 'empty', style: { paddingTop: '30vh' } }, 'Cannot reach the house right now. ', h('br'), h('button', { class: 'more-btn', onclick: () => location.reload() }, 'Try again')));
    return;
  }
  renderTabs();
  go(TABS.some(t => t.id === S.tab) ? S.tab : 'lights');
  const deep = new URLSearchParams(location.search).get('item');
  if (deep && !S.deepDone) { S.deepDone = true; openItem(deep); }
  if (!S.pollStarted) {
    S.pollStarted = true;
    setInterval(() => { if (document.visibilityState === 'visible' && S.tab !== 'tv' && !overlays.length) refreshStates(); }, 4000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.tab !== 'tv') refreshStates(); });
  }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
boot();
