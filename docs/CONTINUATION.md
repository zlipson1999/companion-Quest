# Companion Quest continuation

**December 16, 2026 · V27.1 Direct harbor connection**

## Recovered stopping point

This work continues the chat **Package Companion Quest Files**. The last
saved GitHub baseline was `082e6824f98135634b9dbd1062d302fcf7fbd57f` on `main`:
**V26 Expand seven towns with walkable trail junctions, 26 local gates and
57 new neighbours**. The old chat stopped just as the next geography pass
began. The Library's V14 package is older than that baseline and must not
replace the current repository.

The previous published V27 baseline is
`c7b724d0a5bef2b1bd4c3d990925ef10fd3785de`, **V27 Give every town, junction and
discovery its own geography**. V27.1 continues from that commit.

The user's standing direction applies to every town, area and new playable
place: give each its own look and layout, expand the towns, give residents
real places to walk, and connect each town to its specific trails through
visible entrances and understandable onward choices. Continue implementing
the work, update the bible and save it to GitHub as it progresses. The target
branch remains `main`.

The latest specific request is to remove or change the intermediate area
between the caves and the water town because it does not fit. This pass
removes the grassy meadow and connects Windrise Steps directly to Alder
Reach's existing waterfront.

**The user has explicitly prohibited browser use. Do not open, read or control
any browser for this work.** Verify through code checks, export builds, local
asset inspection and repository/deployment metadata. Earlier instructions to
inspect a published browser build do not authorize browser use in this pass.

Before continuing, read `git log -1`, `git status --short`, `CLAUDE.md` and
`docs/AGENTS.md`. The current commit and working tree determine what has
already landed. This document accompanies the V27.1 source changes and records
their completed local checks. Query the remote commit's GitHub Actions run to
establish its publication status.

## What the current source changes

| Area | V27.1 implementation |
| --- | --- |
| Cave to harbor | Windrise Steps' north portal arrives directly in `DISTRICTS.alder` at its existing causeway spawn, (17, 32), facing north. |
| Harbor to cave | The south causeway exit at (17, 34), approached from (17, 33), dispatches the step to Windrise and uses `Windrise.fromNorth`, (12, 5), facing south. |
| Finch's letter | The existing red postbox moves to (13, 10), approached from (13, 11), between Harbor Gym and Bluebell Inn. Its letter, delivery date and one-Kinship-Knot daily reward retain the same state and reducer action. |
| Save and taxi return | Existing Alder town saves resume in the waterfront district. Eastern-road taxi transfers stop there with no active cavern chamber; crossing the mountain remains on foot. |
| Retired area and artwork | Remove `CAVERNS.alder` and `assets/handheld-world/glimmerdeep/alder.png`. The runtime image inventory becomes 154. |

The crossing's town endpoint remains `alder`. Reaching it must still record
`LANE_PASSAGE` with `cross`, which preserves survey text, older visited-town
recognition and the Amber Keeper ore-car prerequisite. The three cavern
maps, Amber Vault, local trail progression and existing town/junction layouts
remain in place. The harbor postbox uses `LANE_PASSAGE` with `postbox`;
the unrelated friend correspondence system needs no migration.

### V27 geography retained by this pass

| Area | Implementation |
| --- | --- |
| Seven trail junctions | Independent 35 × 35 paintings and measured paths: orchard green, millrace, coastal crescent, reed boardwalk, canal crossing, orchard terraces and mangrove loop. Live gates, boards, benches and signs keep explicit approaches. |
| Four later main streets | Fenlight 35 × 31; Coppervale 39 × 29; Amberwick 33 × 39; Ringhaven 39 × 35. Each has its own arrival road, trail connection, four businesses, landmark and resident routes. |
| Regional interiors | 24 individual plans, 11–15 cells wide and 11 rows deep, with separate windows, partitions, furniture and staff positions. The south return sill stays at (5, 10), approached from (5, 9). |
| Cave and ruin discoveries | 104 passage plans: 26 trails × cave/ruins × surface/hidden gallery. They retain the existing puzzle solutions, reward conditions and exit behavior. |
| Walking landscapes | 26 authored three-part itineraries select the terrain sequence along each route. Maple preserves its dedicated opening. |
| Artwork | Seven junction PNGs replace the seven former junction JPEGs and retain their prompt, revision and hash records. V27 shipped 155 runtime images; removal of the separate meadow background in V27.1 reduces the current inventory to 154. |

The 26 route IDs and local trail ownership remain stable. There are still 26
physical trail gates and 57 outdoor residents. Local trail order, Keeper and
Warden prerequisites, the Glimmerdeep crossing and taxi restrictions remain
part of the progression contract.

Keep the camp, fishing dock, merchant wagon and fallen tree at **0.05, 0.10,
0.20 and 0.30 miles**, respectively. The trail geometry remains **6,000 world
pixels per mile**. Town, interior and gallery walking does not earn training
distance. Standard and practice saves stay separate. Preserve the opening
loss, bedroom sequence, house tour, Rowan's walk and Garden Cottage arrival.

## Where the work lives

| Source | Responsibility |
| --- | --- |
| `src/data/glimmerdeep.js`, `src/screens/CavernsScreen.js` | Three crossing chambers, Amber Vault and the direct north transition from Windrise to the harbor |
| `src/data/districts.js`, `src/screens/DistrictScreen.js` | Waterfront causeway return, relocated postbox and its existing daily-letter action |
| `src/data/travel.js`, `src/state/sunkistReview.js` | Valid town/chamber routing, existing-save continuation and taxi restrictions |
| `src/screens/TravelScreen.js`, `TrailJunctionScreen.js` | Alder arrivals and explicit return to the cave entrance |
| `src/data/passage.js`, `src/state/laneReducer.js` | Finch's letter, delivery date, crossing flag and one-time daily courier payment |
| `src/data/junctionLayouts/west.js`, `east.js` | Each junction's paths, entrances, fixtures and patrol waypoints |
| `src/data/trailJunctions.js` | Registers those plans and retains trail prerequisites and next-stop guidance |
| `src/components/JunctionArt.js`, `TileMap.js` | Background registration and live objects/actors |
| `assets/handheld-world/junctions-v27/` | Seven paintings and their provenance records |
| `src/data/villagePlans.js`, `roadVillages.js` | Expanded street plans, landmarks and service entrances |
| `src/data/districtRoomPlans.js`, `districtRooms.js` | Regional room plans and their service/return contracts |
| `src/data/streetLife.js` | Residents follow the individual place's routes |
| `src/data/fieldPlacePlans.js`, `fieldRooms.js`, `underways.js` | Cave, ruin and hidden-gallery passage plans and puzzle positions |
| `src/components/FieldRoom.js`, `Underway.js` | Draw the discovery room's own geometry and mechanisms |
| `src/data/trailItineraries.js`, `trailSections.js` | Named landscape sequences and mileage-preserving terrain assembly |
| `tools/test_place_identity.mjs` | Distinct footprints, usable approaches, residents, exits, puzzle answers and distance invariants |

The shared compilers register a place's plan. They must not impose a common
street or room layout. Adding a different palette, reflecting a grid, or
moving the same four buildings slightly does not satisfy the user's direction.
Use the terrain and local work to decide where the roads, doors and landmarks go.

## V27.1 validation status

The direct harbor connection is implemented. The following checks completed
successfully on December 16, 2026:

- Full `npm test`, including the eight focused Alder connection groups in
  `tools/test_alder_connection.mjs`. They exercise the actual cave, district,
  taxi and junction callbacks, both crossing directions, old-save continuation,
  daily mail after reload and the next day, and unchanged fitness progression.
- The final focused run additionally checked twelve postbox tap positions at
  three tile scales, including the wider delivered-letter flag. All ten harbor
  fixture approaches are reachable.
- `npm run lint` and a final targeted ESLint run passed. `git diff --check`
  passed for the completed changes.
- `python3 tools/check_docs.py` passed all 47 figures and guardrails.
  `python3 tools/check_art.py` validated 154 runtime images, 177 companion
  forms and 58 families. The refreshed runtime inventory covers 334 modules,
  154 raster images and 21 audio files; the retired meadow has no runtime import.
- Final Android export: `Android Bundled 13527ms index.js (1268 modules)`;
  output `/tmp/cq-v271-android-final`.
- Final GitHub Pages web export: `Web Bundled 4128ms index.js (922 modules)`;
  output `/tmp/cq-v271-pages-final`.

Browser inspection is excluded by the user's explicit instruction. Local
asset inspection and code checks are the authorized validation methods for
the revised map, postbox placement and both crossing directions. Do not claim
a rendered browser walkthrough was performed.

## Prior V27 validation

The three western paintings were visually inspected, and Pinecross received
a targeted revision to make the roads around the timber yard and mill visibly
continuous. Direct flood-fill checks passed their station approaches, bench
companion positions and nine disjoint patrols. Imports of the integrated
junction and regional-room data completed while checking the current gate
names and room sizes.

The complete `npm test` run passed **68 commands**. Its documentation checks
passed all **47 checked figures** and the matching client/server coach
guardrail. The runtime-art checks validated **155 image hashes** across
**334 modules**. `git diff --check` passed for the edited documentation.

The place-identity check passed the distinct outdoor, interior and discovery
plans, their usable approaches, local gates, resident routes, puzzle answers
and distance invariants. Its trail comparison was strengthened to compare the
actual terrain-group sequences without relying on chapter labels; that check
also passed.

The final Android export after the contact-shadow update passed in **11,502 ms**
with **1,269 modules**. The final GitHub Pages web export from the same source
passed in **20,168 ms** with **923 modules** into `/tmp/cq-v27-pages`, producing
`index-1caf294011447b03c49d203fa25a7d98.js` at **5.81 MB**.

### Standalone hosting limitation

The optional `npm run build` packaging path failed its **256 MiB** budget: the
result was **306.47 MiB**, after **149 pixel-exact RGBA checks** of PNG-to-WebP
conversions. Keep that budget in place. Further work on standalone packaging
must reduce the delivered size while retaining the image checks. GitHub Pages
uses its separate export path without that packaging limit, and its export
succeeded as recorded above.

During V27, both available browser connections refused local preview access.
Commit `c7b724d` was pushed to `main`; Pages run `49830746203` succeeded on
December 16 at 15:20:56 UTC, and art run `49830746413` also succeeded. Those
deployment results do not establish a rendered browser walkthrough. The new
user instruction prohibits further browser work.

## Publication and continuation

This document ships with the verified source, retired meadow deletion,
refreshed inventory and regression coverage in the V27.1 commit. After pushing,
check the Pages and art workflows for that exact commit through repository
metadata. At the next continuation, read the remote `main` ref and its workflow
results before deciding that publication remains unfinished. Keep the earlier
standalone-hosting size limitation separate from Pages.

Physical-device pedometer/GPS, native permissions and two-account online
recovery remain separate release checks; this map connection does not
establish those results.

## Entry points for review

Use **Continue** for an existing Sunkist journey. A fresh isolated view can use
`?sunkist=1&visit=<town-id>&gates=1`, with `sunkist`, `pinecross`, `alder`,
`fenlight`, `coppervale`, `amberwick` or `ringhaven`. Direct previews use their
separate practice storage and earlier-town clears.

These entry points are player directions, not authorization to use a browser.
The player guide is `docs/SUNKIST_REVIEW.md`. Current V27.1 directions and the
full V27 geography explanation are in `docs/LIVING_DEVELOPMENT_BIBLE.md`;
V26's old uniform gate directory remains there only as history. Do not use its
old coordinates when checking the new places.
