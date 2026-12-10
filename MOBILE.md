# Playing FRONTIERS on your phone

**[Open the live game](https://efedmusiczb.github.io/RANCHER-FRONTIERS/)**. In Controls & sound, look for **Pocket Ranch · RF-0.5.0**. The first transition from Crossings may require closing every FRONTIERS tab and installed window after opening online, then reopening. Subsequent updates appear in Settings when available.

## Pocket Ranch physical check

1. Continue the existing career in the same browser or installed app. Check partner, week and current outing. Export a backup in Save & transfer.
2. In portrait, open the Ranch desk, preview a drill and back out. In landscape, swipe a long menu to the very end. Back should stay above the home indicator.
3. Tap the ground, drag to look, then hold the ground and lift. Only the first gesture should start a walk. In a free spar, hold Approach, tap a Technique with the other thumb and switch apps. The duel should wait for Resume.
4. At home, open Controls & sound and check for updates. Restart if one is ready. After Offline copy ready appears, reopen in airplane mode and confirm the same partner and week.

## Keep it in your pocket

- On **iPhone**, open Safari’s Share menu and choose **Add to Home Screen**. If offered, enable **Open as Web App**.
- On **Android**, open Chrome’s menu and choose **Install app** or **Add to Home screen**. Settings in the game also offers an install button when Chrome makes one available.
- Open the icon once while connected. In the game’s **Settings → Home Screen & offline play**, wait for **Offline copy ready on this device**. The next launch can start in airplane mode.

The six files in the mobile web ZIP belong together in one folder on a private HTTPS host. Open the folder’s URL with its trailing slash. A static file server is sufficient. Keep the URL stable for the same career. The Cloud preview uses the `mobile` folder on port `3000`. The environment owner can enable that port under **Edit Environment → HTTP Previews → Apply to this chat**.

For a quick test at home, unzip the web ZIP on your computer, open a terminal in the extracted folder and run the command below. With your phone on the same Wi-Fi, open `http://YOUR-COMPUTER-LAN-IP:3000/`. Home Screen offline installation on a phone requires HTTPS.

```sh
python3 -m http.server 3000
```

The separate **RANCHER_FRONTIERS.html** is the complete double-click edition for a desktop browser. Both editions build with `node tools/build.mjs`.

## Controls and saves

| In play | Touch |
| --- | --- |
| Walk and look | Tap the ground to walk to the ring. Drag across the scene to turn the camera. Jump and Recenter are on the lower rail. |
| Visit a place | At home, tap **Ranch desk** to act immediately, or tap a station in the world to walk there. On an outing, tap a landmark or use **Route book**. The visit opens on arrival. |
| Raise a partner | Tap a seal at the Shrine to use its inscription and default name. You can also enter a code and name with the phone keyboard. Drills and expeditions preview their week cost before confirmation. |
| Duel | Hold **Retreat** or **Approach** on the left. Tap any of the four Techniques on the right. Each card shows its range, GUTS cost and availability. The two-bar button pauses the bout. |
| Take a break | **Menu** opens the travel desk. Backgrounding the game pauses a live duel. Returning to the same tab lets you resume explicitly. If the browser closes, Continue restores the career at the approach to the encounter. |
| Transfer a career | Open **Journal → Save & transfer → Download JSON**. **Share backup** appears when the browser supports sharing files. Choose **Import save** on the receiving device. |

Progress saves after raising choices, discoveries, purchases and resolved bouts. The game also remembers your last walking position on the device. Export before clearing browser data or moving from a browser tab to a Home Screen installation that opens a separate save store. A career on another device moves through JSON. A storage warning leaves the session playable with manual export.

## Verification

| Test environment | Observed |
| --- | --- |
| Chromium 156 with Pixel 7 touch emulation | At 412 × 839, a ground tap moved the rancher and a landmark tap opened a visit. Holding Approach and pressing a second finger on Tap Strike spent its 11 GUTS once. The journey fed and trained Jell, found Echo, entered a wild duel and returned in week three. |
| Chromium 156 with iPhone 13 touch emulation | The same trip worked at 390 × 664 and after rotating to 844 × 390. A JSON exported through the game restored the whole career in a fresh browser context. |
| WebKitGTK 2.52.6 on Linux | The WebKit renderer completed adoption, feeding, training, the overlook discovery, Salt Bolt, return and week-three reload at exactly 390 × 664. Its WebDriver used mouse activation with the touch layout selected. |
| Desktop Firefox 153.5.1 | The standalone file opened directly from disk offline. Keyboard input took Jell to the coast, into a bout, and home to build the nursery. The complete career matched after two separate Firefox processes, with zero companion-file requests or console errors. |
| Layout and performance | At 320 × 568 and 667 × 320, all four Techniques, both distance controls and pause were reachable with targets of at least 44 CSS pixels. A simulated landscape cutout left 34 px at the left, 21 px at the right and 13 px below the controls. One balanced 851 × 393 Ranch view rendered **27.8 FPS** across 64 frames on ANGLE SwiftShader, with a 33.1 ms median. |

Phone rendering targets 30 frames per second. Balanced quality uses an 80% internal resolution, a smaller shadow map and bounded model caching. Menus reduce background drawing. A hidden tab suspends the frame loop and audio scheduler. Full and reduced effects remain available in Settings.

The Android and iPhone input journeys used a temporary HTTPS origin. Both restored exported JSON in a fresh profile. After shutting down the HTTPS server and the first browser process, each launched offline from cache and restored the identical week-three career. Rotation and scripted lifecycle events exercise in-tab suspension. A browser-generated page-hide event in each run confirmed that an active duel paused before the page closed. All 25 automated logic checks passed, including routes around obstacles. On the desktop, the simulated standard pad still navigated the title, adopted a partner, walked, fired slot three and paused. A week-two save exported from Windlass Encore retained the partner, raising result, calendar and inventory.

Physical iPhone Safari and Android Chrome still need hands-on checks for Home Screen installation, Files/share sheets, software keyboard behavior, audio after a call, thumb comfort and sustained hardware frame rate.

[Portrait Ranch](evidence/mobile-ranch.png) · [Coast](evidence/mobile-field.png) · [Landscape duel](evidence/mobile-duel.png) · [Portrait duel](evidence/mobile-duel-portrait.png)

[Android record](evidence/mobile-android.json) · [iPhone viewport record](evidence/mobile-iphone.json) · [WebKit record](evidence/mobile-webkit.json) · [Layout and timing](evidence/mobile-layout.json) · [Desktop local file](evidence/mobile-firefox-file.json) · [Earlier-save import](evidence/mobile-previous-saves.json)

```sh
node tools/build.mjs
node --test tests/*.test.cjs
python3 tests/play_mobile.py
python3 tests/check_phone_layout.py
python3 tests/play_webkit_phone.py
```

The release fingerprints are SHA-256 `5c0142ab77820e1b2332199d7a8931fbeb688b4d6707c2ade5f8c90a6fe7f98b` for the standalone and `7d16d81d44f653542a81bc57b976d89b50cf57c3d009cb5b1e19bcf4c934ce0e` for the hosted index.

The build uses the Node standard library. The Chromium checks use Python Playwright, Chromium and OpenSSL. The independent WebKit check uses WebKitWebDriver, MiniBrowser and a graphical display. All test careers use temporary profiles.

### Pocket Ranch release verification

Chromium touch automation checked long-press and pinch cancellation and kept Back visible after scrolling a short landscape viewport. Linux WebKitGTK completed the week-three journey at 390 × 664. Offline Firefox reopened the same desktop career. A separate update test moved a Crossings career through a rejected partial deployment, installed a complete update from Ranch Settings and restored the exact career offline. Run `python tests/play_pocket_gestures.py` and `python tests/play_pocket_update.py` against the built files. Physical RF-0.5.0 acceptance remains open.
