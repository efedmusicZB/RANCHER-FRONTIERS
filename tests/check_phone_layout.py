"""Inspect small portrait, short landscape and an emulated display cutout."""
import json
import os
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright

from play_mobile import ROOT,EVIDENCE,GLES,https_host,assert_targets,tap,bench,back,until


def main():
    with tempfile.TemporaryDirectory(prefix='windlass-layout-') as folder,sync_playwright() as pw:
        server,fingerprint=https_host(Path(folder))
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=[*GLES,'--ignore-certificate-errors-spki-list='+fingerprint])
        try:
            context=browser.new_context(viewport={'width':320,'height':568},has_touch=True,is_mobile=True,device_scale_factor=2)
            page=context.new_page();page.goto('https://127.0.0.1:'+str(server.server_port)+'/')
            cdp=context.new_cdp_session(page)
            manifest=cdp.send('Page.getAppManifest')
            assert not manifest['errors'],manifest['errors']
            meta=json.loads(manifest['data'])
            assert meta['display']=='standalone' and {i['sizes'] for i in meta['icons']}=={'192x192','512x512'}
            tap(page,'Sandbox');tap(page,'Explore the sandbox')
            assert_targets(page,'.world-foot button,#travel-menu')
            page.locator('#travel-menu').tap();tap(page,'Controls & sound')
            assert page.locator('#pane').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            back(page)
            page.locator('#travel-menu').tap();tap(page,'Sandbox bench');tap(page,'Face selected opponent')
            assert_targets(page,'.bt-hand button,.bt-walk button,.bt-menu')
            page.set_viewport_size({'width':667,'height':320})
            until(page,lambda:page.locator('#pane-title').inner_text()=='Take a breath')
            tap(page,'Resume duel')
            cdp.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':4,'left':34,'right':21,'bottom':13}})
            page.wait_for_timeout(200)
            assert_targets(page,'.bt-hand button,.bt-walk button,.bt-menu')
            bounds=page.evaluate("""()=>{const l=document.querySelector('.bt-walk').getBoundingClientRect(),r=document.querySelector('.bt-hand').getBoundingClientRect();return [l.left,innerWidth-r.right,innerHeight-r.bottom]}""")
            assert all(a>=b for a,b in zip(bounds,[34,21,13])),bounds
            page.locator('.bt-menu').tap();tap(page,'Call partner back');back(page)
            page.set_viewport_size({'width':851,'height':393})
            cdp.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':0,'left':0,'right':0,'bottom':0}})
            page.wait_for_timeout(1000)
            rate=bench(page)
            out={'engine':'Chromium '+browser.version,'viewports':[[320,568],[667,320],[851,393]],
                'cutout_css_clearance':bounds,'min_target_css_pixels':44,'manifest':meta['display'],
                'ranch_balanced_renderer':'ANGLE SwiftShader, one tab','ranch_sample':rate}
            (EVIDENCE/'mobile-layout.json').write_text(json.dumps(out,indent=2)+'\n')
            print(out)
        finally:
            browser.close();server.shutdown();server.server_close()


if __name__=='__main__':main()
