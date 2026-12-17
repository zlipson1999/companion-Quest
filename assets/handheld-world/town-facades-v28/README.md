# Eastern town facades — V28

These four original RGBA atlases were generated with the built-in image tool for Companion Quest's town expansion. They are preserved without raster editing. Each file is 1254 × 1254 pixels and contains four illustrated buildings: hall at top left, craft at top right, inn at bottom left, and taxi at bottom right.

## Reconstructed integration notes

These notes reconstruct the integration brief from the finished artwork and accepted building identities. They are **not the verbatim generation prompts**; those prompts were unavailable after the interrupted generation session.

Keep the existing warm, detailed, hand-painted village style, readable frontal doors and a transparent background. Give every building a recognizable working feature while retaining its town's materials and climate:

| Town | Hall | Craft | Inn | Taxi |
| --- | --- | --- | --- | --- |
| Fenlight | Marsh Hide with birdwatch slits and a thatch lookout | Bird Sanctuary with a screened nesting annex | Reed Nest with rain chains and a drying porch | Raised dispatch hut with a flood gauge and paddles |
| Coppervale | Signal Archive with a timetable drum tower | Clock Works with an exposed pendulum bay and sawtooth roof | Switchback Inn with a retired carriage sleeping wing | Converted goods office with luggage scales |
| Amberwick | Finish Line Studio with race ribbons and flags | Cider Press with an open press shed and bottle bay | Honeycomb House with a honeyglass sunroom | Harvest-coach canopy with basket racks |
| Ringhaven | Signal Library with a tide-chart gallery | Chart Room with a projecting compass bay | Tidepool House with a book-exchange porch | Dock-signal lantern and rope pavilion |

## Runtime registration

`src/data/villageFacades.js` stores the measured crop rectangles, doorstep anchors and local click silhouettes. `src/components/VillageFacade.js` clips the intact atlas at runtime. `roadVillages.js` uses the same measurements for building placement and projects the silhouettes into the shared map target system. Alpha greater than 100 defines the measured ink; crop padding retains antialiasing pixels. The largest external alpha-boundary loop is simplified to a three-pixel tolerance, preserving open gaps beside chimneys and steep roofs. Significant inner contours remain explicit holes so clear air between bunting and a roof also stays untargeted. `tools/register_village_facades.py` reproduces this geometry. Source pixels are never rewritten by registration.

All sixteen doors stay at their existing town coordinates. The facade baseline is the last opaque doorstep row; the step's horizontal center is measured from its lowest five opaque rows. The renderer scales proportionally and aligns that step with the logical doorway.

## SHA-256 of original sources

- `amberwick.png`: `f125c6cec7d637c10e5df788863aaebb633497c4dad3bb04b4f5d4cfd276446b`
- `coppervale.png`: `f37c3ee19776bc39c824bfbaf2da2c1fc7263ccea2400679f443d48f17a61307`
- `fenlight.png`: `de68cf641c2192525027663aeb1dc0d6e154ee8145b640fb4bcb84ed9461c086`
- `ringhaven.png`: `fdf2ca8deeb148cdb62f729d7715cda47bc01a33362b1116ae15d9981288e813`
