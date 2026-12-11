"""Offline route planner and companion/riding checks in the isolated sandbox."""
import os
import shutil

from playwright.sync_api import expect, sync_playwright
from play_bundle import Player


def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        player = Player(browser, {"width": 760, "height": 490}, [])
        page = player.page
        player.click("Sandbox")
        page.select_option("#debug-family", label="Napybara")
        player.click("Summon selected family")
        player.click("Explore the sandbox")
        unreachable = page.evaluate("""() => {
          const missing = [];
          for (const home of Object.keys(Moorings.plans)) {
            App.state.region = home === 'cove' ? 'basin' : home;
            App.state.homestead.home = home === 'cove';
            App.scene('ranch');
            const ship = World.stations().find(s => s.id === 'ship');
            if (!World.guide('ship') || Math.hypot(World.destination().x - ship.x,
                World.destination().z - ship.z) > 1.6) missing.push(home);
          }
          App.state.region = 'coast'; App.state.homestead.home = false;
          App.scene('ranch');
          return missing;
        }""")
        assert not unreachable, unreachable
        expect(page.locator("#interaction")).to_contain_text("Napybara")
        player.key("e")
        player.click("Pet Napybara")
        assert "Napybara" in page.locator("#notice").inner_text()
        player.key("e")
        player.click("Talk to Napybara")
        assert "A word between friends" in page.locator("#pane-title").inner_text()
        player.click("Continue")
        player.key("e")
        player.click("Ride together")
        assert page.evaluate("World.mounted()")
        before = page.evaluate("World.position()")
        page.keyboard.down("s")
        page.wait_for_timeout(520)
        page.keyboard.up("s")
        assert page.evaluate("World.position().z") > before["z"]
        player.key("e")
        player.click("Dismount")
        assert not page.evaluate("World.mounted()")
        player.key("e")
        player.click("Investigate nearby")
        assert "noses toward" in page.locator("#notice").inner_text()
        # Stage the completed harbor chapter in this disposable sandbox.
        page.evaluate("""() => {
          Object.assign(App.state.flags,{echo:true,rematch:true,boss:true});
        }""")
        player.guide("ship")
        player.click("Cast off")
        player.click("Land at Brinewake")
        player.click("Step ashore")
        page.evaluate("App.state.trip.life -= 13")
        departure = player.state()
        player.guide("return")
        player.click("Cast off again")
        page.select_option("#sea-course","forest")
        expect(page.locator("#sea-course-state")).to_have_text("Moored at Fernwake Reach",timeout=100000)
        player.click("Land at Fernwake")
        player.click("Step ashore")
        arrival = player.state()
        assert arrival["region"] == "forest"
        assert arrival["week"] == departure["week"]
        assert arrival["trip"]["id"] == departure["trip"]["id"]
        assert arrival["trip"]["life"] == departure["trip"]["life"]
        assert arrival["mon"]["id"] == departure["mon"]["id"]
        player.finish()
        browser.close()
        print("Seven gangways reachable. Napybara petted, spoken to, ridden, dismounted, sent to investigate. Fernwake passage retained LIFE and expedition ID.")


if __name__ == "__main__":
    run()
