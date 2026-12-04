"""Render a newborn from each rig in the real Shrine and capture its silhouette."""
import io
import os
import shutil
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect
from play_bundle import EVIDENCE, Player


def main():
    names = ["Jell", "Hare", "Pichu", "Beldum", "Torchic",
             "Treecko", "Squirtle", "Lapras", "Trapinch", "Bulbasaur"]
    sheet = Image.new("RGB", (1000, 434), "#123c42")
    captions = ImageDraw.Draw(sheet)
    with sync_playwright() as pw:
        exe = os.getenv("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = pw.chromium.launch(executable_path=exe, headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        player = Player(browser, {"width":1280,"height":720}, [])
        player.click("Begin journey")
        page = player.page
        rigs = set()
        for index,name in enumerate(names):
            family = page.evaluate("name => Career.families.find(f => f.name === name)", name)
            page.locator("#inscription").fill(family["code"])
            player.click("Reveal inscription")
            expect(page.locator("#mon-name")).to_have_value(name)
            page.evaluate("""() => new Promise(done => {
                let active = 0, previous = performance.now();
                function settle(t) {
                    active += Math.min(.1, Math.max(0, (t - previous) / 1000));
                    previous = t;
                    if (active >= .65) done(); else requestAnimationFrame(settle);
                }
                requestAnimationFrame(settle);
            })""")
            capture = page.screenshot(clip={"x":660,"y":166,"width":400,"height":386})
            model = Image.open(io.BytesIO(capture)).convert("RGB").resize((200,193), Image.Resampling.LANCZOS)
            x = index % 5 * 200
            y = index // 5 * 217
            sheet.paste(model, (x,y))
            captions.text((x+9,y+198), name+"  /  "+family["rig"], fill="#ffe7af")
            rigs.add(family["rig"])
        assert len(rigs) == 10
        assert page.evaluate("document.querySelector('#world').getContext('webgl').getError()") == 0
        player.finish()
        browser.close()
    EVIDENCE.mkdir(exist_ok=True)
    sheet.save(EVIDENCE/"shrine-rigs.jpg", quality=92)
    print("Captured ten Shrine rigs")


if __name__ == "__main__":
    main()
