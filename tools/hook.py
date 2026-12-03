"""Test harness: run game code against the real build. The game lives inside one wrapper function, so its
internals (S, M, makeZone, moveEnemies, ...) aren't reachable from outside; this copies dist/index.html with a
window.__t(js) hook injected just before the wrapper closes, so a Playwright page can eval code in the game's scope.

  python3 tools/hook.py /tmp/x.html            then in Playwright:  pg.goto('file:///tmp/x.html?try=shifter')
  pg.evaluate("__t(`closeOverlay();cinematic=false;S=makeZone(25);moveEnemies(true);S.enemies.map(e=>e.type)`)")

Handy URL options: ?try=<monster type> (practice), ?area=<area key> (force an area)."""
import sys,os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(root+'/dist/index.html').read();i=src.rfind('})();')
open(sys.argv[1],'w').write(src[:i]+"window.__t=(js)=>eval(js);\n"+src[i:])
print('wrote',sys.argv[1])
