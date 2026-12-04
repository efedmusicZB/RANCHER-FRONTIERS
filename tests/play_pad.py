"""Exercise default standard-controller mappings with a simulated pad in Chromium."""
import json
import os
import shutil
from playwright.sync_api import sync_playwright
from play_bundle import EVIDENCE, Player


def pulse(page, button):
    # Keep the button down and up across rendered frames, as a physical pad would.
    for pressed in (True, False):
        page.evaluate("""([button, pressed]) => {
            testPad.buttons[button].pressed = pressed;
            return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        }""", [button, pressed])


def run():
    observations = []
    with sync_playwright() as pw:
        chromium = os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = pw.chromium.launch(executable_path=chromium, headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        player = Player(browser, {"width": 1280, "height": 720}, observations)
        page = player.page
        page.evaluate("""() => {
            window.testPad = {mapping: 'standard', axes: [0,0,0,0],
                buttons: Array.from({length:17}, () => ({pressed:false}))};
            Object.defineProperty(navigator, 'getGamepads', {value: () => [window.testPad]});
        }""")
        pulse(page, 0)
        assert page.locator("#inscription").is_visible()
        pulse(page, 0)
        pulse(page, 0)
        assert player.state()["mon"]["family"] == "Jell"
        assert page.evaluate("App.mode === 'ranch'")
        assert page.locator("#pane-title").inner_text()=="Breakfast on the Windlass"
        pulse(page,0)
        pulse(page,0)
        assert player.state()["homestead"]["meal"]==1
        pos = page.evaluate("World.position()")
        page.evaluate("testPad.axes[1] = -.9")
        page.wait_for_function("start => Math.hypot(World.position().x-start.x, World.position().z-start.z) > 1",
                               arg=pos)
        page.evaluate("testPad.axes[1] = 0")
        pulse(page, 5)
        assert page.locator("#pane-title").inner_text() == "Ranch desk"
        pulse(page, 13)
        assert page.evaluate("document.activeElement.matches('button')")
        pulse(page, 1)
        assert not page.locator("#pane-wrap").is_visible()
        player.guide("rival")
        player.click("Practice with Kit")
        # Jell carries Salt Bolt in slot 3, legal at the initial distance.
        pulse(page, 3)
        assert page.evaluate("Battle.view().player.lastAttack") == "Salt Bolt"
        pulse(page, 9)
        assert page.evaluate("Battle.view().paused")
        page.evaluate("window.testPad = null")
        player.key("Escape")
        assert page.evaluate("!Battle.view().paused")
        assert not player.errors, player.errors
        result = {"browser":browser.version,"input":"simulated standard mapping",
            "checks":["title confirm","adopt default","monthly breakfast","walk","Ranch desk","D-pad","back",
                      "Y fires Salt Bolt in slot 3","Menu pauses duel","keyboard resumes after disconnect"]}
        EVIDENCE.mkdir(exist_ok=True)
        (EVIDENCE / "pad.json").write_text(json.dumps(result,indent=2) + "\n")
        print(result)
        browser.close()


if __name__ == "__main__":
    run()
