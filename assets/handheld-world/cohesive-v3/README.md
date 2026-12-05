# Cohesive pixel world, version 3

Original raster assets for the December 3, 2026 town and interior redraw.
User-supplied references guide pixel scale, materials, compact furniture and
distinct architecture; their pixels, logos and watermarks are not runtime art.

## Assets and registry

| Source PNG | Registered content |
| --- | --- |
| environment.png | 16 outdoor props, including trees, benches, lamps, signs and planting |
| town-wellness.png | Wellness Board, Pond Tap and Stretch Green rail |
| town-directional.png | West-facing pond bench, north-facing garden bench and east-facing drinking tap |
| garden-planting.png | Herb bed, pollinator flowers and flowering trellis |
| lane-fixtures-daylight.png | 16 exterior props sharing a walnut, limestone and foliage palette |
| lane-garden-daylight.png | Herb bed, pollinator flowers, timber trellis and a low limestone stepping stone |
| home.png | 16 main home furnishings |
| home-detail.png | 16 supplementary home objects and wall details, including the rear-facing sofa/chair and low coffee table |
| gym.png | 16 equipment and service fixtures |
| gym-wall-boards.png | Training chalkboard, pinned friends noticeboard and gym name plaque |
| lane-buildings-soft-detail.png | Home, Quest Fitness and Garden Cottage with receding side walls, quieter roof and masonry detail, and matching daylight |
| materials.png | 9 material crops: wood, rubber, paving, grass, earth, water, plaster, fabric and masonry |
| lane-materials-daylight.png | 4 town material crops: sage grass, smaller limestone paving, loam and slate-teal pond water |

These eleven object atlases join the retained `nature`, `trailA` and `trailB`
atlases for **14 world object atlases and 147 registered props** overall. The
material sheets are separate from that object-atlas count.

`src/data/illustratedAssets.js` owns source dimensions, measured integer crop
frames, content bounds and bottom insets. `assets/handheld-world/object-layouts.json`
records measured source layout metadata. Transparent gutters keep neighboring
objects out of each crop; content bounds preserve complete feet, foliage and
handles. Runtime placement uses the native aspect and grounded base rather
than stretching an object to fill its cell.

`src/data/maps.js` owns logical map dimensions, interactions and collision.
Explicit furnishings are rendered once across their full occupied rectangles;
facade bounds and door anchors come from `map.buildings`. Upright art may extend
behind a footprint, while `worldFrame.js` keeps the visible base aligned and
the walking aisles clear. Whole-view framing includes overhang. Foreground
occlusion becomes partly transparent near the player without changing collision.

## Source preservation

`generation-prompts.json` contains the generation instructions.
`provenance.json` records original output filenames, PNG hashes, dimensions,
sizes, transparency edits and reference hashes. The installed PNGs preserve the
selected generation/edit output bytes; no external raster resizing, recoloring
or crop extraction is performed. Transparency corrections use image-generation
edits, whose resulting files are installed unchanged. Crop and placement
corrections belong in metadata.

The reference files under `style-references/` are source documentation only.
New trail landscapes, battle backgrounds, compact human poses and item icons
have their own registries and manifests. See `docs/VISUAL_REBUILD.md` for the
complete accepted brief and the release gate. This asset note does not assert
completion of the final browser, export or deployment checks.
