# Companion Quest — project definition

## The game

Companion Quest is an original creature-companion adventure built around
exploration, exercise sessions, and daily care. Players develop a Circle of
companions while exploring a connected town, home, fitness hall, and regional
trails. In the normal journey, measured activity and player-confirmed sessions
drive progression. A separate browser practice adventure makes the gameplay
available for testing without a phone step counter.

The immediate deliverable is a playable, visually coherent browser version
with working navigation, interactions, challenges, progression, and saving.
iPhone and Android follow through the same Expo/React Native project, with
physical-device validation before a mobile release. Existing code and bundled
assets provide a substantial playable implementation. The current source and
browser verification is complete as recorded below; physical-device and
production-provider validation remain separate.

## Agreed design direction

| Area | Direction |
| --- | --- |
| World | Detailed pixel-art exploration with connected paths, rich woodland layers, clearings, water, readable buildings and equipment, and clear interaction points. Show the complete interior of each room by default; keep doors, stations, and movement controls visible. |
| Creatures and portraits | Current clean-outline atlases, compact authored human proportions, rounded creature forms, and readable silhouettes. Preserve original anatomy, names, distinct family stages, outfits, and character identity. |
| Interface | Ink-blue and teal chrome, pale surfaces, gold accents, rounded panels, readable text, and consistent touch and keyboard controls. Preserve legibility on short and narrow screens. |
| Animation | Continuous scrolling trails with walking party members; stop scenery and gait together. Humans use four authored directions; creature walking uses three poses with left/right mirroring. Keep feedback and growth ceremonies, and honor reduced motion. |
| Platforms | Browser first, then iPhone and Android. Keyboard, pointer, and touch interactions should reach the same game systems. |
| References | The user's selected mountain-hike image is primary for fine pixel detail, rich forest atmosphere, and depth. The latest pixel-town and terrain references guide compact top-down exploration. Preserve Companion Quest's original expression. |

Generation records for the current pixel art are in
[generation-prompts.json](../assets/handheld-world/generation-prompts.json).

No older artwork may appear during
play, including image-error fallbacks. Runtime rasters come only from the
current compact human kits, `companions-v2`, `companions-walk`, and
`assets/handheld-world`. Menus, controls, items, tokens, badges, and module
icons use the current code-native visual system. A failed character image
shows a quiet new vector emblem. Archived originals remain available for
provenance and source-art validation, outside the runtime import graph. The
[illustrated art record](ILLUSTRATED_ART.md) identifies the current assets,
manifests, and historical sources.

## Functional invariants of the rebuild

This is a presentation rebuild of the existing game. Preserve every game
action, movement ID, progression value, reward rule, save migration, map
collision, interaction, and account/privacy boundary. Creature anatomy and
identity, family relationships, distinct life stages, character identities,
and outfit choices remain intact.

Normal play continues to depend on real activity and confirmed sessions.
Browser practice remains isolated from normal saves, accounts, network
services, and sensors. Continuous trail movement, coordinated stops, reduced
motion, readable battle placement, and clear attack feedback remain required.
Interior framing may change the view and visual scale; it must preserve room
navigation, collision, doors, station actions, and remembered positions.
Connected landscape generation may add visible terrain and nature detail;
it must retain route identities, reserved walking space, encounter rules,
movement accounting, and stable scene positions during travel and stops.
The current trail uses a full continuous scenic canvas: `TRAIL_VISTA` supplies
the title and forest view, regional crops supply the other environments, and
perspective foreground objects share the travel clock with the party's gait.

## The player loop

1. **Arrive and pair.** Choose a character, meet Coach Maple, select a goal, and
   form the first companion bond. The guided introduction teaches the home,
   gym, and first session.
2. **Explore and discover.** Move around the town and use its stations. Trail
   progress reveals companions and obstacles across different regions.
3. **Take a challenge.** Choose an exercise, complete or adjust the set, and
   confirm the work. Use companions, supplies, and Kinship Knots through the
   existing challenge rules.
4. **Care and train.** Complete workouts, use the Forge, log daily care, and
   review the journal. Eligible activity earns growth, bond, and Quest Credits.
5. **Develop the Circle.** Change the active companion, earn evolutions, clear
   Keepers and regional Wardens, and open further trails.

The interface must explain which actions are virtual navigation, measured
activity, player-confirmed exercise, or simulated practice. The camera feature
is a live mirror with movement cues; it is not automated movement assessment.

## Existing scope

The roster contains **190 creature entries: 174 companion forms in 58
three-stage families, plus 16 obstacles**. Sproutle, Emberkit, and Drip remain
the original starters. The route data contains **26 trails across 11 regions**.
These counts come from [creatures](../src/data/creatures.js),
[routes](../src/data/routes.js), and [regions](../src/data/regions.js).

| System | Implemented behavior |
| --- | --- |
| Places | Sunkist Lane, Quest Fitness, downstairs and bedroom maps; usable doors and stations; remembered room positions; keyboard and tap/click movement. |
| Adventure | Trail encounters, exercise challenges, companion befriending, Team/Circle management, Index, leveling, evolution, Keepers, Wardens, Pins, and Charms. |
| Training | Guided and preset sessions, custom Workout Forge plans, movement guidance, muscle map, camera mirror, and five cardio machine types. |
| Care and journal | Hydration, nourishment, sleep, stillness, recipes, attendance, activity history, and weekly summaries. |
| Economy | Earned Quest Credits, supplies, shop purchases, and Quest Ledger rewards. Gym cardio uses active-time accounting and stays separate from trail mileage. |
| Continuity | Local saves and migrations, interrupted-cardio recovery, sound options, reduced motion, and a navigation back stack. |
| Optional services | Account, cloud-save, and friends flows; factual local Coach answers; remote Coach through a configured backend. Provider and production-service validation remains separate. |

These are existing systems being retained and improved. Exact progression and
reward rules remain in the [Game Bible](GAME_BIBLE.md) and source. Further
features and storefront delivery need their own agreed scope and validation.

## Browser practice and real progress

The title's **Try a practice adventure** action opens `?practice=1`. Practice
starts with three level-one companions and sample supplies so a tester can
reach the main systems immediately. Trail and cardio practice controls feed
the existing encounter and session logic. The regular challenge, growth, shop,
and journal screens operate on the practice state.

A persistent banner identifies this mode. Its save and interrupted-session
keys are separate from the normal journey. Practice cannot access accounts,
restore or upload cloud saves, contact friends, use the remote Coach, or start
sensor/GPS subscriptions. Reset affects practice only, and Exit returns to the
normal journey. The original development-only distance injector stays gated.
The detailed contract and checks are in [PRACTICE.md](PRACTICE.md).

## Release acceptance

Use source checks, playable review, and device evidence together. Passing a
bundle establishes that the application can be packaged; it does not establish
that sensors, provider sign-in, or every rendered screen work on a phone.

### Source checks completed — December 2, 2026

- The original roster and progression identifiers stay preserved. Current
  character checks cover all 190 creature/obstacle forms, three locomotion
  poses per form, and 11 human character/outfit kits with four directions and
  three poses. Historical source-image tests retain their provenance role.
- The runtime-art guard follows the local import graph from `App.js`, requires
  every reachable raster to exist in the approved current-art directories,
  and rejects archived artwork, including pre-compact human references.
- World checks cover the 96 registered props across six transparent atlases,
  their measured crop boundaries and ground contact, 20 scene crops across
  five scene sheets, three ground materials, the separate full trail vista,
  and all 26 trail scene mappings. The nature sheet adds 16 landscape props
  while preserving the original 80 object identities and functions. Icon
  checks cover current item, charm, token, badge, and module artwork.
- Connected-landscape checks cover stable world-coordinate masks and
  landmarks, visible phone-sized forest and coastal features, and clear
  walking space. Whole-room framing checks cover all 30 maps at narrow,
  portrait, and landscape sizes, natural prop proportions, continuous walls,
  camera limits, and unchanged interaction coordinates.
- Practice has separate persistence and explicit account/network/sensor gates.
  Its regression suite checks mode selection, storage isolation, reset, bounded
  sample input, and rejected cross-mode or remote writes.
- Navigation checks cover keyboard mappings, collision-respecting paths, and
  pointer coordinate conversion. Illustrated-map checks cover authored map
  cells and the environment/home/gym render mappings.
- Existing regression checks cover save migration, trail/cardio accounting,
  session rewards, quests, companions, and relevant backend behavior. Battle
  layout and trail motion have dedicated guards for the responsive composition
  and coordinated movement states.

Run the full suite with `npm test` after installing the application and server
dependencies. Art reproduction requires **Pillow==12.0.0** from
`tools/requirements.txt`; see the [README](../README.md#verify-changes).
The final `npm test` run exited successfully, including all 42 checked doc
figures, 96 prop crops, all 190 creature forms and 11 human kits, the runtime
art graph (180 local modules / 68 rasters), 288 scene placements, 256 landscape
cases, 640 trail camera samples, scenic motion lifecycle checks, and all 13
battle layouts. Sprite and audio regeneration also exited successfully with
zero tracked output drift. Official web and Android exports passed. The final
production export contains no temporary QA pages or router override.

### Browser review completed

Fresh-browser inspection covered the title, town, complete home/gym interiors,
forest and coast trails, and encounters. Main rooms retained whole-interior
framing and natural object proportions at 390px phone width. Trail and battle
layouts were reviewed at 320 × 568 and 740 × 320. Enemy names/kind labels fit,
creatures stood on visible ground, and a confirmed Squat Quake practice attack
changed enemy Resolve from 40 to 16. The full scenic trail and perspective
foreground were inspected with the final artwork.

### iPhone and Android release gate

- [ ] Test motion permissions, real steps, GPS activities, camera permissions,
  and denial/recovery paths on physical devices.
- [ ] Test pause, background, interruption, app termination, resume, and saving
  without duplicate distance or rewards. Use [PHONE_TEST.md](PHONE_TEST.md).
- [ ] Review safe areas, small screens, keyboard overlap, text scaling, touch
  targets, memory use, frame pacing, battery behavior, and offline restarts.
- [ ] Validate signed native builds and any configured account providers,
  cloud conflicts, backend deployment, and remote Coach with real credentials.

Physical-device sensors, native permission/lifecycle behavior, and real
account-provider handshakes remain unverified. Browser inspection, server
regressions, and successful exports do not establish a complete mobile or
production-backend release.
