# Current art kit

## Town garden paintings

The seven JPEGs under `assets/handheld-world/junctions/` are original backgrounds generated from Companion Quest’s collision layouts and the existing mill and harbour artwork. Only the active town is drawn. Keep the image at its native 11:9 framing on a 33 × 27 grid. Residents, the player and the follower are separate actors. Check the limits of the path, arch feet, board, bench and sign on each painting before replacing it. The registry is `src/components/JunctionArt.js` and the walks are in `src/data/trailJunctions.js`.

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
