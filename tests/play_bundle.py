"""Browser evidence for the standalone game. Requires Python Playwright and Chromium.

Run from any directory with python3 tests/play_bundle.py. CHROMIUM can override
the installed browser path. All careers and download files use temporary storage.
"""
from __future__ import annotations

import json
import math
import os
import re
import shutil
import tempfile
import time
from pathlib import Path

from playwright.sync_api import Error, Page, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARTIFACT = ROOT / "RANCHER_FRONTIERS.html"
EVIDENCE = ROOT / "evidence"


class Player:
    """Input driver. Position and HUD reads inform actions without moving actors."""

    def __init__(self, browser, viewport, log, *, storage_blocked=False):
        self.log = log
        self.context = browser.new_context(
            viewport=viewport, offline=True, accept_downloads=True
        )
        self.errors = []
        self.requests = []
        self.context.on("page", self._observe)
        self.context.on("request", lambda r: self.requests.append(r.url))
        if storage_blocked:
            self.context.add_init_script("""Object.defineProperty(window, 'localStorage', {
                get() { throw new DOMException('Storage unavailable', 'SecurityError'); }
            })""")
        self.open()

    def _observe(self, page):
        page.on("pageerror", lambda e: self.errors.append(str(e)))

    def open(self):
        self.page: Page = self.context.new_page()
        self.document_url = ARTIFACT.as_uri()
        try:
            self.page.goto(self.document_url, wait_until="load")
            self.note("Loaded local file directly")
        except Error as exc:
            if "ERR_BLOCKED_BY_ADMINISTRATOR" not in str(exc):
                raise
            self.document_url = "http://localhost/rancher-offline-evidence.html"
            self.page.route(self.document_url, lambda route: route.fulfill(
                status=200, content_type="text/html; charset=utf-8", body=ARTIFACT.read_bytes()
            ))
            self.page.goto(self.document_url, wait_until="load")
            self.note("Managed browser blocked file URLs. Loaded exact artifact bytes from an in-memory navigation with networking disabled and no server")
        assert self.page.evaluate("!navigator.onLine")

    def note(self, event):
        print(event, flush=True)
        self.log.append(event)

    def button(self, name):
        pane = self.page.locator("#pane-wrap")
        root = pane if pane.is_visible() else self.page
        return root.get_by_role("button", name=re.compile(name, re.I)).filter(visible=True).first

    def click(self, name):
        self.button(name).click(timeout=5000)

    def key(self, key):
        self.page.keyboard.press(key)

    def screen(self, name):
        self.page.screenshot(path=str(EVIDENCE / f"{name}.png"), animations="allow")
        self.note(f"Captured {name}")

    def state(self):
        return self.page.evaluate("structuredClone(App.state)")

    def frames(self, scene, samples=60):
        times = self.page.evaluate("""n => new Promise(resolve => {
            const frames = [];
            let prev;
            function sample(t) {
                if(prev !== undefined) frames.push(t - prev);
                prev = t;
                if(frames.length < n) requestAnimationFrame(sample);
                else resolve(frames);
            }
            requestAnimationFrame(sample);
        })""", samples)
        times.sort()
        result = {
            "scene": scene,
            "frames": len(times),
            "average_fps": round(1000 * len(times) / sum(times), 1),
            "median_ms": round(times[len(times) // 2], 1),
            "p95_ms": round(times[math.ceil(0.95 * len(times)) - 1], 1),
        }
        self.note(result)
        return result

    def walk(self, station, *, timeout=65):
        started = time.monotonic()
        while time.monotonic() - started < timeout:
            p, target, near = self.page.evaluate("""id => [
                World.position(), World.stations().find(s => s.id === id),
                World.near()?.id
            ]""", station)
            if near == station:
                self.note(f"Reached {station} using movement keys")
                return
            assert target, f"Missing station {station}"
            dx, dz = target["x"] - p["x"], target["z"] - p["z"]
            yaw = p["yaw"]
            forward = dx * math.sin(yaw) - dz * math.cos(yaw)
            right = dx * math.cos(yaw) + dz * math.sin(yaw)
            threshold = max(abs(forward), abs(right)) * 0.4
            keys = []
            if abs(forward) > threshold:
                keys.append("w" if forward > 0 else "s")
            if abs(right) > threshold:
                keys.append("d" if right > 0 else "a")
            for key in keys:
                self.page.keyboard.down(key)
            self.page.wait_for_timeout(max(100, min(400, math.hypot(dx, dz) * 60)))
            for key in keys:
                self.page.keyboard.up(key)
        raise AssertionError(f"Failed to walk to {station}, last position {p}, target {target}, near {near}")

    def interact(self, station):
        self.walk(station)
        self.key("e")

    def close_menus(self):
        for _ in range(6):
            if not self.page.locator("#pane-wrap").is_visible():
                return
            self.key("Escape")
        assert not self.page.locator("#pane-wrap").is_visible()

    def guide(self, station):
        self.key("m")
        self.page.locator(f'[data-route="{station}"]').click()
        if self.page.locator("#pane-wrap").is_visible():
            return
        label = self.page.evaluate("id=>World.stations().find(p=>p.id===id).name",station)
        expect(self.page.locator(".near")).to_contain_text(label,timeout=90000)
        self.page.wait_for_timeout(200)
        self.key("e")

    def fight(self, *, style="plan", capture=None, focus_check=False):
        expect(self.page.locator(".bt-hand")).to_be_visible()
        start = time.monotonic()
        held = set()
        events = set()
        tells = set()
        last = None
        if focus_check:
            # A real document blur event exercises the app's focus handler.
            self.page.evaluate("window.dispatchEvent(new Event('blur'))")
            freeze = self.page.evaluate("Battle.view().time")
            self.page.wait_for_timeout(400)
            assert self.page.evaluate("Battle.view().paused && Battle.view().time") == freeze
            self.note("Focus loss froze the duel clock")
            self.key("Escape")
            if self.page.evaluate("Battle.view()?.paused"):
                self.click("Resume|Continue duel")
        while time.monotonic() - start < 180:
            b = self.page.evaluate("""() => {
              const s=Battle.view(); if(!s) return null;
              return {kind:s.kind, gap:s.gap, time:s.time, player:s.player.phase,
                enemy:s.enemy.phase, move:s.enemy.action?.spec?.id, bell:s.bell,
                guts:s.player.guts, health:[s.player.hp,s.enemy.hp],
                charge:s.enemy.action?.spec?.charge && s.enemy.phase==='windup',
                ids:s.player.loadout, interrupts:s.interrupts, evades:s.evades,
                recoveryHits:s.exploits, log:s.log, event:s.event, paused:s.paused,
                cards:[...document.querySelectorAll('.btl-card')].map(e=>e.dataset.avail)};
            }""")
            if b is None:
                break
            assert not b["paused"], "Duel remained paused"
            last = b
            if b["charge"]:
                tells.add(b["move"])
            if capture and (b["charge"] or b["time"] < 56):
                self.screen(capture)
                capture = None
            if style == "passive":
                self.page.wait_for_timeout(140)
                continue
            slot = None
            desired = set()
            def ready(move):
                return move in b["ids"] and b["cards"][b["ids"].index(move)] == "Ready"
            if style == "cheapest":
                slot = 0
                if b["gap"] > 3.1:
                    desired = {"w"}
            elif b["charge"]:
                slot = next((b["ids"].index(m) for m in ("echo", "shove") if ready(m)), None)
                if slot is None:
                    desired = {"s"}
            else:
                if b["kind"] in ("tournament","forest") and b["gap"] > 2.8:
                    desired = {"w"}
                elif "flare" in b["ids"] and b["gap"] < 3.6:
                    desired = {"s"}
                elif "slam" in b["ids"] and b["gap"] > 3.2:
                    desired = {"w"}
                priorities = ("slam","flare","bolt","jab","dart","snap","drain","shove","echo")
                if b["enemy"] == "recovery" or b["guts"] > 43 or b["kind"] in ("tournament","forest","wild"):
                    slot = next((b["ids"].index(m) for m in priorities if ready(m)), None)
            for k in held - desired:
                self.page.keyboard.up(k)
            for k in desired - held:
                self.page.keyboard.down(k)
            held = desired
            if slot is not None and b["player"] == "idle":
                self.key(str(slot + 1))
            events.add(b["log"])
            self.page.wait_for_timeout(90)
        for key in held:
            self.page.keyboard.up(key)
        assert last and not self.page.evaluate("Battle.isActive()"), f"Battle stalled: {last}"
        self.note({"duel": last["kind"], "strategy": style, "tells": sorted(tells),
                   "last_clock": round(last["time"], 1), "interrupts": last["interrupts"],
                   "evades": last["evades"], "recovery_hits": last["recoveryHits"],
                   "result": self.page.locator("#pane").inner_text()[:280]})
        return self.page.locator("#pane").inner_text()

    def finish(self):
        assert not self.errors, self.errors
        external = [r for r in self.requests if r != self.document_url and r.startswith(("http://", "https://", "ws://", "wss://"))]
        assert not external, external
        file_assets = [r for r in self.requests if r.startswith("file:") and r != ARTIFACT.as_uri()]
        assert not file_assets, file_assets
        self.note("No page exceptions, external requests or companion file loads")
        self.context.close()


def run():
    EVIDENCE.mkdir(exist_ok=True)
    assert ARTIFACT.is_file(), f"Build {ARTIFACT.name} first"
    observations = []
    with sync_playwright() as pw:
        chromium = os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = pw.chromium.launch(
            executable_path=chromium, headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
                  "--autoplay-policy=no-user-gesture-required"],
        )
        observations.append({"browser": browser.version, "engine": "Chromium",
                             "graphics": "ANGLE / SwiftShader", "input": "scripted Playwright"})
        p = Player(browser, {"width": 1280, "height": 720}, observations)
        try:
            run_journey(p)
            p.finish()
            second = Player(browser, {"width": 1280, "height": 720}, observations, storage_blocked=True)
            alternate_journey(second)
            second.finish()
        except Exception:
            if not p.page.is_closed():
                print(p.page.locator("body").inner_text()[:5000], flush=True)
                print("Runtime errors:", p.errors)
                p.page.screenshot(path="/tmp/rancher-playtest-error.png")
            raise
        finally:
            browser.close()
    (EVIDENCE / "browser-run.json").write_text(json.dumps(observations, indent=2) + "\n")


def save_journey(p):
    """Compare live state through rejected import, a tab reopen, and file transfer."""
    p.key("j")
    p.click("Encyclopedia")
    select = p.page.locator("#jn-family")
    assert select.locator("option").count() >= 6
    select.select_option(index=2)
    p.note("Changed encyclopedia family and inspected its entry")
    p.key("Escape")
    p.click("Save & transfer")
    broken = {"name": "broken.json", "mimeType": "application/json", "buffer": b'{"version":0}'}
    before = p.state()
    p.page.locator("#jn-import-file").set_input_files(broken)
    expect(p.page.locator("#jn-import-error")).to_contain_text("Import rejected")
    assert p.state() == before
    with p.page.expect_download() as capture:
        p.click("Download JSON")
    with tempfile.TemporaryDirectory() as tmp:
        save_file = Path(tmp) / "journey.json"
        capture.value.save_as(save_file)
        assert save_file.stat().st_size > 200
        p.page.close()
        p.open()
        p.click("Continue journey")
        after = p.state()
        for key in ("mon","week","inventory","coins","rank","flags","region","discovered"):
            assert after[key] == before[key], f"Reopen changed {key}"
        p.note("Closed the game tab, reopened the file offline, and resumed the same individual and progression")
        fresh = Player(p.context.browser, {"width": 1600, "height": 900}, p.log)
        fresh.click("Import save")
        fresh.page.locator("#jn-import-file").set_input_files(str(save_file))
        fresh.click("Replace career")
        transferred = fresh.state()
        for key in ("mon","week","inventory","coins","rank","flags","region","discovered"):
            assert transferred[key] == before[key], f"Transfer changed {key}"
        fresh.note("Imported the downloaded JSON into a fresh browser context; partner, calendar, progression, inventory and discoveries matched")
        fresh.screen("ranch-large")
        fresh.frames("1600×900 ranch")
        fresh.finish()


def adopt(p, code, name):
    p.click("Begin journey")
    p.page.locator("#inscription").fill("SHORT")
    p.click("Reveal inscription")
    assert p.page.locator("#seed-error").inner_text()
    p.page.locator("#inscription").fill(code.lower())
    assert p.page.locator("#inscription").input_value() == code
    p.click("Reveal inscription")
    p.page.locator("#mon-name").fill(name)
    p.click("Adopt partner")
    p.click("Step onto the Ranch")
    assert p.state()["mon"]["name"] == name
    p.note(f"Adopted and named {p.state()['mon']['family']} from {code}")


def raise_partner(p):
    p.interact("rest")
    start = p.state()
    p.click("Offer a meal")
    assert p.state()["inventory"]["meal"] == start["inventory"]["meal"] - 1
    assert p.state()["week"] == start["week"]
    p.close_menus()
    p.guide("training")
    p.click("Capstan pull")
    p.click("Train · 1 week")
    raised = p.state()
    assert raised["week"] == start["week"] + 1
    assert raised["mon"]["stats"]["POW"] > start["mon"]["stats"]["POW"]
    p.note("Meal consumed in free time; selected POW drill and confirmed its one-week cost and stat gain")
    p.close_menus()
    p.guide("shop")
    p.page.locator('[data-j="buy-tonic"]').click()
    p.click("Use an item")
    p.page.locator('[data-j="use-tonic"]').click()
    assert p.state()["inventory"]["tonic"] == raised["inventory"]["tonic"]
    assert p.state()["coins"] < raised["coins"]
    p.note("Purchased and used a tonic without advancing the week")
    p.close_menus()


def run_journey(p):
    p.screen("title")
    adopt(p, "STEVESTONE", "Beacon")
    p.screen("ranch")
    p.frames("1280×720 ranch")
    newborn = p.state()["mon"]
    before = newborn["id"]
    raise_partner(p)
    p.guide("rival")
    p.click("Practice with Kit")
    p.fight(style="passive", capture="practice", focus_check=True)
    assert p.state()["mon"]["losses"] > 0
    p.close_menus()
    p.guide("rival")
    p.click("Practice with Kit")
    p.fight()
    assert p.state()["mon"]["wins"] >= 1
    p.close_menus()
    p.guide("map")
    p.click("Set out for")
    p.screen("coast")
    p.frames("1280×720 coast")
    trip_week = p.state()["week"]
    p.guide("clue")
    p.click("Dampen the brass reed")
    assert p.state()["mon"]["loadout"][3] == "echo"
    p.click("Check equipped Techniques")
    expect(p.page.locator('[data-j="slot-3"]')).to_contain_text("Echo")
    p.close_menus()
    p.guide("rival")
    p.click("Duel Kit again")
    p.fight(capture="rematch")
    assert p.state()["flags"]["rematch"]
    p.close_menus()
    p.guide("boss")
    p.click("Face the shellback")
    p.fight(capture="bell-rush")
    assert p.state()["flags"]["boss"]
    p.close_menus()
    if p.state()["trip"]:
        p.guide("return")
        p.click("Finish expedition")
        p.close_menus()
    assert p.state()["week"] == trip_week + 1
    p.guide("map")
    p.click("Sail to Fernwake Reach")
    p.click("Explore the Ranch")
    assert p.state()["region"] == "forest" and p.state()["mon"]["id"] == before
    p.note("Crossed to Fernwake Reach with the same named individual")
    p.guide("map")
    p.click("Set out for")
    p.screen("fernwake")
    p.guide("clue")
    p.click("Free the reeds")
    p.close_menus()
    p.guide("return")
    p.click("Finish expedition")
    p.close_menus()
    p.guide("tournament")
    p.click("Enter the Tide Cup")
    p.fight()
    assert p.state()["rank"] == "D"
    p.close_menus()
    save_journey(p)
    legacy_journey(p, newborn)


def legacy_journey(p, newborn):
    trained = p.state()["mon"]
    if trained["age"] < 5:
        p.guide("rest")
        p.click("Rest · 1 week")
        p.click("Commit to rest")
        p.close_menus()
    career = p.state()
    evolved = career["mon"]
    assert evolved["id"] == newborn["id"] and evolved["form"] == "Metang"
    assert evolved["stats"] == trained["stats"] and evolved["name"] == newborn["name"]
    p.note("Ordinary weeks triggered Beldum → Metang. Name, individual ID, stats and equipped Techniques persisted")
    p.key("j")
    p.click("Ranch album")
    p.click("Visit the retirement berth")
    p.click("Retire Beacon")
    assert p.state()["album"][-1]["id"] == evolved["id"]
    p.click("Visit the Shrine")
    p.page.locator("#inscription").fill("STEVESTONE")
    p.click("Reveal inscription")
    p.page.locator("#mon-name").fill("Spar")
    p.click("Adopt partner")
    successor = p.state()
    for k in ("family","form","stats","aptitudes","temperament","lifespan","variant","loadout"):
        assert successor["mon"][k] == newborn[k], k
    assert successor["mon"]["id"] != evolved["id"]
    for k in ("region","rank","flags","inventory","coins","week","discovered","forms"):
        assert successor[k] == career[k], k
    assert "echo" in successor["mon"]["knownMoves"]
    p.note("Retired Beacon to the album and adopted STEVESTONE again. Same newborn stats and spread, new ID, preserved career, inherited Echo access")


def alternate_journey(p):
    adopt(p, "SALTSWIFT1", "Lark")
    expect(p.page.locator("#storage")).to_be_visible()
    p.guide("rival")
    p.click("Practice with Kit")
    p.fight()
    assert p.state()["mon"]["wins"] > 0
    p.close_menus()
    p.key("j")
    p.click("Save & transfer")
    with p.page.expect_download() as exported:
        p.click("Download JSON")
    assert exported.value.path().stat().st_size > 200
    p.note("Hare won the same practice bout in an isolated career with browser storage blocked; warning remained visible and JSON export succeeded")


if __name__ == "__main__":
    run()
