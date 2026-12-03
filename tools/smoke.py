"""Quick check that the build plays: opens dist/index.html at phone size, taps through the opening screens,
walks around randomly, tries Slash, then prints the zone, the status line and any page errors.
Usage: python3 tools/smoke.py [screenshot.png]   (needs Python Playwright; Chromium is preinstalled in Claude's workspace)"""
import random,sys,os
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
shot=sys.argv[1] if len(sys.argv)>1 else None
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True);errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+root+'/dist/index.html');pg.wait_for_timeout(600)
    for _ in range(4):
        if pg.is_visible('#overlay.open'):pg.click('#ov-actions button');pg.wait_for_timeout(400)
    pg.wait_for_timeout(3500)
    for i in range(40):
        if pg.is_visible('#overlay.open'):pg.click('#ov-actions button');pg.wait_for_timeout(1500);continue
        pg.keyboard.press(random.choice(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']));pg.wait_for_timeout(180)
    pg.keyboard.press('1');pg.wait_for_timeout(100)
    for k in ['ArrowUp','ArrowLeft','ArrowRight','ArrowDown']:pg.keyboard.press(k);pg.wait_for_timeout(250)
    if shot:pg.screenshot(path=shot)
    print('zone',pg.inner_text('#zone'),'|',pg.inner_text('#status'),'| errors',errs);b.close()
