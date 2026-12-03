# Little Ghost Boy API (player comparisons)

A Cloudflare Worker (`src/index.js`) with a D1 database that powers the "you cleared it in fewer moves than 72% of
players" line on the clear screen. Completely anonymous: each clear adds to running tallies per zone (no players, ids
or names), which keeps it simple for a game young kids play. Tables are created automatically on first use.
Each clear costs 1 request and 2 row writes, well inside the free plan.

The game only talks to it once `API_URL` in `src/js/01-setup.js` is set.

## Setting it up (once)
1. Cloudflare dashboard > Storage & Databases > D1 > Create database, name `little-ghost-boy-db`. Put its Database ID
   in `wrangler.jsonc` (done: 0b7520c7-...).
2. Workers & Pages > Create > Import a repository > this repo. Project name `little-ghost-boy-api`. In its build
   settings: root directory `server`, build command empty, deploy command `npx wrangler deploy`.
3. Settings > Variables and Secrets > add a Secret `ADMIN_KEY` (a long password only you know), for the stats.
4. Put the Worker's URL (https://little-ghost-boy-api.shaynereedsmith-9f5.workers.dev) in `API_URL` and push.

## Stats
Open **https://little-ghost-boy-api.shaynereedsmith-9f5.workers.dev/admin** and enter the ADMIN_KEY (remembered in that browser):
clears per zone (where players stop), % cleared without getting caught, median moves per spark, and a table of every zone.
Or with a command:
`curl -H "Authorization: Admin <ADMIN_KEY>" https://little-ghost-boy-api.shaynereedsmith-9f5.workers.dev/admin/zones`
lists every zone: clears, % cleared without getting caught, % without skills, and median moves per spark. Handy for
spotting zones that are too hard.

## Testing locally
`npx wrangler dev --local` in this folder serves it on http://localhost:8787 with a local database.
