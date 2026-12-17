# Western town edges — V28

These paintings extend the two established western towns eastward. They are full-map underpaintings for a 47 × 35 grid. `DistrictArt` draws the unchanged 35 × 35 original core above each one at the same tile scale and at the original origin. The game exposes only the twelve added eastern columns. The extra width therefore does not move, enlarge or replace a core building, street, door, cave causeway or arrival point.

| Asset | Visible extension | Original core overlay |
| --- | --- | --- |
| `alder.png` | Net-mending court, terraced coastal paths, limestone recess and lower shore promenade | `../glimmerdeep/alder-port.png` |
| `pinecross.png` | Millstream bridge, waterwheel lookout, cedar workyard and forest lane | `../glimmerdeep/pinecross.png` |

Gate positions, walkable cells, inspection approaches and three outer resident patrols per town live in `src/data/westernTownBounds.js`. Trail signs are active native fixtures over these backgrounds. There is no separate junction map.

The adjacent provenance files record hashes, dimensions, registration and the available generation history. Unavailable exact prompts are explicitly marked unavailable. The Alder correction instruction summary is non-verbatim.

Temporary SVG/Sharp composites were used to check the unchanged core overlay, the visible seam and the walkable footprint. They were diagnostic renders only; the shipped PNGs were not edited with raster scripts. Validation used local source, image inspection and pathfinding checks. No user browser or CUA session was used.
