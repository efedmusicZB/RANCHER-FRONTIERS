"""Exercise the game in WebKitGTK's native renderer at a 390 × 664 CSS viewport.

Requires WebKitWebDriver, WebKitGTK MiniBrowser and a display. On a Debian
desktop install webkit2gtk-driver or set WEBKIT_DRIVER and WEBKIT_BROWSER.
The same-origin frame sets phone-sized content independently of GTK window trim.
"""
from functools import partial
import hashlib
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import threading
import time
from urllib import request,error

ROOT=Path(__file__).resolve().parents[1]
EVIDENCE=ROOT/'evidence'


class Layout(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
    def do_GET(self):
        if self.path!='/viewport':return super().do_GET()
        data=b'<!doctype html><html><head><title>Phone viewport test</title></head><body style="margin:0"><iframe title="Game" style="display:block;border:0;width:390px;height:664px" src="./index.html"></iframe></body></html>'
        self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)


def run():
    driver=os.getenv('WEBKIT_DRIVER') or shutil.which('WebKitWebDriver')
    browser=os.getenv('WEBKIT_BROWSER') or str(next(Path('/usr/lib').glob('*/webkit2gtk-4.1/MiniBrowser')))
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Layout,directory=str(ROOT/'mobile')))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with socket.socket() as alloc:
        alloc.bind(('127.0.0.1',0));port=alloc.getsockname()[1]
    url='http://127.0.0.1:'+str(port)+'/'
    def call(method,path,data=None):
        args=json.dumps(data).encode() if data is not None else None
        req=request.Request(url+path,method=method,data=args,headers={'Content-Type':'application/json'})
        try:
            with request.urlopen(req,timeout=25) as r:return json.load(r)['value']
        except error.HTTPError as e:raise RuntimeError(e.read().decode()) from e
    with tempfile.TemporaryDirectory(prefix='rancher-webkit-') as folder:
        env=dict(os.environ,XDG_CACHE_HOME=folder,XDG_DATA_HOME=folder,XDG_CONFIG_HOME=folder)
        process=subprocess.Popen([driver,'--port='+str(port),'--host=local'],env=env)
        try:
            time.sleep(.45)
            session=call('POST','session',{'capabilities':{'alwaysMatch':{'browserName':'MiniBrowser','webkitgtk:browserOptions':{'binary':browser,'args':['--automation']}}}})
            path='session/'+session['sessionId']+'/'
            post=lambda cmd,args:call('POST',path+cmd,args)
            js=lambda script,*args:post('execute/sync',{'script':script,'args':list(args)})
            def wait(script):
                end=time.monotonic()+35
                while time.monotonic()<end:
                    result=js(script)
                    if result:return result
                    time.sleep(.075)
                raise RuntimeError('Timed out '+script+' at '+str(js("return document.querySelector('#pane-title')?.textContent")))
            def game_frame():
                post('frame',{'id':0})
                wait("return window.App?.mode==='title'")
            post('window/rect',{'width':910,'height':760})
            post('url',{'url':'http://127.0.0.1:'+str(server.server_port)+'/viewport'})
            game_frame()
            assert js('return [innerWidth,innerHeight]')==[390,664]
            touch=True
            def tap(selector=None,label=None):
                nonlocal touch
                pos=js("""const [selector,label]=arguments;
                const root=!document.querySelector('#pane-wrap').hidden?document.querySelector('#pane'):document;
                const el=selector?document.querySelector(selector):[...root.querySelectorAll('button')].find(e=>e.getClientRects().length&&e.textContent.toLowerCase().includes(label.toLowerCase()));
                if(!el)throw Error(label||selector);
                el.scrollIntoView({block:'nearest',inline:'nearest'});
                const r=el.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];""",selector,label)
                def send(kind):
                    post('actions',{'actions':[{'type':'pointer','id':'phone-'+kind,'parameters':{'pointerType':kind},'actions':[
                        {'type':'pointerMove','duration':0,'x':pos[0],'y':pos[1]},
                        {'type':'pointerDown','button':0},{'type':'pause','duration':45},{'type':'pointerUp','button':0}]}]})
                if touch:
                    try:send('touch');return
                    except RuntimeError as exc:
                        if not any(k in str(exc).lower() for k in ['support','pointer','implement']):raise
                        touch=False
                        js("window.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch'}))")
                send('mouse')
            def back():
                for _ in range(6):
                    if js("return document.querySelector('#pane-wrap').hidden"):return
                    tap('.close-pane')
                raise AssertionError('Back control failed')
            def visit(site):
                tap('#route');tap('[data-route="'+site+'"]');wait("return !document.querySelector('#pane-wrap').hidden")
            tap(label='Begin journey')
            wait("return document.querySelector('#inscription')")
            if not js("return document.documentElement.classList.contains('touch-ui')"):
                touch=False;js("window.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch'}))")
            tap(label='Adopt partner');tap(label='Ladle the kelp broth');tap(label='Begin the week')
            tap('[data-route="training"]');tap(label='Capstan pull');tap(label='Train · 1 week');tap(label='Begin week 2')
            assert js('return App.state.week')==2
            tap(label='Adventure');visit('ship');tap(label='Cast off')
            helm=js("return document.querySelector('#voyage-host').dataset.renderer")
            assert helm in ('webgl','chart')
            tap(label='Land at Brinewake');tap(label='Step ashore')
            visit('clue');tap(label='Dampen the brass reed');back()
            visit('wild');tap(label='Accept the challenge')
            tap('[data-slot="2"]');wait('return Battle.view()?.player.attackCount===1')
            tap('.bt-menu');assert js('return Battle.view().paused')
            tap(label='Call partner back');tap(label='Back to the trail')
            visit('return');tap(label='Finish expedition');tap(label='Begin week 3')
            before=js('return JSON.parse(JSON.stringify(App.state))')
            assert before['flags']['echo'] and before['week']==3
            js('location.reload();return true')
            wait("return window.App?.mode==='title'")
            tap(label='Continue journey')
            assert js("return JSON.parse(JSON.stringify(App.state))")==before
            data={'browser':'WebKitGTK MiniBrowser','version':session['capabilities']['browserVersion'],
                  'viewport':[390,664],'input':'WebDriver touch' if touch else 'WebDriver mouse with emulated touch layout',
                  'journey':['adopt Napybara','feed','train','visit coast','discover Echo','use Salt Bolt','pause and return','resume week three'],
                  'helm':helm,'resumed_state_equal':True,'hosted_sha256':hashlib.sha256((ROOT/'mobile/index.html').read_bytes()).hexdigest()}
            (EVIDENCE/'voyage-webkit.json').write_text(json.dumps(data,indent=2)+'\n');print(data,flush=True)
            call('DELETE',path.rstrip('/'))
        finally:
            process.terminate();process.wait(timeout=5);server.shutdown();server.server_close()


if __name__=='__main__':run()
