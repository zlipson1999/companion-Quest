# Battle clearings, version 3

Original raster environments generated with the built-in image generation tool on December 3, 2026. User references informed pixel scale, layered distance, broad foregrounds and dawn/dusk colors. Reference images and their watermarked pixels are not runtime assets.

## Source images

| PNG | Top left | Top right | Bottom left | Bottom right |
| --- | --- | --- | --- | --- |
| battle-a.png | Forest | Meadow | Coast | Arid |
| battle-b.png | Volcanic | Snow | Wetland | Deep forest |
| battle-c.png | Rocky plateau | Ice cavern | Geothermal terrace | Orchard |
| battle-d.png | Alpine | Mangrove riverbank | Petrified woodland | Moonstone |

Each atlas is 1536 × 1024, with four 768 × 512 panels. Runtime crops inset each panel by four pixels to keep neighboring scenes out of filtered native edges. `battle-hall.png` is one 1536 × 1024 gym sparring scene. The five original PNGs total 9,611,671 bytes. Only the selected source image is rendered in an encounter; four outdoor scenes share each atlas.

The original generated PNG bytes are preserved exactly. `provenance.json` records their SHA-256 hashes, dimensions, sizes and source output filenames. `generation-prompts.json` contains the complete prompts. No raster resampling, palette conversion, cropping, paint-over or reference-image compositing was performed.

## Runtime composition

`src/data/battleSceneArt.js` registers all seventeen scenes and preserves all existing route-to-scene mappings. `solidFrom` records a conservative start of clear ground across the central actor area. The scenes use continuous floors with larger scenery at their outer edges; actors and their small stepped contact shadows are still rendered by the existing battle components.

`src/data/battleSceneFrame.js` retains the complete scene on normal battle panes. When a short pane places the far companion higher, it crops only enough from the top to keep ground beneath that companion. The source is always scaled uniformly, with its bottom aligned to the pane. `BattleStage` accepts an optional normalized `groundAt` for the measured far actor's feet; its fallback uses the existing battle layout. The outdoor time-of-day veil remains active, and the indoor hall keeps its authored light.

## Verification

Run `node --import ./tools/register-esm.mjs tools/test_battle_scene_art.mjs` from the project root. The test validates all 26 route mappings, 17 unique frames, PNG dimensions and original-byte hashes, a 12 MiB asset budget, and 476 measured/fallback phone and desktop placements. It checks solid floor beneath both actors, uniform scaling and isolation from adjacent atlas panels. Browser review remains necessary for the final composition with live sprites and status panels.
