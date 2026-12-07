// Home Remote — tiny backend for the family remote-control PWA.
// Holds all credentials server-side and proxies Home Assistant + Jellyfin.
// No npm dependencies: Node >= 20 (global fetch).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');

const env = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? process.env[k] : d);
const PORT = Number(env('PORT', 8099));
const HA_URL = env('HA_URL', 'https://home.isaacdomini.com').replace(/\/$/, '');
const JF_URL = env('JELLYFIN_URL', 'http://10.0.0.25:8096').replace(/\/$/, '');
const DATA_DIR = env('DATA_DIR', '/data');
const PUBLIC_DIR = path.join(__dirname, 'public');
const CONFIG = JSON.parse(fs.readFileSync(env('CONFIG_FILE', path.join(__dirname, 'config.json')), 'utf8'));
const APP_PIN = env('APP_PIN', '');
const LAN_PREFIXES = env('LAN_PREFIXES', '10.0.0.').split(',').map(s => s.trim()).filter(Boolean);

try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch {}
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8')); } catch { return d; } };
const writeJson = (f, v) => { try { fs.writeFileSync(path.join(DATA_DIR, f), JSON.stringify(v)); } catch (e) { console.warn('persist failed', f, e.message); } };

let SECRET = env('SESSION_SECRET', '') || readJson('secret.json', {}).secret;
if (!SECRET) { SECRET = crypto.randomBytes(32).toString('hex'); writeJson('secret.json', { secret: SECRET }); }
const AUTH_COOKIE = 'hr_auth';
const authValue = () => crypto.createHmac('sha256', SECRET).update('ok:' + APP_PIN).digest('hex');

// ---------------------------------------------------------------- allowlists
const LIGHT_IDS = new Set(CONFIG.lights.map(l => l.id));
const DOORS = new Map((CONFIG.doors || []).map(d => [d.id, d]));
const SPEAKER_IDS = new Set(CONFIG.speakers.map(s => s.id));
const TV = CONFIG.tv;
const TV_KEYS = new Set(['POWER', 'DPAD_UP', 'DPAD_DOWN', 'DPAD_LEFT', 'DPAD_RIGHT', 'DPAD_CENTER', 'BACK', 'HOME',
  'VOLUME_UP', 'VOLUME_DOWN', 'MUTE', 'MEDIA_PLAY_PAUSE', 'MEDIA_NEXT', 'MEDIA_PREVIOUS', 'MEDIA_REWIND',
  'MEDIA_FAST_FORWARD', 'CHANNEL_UP', 'CHANNEL_DOWN', 'MENU', 'SETTINGS', 'TV_INPUT']);
const TV_APPS = new Map((TV.apps || []).map(a => [a.id, a]));
// Friendly names for Android TV package ids reported by HA (app_name is often just the package id).
const APP_NAMES = {
  'com.google.android.apps.tv.launcherx': 'Home screen', 'com.google.android.tvlauncher': 'Home screen',
  'com.google.android.leanbacklauncher': 'Home screen', 'org.jellyfin.androidtv': 'Jellyfin',
  'com.google.android.youtube.tv': 'YouTube', 'com.google.android.youtube.tvkids': 'YouTube Kids',
  'com.netflix.ninja': 'Netflix', 'com.amazon.amazonvideo.livingroom': 'Prime Video',
  'com.disney.disneyplus': 'Disney+', 'com.hulu.livingroomplus': 'Hulu', 'com.spotify.tv.android': 'Spotify',
  'com.google.android.videos': 'Google TV', 'com.google.android.apps.mediashell': 'Chromecast',
  ...Object.fromEntries((TV.apps || []).filter(a => !/^https?:/.test(a.activity)).map(a => [a.activity, a.name])),
};
function appName(a) {
  const n = a.app_name || a.app_id;
  if (!n) return null;
  if (APP_NAMES[n] || APP_NAMES[a.app_id]) return APP_NAMES[n] || APP_NAMES[a.app_id];
  return /^[a-z][\w]*(\.[\w]+){2,}$/i.test(n) ? null : n;  // hide unknown raw package ids
}

// ---------------------------------------------------------------- Home Assistant
const ha = { access: null, expires: 0, refresh: readJson('ha.json', {}).refresh_token || null, loggingIn: null };
const HA_CLIENT = HA_URL + '/';

async function haLogin() {
  const u = env('HA_USERNAME', ''), p = env('HA_PASSWORD', '');
  if (!u || !p) throw new Error('HA_TOKEN or HA_USERNAME/HA_PASSWORD must be set');
  const j = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HA login ' + r.status);
    return r.json();
  };
  const flow = await j(HA_URL + '/auth/login_flow', { client_id: HA_CLIENT, handler: ['homeassistant', null], redirect_uri: HA_CLIENT });
  const step = await j(HA_URL + '/auth/login_flow/' + flow.flow_id, { client_id: HA_CLIENT, username: u, password: p });
  if (step.type !== 'create_entry') throw new Error('HA login rejected');
  return haGrant({ grant_type: 'authorization_code', code: step.result, client_id: HA_CLIENT });
}
async function haGrant(params) {
  const r = await fetch(HA_URL + '/auth/token', { method: 'POST', body: new URLSearchParams(params) });
  if (!r.ok) throw new Error('HA token ' + r.status);
  const t = await r.json();
  ha.access = t.access_token; ha.expires = Date.now() + (t.expires_in || 1800) * 1000;
  if (t.refresh_token) { ha.refresh = t.refresh_token; writeJson('ha.json', { refresh_token: t.refresh_token }); }
}
async function haToken() {
  if (env('HA_TOKEN', '')) return env('HA_TOKEN');
  if (ha.access && Date.now() < ha.expires - 60_000) return ha.access;
  if (!ha.loggingIn) {
    ha.loggingIn = (async () => {
      if (ha.refresh) {
        try { return await haGrant({ grant_type: 'refresh_token', refresh_token: ha.refresh, client_id: HA_CLIENT }); }
        catch (e) { console.warn('HA refresh failed, logging in again:', e.message); ha.refresh = null; }
      }
      return haLogin();
    })().finally(() => { ha.loggingIn = null; });
  }
  await ha.loggingIn;
  return ha.access;
}
async function haApi(method, p, body, retry = true) {
  const r = await fetch(HA_URL + '/api' + p, {
    method, headers: { Authorization: 'Bearer ' + await haToken(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000),
  });
  if (r.status === 401 && retry) { ha.access = null; return haApi(method, p, body, false); }
  if (!r.ok) throw httpError(502, `Home Assistant ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
const haCall = (domain, service, data, response = false) =>
  haApi('POST', `/services/${domain}/${service}${response ? '?return_response' : ''}`, data);

let maEntry = null;
async function musicEntry() {
  if (maEntry) return maEntry;
  const r = await fetch(HA_URL + '/api/template', {
    method: 'POST', headers: { Authorization: 'Bearer ' + await haToken(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ template: `{{ config_entry_id('${CONFIG.speakers[0].id}') }}` }),
  });
  maEntry = (await r.text()).trim();
  return maEntry;
}

// ---------------------------------------------------------------- Jellyfin
const JF_DEVICE_ID = 'home-remote-' + crypto.createHash('md5').update(SECRET).digest('hex').slice(0, 10);
const jf = { token: null, userId: null, loggingIn: null };
const jfAuthHeader = () =>
  `MediaBrowser Client="Home Remote", Device="Home Remote", DeviceId="${JF_DEVICE_ID}", Version="1.0.0"` +
  (jf.token ? `, Token="${jf.token}"` : '');
async function jfLogin() {
  if (!jf.loggingIn) {
    jf.loggingIn = (async () => {
      const r = await fetch(JF_URL + '/Users/AuthenticateByName', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: jfAuthHeader() },
        body: JSON.stringify({ Username: env('JELLYFIN_USERNAME', ''), Pw: env('JELLYFIN_PASSWORD', '') }),
      });
      if (!r.ok) throw httpError(502, 'Jellyfin login failed ' + r.status);
      const d = await r.json();
      jf.token = d.AccessToken; jf.userId = d.User.Id;
    })().finally(() => { jf.loggingIn = null; });
  }
  return jf.loggingIn;
}
async function jfApi(method, p, body, retry = true) {
  if (!jf.token) await jfLogin();
  const r = await fetch(JF_URL + p.replace('{user}', jf.userId), {
    method, headers: { Authorization: jfAuthHeader(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000),
  });
  if (r.status === 401 && retry) { jf.token = null; return jfApi(method, p, body, false); }
  if (!r.ok) throw httpError(502, `Jellyfin ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

const ITEM_FIELDS = 'PrimaryImageAspectRatio,Overview,Genres,ProductionYear,RunTimeTicks,CommunityRating,OfficialRating,UserData,ChildCount';
const slimItem = i => ({
  id: i.Id, name: i.Name, type: i.Type, year: i.ProductionYear, overview: i.Overview, genres: i.Genres,
  runtime: i.RunTimeTicks ? Math.round(i.RunTimeTicks / 600_000_000) : null, rating: i.CommunityRating,
  official: i.OfficialRating, img: i.ImageTags?.Primary ? i.Id : (i.SeriesPrimaryImageTag ? i.SeriesId : null),
  backdrop: i.BackdropImageTags?.length ? i.Id : (i.ParentBackdropItemId || null),
  thumb: i.ImageTags?.Thumb ? i.Id : null,
  series: i.SeriesName, seriesId: i.SeriesId, season: i.ParentIndexNumber, episode: i.IndexNumber,
  progress: i.UserData?.PlayedPercentage || 0, played: !!i.UserData?.Played,
  resumeTicks: i.UserData?.PlaybackPositionTicks || 0,
  aspect: i.PrimaryImageAspectRatio,
  program: i.CurrentProgram ? { name: i.CurrentProgram.Name, end: i.CurrentProgram.EndDate } : undefined,
});

let viewsCache = null;
async function jfViews() {
  if (viewsCache && Date.now() - viewsCache.t < 600_000) return viewsCache.v;
  const v = (await jfApi('GET', '/Users/{user}/Views')).Items.map(x => ({ id: x.Id, name: x.Name, type: x.CollectionType }));
  viewsCache = { t: Date.now(), v };
  return v;
}

const cleanChannel = n => n.replace(/\s*\[[^\]]*\]/g, '').replace(/\s*\([^)]*\)/g, '').trim();
async function jfChannels() {
  const d = await jfApi('GET', '/LiveTv/Channels?userId={user}&limit=1000&addCurrentProgram=true&enableImageTypes=Primary&fields=PrimaryImageAspectRatio');
  const all = d.Items.map(c => {
    let name = cleanChannel(c.Name);
    // e.g. "24 News" is stored as name "News" + channel number 24
    if (c.ChannelNumber && !/\s/.test(name) && /^news$/i.test(name)) name = `${c.ChannelNumber} ${name}`;
    return { ...slimItem(c), name, number: c.ChannelNumber };
  });
  const byName = new Map(all.map(c => [c.name.toLowerCase(), c]));
  const used = new Set();
  const groups = (CONFIG.channelGroups || []).map(g => ({
    name: g.name, sub: g.sub,
    items: g.channels.map(n => byName.get(n.toLowerCase())).filter(Boolean).map(c => (used.add(c.id), c)),
  })).filter(g => g.items.length);
  const rest = all.filter(c => !used.has(c.id));
  if (rest.length) groups.push({ name: 'More channels', items: rest });
  return groups;
}

// Device profile for phone browsers: direct-play plain MP4/H.264, otherwise HLS transcode to H.264/AAC.
const PHONE_PROFILE = {
  MaxStreamingBitrate: 10_000_000, MaxStaticBitrate: 40_000_000, MusicStreamingTranscodingBitrate: 192000,
  DirectPlayProfiles: [{ Container: 'mp4,m4v', Type: 'Video', VideoCodec: 'h264', AudioCodec: 'aac,mp3' }],
  TranscodingProfiles: [{ Container: 'ts', Type: 'Video', AudioCodec: 'aac', VideoCodec: 'h264', Context: 'Streaming',
    Protocol: 'hls', MaxAudioChannels: '2', MinSegments: 1, BreakOnNonKeyFrames: true }],
  ContainerProfiles: [], CodecProfiles: [],
  SubtitleProfiles: [{ Format: 'vtt', Method: 'External' }, { Format: 'srt', Method: 'External' }],
};

async function findTvSession() {
  const sessions = await jfApi('GET', '/Sessions?controllableByUserId={user}');
  const want = (env('JELLYFIN_TV_DEVICE', '') || '').toLowerCase();
  const tv = sessions.filter(s => s.SupportsRemoteControl && s.DeviceId !== JF_DEVICE_ID)
    .filter(s => want ? (s.DeviceName || '').toLowerCase().includes(want) || (s.Client || '').toLowerCase().includes(want)
                      : /android ?tv|google ?tv|chromecast|streamer/i.test(`${s.Client} ${s.DeviceName}`))
    .sort((a, b) => new Date(b.LastActivityDate) - new Date(a.LastActivityDate));
  return tv[0] || null;
}

// ---------------------------------------------------------------- helpers
function httpError(status, msg) { const e = new Error(msg); e.status = status; return e; }
function send(res, status, obj, headers = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}
async function readBody(req) {
  let b = '';
  for await (const c of req) { b += c; if (b.length > 1e5) throw httpError(413, 'too large'); }
  return b ? JSON.parse(b) : {};
}
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(x => x[0]));
function clientIp(req) { return (req.socket.remoteAddress || '').replace(/^::ffff:/, ''); }
function isTrusted(req) {
  if (!APP_PIN) return true;
  if (!req.headers['x-forwarded-for'] && !req.headers['x-real-ip'] && LAN_PREFIXES.some(p => clientIp(req).startsWith(p))) return true;
  const c = cookies(req)[AUTH_COOKIE];
  return !!c && c.length === authValue().length && crypto.timingSafeEqual(Buffer.from(c), Buffer.from(authValue()));
}
const pinAttempts = new Map();

const cache = new Map();
async function cached(key, ms, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ms) return hit.v;
  const v = await fn();
  cache.set(key, { t: Date.now(), v });
  return v;
}

// ---------------------------------------------------------------- routes
const routes = [];
const route = (method, re, fn) => routes.push({ method, re, fn });

route('GET', /^\/api\/auth$/, async (req, res) => send(res, 200, { ok: isTrusted(req), pinRequired: !!APP_PIN, pinLength: APP_PIN.length || 4 }));
route('POST', /^\/api\/auth$/, async (req, res) => {
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || clientIp(req);
  const a = pinAttempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - a.t > 15 * 60_000) { a.n = 0; a.t = Date.now(); }
  if (a.n >= 10) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
  const { pin } = await readBody(req);
  if (String(pin) !== APP_PIN) { a.n++; pinAttempts.set(ip, a); return send(res, 401, { error: 'Wrong PIN' }); }
  pinAttempts.delete(ip);
  send(res, 200, { ok: true }, { 'Set-Cookie': `${AUTH_COOKIE}=${authValue()}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` });
});

route('GET', /^\/api\/config$/, async (req, res) => send(res, 200, {
  doors: CONFIG.doors || [], lights: CONFIG.lights, speakers: CONFIG.speakers, featuredPlaylists: CONFIG.featuredPlaylists,
  tv: { name: TV.name, media_player: TV.media_player, apps: (TV.apps || []).map(({ id, name, color, icon }) => ({ id, name, color, icon })) },
  jellyfin: CONFIG.jellyfin,
}));

route('GET', /^\/api\/states$/, async (req, res) => {
  const want = new Set([...DOORS.keys(), ...LIGHT_IDS, ...SPEAKER_IDS, TV.media_player, TV.remote]);
  const all = await haApi('GET', '/states');
  const out = {};
  for (const s of all) {
    if (!want.has(s.entity_id)) continue;
    const a = s.attributes;
    out[s.entity_id] = {
      state: s.state, brightness: a.brightness, dimmable: (a.supported_color_modes || []).some(m => m !== 'onoff'), volume: a.volume_level, muted: a.is_volume_muted,
      title: a.media_title, artist: a.media_artist, album: a.media_album_name,
      picture: a.entity_picture ? (a.entity_picture.startsWith('http') ? a.entity_picture : '/api/haimg?p=' + encodeURIComponent(a.entity_picture)) : null,
      app: appName(a), battery: a.battery_level,
    };
  }
  send(res, 200, out);
});

route('GET', /^\/api\/haimg$/, async (req, res, url) => {
  const p = url.searchParams.get('p') || '';
  if (!/^\/api\/media_player_proxy\//.test(p)) throw httpError(400, 'bad image');
  const r = await fetch(HA_URL + p, { headers: { Authorization: 'Bearer ' + await haToken() } });
  res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'image/jpeg', 'Cache-Control': 'private, max-age=300' });
  res.end(Buffer.from(await r.arrayBuffer()));
});

route('POST', /^\/api\/light$/, async (req, res) => {
  const { entity_id, on, brightness_pct } = await readBody(req);
  if (!LIGHT_IDS.has(entity_id)) throw httpError(403, 'not allowed');
  if (on === false) await haCall('light', 'turn_off', { entity_id });
  else await haCall('light', 'turn_on', { entity_id, ...(brightness_pct ? { brightness_pct: Math.max(1, Math.min(100, Number(brightness_pct))) } : {}) });
  send(res, 200, { ok: true });
});

route('POST', /^\/api\/door$/, async (req, res) => {
  const { entity_id, action } = await readBody(req);
  const d = DOORS.get(entity_id);
  if (!d) throw httpError(403, 'not allowed');
  const svc = d.kind === 'lock' ? { lock: ['lock', 'lock'], unlock: ['lock', 'unlock'] }[action]
                                : { open: ['cover', 'open_cover'], close: ['cover', 'close_cover'] }[action];
  if (!svc) throw httpError(400, 'bad action');
  console.log(`door: ${action} ${entity_id} from ${req.headers['x-forwarded-for'] || clientIp(req)}`);
  await haCall(svc[0], svc[1], { entity_id });
  send(res, 200, { ok: true });
});

route('POST', /^\/api\/tv$/, async (req, res) => {
  const { action, value } = await readBody(req);
  if (action === 'on') await haCall('remote', 'turn_on', { entity_id: TV.remote });
  else if (action === 'off') await haCall('remote', 'turn_off', { entity_id: TV.remote });
  else if (action === 'key') {
    if (!TV_KEYS.has(value)) throw httpError(400, 'bad key');
    await haCall('remote', 'send_command', { entity_id: TV.remote, command: value });
  } else if (action === 'app') {
    const app = TV_APPS.get(value);
    if (!app) throw httpError(400, 'bad app');
    await launchTvApp(app.activity);
  } else throw httpError(400, 'bad action');
  send(res, 200, { ok: true });
});

route('GET', /^\/api\/music\/playlists$/, async (req, res) => {
  const items = await cached('playlists', 600_000, async () => {
    const r = await haCall('music_assistant', 'get_library', { config_entry_id: await musicEntry(), media_type: 'playlist', limit: 500 }, true);
    return (r.service_response?.items || []).filter(i => i.name && i.name.trim())
      .map(i => ({ uri: i.uri, name: i.name, image: i.image, type: 'playlist' }));
  });
  const podcasts = await cached('podcasts', 600_000, async () => {
    try {
      const r = await haCall('music_assistant', 'get_library', { config_entry_id: await musicEntry(), media_type: 'podcast', limit: 50 }, true);
      return (r.service_response?.items || []).map(i => ({ uri: i.uri, name: i.name, image: i.image, type: 'podcast' }));
    } catch { return []; }
  });
  send(res, 200, { playlists: items, podcasts });
});

route('GET', /^\/api\/music\/search$/, async (req, res, url) => {
  const q = (url.searchParams.get('q') || '').trim();
  if (!q) return send(res, 200, { results: [] });
  const r = await haCall('music_assistant', 'search', { config_entry_id: await musicEntry(), name: q, limit: 12 }, true);
  const s = r.service_response || {};
  const results = [];
  for (const [k, type] of [['playlists', 'playlist'], ['tracks', 'track'], ['albums', 'album'], ['artists', 'artist'], ['radio', 'radio'], ['podcasts', 'podcast']])
    for (const i of s[k] || []) results.push({ uri: i.uri, name: i.name, image: i.image, type,
      sub: type === 'track' || type === 'album' ? (i.artists || []).map(a => a.name).join(', ') : '' });
  send(res, 200, { results });
});

route('POST', /^\/api\/music\/play$/, async (req, res) => {
  const { uri, player, type } = await readBody(req);
  if (!SPEAKER_IDS.has(player)) throw httpError(403, 'not allowed');
  if (typeof uri !== 'string' || !/^[a-z_]+:\/\//.test(uri)) throw httpError(400, 'bad uri');
  await haCall('music_assistant', 'play_media', { entity_id: player, media_id: uri, ...(type ? { media_type: type } : {}), enqueue: 'replace' });
  send(res, 200, { ok: true });
});

route('POST', /^\/api\/music\/control$/, async (req, res) => {
  const { player, action, value } = await readBody(req);
  if (!SPEAKER_IDS.has(player)) throw httpError(403, 'not allowed');
  const map = { play_pause: 'media_play_pause', next: 'media_next_track', previous: 'media_previous_track', stop: 'media_stop' };
  if (map[action]) await haCall('media_player', map[action], { entity_id: player });
  else if (action === 'volume') await haCall('media_player', 'volume_set', { entity_id: player, volume_level: Math.max(0, Math.min(1, Number(value))) });
  else throw httpError(400, 'bad action');
  send(res, 200, { ok: true });
});

// --- Jellyfin
route('GET', /^\/api\/jf\/views$/, async (req, res) => send(res, 200, await jfViews()));

route('GET', /^\/api\/jf\/items$/, async (req, res, url) => {
  const q = url.searchParams, p = new URLSearchParams({
    Recursive: 'true', Fields: ITEM_FIELDS, EnableImageTypes: 'Primary,Backdrop,Thumb', ImageTypeLimit: '1',
    IncludeItemTypes: q.get('types') || 'Movie,Series', SortBy: q.get('sort') || 'SortName',
    SortOrder: q.get('order') || 'Ascending', Limit: String(Math.min(100, Number(q.get('limit') || 30))),
    StartIndex: String(Number(q.get('start') || 0)),
  });
  if (q.get('parent')) p.set('ParentId', q.get('parent'));
  if (q.get('search')) p.set('SearchTerm', q.get('search'));
  if (q.get('genre')) p.set('Genres', q.get('genre'));
  if (q.get('filter')) p.set('Filters', q.get('filter'));
  const d = await jfApi('GET', '/Users/{user}/Items?' + p);
  send(res, 200, { total: d.TotalRecordCount, items: d.Items.map(slimItem) });
});

route('GET', /^\/api\/jf\/latest$/, async (req, res, url) => {
  const p = new URLSearchParams({ Fields: ITEM_FIELDS, Limit: url.searchParams.get('limit') || '20', EnableImageTypes: 'Primary,Backdrop,Thumb', ImageTypeLimit: '1' });
  if (url.searchParams.get('parent')) p.set('ParentId', url.searchParams.get('parent'));
  const d = await jfApi('GET', '/Users/{user}/Items/Latest?' + p);
  send(res, 200, { items: d.map(slimItem) });
});

route('GET', /^\/api\/jf\/resume$/, async (req, res) => {
  const [r, n] = await Promise.all([
    jfApi('GET', `/Users/{user}/Items/Resume?Limit=12&MediaTypes=Video&Fields=${ITEM_FIELDS}&EnableImageTypes=Primary,Backdrop,Thumb`),
    jfApi('GET', `/Shows/NextUp?userId={user}&Limit=12&Fields=${ITEM_FIELDS}&EnableImageTypes=Primary,Backdrop,Thumb`),
  ]);
  const seen = new Set(); const items = [];
  for (const i of [...r.Items, ...n.Items]) if (!seen.has(i.Id)) { seen.add(i.Id); items.push(slimItem(i)); }
  send(res, 200, { items });
});

route('GET', /^\/api\/jf\/item\/([\w-]+)$/, async (req, res, url, m) => {
  const i = await jfApi('GET', `/Users/{user}/Items/${m[1]}?Fields=${ITEM_FIELDS},People`);
  const out = slimItem(i);
  out.cast = (i.People || []).filter(p => p.Type === 'Actor').slice(0, 6).map(p => p.Name);
  if (i.Type === 'Series') {
    const s = await jfApi('GET', `/Shows/${i.Id}/Seasons?userId={user}&Fields=ChildCount`);
    out.seasons = s.Items.map(x => ({ id: x.Id, name: x.Name, number: x.IndexNumber }));
  }
  send(res, 200, out);
});

route('GET', /^\/api\/jf\/episodes\/([\w-]+)$/, async (req, res, url, m) => {
  const d = await jfApi('GET', `/Shows/${m[1]}/Episodes?userId={user}&seasonId=${encodeURIComponent(url.searchParams.get('season') || '')}&Fields=${ITEM_FIELDS}&EnableImageTypes=Primary,Thumb`);
  send(res, 200, { items: d.Items.map(slimItem) });
});

route('GET', /^\/api\/jf\/channels$/, async (req, res) => send(res, 200, { groups: await cached('channels', 60_000, jfChannels) }));

route('POST', /^\/api\/jf\/stream\/([\w-]+)$/, async (req, res, url, m) => {
  const { startTicks = 0 } = await readBody(req);
  const id = m[1];
  const info = await jfApi('POST', `/Items/${id}/PlaybackInfo?userId={user}&autoOpenLiveStream=true&isPlayback=true&startTimeTicks=${Number(startTicks) || 0}&maxStreamingBitrate=${PHONE_PROFILE.MaxStreamingBitrate}`,
    { DeviceProfile: PHONE_PROFILE, UserId: jf.userId, StartTimeTicks: Number(startTicks) || 0, AutoOpenLiveStream: true, IsPlayback: true });
  const ms = info.MediaSources?.[0];
  if (!ms) throw httpError(404, 'Nothing to play');
  let src, kind;
  if (ms.TranscodingUrl) {
    src = '/jf' + ms.TranscodingUrl.replace(/([?&])(ApiKey|api_key)=[^&]*/i, '$1').replace(/&&/g, '&');
    kind = /\.m3u8/i.test(ms.TranscodingUrl) ? 'hls' : 'file';
  } else {
    src = `/jf/Videos/${id}/stream.${ms.Container?.split(',')[0] || 'mp4'}?static=true&mediaSourceId=${ms.Id}&deviceId=${JF_DEVICE_ID}&playSessionId=${info.PlaySessionId}` +
      (ms.LiveStreamId ? `&liveStreamId=${ms.LiveStreamId}` : '');
    kind = 'file';
  }
  send(res, 200, { src, kind, playSessionId: info.PlaySessionId, mediaSourceId: ms.Id, liveStreamId: ms.LiveStreamId || null,
    playMethod: ms.TranscodingUrl ? 'Transcode' : 'DirectPlay', isLive: !!ms.IsInfiniteStream || !!ms.LiveStreamId });
});

route('POST', /^\/api\/jf\/progress$/, async (req, res) => {
  const b = await readBody(req);
  const body = { ItemId: b.itemId, PositionTicks: Math.round(Number(b.positionTicks) || 0), PlaySessionId: b.playSessionId,
    MediaSourceId: b.mediaSourceId, LiveStreamId: b.liveStreamId || undefined, IsPaused: !!b.paused, PlayMethod: b.playMethod || 'Transcode', CanSeek: true };
  const ep = { start: '/Sessions/Playing', progress: '/Sessions/Playing/Progress', stop: '/Sessions/Playing/Stopped' }[b.event];
  if (!ep) throw httpError(400, 'bad event');
  await jfApi('POST', ep, body);
  if (b.event === 'stop' && b.playSessionId) jfApi('DELETE', `/Videos/ActiveEncodings?deviceId=${JF_DEVICE_ID}&playSessionId=${b.playSessionId}`).catch(() => {});
  send(res, 200, { ok: true });
});

route('GET', /^\/api\/jf\/tvstatus$/, async (req, res) => {
  const s = await findTvSession().catch(() => null);
  send(res, 200, { connected: !!s, device: s?.DeviceName || null, user: s?.UserName || null,
    nowPlaying: s?.NowPlayingItem ? { name: s.NowPlayingItem.Name, series: s.NowPlayingItem.SeriesName } : null });
});

// Launch an Android TV app. The Android TV Remote integration's launch is ignored by this TV, so prefer ADB.
async function launchTvApp(pkg) {
  try {
    if (TV.adb && !/^\w+:/.test(pkg)) {
      await haCall('androidtv', 'adb_command', { entity_id: TV.adb, command: `monkey -p ${pkg} -c android.intent.category.LEANBACK_LAUNCHER 1` });
    } else await haCall('remote', 'turn_on', { entity_id: TV.remote, activity: pkg });
  } catch (e) { console.warn('launch:', e.message); }
}

route('POST', /^\/api\/jf\/playontv\/([\w-]+)$/, async (req, res, url, m) => {
  const { startTicks = 0 } = await readBody(req);
  // Wake the TV and bring Jellyfin to the front, then wait for its session to check in.
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const remoteState = () => haApi('GET', `/states/${TV.remote}`).catch(() => null);
  const jfApp = (TV.apps || []).find(a => a.id === 'jellyfin');
  const inJellyfin = st => !jfApp || st?.attributes?.current_activity === jfApp.activity;
  let rs = await remoteState();
  if (rs?.state !== 'on') {
    await haCall('remote', 'turn_on', { entity_id: TV.remote }).catch(() => {});
    for (let i = 0; i < 10 && rs?.state !== 'on'; i++) { await sleep(1000); rs = await remoteState(); }
    await sleep(2500);  // give the launcher a moment before launching an app
  }
  const wasInJellyfin = inJellyfin(rs);
  if (!wasInJellyfin) await launchTvApp(jfApp.activity);
  let s = wasInJellyfin ? await findTvSession().catch(() => null) : null;
  for (let i = 0; i < 30 && !s; i++) {
    await sleep(1500);
    if (i % 5 === 4) {
      rs = await remoteState();
      if (!inJellyfin(rs)) await launchTvApp(jfApp.activity);  // retry; the HA link to the TV drops often
    }
    // Once Jellyfin is in front, accept its session (it may have been running in the background).
    if (i >= 2 || wasInJellyfin) s = await findTvSession().catch(() => null);
  }
  if (!s) throw httpError(504, `Jellyfin was opened on the ${TV.name || 'TV'}, but it isn't reachable. Make sure it's signed in as “${env('JELLYFIN_USERNAME', '')}” on the TV, then try again.`);
  const p = new URLSearchParams({ playCommand: 'PlayNow', itemIds: m[1] });
  if (Number(startTicks) > 0) p.set('startPositionTicks', String(Math.round(startTicks)));
  await jfApi('POST', `/Sessions/${s.Id}/Playing?${p}`);
  send(res, 200, { ok: true, device: s.DeviceName });
});

route('POST', /^\/api\/jf\/tvcontrol$/, async (req, res) => {
  const { command } = await readBody(req);
  const allowed = { pause: 'PlayPause', stop: 'Stop', next: 'NextTrack', previous: 'PreviousTrack' };
  if (!allowed[command]) throw httpError(400, 'bad command');
  const s = await findTvSession();
  if (!s) throw httpError(404, 'TV not connected');
  await jfApi('POST', `/Sessions/${s.Id}/Playing/${allowed[command]}`);
  send(res, 200, { ok: true });
});

// Raw proxy for Jellyfin images + video streams (auth header injected server-side).
const JF_PROXY_RE = /^\/jf\/((Items\/[\w-]+\/Images\/\w+(\/\d+)?)|([vV]ideos\/[\w-]+\/.+))$/;
async function jfProxy(req, res, url) {
  const m = url.pathname.match(JF_PROXY_RE);
  if (!m) throw httpError(404, 'not found');
  if (!jf.token) await jfLogin();
  const upstream = JF_URL + '/' + m[1] + url.search;
  const headers = { Authorization: jfAuthHeader() };
  if (req.headers.range) headers.Range = req.headers.range;
  const ac = new AbortController();
  req.on('close', () => ac.abort());
  let r = await fetch(upstream, { headers, signal: ac.signal });
  if (r.status === 401) { jf.token = null; await jfLogin(); headers.Authorization = jfAuthHeader(); r = await fetch(upstream, { headers, signal: ac.signal }); }
  const out = {};
  for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag'])
    if (r.headers.get(h)) out[h] = r.headers.get(h);
  out['cache-control'] = m[2] ? 'public, max-age=604800' : 'no-store';
  if (/mpegurl/i.test(out['content-type'] || '')) {
    // Playlists can embed the Jellyfin token (e.g. the trickplay line). Strip it; the proxy adds auth itself.
    const text = (await r.text()).split('\n').filter(l => !l.startsWith('#EXT-X-IMAGE-STREAM-INF'))
      .join('\n').replace(/([?&])(ApiKey|api_key)=[^&"\s]*&?/gi, '$1').replace(/[?&]("|\s|$)/gm, '$1');
    delete out['content-length'];
    res.writeHead(r.status, out);
    return res.end(text);
  }
  res.writeHead(r.status, out);
  if (!r.body) return res.end();
  Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
}

// ---------------------------------------------------------------- kitchen display (/kitchen)
require('./kitchen')({ CONFIG, HA_URL, ha, haToken, haApi, haCall, route, send, readBody, httpError });

// ---------------------------------------------------------------- static
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/kitchen' || p === '/kitchen/') p = '/kitchen.html';
  else if (p === '/' || !path.extname(p)) p = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, p));
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(file);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ['.html', '.js', '.css', '.webmanifest'].includes(ext) ? 'no-cache' : 'public, max-age=86400' });
    res.end(data);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/healthz') return send(res, 200, { ok: true });
    const isApi = url.pathname.startsWith('/api/'), isJf = url.pathname.startsWith('/jf/');
    if (!isApi && !isJf) return serveStatic(req, res, url);
    if (url.pathname !== '/api/auth' && !isTrusted(req)) return send(res, 401, { error: 'PIN required' });
    if (isJf) return await jfProxy(req, res, url);
    for (const r of routes) {
      const m = req.method === r.method && url.pathname.match(r.re);
      if (m) return await r.fn(req, res, url, m);
    }
    send(res, 404, { error: 'not found' });
  } catch (e) {
    if (e.name === 'AbortError') return res.destroy();
    console.error(req.method, url.pathname, e.message);
    if (!res.headersSent) send(res, e.status || 500, { error: e.message });
    else res.destroy();
  }
}).listen(PORT, () => console.log(`Home Remote listening on :${PORT}`));
