# The Mischaran Voyage · RF-0.9.0

## Your first voyage

Start an adventure from the Ranch desk and visit the Windlass gangway. Pack up to five Potions and cast off. Hold a direction on the helm to steer. Use WASD or the arrows on a keyboard, or the left stick on a standard pad. Choose a course from the helm or tap a dock on the rotatable globe for an assisted crossing. Any manual input takes back the wheel. The ship moors on approach. Choose **Land at…** to step ashore with your Mon.

Gannet Skerry is a short detour from Brinewake. Find Pilot Fen by the signal station and make the packet boat answer. For a longer first trip, sail to Aurora Shelf and check why the lamps are disturbing the owls. All 15 biome harbors and the four minor landings take visitors from week one. Story and local work still determine where you can ranch. Stillwater Beach appears on the chart when you earn the hidden berth.

Watch the deck after departure. The Rancher takes the helm and puts on a captain’s cap. Your Mon roams or rests on deck. Flying and swimming breeds can travel alongside the Windlass. Fox-like partners sometimes paw at the water. A flag on a floating parcel marks lost mail near a departure coast. Recover it when the action appears. Tern Arch offers a tougher optional duel against the Old Watch without making the fight a condition of visiting.

## Cast off, visit, return or relocate

| Action | Effect |
| --- | --- |
| Land at a dock | Records the discovery and opens the shore scene. The current voyage stays active. |
| Visit the regional ranch | Explore an earned ranch without opening the weekly raising ledger. Walk back to the landing or use the gangway. |
| Fast travel from **Globe → Ranch docks** | Move the ship to an earned berth. The trip ID, remaining LIFE, pack, inventory and voyage work carry over. |
| Return to your origin via **Menu** at sea or **Finish expedition** at the gangway | Ends the expedition at its starting Ranch for one week and returns unused Potions to storage. |
| **Make this the home ranch** at an earned landing | Changes the permanent home and finishes the expedition for one week. |

The calendar groups weeks by month and calls out the next Mischara Mash. Regional cups change hosts each week. The Mash rotates across the 15 biomes every 12 weeks and requires C rank or better. Choose the week to read its venue or book an outing. At sea you can plot to a host from the calendar. Walk to the local pavilion to register. A scored cup fought during an outing finishes that outing for one total week.

## Build and verify

```sh
node tools/build.mjs
node --test tests/*.test.cjs
python tests/play_mischaran_voyage.py
python tests/play_world.py
python tests/play_pocket_update.py
python tests/profile_voyage.py
```

The 47 rules tests cover continuous ocean routes through all public docks, a simulated circumnavigation, migration from an earlier chart, separate visit and return rules, and settlement of an expedition. The emulated touch journeys exercise steering, atlas rotation, automatic mooring, the skerry errand, an at-sea reload, an Aurora charter, a damage-bearing crossing, a full Potion heal and attending a cup in person. The ranch journey also verifies that the same partner reaches a new home after fast travel preserves damage and supplies. The offline update test migrates a RF-0.8.0 field save, rejects a mixed deployment, defers restart during an outing and resumes offline. Firefox tested the standalone through a full restart with networking disabled. [Touch journey](evidence/voyage-touch.json) · [Physical venue journey](evidence/voyage-cup.json) · [Firefox offline restart](evidence/voyage-firefox.json)

## Performance and scope

The globe, route solver and ocean collision sample one sphere, approximately 48% land and 52% water by surface area. The helm uses two levels of coastline detail and culls offscreen tiles before drawing. It builds at most three tiles per frame and retains at most 44 in its coastline cache. It reuses the ship, crew and companion animation buffers and pauses the helm simulation while covered by a menu or suspended. The atlas uses a small terrain texture, and only the current walkable shore or ranch scene is loaded. [Measured render profile](evidence/voyage-performance.json)

An isolated 390 × 664 Chromium run on cloud Linux with SwiftShader collected 150 browser animation intervals and 77 helm frames while under sail. Browser intervals were 16.7 ms median and p95. Helm CPU draw submission was 0.3 ms median and 1.2 ms p95, with up to 5,065 triangles and 23 visible coastline tiles. Hardware phone frame pacing, battery use and touch feel remain unmeasured.

The four minor landings have compact trails and short standalone jobs. Several distant biome harbors still share parts of a shore layout. Coast silhouettes and estimated travel speeds are prototype data. Disembarking loads a connected shore scene. Walking continuously across the surface, larger cities, and deeper vessel encounters are future extensions. Existing Wildlife, Critters and careers remain available. A version 3 save at sea keeps its course. If the old coordinate is now on land, the Windlass starts at the current coast berth instead.

## Physical phone check

1. In Safari or the installed app, continue an existing career. Open the calendar and check that your partner, week and origin are correct. Export a backup under **Save & transfer**.
2. Hold a helm arrow, release it, and pan the globe in portrait and landscape. Plot to Gannet Skerry. Switch apps during the crossing, then return. Check that steering stays released and the route resumes. Disembark and raise the pennant.
3. Visit an earned ranch. Back aboard, fast-travel from **Ranch docks**. Check LIFE and Potions before using **Return to…**. Verify that the Ranch and week resolve once. Repeat with explicit relocation from a different earned landing if you want to move.
4. Allow the Home Screen app to cache the release online. Close it, switch to airplane mode, and relaunch. Check **Controls & sound** for RF-0.9.0 and verify that the same expedition or Ranch opens.

[3D helm](evidence/voyage-helm.png) · [Rotatable globe](evidence/voyage-globe.png) · [Gannet Skerry](evidence/voyage-skerry.png) · [Calendar](evidence/voyage-calendar.png)
