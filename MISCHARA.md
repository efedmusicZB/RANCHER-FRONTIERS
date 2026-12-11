# Pocket Pals · RF-0.7.0

## Pick a partner

The Sealer’s Shrine now draws from 25 original breeds. Each breed has a home biome, a default form, a temperament and a starting combat plan. The Encyclopedia lists the marks used to summon each form. Use its regional selector to compare the habitat, portrait and appearance within a breed.

| Inscription | Partner | How it fights |
| --- | --- | --- |
| NAPYBARA01 | Napybara, Amberwilds | Holds close range and saves GUTS for a heavy punish |
| SNOBALL001 | Snoball, Frostbound Highlands form of Napybara | Keeps the same compact build and fighting plan in a dense winter coat |
| RILLRUN001 | Rillrunner, Fernwake Wetlands | Makes space for fast ranged pressure |
| SILTWHISK1 | Siltwhisk, Fernwake Wetlands | Spends on Wither to delay the other Mon’s next move |

At five weeks of age, Napybara becomes Oldbank Napybara and Snoball becomes Driftbank Snoball. Both learn **Bankrise**, a heavy close or mid-range attack. Equip it in a Technique slot from the Field journal and test it in a free spar. The same technique lifts a wake of snow when Snoball uses it.

The roster has 25 home forms, eight regional forms and two grown forms. The guide records both adoption and field sightings. A form changes the appearance and local field note. An individual retains its trained stats, name and identity as it grows. The eight current adaptations keep the same battle plan as their breed.

## Sail to Amberwilds

1. Follow the Brinewake bell and Fernwake reed spring stories. Tracing the signal line from the spring opens the Amberwilds crossing.
2. Board the Windlass and sail to **Amberwilds**. Visit **Otterstone shallows** to read the herd tracks, then bring the route to Mira at the windbreak. Repair the stepping stones to earn **Maplewind Ranch**.
3. Visit **Copperleaf roost** after the crossing settles to befriend Button. You can meet Minnow and Wick through the existing nursery and loft commissions. Button and Wick show two regional coats of the same Lamploom Critter. Choose a befriended Critter’s perch from **Field journal → Critter companions**.
4. End the expedition at the landing or signal for pickup. Use **Mischara atlas** at the Ranch desk to relocate between ranch berths you have earned. Moving between established homes uses no raising week. Sailing onward on an active expedition carries your Mon’s remaining LIFE. If you finish an outing in a region with no ranch berth, you return to the berth you set out from.

The atlas shows six playable ports on four landmasses. It uses latitude and longitude and a schematic globe. Voyages still use scene transitions at landings. The existing Stillwater Beach discovery remains an off-chart ranch berth. Its fast-travel card appears after you discover it.

## Updating a Ranch Life career

Use the same Pages address and choose **Continue journey**. The career upgrades to version 2 and keeps your saved partner, trained stats, inventory, expedition and history. Existing partners still use their original save recipes and can age or retire. The new Shrine and Encyclopedia use the original Mischara roster. Use **Save & transfer** for a portable JSON backup before moving between devices.

## Verify and continue

Build the standalone and Pages editions with `node tools/build.mjs`. Run `node --test tests/*.test.cjs`, then `python tests/play_mischara.py`, `python tests/play_ranch_life.py` and `python tests/play_pocket_update.py`. The Mischara browser test stages the previously shipped harbor and reed-spring rewards, then uses touch controls for the new journey. All 38 logic checks passed. Chromium completed the new journey in phone emulation. Firefox opened the standalone file offline and recovered the same save after a full restart. Physical iPhone acceptance is still open.

- [Snoball in the field guide](evidence/mischara-snoball.png)
- [Mischara atlas](evidence/mischara-atlas.png)
- [Arrival in the Amberwilds](evidence/mischara-amberwilds.png)
- [Bankrise in the sparring ring](evidence/mischara-bankrise.png)
- [Touch journey record](evidence/mischara-touch.json)
- [Offline Firefox restart record](evidence/pocket-pals-firefox.json)
- [Linux WebKit phone-sized Ranch Life regression](evidence/pocket-pals-webkit.json)

For a short phone check, summon Snoball, open the Encyclopedia and switch to Napybara. Visit Amberwilds with an eligible career, earn its berth and fast-travel away and back. Choose Button’s perch, relaunch offline and check that both the berth and partner are still present. When the partner reaches five weeks of age, try Bankrise in landscape.

Balancing, sculpted detail and the globe’s geography are provisional. Continue with distinctive animations for each animal body, more field sightings and breed Techniques, then work outward from the current crossings into a rotatable atlas and later spherical traversal.
