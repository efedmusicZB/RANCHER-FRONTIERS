# Runnable checkpoints

All stages build from the repository root with `node tools/build.mjs`. Each produces `RANCHER_FRONTIERS.html`.

**Current checkpoint — RF-0.10.0.** Play the Amberwilds–Tallowfen route from the [remaster guide](REMASTER.md). Extend geography in `src/overland.js`, streamed scenery in `src/landscape.js` and shared breed anatomy in `src/wildlife-art.js`. Keep the original quest quarters accessible through their gates. Re-run the mobile journey, offline update and land regression tests before the next release.

| Stage | Verified at the time | Next step recorded at that stage |
| --- | --- | --- |
| First playable harbor | The bundled game supported adoption, a walkable Ranch, a coastal encounter, return and portable saves. | Finish Kit's rematch and the ferry encounter. |
| The Bell at Brinewake | The scripted opening reached Fernwake, won promotion to D and transferred the same career to a fresh context. | Give combat clearer windups, travel and recoil. |
| Cel-shaded harbor | The ferry arena, material shaders, silhouettes, animated rigs and impact pass were playable. Offline Firefox restored the entire career after a full process restart. | Broaden the voyage and change Technique presentation. |
| Inland cinematic update | Techniques cut to an exclusive attack and response. Five regions and six cups were available. An isolated input run signed a dispatch, found the far beacon, repaired the lift and convoy, and reached the signal trial at Bellmarket. | Bring adventure consequences back aboard the Windlass. |
| Windlass Quests | Two field commissions build the Tidepool Nursery and Lantern Loft. A browser player fitted out the loft, equipped Starfall Stamp and used the new shot. The seeded six-cup run and all 22 logic tests passed. Offline Firefox restored the week-three nursery, partner and inventory after quitting. | Take the two quest routes through a hands-on playtest. For the next animation pass, compare the anticipation and recovery of a light kick, a Wither pulse and the heavy Starfall landing on a desktop GPU. |
| Windlass Encore | Jell’s Anchor Drop and Suezo’s Hollow Note use distinct anticipation, camera, sound and impacts in Kit’s first free spar. Offline save and three older-file imports are covered in the report. | Try both first-week spars on a hardware GPU and tune the camera for the larger evolved rigs. |
| Mobile Adventure | Touch raising, route visits, two-thumb combat, JSON transfer and offline Home Screen caching are playable. Firefox reopened the standalone. Linux WebKit played to week three at phone width. | Test the installation and a full interruption on physical iPhone and Android hardware. |
| Stillwater | The monthly table, local schools, testimony and hidden home are playable in both editions. The class in the field settles the outing in one week. | Get an unassisted player to follow Nera’s hint to the cleft and check touch paths on a physical phone. |
| Crossings | Direct pickups, schools in the field, the passing pocket, two hearing routes and a scouted cup ladder are playable. | Observe an unassisted player at the passing pocket and an A-to-S promotion on a physical controller. |

## Pocket Ranch checkpoint

RF-0.5.0 ships the fixed phone menu footer, gesture handling, Ranch desk priorities and safe update flow. Run `python tests/play_pocket_gestures.py` and `python tests/play_pocket_update.py` after the normal build. Next, observe the physical Safari and Home Screen checklist in MOBILE.md. Use the results to prioritize battle HUD readability and partner feedback during raising.

## Ranch Life checkpoint

RF-0.6.0 completes the structured raising loop, monthly feeding, physical ship departure and expedition LIFE. The bundled offline file and the Pages app build together with `node tools/build.mjs`. [First outing, test commands and physical phone check](RANCH-LIFE.md)

Next, use the physical checklist to verify weekly raising and a two-port outing on an iPhone. For the planned original wildlife pass, use the existing model, companion interaction and encounter hooks. Keep the calendar, voyage and career save behavior covered by the release tests.

## Pocket Pals checkpoint

RF-0.7.0 adds the original Mischara roster, Amberwilds, the globe chart and ranch relocation. Data lives in `src/wildlife.js` and `src/mischara.js`. `src/wildlife-art.js` drives both the procedural meshes and the Encyclopedia portraits. Build with `node tools/build.mjs`. [New player routes, verification and remaining work](MISCHARA.md)

Resume with physical mobile feedback on the Amberwilds trip and Bankrise. Add future regional forms through the breed and biome records so the same anatomy, save and travel rules apply.

## World of Mischara checkpoint

RF-0.8.0 introduces shared sphere geography in `src/planet.js`, helm and chart in `src/voyage.js`, and port and host definitions in `src/mischara.js`. Build with `node tools/build.mjs`; run the world journey against the resulting HTML. [Sailing controls, calendar and tests](WORLD.md)

Next, use the physical phone checklist to tune steering and expand the variety of shore jobs without increasing the time needed to reach a berth. Keep ship collision and atlas geography on the same surface if introducing larger shore scenes.

## The Mischaran Voyage checkpoint

RF-0.9.0 connects the helm in `src/sea-view.js` and `src/voyage.js` to `src/planet.js`. Geography and dock records live in `src/mischara.js`. The voyage ledger in `src/career.js` distinguishes temporary visits, fast travel, settling at the expedition origin and explicit relocation. Build with `node tools/build.mjs`. Run the rules suite, touch journey, physical cup journey, PWA update test and isolated profile listed in [VOYAGE.md](VOYAGE.md).

Start the next pass by checking manual sailing, touch suspension and Home Screen updates on hardware. Use those results to tune helm response and frame pacing. Then build out two settlements on the same landmass using separate dock records and shared biome progression. Keep the globe, collision and dock list on the same geometry.

## Resume earlier chapters

See [CROSSINGS.md](CROSSINGS.md) for the Crossings chapter and its test commands. See [STILLWATER.md](STILLWATER.md) for this chapter and its test commands. The current touch controls, browser records and phone instructions are in [MOBILE.md](MOBILE.md). Build both editions with `node tools/build.mjs`. Open `mobile/index.html` through HTTPS for the installable edition, or `RANCHER_FRONTIERS.html` directly for the standalone. To replay the two starter attacks, run `python3 tests/play_starters.py`. To reproduce the shipyard journey, run `python3 tests/play_commissions.py`. To visit it yourself, open the route book on the Ranch, choose **Windlass shipyard**, then interact with Pip.

The commission ledger and its legacy defaults live in `src/commissions.js`. `src/shipyard.js` builds the quest landmarks and permanent home stations. `src/main.js` connects them to travel, dialogue and encounters. Starfall's rules, movement and camera are in `src/battle.js` and `src/duel-art.js`.
