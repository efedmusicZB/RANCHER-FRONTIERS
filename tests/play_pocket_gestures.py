"""Exercise real Chromium touch events on the release HTML and its scrolling sheet."""
import os
import shutil
from playwright.sync_api import sync_playwright
from play_mobile import ROOT,GLES,tap,until

def run():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=GLES)
        context=browser.new_context(viewport={'width':390,'height':664},is_mobile=True,has_touch=True,offline=True)
        page=context.new_page()
        page.route('http://localhost/game',lambda r:r.fulfill(content_type='text/html',body=(ROOT/'RANCHER_FRONTIERS.html').read_bytes()))
        page.goto('http://localhost/game')
        tap(page,'Sandbox');tap(page,'Explore the sandbox')
        cdp=context.new_cdp_session(page)
        def event(kind,*points):
            cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(points)]})
        x,y=page.evaluate("""()=>{for(let y=180;y<innerHeight-90;y+=15)for(let x=45;x<innerWidth-50;x+=15){
          if(document.elementFromPoint(x,y)?.id==='world' && document.elementFromPoint(x+25,y)?.id==='world' && World.groundAt(x,y)&&!World.siteAt(x,y))return [x,y]
        }}""")
        pos=page.evaluate("World.position()")
        event('touchStart',(x,y));page.wait_for_timeout(760);event('touchEnd')
        event('touchStart',(x,y),(x+25,y));event('touchMove',(x-15,y),(x+40,y));event('touchCancel')
        page.wait_for_timeout(300)
        assert page.evaluate('World.position()')==pos
        assert page.evaluate('!World.destination()&&visualViewport.scale===1')
        page.set_viewport_size({'width':844,'height':390})
        page.locator('#route').tap()
        sheet=page.locator('.pane-sheet')
        assert sheet.evaluate('e=>e.scrollHeight>e.clientHeight'), 'Expected a scrollable landscape desk'
        back=page.locator('.close-pane')
        before=back.bounding_box();rect=sheet.bounding_box()
        px=rect['x']+rect['width']*.6
        start=rect['y']+rect['height']*.82
        event('touchStart',(px,start))
        for step in range(1,7):
            event('touchMove',(px,start-step*rect['height']*.1))
        event('touchEnd')
        until(page,lambda:sheet.evaluate('e=>e.scrollTop>20'))
        assert abs(before['y']-back.bounding_box()['y'])<1
        assert back.bounding_box()['height']>=44
        back.tap();assert page.locator('#pane-wrap').is_hidden()
        print('PASS: long press, cancelled pinch, viewport scale, real landscape menu swipe and fixed Back')
        browser.close()

if __name__=='__main__':run()
