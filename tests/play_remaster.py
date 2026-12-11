"""Play the inland survey, cross a biome boundary and measure the moving game."""
import hashlib
import json
import os
import shutil
from playwright.sync_api import expect, sync_playwright
from play_mobile import EVIDENCE, GLES, ROOT, state, tap, until, visit

BUILD = ROOT / "RANCHER_FRONTIERS.html"
URL = "http://localhost/mischara-remaster"


def run(page):
    page.route(URL, lambda route: route.fulfill(content_type="text/html", body=BUILD.read_bytes()))
    page.goto(URL)
    tap(page, "Begin journey")
    tap(page, "Adopt partner")
    tap(page, "Ladle the kelp broth")
    tap(page, "Begin the week")
    tap(page, "^Adventure")
    visit(page, "ship")
    tap(page, "Cast off")
    original = state(page)
    expect(page.locator("#voyage-host")).to_have_attribute("data-renderer", "webgl")
    page.locator("#sea-pace").select_option("passage")
    page.locator("#sea-course").select_option("amber")
    expect(page.locator("#sea-course-state")).to_have_text("Moored at Amberwilds", timeout=100000)
    tap(page, "Land at Amberwilds")
    tap(page, "Walk inland")
    until(page, lambda: page.evaluate("App.mode==='overland' && World.landscapeStats().draws>8"))
    page.evaluate("""() => {
      window.frames=[];window.draws=[];
      const tick=World.tick;
      World.tick=(...args)=>{const t=performance.now(),v=tick(...args);
        if(App.mode==='overland' && document.querySelector('#pane-wrap').hidden)
          draws.push({ms:performance.now()-t,...World.landscapeStats()});return v;};
      let last;
      function sample(t){if(last && App.mode==='overland' && document.querySelector('#pane-wrap').hidden)
        frames.push(t-last);last=t;requestAnimationFrame(sample);} requestAnimationFrame(sample);
    }""")
    page.wait_for_timeout(900)
    page.screenshot(path=EVIDENCE/"remaster-copperleaf.png", scale="css")
    visit(page, "village-amber")
    tap(page, "Take the survey")
    tap(page, "^Continue")
    visit(page, "habitat-amber")
    tap(page, "Record the observation")
    tap(page, "^Continue")
    before = state(page)
    frames, draws = page.evaluate("([frames,draws])")
    page.reload()
    tap(page, "Continue journey")
    resumed = state(page)
    assert resumed["trailSurveys"] == {"amber": 2}
    assert abs(resumed["trip"]["overland"]["x"] - before["trip"]["overland"]["x"]) < .05
    visit(page, "village-amber")
    tap(page, "Mark the keeper")
    tap(page, "^Continue")
    assert state(page)["coins"] == before["coins"] + 8
    page.locator("#route").tap()
    tap(page, "Study the globe")
    page.screenshot(path=EVIDENCE/"remaster-atlas.png", scale="css")
    page.locator(".close-pane").tap()
    while page.locator("#pane-wrap").is_visible():
        page.locator(".close-pane").tap()
    # The two ports share the same landmass. Cross the district boundary on foot.
    visit(page, "gate-mire")
    tap(page, "Enter Tallowfen")
    reached = state(page)
    assert page.evaluate("App.mode") == "mire"
    assert reached["trip"]["id"] == original["trip"]["id"]
    assert reached["trip"]["life"] == original["trip"]["life"]
    assert reached["trip"]["pack"] == original["trip"]["pack"] and reached["week"] == 1
    assert reached["trip"]["homePort"] == "coast" and reached["mon"]["id"] == original["mon"]["id"]
    visit(page, "return")
    tap(page, "Finish expedition")
    tap(page, "Begin week 2")
    assert state(page)["week"] == 2 and state(page)["region"] == "coast"
    tap(page, "^Field journal")
    expect(page.locator("#pane")).to_contain_text("Survey complete")
    tap(page, "^Encyclopedia")
    page.locator("#jn-family").select_option(label="Charjo")
    page.screenshot(path=EVIDENCE/"remaster-charjo.png", scale="css")
    metrics=page.evaluate("""([frames,draws]) => {
      const q=(v,p)=>Math.round(v.sort((a,b)=>a-b)[Math.floor(v.length*p)]*10)/10;
      return {raf_samples:frames.length, raf_median_ms:q(frames,.5),raf_p95_ms:q(frames,.95),
        render_samples:draws.length,render_cpu_median_ms:q(draws.map(d=>d.ms),.5),
        render_cpu_p95_ms:q(draws.map(d=>d.ms),.95),max_cached:Math.max(...draws.map(d=>d.cached)),
        max_built:Math.max(...draws.map(d=>d.built)),max_triangles:Math.max(...draws.map(d=>d.triangles))};
    }""", [frames, draws])
    assert metrics["render_samples"]>15 and metrics["max_built"]<=2 and metrics["max_cached"]<=72
    return {"arrival":"Amberwilds","walked_to":"Tallowfen","survey":"Copperleaf Fold",
            "saved_on_trail":True,"week_after_return":2,"performance":metrics}


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),args=GLES)
        page=browser.new_page(viewport={"width":390,"height":664},has_touch=True,is_mobile=True,offline=True)
        errors=[]
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            report=run(page)
            assert not errors,errors
        except BaseException:
            print("Errors:",errors,"Scene:",page.locator("#game").get_attribute("data-scene"),
                  "Panel:",page.locator("#pane").inner_text(),flush=True)
            raise
        report.update(browser=browser.version,viewport=page.viewport_size,
                      environment="Windows headless Chromium phone emulation, ANGLE SwiftShader",
                      sha256=hashlib.sha256(BUILD.read_bytes()).hexdigest())
        print(json.dumps(report,indent=2))
        (EVIDENCE/"remaster-touch.json").write_text(json.dumps(report,indent=2)+"\n")
        browser.close()
