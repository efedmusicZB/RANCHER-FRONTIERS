# Pocket Pals design and roadmap

**Approved direction.** Pocket Pals is a mobile-first monster-raising RPG set in Mischara. Original, animal-inspired breeds retain recognizable anatomy and temperament across regional adaptations. The home form is the wildlife baseline. Reserve overt magic for biome adaptations and hard-earned breed Techniques. A player should recognize their partner by its walk and win a rematch through something they learned together. Preserve desktop keyboard, mouse and standard controller support. Normal weeks open at the structured Ranch desk. Adventure begins on foot at the current Ranch, with the ship as the physical gateway to unlocked ports. Keep meaningful choices, costs and long-term careers visible on a phone. GitHub is the authoritative workspace. Stable releases ship through the root of main at the existing Pages URL.

**Implemented loop.** A ten-character inscription generates a repeatable newborn. Adoption assigns an individual identity. Weeks advance through training, rest, expedition return and official cups. Each four-week month begins with a compulsory meal. Treats, care, sparring and shopping fit around those commitments. Outings track LIFE separately from weekly fatigue. Growth days, aging and retirement belong to the individual. Local invitations, discoveries and crew accomplishments belong to the career. Transfer between devices uses JSON export/import.

**World and characters.** Mara watches the partner’s condition. Pip takes in animals and outfits the travelling Ranch. Kit’s family ties carry the harbor incident through to the charter hearing. All public docks are open from the first expedition. Local story outcomes earn ranch berths and fast travel. Boarding offers a return to the origin. A visit leaves the voyage active. Name an earned berth as the new home to settle the trip there. Keep returns convenient, consequences visible, and alternate solutions grounded in what the player did. [Playable routes](VOYAGE.md)

**Combat.** Real-time approach and retreat set the distance band. Four fixed slots spend family-dependent GUTS. Ordinary Techniques take the camera briefly. Charges leave a playable interrupt or retreat window. A free exhibition uses the ranked opponent’s actual stats. Five-stat totals, timings and rewards are provisional tuning. Preserve the opportunity for ordinary raised partners to win upper cups.

**Art and audio.** Favor legible silhouettes, original low-poly articulated rigs, colored outlines, warm light and clear landmark shapes. Build materials and geometry procedurally. The synthesized score and effects have separate controls. Signature attacks can linger. Routine repeated care should stay quick.

**Phone interaction.** One thumb can choose a destination or visit a station. Two thumbs control distance and Techniques. Favor landscape for battle and portrait for checking in at the Ranch. Keep both usable. System interruptions should restore the career to a valid state. No involuntary reload during a bout.

## Roadmap and known limits

1. **Verified content checkpoint.** Crossings has 60 families, six cup ranks, five regions and six home layouts. The shipped source and acceptance records live together here.
2. **Pocket Ranch.** Harden touch cancellation, menu navigation, safe areas and update handling. Test real iPhone Safari and installed mode alongside automated portrait and landscape journeys.
3. **Gameplay refinement.** Watch real short Ranch sessions, an unassisted crossing and an upper-rank rematch. Tune feedback and pacing from observations.
4. **Presentation.** Establish a consistent palette, improve partner performances and measure frame pacing on hardware before increasing draw cost.
5. **World of Mischara.** The rotatable atlas and steerable ocean share the same sphere. Fifteen ports, 25 original breeds, 12 regional forms and three Critter companionship records are implemented. Birthday adaptations replace separate growth forms for the original breeds. Continuous spherical shore traversal and the proposed 15 regional variants per breed remain later work.
6. **The Mischaran Voyage.** The helm renders the ship and nearby shore in 3D. Fifteen biome harbors, four minor public stops and the hidden Stillwater berth connect through the ocean. Ordinary docking, ranch visits and permanent relocation have separate consequences. Prototype coastlines and the shared outer shore scenes leave room for denser settlements.

The designer has played the earlier Pages build on iPhone. Each subsequent release still needs physical acceptance. Installed storage can differ from browser storage. Keep the same origin and save namespace. Export before clearing site data. No cross-device synchronization is implemented.

## Release workflow

RF-0.10.0 uses the voyage sphere as the authority for overland collision. The walking renderer unwraps longitude around the player and streams local terrain. Existing quest districts retain their authored interiors and state machines behind geographically placed gates. A keeper survey has three physical steps and a single completion reward. Additions to the land chart, the settlement names and Charjo's visual design are Pocket Pals proposals. See [remaster design and limits](REMASTER.md).

Build with `node tools/build.mjs`. Run `node --test tests/*.test.cjs` and the affected UI journeys in `tests/`. Root index.html, sw.js, manifest and icons are generated together. The mobile folder mirrors them for packaging. The separate RANCHER_FRONTIERS.html runs offline from disk. Publish a tested commit to main using a fast-forward push. Check Pages build status and compare served bytes or version to that commit. Record any verification blocked by network policy.
