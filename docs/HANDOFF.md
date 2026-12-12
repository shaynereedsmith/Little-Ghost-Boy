# Little Ghost Boy — Handoff v2 (2026-12-10: lives, board hearts, feeding, home hub, board test, characters)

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
  - Developer zone picker: press and hold the Zone number (top left) for 3 s; pick a set and stage, Go jumps there
    (a real zone: it saves; devZonePicker in 19-input.js).
  - Test links: `?try=<type>` practice with one monster type, or several (`?try=worm,shifter`) (hopper, thumper,
    shifter, dasher, chaser, worm; no saving,
    no hearts lost, "Back to my game" returns), `?area=<key>` forces an area every zone (woods, frosty, noclip,
    poolroom, shore, cliffs). Nap screen test: `?try=nap`. Board test: `?try=board`. Boss arena test: `?boss=thumper` or `?boss=blob`. Example: https://little-ghost-boy.shaynereedsmith-9f5.workers.dev/?try=shifter
  - Comparison server: https://little-ghost-boy-api.shaynereedsmith-9f5.workers.dev, dashboard at /admin (daily
    board turnout, reported and newest names with Keep/Random/Rename, and zone stats)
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
  Shifter 21, Fleshworm 31 (took the Wanderer's slot), Slyclops 41 (took the Ambusher's), Lurker 51 (lurker.aseprite, tall like the Windego: TALL in 02). A new monster gets
  an intro card the first time it appears (introBody: each sprite at a fixed 4x, 3x with three or more; tall ones are
  cropped 32x40 so their heads show).
- **Swarm zones:** from set 2, one stage per set (4–9, fixed per set) is packed with one already-met monster type
  (rotates: 2-6 Blobfish, 3-8 Skelerbell, 4-6 Shifter, 5-4 Thumper, ...) plus a Windego or two, one more monster than
  usual (not for Skelerbell swarms), a gold "X swarm!" banner and a 15-spirit bonus.
- **Rewards:** spirits per clear (10 + 2×zone, +25 for a set finale, +15 swarm), then +25% for a clear without getting
  caught (CLEAN_BONUS; a green "+N for not getting caught!" badge). **Never reward or praise not using skills**:
  skills are the main way the game makes money, so using one must never feel like a loss (moves are fine to praise:
  skills help there).
- **Clear screen:** a cheer that bounces in letter by letter (CHEERS for a clean clear, CHEERS_OK otherwise, in 12;
  "Amazing!" + extra confetti for a set finale), the reward counting up with climbing ticks while spirits fly into the HUD counter (acornHold in 14 keeps the
  counter behind until they land; finishAcorns() if the player leaves early). The currency is **spirits** (Shayne's
  spirit.aseprite: 32x32 idle frames; initSpirit in 02 cuts them to a square icon and every spirit icon steps through
  them together every 100 ms). Code names still say acorn (M.acorns in the save, ICON.acorn, acornHold): keep them.
- **Lives:** 5, each refills in 30 minutes. Life ads: max 5 a day (resets at local midnight). Called "hearts" until
  2026-12-08: Shayne moved hearts to the board's social feature, so everything players see says lives and uses a
  round mint life orb. Since 2026-12-08 the life, heart and treat icons are Shayne's (art/icons/life-heart-treat.png:
  five 8x8 cells life, life empty, heart, heart empty, treat; sliced into assets/img/icon_*.png). The
  code and the save still say hearts (M.hearts, MAX_HEARTS, HEART_MS, #hearts-btn): unchanged on purpose.
- **Skills:** Slash (cut/build through the wall next to you, wording per area, or knock out a monster next
  to you: with Slash ready, moving into a monster or any part of a Fleshworm sends it home and he steps into the
  space; slashMonster in 07-worm.js), Vanish (4 turns, monsters pass
  through you and lose track of you, except a Skelerbell already red and shaking: it still charges, through his ghost,
  knocking out anything in the lane, so luring a monster into its path then vanishing is a real trap; while vanished
  only charge lanes and worms' next tiles are marked), Boo blast (sends monsters within 2 tiles home; Shayne's art). Shop prices 40/60/80 spirits; an ad gives
  3 of a skill. Spirit packs $0.99/100, $4.99/550, $9.99/1200. **Ads and purchases are still simulated.**
- **Daily rewards:** 7-day streak by calendar day: 10 spirits, 3 Slash, 50 spirits, 3 Vanish, 100 spirits, 3 Boo blast,
  3 of each; missing a day restarts at day 1. Its card shows on Start/Continue (maybeDaily) after
  the cut transition, over the level (already set up: newGame(true) holds the intro), then the zone intro plays.
- **Board name changes** (2026-12-08, like ArithmaFish): the name picked when joining the daily board is free, but
  Change name stays locked (🔒, with "You're on day N of 7") until the player collects a day-7 daily reward once;
  then M.nameFree is set for good. Client-side only (deleting board data and rejoining picks a new first name, at
  the cost of that day's sparks and any uncollected prizes).
- **Feeding Little Ghost Boy** (13-pet.js, 2026-12-08, like Meowdoku's cans of tuna): every 5 zones cleared earns a
  treat (TREAT_EVERY; the clear card shows a Meowdoku-style meter, treatMeter, one segment per zone with the treat at the end; FOOD_MAX 9 kept). He gets hungry once a day: Feed him on
  the home screen (title) uses a treat; the treat flies to him, he eats it (petEat: a placeholder chomp
  until Shayne's eat animation arrives; EAT_MS), and his gifts pop out of him and fly off to be collected (giftFly;
  no card, 2026-12-12), then he hops and hearts float up. Gifts alternate one of every skill and 60 spirits (FEED_GIFTS). Happiness meter of 5 hearts (+1 per day fed, -1 per
  missed day after the first). Tapping him is a pet. Saves start with one treat to try. M.pet {love, last, fed},
  M.food, M.foodProg (all optional, so older saves are fine). The treat icon is Shayne's (see Lives).
  Shayne may grow this into a bigger system (food types, eating animation, cosmetics).
- **Home screen hub:** the title screen holds the Daily board button (red dot when a prize waits); the board's trophy
  left the top bar to make room for the back button. (A Settings button was tried and dropped: the pause menu has it
  all.) Cards opened from home (the board and its steps) sit over the dimmed home scene, not the
  game board (overHome in 12-screens-and-shop.js, .homebg).
- **Sharing** (12-share.js, 2026-12-09, set up like ArithmaFish's): a Share button on the zone-clear card and the
  boss-win card (never on losing; card buttons with `stay: true` keep the card open). A short, cute line picked at
  random (zone, area name, set finales get their own; boss name and turns) plus SHARE_URL, the landing page. System
  share sheet via the Capacitor Share plugin (@capacitor/share added to package.json: run `npx cap sync` with Node 24
  before the next app build) or the Web Share API; otherwise copies the text and the button says "Copied!".
- **Landing page** (site/, see site/README.md, 2026-12-09): plain static page published beside the game at
  https://little-ghost-boy.shaynereedsmith-9f5.workers.dev/site/ (the build copies site/ into dist/site/). Hero is the
  game's splash with him on the path (hills carry on sideways on wide screens), pitch "A tiny ghost. A twisty maze.
  Monsters that only move when you do.", Play now (playtest) and "Coming soon to iPhone and Android", four sections
  with phone screenshots (maze, Mush, climb screen, home), a monster lineup, preview card img/og.png. Final home:
  bithead.io/s/little-ghost-boy/ (`python3 tools/site_package.py` makes the upload zip); then switch SHARE_URL.
  Privacy policy and terms (site/privacy.html, site/terms.html, 2026-12-09, adapted from ArithmaFish's to what Little
  Ghost Boy does: board data incl. hearts, the anonymous per-clear comparison tallies, ZakAds + AdMob ads, store
  purchases, sharing, notifications; BitHead LLC, bitheadrl@protonmail.com, Washington law), linked from the landing
  page footer and included in the upload zip. Update them if the game starts collecting anything new (e.g. analytics),
  and link them from the game (Settings/pause menu) before the store release; Shayne is making better site art.
- **Board test** (`?try=board`): a pretend daily board (mockApi in 13-daily-board.js) with 14 made-up players;
  small zone-1 mazes; your sparks count 4x, the others creep up each clear, and 1-3 of them heart you after each
  clear, so every clear shows the climb scene and the heart cards. Nothing is sent or saved (real board keys untouched).
- **Back button:** ‹ at the left of the top bar goes to the title screen (goHome in 13-pet.js); the zone is saved after
  every move, and Continue picks it up (with the round intro).
- **Clean streak:** zones in a row cleared without getting caught, and the best ever (M.clean, M.bestClean), shown on
  the clear and caught screens.
- **Player comparisons:** after each clear the game sends an anonymous tally to the server; once a zone has 20 clears
  the clear screen adds e.g. "You cleared it in fewer moves than 72% of players." Offline it's skipped.
  The server's answer also carries the next zone's stats (`next`, with median moves per spark), and about one zone
  in three (never two in a row) the "Entering zone" card shows a challenge line, e.g. "Only 30% of players clear
  this zone without getting caught. Can you?" or "Most players clear this zone in about 45 moves. Can you beat
  that?" (Compare.preview in 13-compare.js; the card stays up 3 s instead of 1.15 s). No line ever mentions skills.
- **Big Little Ghost Boy scene** (12-scene.js): full screen, golden rays, confetti, the hero scaled up and bouncing, a
  bouncing title and one line, tap to continue. After a clear only now and then: a set finale ("Set 2 done!"),
  fewer moves than 80%+ of players ("Speedy!"), a clean streak of 5, 10, ... or a new best clean streak of 3+; never
  within 3 zones of the last (finales excepted). Climbing the daily board also earns one ("Brilliant!"/"Awesome!"/
  "Superb!", "Beat 87% of today's players!" or "You're #7 on today's board!"), at most every other zone but always on
  reaching the top 3 or #1: while the clear's confetti plays, Board.rankCheck posts the sparks and fetches the board
  (gives up after 3.5 s, offline skips it), comparing with the last place seen today (q.place in lgb-board-v1, also
  set when the board opens). Any scene after a climb gets a gold chip: "▲5 · #7 today · passed Moonbeam +4". Out of hearts is the **nap** (12-nap.js): while the hearts are empty, a night
  scene (moon, stars, Little Ghost Boy idling with a sway and floating z's) covers the play area from the board down,
  with "Next heart in m:ss" and the heart-ad button (or a note when the day's 5 are used). The top bar stays usable
  (shop, hearts, board, pause; the pause menu drops "Start over" while napping) and its cards open above the nap.
  showCaught() opens it (after the last heart, Continue at launch, after any card closes); when a heart arrives he
  wakes up and slashes back into the game (see Illustrated scenes). Practice never naps. Continue on the title with a heart back skips the Caught card and goes straight in. The hero is Shayne's animated Little Ghost Boy (art/characters/
  lgb-big.aseprite → assets/img/lgb_big.png, 64x64 frames: "idle" 1-5 loops; "victory" 6-27 is a spin slash, a rising
  slash, then one line straight down; LGB_MS holds each frame's time). On a tap the victory plays, then lgbCut opens a
  cyan (#55ffd2) band from that line to fill the screen, sets up the next screen behind it, and fades. Shown at 5x
  (less on narrow phones), the full frame (the slashes reach the edges). The title and practice-start splash fills the whole screen (overlay class 'splash') and shows him idling at the
  splash scene's pixel size (see Illustrated scenes), and its Start/Continue button plays the same victory and cut (victory:true on an overlay button). 
- **Daily sparks board** (13-daily-board.js + server/src/board.js, modeled on ArithmaFish's): every spark collected
  today counts (not practice), days run midnight to midnight US Eastern, top 20 shown with your row. Daily board button on
  the home screen (hidden when API_URL is empty); "Sparks today" + a Daily board button on the clear card. Players get an
  id + token on first use (no sign-in) and type a name (3–16 letters/numbers, ArithmaFish's word filter in
  server/src/words.js, with a "use a nickname, not your real name" note) or roll a random one. A ⚑ reports a name:
  it shows as "Ghost 1A2B" until Shayne keeps or renames it on /admin. Prizes (BOARD_PRIZES): 1st 300 spirits + one of
  every skill, 2nd 150 + Vanish + Boo blast, 3rd 75 + Boo blast, on days with at least MIN_PLAYERS (5) players,
  collected in the game within 7 days (red dot on the trophy; a popup at launch). Players can delete their board data
  from the board. Sparks post in batches (8 a second at most, 40,000 a day); offline sparks wait and post later.
  **Hearts** (added 2026-12-08, like Meowdoku's): each row has a heart button and today's count; tap to give that
  player a heart (one per person a day, 30 a day at most, not yourself; server table hearts, kept 7 days, deleted
  with the player). Every board fetch (after each clear and when the board opens) sends since=<server time of the
  last fetch> and gets back who hearted you since, so no extra requests; those names float across the top of the
  screen right to left as cards (heartParade, two lanes, about 85-130 px a second, each card its own speed, one of
  HEART_LINES: "Moonbeam sent you a heart", "...thinks you're great!", "You really impressed ...!", "...is cheering
  you on!", "...loves your moves!", "A big hug from ...!", "...says nice going!", never the same twice in a row)
  after a clear or when the board opens. A first-ever fetch has no since, so it doesn't replay old hearts.
  At most 5 cards (PARADE_CAP, 2026-12-09, like Meowdoku): with more hearts, the first 4 get their own cards and the
  rest are one card ("Tiny Boo, Mossy Toad and Captain Puff sent you hearts, along with 5 others!"; the server sends
  gotN, the full count, beside the newest 10 names). The cards go away when the climb screen or the board closes
  (clearParade). The board test sometimes sends a crowd so the combined card shows.
  **Podium** (2026-12-10, like Meowdoku's): the board card shows the top 3 on gold, silver and bronze pedestals (2nd,
  1st, 3rd), each with name, sparks, heart button and report flag, and the list continues from #4.
  **Podium prize gift** (2026-12-12, like Meowdoku's): a waiting prize opens a full screen (prizeCard in
  13-daily-board.js): that day's top 3 on the podium (the server now sends each pending day's top), a gift to tap 3
  times (GIFT_TAPS), then the prize pops out: spirits by place (300/150/75) + 3 of every skill (BOARD_PRIZES).
  No Later button (a gift is opened when it shows; several days' prizes come one after another;
  unclaimed prizes are lost after 7 days). Collect, or ▶ Double it through the simulated ad (watchAd, which now takes an onCancel) for the same again. The
  prize is claimed on the server as the gift bursts; "Podium finish #N" counts claimed prizes (/v1/results podiums).
  The gift is a placeholder drawn in code (drawGift); Shayne will send art. Buttons stacked, ▶ Double it on top.
  Prizes come first (Board.prizeGate): the gift shows by itself on the home screen (homePrize), else at the next zone
  clear (before the clear card) or when the pause menu's Resume closes, never mid-zone. Only a prize that couldn't be claimed (no connection) waits, until the next launch or the board. After a new day it re-asks /v1/results. Try it: ?try=board&prize=1 (2, 3).
  **Board countdown** (2026-12-12, like Meowdoku's): the board card shows a ticking "Today's board ends in h:mm:ss"
  (Board.countdown, worked out from TZ on the device). The last 30 minutes (FINAL_MS) are the endgame: it turns red
  ("Final minutes!"; no pulsing, Shayne prefers just the colour), the home Daily board button shows the time left, and the climb screen shows it too.
  Try it: ?try=board&ends=20 (the day ends 20 minutes after the page opens).
  **Remove ads purchase** (2026-12-12; 12-purchases.js): one non-consumable product,
  com.shaynereedsmith.littleghostboy.noads, through @capgo/native-purchases (StoreKit 2 / Google Play Billing; no
  server). Owning it makes watchAd give every reward at once (boss tries, Double it, skills, lives; daily limits stay).
  Kept in its own key lgb-noads-v1 (never in the save/meta keys), re-checked with the store at launch (Store.init)
  and by Restore purchases in the shop. Price comes from the store. Web: "Available in the apps"; ?iap=test
  simulates buying. Store setup still to do by Shayne: create the product with that exact id in App Store Connect
  (Non-Consumable) and Google Play Console (one-time product), add the In-App Purchase capability in Xcode, and test
  with sandbox / license testers. No receipt check on a server yet (fine for a small ad-free unlock).
  **Daily boss challenge** (2026-12-12; 19-boss-daily.js, server/src/boss.js): a Daily boss button on the home
  screen (under Start; shows your best today) opens ?daily=boss. Today's boss rotates mush/thumper/blob by day
  (BOSS_ORDER) and the fight's luck is seeded from the day (grand/grnd in 02: pickups, shuffle, monster wandering,
  Mush's bombs; looks still use Math.random), so everyone gets the same fight. Golf: fewest turns to win vs par
  (BOSS_PAR 45/40/40: placeholders, tune once real scores come in); ties go to more lives left. Skills only from the
  field. First try a day is free; more tries cost the simulated ad (watchAd); adFree() (M.noAds) is the hook for a
  future no-ads purchase. Tries are kept in lgb-boss-v1 and counted when a fight starts. The server keeps each
  player's best a day (POST/GET /v1/boss); the Boss board card (Board.bossBoard) has Today / This week tabs with
  the podium and countdowns. The week (Mon–Sun, board time) totals each day against par, a missed day +10 (today
  only once played); the week's top 3 (with MIN_PLAYERS) get WEEK_PRIZES (600/400/250 spirits + 5 of every skill)
  through the gift screen (weekPending in /v1/results, POST /v1/claim {week}). BOSS_ORDER/BOSS_PAR are in both the
  game and the server: keep them matching. Try it with pretend players: ?daily=boss&try=board.
  **Characters** (2026-12-10): each player stands on the podium as a character they pick with Change character on
  the board card (Little Ghost Boy or the 7 monsters; no bosses, they're too big). Like Change name, it unlocks with
  the 7-day daily-reward streak (nameUnlocked; locked: 🔒 and an explainer card); after that, free to change. The server stores it
  (players.avatar, added by BOARD_MIGRATIONS in index.js setup; POST /v1/avatar; board rows and me carry avatar),
  and the list must match AVATARS in both server/src/board.js and 13-daily-board.js. Players who haven't picked get
  one of the 7 monsters from their player id (avatarOf), the same for everyone who sees them.
  **Climb screen** (showClimb, like Meowdoku's, 2026-12-08; podium added 2026-12-10): after any clear that moves you
  up the board (or puts you on it), a full screen shows the top-3 podium (hearts as counts, no buttons), then rows
  from #4 around your new place (5 rows, 4 on short screens); climbing into the top 3, your pedestal rises up instead; your row slides up from where you were while the
  players you passed slide down a row, the heart cards float in above the title, then Tap to continue (then any
  other scene, then the clear card). It replaces the rank cheer scene (sceneForClear gets no rank then).
- **Tips:** 16 contextual tips (10-tips.js), each shown a limited number of times (TIPS[id].max), at
  most 2 per try at a zone, never the same one twice in a zone, and a repeat only 5+ zones after the last showing
  (M.tipAt). A tip pauses the game: the board
  dims except what it's about (TIP_FOCUS: tiles and monsters, plus the hero), skill buttons it suggests pulse (tapping
  one closes the tip and uses it), and any tap or key carries on. The card sits on the side away from the focus.
- **Sound:** synthesized effects and two music tracks: Hollow Lanterns (default) and Night House. While the nap shows,
  Snd.sleep(true) fades to Moth Lullaby (04-music-lullaby.js: a lo-fi 3/4 waltz in F at 66 bpm, music box with tape
  wobble, soft pad, sine bass, brushes, crackle; 16 bars, ~44 s loop) and back when it ends; music off stays off.
  The boss arena (S.boss) plays its own theme, Crooked Hour (04-music-boss.js, added 2026-12-07): an original track
  in E minor at 152 bpm with changing meters. Intro 2 bars 7/4 (once) → Rush 8 bars alternating 11/8 and 7/8, played
  twice (the second time an octave up with a harmony) → Glitch 4 bars 5/4 (stutters, falling "error" notes) → Depths
  8 bars 6/4 half time (sub bass, pad, low singing line, bells) → Climb 3/4 3/4 5/8 5/8 → snare roll 2 bars 4/4 →
  7/8 fill → back to Rush (~64 s loop). Made for the feel Shayne asked for (like Disasterpeace's "Jump Error": odd
  meters, intensity against deep melodies) with nothing taken from it. About 3 dB louder than Lanterns.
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
  Its shuffle (wander(), shared with the Wanderer) turns around when a monster blocks every way forward (a still
  Skelerbell used to leave it stuck).
- **Shifter** (shifter): ignores you. Walks to a spot 5–12 steps away and in one move opens a wall/gap next to it and
  closes an open tile next to it; never closes the hero, a monster, an item, a start or home tile; keeps the maze in
  one piece; a spark on the closed tile moves to the opening; reroutes every turn, re-picks if blocked 2 turns or the
  path grows past 16. Its target tiles are marked in teal. Art: shifter.aseprite (Windego layout).
- **Lurker** (lurker): moves only every other turn but never gives up. The Wanderer and Ambusher no longer appear.
  New monsters must do something substantially different (like the Thumper or Shifter).

- **Fleshworm (worm):** 3 tiles long to start (head + e.body); each monster its head eats adds a segment ("+1",
  the old tail stays put), up to WORM_MAX 8; knocked out or reset after a catch, it's 3 again. Crawls one tile every
  turn, never chases. Follows tunnels, picks a
  way at junctions (straight 60%), digs at a dead end (forward, or sideways if forward is the outer wall, which it
  never digs). Its next tile is decided a turn ahead (e.next) and shown red; a chevron on its head shows its heading
  until the sprite's head does. The head eats whatever is on that tile (monsters, other worms, Little Ghost Boy
  unless vanished); the body is a moving wall for him and for monsters (he can float through it while vanished and
  pops out to the nearest free tile if Vanish ends inside it). Knocked out by a Skelerbell charge or Thumper slam
  through any part, a Boo blast reaching any part, a Slash (swing into it with Slash ready), or a monster coming back
  to life on it; when it comes back to life, everything on its three tiles is knocked out. The orb doesn't scare it.
  Rules in 07-worm.js. Art: fleshworm.aseprite (3 frames: head down, head right (flipped for left), body; the
  body frame is also the head facing up and the tail for now), drawn by drawFleshworm in 16; each segment bobs a
  pixel a beat behind the one ahead. The placeholder (drawWormSeg/drawWormHead + arrow) is only a fallback. The whole worm gets one
  1-pixel outline (withOutline in 16: parts drawn on a layer, its silhouette stamped 1 px each way underneath), so the
  parts read as connected; Shayne's sprite should be drawn without its own outline. The braided mazes have few dead
  ends, so it digs mostly where Shifters have made them.

- **New monster card** (introBody in 12): each new monster big and centred at a fixed 4x (3x with three or more)
  on a soft glow, its name, then INFO's short line (keep those to a line or two); several at once stack as rows.

- **Slyclops (slyclops):** chases like a Windego, but anything that would knock him out (Skelerbell charge, Thumper
  slam, Boo blast, a Fleshworm's head, a Slash) makes him vanish instead for SLY_GONE (3) turns: he shows see-through
  where he stands (no hit effect, hit sound or shake) and nothing can touch him. He fades back in at the same spot
  (a turn late if it's occupied; no respawn bolt) and is dazed for a turn (stars over his head): he stands still and
  can be knocked out like anyone. During the orb he turns white and is eaten like the others. Every attack goes through
  knockOut() in 07-slyclops.js, which checks his dodge. Art: slyclops.aseprite (2 frames a direction: down, side, up; SHEET_FPD in 02 rocks between them).

- **Wall shapes:** 47 possible; the maze generator only makes the 33 in TILE_CAT, but Shifters and Fleshworms can make
  the other 14, which get stitched from quarters of other tiles (quadSource) unless the sheet draws them. The 8 common
  ones ("a corner turn with a straight wall opposite") are TEE_TILES in 02: a sheet with tees:true (Noclip Zero so far)
  draws them in the block otherwise used for decorations (cols 4-7, rows 2-3), so it gets no big/tall trees or
  clearings. Deep Woods and Frosty still need them (Deep Woods uses that block for big trees: put them elsewhere),
  and Crashing Shore and Craggy Cliffs have empty rows for these shapes. The 6 rare ones (walled on all four sides
  with 3 or 2 opposite open corners) are still stitched everywhere.

- **Respawn markers:** a knocked-out monster's home tile (all three for a Fleshworm) shows a red X with the turns left
  until it's back (drawRespawnMarks in 16); on its last turn the X pulses and the tile is a danger tile too.

- **Monsters never share a tile:** ones holding still this turn (Skelerbells, charging Blobfish, idle Thumpers and
  Lurkers, dazed Slyclopses, Fleshworms) claim their tiles before anyone moves, and after moving, any monster that
  ended up on another's tile steps back to where it started (moveEnemies).

- **Light and dark mode:** colours come from CSS variables in game.css (:root, and the dark-mode block). Highlight
  boxes (your daily board row, the clear screen's reward box), text fields and dividers use --hi, --hi-ink, --field
  and --rule, so text stays readable in both; don't hard-code light backgrounds behind var(--ink) text.

## Areas (SKINS in 02-sprites-and-areas.js; picked at random per zone, never the same twice; a new area shows up first)
- **Deep Woods** (woods), **Frosty** (frosty: snow, footprints, breath), **Noclip Zero** (noclip: backrooms-style
  wallpaper and carpet, cyan sparks; 4 carpet tiles: plain, two variations and a rare stain; two-tone wall shading with a wavy edge): 9x6 autotile format.
- **Craggy Cliffs** (cliffs): one row per shape, cloud parallax.
- **Poolroom** (poolroom, art/areas/poolroom.aseprite → assets/img/poolroom.png): laid out like Noclip Zero (tees),
  one floor tile (white tiles) with the water tile (7,0) drawn see-through (SKIN.pool.alpha) over every floor tile.
  Orange sparks. Ripples: Shayne's ripple (art/effects/ripple.aseprite → assets/img/ripple.png, 32x32, 6 frames,
  timings in SKINS.poolroom.pool.rippleMs: 50 ms x5 then 100, matching the file's frame data; updated 2026-12-07 to
  Shayne's splash version with inner droplets) plays where anyone lands, each one flipped at random horizontally and/or
  vertically (fx/fy in addRipple) (addRipple/drawRipples in 17-weather.js), under the characters, clipped to the
  open floor tiles around it so the rings never run onto walls. Next idea: a gentle wave/shimmer. Test it big with
  `?try=chaser&area=poolroom&zone=1` (?zone=N sizes a practice maze like zone N).
- **Stomper Field** (stomper, art/areas/stomper-field.aseprite → assets/img/stomper.png, added 2026-12-07): grass walls,
  grey rocky ground, yellow sparks; laid out like Poolroom (tees). Six ground tiles in groundTiles: plain (6,0) most
  often, pebbles (7,0) (7,1) (8,1) sometimes, the crater (6,1) and shiny blue stone (8,0) rarely. The lone wall post
  (0,3) is a red placeholder for a tree: Shayne wants single wall blocks to be objects (a tree here) rather than a
  wall piece, and may redo the other areas' lone posts the same way.
- **Crashing Shore** (shore): volcanic ground with its own rim plus cliff faces; every cliff face picks randomly from
  row 12; water drawn under ground so rounded corners show it; crashing wave animation under ground edges.
  Open ground surrounded on all sides (row 34, G11111111) has its own tiles since 2026-12-07 (plain col 1 half the
  time, three detail variations); before that it borrowed the nearest shape.
- Art workflow: save the .aseprite under art/, export with `python3 tools/ase2png.py <file> assets/img/<key>.png`
  (hidden layers like `autotile` are skipped, `--skip <layer>` leaves out a visible guide layer; key columns ignored), reference as `asset:img/<key>.png` in ASSETS.
  Frame timings live in the code (FX in 02, LAND_MS and DUST in 16-render.js, waves in SKINS).
- **Board size** (fit() in 15-map-tiles.js): the board fills its space. It is drawn at the next whole scale up and
  shown at the exact size that fits (pixelated; an art pixel is at most a device pixel off). tileCss is the real
  on-screen tile size.

## Saves (never break them)
localStorage `lgb-save-v1` (the current zone) and `lgb-meta-v1` (spirits, skills, hearts, heart ads today, daily
streak, clean streak, areas seen, settings). Adding a field with a safe default is fine; renaming a key or changing a
shape needs a migration. Transient effect fields are cleared on load. The daily board keeps its own keys:
`lgb-player-v1` (board id, token, name) and `lgb-board-v1` (sparks not yet posted, this device's count today).

## Phone apps (Capacitor)
android/ and ios/ wrap dist/ (app id `com.shaynereedsmith.littleghostboy`, permanent once published). The Capacitor
CLI needs Node 24+ (`npx -y node@24 node_modules/.bin/cap ...` here). Local notifications (19-notifications.js):
"hearts full" and "heart refills are back" (9 am after the ad cap); permission asked the first time hearts run out or
the ad cap is hit. GitHub Actions (.github/workflows/apps.yml) builds an Android debug APK every push (Actions → App
builds → Artifacts) and an iOS simulator build on demand. Shayne has a Mac with Xcode for real iPhone builds.
The workspace can't download the Android SDK, so Android builds happen only on GitHub.

## Comparison server (server/)
Cloudflare Worker `little-ghost-boy-api` + D1 `little-ghost-boy-db` (id in server/wrangler.jsonc). Anonymous running
tallies per zone (no ids or names). POST /v1/clear, GET /admin (dashboard), GET /admin/zones (JSON).
MIN_CLEARS 20. The daily board (board.js, endpoints listed at its top) adds players/scores/reports/hearts tables (created on
first use) with names; MIN_PLAYERS 5 and BOARD_TZ America/New_York are vars in wrangler.jsonc. Cloudflare project path `/server`; `keep_vars` keeps dashboard variables; ADMIN_KEY is a Secret.
The workspace proxy can't reach workers.dev, so Shayne checks live server behavior; test locally with
`npx -y wrangler@4 dev --local` in server/ (use a copy of wrangler.jsonc with a dummy database id).

## Illustrated scenes (Shayne's .aseprite scenes drawn layer by layer)
- **Splash scene** (title, practice and nap-test start cards) has Shayne's illustrated scene (12-splash-scene.js):
  art/scenes/splash.aseprite → `python3 tools/ase2png.py art/scenes/splash.aseprite assets/img/splash_layers.png
  --layer-rows` (rows sky, sun, clouds1, clouds2, background_rocks, background, bushes, ground, label). Drawn behind the card at a
  whole scale covering the width, placed so the path (SPLASH_FEET_Y 90) is under the animated Little Ghost Boy, who
  stays centred (SPLASH_HERO_MATCH: at the scene's pixel size, 64k px, instead of his own 6x); sky top colour fills up, ground bottom row fills down; clouds drift right (SPLASH_CLOUD_SPEED 0.4 and
  0.8), the sky's bands drift left (SPLASH_SKY_SPEED 0.2),
  and SPLASH_PETALS (22) code-drawn cherry blossom petals blow in from the right, tumbling, on their own canvas (#splash-fx) in front of him and
  the title (the words and buttons stay on top). The label layer (Shayne's title graphic) is drawn SPLASH_LABEL_TOP art px from the top on the main title
  screen only (the text title is visually hidden there; practice and tests keep text). Words and Start at the bottom
  on a dark band. Shayne is still deciding what to change.
- **Nap scene** (art/scenes/nap.aseprite → `python3 tools/ase2png.py art/scenes/nap.aseprite
  assets/img/nap_layers.png --layer-rows`: one 112x120 row per layer, hidden ones included, in NAP_LAYERS order
  sky, moon, clouds_far, clouds_close, ground_far, ground, mushroom, lgb, cape; a missing last layer is skipped). 12-nap.js draws it layer by layer
  at a whole scale covering the width: Little Ghost Boy in the middle of the panel (nudged up if the bottom block
  needs room), the ground's colour below the art, sky bands at the top, twinkling code stars, moon at its distance
  from the top with "Nap time" centred level with it, clouds scrolling and wrapping (NAP_CLOUD_SPEED far 0.5, close 1 art px/s;
  draw them tileable; the canvas is at device resolution so they glide in sub-art-pixel steps), NAP_FIREFLIES (8)
  code fireflies drifting and blinking over the hill, NAP_LGB_DX nudges him (0: the art has him where Shayne wants),
  NAP_WAKE_FLIP mirrors the wake-up stand and slash (on, Shayne is trying it; lgbCutX(canvas, flipped) mirrors the cut). Under him, on a dark fading band: the line, timer, heart-ad button and a grey banner-ad
  stand-in (NAP_AD_PREVIEW, a layout preview only). Poking him (napTap) shakes him and takes NAP_TAP_MS (1 s) off
  the heart timer with a floating "−1s" and a timer bump; any heart arriving while the nap shows (poked down, run
  out on its own, or from the ad; with a card open, once it closes) wakes him (napWake): he stands up with the big
  idle (cape flap), plays the victory slash and the cyan cut, then respawn() straight back into the game (also
  when the last fraction of a second runs out between taps: napTapped).
  Test it with ?try=nap: a practice zone whose nap starts with 20 s left (napTest keeps the real hearts and blocks
  saveMeta until the nap ends). Shayne is
  still adding art and animation to it.


## Open tasks
- Shayne is drawing more Little Ghost Boy animations (64x64 frames like lgb-big, tags idle + victory): three
  celebration animations for the "well done" scene, cycled between (Meowdoku-style "Brilliant" moments); maybe
  Fleshworm tail or crawl frames.
- Waiting on Shayne's decisions (each is one switch or number):
  - NAP_WAKE_FLIP: keep the mirrored wake-up slash on the nap screen, use it everywhere, or drop it.
  - NAP_AD_PREVIEW: the grey banner stand-in on the nap screen is visible to playtesters; turn it off when decided.
  - NAP_TAP_MS: 1 s per poke (1,800 pokes for a heart); tune against the heart ad.
  - Splash petals sit in front of the title graphic too; could go behind the title but stay in front of him.
  - Splash on the smallest phones: the sun sits under the title, and the bottom of "BOY" touches his head.
  - Poolroom: water alpha 0.55; maybe a ripple trail along a Skelerbell charge; a gentle shimmer or wave next.
- **Bosses (first rough test built, 2026-12-07).** Shayne's direction: an open arena with obstacles, enemies and
  attacks, shaped differently per boss; bosses have phases with patterns you can learn; damage comes only from skills
  (Slash, Boo blast), defence from Vanish and dodging; skills appear as pickups at random spots on the arena; some
  bosses move, some stay put (to be decided in testing). Later: a separate boss mode from the main menu with a
  leaderboard and rewards (earlier pitch: weekly Boss Arena, damage board, tickets).
  Built so far, test link only (19-boss.js, `?boss=thumper` / `?boss=blob`, also `&area=<key>`): an 11x15 arena with
  4 pillars, the boss 2x2 using Shayne's Thumper or Blobfish art at double size as a placeholder, 3 hits for the hero
  (BOSS_LIFE; hearts row shows them), boss health in the progress bar, its own skill counts (the real save is never
  touched: bossTest blocks saveMeta). Pickups: a Slash and a Boo blast at the start, then one every 4 turns up to 2
  on the floor (BOSS_PICKUPS). Carry cap (2026-12-08, BOSS_CARRY = 1): at most one of each skill in a fight, so skills can't be banked in
  phase 1 (Shayne found banking plus Vanish and Slash made fights a sure win); a pickup he can't carry yet stays on the
  floor drawn faded, stepping on it says so, new pickups prefer kinds he isn't holding, and the title mentions it.
  Shayne may want a clearer indicator later (in the fight, or on the boss window planned for the main menu). Damage (BOSS_DMG): Slash 3 (swing into the boss; costs the turn), Boo blast 5 (boss
  within 2 tiles); double while stunned. Every attack is marked orange a turn ahead and bossFair() always leaves one
  safe step; attacks also knock out minions. Phases at 2/3 (banner, two Windegos from the far corners) and 1/3
  (angry, red). **Big Thumper** (still, 30 hp): cycles cross (its rows and columns), X on the hero, ring (tiles
  touching it), rain (random tiles), with rest turns as the window to Slash; later phases combine them. **Big
  Blobfish** (moving, 24 hp): shuffles toward you (every other turn; every turn when angry); lined up 2+ tiles away
  it marks a 2-wide lane and charges to the wall or pillar, then is stunned 2 turns (1 when angry); next to you it
  slams the ring around it. **Mush** (2026-12-08, Shayne's first real boss, `?boss=mush`, now the default for ?boss;
  art/bosses/mush-boss.aseprite → assets/img/mush.png, one 32x48 frame: a 2x2 body with the cap a tile higher;
  Shayne will animate the directions): Stomper Field arena, 30 hp, hurts to touch (walking into him, or him stepping
  onto you, which also pushes you aside) except while knocked out (KO: 2 turns, stars, squashed, double damage).
  Walks with a real path search around pillars. Marked attacks show a countdown on each tile (orange at 2, red at 1).
  Phase 1: 3 steps, then a 2x2 block on you that lands after 2 turns, then KO. Phase 2: one Windego steps out beside
  him; 3 steps, then the ring around him (lands next turn), then KO. Phase 3 (red): a second Windego; 3 steps, then 3
  blocks on you one a turn, then a 2-turn rest (not a KO); being next to him sets off the ring at once, then KO.
  Code: mushTurn/mushStep/mushPhaseStart/mushDraw in 19-boss.js. Next: Shayne plays both and says what feels right (moving vs still, damage numbers,
  pickup rate, patterns); then boss art, more patterns, and the menu entry and board.
- Shayne to check the live daily board and /admin after the deploy (the workspace can't reach workers.dev), and
  try a spotlight tip and the clear screen on a phone.
- Shayne to check the Thumper's look in play (`?try=thumper`); maybe a slam frame or listening frame later.
- Decide whether to cut the Lurker (51 for now); the Wanderer and Ambusher no longer appear.
- Store release: real ads (AdMob) and purchases (RevenueCat or native), app icon and launch screen, store pages,
  privacy policy (ads + kids, so have a lawyer look), real-device testing of notifications.
- Possible: cap Shifters per zone if late swarms feel too chaotic; Shifter animation could loop 1-2-3 at 100 ms
  (its file timing) instead of the shared ping-pong; Frosty decorations.
- Earlier art notes: volcanic sheet rows 13–55 partly unused (cliff faces now all from row 12).
