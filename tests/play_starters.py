"""Use two newborn partners' signature Techniques in Kit's first free spar."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import time

from playwright.sync_api import sync_playwright
from play_bundle import ARTIFACT, EVIDENCE, Player, adopt
from play_commissions import film


def check_partner(browser, code, name, move, slot, filename, record):
    p = Player(browser, {"width": 1280, "height": 720}, [])
    adopt(p, code, name)
    week = p.state()["week"]
    p.guide("rival")
    p.click("Practice with Kit")
    p.page.locator(".bt-hand").wait_for()
    assert p.page.evaluate("Battle.view().player.loadout")[slot - 1] == move
    with tempfile.TemporaryDirectory() as folder:
        stop = film(p.page, Path(folder), EVIDENCE / f"{filename}.webm") if record else None
        if move == "slam":
            p.page.keyboard.down("w")
            deadline = time.monotonic() + 15
            while p.page.evaluate("Battle.view().gap") > 3.75:
                assert time.monotonic() < deadline
                p.page.wait_for_timeout(30)
            p.page.keyboard.up("w")
        p.key(str(slot))
        shot = p.page.evaluate("Battle.view().shot")
        assert shot and shot["id"] == move, shot
        deadline = time.monotonic() + 20
        while p.page.evaluate("Battle.view().shot?.t ?? 10") < shot["impactAt"] * .48:
            assert time.monotonic() < deadline
            p.page.wait_for_timeout(20)
        p.screen(filename)
        while not p.page.evaluate("id => Battle.view().impacts.some(e => e.id === id)", move):
            assert time.monotonic() < deadline
            p.page.wait_for_timeout(25)
        event = p.page.evaluate("id => Battle.view().impacts.find(e => e.id === id)", move)
        assert event["side"] == "player"
        if move == "drain" and event["defense"] == "hit":
            assert 0 < event["gutsLost"] <= 18
        p.page.wait_for_timeout(700)
        if stop:
            stop()
    assert p.state()["week"] == week
    p.finish()
    return {"family_code": code, "move": move, "slot": slot, "result": event["defense"],
            "guts_removed": event.get("gutsLost", 0), "week": week}


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome"),
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        partners = [("TIDEBLOCK1", "Skip", "slam", 4, "anchor-drop"),
                    ("BRASSBUOY1", "Pipkin", "drain", 2, "hollow-note")]
        runs = [check_partner(browser, *partner, "--clip" in sys.argv) for partner in partners]
        browser.close()
    result = {"sha256": hashlib.sha256(ARTIFACT.read_bytes()).hexdigest(),
              "input": "scripted first-week keyboard and menu inputs", "spars": runs}
    (EVIDENCE / "starter-spars.json").write_text(json.dumps(result, indent=2) + "\n")
    print(result)
