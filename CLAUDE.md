# Notes for Claude

- Read README.md and docs/HANDOFF.md first. Keep docs/HANDOFF.md current: when a session changes a feature, rule,
  link, workflow or open task, update it (and its date) in the same push, so a new chat can pick up where this one left off.
- Workflow: Shayne describes changes or uploads art (usually .aseprite); Claude edits src/ or assets/, runs `npm run build`,
  checks phone-size screenshots of dist/index.html, commits and pushes, and publishes dist/index.html to the prototype link
  https://claude.ai/artifact/G7jEPYwBQ9aukJPAfNiBya. Speed and ease of development come first.
- Every push to `main` deploys the playtest site https://little-ghost-boy.shaynereedsmith-9f5.workers.dev. Keep `main` playable.
  After pushing, `gh api repos/shaynereedsmith/little-ghost-boy/commits/<sha>/check-runs` should show "Workers Builds".
- All src/js files are joined into one classic script inside one wrapper function (opened in 01-setup.js, closed in
  20-start.js), so they share one scope and file-name order matters.
- New art: save the original under art/, export it with `python3 tools/ase2png.py <file> assets/img/<key>.png`, and reference
  it as `asset:img/<key>.png` in ASSETS. Hidden layers (autotile guides) are skipped; row-sheet key columns are ignored by the game.
- Never change the `lgb-save-v1` or `lgb-meta-v1` localStorage keys, or the shape of what they store, without a migration:
  playtesters' saves depend on them.
- Keep the page phone-shaped and self-contained (no network requests apart from Google Fonts and the anonymous
  comparison server in server/, called only when `API_URL` is set; the game must work fully offline).
- Difficulty is tuned so a young player can comfortably clear the first several stages; keep set 1 gentle.
- The game also ships as iPhone/Android apps via Capacitor (android/, ios/, see README). Keep the game working with no
  native plugins (the web build), and run `npx cap sync` (Node 24+) after adding plugins.
