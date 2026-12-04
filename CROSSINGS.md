# Crossings

Open **RANCHER_FRONTIERS.html** directly on desktop. Import a JSON backup from Stillwater if your browser gives the new file a fresh save slot. Use the six files in the mobile web ZIP at your existing private HTTPS address for phone play. [Phone guide](MOBILE.md)

## What changed on the road

| Place | What to try |
| --- | --- |
| Brinewake | Find Minnow in the wrack before meeting Pip at the shipyard. After learning Echo, call Kit over and take the rematch at the overlook. You can rescue Minnow and calm the shellback in one outing. |
| Fernwake and Kilnstep | The trainer accompanies you to the observation site. Try your answer there, reconsider a mistake there, and take the field lesson immediately if you like. Both schools still honor unfinished invitations from an older career. |
| Kilnstep Basin | Go straight to the water lift. Choose who gets the first water. Revisit the planted beds or the cooling panes to see the outcome. The Glass Vane still posts optional courier work. |
| Rimeglass Pass | At the beacon hut, guide two sleds across a single span. Each team occupies the other’s exit. Work the passing pocket and decide which sled reaches safety first. You can leave the controls, save and come back during this outing. |
| Bellmarket | Take Vale’s trial with Dialfin, or bring the ferry testimony and Nera’s countersigned closure order. The latter requires earning Nera’s trust in the Basin. Either route lets the player decide who controls the charts. |
| Any expedition | Open the Route book and choose **Signal for pickup** to finish from where you stand. The confirmation previews the week and any unfinished work. The original landing remains accessible. |

## How the difficulty was tuned

Opponents have fixed five-stat profiles. The same figures drive the scouting card and the duel. Fast Gimbal has a lighter defense. Bronzehorn has more power and armor and less speed. At the pavilion, **Scout in a free exhibition** lets you face your current opponent without changing the career or using a week. Try two Techniques you can alternate. The three upper cups recognize a third repeated successful attack.

We replayed the previous inland route with scripted inputs before changing it. All three regions asked the player to visit a reader and a landmark, then walk back to a landing. The new story route requires neither the reader visits nor the return walks. The keeper and far beacons still make a full optional freight trip.

The previous D opponent could chain its GUTS drain. The new Thistle alternates a pulse with a damaging attack. Knuckle at C follows a lunge with a straight attack. Higher-rank foes have stronger offensive specialties, with enough recovery for an opponent who recognizes their habit. The cup opponents’ five-stat totals progress through 452, 493, 608, 652, 734 and 826. These are prototype encounter budgets. Partners still grow through ordinary calendar training.

### Results from the duel engine

Each build ran **2,592 cup bouts and 1,944 field or story bouts**, with 24 seeds per matchup. The cup runs used Jell, Treecko and Suezo at ages 0, 11 and 31 against all six ranks. One policy selected the cheapest move. The other used range, available GUTS, an opponent’s recovery and legal interrupts. Decisions were sampled five times per second. The matrices isolate matchup difficulty by selecting opponents directly. A separate test takes a Jell up the actual qualification ladder through training, entries and promotions.

| Partner at age 31 | B wins / 24 | A wins / 24 | S wins / 24 |
| --- | ---: | ---: | ---: |
| Jell | 24 | 23 | 18 |
| Treecko | 24 | 22 | 19 |
| Suezo with Echo | 24 | 23 | 10 |

The cheapest-move policy lost all upper-cup bouts for these three partners at age 31. All three newborns could win E, and none won S. Matchups vary in the middle. Treecko could handle Knuckle earlier than Suezo. The opening has room for an untrained partner. The Bellmarket trial took age-11 Jell 17 wins in 24 runs. Human enjoyment, learning speed and unprompted puzzle discovery still need direct observation. [Previous matrix](evidence/crossing-cups-before.json) · [Release matrix](evidence/crossing-cups.json)

### Browser checks and reproduction

- A fresh scripted Jell career found Minnow on sight, rescued her on the ebb, learned Echo, fought Kit at the overlook, calmed Tollback and built the nursery in week two. [Harbor record](evidence/crossing-harbor.json)
- A normal-career arrival fixture skipped the opening for the inland replay. Suezo earned Nera’s invitation at the gate, took the kiln route, solved the sled crossing after a blocked move and a reload, and brought Nera to the hearing with unsigned testimony. The three expeditions used three weeks. Calling the cup exhibition back preserved every career field. [Journey record](evidence/crossing-journey.json) · [Sled controls](evidence/crossing-sleds.png) · [Hearing](evidence/crossing-hearing.png)
- Offline Firefox played the double-click file and restored the complete career after restarting. The previous standalone’s exported Beldum imported into this release. [Firefox record](evidence/crossing-firefox.json) · [Save transfer](evidence/crossing-prior-save.json)

- Touch input completed the lamp crossing and pickup at 390 × 664. Pixel 7 and iPhone 13 viewport emulation in Chromium also completed the opening trip, JSON transfer and offline cold resume. Physical phones were untested in this pass. [Android viewport](evidence/crossing-android.json) · [iPhone viewport](evidence/crossing-iphone.json)

Build with `node tools/build.mjs`. Run `node --test tests/*.test.cjs` for the deterministic checks and `node tests/stress_circuit.cjs matrix.json` to reproduce the balance matrix. The two principal UI routes are `python tests/play_crossing_harbor.py` and `python tests/play_crossings.py`. The roster remains at 60 families, five adventure regions, six Ranch layouts and six cup ranks.
