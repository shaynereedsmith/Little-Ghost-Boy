# Little Ghost Boy

A retro turn-based maze game. Little Ghost Boy collects every spark in a zone while monsters chase him, and the monsters only move when he does. Zones are endless, come in sets of 10 that ramp up gently, and each one is drawn in a randomly chosen area.

- **Playable build (Shayne, Claude):** https://claude.ai/artifact/G7jEPYwBQ9aukJPAfNiBya
- **Playtest site (friends and family, no sign-in):** https://little-ghost-boy.shaynereedsmith-9f5.workers.dev
  (Cloudflare, connected to this repo: every push to `main` rebuilds it with `node tools/build.mjs` → `dist/`)

## Build

Needs Node 18+. No packages to install.

```sh
npm run build    # writes dist/index.html, one self-contained file with every asset inlined
npm run watch    # rebuilds on every change in src/ or assets/
```

Open `dist/index.html` in a browser to play.

## Layout

```
src/index.html   page markup; /*@CSS*/ and /*@JS*/ mark where styles and code are inserted
src/css/         styles, joined in file-name order
src/js/          game code, joined in file-name order into one script (all files share one scope)
assets/img/      sprite sheets, tilesets, effects, sky and clouds (keys match ASSETS in src/js/01-setup.js)
art/             Aseprite source files, plus the labeled reference sheets for the row-based tilesets
tools/           build.mjs (bundler), ase2png.py (Aseprite file to PNG), smoke.py and hook.py (Playwright checks), music-preview.html
docs/HANDOFF.md  where things stand, workflow, links and open tasks: read first in a new chat
```

In code, `asset:img/x.png` becomes a data URI of `assets/img/x.png` at build time.

## Code map (src/js)

| File | What's in it |
| --- | --- |
| 01-setup.js | Opens the game wrapper; asset list, save keys, monster roster and descriptions, skills, spirit packs, colors |
| 02-sprites-and-areas.js | Sprite sheet frame layout, effect strips, the areas (Deep Woods, Frosty, Noclip Zero, Crashing Shore, Craggy Cliffs), area picking and rarity, Deep Woods autotile catalog |
| 03-save-and-hearts.js | Persistent progress (spirits, skills, hearts and their 30-minute refill), clean streak |
| 04-music-hollow-lanterns.js | The default music track, synthesized |
| 05-sound.js | Sound effects, the Night House track, music switching |
| 06-maze-and-difficulty.js | Sets of 10, maze size and monster unlocks per stage, swarm zones, maze generation |
| 07-turns-and-monsters.js | Moving, sparks, Slash, getting caught, every monster's behavior, danger tiles |
| 08-effects-and-intro.js | Hit, rebirth and bolt effects, round intro |
| 09-skills.js | Slash, Vanish, Boo blast, watching an ad for a skill |
| 10-tips.js | Contextual tips |
| 11-flow-and-transitions.js | New game, zone clear celebration, confetti, iris transition, respawn |
| 12-screens-and-shop.js | Title, pause, caught, hearts, ad and shop screens |
| 13-compare.js | "Better than X% of players" line on the clear screen (talks to server/ when `API_URL` is set) |
| 13-daily-rewards.js | Daily streak rewards |
| 14-hud.js | Hearts, spirits, zone label, progress bar, skill buttons |
| 15-map-tiles.js | Board sizing and building each area's map from its tileset (all three tileset formats), clouds, waves |
| 16-render.js | Per-frame drawing: sparks, items, characters, effects |
| 17-weather.js | Snowfall, footprints, glints, wind and breath (Frosty) |
| 18-anim-helpers.js | Step animation, tinting |
| 19-boss.js | Boss arena test (`?boss=thumper`, `?boss=blob`): bosses, attack patterns, skill pickups |
| 19-input.js | Keyboard and d-pad |
| 20-start.js | Loads assets, restores the save, starts the game, closes the wrapper |

## Areas and art

Each area is one entry in `SKINS` (02-sprites-and-areas.js): its name, tileset, rarity, spark colors, Slash wording, and options such as `clouds`, `sea` and `waves`, `snow` and `winter`. Areas use one of three tileset formats:

- **Deep Woods, Frosty and Noclip Zero:** the 9x6 autotile layout (art/areas/deep-woods.aseprite and its autotile demo).
- **Craggy Cliffs:** one row per shape, ground plus the tiles around it (art/areas/craggy-cliffs-reference.png).
- **Crashing Shore:** one row per shape in two parts, ground tiles with their own rim plus cliff faces (art/areas/volcanic-soil-reference.png). Every cliff face is picked at random from row 12; rows 13–19 are unused.

In the row-based sheets, column 1 is a key for the artist and is ignored by the game; column 2 is the main tile and columns 3 onward are random variations.

To update art, export the Aseprite file to its PNG and rebuild:

```sh
python3 tools/ase2png.py art/areas/frosty.aseprite assets/img/frosty.png
npm run build
```

`ase2png.py` merges the visible layers and lays animation frames side by side, so keep reference layers (like `autotile`) hidden. Frame timings for animations are set in the code (for example `FX`, `SWING_MS`, `DUST_MS` and `waves`).

To test an area, add `?area=<key>` to the address (for example `?area=noclip`): every zone uses that area.

## Saves

Progress lives in the player's browser under the localStorage keys `lgb-save-v1` (the current zone) and `lgb-meta-v1` (spirits, skills, hearts, heart ads watched today, daily streak, clean streak, settings). Don't rename them or change their shape without a migration, or playtesters lose their progress.

## Phone apps (iPhone and Android)

The store apps wrap the same `dist/index.html` with [Capacitor](https://capacitorjs.com): `android/` and `ios/` are the native
projects, and `capacitor.config.json` names the app (`com.shaynereedsmith.littleghostboy`). The Capacitor command line needs Node 24+.

On the Mac, after changing the game:

```sh
npm install          # once
npm run build
npx cap sync         # copies dist/ into both apps and updates plugins
npx cap open ios     # opens Xcode: pick your iPhone or a simulator and press Run
npx cap open android # opens Android Studio (if installed)
```

Reminders: `src/js/19-notifications.js` schedules notifications on the phone itself (hearts full again; heart ads refreshed
the next morning at 9). On the web there is no notification plugin, so it does nothing there. The game asks for permission
the first time the hearts run out or the day's heart ads are used up.

Cloud test builds: `.github/workflows/apps.yml` builds an installable Android test app on every push that touches the game
(GitHub → Actions → App builds → the run → Artifacts) and checks that the iPhone project compiles (start it by hand from the
Actions tab with "Run workflow").

Still simulated in the game: ads (`watchAd`) and spirit purchases. These become AdMob and in-app purchases before release.

## Player comparisons (server/)

An anonymous Cloudflare Worker + D1 database that tallies clears per zone, so the clear screen can say how a clear
compares with everyone else's. See server/README.md to set it up; the game stays offline until `API_URL` is set.

## Playtest site (Cloudflare)

Set up the same way as ArithmaFish: a Cloudflare Worker connected to this repo. In the Cloudflare dashboard,
**Workers & Pages → Create application → Import a repository**, pick `little-ghost-boy`, and use:

- **Project name:** `little-ghost-boy` (the playtest address is built from it)
- **Build command:** `node tools/build.mjs`
- **Deploy command:** `npx wrangler deploy` (the default; it reads `wrangler.jsonc`, which serves `dist/`)

After that, every push to `main` rebuilds the site, so keep `main` playable. A deploy can take a few minutes to show up.

If pushes stop deploying, check the project's Settings → Builds for a "disconnected from your Git account" banner: it means
Cloudflare's GitHub app lost access to this repo. Fix it under Manage (GitHub → Cloudflare Workers and Pages → Repository access).
