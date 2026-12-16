# Current art kit

## V27.1 retired meadow background

`assets/handheld-world/glimmerdeep/alder.png` belonged to the intermediate
grassy meadow between Windrise Steps and the harbor. V27.1 removes that
playable map and its runtime background. The three cave paintings now lead
directly to the existing Alder Reach waterfront painting. The current runtime
inventory is **154 image files**. The retired meadow remains available in
Git history at the V27 commit, `c7b724d`.

The red postbox moves onto the waterfront's upper street at (13, 10), with
approach (13, 11), between Harbor Gym and Bluebell Inn. Reuse its existing
live sprite and daily-mail interaction. Keep its base aligned to the paving.
The harbor's arrival remains (17, 32); its south causeway at (17, 34) leads
back to Windrise. This removal leaves the seven V27 junction paintings and
their measured layouts intact, including `junctions-v27/alder.png` for
Saltwind Gardens.

## Individual town junction paintings

V27 uses seven square PNGs under `assets/handheld-world/junctions-v27/`, one
per town. Each painting is 1254 × 1254 and registers to its own 35 × 35 plan.
The crooked maple, millrace, coastal crescent, reed islands, canal crossing,
orchard terraces and root loop each have different routes and landmarks.
Keep the original image proportions. Only the active town is drawn.

The paintings supply terrain. Gates, the trail board, the bench and road signs
are live objects; residents, the player and follower remain separate actors.
Their foot positions and collision approaches must agree with the painted
ground. A character's cell ends at its rendered foot line. Check the bridge
decks, narrow boardwalks, stairs and coastal edges in a full-size walking view
as well as the overview.

The image registry is `src/components/JunctionArt.js`. Individual geometry
and patrols live in `src/data/junctionLayouts/west.js` and `east.js`;
`src/data/trailJunctions.js` registers their interactions. Do not replace an
individual plan with a shared grid and palette variations. Each new town,
area and playable room needs its own arrangement of routes, work and landmarks.

The adjacent `.provenance.json` files record the built-in image-generation
prompts, targeted revisions and final hashes. The seven older junction JPEGs
are retired in the same revision that registers the seven PNGs. That V27
replacement kept its inventory at 155 images; retiring the separate meadow
background in V27.1 brings the current inventory to 154.

## Streets, interiors and discoveries

The four expanded eastern streets use the existing illustrated buildings,
trees, shoreline materials and furnishings. Their dimensions and surface
materials are defined individually in `src/data/villagePlans.js`. Keep the
marsh and lagoon water open where the plan calls for it; do not paint generic
grass over authored shorelines. New geometry does not require duplicate
raster sheets.

Regional interiors use 24 plans in `src/data/districtRoomPlans.js`, with
different widths, windows, partitions and furniture arrangements. The 104
cave, ruin and gallery plans in `src/data/fieldPlacePlans.js` use their
regional terrain and puzzle art. Preserve readable passages and every
approach when placing decorative props. The 26 trail itineraries reuse
existing terrain paintings in individually selected sequences; Maple's
dedicated opening stays intact.

The authoritative image list is [current-art.json](../tools/current-art.json).
Each path comes from the application import graph and carries the SHA-256
hash of the PNG used by the game. Reference boards, previews and superseded
artwork are available in Git history at `60836bc`.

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
Check the poses in the game at phone and desktop sizes before release.
