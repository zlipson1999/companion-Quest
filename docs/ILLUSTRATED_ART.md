# Illustrated art direction and provenance

Companion Quest uses detailed handheld pixel art. The same materials carry
from the timber and gravel of Sunkist Lane into its rooms and trailheads.
Keep doorways readable, feet aligned with the ground, and furniture within
reach. Check the silhouettes of new companions at the size they appear
beside a walking player.

## V22 visual standard

Use the shared pixel sampling rule for character, building, trail, room, district, prop and collectible sheets. Keep original aspect ratios. Align feet at the cell baseline and layer actors by their rendered foot position. Use a 1.6-tile standing height for people and the authored species footprint for companions. Use the same narrow contact ellipse under every standing figure. Place prop shadows at the base of the crop. Ground highlights come from the upper left. Keep cool shadows, warm lit surfaces and a dark local outline. Use one light wash over an entire street at dawn, dusk or night. Place light and water accents over the source of the light or current.

Paint a district on a 35 × 35 grid and an underground chamber on a 25 × 25 grid. Keep play cells on visible roads. Route a roof tap to the entrance, and test that the player can reach it from the spawn. Full-size play uses whole pixel tile sizes. Overview uses the same collision geometry. Light and reduced-motion settings keep every route and clue available. Run the camera, depth, chapter and runtime art checks before publishing.

## V22 artwork

The [current image inventory](../tools/current-art.json) records every PNG
path and SHA-256 hash. [Wildforms](WILDFORMS.md) covers evolution and pose
selection. See the [art kit](ART_KIT.md) for verification and updates.

| Layer | Current files | Registration |
| --- | ---: | --- |
| Companion poses | 49 | [Field sheets](../assets/illustrated/companions-authored/field14/registry.json) |
| Stationary opponents | 4 | [Resident atlas](../src/data/residentAtlas.js) |
| Human kits | 11 | [Character manifest](../assets/illustrated/characters/compact-manifest.json) |
| Town, tunnel, interiors and props | 20 | [Cohesive world](../assets/handheld-world/cohesive-v3/) |
| Nature, biomes, scenes and vista | 9 | [World](../src/data/illustratedAssets.js) and [scene](../src/data/sceneArt.js) registries |
| Trail maps and trail sections | 32 | [Maps](../src/data/trailMaps.js) and [sections](../src/data/trailSectionArt.js) |
| Four cave chambers, Alder Reach entrance and two object sheets | 7 | [Glimmerdeep](../src/data/glimmerdeep.js) |
| Two full district maps | 2 | [Town services](../src/data/districts.js) |
| Seven town stops and the Lane Taxi illustration | 1 | [Road stops](../src/screens/TravelScreen.js) |
| Battle stages | 5 | [Battle art](../src/data/battleSceneArt.js) |
| Bag contents and wardrobe | 2 | [Items](../src/data/pixelItems.js) and [clothing](../src/data/clothingArt.js) |

The game loads every sheet in the table. It picks the current cells at
runtime. For example, each specialization of the Pebblepup family always
uses page 49. The first 48 pages also supply the main evolution lines.

Generation notes may mention an earlier input by filename or hash. Check
revision `60836bc` for retired sources, old previews and early lineup boards.
Only keep pictures used by the game in the current checkout.
