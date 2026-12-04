"""Play both shipyard commissions, fit out both stations and use the earned Technique."""
import base64
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path
import os
import shutil
import time
from playwright.sync_api import sync_playwright
from play_bundle import ARTIFACT, Player, EVIDENCE


def film(page, folder, output=EVIDENCE/"starfall.webm"):
    session=page.context.new_cdp_session(page)
    frames=[]
    def frame(event):
        path=folder/f"frame-{len(frames):04}.jpg"
        path.write_bytes(base64.b64decode(event["data"]))
        frames.append((path.name,event["metadata"]["timestamp"]))
        session.send("Page.screencastFrameAck",{"sessionId":event["sessionId"]})
    session.on("Page.screencastFrame",frame)
    session.send("Page.startScreencast",{"format":"jpeg","quality":84,"maxWidth":960,"maxHeight":540})
    def finish():
        session.send("Page.stopScreencast")
        session.detach()
        assert len(frames)>=6, "Expected several live frames across the Technique."
        spec=[]
        for idx,(name,t) in enumerate(frames):
            duration=frames[idx+1][1]-t if idx<len(frames)-1 else .15
            spec.extend([f"file '{name}'",f"duration {max(.025,duration):.4f}"])
        spec.append(f"file '{frames[-1][0]}'")
        (folder/"frames.txt").write_text("\n".join(spec)+"\n")
        subprocess.run(["ffmpeg","-loglevel","error","-y","-f","concat","-i","frames.txt",
                        "-vf","scale=960:540,fps=25","-c:v","libvpx-vp9","-b:v","0","-crf","31",
                        str(output)],cwd=folder,check=True)
    return finish


def main():
    log=[]
    with sync_playwright() as pw:
        executable=os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
        browser=pw.chromium.launch(executable_path=executable,headless=True,
            args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        p=Player(browser,{"width":1280,"height":720},log)
        p.click("Sandbox")
        p.page.locator("#debug-region").select_option("coast")
        p.click("Visit selected frontier")
        start=p.state()
        p.guide("works")
        p.click("Take the pool-pup rescue")
        p.close_menus()
        p.guide("map");p.click("Set out for Brinewake")
        p.guide("pool")
        p.page.locator("#tide-word").get_by_text("Ebb",exact=False).wait_for(state="visible",timeout=15000)
        # The on-screen water gauge supplies the timing. A missed line can be cast again.
        for attempt in range(8):
            p.click("Cast the line")
            if p.state()["projects"]["nursery"]==2: break
            time.sleep(.15)
        assert p.state()["projects"]["rescue"]=="ebb"
        p.close_menus()
        p.guide("return");p.click("Finish expedition");p.close_menus()
        p.guide("works");p.click("Build the Tidepool Nursery");p.close_menus()
        p.guide("nursery");p.click("Pick a honey pear");p.close_menus()
        p.screen("tidepool-nursery")
        assert p.state()["projects"]["harvest"]==p.state()["week"]
        p.guide("works");p.click("Take the night-mail commission");p.close_menus()
        p.guide("map");p.click("Sail to Fernwake Reach");p.click("Explore the Ranch")
        p.guide("map");p.click("Set out for Fernwake")
        p.guide("wick");p.click("Follow Wick");p.close_menus()
        p.guide("silk");p.click("Offer the red shed")
        assert not p.state()["projects"]["silk"]
        p.click("Lift the river silk");p.close_menus()
        p.guide("roost");p.click("Line the nest with river silk");p.close_menus()
        p.guide("return");p.click("Finish expedition");p.close_menus()
        p.guide("works");p.click("Build the Lantern Loft");p.close_menus()
        p.guide("loft");p.click("Equip a Technique")
        p.page.locator('[data-j="slot-3"]').click()
        p.click("Starfall Stamp")
        assert p.state()["mon"]["loadout"][3]=="starfall"
        p.close_menus()
        p.guide("loft");p.click("Spar with the watchwing")
        tmp=tempfile.TemporaryDirectory()
        stop_film=film(p.page,Path(tmp.name)) if "--clip" in sys.argv else None
        p.key("4")
        p.page.locator(".bt-cinema").wait_for(state="visible")
        assert p.page.evaluate("Battle.view().shot.id")=="starfall"
        # Wait for the rise, then capture the live camera and actual hit or defense.
        deadline=time.monotonic()+8
        while time.monotonic()<deadline:
            beat=p.page.evaluate("Battle.view().shot?.t || 0")
            if beat>.45:break
            time.sleep(.02)
        p.screen("starfall")
        # The first impact belongs to the user's accepted command. Capture its actual resolution.
        end=time.monotonic()+20
        while time.monotonic()<end:
            if p.page.evaluate("Battle.view()?.impacts.some(e=>e.id==='starfall')"):break
            time.sleep(.025)
        assert p.page.evaluate("Battle.view().impacts.some(e=>e.id==='starfall')")
        p.screen("starfall-impact")
        if stop_film:
            p.page.wait_for_timeout(700)
            stop_film()
        tmp.cleanup()
        p.key("Escape");p.click("Call partner back");p.close_menus()
        s=p.state()
        assert s["week"]==start["week"]+2 and s["mon"]["id"]==start["mon"]["id"]
        assert s["projects"]["loft"]==4 and s["projects"]["watch"]=="nest"
        p.key("j");p.click("Ranch commissions")
        assert "Lantern Loft" in p.page.locator("#pane").inner_text()
        p.note({"source":"scripted normal controls after using isolated sandbox to reopen the ferry",
            "builds":["Tidepool Nursery","Lantern Loft"],"field_routes":["timed ebb","nesting silk"],
            "technique":"Starfall Stamp from equipped slot 4","weeks_spent":2,"same_partner":True,"sha256":hashlib.sha256(ARTIFACT.read_bytes()).hexdigest()})
        p.finish()
        browser.close()
    (EVIDENCE/"commissions-run.json").write_text(json.dumps(log,indent=2)+"\n")


if __name__=="__main__":main()
