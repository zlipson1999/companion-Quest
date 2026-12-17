# Current art kit

## V28 town boundaries and individual buildings

V28 removes the seven separate trail-junction paintings. The 26 live trail
entrances now belong to the seven towns themselves. Do not restore an outdoor
route-selection map between a town and its trails. The optional **Local trails**
panel is a guide over the current town, not another place.

The current runtime inventory is **153 image files**: V27.1's 154 images,
minus seven retired junction backgrounds, plus two town extensions and four
building atlases. The application import graph and `tools/current-art.json`
are the authoritative list. Superseded artwork remains in Git history.

### Western streets

`assets/handheld-world/town-edges-v28/alder.png` and `pinecross.png` supply
extended terrain at the existing painting's tile scale. `DistrictArt.js`
draws each extension across its 47 × 35 town, then places the original
35 × 35 painting at (0, 0). The original harbor and mill doors, bridges,
cave causeway and service positions stay registered to that core image.
Do not stretch the square core to fill the wider town.

`src/data/westernTownBounds.js` records the added roads, trailheads, fixtures
and patrols. Sunkist's expanded orchard lane uses the existing illustrated
terrain and props; its eight established buildings and opening tour retain
their own coordinates. Gate sprites, residents and the player remain live
objects above the terrain.

### Eastern architecture

Each file in `assets/handheld-world/town-facades-v28/` is a transparent
1254 × 1254 atlas of four individually designed buildings. Fenlight's raised
marsh structures, Coppervale's railway and workshop buildings, Amberwick's
orchard buildings and Ringhaven's waterfront structures have different
silhouettes and working details.

`src/data/villageFacades.js` records the measured crops, visible outlines
and actual doorstep positions. `src/components/VillageFacade.js` draws those
crops without distorting their proportions. `entryArt.footX` and `footY`
align the measured doorstep to the authored door. Taps on the visible
building outline resolve to its door; transparent surroundings remain ground.

The four town plans in `src/data/villagePlans.js` determine their distinct
shorelines, work yards, streets, buildings and gates. `roadVillages.js`
registers those plans. Keep open marsh, canal and lagoon water where the plan
calls for it; do not fill authored shorelines with generic grass.

The 24 regional interiors each have a working local feature, registered in
`buildingIdentity.js` and drawn through `VenueFeature.js` / `venueDiagrams.js`.
These native-vector diagrams show instruments and small mechanisms. They are
not substitutes for architectural paintings. See
[BUILDING_IDENTITIES.md](BUILDING_IDENTITIES.md) for all 32 enterable places.

## V27.1 direct cave-to-harbor connection retained

The former `assets/handheld-world/glimmerdeep/alder.png` belonged to the
intermediate grassy meadow between Windrise Steps and the harbor. V27.1
removed that playable map and its runtime background. The three cave
paintings now lead directly to the existing Alder Reach waterfront painting.
The retired meadow remains available in Git history at V27, `c7b724d`.

The red postbox sits on the waterfront's upper street at (13, 10), with
approach (13, 11), between Harbor Gym and Bluebell Inn. Its existing live
sprite and daily-mail interaction stay aligned to the paving. The harbor's
arrival remains (17, 32); its south causeway at (17, 34) leads back to
Windrise. V28 keeps that direct connection and removes the remaining
separate Saltwind Gardens trail junction along with the other six junctions.

## Streets, interiors and discoveries

The expanded streets reuse the existing trees, shoreline materials and
furnishings around the new individual buildings. A character's cell ends at
its rendered foot line. Keep collision cells, visible steps, gate approaches,
bridge decks and narrow boardwalks registered to the same geometry.

Regional interiors use 24 plans in `src/data/districtRoomPlans.js`, with
different widths, windows, partitions and furniture arrangements. The 104
cave, ruin and gallery plans in `src/data/fieldPlacePlans.js` use their
regional terrain and puzzle art. Preserve readable passages and every
approach when placing decorative props. The 26 trail itineraries reuse
existing terrain paintings in individually selected sequences; Maple's
dedicated opening stays intact.

The authoritative image list is [current-art.json](../tools/current-art.json).
Each path comes from the application import graph and carries the SHA-256
hash of the image used by the game. Reference boards, previews and superseded
artwork are available in Git history at `60836bc` and the later art revisions.

## Companions

**49 field sheets** contain the original drawings for all 58 families and
their specialist forms. The selector uses page 49 for the three specialist
forms in every pose. It skips the earlier alternate cells on shared sheets.
The four sheets for stationary opponents and eleven human kits are separate.

- [Field registry](../assets/illustrated/companions-authored/field14/registry.json) records the image hashes, cell boundaries, silhouette clips and save keys.
- [Field selector](../src/data/fieldArt.js) chooses the actual drawing for each direction, gait, expression and growth path.
- [Resident atlas](../src/data/residentAtlas.js) maps people and stationary opponents to their cells.

## Updating a drawing

Keep one current copy of each image. Update its registration and remove the
retired file in the same change. For new field sheets, run
`node --import ./tools/register-esm.mjs tools/field-frames.mjs --write`
and inspect the resulting crops, especially the boundaries around adjacent
wings, tails and feet.

After reviewing the change, run `node tools/test_runtime_art.mjs --refresh`
to update the inventory. Stage the new paths and deletions before running
`npm test`. The checks compare the inventory with the application imports
and Git index, inspect the PNGs and compare the three stages in each family.
The current user instruction prohibits browser use. Inspect local assets,
rendering geometry and real screen callbacks, and run the export checks.
Report that these checks do not establish a browser or physical-device
walkthrough. A later device review needs the user's authorization for that
environment.
