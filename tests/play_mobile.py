"""Touch-only cloud and offline journeys using Chromium's Android/iPhone device emulation.

Requires Python Playwright, Chromium and OpenSSL. The HTTPS listener, self-signed
test certificate and browser profile are temporary. The game never needs them.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import hashlib
import json
import math
import os
import re
import shutil
import ssl
import subprocess
import tempfile
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence"
GLES = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        self.server.visits.append(self.path)
        if self.path=="/away-for-test":
            reply=b"<!doctype html><title>Interruption test</title>"
            self.send_response(200);self.send_header("Content-Type","text/html")
            self.send_header("Content-Length",str(len(reply)));self.end_headers();self.wfile.write(reply);return
        super().do_GET()


def https_host(folder):
    key, cert = folder / "key.pem", folder / "cert.pem"
    subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
                    "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
                    "-keyout", str(key), "-out", str(cert)], check=True, capture_output=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT / "mobile")))
    server.visits = []
    config = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    config.load_cert_chain(cert, key)
    server.socket = config.wrap_socket(server.socket, server_side=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    pub = subprocess.check_output(["openssl", "x509", "-in", str(cert), "-pubkey", "-noout"])
    der = subprocess.run(["openssl", "pkey", "-pubin", "-outform", "der"], input=pub, capture_output=True, check=True).stdout
    import base64
    return server, base64.b64encode(hashlib.sha256(der).digest()).decode()


def until(page, predicate, timeout=22):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        result = predicate()
        if result:
            return result
        page.wait_for_timeout(60)
    raise AssertionError("Timed out at " + (page.locator("#pane-title").all_text_contents() or [page.title()])[0])


def tap(page, label):
    where = page.locator("#pane-wrap") if page.locator("#pane-wrap").is_visible() else page
    where.get_by_role("button", name=re.compile(label, re.I)).filter(visible=True).first.tap(timeout=10000)


def back(page):
    for _ in range(8):
        if not page.locator("#pane-wrap").is_visible():
            return
        page.locator(".close-pane").tap()
    raise AssertionError("Touch back failed to leave menu")


def visit(page, site):
    page.locator("#route").tap()
    page.locator(f'[data-route="{site}"]').tap()
    until(page, lambda: page.locator("#pane-wrap").is_visible(), 65)


def screen(page, name):
    page.screenshot(path=str(EVIDENCE / (name + ".png")), scale="css")


def state(page):
    return page.evaluate("structuredClone(App.state)")


def assert_targets(page, selector, min_w=44, min_h=44):
    for box in page.locator(selector).evaluate_all("""els=>els.filter(e=>e.getClientRects().length).map(e=>{
        const r=e.getBoundingClientRect();return [e.textContent, r.left,r.top,r.width,r.height,
        document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===e]})"""):
        label, x, y, w, h, top = box
        viewport = page.viewport_size
        assert x >= -.9 and y >= -.9 and x+w <= viewport["width"]+1 and y+h <= viewport["height"]+1, box
        assert w >= min_w-1 and h >= min_h-1 and top, box


def ground_walk(page):
    start=page.evaluate("World.position()")
    xy=page.evaluate("""()=>{
      const p=World.position(),c=document.querySelector('#world');
      for(const dz of [-3,-2,2,3])for(const dx of [2,-2,3,-3,1,-1]){
        const q=World.floorPoint(p.x+dx,p.z+dz);
        if(!q||q.y<115||q.y>innerHeight-80||World.siteAt(q.x,q.y)||document.elementFromPoint(q.x,q.y)!==c)continue;
        const hit=World.groundAt(q.x,q.y);
        if(hit&&!World.stations().some(s=>Math.hypot(hit.x-s.x,hit.z-s.z)<2))return q;
      }
    }""")
    assert xy, "Could not see clear ground"
    page.touchscreen.tap(xy["x"],xy["y"])
    until(page,lambda: page.evaluate("p=>Math.hypot(World.position().x-p.x,World.position().z-p.z)>1",start))
    until(page,lambda:page.evaluate("!World.destination()"))
    pose=page.evaluate("World.position()")
    visit_mark=page.locator("button.marker").first
    until(page,lambda:visit_mark.is_visible())
    # Use a real marker outside the objective and other HUD panels.
    markers=page.locator("button.marker").evaluate_all("""els=>els.filter(e=>{
      const r=e.getBoundingClientRect();
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===e;
    }).map(e=>e.dataset.site)""")
    assert markers
    page.locator(f'[data-site="{markers[0]}"]').tap()
    until(page,lambda:page.locator("#pane-wrap").is_visible())
    here=page.evaluate("World.position()")
    page.wait_for_timeout(380)
    assert here==page.evaluate("World.position()"), "Dialogue moved the rancher"
    back(page)
    return {"ground_metres":round(math.hypot(pose["x"]-start["x"],pose["z"]-start["z"]),2),"landmark":markers[0]}


def console_input(page, cdp):
    buttons=".btl-card,.bt-walk button,.bt-menu"
    assert_targets(page,buttons)
    def center(selector):
        r=page.locator(selector).bounding_box()
        return {"x":r["x"]+r["width"]/2,"y":r["y"]+r["height"]/2}
    approach={"id":1,**center('[data-d="1"]')}
    move={"id":2,**center('[data-slot="0"]')}
    def fingers(points):
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart" if points else "touchEnd","touchPoints":points})
    before=page.evaluate("Battle.view().gap")
    fingers([approach])
    until(page,lambda:page.evaluate("Battle.view().gap<3.5"))
    page.locator('[data-slot="0"]').evaluate("""el=>el.addEventListener('pointerdown',()=>{
        window.gutsAtPress=Battle.view().player.guts;
    },{capture:true,once:true})""")
    fingers([approach,move])
    snapshot=page.evaluate("({id:Battle.view().shot?.id,count:Battle.view().player.attackCount,guts:Battle.view().player.guts,gap:Battle.view().gap})")
    fingers([])
    assert snapshot["id"]=="jab" and snapshot["count"]==1 and before>snapshot["gap"],snapshot
    spent=page.evaluate("window.gutsAtPress")-snapshot["guts"]
    assert abs(spent-page.evaluate("Battle.moves.jab.cost"))<.001,(spent,snapshot)
    page.wait_for_timeout(140)
    assert page.evaluate("Battle.view().player.attackCount")==1
    return snapshot


def bench(page):
    return page.evaluate("""async()=>{
      const original=World.tick,samples=[];
      World.tick=function(...args){samples.push(performance.now());return original.apply(this,args)};
      await new Promise(r=>setTimeout(r,2300));World.tick=original;
      const intervals=samples.slice(1).map((t,i)=>t-samples[i]).sort((a,b)=>a-b);
      return {frames:samples.length,fps:+((samples.length-1)*1000/(samples.at(-1)-samples[0])).toFixed(1),
              median_ms:+intervals[Math.floor(intervals.length/2)].toFixed(1),canvas:[world.width,world.height]};
    }""")

def switch_away(page,cdp):
    if os.getenv('MOBILE_HEADED')=='1':
        cdp.send("Emulation.setFocusEmulationEnabled",{"enabled":False})
        other=page.context.new_page()
        other.bring_to_front()
        other.wait_for_timeout(350)
        hidden=page.evaluate("document.hidden")
        if hidden:
            cdp.send("Page.setWebLifecycleState",{"state":"frozen"})
            time.sleep(.35)
            cdp.send("Page.setWebLifecycleState",{"state":"active"})
        page.bring_to_front();other.close()
        if hidden:return "background tab and CDP freeze in a headed browser"
    # Headless Chromium keeps each foreground target visible across tab selections.
    page.evaluate("document.dispatchEvent(new Event('freeze'))")
    time.sleep(.35)
    page.evaluate("document.dispatchEvent(new Event('resume'))")
    return "scripted freeze/resume events"


def play(pw, server, fingerprint, directory, model, full):
    url="https://127.0.0.1:"+str(server.server_port)+"/"
    profile=directory/("android-career" if full else "iphone-career")
    params=dict(pw.devices[model])
    params.pop("default_browser_type",None)
    args=[*GLES,"--ignore-certificate-errors-spki-list="+fingerprint]
    chromium=os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
    errors=[]
    def launch(offline=False):
        return pw.chromium.launch_persistent_context(str(profile),executable_path=chromium,headless=os.getenv('MOBILE_HEADED')!='1',
            args=args,accept_downloads=True,offline=offline,**params)
    ctx=launch()
    page=ctx.pages[0]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url);tap(page,"Begin journey")
    assert page.locator(".touch-ui").count()
    screen(page,"mobile-shrine" if full else "mobile-iphone-shrine")
    page.locator('[data-seed="TIDEBLOCK1"]').tap()
    tap(page,"Adopt partner");tap(page,"Step onto the Ranch")
    fresh=state(page)
    page.locator('#travel-menu').tap();tap(page,'Resume walking')
    report={"emulation":model,"engine":ctx.browser.version,"portrait":page.viewport_size}
    screen(page,"mobile-ranch" if full else "mobile-iphone-ranch")
    report["walking"]=ground_walk(page)
    visit(page,"rest");tap(page,"Offer a meal");back(page)
    assert state(page)["inventory"]["meal"]==fresh["inventory"]["meal"]-1
    visit(page,"training");tap(page,"Capstan pull");tap(page,"Train · 1 week");back(page)
    assert state(page)["mon"]["stats"]["POW"]>fresh["mon"]["stats"]["POW"]
    visit(page,"map");tap(page,"Set out for Brinewake")
    assert state(page)["week"]==fresh["week"]+1 and state(page)["trip"]
    visit(page,"clue");tap(page,"Dampen the brass reed");back(page)
    assert state(page)["flags"]["echo"]
    screen(page,"mobile-field" if full else "mobile-iphone-field")
    saved=state(page)
    location=page.evaluate("World.position()")
    # Real rendering suspension transition. Progress is sampled through the normal lifecycle.
    cdp=ctx.new_cdp_session(page)
    report["background_method"]=switch_away(page,cdp)
    page.reload();tap(page,"Continue journey")
    assert state(page)==saved and page.evaluate("App.mode")=="coast"
    recovered=page.evaluate("World.position()")
    assert math.hypot(recovered["x"]-location["x"],recovered["z"]-location["z"])<.08,(location,recovered)
    report["field_resume"]=True
    visit(page,"wild");tap(page,"Accept the challenge")
    if full:
        report["portrait_controls"]=console_input(page,cdp)
    else:
        assert_targets(page,".btl-card,.bt-walk button,.bt-menu")
        page.locator('[data-slot="2"]').tap()
        assert page.evaluate("Battle.view().player.attackCount")==1
    if full:screen(page,"mobile-duel-portrait")
    page.set_viewport_size({"width":844 if not full else 851,"height":390 if not full else 393})
    until(page,lambda:page.get_by_role("button",name="Resume duel").is_visible())
    frozen=page.evaluate("[Battle.view().time,Battle.view().player.guts,Battle.view().enemy.hp]")
    page.wait_for_timeout(450)
    assert page.evaluate("[Battle.view().time,Battle.view().player.guts,Battle.view().enemy.hp]")==frozen
    tap(page,"Resume duel")
    assert_targets(page,".btl-card,.bt-walk button,.bt-menu")
    screen(page,"mobile-duel" if full else "mobile-iphone-duel")
    switch_away(page,cdp)
    until(page,lambda:page.get_by_role("button",name="Resume duel").is_visible())
    assert page.evaluate("Battle.view().paused")
    report["duel_paused_on_rotation_and_background"]=True
    tap(page,"Call partner back");tap(page,"Back to the trail")
    visit(page,"return");tap(page,"Finish expedition");back(page)
    assert state(page)["week"]==fresh["week"]+2
    report["render_sample"]=bench(page)
    page.locator("#menu").tap();tap(page,"Controls & sound")
    until(page,lambda: "ready on this device" in page.locator("#pocket-status").inner_text())
    back(page);page.locator("#menu").tap();tap(page,"Save & transfer")
    with page.expect_download() as dl:tap(page,"Download JSON")
    json_path=directory/("android.json" if full else "iphone.json")
    dl.value.save_as(str(json_path));final=state(page)
    assert json.loads(json_path.read_text())==final
    report["offline_cache"]=page.evaluate("caches.keys()")
    back(page);visit(page,"rival");tap(page,"Practice with Kit|Duel Kit again")
    page.evaluate("""()=>window.addEventListener('pagehide',event=>{
      sessionStorage.setItem('test-pagehide',JSON.stringify({trusted:event.isTrusted,paused:Battle.view()?.paused}));
    },{once:true})""")
    page.goto(url+"away-for-test")
    report["leave_active_duel"]=page.evaluate("JSON.parse(sessionStorage.getItem('test-pagehide'))")
    assert report["leave_active_duel"]=={"trusted":True,"paused":True}
    ctx.close()
    # A separate storage context imports only the JSON that came through the touch UI.
    browser=pw.chromium.launch(headless=True,executable_path=chromium,args=args)
    new=browser.new_context(**params);page=new.new_page()
    page.on("pageerror",lambda e:errors.append(str(e)));page.goto(url);tap(page,"Import save")
    with page.expect_file_chooser() as chooser:page.locator('#jn-import-file').tap()
    chooser.value.set_files(str(json_path));tap(page,"Replace career")
    assert state(page)==final
    report["portable_import"]=True
    browser.close()
    server.shutdown();server.server_close()
    calls=len(server.visits)
    ctx=launch(offline=True);page=ctx.pages[0];page.on("pageerror",lambda e:errors.append(str(e)))
    response=page.goto(url)
    assert response.from_service_worker and page.evaluate("!navigator.onLine")
    tap(page,"Continue journey")
    assert state(page)==final
    assert len(server.visits)==calls
    report.update(https_server_stopped=True,cold_offline_resume=True,no_network_on_cold_resume=True,week=final["week"],partner=final["mon"]["name"])
    ctx.close()
    assert not errors,errors
    print(json.dumps(report),flush=True)
    return report


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--device',choices=['android','iphone','both'],default='both')
    opts=parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="windlass-mobile-") as tmp,sync_playwright() as pw:
        folder=Path(tmp)
        for key,device,full in [('android','Pixel 7',True),('iphone','iPhone 13',False)]:
            if opts.device not in (key,'both'):continue
            server,fingerprint=https_host(folder)
            try:
                report=play(pw,server,fingerprint,folder,device,full)
                report['hosted_sha256']=hashlib.sha256((ROOT/'mobile/index.html').read_bytes()).hexdigest()
                (EVIDENCE/('mobile-'+key+'.json')).write_text(json.dumps(report,indent=2)+'\n')
            finally:server.shutdown();server.server_close()


if __name__=='__main__':main()
