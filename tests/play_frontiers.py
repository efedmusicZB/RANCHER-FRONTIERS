"""Exercise the new camera, a seeded courier dispatch and the inland passage in the bundle."""
import json
import os
import shutil
from playwright.sync_api import sync_playwright
from play_bundle import EVIDENCE, Player


def main():
    observed=[]
    with sync_playwright() as pw:
        exe=os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
        browser=pw.chromium.launch(executable_path=exe,headless=True,
            args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        p=Player(browser,{"width":1280,"height":720},observed)
        p.click("Sandbox")
        p.click("Face selected opponent")
        p.key("3")
        p.page.locator(".bt-cinema").wait_for(state="visible")
        assert p.page.evaluate("Battle.view().shot.id")=="bolt"
        p.screen("technique-cut")
        p.page.locator(".bt-cinema").wait_for(state="hidden")
        p.key("Escape")
        p.click("Call partner back")
        p.close_menus()
        p.key("Escape")
        p.click("Sandbox bench")
        p.page.locator("#debug-region").select_option("basin")
        p.click("Visit selected frontier")
        p.guide("map")
        p.click("Set out for Kilnstep Basin")
        p.screen("kilnstep")
        p.guide("scout")
        p.click("Take the courier dispatch")
        index=p.page.evaluate("Career.dispatchPost(App.state)")
        post=p.page.evaluate("i=>Frontiers.chart(App.state.region,App.state.atlasSeed)[i]",index)
        p.guide("post"+str(index))
        pos=p.page.evaluate("World.position()")
        assert abs(pos["x"])>24 or abs(pos["z"])>24
        words=p.page.evaluate("i=>Frontiers.calls[i]",post["signal"])
        p.click("Signal "+words)
        assert p.state()["deliveries"]==1
        p.close_menus()
        p.guide("clue")
        p.click("Vent the spillway")
        assert p.state()["surveys"]["basin"]=="spillway" and p.state()["mon"]["loadout"][3]=="gust"
        p.close_menus()
        p.guide("return")
        p.click("Finish expedition")
        p.close_menus()
        p.guide("map")
        p.click("Sail to Rimeglass Pass")
        p.click("Explore the Ranch")
        p.guide("map")
        p.click("Set out for Rimeglass Pass")
        p.screen("rimeglass")
        p.guide("scout")
        p.click("Follow the reading")
        p.guide("clue")
        p.click("Lead with the lamps")
        for command in ["Signal the mail sled","Open the passing pocket","Signal the timber sled","Signal the timber sled","Signal the mail sled"]:
            p.click(command)
        p.close_menus()
        assert "brace" in p.state()["mon"]["knownMoves"]
        p.guide("return")
        p.click("Finish expedition")
        p.close_menus()
        p.guide("map")
        p.click("Sail to Bellmarket Sound")
        p.click("Explore the Ranch")
        p.guide("map")
        p.click("Set out for Bellmarket Sound")
        p.screen("bellmarket")
        p.guide("scout")
        p.click("Follow the reading")
        p.guide("clue")
        p.click("Challenge Vale and Dialfin")
        assert p.page.evaluate("Battle.view().kind")=="warden"
        p.note({"input":"ordinary buttons and route book after isolated sandbox shortcut to the Basin",
                "courier":post["name"],"x":round(pos["x"]),"z":round(pos["z"]),"deliveries":1,
                "surveys":["spillway","lamps"],"arrived":"Bellmarket charter trial"})
        p.finish()
        browser.close()
    (EVIDENCE/"inland-run.json").write_text(json.dumps(observed,indent=2)+"\n")


if __name__=="__main__":
    main()
