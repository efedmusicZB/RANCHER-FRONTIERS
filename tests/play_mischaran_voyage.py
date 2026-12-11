"""Fresh touch journey through the 3D voyage, small landings and ranch travel."""
import hashlib
import json
import shutil

from playwright.sync_api import expect, sync_playwright
from play_mobile import EVIDENCE, GLES, ROOT, state, tap, until, visit

BUILD = ROOT / "RANCHER_FRONTIERS.html"
URL = "http://localhost/the-voyage"


def stand_at_dock(page, dock):
    expect(page.locator("#sea-course-state")).to_have_text("Moored at " + dock, timeout=100000)
    tap(page, "^Land at " + dock)
    tap(page, "^Step ashore")


def course(page, dock, name):
    page.locator("#sea-course").select_option(dock)
    stand_at_dock(page, name)


def fast(page, name):
    tap(page, "^Globe$")
    tap(page, "^Ranch docks$")
    tap(page, name + ".*(?:Ranch dock|Home ranch)")
    stand_at_dock(page, name)


def play(page):
    page.route(URL, lambda route: route.fulfill(content_type="text/html", body=BUILD.read_bytes()))
    page.goto(URL)
    tap(page, "Begin journey")
    page.locator("#mon-name").fill("Rowan")
    tap(page, "Adopt partner")
    tap(page, "Ladle the kelp broth")
    tap(page, "Begin the week")
    partner = state(page)["mon"]["id"]
    tap(page, "^Calendar")
    expect(page.locator(".cal-feature")).to_contain_text("Next Mischara Mash")
    page.screenshot(path=EVIDENCE/"voyage-calendar.png", scale="css")
    page.locator('[data-j="week-2"]').tap()
    tap(page, "Schedule adventure for week 2")
    page.locator('[data-j="week-1"]').tap()
    tap(page, "Begin an adventure")
    visit(page, "ship")
    tap(page, "Cast off")
    expect(page.locator("#voyage-host")).to_have_attribute("data-renderer", "webgl")
    tap(page, "^Menu$")
    expect(page.get_by_role("button", name="Return to Brinewake Quay", exact=False)).to_be_visible()
    tap(page, "^Return to helm")
    before = state(page)["trip"]["voyage"]["position"]
    cdp = page.context.new_cdp_session(page)
    bounds = page.get_by_role("button", name="Turn to starboard").bounding_box()
    cdp.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[
        {"x":bounds["x"]+22,"y":bounds["y"]+22}]})
    page.wait_for_timeout(700)
    cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
    after = state(page)["trip"]["voyage"]["position"]
    assert state(page)["trip"]["voyage"]["heading"] > .15
    assert page.evaluate("([a,b])=>Planet.distance(a,b)", [before, after]) > .001
    page.locator("#sea-pace").select_option("passage")
    page.screenshot(path=EVIDENCE/"voyage-helm.png", scale="css")
    tap(page, "^Globe$")
    globe = page.locator(".atlas-globe")
    initial = globe.evaluate("e=>e.toDataURL()")
    page.locator('[data-j="atlas-east"]').tap()
    assert globe.evaluate("e=>e.toDataURL()") != initial
    page.screenshot(path=EVIDENCE/"voyage-globe.png", scale="css")
    tap(page, "Gannet Skerry")
    stand_at_dock(page, "Gannet Skerry")
    visit(page, "islandVisit")
    tap(page, "Hang the signal pennant")
    tap(page, "Continue")
    assert state(page)["islandJobs"] == ["skerry"]
    assert state(page)["week"] == 1 and state(page)["trip"]["homePort"] == "coast"
    page.screenshot(path=EVIDENCE/"voyage-skerry.png", scale="css")
    visit(page, "return")
    tap(page, "Cast off again")
    page.locator("#sea-course").select_option("aurora")
    page.wait_for_timeout(500)
    page.reload()
    tap(page, "Continue journey")
    assert page.evaluate("App.mode") == "sea"
    assert state(page)["trip"]["voyage"]["target"] == "aurora"
    stand_at_dock(page, "Aurora Shelf")
    assert state(page)["flags"]["boss"] is False
    visit(page, "shoreWatch")
    tap(page, "Record the shoreline")
    tap(page, "Continue")
    visit(page, "shoreKeeper")
    tap(page, "Hood the shore lamps")
    tap(page, "Continue")
    visit(page, "wild")
    tap(page, "Accept the challenge")
    until(page, lambda: page.evaluate("Battle.view()?.player.hp < Battle.view()?.player.hpMax"), 90)
    page.locator(".bt-menu").tap()
    damage = page.evaluate("Battle.view().player.hp")
    tap(page, "Call partner back")
    tap(page, "Back to the trail")
    visit(page, "return")
    tap(page, "Visit the regional ranch")
    assert page.evaluate("App.mode") == "guest"
    assert state(page)["trip"]["homePort"] == "coast"
    visit(page, "ship")
    tap(page, "Cast off again")
    fast(page, "Brinewake Quay")
    trip = state(page)["trip"]
    assert trip["pack"] == ["potion"] and trip["life"] == damage and state(page)["week"] == 1
    visit(page, "return")
    tap(page, "Finish expedition")
    tap(page, "Begin week 2")
    assert state(page)["region"] == "coast" and state(page)["trip"] is None
    tap(page, "Start planned adventure")
    visit(page, "ship")
    tap(page, "Cast off")
    fast(page, "Aurora Shelf")
    visit(page, "return")
    tap(page, "Make this the home ranch")
    tap(page, "Relocate ranch here")
    tap(page, "Begin week 3")
    final = state(page)
    assert final["region"] == "aurora" and final["week"] == 3 and final["trip"] is None
    assert final["mon"]["id"] == partner and final["inventory"]["salve"] == 1
    page.reload()
    tap(page, "Continue journey")
    assert state(page) == final
    return {"mode":"3D WebGL helm in touch emulation", "island_task":"Gannet Skerry signal",
            "home":"Aurora Shelf", "visit_fast_travel_and_return_verified":True,
            "remaining_life_preserved":damage, "week":final["week"],
            "viewport":page.viewport_size,"sha256":hashlib.sha256(BUILD.read_bytes()).hexdigest()}


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser= pw.chromium.launch(executable_path=shutil.which("chromium"),args=GLES)
        context=browser.new_context(viewport={"width":390,"height":664},has_touch=True,is_mobile=True,offline=True)
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        try:
            result=play(page)
        except BaseException:
            print(errors,page.locator("#pane").inner_text() if page.locator("#pane-wrap").is_visible() else page.locator("#game").get_attribute("data-scene"),flush=True)
            raise
        assert not errors,errors
        result["browser"]=browser.version
        print(json.dumps(result,indent=2))
        (EVIDENCE/"voyage-touch.json").write_text(json.dumps(result,indent=2)+"\n")
        browser.close()
