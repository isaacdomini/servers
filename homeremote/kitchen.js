// Kitchen display backend: live Home Assistant state (websocket → SSE), allowlisted actions,
// weather / calendar / shopping list / camera helpers, and a Cast "keeper" that keeps the
// /kitchen page on the kitchen Nest Hub via DashCast.
'use strict';
const tls = require('tls');

module.exports = function kitchen({ CONFIG, HA_URL, ha, haToken, haApi, haCall, route, send, readBody, httpError }) {
  const K = CONFIG.kitchen;
  if (!K) return;
  const BOOT = String(Date.now());
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ------------------------------------------------------------ allowlists
  const tiles = (K.sections || []).flatMap(s => s.tiles);
  const lightIds = (K.lightGroups || []).flatMap(g => g.ids);
  const CONTROL = new Set([...tiles.map(t => t.id), ...lightIds, ...(K.fans || []), K.climate, K.speaker].filter(Boolean));
  const CAMS = new Set((K.cameras || []).map(c => c.id));
  const WANT = new Set([
    ...CONTROL, K.weather, K.calendar, K.todo, ...CAMS, ...(K.people || []), ...(CONFIG.speakers || []).map(s => s.id),
    ...(K.temps || []).flatMap(t => [t.id, t.humidity]),
    ...((K.doorbell && K.doorbell.triggers) || []),
    ...(K.cars || []).flatMap(c => [c.battery, c.range, c.charging, c.lock]),
  ].filter(Boolean));
  const SCENES = new Map((K.scenes || []).map(s => [s.id, s]));

  // ------------------------------------------------------------ live state
  const ATTRS = ['friendly_name', 'brightness', 'current_temperature', 'temperature', 'target_temp_low', 'target_temp_high',
    'hvac_action', 'hvac_modes', 'current_humidity', 'humidity', 'min_temp', 'max_temp', 'percentage', 'media_title',
    'media_artist', 'media_album_name', 'volume_level', 'is_volume_muted', 'unit_of_measurement', 'device_class',
    'message', 'start_time', 'end_time', 'all_day', 'wind_speed', 'wind_speed_unit', 'temperature_unit',
    'apparent_temperature', 'uv_index', 'fan_mode'];
  function slim(s) {
    const a = s.attributes || {}, o = { s: s.state, t: s.last_changed };
    for (const k of ATTRS) if (a[k] !== undefined && a[k] !== null) o[k] = a[k];
    if (a.supported_color_modes) o.dimmable = a.supported_color_modes.some(m => m !== 'onoff');
    if (s.entity_id.startsWith('media_player.') && a.entity_picture)
      o.picture = a.entity_picture.startsWith('http') ? a.entity_picture : '/api/haimg?p=' + encodeURIComponent(a.entity_picture);
    return o;
  }
  const states = new Map();
  const clients = new Set();
  const live = { ws: null, ok: false, lastMsg: 0 };
  const broadcast = obj => { const line = `data: ${JSON.stringify(obj)}\n\n`; for (const c of clients) c.write(line); };
  const snapshot = () => ({ type: 'snapshot', version: BOOT, live: live.ok, states: Object.fromEntries(states) });

  async function pollStates() {  // REST fallback while the websocket is down
    const all = await haApi('GET', '/states');
    for (const s of all) if (WANT.has(s.entity_id)) states.set(s.entity_id, slim(s));
  }

  function connectWs() {
    let ws;
    try { ws = new WebSocket(HA_URL.replace(/^http/, 'ws') + '/api/websocket'); }
    catch (e) { console.warn('kitchen ws:', e.message); return setTimeout(connectWs, 10000); }
    live.ws = ws; let id = 10; live.lastMsg = Date.now();
    ws.onmessage = async ev => {
      live.lastMsg = Date.now();
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'auth_required') {
        try { ws.send(JSON.stringify({ type: 'auth', access_token: await haToken() })); } catch { ws.close(); }
      } else if (m.type === 'auth_invalid') { ha.access = null; ws.close(); }
      else if (m.type === 'auth_ok') {
        ws.send(JSON.stringify({ id: 1, type: 'get_states' }));
        ws.send(JSON.stringify({ id: 2, type: 'subscribe_events', event_type: 'state_changed' }));
      } else if (m.type === 'result' && m.id === 1 && m.success) {
        states.clear();
        for (const s of m.result) if (WANT.has(s.entity_id)) states.set(s.entity_id, slim(s));
        live.ok = true; broadcast(snapshot());
      } else if (m.type === 'event' && m.event?.data) {
        const d = m.event.data;
        if (!WANT.has(d.entity_id)) return;
        const next = d.new_state ? slim(d.new_state) : null;
        if (next && JSON.stringify(next) === JSON.stringify(states.get(d.entity_id))) return;  // attribute noise we don't show
        if (next) states.set(d.entity_id, next); else states.delete(d.entity_id);
        broadcast({ type: 'state', id: d.entity_id, s: d.new_state ? states.get(d.entity_id) : null });
      }
    };
    ws.onclose = () => { if (live.ws === ws) { live.ok = false; live.ws = null; setTimeout(connectWs, 5000); } };
    ws.onerror = () => {};
    const ping = setInterval(() => {
      if (live.ws !== ws) return clearInterval(ping);
      if (Date.now() - live.lastMsg > 70_000) { clearInterval(ping); try { ws.close(); } catch {} live.ws = null; live.ok = false; return setTimeout(connectWs, 1000); }
      try { ws.send(JSON.stringify({ id: ++id, type: 'ping' })); } catch {}
    }, 30_000);
  }
  connectWs();
  // If the websocket is down, keep clients fresh by polling.
  setInterval(async () => {
    if (live.ok || !clients.size) return;
    try { await pollStates(); broadcast(snapshot()); } catch (e) { console.warn('kitchen poll:', e.message); }
  }, 5000);

  // ------------------------------------------------------------ routes
  route('GET', /^\/api\/k\/config$/, async (req, res) => {
    const { cast, url, ...pub } = K;  // nothing secret in here, but the page doesn't need the cast bits
    send(res, 200, { ...pub, speakers: CONFIG.speakers, version: BOOT });
  });

  route('GET', /^\/api\/k\/stream$/, async (req, res) => {
    if (!states.size) await pollStates().catch(() => {});
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n');
    res.write(`data: ${JSON.stringify(snapshot())}\n\n`);
    clients.add(res);
    const ka = setInterval(() => res.write(': ka\n\n'), 25_000);
    req.on('close', () => { clearInterval(ka); clients.delete(res); });
  });

  route('POST', /^\/api\/k\/action$/, async (req, res) => {
    const { id, action, value } = await readBody(req);
    if (!CONTROL.has(id)) throw httpError(403, 'not allowed');
    const cur = states.get(id);
    if (!cur || cur.s === 'unavailable') throw httpError(409, 'No response');
    const [domain] = id.split('.');
    const on = cur.s === 'on';
    const call = (svc, data = {}) => haCall(domain, svc, { entity_id: id, ...data });
    switch (domain) {
      case 'light':
        if (action === 'brightness') await call('turn_on', { brightness_pct: Math.max(1, Math.min(100, Math.round(Number(value)))) });
        else if (action === 'on' || (action === 'toggle' && !on)) await call('turn_on');
        else await call('turn_off');
        break;
      case 'switch': case 'fan': case 'input_boolean':
        if (domain === 'fan' && action === 'percentage') await call('set_percentage', { percentage: Math.max(0, Math.min(100, Number(value))) });
        else await call(action === 'on' || (action === 'toggle' && !on) ? 'turn_on' : 'turn_off');
        break;
      case 'script': await call('turn_on'); break;
      case 'lock':
        if (!['lock', 'unlock'].includes(action)) throw httpError(400, 'bad action');
        console.log(`kitchen: ${action} ${id}`);
        await call(action); break;
      case 'cover':
        if (!['open', 'close'].includes(action)) throw httpError(400, 'bad action');
        console.log(`kitchen: ${action} ${id}`);
        await call(action + '_cover'); break;
      case 'climate':
        if (action === 'temp') await call('set_temperature', { temperature: Math.max(cur.min_temp || 45, Math.min(cur.max_temp || 92, Number(value))) });
        else if (action === 'mode' && (cur.hvac_modes || []).includes(value)) await call('set_hvac_mode', { hvac_mode: value });
        else throw httpError(400, 'bad action');
        break;
      case 'media_player': {
        const map = { play_pause: 'media_play_pause', next: 'media_next_track', previous: 'media_previous_track' };
        if (map[action]) await haCall('media_player', map[action], { entity_id: id });
        else if (action === 'volume') await call('volume_set', { volume_level: Math.max(0, Math.min(1, Number(value))) });
        else throw httpError(400, 'bad action');
        break;
      }
      default: throw httpError(400, 'unsupported');
    }
    send(res, 200, { ok: true });
  });

  route('POST', /^\/api\/k\/scene$/, async (req, res) => {
    const { id } = await readBody(req);
    const sc = SCENES.get(id);
    if (!sc) throw httpError(404, 'no such scene');
    // Skip entities HA doesn't know, so one dead light doesn't fail the whole scene.
    await Promise.all(sc.calls.map(([d, s, data]) => {
      const ids = [].concat(data.entity_id).filter(e => !states.size || !WANT.has(e) || states.has(e));
      return ids.length ? haCall(d, s, { ...data, entity_id: ids }) : null;
    }));
    send(res, 200, { ok: true });
  });

  const memo = new Map();
  async function cached(key, ms, fn) {
    const hit = memo.get(key);
    if (hit && Date.now() - hit.t < ms) return hit.v;
    const v = await fn(); memo.set(key, { t: Date.now(), v }); return v;
  }

  route('GET', /^\/api\/k\/weather$/, async (req, res) => {
    const get = type => haCall('weather', 'get_forecasts', { entity_id: K.weather, type }, true)
      .then(r => (r.service_response?.[K.weather]?.forecast || []));
    const v = await cached('weather', 600_000, async () => {
      const [hourly, daily] = await Promise.all([get('hourly'), get('daily')]);
      const pick = f => ({ t: f.datetime, c: f.condition, temp: f.temperature, lo: f.templow, p: f.precipitation_probability ?? null });
      return { hourly: hourly.slice(0, 12).map(pick), daily: daily.slice(0, 6).map(pick) };
    });
    send(res, 200, v);
  });

  route('GET', /^\/api\/k\/calendar$/, async (req, res) => {
    const v = await cached('calendar', 300_000, async () => {
      const s = new Date(); s.setHours(0, 0, 0, 0);
      const e = new Date(s.getTime() + 8 * 864e5);
      const ev = await haApi('GET', `/calendars/${K.calendar}?start=${s.toISOString()}&end=${e.toISOString()}`);
      return ev.map(x => ({ title: x.summary, start: x.start.dateTime || x.start.date, end: x.end.dateTime || x.end.date,
        allDay: !x.start.dateTime, where: x.location || null }));
    });
    send(res, 200, { events: v });
  });

  route('GET', /^\/api\/k\/todo$/, async (req, res) => {
    const v = await cached('todo', 20_000, async () => {
      const r = await haCall('todo', 'get_items', { entity_id: K.todo }, true);
      return (r.service_response?.[K.todo]?.items || []).map(i => ({ uid: i.uid, name: i.summary, done: i.status === 'completed' }));
    });
    send(res, 200, { items: v });
  });
  route('POST', /^\/api\/k\/todo$/, async (req, res) => {
    const { uid, done, add } = await readBody(req);
    if (add && typeof add === 'string' && add.trim()) await haCall('todo', 'add_item', { entity_id: K.todo, item: add.trim().slice(0, 80) });
    else if (typeof uid === 'string') await haCall('todo', 'update_item', { entity_id: K.todo, item: uid, status: done ? 'completed' : 'needs_action' });
    else throw httpError(400, 'bad request');
    memo.delete('todo');
    send(res, 200, { ok: true });
  });

  route('GET', /^\/api\/k\/cam\/([\w.]+)$/, async (req, res, url, m) => {
    if (!CAMS.has(m[1])) throw httpError(403, 'not allowed');
    const img = await cached('cam:' + m[1], 1500, async () => {
      const r = await fetch(HA_URL + '/api/camera_proxy/' + m[1], { headers: { Authorization: 'Bearer ' + await haToken() }, signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw httpError(502, 'camera ' + r.status);
      return { type: r.headers.get('content-type') || 'image/jpeg', body: Buffer.from(await r.arrayBuffer()) };
    });
    res.writeHead(200, { 'Content-Type': img.type, 'Cache-Control': 'no-store' });
    res.end(img.body);
  });

  // ------------------------------------------------------------ Cast keeper (DashCast)
  const C = K.cast || {};
  const DASHCAST = '84912283';
  const NS = { conn: 'urn:x-cast:com.google.cast.tp.connection', beat: 'urn:x-cast:com.google.cast.tp.heartbeat',
               recv: 'urn:x-cast:com.google.cast.receiver', dash: 'urn:x-cast:com.madmod.dashcast' };
  const varint = n => { const b = []; while (n > 127) { b.push((n & 127) | 128); n >>>= 7; } b.push(n); return Buffer.from(b); };
  function encode(src, dst, ns, payload) {
    const str = (f, s) => { const b = Buffer.from(s); return Buffer.concat([varint((f << 3) | 2), varint(b.length), b]); };
    const msg = Buffer.concat([varint(1 << 3), varint(0), str(2, src), str(3, dst), str(4, ns), varint(5 << 3), varint(0), str(6, payload)]);
    const len = Buffer.alloc(4); len.writeUInt32BE(msg.length);
    return Buffer.concat([len, msg]);
  }
  function decode(buf) {
    let i = 0; const out = {};
    const rv = () => { let v = 0, sh = 0, b; do { b = buf[i++]; v += (b & 127) * 2 ** sh; sh += 7; } while (b & 128 && i < buf.length); return v; };
    while (i < buf.length) {
      const key = rv(), f = Math.floor(key / 8), w = key & 7;
      if (w === 0) out[f] = rv();
      else if (w === 2) { const l = rv(); out[f] = buf.subarray(i, i + l); i += l; }
      else break;
    }
    return { src: out[2]?.toString(), ns: out[4]?.toString(), data: out[6]?.toString() };
  }
  function castConnect(host) {
    return new Promise((resolve, reject) => {
      const sock = tls.connect({ host, port: 8009, rejectUnauthorized: false, timeout: 8000 });
      let buf = Buffer.alloc(0), reqId = 1; const waiters = [];
      const SRC = 'sender-kitchen';
      const sendRaw = (dst, ns, obj) => sock.write(encode(SRC, dst, ns, JSON.stringify(obj)));
      const api = {
        send: sendRaw,
        request(dst, ns, obj, ms = 10000) {
          const requestId = ++reqId;
          return new Promise((ok, fail) => {
            const w = { requestId, ok, fail, timer: setTimeout(() => { waiters.splice(waiters.indexOf(w), 1); fail(new Error('cast timeout')); }, ms) };
            waiters.push(w); sendRaw(dst, ns, { ...obj, requestId });
          });
        },
        close() { try { sock.end(); sock.destroy(); } catch {} },
      };
      sock.on('secureConnect', () => { sendRaw('receiver-0', NS.conn, { type: 'CONNECT' }); resolve(api); });
      sock.on('timeout', () => { sock.destroy(new Error('cast connect timeout')); });
      sock.on('error', e => { reject(e); for (const w of waiters.splice(0)) { clearTimeout(w.timer); w.fail(e); } });
      sock.on('data', d => {
        buf = Buffer.concat([buf, d]);
        while (buf.length >= 4) {
          const n = buf.readUInt32BE(0);
          if (buf.length < 4 + n) break;
          const m = decode(buf.subarray(4, 4 + n)); buf = buf.subarray(4 + n);
          let j; try { j = JSON.parse(m.data); } catch { continue; }
          if (j.type === 'PING') { sendRaw(m.src || 'receiver-0', NS.beat, { type: 'PONG' }); continue; }
          const w = waiters.find(x => x.requestId === j.requestId);
          if (w) { waiters.splice(waiters.indexOf(w), 1); clearTimeout(w.timer); w.ok(j); }
        }
      });
    });
  }
  // Find the display by name if its address changed (DHCP).
  let castHost = C.host || null;
  async function findHost() {
    const prefix = C.subnet || '10.0.0.';
    const probe = async ip => {
      try {
        const r = await fetch(`http://${ip}:8008/setup/eureka_info?params=name`, { signal: AbortSignal.timeout(1500) });
        return (await r.json()).name === C.name ? ip : null;
      } catch { return null; }
    };
    for (let a = 1; a < 255; a += 64) {
      const hits = (await Promise.all(Array.from({ length: Math.min(64, 255 - a) }, (_, k) => probe(prefix + (a + k))))).filter(Boolean);
      if (hits.length) return hits[0];
    }
    return null;
  }
  const castInfo = { last: null, at: null, error: null };
  // Heartbeats from the page: { at, visible, frames } per client IP.
  const beats = new Map();
  let launchedAt = Date.now();
  const GRACE = 90_000;
  function pageHidden(ip) {
    const b = beats.get(ip);
    if (Date.now() - launchedAt < GRACE) return null;  // just launched, give the page time to load
    if (!b || Date.now() - b.at > GRACE) return 'no heartbeat';
    if (!b.visible) return 'page hidden';
    if (b.frames === 0) return 'page not drawing';
    return null;
  }
  route('POST', /^\/api\/k\/beat$/, async (req, res) => {
    const b = await readBody(req).catch(() => ({}));
    const ip = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
    const prev = beats.get(ip);
    const cur = { at: Date.now(), visible: b.visible !== false, frames: Number.isFinite(b.frames) ? b.frames : null };
    if (ip === castHost && prev && (prev.visible !== cur.visible || (prev.frames === 0) !== (cur.frames === 0)))
      console.log(`kitchen cast: hub page visible=${cur.visible} frames=${cur.frames}`);
    beats.set(ip, cur);
    send(res, 200, { ok: true });
  });
  async function keep(force = false) {
    let s;
    try { s = await castConnect(castHost); }
    catch (e) {
      const h = C.name ? await findHost() : null;
      if (!h) throw new Error(`can't reach ${C.name || castHost}: ${e.message}`);
      if (h !== castHost) console.log(`kitchen cast: ${C.name} moved ${castHost} → ${h}`);
      castHost = h; s = await castConnect(castHost);
    }
    try {
      const st = (await s.request('receiver-0', NS.recv, { type: 'GET_STATUS' })).status || {};
      const apps = (st.applications || []).filter(a => !a.isIdleScreen);
      let app = apps.find(a => a.appId === DASHCAST);
      // DashCast can stay "running" behind the hub's ambient screen, so trust the page's own heartbeat.
      const stale = app && pageHidden(castHost);
      if (!force && app && !stale) return 'showing';
      if (!force && !app && apps.length) return 'busy (' + (apps[0].displayName || apps[0].appId) + ')';
      if (app) {  // restart it: re-sending the URL doesn't bring it back to the front
        console.log(`kitchen cast: relaunching DashCast (${force ? 'forced' : stale})`);
        await s.request('receiver-0', NS.recv, { type: 'STOP', sessionId: app.sessionId }).catch(() => {});
        await sleep(3000); app = null; beats.delete(castHost); launchedAt = Date.now();
      }
      if (!app) {
        const r = await s.request('receiver-0', NS.recv, { type: 'LAUNCH', appId: DASHCAST }, 20000);
        app = (r.status?.applications || []).find(a => a.appId === DASHCAST);
        if (!app) throw new Error('DashCast did not start: ' + (r.reason || r.type));
      }
      s.send(app.transportId, NS.conn, { type: 'CONNECT' });
      s.send(app.transportId, NS.dash, { url: K.url, force: true, reload: false, reload_time: 0 });
      await sleep(1500);
      console.log('kitchen cast: page sent to', C.name || castHost);
      return 'cast';
    } finally { s.close(); }
  }
  async function tick(force) {
    try { castInfo.last = await keep(force); castInfo.error = null; }
    catch (e) { castInfo.error = e.message; if (castInfo.lastErr !== e.message) console.warn('kitchen cast:', e.message); castInfo.lastErr = e.message; }
    castInfo.at = new Date().toISOString();
    return castInfo;
  }
  const keepOn = C.keepOnScreen !== false && process.env.KITCHEN_CAST !== 'off' && castHost && K.url;
  if (keepOn) {
    setTimeout(() => tick(false), 8000);
    setInterval(() => tick(false), Math.max(30, C.checkEverySec || 60) * 1000);
  }
  route('GET', /^\/api\/k\/cast$/, async (req, res) => send(res, 200, { enabled: !!keepOn, host: castHost, ...castInfo, page: beats.get(castHost) || null, stale: pageHidden(castHost) }));
  route('POST', /^\/api\/k\/cast$/, async (req, res) => send(res, 200, await tick(true)));
};
