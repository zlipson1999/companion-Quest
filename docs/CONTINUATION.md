# Companion Quest continuation

**December 16, 2026 · V27 Distinct places**

## Recovered stopping point

This work continues the chat **Package Companion Quest Files**. The last
saved GitHub baseline was `082e6824f98135634b9dbd1062d302fcf7fbd57f` on `main`:
**V26 Expand seven towns with walkable trail junctions, 26 local gates and
57 new neighbours**. The old chat stopped just as the next geography pass
began. The Library's V14 package is older than that baseline and must not
replace the current repository.

The user's latest direction applies to every town, area and new playable
place: give each its own look and layout, expand the towns, give residents
real places to walk, and connect each town to its specific trails through
visible entrances and understandable onward choices. Continue implementing
the work, update the bible and save it to GitHub as it progresses. The target
branch remains `main`.

Before continuing, read `git log -1`, `git status --short`, `CLAUDE.md` and
`docs/AGENTS.md`. The current commit and working tree determine what has
already landed. This document records the V27 source changes; the validation
section below must be updated with actual results before publication is
reported as complete.

## What the current source changes

| Area | Implementation |
| --- | --- |
| Seven trail junctions | Independent 35 × 35 paintings and measured paths: orchard green, millrace, coastal crescent, reed boardwalk, canal crossing, orchard terraces and mangrove loop. Live gates, boards, benches and signs keep explicit approaches. |
| Four later main streets | Fenlight 35 × 31; Coppervale 39 × 29; Amberwick 33 × 39; Ringhaven 39 × 35. Each has its own arrival road, trail connection, four businesses, landmark and resident routes. |
| Regional interiors | 24 individual plans, 11–15 cells wide and 11 rows deep, with separate windows, partitions, furniture and staff positions. The south return sill stays at (5, 10), approached from (5, 9). |
| Cave and ruin discoveries | 104 passage plans: 26 trails × cave/ruins × surface/hidden gallery. They retain the existing puzzle solutions, reward conditions and exit behavior. |
| Walking landscapes | 26 authored three-part itineraries select the terrain sequence along each route. Maple preserves its dedicated opening. |
| Artwork | Seven new junction PNGs replace seven former junction JPEGs. The runtime inventory remains 155 images. New prompt, revision and hash records accompany the paintings. |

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

## Validation recorded so far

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

Both available browser connections refused local preview access. The rendered
walkthrough will therefore use the published build. The V27 commit, push,
Pages deployment and browser inspection are **pending**; export success does
not establish those results.

## Remaining work before closing this pass

1. Commit the tested source, image inventory and documentation together to
   `main`, push, and verify the resulting Pages deployment. Record the commit
   and observed deployment state here.
2. Inspect the published game. Enter and leave all seven junctions; use their
   boards, benches and gates; walk all four expanded streets and their 24
   interiors; check representative cave/ruin/gallery layouts and landscape
   changes. Verify normal walking scale as well as overview, narrow-screen
   controls, reduced motion and returning from an existing save.
3. Check that feet stay on the painted roads, particularly Pinecross's bridge,
   Alder's stairs and shore, Fenlight's boardwalks and Ringhaven's root loop.
   Correct registration in the individual plan rather than making the entire
   background walkable.
4. Address any observed rendering or interaction faults, verify those fixes,
   and record the final browser outcome. Keep the standalone hosting size
   limitation separate from the Pages deployment status.

The browser practice preview can exercise local gameplay. Physical-device
pedometer/GPS, native permissions and two-account online recovery remain
separate release checks; this geography pass does not establish those results.

## Entry points for review

Use **Continue** for an existing Sunkist journey. A fresh isolated view can use
`?sunkist=1&visit=<town-id>&gates=1`, with `sunkist`, `pinecross`, `alder`,
`fenlight`, `coppervale`, `amberwick` or `ringhaven`. Direct previews use their
separate practice storage and earlier-town clears.

The player guide is `docs/SUNKIST_REVIEW.md`. Current directions and the full
V27 explanation are in `docs/LIVING_DEVELOPMENT_BIBLE.md`; V26's old uniform
gate directory remains there only as history. Do not use its old coordinates
when checking the new places.
