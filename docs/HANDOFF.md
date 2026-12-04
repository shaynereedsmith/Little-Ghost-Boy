# Little Ghost Boy — Handoff v1 (2026-12-03)

A retro, turn-based maze game for phones. Little Ghost Boy (Shayne's long-held character: a white spirit with no mouth
and a green cape) collects every spark in a zone while monsters chase him, and the monsters move only when he does.
Zones are endless and come in sets of 10. Made by Shayne (art, design, testing) with Claude (code, everything else).
Played by friends and family on the playtest site; aimed at the iPhone and Android app stores. Shayne's daughter is a
target player, so the early game stays gentle.

**Keep this file current.** At the end of any session that changes something here (a feature, a rule, a link, a
workflow, an open task), update the relevant section and bump the date. A new chat reads this first and should be
able to carry on without asking.

## Start here
- Repo: private `shaynereedsmith/little-ghost-boy` (GitHub shows it as Little-Ghost-Boy), branch `main`. Source of
  truth for code, art and audio. In a claude.ai session, attach it with the add_repo tool (owner `shaynereedsmith`,
  repo `little-ghost-boy`, access push), clone to /home/claude/little-ghost-boy, then register the clone. `gh` works.
- Read README.md (layout, code map, art formats, saves, Cloudflare) and CLAUDE.md (rules), then this file.
- Build: `npm run build` (or `node tools/build.mjs`) writes dist/index.html, one self-contained file. No packages
  needed for the game itself.
- **The loop:** Shayne describes a change or uploads art (usually .aseprite) → edit src/ or assets/ → build →
  check (`python3 tools/smoke.py`, plus targeted Playwright checks and phone-size screenshots with
  `tools/hook.py`) → commit and push → copy dist/index.html to /mnt/user-data/outputs/little-ghost-boy.html and
  publish it to the prototype link with the Artifact tool → wait for the playtest deploy
  (`gh api repos/shaynereedsmith/Little-Ghost-Boy/commits/<sha>/check-runs` shows "Workers Builds:
  little-ghost-boy completed success"; it takes 1–10 minutes; a rare failure with no reason is a Cloudflare
  hiccup, an empty commit retries it) → tell Shayne in plain language what changed, with a test link.
  Speed and ease come first. Shayne gets an approval prompt on every prototype publish; that's expected.
- Commits: author Claude <noreply@anthropic.com>; end messages with the attribution lines the session gives.
  Push with plain `git push` (the remote is https://github.com/shaynereedsmith/Little-Ghost-Boy.git).
- Links:
  - Playtest site (public, no sign-in, deploys every push to main): https://little-ghost-boy.shaynereedsmith-9f5.workers.dev
  - Prototype (Claude artifact, private to Shayne): https://claude.ai/artifact/G7jEPYwBQ9aukJPAfNiBya
  - Test links: `?try=<type>` practice with one monster type (hopper, thumper, shifter, dasher, chaser; no saving,
    no hearts lost, "Back to my game" returns), `?area=<key>` forces an area every zone (woods, frosty, noclip,
    shore, cliffs). Example: https://little-ghost-boy.shaynereedsmith-9f5.workers.dev/?try=shifter
  - Comparison server: https://little-ghost-boy-api.shaynereedsmith-9f5.workers.dev, stats dashboard at /admin
    (Shayne has the ADMIN_KEY; never ask for it in chat or store it anywhere).
- Shayne's other game is ArithmaFish (`shaynereedsmith/arithmafish`), set up the same way; its docs/HANDOFF.md is
  the model for this file.

## The game today
- **Turns:** move with the d-pad (or arrows/WASD), or Wait. Every move, the monsters take a turn. Getting caught costs
  a heart; everyone goes back to their start, collected sparks stay collected. Grabbing the last spark wins the zone
  even if a monster stands on it.
- **Danger tiles:** red tiles show where monsters can reach next turn (nearby ones), so the game is readable.
- **Sets of 10:** set 1 is gentle; difficulty grows with stage and set (maze size, monster count, unlocks).
  Monster unlocks (UNLOCK in 06-maze-and-difficulty.js): Windego 1, Skelerbell 4, Blobfish 11, Thumper 16,
  Shifter 21; Wanderer 31, Ambusher 41, Lurker 51 (placeholders that may be cut, see Open tasks). A new monster gets
  an intro card the first time it appears.
- **Swarm zones:** from set 2, one stage per set (4–9, fixed per set) is packed with one already-met monster type
  (rotates: 2-6 Blobfish, 3-8 Skelerbell, 4-6 Shifter, 5-4 Thumper, ...) plus a Windego or two, one more monster than
  usual (not for Skelerbell swarms), a gold "X swarm!" banner and a 15-acorn bonus.
- **Rewards:** acorns per clear (10 + 2×zone, +25 for a set finale, +15 swarm).
- **Hearts:** 5, each refills in 30 minutes. Heart ads: max 5 a day (resets at local midnight).
- **Skills:** Slash (cut/build through the wall next to you; wording per area), Vanish (4 turns, monsters pass
  through you), Boo blast (sends monsters within 2 tiles home; Shayne's art). Shop prices 40/60/80 acorns; an ad gives
  3 of a skill. Acorn packs $0.99/100, $4.99/550, $9.99/1200. **Ads and purchases are still simulated.**
- **Daily rewards:** 7-day streak by calendar day: 10 acorns, 3 Slash, 50 acorns, 3 Vanish, 100 acorns, 3 Boo blast,
  3 of each; missing a day restarts at day 1.
- **Clean streak:** zones in a row cleared without getting caught, and the best ever (M.clean, M.bestClean), shown on
  the clear and caught screens.
- **Player comparisons:** after each clear the game sends an anonymous tally to the server; once a zone has 20 clears
  the clear screen adds e.g. "You cleared it in fewer moves than 72% of players." Offline it's skipped.
- **Tips:** 16 contextual tips (10-tips.js), each shown a limited number of times.
- **Sound:** synthesized effects and two music tracks: Hollow Lanterns (default) and Night House.
- **Title screen** shows the build version (commit + time).

## Monsters (behavior in 07-turns-and-monsters.js; type ids in parentheses)
- **Windego** (chaser): shortest path to you every turn. Art: art/characters/windego.aseprite.
- **Skelerbell** (dasher): frozen until you're in a straight open line; turns red and shakes a turn, then charges the
  whole lane. Two Skelerbells crashing both die. Dash dust at launch. Art: skelerbell.aseprite.
- **Blobfish** (hopper): charges 3 turns (pips), then leaps up to 3 tiles toward you, over monsters, walls and gaps.
  Several Blobfish take turns (staggered charge). Idle: sits on frame 1, plays 1-2-3 at random moments; quicker
  and closer together with each pip; nonstop 30 ms/frame when full. Leap: frame 2 on takeoff, 3 on landing; landing
  dust ring. Always faces one way. Art: blobfish.aseprite, effects/landing-dust.aseprite.
- **Thumper** (thumper): blind; hears anything moving within 2 steps (monsters too), winds up a turn, then slams
  everything within 2 walking steps (uses the Boo blast art). Art: thumper.aseprite: frames 1–9 in the Windego layout
  (down, side, up), frame 10 is "mad", shown with a shake on the wind-up turn (THUMPER_MAD in 02, drawEnemy in 16).
- **Shifter** (shifter): ignores you. Walks to a spot 5–12 steps away and in one move opens a wall/gap next to it and
  closes an open tile next to it; never closes the hero, a monster, an item, a start or home tile; keeps the maze in
  one piece; a spark on the closed tile moves to the opening; reroutes every turn, re-picks if blocked 2 turns or the
  path grows past 16. Its target tiles are marked in teal. Art: shifter.aseprite (Windego layout).
- Wanderer, Ambusher, Lurker: plain placeholders Shayne finds too close to the Windego. New monsters must do
  something substantially different (like the Thumper or Shifter).

## Areas (SKINS in 02-sprites-and-areas.js; picked at random per zone, never the same twice; a new area shows up first)
- **Deep Woods** (woods), **Frosty** (frosty: snow, footprints, breath), **Noclip Zero** (noclip: backrooms-style
  wallpaper and carpet, cyan sparks; 4 carpet tiles: plain, two variations and a rare stain; two-tone wall shading with a wavy edge): 9x6 autotile format.
- **Craggy Cliffs** (cliffs): one row per shape, cloud parallax.
- **Crashing Shore** (shore): volcanic ground with its own rim plus cliff faces; every cliff face picks randomly from
  row 12; water drawn under ground so rounded corners show it; crashing wave animation under ground edges.
- Art workflow: save the .aseprite under art/, export with `python3 tools/ase2png.py <file> assets/img/<key>.png`
  (hidden layers like `autotile` are skipped; key columns ignored), reference as `asset:img/<key>.png` in ASSETS.
  Frame timings live in the code (FX in 02, LAND_MS and DUST in 16-render.js, waves in SKINS).

## Saves (never break them)
localStorage `lgb-save-v1` (the current zone) and `lgb-meta-v1` (acorns, skills, hearts, heart ads today, daily
streak, clean streak, areas seen, settings). Adding a field with a safe default is fine; renaming a key or changing a
shape needs a migration. Transient effect fields are cleared on load.

## Phone apps (Capacitor)
android/ and ios/ wrap dist/ (app id `com.shaynereedsmith.littleghostboy`, permanent once published). The Capacitor
CLI needs Node 24+ (`npx -y node@24 node_modules/.bin/cap ...` here). Local notifications (19-notifications.js):
"hearts full" and "heart refills are back" (9 am after the ad cap); permission asked the first time hearts run out or
the ad cap is hit. GitHub Actions (.github/workflows/apps.yml) builds an Android debug APK every push (Actions → App
builds → Artifacts) and an iOS simulator build on demand. Shayne has a Mac with Xcode for real iPhone builds.
The workspace can't download the Android SDK, so Android builds happen only on GitHub.

## Comparison server (server/)
Cloudflare Worker `little-ghost-boy-api` + D1 `little-ghost-boy-db` (id in server/wrangler.jsonc). Anonymous running
tallies per zone (no ids or names; young players). POST /v1/clear, GET /admin (dashboard), GET /admin/zones (JSON).
MIN_CLEARS 20. Cloudflare project path `/server`; `keep_vars` keeps dashboard variables; ADMIN_KEY is a Secret.
The workspace proxy can't reach workers.dev, so Shayne checks live server behavior; test locally with
`npx -y wrangler@4 dev --local` in server/ (use a copy of wrangler.jsonc with a dummy database id).

## Open tasks
- Shayne to check the Thumper's look in play (`?try=thumper`); maybe a slam frame or listening frame later.
- Decide whether to cut Wanderer, Ambusher, Lurker (they unlock at 31/41/51 for now).
- Store release: real ads (AdMob) and purchases (RevenueCat or native), app icon and launch screen, store pages,
  privacy policy (ads + kids, so have a lawyer look), real-device testing of notifications.
- Possible: cap Shifters per zone if late swarms feel too chaotic; Shifter animation could loop 1-2-3 at 100 ms
  (its file timing) instead of the shared ping-pong; Frosty decorations; splash screen.
- Earlier art notes: volcanic sheet rows 13–55 partly unused (cliff faces now all from row 12).
