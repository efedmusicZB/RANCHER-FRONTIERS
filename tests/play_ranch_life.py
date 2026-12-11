"""Play a fresh career through scheduled feeding and an outing using touch only.

Uses the offline standalone release and a temporary Chromium mobile-emulation
context. App and renderer state are inspected for assertions, never mutated.
"""
import hashlib
import json
import re
import shutil

from playwright.sync_api import expect, sync_playwright
from play_mobile import EVIDENCE, GLES, ROOT, state, tap, until, visit

BUILD = ROOT / "RANCHER_FRONTIERS.html"


def heading(page, title):
    expect(page.locator("#pane-title")).to_have_text(title, timeout=12000)


def desk(page):
    for _ in range(5):
        if page.locator("#pane-title").inner_text() == "Ranch desk":
            return
        page.locator(".close-pane").tap()
    heading(page, "Ranch desk")


def resume(page):
    page.reload()
    tap(page, "Continue journey")


def run(page):
    report = {}
    page.route("http://localhost/game",lambda route:route.fulfill(content_type="text/html",body=BUILD.read_bytes()))
    page.goto("http://localhost/game")
    tap(page, "Begin journey")
    page.locator('[data-seed="NAPYBARA01"]').tap()
    page.locator("#mon-name").fill("Mallow")
    tap(page, "Adopt partner")
    heading(page, "Breakfast on the Windlass")
    assert state(page)["homestead"]["meal"] == 0
    resume(page)
    heading(page, "Breakfast on the Windlass")
    tap(page, "Ladle the kelp broth")
    tap(page, "Begin the week")
    heading(page, "Ranch desk")
    fresh = state(page)
    assert fresh["homestead"]["meal"] == 1 and fresh["week"] == 1
    page.screenshot(path=EVIDENCE / "pocket-pals-desk.png", scale="css")
    tap(page, "^Train")
    tap(page, "Capstan pull")
    tap(page, "Train · 1 week")
    tap(page, "Begin week 2")
    heading(page, "Ranch desk")
    raised = state(page)
    assert raised["mon"]["stats"]["POW"] > fresh["mon"]["stats"]["POW"]
    tap(page, "^Shop")
    page.locator('[data-j="buy-salve"]').tap()
    stocked = state(page)
    assert stocked["inventory"]["salve"] == raised["inventory"]["salve"] + 1
    desk(page)
    tap(page, "^Adventure")
    expect(page.locator("#pane-wrap")).to_be_hidden()
    assert page.evaluate("App.mode") == "ranch" and not state(page)["trip"]
    partner = page.locator("button.near")
    expect(partner).to_contain_text("Mallow", timeout=10000)
    partner.tap()
    tap(page, "Pet Mallow")
    expect(page.locator("#notice")).to_contain_text("Mallow")
    partner.tap()
    tap(page, "Talk to Mallow")
    heading(page, "A word between friends")
    page.locator(".close-pane").tap()
    visit(page, "ship")
    berth = page.evaluate("""() => {
      const p=World.position(),s=World.stations().find(s=>s.id==='ship');
      return Math.hypot(p.x-s.x,p.z-s.z)
    }""")
    assert berth < 2.3, berth
    assert not page.get_by_role("button", name=re.compile("Set out for Fernwake")).count()
    tap(page, "Set out for Brinewake")
    tap(page, "Step ashore")
    page.screenshot(path=EVIDENCE / "pocket-pals-brinewake.png", scale="css")
    assert page.evaluate("App.mode") == "coast" and state(page)["week"] == 2
    visit(page, "clue")
    tap(page, "Dampen the brass reed")
    page.locator(".close-pane").tap()
    assert state(page)["flags"]["echo"]
    report["physical_boarding_distance"] = round(berth, 2)
    visit(page, "wild")
    tap(page, "Accept the challenge")
    initial_life = page.evaluate("Battle.view().player.hp")
    page.screenshot(path=EVIDENCE / "pocket-pals-duel.png", scale="css")
    # Give Pebblekip its opening attack, then simulate a cold reload during the bout.
    until(page, lambda: page.evaluate("Battle.view()?.player.hp < Battle.view()?.player.hpMax"), 90)
    remaining = page.evaluate("Battle.view().player.hp")
    assert 0 < state(page)["trip"]["life"] == remaining < initial_life
    resume(page)
    assert page.evaluate("App.mode") == "coast" and state(page)["trip"]["life"] == remaining
    visit(page, "wild")
    tap(page, "Accept the challenge")
    assert page.evaluate("Battle.view().player.hp") == remaining
    page.locator(".bt-menu").tap()
    tap(page, "Call partner back")
    tap(page, "Back to the trail")
    assert state(page)["trip"]["life"] == remaining
    report["field_life"] = [initial_life, remaining]
    report["reload_during_bout"] = "Resumed ashore with the damage already taken"
    page.locator("#menu").tap()
    tap(page, "Trail pack")
    tap(page, "Tideleaf wrap")
    healed = state(page)["trip"]["life"]
    assert remaining < healed <= initial_life
    assert state(page)["inventory"]["salve"] == stocked["inventory"]["salve"] - 1
    report["field_life"].append(healed)
    page.locator(".close-pane").tap()
    if page.locator("#pane-wrap").is_visible():
        page.locator(".close-pane").tap()
    page.locator("#route").tap()
    tap(page, "Signal for pickup")
    tap(page, "Finish expedition")
    tap(page, "Begin week 3")
    heading(page, "Ranch desk")
    assert state(page)["trip"] is None and state(page)["week"] == 3
    for week in [4, 5]:
        tap(page, "Rest, feed")
        tap(page, "Rest · 1 week")
        tap(page, "Commit to rest")
        tap(page, f"Begin week {week}")
    heading(page, "Breakfast on the Windlass")
    tap(page, "Share the honey cakes")
    tap(page, "Begin the week")
    resume(page)
    heading(page, "Ranch desk")
    final = state(page)
    assert final["week"] == 5 and final["homestead"]["meal"] == 2
    assert final["mon"]["id"] == fresh["mon"]["id"] and final["flags"]["echo"]
    report.update(week=final["week"], months_fed=final["homestead"]["meal"],
                  discovery="Echo", partner=final["mon"]["name"])
    return report


def main():
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=GLES)
        ctx = browser.new_context(viewport={"width":390,"height":664}, has_touch=True,
                                  is_mobile=True, device_scale_factor=1, offline=True)
        page = ctx.new_page()
        page.on("pageerror",lambda error:errors.append(str(error)))
        try:
            result = run(page)
        except BaseException:
            print(page.locator("#pane").inner_text() if page.locator("#pane").is_visible() else page.title(), flush=True)
            raise
        assert not errors, errors
        result.update(browser=browser.version, viewport=page.viewport_size,
                      method="Touch input in offline Chromium phone emulation",
                      sha256=hashlib.sha256(BUILD.read_bytes()).hexdigest())
        browser.close()
    print(json.dumps(result,indent=2))
    (EVIDENCE / "pocket-pals-ranch-touch.json").write_text(json.dumps(result,indent=2)+"\n")


if __name__ == "__main__":
    main()
