"""Check successive Pages-style deployments on an isolated loopback origin."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import threading
from playwright.sync_api import TimeoutError, sync_playwright
from play_mobile import ROOT, GLES, tap, back, visit, state, until

FILES = ['index.html', 'sw.js', 'frontiers.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']
PREVIOUS_BUILD = os.getenv('POCKET_PREVIOUS_BUILD','22ecacb')


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def run():
    with tempfile.TemporaryDirectory(prefix='pocket-release-') as folder, sync_playwright() as pw:
        root = Path(folder)
        deploy = root / 'RANCHER-FRONTIERS'
        deploy.mkdir()
        for name in FILES:
            (deploy / name).write_bytes(subprocess.check_output(['git', 'show', f'{PREVIOUS_BUILD}:{name}'], cwd=ROOT))
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=folder))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/RANCHER-FRONTIERS/'
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'), args=GLES)
        ctx = browser.new_context(viewport={'width':390,'height':664},has_touch=True,is_mobile=True)
        page = ctx.new_page()
        page.goto(url)
        until(page, lambda: page.evaluate('!!navigator.serviceWorker.controller'))
        tap(page, 'Begin journey')
        tap(page, 'Adopt partner')
        tap(page, 'Ladle the kelp broth'); tap(page,'Begin the week')
        tap(page, '^Train')
        tap(page, 'Capstan pull'); tap(page, 'Train · 1 week'); tap(page, 'Begin week 2')
        tap(page, 'Adventure'); visit(page, 'ship')
        tap(page,'Cast off')
        tap(page,'Land at Brinewake'); tap(page,'Step ashore')
        original = state(page)

        # An update downloaded on the old client must leave its outing in progress.
        for name in FILES:
            shutil.copyfile(ROOT / name, deploy / name)
        page.evaluate('async()=>await (await navigator.serviceWorker.ready).update()')
        until(page, lambda: page.evaluate('async()=>!!(await navigator.serviceWorker.ready).waiting'))
        assert state(page) == original
        page.close()
        page = ctx.new_page()
        page.goto(url)
        tap(page, 'Continue journey')
        migrated = state(page)
        def retained(previous, current):
            if isinstance(previous, dict):
                return all(k in current and retained(v, current[k]) for k,v in previous.items())
            return current == previous
        assert migrated["version"]==4 and original["version"] in (3,4)
        assert retained({k:v for k,v in original.items() if k not in {"version","inventory"}},migrated)
        assert migrated["inventory"]==original["inventory"]
        assert migrated["trip"]["pack"]==original["trip"]["pack"]
        assert migrated['trip']['life']==page.evaluate('Career.maxLife(App.state.mon)')
        assert page.evaluate("App.mode==='coast'")

        # Model a subsequent build with a distinguishable HTML and worker identity.
        html = (deploy/'index.html').read_bytes()
        newer = html.replace(b'</head>',b'<meta name="test-release" content="next"></head>')
        old_worker = (deploy/'sw.js').read_text()
        worker = old_worker.replace(sha256(html).hexdigest(),sha256(newer).hexdigest())
        assert worker != old_worker
        worker = worker.replace("const name=prefix+'", "const name=prefix+'test-next-")
        (deploy/'sw.js').write_text(worker)
        page.evaluate("""async()=>{
          const r=await navigator.serviceWorker.ready;
          r.addEventListener('updatefound',()=>{window.testCandidate=r.installing},{once:true});
          await r.update();
        }""")
        until(page, lambda: page.evaluate("window.testCandidate?.state==='redundant'"))
        assert state(page)==migrated
        assert not page.evaluate("async()=>!!(await navigator.serviceWorker.ready).waiting")
        # Chrome will not retry an identical failed script until the next update check.
        (deploy/'sw.js').write_text(worker+'\n// Release fully staged.\n')
        (deploy/'index.html').write_bytes(newer)
        page.locator('#menu').tap();tap(page,'Controls & sound')
        until(page, lambda: page.evaluate("!document.querySelector('#pocket-check').hidden || !document.querySelector('#pocket-update').hidden"))
        if page.locator('#pocket-check').is_visible():
            try:
                page.locator('#pocket-check').tap(timeout=1500)
            except TimeoutError:
                # The automatic check can install the update before this tap lands.
                assert page.locator('#pocket-update').is_visible()
        until(page, lambda: page.evaluate('async()=>!!(await navigator.serviceWorker.ready).waiting'))
        until(page, lambda: page.evaluate("!document.querySelector('#pocket-update').hidden"))
        assert page.locator('#pocket-update').is_disabled()
        back(page);visit(page,'return');tap(page,'Finish expedition');tap(page,'Begin week 3')
        saved = state(page)
        tap(page,'Journal');tap(page,'Controls & sound')
        page.locator('#pocket-update').tap()
        page.wait_for_selector('meta[name=test-release]',state='attached')
        tap(page,'Continue journey')
        assert state(page)==saved
        ctx.set_offline(True)
        response=page.reload()
        assert response.from_service_worker
        tap(page,'Continue journey')
        assert state(page)==saved
        browser.close();server.shutdown();server.server_close()
        print(f'Passed {PREVIOUS_BUILD} field save and pack migration, mixed release rejection, outing deferral, explicit restart and offline resume.')


if __name__=='__main__':
    run()
