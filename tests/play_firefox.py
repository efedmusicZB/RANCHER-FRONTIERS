"""Open the shipped local file with Firefox's network emulation set offline.

Needs Firefox with WebDriver BiDi emulation.setNetworkConditions support, Python
websockets >=15, and a desktop display with WebGL. Set FIREFOX to select the
executable. On Linux CI use xvfb-run -a python3 tests/play_firefox.py.
All browser data is kept in a disposable test profile.
"""
from contextlib import contextmanager
from pathlib import Path
import hashlib
import json
import os
import shutil
import socket
import subprocess
import tempfile
import time

from websockets.sync.client import connect

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "RANCHER_FRONTIERS.html"
ESCAPE = "\ue00c"


class Browser:
    def __init__(self, connection):
        self.connection = connection
        self.sequence = 0
        self.events = []

    def call(self, method, **params):
        self.sequence += 1
        self.connection.send(json.dumps({"id": self.sequence, "method": method, "params": params}))
        while True:
            reply = json.loads(self.connection.recv(timeout=30))
            if reply["type"] == "event":
                self.events.append(reply)
                continue
            assert reply["id"] == self.sequence
            if reply["type"] == "error":
                raise RuntimeError(f"{method}: {reply['error']} {reply['message']}")
            return reply["result"]

    def open_offline(self):
        caps = self.call("session.new", capabilities={})["capabilities"]
        self.context = self.call("browsingContext.create", type="tab")["context"]
        self.call("emulation.setNetworkConditions", networkConditions={"type": "offline"})
        self.call("session.subscribe", events=["network.beforeRequestSent", "log.entryAdded"],
                  contexts=[self.context])
        self.call("browsingContext.setViewport", context=self.context, viewport={"width": 1280, "height": 720})
        self.call("browsingContext.navigate", context=self.context, url=GAME.as_uri(), wait="complete")
        assert self.js("location.href") == GAME.as_uri()
        assert self.js("navigator.onLine") is False
        assert self.js("!!document.querySelector('#world').getContext('webgl')")
        renderer = self.js("""(() => {
          const gl = document.querySelector('#world').getContext('webgl');
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
        })()""")
        return {"browser": f"Firefox {caps['browserVersion']}", "renderer": renderer}

    def js(self, expression):
        response = self.call("script.evaluate", expression=f"JSON.stringify({expression})",
                             target={"context": self.context}, awaitPromise=False)
        if response["type"] != "success":
            raise AssertionError(response)
        return json.loads(response["result"]["value"])

    def wait(self, expression, timeout=30):
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            result = self.js(expression)
            if result:
                return result
            time.sleep(.12)
        raise AssertionError(f"Timed out waiting for {expression}. Visible: {self.js('document.body.innerText')}")

    def press(self, value, hold=40):
        self.call("input.performActions", context=self.context,
                  actions=[{"id": "kb", "type": "key", "actions": [
                      {"type": "keyDown", "value": value}, {"type": "pause", "duration": hold},
                      {"type": "keyUp", "value": value}
                  ]}])

    def click(self, text=None, *, selector=None):
        element = (f"document.querySelector({json.dumps(selector)})" if selector else
                   f"[...(document.querySelector('#pane-wrap:not([hidden])') || document).querySelectorAll('button')].find(e => e.offsetWidth && e.innerText.includes({json.dumps(text)}))")
        x, y = self.wait("""(() => {const el = """ + element + """;
          if (!el || !el.offsetWidth) return false; el.scrollIntoView({block:'nearest'});
          const r=el.getBoundingClientRect();
          return [Math.round(r.x+r.width/2), Math.round(r.y+r.height/2)];
        })()""")
        self.call("input.performActions", context=self.context,
                  actions=[{"id":"mouse", "type":"pointer", "parameters":{"pointerType":"mouse"},
                            "actions":[{"type":"pointerMove", "x":x, "y":y},
                                       {"type":"pointerDown", "button":0}, {"type":"pointerUp", "button":0}]}])

    def guide(self, station):
        self.press("m")
        self.click(selector=f'button[data-route="{station}"]')
        if self.js("!document.querySelector('#pane-wrap').hidden"):
            return
        self.wait(f"World.near()?.id === {json.dumps(station)}", timeout=60)
        self.press("e")

    def close_menus(self):
        for _ in range(8):
            if self.js("document.querySelector('#pane-wrap').hidden"):
                return
            self.press(ESCAPE)
        raise AssertionError("Could not dismiss the panel")

    def check_requests(self):
        urls = [e["params"]["request"]["url"] for e in self.events if e["method"] == "network.beforeRequestSent"]
        # Firefox can omit local file channels from its BiDi network events.
        navigations = self.js("performance.getEntriesByType('navigation').map(e=>e.name)")
        assert self.js("location.href") == GAME.as_uri()
        assert navigations in ([GAME.as_uri()], ["document"]), navigations
        resources = self.js("performance.getEntriesByType('resource').map(e=>e.name)")
        assert not resources, resources
        assert all(url == GAME.as_uri() for url in urls), urls
        errors = [e["params"] for e in self.events if e["method"] == "log.entryAdded"
                  and e["params"].get("level") == "error"]
        assert not errors, errors
        return len(navigations)


@contextmanager
def launch(executable, temp):
    profile = temp / "profile"
    profile.mkdir(exist_ok=True)
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        port = probe.getsockname()[1]
    with (temp / "firefox.log").open("a+") as log:
        process = subprocess.Popen([executable, "--no-remote", "--profile", profile,
                                    "--remote-debugging-port", str(port), "about:blank"],
                                   stdout=log, stderr=log, env={**os.environ, "XDG_CACHE_HOME": str(temp / "cache")})
        connection = None
        try:
            for _ in range(100):
                try:
                    connection = connect(f"ws://127.0.0.1:{port}/session", proxy=None)
                    break
                except OSError:
                    if process.poll() is not None:
                        break
                    time.sleep(.1)
            if connection is None:
                log.seek(0)
                raise RuntimeError("Firefox did not start. " + log.read()[-2000:])
            player = Browser(connection)
            yield player
            player.call("browser.close")
            process.wait(timeout=25)
        finally:
            if connection:
                connection.close()
            if process.poll() is None:
                process.terminate()
                process.wait(timeout=15)


def trip(player):
    player.click("Begin journey")
    player.click("Adopt partner")
    player.click("Ladle the kelp broth")
    player.click("Begin the week")
    fresh = player.js("App.state")
    before = player.js("World.position()")
    player.press("w", hold=350)
    after = player.js("World.position()")
    assert (before["x"], before["z"]) == (after["x"], after["z"])
    player.click(selector='button[data-route="training"]')
    player.click("Capstan pull")
    player.click("Train · 1 week")
    player.click("Begin week 2")
    assert player.js("App.state.week") == fresh["week"] + 1
    assert player.js("App.state.mon.stats.POW") > fresh["mon"]["stats"]["POW"]
    player.click("Adventure")
    before = player.js("World.position()")
    player.press("w", hold=400)
    after = player.js("World.position()")
    assert (after["x"], after["z"]) != (before["x"], before["z"])
    player.guide("works")
    player.click("Take the pool-pup rescue")
    player.close_menus()
    player.guide("ship")
    player.click("Cast off")
    player.click("Land at Brinewake")
    player.click("Step ashore")
    player.guide("net")
    player.click("Borrow the cork sling")
    player.close_menus()
    player.guide("pool")
    player.click("Float Minnow out")
    player.close_menus()
    player.guide("clue")
    player.click("Dampen the brass reed")
    assert player.js("App.state.mon.loadout[3]") == "echo"
    player.close_menus()
    player.guide("wild")
    player.click("Accept the challenge")
    player.wait("Battle.isActive()")
    initial_guts = player.js("Battle.view().player.guts")
    player.press("4")
    assert player.js("Battle.view().player.guts") < initial_guts
    player.press(ESCAPE)
    player.click("Call partner back")
    player.click("Back to the trail")
    player.guide("return")
    player.click("Finish expedition")
    player.press(ESCAPE)
    player.click("Adventure")
    player.guide("works")
    player.click("Build the Tidepool Nursery")
    player.close_menus()
    assert player.js("World.stations().some(p=>p.id==='nursery')")
    player.press("m")
    player.click("Return to raising")
    state = player.js("App.state")
    assert state["week"] == fresh["week"] + 2 and state["flags"]["echo"] and state["trip"] is None
    assert state["roaming"] is False and state["projects"]["nursery"] == 3
    return state


def main():
    executable = os.getenv("FIREFOX") or shutil.which("firefox-esr") or shutil.which("firefox")
    if not executable:
        raise SystemExit("Set FIREFOX to a Firefox executable with WebDriver BiDi offline emulation.")
    digest = hashlib.sha256(GAME.read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory(prefix="windlass-offline-file-") as temp:
        directory = Path(temp)
        with launch(executable, directory) as player:
            result = player.open_offline()
            state = trip(player)
            first = player.check_requests()
        with launch(executable, directory) as player:
            player.open_offline()
            player.click("Continue journey")
            assert player.js("App.state") == state and player.js("App.mode") == "ranch"
            assert player.js("World.stations().some(s => s.id === 'rival')")
            second = player.check_requests()
    assert hashlib.sha256(GAME.read_bytes()).hexdigest() == digest, "Bundle changed during validation. Rerun."
    result.update(artifact=GAME.name, sha256=digest, url_scheme="file", navigator_onLine=False,
                  journey=["adopt", "monthly meal", "POW training", "ranch walk", "board Windlass", "shore expedition", "Echo discovery",
                           "wild duel", "use Echo", "call partner back", "return to Ranch", "sling rescue", "build Tidepool Nursery"],
                  browser_processes=2, partner=state["mon"]["name"], week=state["week"],
                  full_state_equal_after_browser_restart=True, document_navigations=[first, second],
                  external_requests=0, companion_file_requests=0, console_errors=0)
    out = ROOT / "evidence" / "voyage-firefox.json"
    out.write_text(json.dumps(result, indent=2) + "\n")
    print(out.read_text(), end="")


if __name__ == "__main__":
    main()
