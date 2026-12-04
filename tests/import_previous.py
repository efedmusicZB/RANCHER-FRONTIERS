"""Import a real JSON download from an earlier standalone and compare the saved career."""
from pathlib import Path
import hashlib
import json
import os
import shutil
import argparse
import tempfile
from playwright.sync_api import sync_playwright
import play_bundle as game


def main(old_files,report):
    released=game.ARTIFACT
    evidence=[]
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome"),
            args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for older in old_files:
            game.ARTIFACT=older.resolve()
            p=game.Player(browser,{"width":1280,"height":720},[])
            game.adopt(p,"STEVESTONE","Pilot")
            p.guide("training");p.click("Capstan pull");p.click("Train · 1 week");p.close_menus()
            before=p.state()
            p.key("j");p.click("Save & transfer")
            with p.page.expect_download() as download:p.click("Download JSON")
            saved=Path(folder)/"pilot.json"
            download.value.save_as(saved)
            p.finish()
            game.ARTIFACT=released
            new=game.Player(browser,{"width":1280,"height":720},[])
            new.click("Import save");new.page.locator("#jn-import-file").set_input_files(str(saved));new.click("Replace career")
            after=new.state()
            for key in ["mon","week","inventory","coins","rank","region","discovered","album","forms"]:
                assert before[key]==after[key],key
            assert all(after["flags"][k]==v for k,v in before["flags"].items())
            assert after["projects"]["nursery"]==0 and after["projects"]["loft"]==0
            assert new.page.evaluate("World.stations().some(s=>s.id==='works')")
            new.finish()
            evidence.append({"old_sha256":hashlib.sha256(older.read_bytes()).hexdigest(),
                "new_sha256":hashlib.sha256(released.read_bytes()).hexdigest(),"partner":"Pilot · Beldum",
                "week":after["week"],"identity_and_raising_preserved":True,"shipyard_available":True})
        browser.close()
    report.write_text(json.dumps(evidence,indent=2)+"\n")
    print(evidence)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('older',type=Path,nargs='+')
    parser.add_argument('--report',type=Path,default=game.EVIDENCE/'previous-saves.json')
    options=parser.parse_args();main(options.older,options.report)
