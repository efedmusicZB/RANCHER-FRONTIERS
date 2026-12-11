"""Phone-sized Chromium journey through the new roster, shore charter and Critter perch."""
import hashlib
import json
import shutil

from playwright.sync_api import expect, sync_playwright
from play_mobile import EVIDENCE, GLES, ROOT, state, tap, until, visit
from play_world import land, voyage

BUILD = ROOT / "RANCHER_FRONTIERS.html"


def play(page):
    page.route("http://localhost/game", lambda route: route.fulfill(
        content_type="text/html", body=BUILD.read_bytes()))
    page.goto("http://localhost/game")
    tap(page, "Begin journey")
    page.locator("#inscription").fill("snoball001")
    tap(page, "Reveal inscription")
    expect(page.locator("#pane h3")).to_contain_text("Snoball")
    page.locator("#mon-name").fill("Hazel")
    tap(page, "Adopt partner")
    tap(page, "Ladle the kelp broth")
    tap(page, "Begin the week")
    fresh = state(page)
    assert fresh["mon"]["family"] == "Napybara"
    assert fresh["mon"]["nativeForm"] == "Snoball"
    tap(page, "Field journal")
    tap(page, "Encyclopedia")
    page.locator("#jn-form").select_option("SNOBALL001")
    expect(page.locator("#pane")).to_contain_text("Frostbound Highlands")
    page.screenshot(path=EVIDENCE / "world-snoball.png", scale="css")
    page.locator(".close-pane").tap()
    tap(page, "Mischara atlas")
    expect(page.locator(".atlas-ports")).to_contain_text("Open coast")
    assert not page.locator('[data-j="moor-amber"]').count()
    page.screenshot(path=EVIDENCE / "world-field-atlas.png", scale="css")

    # Stage the already-shipped chapter rewards through Career in this disposable context.
    # Every action involving the new region uses the actual UI.
    page.evaluate("""() => {
      const s=App.state;
      Career.beginTrip(s);Career.discover(s,'echo');Career.endTrip(s);
      Career.battleResult(s,'rematch','win');Career.battleResult(s,'boss','win');
      Career.travel(s,'forest');Career.beginTrip(s);Career.discover(s,'forest');Career.endTrip(s);
      Career.relocate(s,'coast');App.replaceState(Career.parse(Career.serialize(s)));
    }""")
    tap(page, "Adventure")
    visit(page, "ship")
    tap(page, "^Cast off")
    land(page,voyage(page,"amber"))
    assert state(page)["region"] == "amber"
    page.screenshot(path=EVIDENCE / "world-amberwilds.png", scale="css")
    trip = state(page)["trip"]
    visit(page, "amberTracks")
    tap(page, "Trace the prints")
    tap(page, "Continue")
    visit(page, "amberCrossing")
    tap(page, "Set stones along the herd trail")
    tap(page, "Continue")
    assert state(page)["amber"] == 2
    assert state(page)["trip"] == trip
    visit(page, "amberCritter")
    tap(page, "Welcome Button aboard")
    tap(page, "Continue")
    assert state(page)["activeCritter"] == "button"
    page.locator("#route").tap()
    tap(page, "Signal for pickup")
    tap(page, "Finish expedition")
    tap(page, "Begin week 4")
    assert page.evaluate("App.mode") == "ranch"
    assert state(page)["region"] == "amber"
    tap(page, "Mischara atlas")
    tap(page, "Brinewake Quay")
    assert state(page)["region"] == "coast"
    tap(page, "Mischara atlas")
    tap(page, "Amberwilds")
    assert state(page)["region"] == "amber" and state(page)["week"] == 4
    tap(page, "Field journal")
    tap(page, "Critter companions")
    tap(page, "Button")
    expect(page.locator("#pane")).to_contain_text("Copperleaf")
    page.reload()
    tap(page, "Continue journey")
    final = state(page)
    assert final["mon"]["id"] == fresh["mon"]["id"]
    assert final["activeCritter"] == "button" and final["region"] == "amber"
    assert final["week"] == 4 and final["trip"] is None
    for week in range(5,14):
        tap(page, "Rest, feed")
        tap(page, "Rest · 1 week")
        tap(page, "Commit to rest")
        tap(page, f"Begin week {week}")
        if week in [5,9,13]:
            tap(page, "Ladle the kelp broth")
            tap(page, "Begin the week")
    assert state(page)["mon"]["form"] == "Snoball"
    tap(page, "Field journal")
    tap(page, "^Techniques")
    page.locator('[data-j="slot-3"]').tap()
    tap(page, "Bankrise")
    page.locator(".close-pane").tap()
    page.set_viewport_size({"width": 844, "height": 390})
    tap(page, "Practice with Kit")
    tap(page, "Practice with Kit")
    page.locator('[data-slot="3"]').tap()
    until(page, lambda: page.evaluate("Battle.view()?.shot?.id === 'bankrise' && Battle.view().shot.t > .46"))
    page.screenshot(path=EVIDENCE / "world-bankrise.png", scale="css")
    until(page, lambda: page.evaluate("Battle.view()?.shot?.id === 'bankrise' && Battle.view().shot.resolved"))
    assert state(page)["mon"]["loadout"][3] == "bankrise"
    return {
        "signature": "Bankrise", "birthday_form": "Snoball",
        "partner": final["mon"]["name"], "nativeForm": final["mon"]["nativeForm"],
        "ranch": "Maplewind Ranch", "critter": final["activeCritter"], "week": final["week"],
        "method": "Offline standalone bytes, touch in Chromium phone emulation. Legacy harbor progression staged through Career.",
        "sha256": hashlib.sha256(BUILD.read_bytes()).hexdigest(),
    }


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=GLES)
        context = browser.new_context(viewport={"width": 390, "height": 664}, has_touch=True,
                                      is_mobile=True, offline=True)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            result = play(page)
        except BaseException:
            print(errors, page.locator("#pane").inner_text() if page.locator("#pane-wrap").is_visible() else page.title(), flush=True)
            raise
        assert not errors, errors
        result["browser"] = browser.version
        browser.close()
    print(json.dumps(result, indent=2))
    (EVIDENCE / "world-amber-touch.json").write_text(json.dumps(result, indent=2) + "\n")
