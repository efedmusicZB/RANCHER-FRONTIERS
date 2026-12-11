# The Mischara Remaster · RF-0.10.0

## First walk

From the Ranch desk choose **Adventure**, then find the **Landward trailhead** in the route book. Pack Potions and leave on foot. From the Windlass, choose **Land at** and then **Walk inland**. **Step ashore** enters the original harbor district, where the trailhead also leads inland.

Try Copperleaf Fold in Amberwilds. Follow the sign to Miri, take her survey, observe the reedbed hollow and bring the observation back for eight coins. The route book lists nearby places. Tap a card to walk there on a phone. On a keyboard, choose the route and press E on arrival. Interact with a rideable partner and choose **Ride together**. The atlas shows your position as you walk. The Field Journal remembers the keeper's request across visits and weeks.

The gate at Tallowfen is on the same landmass as the Amberwilds gate. Walk or ride there and enter the harbor. Other continents require a crossing. At an unmarked beach, the route book offers **Board the Windlass here**. At sea, approach an unmarked coast until **Land on this beach** appears. Using the tender keeps the expedition open. **Finish expedition** and explicit relocation retain the established one-week settlement rules.

## At the helm

Hold up to sail ahead, left or right to turn the bow, and down to go astern. The arrows, WASD and standard controller use the same ship-relative controls. Manual input takes over a plotted course. **Drift**, **Cruise** and **Passage** change both manual and assisted travel speed. Cruise plots at a maximum of 0.0614 radians per simulation second, compared with 0.55 in RF-0.9.0. Earned ranch fast travel remains available on the globe.

## Art and geography

Each of the fifteen biome harbors now has an inland settlement and a Wildlife observation site. The shore, village and habitat are joined by walkable trails. Regional kits include the drying frames at Sailcloth Row, Copperleaf Fold's autumn roofs, the ovens at Ochre Kilns and the signal lamps at Bluewick Steps. Nine outer harbor districts gained regional buildings. Outside these routes, the initial landscape is quieter procedural wilderness.

The terrestrial projection uses four scene units per geographic degree. Shoreline collision, the helm and the globe all sample the same underlying height field. Walking scale varies with latitude. Legacy quest quarters and ranch grounds load as local scenes. Terrain tiles cover 20 × 20 scene units. The renderer clips the active neighborhood against the camera frustum, uploads up to two tiles per draw and evicts beyond 72 cached tiles. Distant Wildlife and keepers have no active simulation.

Napybara, Snoball and Charjo use continuous coat sections for their silhouettes. Snoball has a fuller winter body, cheek fur and broader feet. Charjo opens throat fans and Tidefan Charjo has a broad membrane and tail keel. Try **CHARJO0001** and **TIDEFAN001** at the Shrine. The existing v2 arbitrary-inscription pool stays fixed at 25 breeds. New named seals carry their own recipe version. The release contains 26 original Wildlife breeds and 39 regional and home forms in total.

The regional habitat design follows the autumn woodland and cold-highland directions in the MOONMONS atlas. Settlement names, work, geography and the interpretation of Charjo here are provisional Pocket Pals designs. All new models and audio were authored procedurally. Combat presentation uses the existing Technique timeline. [MOONMONS habitat atlas](https://github.com/efedmusicZB/MOONCATSLAB/blob/6151c2a146df193e5eb7e68b6a2644ca462d8349/MOONCAT/BIBLE/standalone/MOONMONS_WILDLIFE_HABITAT_AND_REGIONAL_VARIANTS_ATLAS.md)

## Verification

Build with `node tools/build.mjs` and run `node --test tests/*.test.cjs`. For the release journey use Python Playwright and `python tests/play_remaster.py`. Set `CHROMIUM` to a Chromium-family executable when needed. The journey adopts a partner, sails to Amberwilds, completes a survey across a reload, walks to Tallowfen and returns to the departure ranch. It samples the JavaScript render call separately from browser animation callbacks. The phone viewport caps gameplay draws at 30 Hz. Neither measurement establishes GPU completion time or physical phone battery use. [Measured journey](evidence/remaster-touch.json) · [Copperleaf approach](evidence/remaster-copperleaf.png) · [Encyclopedia portrait](evidence/remaster-charjo.png)

Use `python tests/play_pocket_update.py` for an update from RF-0.9.0, a deliberately mixed deployment, deferred activation and offline relaunch. Set `POCKET_PREVIOUS_BUILD=6269de6` to repeat the earlier version-three migration.

## Continue here

The RF-0.10.0 release run passed 50 Node tests. Edge 158 on Windows with ANGLE SwiftShader recorded 288 overland draw submissions at a 390 × 664 touch viewport. CPU submission took 0.2 ms median and 1.2 ms p95. The route peaked at 40,773 terrain triangles and 31 cached tiles. A separate desktop run played the standalone from disk, mounted Napybara and carried damage through the Fernwake passage. The release update test loaded an actual RF-0.9.0 field save, rejected a mixed release and restored the career offline.

First play the Copperleaf–Tallowfen crossing on physical iPhone and Android hardware. Check readability, camera framing, steering feel and sustained frame pacing. Next, connect more of the quiet inland terrain with authored inter-settlement roads, larger centers, distinct ranch exteriors and local encounters. Expand the benchmark creature performances and field-test returning players' recognition of each form. The 50 Wildlife, 10 Critter and fifteen-forms-per-breed roster remains a longer-term target.
