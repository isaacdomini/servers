# Home Remote

A big-button, installable phone app (PWA) for the house: **Lights**, **Music** (Music Assistant),
**Remote** (Media Room TV via the Android TV Remote integration) and **TV** (Jellyfin: Mollywood first,
live Malayalam channels, shows, Hindi & English movies). Videos play on the phone or are sent to the
Media Room TV.

```
docker compose up -d --build      # http://10.0.0.25:8099
```

## How it works
- `server.js`: a dependency-free Node server. It holds the Home Assistant and Jellyfin credentials (`.env`),
  and the phone never sees them. It proxies Jellyfin images and HLS video through `/jf/…`.
- It can only touch the entities listed in `config.json` (lights, speakers, the Media Room TV). Locks, the garage and the cars
  are deliberately not exposed.
- `config.json`: rooms, speakers, TV apps, featured playlists, and live-channel groups. It is mounted read-only, so after an edit
  run `docker compose restart`.
- `data/`: the persisted HA refresh token and cookie secret.

## Access / PIN
- On home Wi-Fi (`10.0.0.x` hitting port 8099 directly) there is no PIN.
- Through a reverse proxy (any request with `X-Forwarded-For`), it asks for `APP_PIN` once, then remembers the phone for a year.

## Installing on a phone
Android only offers a real "Install app" over **HTTPS**, so put it behind Nginx Proxy Manager:
1. Add a DNS A record, e.g. `remote.isaacdomini.com` → same IP as `home.isaacdomini.com`.
2. In NPM add a Proxy Host: `remote.isaacdomini.com` → `http://10.0.0.25:8099`, with an SSL cert and Force SSL.
3. On the phone, open the URL in Chrome → ⋮ → **Install app** (on iPhone: Safari → Share → **Add to Home Screen**).

## "Play on Media Room TV"
The server finds the Jellyfin app session on the TV and sends it a *Play* command. If the TV is off, it turns
the TV on, opens Jellyfin (`org.jellyfin.androidtv`) and waits up to 30 s. Jellyfin only lets a user control
their **own** sessions, so either sign the TV's Jellyfin app in as `beena`, or enable *"Allow remote control
of other users"* for `beena` in the Jellyfin dashboard. Set `JELLYFIN_TV_DEVICE` in `.env` if the wrong
device gets picked.

## Kitchen display (`/kitchen`)
A second page, made for the kitchen Nest Hub (1024×600 touch): http://10.0.0.25:8099/kitchen. It has an Apple Home-style
"liquid glass" look with a time-of-day wallpaper and these parts:
- **Rail:** clock, weather (hourly), and kitchen timers that chime and survive a reload.
- **Home:** status chips (climate, lights, security, people), Kitchen tiles, Now Playing, Scenes, Favorites, and At a Glance
  (calendar, shopping list, car batteries).
- **Tabs:** Lights (by group, with "Turn Off" per group), Climate (thermostat dial, modes, rooms, 6-day forecast, fans), Music
  (kitchen speaker or any speaker, plus playlists), Jellyfin, and Cameras (with front door and garage).
- **Jellyfin tab:** the same libraries as the phone's TV tab (Malayalam, Live TV, Shows, Hindi & English), through the same
  `/api/jf/…` routes and server-side login. Tap a title for **Watch Here** (full-screen player on the display, resumes where
  you stopped) or **Play on Media Room TV**. No search, since the hub has no keyboard. `/kitchen?tab=jellyfin` opens it.
- **Touch:** tap toggles. Long-press a dimmable light or a fan for a slider. Unlocking and the garage ask first.
- **Doorbell:** a visitor or person at the front door pops up the camera.
- **Standby:** after 3 minutes idle it shows a StandBy clock, which turns red and dim from 10pm to 6am.

All of it is set in the `kitchen` block of `config.json`: tiles, scenes, light groups, cameras, cars, playlists. The server only
controls entities listed there. Code: `kitchen.js` (server), `public/kitchen.{html,css,js}`. Live state comes from the HA
websocket and reaches the page over SSE (`/api/k/stream`). The page reloads itself when the server restarts with new code.

**Keeping it on screen:** `kitchen.js` speaks the Cast protocol (no dependencies). Every `checkEverySec` seconds it asks the hub
what it's showing:
- If it's idle (ambient screen), it launches **DashCast** with the page URL.
- If something else is casting (music, video), it leaves it alone and puts the page back once that finishes.
- DashCast can stay "running" hidden behind the hub's ambient screen. To catch that, the page sends a heartbeat every 20 s
  (`POST /api/k/beat`: visible + frames drawn). If the hub's page is hidden, not drawing, or silent for 90 s, the keeper stops
  DashCast and launches it again. Re-sending the URL alone doesn't bring it back to the front.

If the hub's IP changes, it finds the hub again by name.
- Status: `curl http://10.0.0.25:8099/api/k/cast` · Cast now: `curl -XPOST http://10.0.0.25:8099/api/k/cast`
- Turn off: `"keepOnScreen": false` in `config.json`, or `KITCHEN_CAST=off` in `.env`.
- Test helpers: `/kitchen?tab=climate` opens a tab, `?idle=10` sets the idle time in seconds, and `?blur=0` turns off the
  backdrop blur if the hub feels slow.
