"""Single-window frame pacing in a stationary populated Ranch with a named Beldum."""
import json
import os
import shutil
from playwright.sync_api import sync_playwright
from play_bundle import EVIDENCE, Player, adopt


def main():
    samples = []
    with sync_playwright() as pw:
        executable = os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = pw.chromium.launch(executable_path=executable, headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        player = Player(browser, {"width":1280, "height":720}, [])
        adopt(player, "STEVESTONE", "Beacon")
        for width,height in [(1280,720),(1600,900)]:
            player.page.set_viewport_size({"width":width,"height":height})
            for preset in ("high","low"):
                player.key("j")
                player.click("Controls & sound")
                player.page.locator("#jn-quality").select_option(preset)
                player.close_menus()
                player.page.wait_for_timeout(1500)
                sample = player.frames(f"{width}×{height} Ranch, {preset}")
                sample["canvas"] = player.page.evaluate("""() => {
                    const c=document.querySelector('#world');return [c.width,c.height];
                }""")
                samples.append(sample)
        result = {"browser":browser.version,"renderer":"ANGLE / SwiftShader","open_game_tabs":1,"samples":samples}
        player.finish()
        browser.close()
    EVIDENCE.mkdir(exist_ok=True)
    (EVIDENCE/"frame-pacing.json").write_text(json.dumps(result,indent=2)+"\n")


if __name__ == "__main__":
    main()
