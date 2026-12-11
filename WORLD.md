# World of Mischara · RF-0.8.0

## Set sail

Choose today in the Ranch calendar, start an adventure and walk to the Windlass gangway. Pick how many Potions to carry and cast off. Use the four helm buttons or WASD to steer on the ocean. The course selector plots a route through water. The ship follows the route at sailing speed and you can steer to take over. Select **Land at…** when within range. Drag the globe in the journal to see the other hemisphere. The dot positions, coastlines, plotted courses and sailing collision all use the same spherical coordinates.

You can reach all 15 biome ports on the first outing, including Aurora Shelf on the northern lane and Sundial Dunes across the far ocean. Pip points first to Brinewake, then Fernwake. The relay, convoy and charter stories still provide the intended route. A strong local Mon stays on its trail until you accept its challenge. Read the local field marker and help the harbor keeper to earn a ranch berth peacefully. Relocate between earned berths at the Ranch desk. Landfall marks a discovery. An earned berth grants fast travel.

The ocean projection carries the ship around the longitude seam, with hull travel constrained to water on the sphere. Shore exploration uses separate walkable scenes at those landings. The nine outer shores share a lightweight field layout with distinct scenery palettes, Wildlife, jobs and cup venues. Passing packet boats, seal pods and recoverable lost mail give you things to look for along the way.

## Raise and compete

Each birthday occurs at a multiple of 12 weeks of age in this tuning pass. A breed can adapt into a known local form after at least eight weeks at the berth and the two most recent monthly meals made with the region's food. Check the partner record before relocating. Relocating restarts the residency record. Travelling on an outing keeps the record at your home berth until you settle elsewhere. A transformation carries the partner's nickname, individual ID, stats, Techniques and relationship forward. Napybara can become Snoball at Rimeglass. Chalkbounce, Heathweaver, Basaltback and Duneglass add named local adaptations to the guide.

Use the calendar to check the current and next 12 weeks, begin an adventure today, or book a future week. A booking prompts at the Ranch desk. Visit the hosting cup pavilion in person, choose a division your Mon qualifies for, and register. Entering your current division can earn promotion. You can also choose an easier division without risking a fight on the way in. The Mischara Mash takes place every 12 weeks and visits all 15 biomes in rotation. C rank or better qualifies. A cup fought during an expedition concludes that expedition for one total week.

## Voyage supplies and old saves

Each Potion restores full LIFE and occupies one of five slots. The gangway transfers your selected Potions from Ranch storage into the voyage pack. Port changes, saving, reloading and casting off again keep the same pack and current LIFE. Restock only between outings. Unused Potions go back into storage at the end of the trip. The pack stores item IDs so later releases can add reusable items with charges.

Compatible careers migrate to version 3. Old Tideleaf wraps become Potions. A legacy field outing keeps its recorded LIFE and loads up to five owned Potions into the pack. Original grown cosmetics collapse into their regional form names. Learned Techniques and the history in the album survive. For phone-to-phone transfer, export the career JSON from **Save & transfer**.

## Verification and continued development

Build with `node tools/build.mjs`. Run `node --test tests/*.test.cjs` and `python tests/play_world.py`. All 44 rules tests passed, including a complete 360° voyage around the warm lane, the longitude seam, percentage coverage, voyage saves, regional birthdays and calendar settlement. The touch journey covers the first voyage, manual steering, the rotatable chart, a reload at sea, an advanced shore charter, damage carried across a crossing, a full Potion heal and one turn of the calendar after a cup. `python tests/play_pocket_update.py` checks the worker update and a migrating RF-0.7.0 outing.

The standalone opened offline from disk in Firefox and restored the same career after a full restart. Linux WebKit completed the Brinewake outing and reloaded at week three with the phone layout. An isolated 390 × 664 Chromium run on cloud Linux with SwiftShader measured 3.6 ms median and 3.8 ms p95 for the globe paint. Browser animation callbacks ran at 16.7 ms median and 16.8 ms p95 in that run. The integrated journey, which ran alongside other browser tests, recorded 100 ms p95 for callbacks. Physical handset timing remains unmeasured. Repeat the isolated run with `python tests/profile_voyage.py`. [Touch journey](evidence/world-touch.json) · [Firefox restart](evidence/world-firefox.json) · [Profile](evidence/world-performance.json) · [WebKit record](evidence/world-webkit.json)

- [Rotatable globe](evidence/world-globe.png)
- [Windlass at sea](evidence/world-helm.png)
- [Aurora Shelf](evidence/world-aurora.png)
- [Coast duel](evidence/world-ranch-duel.png)

The land and water ratio, outer shore names and stories, regional dishes and birthday cadence are provisional. The geometry measures about 70% land and 30% navigable water by spherical area. The workspace supplied no MOONCATSLAB canon files for this pass. Treat the new geography as prototype design.

On a physical phone, hold the helm through a turn, rotate the globe in portrait, and switch apps during an assisted crossing. Check the ship's position, pack and port after resuming. On a second outing, sail the far shore through the longitude seam, then enter a scheduled cup. Next, measure actual handset frame pacing and steering response before building larger shore interiors or broader maritime encounters. A continuous spherical walking surface remains future work.
