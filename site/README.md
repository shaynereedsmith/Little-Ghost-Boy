# Little Ghost Boy landing page

The public page that shared links point to. Plain static files, no build step: `index.html`, `privacy.html`, `terms.html` and `img/`.

- Live for now beside the playtest, at https://little-ghost-boy.shaynereedsmith-9f5.workers.dev/site/ (the build
  copies `site/` into `dist/site/`). The game's Share button links there (`SHARE_URL` in src/js/12-share.js).
- Final home: https://bithead.io/s/little-ghost-boy/ (BitHead). `python3 tools/site_package.py` makes the upload
  zip with the preview-card links (og:url, og:image) pointing there. Once it's live, switch `SHARE_URL` to it.
- Buttons: one "Play now" to the playtest until the store links exist; then fill in `LINKS.ios` / `LINKS.android`
  near the top of index.html and it shows a button per store (the visitor's own platform first).
- Art: `img/splash.png` is the game's splash (art/scenes/splash.aseprite layers) with Little Ghost Boy on the path;
  `img/band.png` is the same hills without the title, sun or hero, next to its mirror image, so it repeats on wide
  screens. `img/og.png` (1200x630) is the preview card chats show. `img/m-*.png` are the monsters' first frames,
  `img/shot-*.jpg` gameplay screenshots (390x844 at 2x) taken from the built game, `img/icon-*.png` his face.
