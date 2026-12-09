// Builds dist/index.html: one self-contained file (CSS, JS and every asset inlined).
// That single file is what the playtest site serves and what gets published to the prototype link.
//
//   node tools/build.mjs          build once
//   node tools/build.mjs --watch  rebuild whenever src/ or assets/ change
//
// How it fits together:
//   src/index.html     page markup; /*@CSS*/ and /*@JS*/ mark where styles and code go
//   src/css/*.css      concatenated in file-name order
//   src/js/*.js        concatenated in file-name order into ONE classic <script>. 01-setup.js opens the
//                      game's wrapper function and 20-start.js closes it, so every file shares one scope
//   asset:path         (in HTML, CSS or JS) becomes a data: URI of assets/path
//   asset64:path       (in JS) becomes the raw base64 of assets/path
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, watch, cpSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { execSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };

const read = p => readFileSync(join(ROOT, p), 'utf8');
const concatDir = dir => existsSync(join(ROOT, dir))
  ? readdirSync(join(ROOT, dir)).filter(f => !f.startsWith('.')).sort().map(f => read(join(dir, f))).join('')
  : '';

function inlineAssets(text) {
  return text.replace(/asset(64)?:([A-Za-z0-9_\-./]+)/g, (_, raw, path) => {
    const b64 = readFileSync(join(ROOT, 'assets', path)).toString('base64');
    if (raw) return b64;
    const mime = MIME[extname(path).toLowerCase()];
    if (!mime) throw new Error(`Unknown asset type: ${path}`);
    return `data:${mime};base64,${b64}`;
  });
}

// "032e3ed, Dec 2 04:20 UTC": which commit this is and when it was built, shown on the title screen
function buildLabel() {
  let sha = (process.env.WORKERS_CI_COMMIT_SHA || '').slice(0, 7);
  if (!sha) { try { sha = execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { sha = 'local'; } }
  const d = new Date();
  const when = d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
  return `${sha}, ${when} UTC`;
}

function build() {
  const t0 = Date.now();
  const js = concatDir('src/js').replace('__BUILD__', buildLabel());
  new Script(js, { filename: 'src/js (joined)' });   // syntax check: a typo fails the build instead of breaking the game
  const html = inlineAssets(read('src/index.html'))
    .replace('/*@CSS*/', () => inlineAssets(concatDir('src/css')))
    .replace('/*@JS*/', () => inlineAssets(js));
  mkdirSync(join(ROOT, 'dist'), { recursive: true });
  writeFileSync(join(ROOT, 'dist/index.html'), html);
  // the landing page (site/, plain static files) is published beside the game, at /site/ on the playtest site
  cpSync(join(ROOT, 'site'), join(ROOT, 'dist/site'), { recursive: true });
  console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB  (${Date.now() - t0} ms)`);
}

build();
if (process.argv.includes('--watch')) {
  let timer = null;
  for (const dir of ['src', 'assets']) {
    watch(join(ROOT, dir), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 100);
    });
  }
  console.log('Watching src/ and assets/ ...');
}
