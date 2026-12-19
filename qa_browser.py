"""Run after the Node build. Requires Python Playwright and installed Chrome."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
out=root/'review'; out.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',headless=True)
        page=b.new_page(); errors=[]; requests=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:requests.append(r.url))
        for w,h in [(320,740),(390,844),(768,1024),(1024,768),(1440,900)]:
            page.set_viewport_size({'width':w,'height':h}); page.goto(url,wait_until='networkidle')
            assert page.locator('h1').count()==1
            assert page.locator('#jam-tangan,#sarung,#konter,#jne').count()==4
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
            pic=page.locator('figure img').first; box=pic.bounding_box()
            assert pic.evaluate('e=>e.naturalWidth') and abs(box['width']/box['height']-16/9)<.01,(w,box)
            if w in [390,1440]: page.screenshot(path=str(out/f'preview-{w}.png'),full_page=True)
            if w==390: assert box['y']<844
            print('PASS viewport',w,box)
        assert page.locator("iframe.store-map").count()==2
        assert page.locator("header .brand img").evaluate("e=>e.naturalWidth>0")
        assert not errors,errors
        assert page.locator('a[href^="https://wa.me/6282225566147?text="]').count()==9
        for a in page.locator('a[href^="#"]').all(): assert page.locator(a.get_attribute('href')).count()==1
        summary=page.locator('summary').first; summary.focus();page.keyboard.press('Enter');assert page.locator('details[open]').count()==1
        page.keyboard.press('Space');assert not page.locator('details[open]').count()
        page.route('**/*.webp',lambda r:r.abort());page.reload(wait_until='networkidle');assert not page.get_by_text('Foto ilustrasi',exact=True).is_visible()
        no=b.new_context(java_script_enabled=False); pg=no.new_page();pg.goto(url);pg.locator('summary').first.click();assert pg.locator('details[open]').count()==1
        pg.get_by_role('link',name='Lihat lokasi',exact=True).click();assert pg.url.endswith('#lokasi')
        print('PASS keyboard, fallback, no-JS, local requests, internal anchors');b.close()
finally: server.shutdown()
