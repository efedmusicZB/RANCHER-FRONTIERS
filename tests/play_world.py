"""Touch-only World of Mischara journey from a fresh offline career."""
import hashlib
import json
import shutil

from playwright.sync_api import expect, sync_playwright
from play_mobile import EVIDENCE, GLES, ROOT, state, tap, until, visit

BUILD = ROOT / "RANCHER_FRONTIERS.html"
URL = "http://localhost/mischara"


def land(page, name):
    tap(page, "^Land at " + name)
    tap(page, "^Step ashore")


def finish(page):
    page.locator("#route").tap()
    tap(page, "Signal for pickup")
    tap(page, "Finish expedition")


def voyage(page, target):
    page.locator("#sea-course").select_option(target)
    name = page.locator("#sea-course option:checked").inner_text()
    expect(page.locator('[data-sea="land"]')).to_have_text("Land at " + name, timeout=90000)
    return name


def play(page):
    page.route(URL,lambda route:route.fulfill(content_type="text/html",body=BUILD.read_bytes()))
    page.goto(URL)
    tap(page,"Begin journey")
    page.locator("#mon-name").fill("Rowan")
    tap(page,"Adopt partner")
    tap(page,"Serve Saltwake kelp stew")
    tap(page,"Begin the week")
    fresh=state(page)
    tap(page,"^Calendar")
    expect(page.locator("#pane")).to_contain_text("Mischara Mash")
    page.locator('[data-j="week-2"]').tap()
    tap(page,"Schedule adventure for week 2")
    assert state(page)["planned"]==2
    page.locator('[data-j="week-1"]').tap()
    tap(page,"Begin an adventure")
    visit(page,"ship")
    expect(page.locator("#potion-count")).to_have_value("1")
    tap(page,"^Cast off")
    before=state(page)["trip"]["voyage"]["position"]
    cdp=page.context.new_cdp_session(page)
    bounds=page.get_by_role("button",name="Turn to starboard").bounding_box()
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[
        {"x":bounds["x"]+22,"y":bounds["y"]+22}]})
    page.wait_for_timeout(460)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    after=state(page)["trip"]["voyage"]["position"]
    assert state(page)["trip"]["voyage"]["heading"]>.15
    assert page.evaluate("([a,b])=>Planet.distance(a,b)",[before,after])>.001
    page.locator("#sea-pace").select_option("passage")
    tap(page,"^Globe$")
    picture=page.locator(".atlas-globe").evaluate("e=>e.toDataURL()")
    page.locator('[data-j="atlas-east"]').tap()
    assert page.locator(".atlas-globe").evaluate("e=>e.toDataURL()")!=picture
    page.screenshot(path=EVIDENCE/"voyage-cup-globe.png",scale="css")
    tap(page,"Aurora Shelf")
    until(page,lambda: state(page)["trip"]["voyage"]["target"]=="aurora")
    page.wait_for_timeout(400)
    page.screenshot(path=EVIDENCE/"voyage-cup-helm.png",scale="css")
    page.reload()
    tap(page,"Continue journey")
    assert page.evaluate("App.mode")=="sea" and state(page)["trip"]["pack"]==["potion"]
    start_time=page.evaluate("performance.now()")
    cadence=page.evaluate("""()=>new Promise(resolve=>{
      const times=[];let last;
      function sample(t){if(last!==undefined)times.push(t-last);last=t;
        if(times.length<100)requestAnimationFrame(sample);
        else{times.sort((a,b)=>a-b);resolve({median:times[50],p95:times[94]});}}
      requestAnimationFrame(sample);
    })""")
    expect(page.locator("#sea-course-state")).to_have_text("Moored at Aurora Shelf",timeout=100000)
    land(page,"Aurora Shelf")
    assert page.evaluate("App.mode")=="aurora"
    assert not state(page)["flags"]["boss"]
    assert "aurora" in state(page)["landfalls"]
    assert not page.evaluate("Career.canRanch(App.state,'aurora')")
    visit(page,"shoreWatch")
    tap(page,"Record the shoreline")
    tap(page,"Continue")
    visit(page,"shoreKeeper")
    tap(page,"Hood the shore lamps")
    tap(page,"Continue")
    assert page.evaluate("Career.canRanch(App.state,'aurora')")
    page.screenshot(path=EVIDENCE/"voyage-aurora.png",scale="css")
    visit(page,"wild")
    tap(page,"Accept the challenge")
    until(page,lambda: page.evaluate("Battle.view()?.player.hp < Battle.view()?.player.hpMax"),90)
    page.locator(".bt-menu").tap()
    damage=page.evaluate("Battle.view().player.hp")
    tap(page,"Call partner back")
    tap(page,"Back to the trail")
    assert state(page)["trip"]["life"]==damage
    visit(page,"return")
    tap(page,"Cast off again")
    land(page,voyage(page,"coast"))
    assert state(page)["trip"]["life"]==damage
    page.locator("#menu").tap()
    tap(page,"Voyage pack|Trail pack")
    expect(page.locator(".pack-slots div")).to_have_count(5)
    tap(page,"Drink a Potion")
    assert state(page)["trip"]["pack"]==[]
    assert state(page)["trip"]["life"]==page.evaluate("Career.maxLife(App.state.mon)")
    page.locator(".close-pane").tap()
    page.locator(".close-pane").tap()
    visit(page,"tournament")
    tap(page,"Enter the Tide Cup")
    assert page.evaluate("App.mode")=="battle"
    # Let the opponent finish. A loss should still close the outing and spend one week.
    expect(page.locator("#pane-title")).to_have_text("Cup results",timeout=110000)
    tap(page,"Begin week 2")
    final=state(page)
    assert final["week"]==2 and final["trip"] is None and final["planned"]==2
    assert final["mon"]["id"]==fresh["mon"]["id"]
    assert state(page)["week"]==2 and state(page)["region"]=="coast"
    assert page.evaluate("Career.canBerth(App.state,'aurora')")
    return {"regional_cup":"completed during expedition, one week total","charter":"Aurora Shelf",
            "planet_frame_intervals_ms":cadence,"viewport":page.viewport_size,
            "pelagic_reload":True,"full_heal_slots_used":1,
            "artifact_sha256":hashlib.sha256(BUILD.read_bytes()).hexdigest()}


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),args=GLES)
        context=browser.new_context(viewport={"width":390,"height":664},has_touch=True,is_mobile=True,offline=True)
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        try:
            report=play(page)
        except BaseException:
            print(errors,page.locator("#pane").inner_text() if page.locator("#pane-wrap").is_visible() else page.locator("#game").get_attribute("data-scene"),flush=True)
            raise
        assert not errors,errors
        report["environment"]="Chromium "+browser.version+" touch emulation, cloud Linux with SwiftShader"
        print(json.dumps(report,indent=2))
        (EVIDENCE/"voyage-cup.json").write_text(json.dumps(report,indent=2)+"\n")
        browser.close()
