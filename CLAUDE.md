# Bucketlist

Pickup-basketball app: find a real court and people to play with. Success means games that actually happen.
Product direction lives in `PRODUCT.md`.

## Run
- `npm ci`, then `npm start` (port 3000; `PORT` overrides it)

## Verify
- `npm test`
- `npm run test:all` runs every browser suite on its own ports (set `BROWSER_EXECUTABLE` to a local Chromium if Playwright's bundled one isn't installed).
- Browser suites need a server running on the port they expect, e.g. `PORT=3090 npm start`, then
  `APP_URL=http://127.0.0.1:3090 BROWSER_EXECUTABLE=/usr/bin/chromium npm run test:browser`.
  Also `test:showcase` (3092), `test:location` (3097), and `test:phone` after `build:web` + `preview:web`.

## Ship
- Merge to `main`: the **Deploy site** workflow builds `web-dist` and publishes it to `gh-pages` (also after each monthly court refresh). `npm run publish:web` is the manual fallback; it never force-pushes.
- Sport previews: the `claude/<sport>-sample` branches (pickleball, tennis, soccer) are published by the same workflow under `samples/<sport>/`, beside the live app. Never merge them into `main`: that replaces the live basketball app. Each builds with its own offline cache name.
- The nationwide court directory (`public/data/us/`) is rebuilt monthly by the **Refresh court directory** workflow from Geofabrik extracts; don't hand-edit those files.
- Play/community Worker: ships only through the Cloudflare deploy. `npm run build:community` builds `community-dist/worker.js` for local runs. Never ship the frontend `dist/` as the Worker.
- Cloudflare (one origin for map + `/play/` + `/community/` + API): the **Deploy to Cloudflare** workflow, once its secrets exist. Setup and local dev in `docs/cloudflare.md`. Sign-in is email only and the Worker trusts no identity headers; keep it that way (`env.LOCAL_IDENTITY` is a local/test-only hook).
- App icons: `npm run build:icons` regenerates `public/icons/app-icon.svg`, `favicon.svg` and the PNGs (including the maskable ones) from the pin artwork in `public/icons/bucketlist.svg`; don't hand-edit them.
- Legal pages: edit `legal/*.html`. `scripts/legal-pages.mjs` renders them for both the Worker (`/legal/<page>`) and the map site (`legal/<page>/`); the map menu links to the map-site copies.

## Gotchas
- Never edit an applied migration. Use `npm run db:generate` for schema changes.
- Honest data: sample and demo content stays labeled, with no invented ratings, occupancy or player counts. Unknown access info stays "unknown".
- Times are stored as ISO instants and shown in the court's own time zone (worked out from its location). Proposed times aren't court reservations.
- Leaflet is bundled in `public/vendor` (no CDN). Map tiles are blocked in cloud sessions, so never assert tile delivery in tests.
- Codex also works in this repo. Keep instructions here, not in tool-specific files.
