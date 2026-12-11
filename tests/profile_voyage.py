"""Measure frame scheduling and 3D draw submission and streaming during a real plotted voyage."""
import hashlib
import json
import shutil

from playwright.sync_api import sync_playwright
from play_mobile import EVIDENCE, GLES, ROOT, tap, visit

BUILD = ROOT / "RANCHER_FRONTIERS.html"
URL = "http://localhost/helm-profile"


def measure(page):
    page.route(URL, lambda route: route.fulfill(
        content_type="text/html", body=BUILD.read_bytes()))
    page.goto(URL)
    tap(page, "Begin journey")
    tap(page, "Adopt partner")
    tap(page, "Ladle the kelp broth")
    tap(page, "Begin the week")
    tap(page, "^Adventure")
    visit(page, "ship")
    tap(page, "Cast off")
    page.evaluate("""() => {
      window.seaSamples=[];
      const draw=SeaView.render;
      SeaView.render=(...args)=>{
        const start=performance.now(),value=draw(...args);
        window.seaSamples.push({time:performance.now()-start,...SeaView.stats()});
        return value;
      };
    }""")
    page.locator("#sea-course").select_option("dunes")
    return page.evaluate("""() => new Promise(resolve=>{
      const frames=[];
      let last;
      function percentile(times){
        times.sort((a,b)=>a-b);
        const round=n=>Math.round(n*10)/10;
        return {median:round(times[Math.floor(times.length*.5)]),p95:round(times[Math.floor(times.length*.95)])};
      }
      function sample(t){
        if(last!==undefined)frames.push(t-last);
        last=t;
        if(frames.length<150)requestAnimationFrame(sample);
        else resolve({
          browser_frame_intervals_ms:percentile(frames),
          sea_submit_ms:percentile(seaSamples.map(sample=>sample.time)),
          render_frames:seaSamples.length,
          max_cached_tiles:Math.max(...seaSamples.map(sample=>sample.cachedTiles)),
          max_streamed_per_frame:Math.max(...seaSamples.map(sample=>sample.streamed)),
          max_visible_tiles:Math.max(...seaSamples.map(sample=>sample.visibleTiles)),
          max_triangles:Math.max(...seaSamples.map(sample=>sample.triangles)),
          target_at_end:App.state.trip.voyage.target
        });
      }
      requestAnimationFrame(sample);
    })""")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=GLES)
        context = browser.new_context(viewport={"width":390,"height":664}, has_touch=True,
                                      is_mobile=True, offline=True)
        page = context.new_page()
        data = measure(page)
        assert data["target_at_end"] == "dunes"
        assert data["render_frames"] > 15 and data["max_streamed_per_frame"] <= 3
        assert data["max_cached_tiles"] <= 44
        data.update(
            browser=browser.version,
            viewport=page.viewport_size,
            environment="Headless Chromium phone emulation on cloud Linux with SwiftShader",
            artifact_sha256=hashlib.sha256(BUILD.read_bytes()).hexdigest(),
        )
        browser.close()
    print(json.dumps(data, indent=2))
    (EVIDENCE / "voyage-performance.json").write_text(json.dumps(data, indent=2) + "\n")
