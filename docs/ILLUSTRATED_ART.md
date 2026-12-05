# Illustrated art direction and provenance

Companion Quest uses detailed handheld pixel art with fine material and foliage
clusters, layered woodland, distant mountain depth, and readable top-down
buildings. The creatures, characters, items, and scenery share that art
direction.

The 13 base-world PNG
generation jobs are in
[generation-prompts.json](../assets/handheld-world/generation-prompts.json),
with output hashes and source records in
[provenance.json](../assets/handheld-world/provenance.json).

Four panorama jobs produced the 16 trail horizons.
Their prompts are in
[trail-horizons-prompts.json](../assets/handheld-world/trail-horizons-prompts.json)
and their row mappings, dimensions, source records, and hashes are in
[trail-horizons-provenance.json](../assets/handheld-world/trail-horizons-provenance.json).
The current world set therefore contains 17 PNG sources.

## Current runtime direction — December 3, 2026

Current world art uses crisp stepped edges, fine material and foliage
clusters, consistent light, and readable top-down scenery. Natural proportions
and rich layered forest depth follow the selected hiking reference; the town
and interiors use compact footprints and practical furniture. People retain
their current compact authored proportions. They are
redrawn at approximately three head-heights while preserving each character's
identity and outfit. Their body proportions are authored in the artwork;
the renderer does not squash a taller image to imitate that result.

| Runtime layer | Source and behavior |
| --- | --- |
| Creature portraits | All 190 creature/obstacle forms use the current `assets/illustrated/companions-v2` atlases. Original anatomy, names, family stages, and silhouettes remain distinct. |
| Creature travel | The existing front/side cycles cover all 190 forms. `assets/illustrated/companions-rear` adds three authored rear poses for all 174 playable companion stages. Up-trail travel uses these genuine back views; left/right travel can still mirror the existing art. |
| Human travel | Eleven character/outfit kits in `assets/illustrated/characters`, each with four directions and standing/left-step/right-step poses. Shared aspect and per-kit extents keep compact figures readable. |
| World objects | Six transparent pixel-art atlases in `assets/handheld-world` contain 96 registered environment, home, gym, regional, and nature objects. Existing object identities and functions remain intact. |
| Trail landscape | Finite world geometry supplies the traversable ground, winding path, encounter grass, and end clearing. Accepted route distance moves the actors along the path under a bounded following camera; the scene cannot continue indefinitely after arrival. |
| Scenes | Five pixel-art scene sheets provide 20 environments, including regional and title/home/town/gym crops. The standalone `trail-vista.png`, exported as `TRAIL_VISTA`, supplies the title. |
| Trail horizons and palettes | Four new square atlases provide 16 wide panoramic rows, registered in `trailHorizons.js`. Each route's distant rim selects its own panorama. `trailBiomes.js` coordinates the actual playable ground, path, water, edge, highlight, and habitat colors with that view. |
| Encounters | Current scene crops provide the setting. Responsive actor positions and measured status-panel heights determine the composition and attack travel. The nearby player companion remains larger than the distant opponent. |
| Interface and icons | Shared ink-blue/teal chrome, pale surfaces, and gold accents; code-native panels, meters, and navigation glyphs. `GameIcon` and `handheldIcons` supply current items, charms, tokens, badges, and module illustrations. |

The user's December 3 correction makes the mountain image a style reference
and distant view, rather than a literal road painting beneath stationary
characters. `TrailScene` presents elevated, readable terrain with the horizon
behind it. `finiteTrail.js` owns route positions, path geometry, finite bounds,
camera projection, and the upcoming encounter location. `trailWorld.js` retains
the regional material and prop vocabulary. The current grass, earth, water,
canopies, rocks, logs, and tall-grass art are reused with their exact PNG pixels.
The new panorama source pixels also remain unchanged; bounded crop metadata
selects each row. The panorama occupies a shallow distant rim, while the finite
terrain remains the surface the characters traverse. Regional palettes and
texture strengths join these layers, with fixed volcanic fissures outside the
walking lane and endpoint clearings.
Encounter vegetation is selected from the same current registry for all 16
biomes: forest tall grass, coastal or wetland reeds, dry scrub, heather, ash
shrubs, or snow shrubs. Habitats whose footprints reach the physical endpoint
use a smaller fixed side bed, including thresholds just short of the distance
quota, so plants do not cover the arriving party. The cue remains below the
vista rim.

The hiker follows both coordinates of the path and changes facing with its
tangent; the companion follows on the same route. Sprite scale stays readable
instead of shrinking toward a vanishing point. Accepted trail miles determine
progress, including when a saved route is reopened. The camera holds at the
start and end margins, follows through the middle, and reveals a physical end
clearing. Taller encounter grass marks the existing upcoming encounter
threshold. Reaching the distance quota does not erase remaining challenge-rep
or Keeper/Warden requirements, and continuing real activity cannot extend the
painted path beyond its endpoint. Displayed progress and shared gait remain
coordinated through pause, hidden-tab, background, and reduced-motion states.

Interiors open with the complete room visible. `src/data/worldFrame.js` shares
the artwork bounds, natural-aspect placement, ground registration, fitted
camera, and optional closer-view limits. Bounds include artwork beyond the
raw grid, and continuous wall surfaces preserve doors and authored collisions.
The renderer and pointer mapping use the same geometry. Main rooms were
visually checked at 390px phone width for complete framing and natural sizing.
Fresh-browser review also covered the full title, town, forest/coast trails,
320 × 568 and 740 × 320 trail/encounter layouts, and a confirmed practice
attack.

`tools/make_illustrated_characters.py` reads the alpha bounds of the original
transparent PNGs and emits crop metadata. It does not rewrite image pixels.
Each walk cycle shares an extent so alternating poses do not change scale.

The illustrated registry covers every current creature and portrait key.
A character image error displays a quiet new vector emblem. It never loads
an old indexed sprite, source portrait, or painted stand-in. Undiscovered
creatures retain the silhouette treatment. Gameplay icons are code-native
illustrations; navigation uses the separate `InterfaceGlyph` component.

`tools/test_runtime_art.mjs` statically traverses local imports, re-exports,
and literal loads from `App.js` using Babel. Every reachable raster must exist
and belong to one of these current-art directories:

- `assets/illustrated/characters/`, excluding `reference-pre-compact/`.
- `assets/illustrated/companions-v2/`.
- `assets/illustrated/companions-walk/`.
- `assets/illustrated/companions-rear/`.
- `assets/handheld-world/`.

Original masters, superseded world images, pre-compact human references, and
indexed reproduction data remain in source control for provenance and
archival validation. They are not runtime artwork or error fallbacks. Existing
audio is preserved and is allowed by the runtime-art guard.

### Current world assets and manifests

All current world rasters live in `assets/handheld-world/`. Their generated
pixels remain unchanged; runtime crop metadata determines the visible bounds
and ground contact. The new pixel sheets replace the smooth cel files at the
active paths. The final runtime-art guard and rendered inspection must verify
the finished graph and presentation after integration.

| Files | Content and runtime registration |
| --- | --- |
| `environment.png`, `home.png`, `gym.png`, `biomes-a.png`, `biomes-b.png`, `nature.png` | Six 1254 × 1254 RGBA sheets, 16 objects each: 96 props. Runtime atlas IDs are `environment`, `home`, `gym`, `trailA`, `trailB`, and `nature`. `src/data/illustratedAssets.js` registers complete silhouettes with measured cell boundaries and ground contact. |
| `materials.png` | Grass, earth, and water crops registered in `GROUND_MATERIALS`. |
| `scenes-a.png` through `scenes-e.png` | Five 1536 × 1024 sheets with four scene crops each. `src/data/sceneArt.js` registers all 20 scenes and 26 trail mappings. |
| `trail-vista.png` | Standalone 1536 × 1024 mountain/forest vista derived from the selected hiking reference's visual qualities. `TRAIL_VISTA` supplies the title. |
| `trail-horizons-a.png` through `trail-horizons-d.png` | Four 1254 × 1254 sources, four panoramic rows each, supplying all 16 trail biomes. `trailHorizons.js` registers isolated crop bounds with source-pixel gutters. |
| [generation-prompts.json](../assets/handheld-world/generation-prompts.json) | Canonical pixel-art prompts for the 13 base-world PNG jobs, exact selected primary reference, and durable source inputs. |
| [provenance.json](../assets/handheld-world/provenance.json) | Current output dimensions, hashes, source preservation, coverage, and crop provenance. |
| [trail-horizons-prompts.json](../assets/handheld-world/trail-horizons-prompts.json) and [trail-horizons-provenance.json](../assets/handheld-world/trail-horizons-provenance.json) | Four additional panorama jobs, 14 durable reference inputs, all 16 row identities, source dimensions, and output hashes. |
| `object-layouts.json` | Object identities and atlas layout metadata. |
| `scene-layouts.json` | Scene identities, crop layout, and source metadata. |

`SceneBackdrop` uses the shared scene-frame calculation for responsive crops
and focal positions. The 32 regional prop names remain registered across the
two biome sheets. The nature atlas adds oak, pine, and mixed canopy groups,
mossy rocks, horizontal/diagonal logs, a stump, ferns, mushrooms, reeds, grass,
wildflowers, a root arch, rock wall, saplings, and driftwood. Crop validation
checks alpha-safe seams, complete object
silhouettes, and their actual solid bases; the scene check exercises portrait,
landscape, and desktop crop placements without showing neighbouring cells.

### Compact character provenance

`assets/illustrated/characters/compact-manifest.json` records the current
character briefs and their project-relative references. Each kit preserves its
original identity/outfit and the same four-column, three-row pose order. The
compact Grove character supplies a common proportion/style reference for the
remaining kits. Assets were created with the built-in image-generation tool,
then inspected and integrated into the existing game renderer.

## Archived initial asset record

The following sections preserve the initial high-resolution art and exact
generation briefs. These assets are source-only records of earlier work;
they are excluded from the current runtime. The current manifests and runtime
overview above are authoritative for the full visual rebuild.

## Existing character art

The initial renderer used the project's original full-resolution PNG masters in `tools/reference_art`. `src/data/companionImages.js` maps all 190 creature forms to those masters. `src/data/portraitImages.js` records crops of the original three-character lineup and Coach Maple illustration. These source records remain available only for provenance and archival validation. Neither these masters nor the indexed reproduction artwork provide runtime fallbacks.

## World art

Five original image-generation assets were made for the initial implementation on December 2, 2026. Three transparent 4 × 4 atlases supplied 48 environment, home, and fitness objects. That renderer cropped atlas cells at runtime, used continuous terrain beneath them, and ordered objects and actors by foot position. The authored collision maps and interaction codes were preserved. The new world set above now supplies those visual roles.

The gym atlas received a background-removal edit to remove its pale background while preserving the equipment and 4 × 4 cell positions. The checked-in PNG is the edited result. All other assets use their original generated output.

The original ground and panorama assets served as presentation textures. Controls, navigation, battle actions, movement, encounters, equipment, saves, and rewards remain implemented in the application and are preserved by the rebuild.

## Archived asset inventory

| File | Dimensions | Role |
| --- | --- | --- |
| environment-atlas.png | 1254 × 1254 | Trees, buildings, exterior props |
| home-atlas.png | 1254 × 1254 | Furniture and home props |
| gym-atlas.png | 1254 × 1254 | Training equipment and service counters |
| meadow-ground.png | 1254 × 1254 | Continuous outdoor surface |
| forest-panorama.png | 1536 × 1024 | Title, surrounding landscape, forest battle backdrop |

## environment-atlas

Archived file: `assets/illustrated/environment-atlas.png`.

Transparent background: yes.

### Generation brief

Production-ready original 2D RPG GAME ASSET SHEET, not a screenshot and not a mockup. EXACT 4 columns and 4 rows of equal square cells, 16 distinct assets. Entire canvas square 2048x2048 if possible. Every asset sits completely within its assigned cell with generous transparent margin, never crosses cells. TRUE transparent background. No floor tiles, no labels, no text, no grid lines, no UI, no frames. Consistent elevated three-quarter top-down orthographic camera appropriate to a lush cozy adventure RPG. Finely detailed hand-painted / clean illustrated game art, warm sunlight from upper left, rich natural colors, convincing materials, clean dark outline accents, soft contact shadows. Smooth professional edges, not low-resolution pixel blocks. Objects are viewed from above enough to see tops and front faces. Keep exact row-major order. ROW 1: a full round leafy oak tree; a full tall evergreen pine tree; a round flowering shrub; a moss-covered boulder cluster. ROW 2: small cozy cream cottage with teal shingle roof and centered front door; elegant small fitness hall with warm timber walls and burnt-orange roof, centered double door, NO letters; rustic wooden park bench; tall brass lantern on dark wood post. ROW 3: wooden direction signpost; short white wooden picket-fence section; teal mailbox on wooden post; small colorful wildflower cluster. ROW 4: tuft of tall meadow grass; small cluster of pond reeds; inviting wooden trail arch gate covered with a few leaves; short flight of pale stone steps. The buildings must have full recognizable shape, entire roofs and front facades, doors facing downwards. All art entirely original.

## home-atlas

Archived file: `assets/illustrated/home-atlas.png`.

Transparent background: yes.

### Generation brief

Production-ready original 2D RPG GAME ASSET SHEET, not a screenshot and not a mockup. EXACT 4 columns and 4 rows of equal square cells, 16 distinct assets. Entire canvas square 2048x2048 if possible. Every asset sits completely within its assigned cell with generous transparent margin, never crosses cells. TRUE transparent background. No floor tiles, no labels, no text, no grid lines, no UI, no frames. Consistent elevated three-quarter top-down orthographic camera appropriate to a lush cozy adventure RPG. Finely detailed hand-painted / clean illustrated game art, warm sunlight from upper left, rich natural colors, convincing materials, clean dark outline accents, soft contact shadows. Smooth professional edges, not low-resolution pixel blocks. Objects are viewed from above enough to see tops and front faces. Keep exact row-major order. Furnishings for an inviting cottage, warm oak, cream upholstery and sage accents, cozy contemporary outdoors-person home. ROW 1: single wooden bed with sage blanket and cream pillow; a two-seat teal sofa; round oak dining table with a small bowl; tall oak bookcase full of colorful books. ROW 2: short kitchen base cabinet with pale worktop; freestanding stove oven; white refrigerator; closed double wooden wardrobe. ROW 3: writing desk with journal; simple wooden chair; warm brass floor lamp; leafy houseplant in clay pot. ROW 4: wooden staircase rising toward the back; oak nightstand with small lamp; dark flat television on low wooden cabinet; sink cabinet with a tap. Front of every object faces the viewer/downward.

## gym-atlas

Archived file: `assets/illustrated/gym-atlas.png`.

Transparent background: yes.

### Generation brief

Production-ready original 2D RPG GAME ASSET SHEET, not a screenshot and not a mockup. EXACT 4 columns and 4 rows of equal square cells, 16 distinct assets. Entire canvas square 2048x2048 if possible. Every asset sits completely within its assigned cell with generous transparent margin, never crosses cells. TRUE transparent background. No floor tiles, no labels, no text, no grid lines, no UI, no frames. Consistent elevated three-quarter top-down orthographic camera appropriate to a lush cozy adventure RPG. Finely detailed hand-painted / clean illustrated game art, warm sunlight from upper left, rich natural colors, convincing materials, clean dark outline accents, soft contact shadows. Smooth professional edges, not low-resolution pixel blocks. Objects are viewed from above enough to see tops and front faces. Keep exact row-major order. Fitness equipment for a welcoming professional wellness hall. Clean charcoal metal, teal padding, light oak details, silver bars. Recognizably functional realistic gym equipment illustrated at RPG scale. ROW 1: squat power rack with loaded barbell; horizontal dumbbell storage rack with dumbbells; flat exercise bench with teal pad; seated cable weight machine. ROW 2: treadmill with running belt and console; stationary exercise bicycle; rowing ergometer; elliptical trainer with handles. ROW 3: stair-climbing cardio machine; three kettlebells in a cluster; freestanding pull-up training rig; rack of medicine balls. ROW 4: curved light oak reception desk with small monitor; smoothie bar counter with fruit and blender; three tall teal lockers; water cooler with reusable bottle. All 16 unique equipment designs separated.

## meadow-ground

Archived file: `assets/illustrated/meadow-ground.png`.

Transparent background: no.

### Generation brief

Production game texture. Seamless tileable top-down meadow ground texture covering the entire square 1024x1024 image edge to edge. Soft lush mossy sage and warm olive-green grass, delicate individual grass blades, very subtle clover and occasional tiny off-white flowers, rich natural fine detail, even diffuse sunlight. Professional hand-painted high-resolution 2D RPG terrain, fine ink accents and painterly shading, not pixel art, not a photograph. Absolutely no paths, trees, rocks, horizons, buildings, shadows of objects, text, borders, grid, patches or seams. Uniform local color and detail density, all edges designed to tile.

## forest-panorama

Archived file: `assets/illustrated/forest-panorama.png`.

Transparent background: no.

### Generation brief

Original high-quality 2D hand-painted adventure RPG background plate for a playable creature-companion wellness game. Wide panoramic landscape 1536x1024 or larger, finely detailed lush forest glade in warm morning sunlight. A soft grassy clearing occupies center and lower half, winding pale ochre trail leads from foreground into inviting forest, layered oak and pine trees at edges, small blue pond on right, fern leaves and tiny flowers at foreground corners, distant soft blue-green mountains. Cozy, adventurous, polished professional game art. Light top-down / elevated three-quarter RPG visual feeling with painterly clean shapes, fine detail, richly shaded tree canopies, beautifully controlled atmospheric depth. Natural emerald, sage, turquoise, honey gold palette. Subtle sun shafts. Plenty of open center for game characters to be composited, not a poster. Absolutely no characters, no creatures, no words, no lettering, no logos, no interface, no borders, no pixelation. Not a blurry AI painting; clearly designed production-quality environment.

## Validation

The current gates are included in `npm test`:

- `tools/test_runtime_art.mjs`: current-only reachable raster artwork and
  missing-file detection, independently of the build.
- `tools/check_handheld_world.py`: all 96 prop silhouettes, alpha-safe crop
  seams, and measured ground contact across the six current object sheets.
- `tools/test_world_scene_art.mjs`: 20 scenes, three ground materials, complete
  trail/title/home/town/gym mappings, and 288 responsive scene crop placements.
  The standalone vista is additional full-scene art. All 16 panorama crops are
  checked against their actual four PNG sources, isolated atlas rows, existing
  route mappings, and 192 narrow/phone/landscape/desktop horizon placements.
- `tools/test_trail_landscape.mjs`: stable connected terrain masks and
  landmarks, phone-visible forest/coastal features, reserved walking space,
  and all 16 supplemental nature props.
- `tools/test_finite_trail.mjs`: accepted-distance positions, bounded following
  camera, finite path caps, stable habitat coordinates, tangent facings, saved
  re-entry, and completed routes across phone, landscape, and desktop layouts.
- `tools/test_route_journey.mjs`: distance/reps/pin endpoint states and existing
  encounter checkpoint projection without changing progression rules.
- `tools/test_world_frame.mjs`: complete artwork bounds on all 30 maps across
  three viewport profiles, natural prop aspect, grounded bases, continuous
  wall coverage, closer-camera limits, and unchanged pointer coordinates.
- `tools/test_character_art.mjs` and `tools/test_handheld_icons.mjs`: current
  human, creature, locomotion, and gameplay-icon coverage.
- `tools/test_illustrated_world.mjs`: 30 maps and 9,072 authored cells,
  including home/gym overrides and grouped objects.
- `tools/test_trail_world.mjs`, `tools/test_trail_motion.mjs`, and
  `tools/test_battle_layout.mjs`: regional scenery, actual-component finite
  traversal/grass/endpoint composition, actual horizon and terrain palette
  selection for all 16 biomes, habitat sprite mappings, visible habitat cues,
  near-end and exact-end arrival clearance, coordinated motion, and measured
  responsive encounter placement.

The original `check_art.py`, `test_companion_images.mjs`, and
`test_portrait_images.mjs` retain the historical source-art and reproduction
checks. The earlier rebuild's `npm test` run passed on December 2, 2026, including 96 prop
crops, all 190 creature forms and 11 human kits, 68 reachable rasters across
180 local modules, 288 scene placements, 256 landscape cases, 640 trail camera
samples, scenic long-session/pause/reduced-motion behavior, and 13 battle
layouts. Pinned-Pillow sprite reproduction and audio regeneration both exited
successfully with zero tracked output drift. Web and Android exports passed.
These results cover the earlier published scene.

The current December 3 finite-trail and biome source passed the complete
38-gate `npm test` chain, including 16 actual biome horizon/palette renderings,
16 panorama crops with 192 responsive placements, 48 finite layouts, and
6,192 accepted-progress samples. The current reachable art graph contains
186 modules, 92 rasters, and 21 unchanged audio files. The old scene, character,
room, application-boundary, and battle gates remain in that passing chain.
The required web build also exited 0 (`Web Bundled 3746ms index.js`, 712 modules),
with all four horizon sources included in `dist`. The Android export exited 0
(`Android Bundled 15475ms index.js`, 1058 modules). Both used that same frozen
production source; their logs are `bird-final-web.log` and
`bird-final-android.log`.

Current rendered review covered all 16 panorama and ground combinations through
the actual `TrailScene` at 310 × 460, plus the real app at 390 × 780. Fresh
practice reached the physical 1.50-mile endpoint with 30 challenge reps still
remaining, both travellers visible, and the saved endpoint restored on reload.
No new landscape browser result is claimed; landscape coverage for this
correction is automated. The earlier title, town, full home/gym, forest/coast,
landscape-encounter, and practice-attack review belongs to the prior release.
Device sensor and account handshake checks require physical devices.
