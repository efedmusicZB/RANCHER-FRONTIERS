# Implementation and playtest

The mobile release has its own phone journeys, rendering measurements and device coverage. [Mobile Adventure report](MOBILE.md)

## Windlass Encore release record

The preceding Windlass Encore release bundled its procedural geometry, interface and synthesized score in a single HTML file. Its archived SHA-256 was `13942c7f559980a8c6502834ecd1a337d5ccbe938eb762d6956b2f3a33173801`.

## What you can play

| Content | Coverage |
| --- | --- |
| Main voyage | Adopt a partner at the Shrine, practice with Kit, follow the second note to Echo Overlook, learn Echo Break, win the rematch and rescue Tollback at the ferry. Sail the same Ranch and partner to Fernwake. |
| Inland voyage | Free the reed beds to open Kilnstep Basin. Take a reading and choose the spillway or the kiln. Rimeglass Pass offers a lamp or horn route for the convoy. Face Vale's Dialfin at Bellmarket and decide who holds the charter. |
| Adventure content | Five explorable destinations plus the travelling Ranch. The three inland fields have walkable bounds of 156 × 111 metres, connected routes, a local encounter and three seeded outer beacons each. The first partner's inscription determines the chart. A new outing selects the courier. A reload preserves it. |
| Ranch commissions | Two authored side quests. Minnow can be rescued with a timed cast or a cork sling. Wick's family can be reunited with nesting silk or a signal duel. Both commissions add a physical station and resident aboard the Ranch. The nursery grows fruit. The loft teaches Starfall Stamp and offers free spars. |
| Roster and career | 60 obtainable families, 30 from each lineage, sharing ten body rigs. 27 evolve. There are 60 newborns and 47 later forms, 107 family/form combinations. Suncoast, Highland and Rainwood are the three separate regional palettes. Six cups run from E through S. Each partner qualifies personally. |
| Battle and raising | 12 player Techniques and two named charge attacks. Each combatant has cinematic anticipation, a single resolution and recovery. A move's defensive type and relative SPD govern ordinary dodges and blocks. Training covers five stats, with advanced drills, care, equipment and retirement. Numerical tuning is prototype data. |

## What was checked

For this animation update the direct Firefox journey, the two starter spars, the earlier-save imports and the logic suite were rerun. The longer chapter, commission, inland, controller and performance records below come from the preceding Windlass Quests build.

- **Direct local file.** Offline Firefox 153.5.1 used software WebGL. Jell walked, ate, trained, rescued Minnow using the cork sling, learned Echo, used it in a wild bout and returned to build the nursery. After a full browser-process restart the entire week-three career matched. External requests, companion-file requests and console errors were all zero. [Firefox record](evidence/firefox-file.json)
- **Starter cinematics.** Two fresh careers entered Kit’s first practice by ordinary controls. Jell used Anchor Drop from slot four. Suezo used Hollow Note from slot two. The shots use different poses, camera tracks and sound envelopes. The Wither trail appears when the Technique removes GUTS. [Starter spar inputs and outcomes](evidence/starter-spars.json) · [Anchor Drop clip](evidence/anchor-drop.webm) · [Hollow Note clip](evidence/hollow-note.webm)
- **Both home commissions.** After a sandbox shortcut reopened the ferry, the Chromium input script picked up both jobs, timed the ebb, built the nursery, harvested a pear, followed Wick, tried the red shed, collected silk, finished the nest and built the loft. It equipped Starfall in slot four and fired it in a watchwing spar. The two expeditions charged two weeks total. The partner kept its identity. [Commission journey](evidence/commissions-run.json)
- **Opening chapter and transfer.** A scripted Beldum lost a passive practice, won the retry, interrupted Kit 3 times and struck recovery 5 times in the rematch. Against Tollback it interrupted 2 charges. It sailed to Fernwake, freed the reeds, won its first promotion, exported and imported the career, evolved to Metang through ordinary weeks, and retired. STEVESTONE produced a second matching newborn with a new ID. A separate Hare won the same practice using evasion and recovery attacks. Invalid import retained the live career. With storage blocked, manual export worked. [Chapter record](evidence/browser-run.json)
- **Earlier saves.** JSON exported through the harbor, cinematic and Windlass Quests builds imported through the current title screen. Pilot the Beldum retained its individual ID, training result, inventory and week. The shipyard appeared in all three imported careers. [Migration record](evidence/previous-saves.json)
- **Inland voyage.** From a sandbox shortcut to the Basin, a scripted player completed an outer-beacon dispatch, restored the spillway and convoy lamps, equipped both regional rewards, reached Bellmarket and entered Vale's trial. The charter's completion and reward are covered by logic tests. [Inland journey](evidence/inland-run.json)
- **Rules and progression.** All 23 Node tests passed. Every family was generated, raised, used for a legal hit and save-validated. All 107 meshes were exercised and all ten rigs were captured in the Shrine renderer. A seeded ordinary Jell used real training weeks, food, an accessory, losses and retries to win the six-cup ladder. Tests also covered a cinematic input lock, frozen GUTS and clock, SPD-dependent reactions, KO, explicit timeout ties, interrupted charges, Wither, displacement, one-time rewards, save migration and successor inheritance. Later-life acceleration used isolated debug careers.
- **Controls.** A simulated standard pad started a career, adopted Jell, walked, navigated menus, fired the third Technique, paused the duel and disconnected. Keyboard input resumed. Physical pad feel and human first-session timing remain unmeasured. [Pad record](evidence/pad.json)

Managed Chromium 156 blocked direct file navigation. Its scripted journeys used the exact bundled bytes supplied as one in-memory document with networking disabled. Firefox supplied the independent direct-file test.

## Frame pacing

Headless Chromium 156 used ANGLE and SwiftShader software rendering. Each row is 60 animation frames with a stationary Beldum and rancher in the populated Ranch and one game window. Hardware GPU results remain unmeasured.

| Window and detail | Mean FPS | Median frame | 95th-percentile frame |
| --- | ---: | ---: | ---: |
| 1280×720 Ranch, high | 11.7 | 83.3 ms | 133.3 ms |
| 1280×720 Ranch, low | 16.3 | 66.6 ms | 100 ms |
| 1600×900 Ranch, high | 10.5 | 99.9 ms | 150 ms |
| 1600×900 Ranch, low | 10.6 | 99.9 ms | 166.7 ms |

The chapter run measured 5.4 FPS on the 720p coast and 2.8 FPS in the 900p Ranch with a second game context open. Software rendering fell below the smooth-play target. The graphics menu lets the player reduce scenery effects. [Frame measurements](evidence/frame-pacing.json)

## Captures and sources

[Windlass and partner](evidence/ranch.png) · [Brinewake coast](evidence/coast.png) · [Bell Rush](evidence/bell-rush.png) · [Kilnstep Basin](evidence/kilnstep.png) · [Rimeglass](evidence/rimeglass.png) · [Bellmarket](evidence/bellmarket.png) · [Tidepool Nursery](evidence/tidepool-nursery.png) · [Starfall Stamp](evidence/starfall.png) · [Starfall gameplay clip](evidence/starfall.webm) · [Ten Shrine rigs](evidence/shrine-rigs.jpg)

Most species share a body plan with different colors, features and growth signatures. The high-rank opponents share the ferry-deck arena. The inland charts vary landmark positions, vegetation and dispatches around authored settlements and story choices.

## Reproduce

```sh
node tools/build.mjs
node --test tests/*.test.cjs
python3 tests/play_bundle.py
python3 tests/play_firefox.py
python3 tests/play_frontiers.py
python3 tests/play_commissions.py
python3 tests/play_starters.py
python3 tests/play_pad.py
python3 tests/profile_renderer.py
python3 tests/show_roster.py
```

Node 24.22.3 built this release using its standard library. Browser automation used Python 3.12, Playwright 1.62, Chromium 156 and Firefox 153.5.1 with websockets 16. Set `CHROMIUM` or `FIREFOX` to select a browser. Firefox needs a WebGL-capable display. On headless Linux with Xvfb installed, use `xvfb-run -a python3 tests/play_firefox.py`. Pillow is used for the rig gallery. With FFmpeg available, `python3 tests/play_commissions.py --clip` records the live Starfall camera and HUD. Run `python3 tests/play_starters.py --clip` for the two first-week spars. The clips show screen capture; sound plays in the game.

<details>
<summary>All 27 evolution lines</summary>

- Bulbasaur → Ivysaur → Venusaur
- Charmander → Charmeleon → Charizard
- Squirtle → Wartortle → Blastoise
- Chikorita → Bayleef → Meganium
- Cyndaquil → Quilava → Typhlosion
- Totodile → Croconaw → Feraligatr
- Treecko → Grovyle → Sceptile
- Torchic → Combusken → Blaziken
- Mudkip → Marshtomp → Swampert
- Beldum → Metang → Metagross
- Bagon → Shelgon → Salamence
- Eevee → Espeon
- Trapinch → Vibrava → Flygon
- Pichu → Pikachu → Raichu
- Scyther → Scizor
- Gastly → Haunter → Gengar
- Magikarp → Gyarados
- Mareep → Flaaffy → Ampharos
- Oddish → Gloom → Vileplume
- Geodude → Graveler → Golem
- Sandshrew → Sandslash
- Swablu → Altaria
- Aron → Lairon → Aggron
- Shroomish → Breloom
- Dratini → Dragonair → Dragonite
- Zubat → Golbat → Crobat
- Vulpix → Ninetales

</details>
