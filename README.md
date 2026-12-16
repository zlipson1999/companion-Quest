# Companion Quest

An original creature-companion adventure where walking, exercise sessions, and
daily care grow a shared journey. Explore Sunkist Lane, train at Quest Fitness,
befriend companions on the trails, and develop a Circle that evolves with you.

**V27.1 Direct harbor connection** · [Play Sunkist Lane](https://zlipson1999.github.io/companion-Quest/?sunkist=1) · [Standard adventure](https://zlipson1999.github.io/companion-Quest/) · [Practice adventure](https://zlipson1999.github.io/companion-Quest/?practice=1)

Climb north out of **Windrise Steps** to arrive directly on **Alder Reach's harbor causeway**. The intermediate grassy meadow has been removed. Follow the causeway south to return to the caves. Finch's red postbox now stands on the upper street between Harbor Gym and Bluebell Inn; delivering the daily letter still earns one Kinship Knot. **Continue** and taxi transfers bring existing Alder saves to the waterfront. See the [connection details](docs/LIVING_DEVELOPMENT_BIBLE.md#v271--direct-harbor-connection) and [current validation status](docs/CONTINUATION.md).

The seven trail districts now have individual geography: a crooked maple green, a working millrace, a coastal crescent, marsh boardwalks, a canal crossing, orchard terraces and a mangrove loop. Their paintings, walking paths and resident routes belong to each place. In your regular journey, choose **Places → Trail junction** or use Sunkist’s **Trail Gate** after Rowan’s tour. Meet the 57 outdoor neighbours and compare all 26 local gates at the trail boards. The [current gate directory](docs/LIVING_DEVELOPMENT_BIBLE.md#v27--distinct-places) lists each approach.

Walk west along the upper street in [Alder Reach](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=alder) to reach [Saltwind Gardens](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=alder&gates=1). Beyond the harbour, Fenlight spreads across reed islands, Coppervale crosses two canal bridges, Amberwick climbs through orchard terraces and Ringhaven wraps around a lagoon. These four streets have different sizes, arrival roads, business locations and landmarks.

For the trail artwork, choose **Continue → Trails → The Grove → Maple Trail** after the town tour. Look for the cold campfire at 0.05 mi and the pool below the falls at 0.10 mi, then the wagon at 0.20 mi and fallen tree at 0.30 mi. All 26 trails have their own three-part landscape itinerary. Maple retains its dedicated opening; the other routes move through their selected terrain sequence after the trailhead. On your first visit you can choose **Battle Rowan** for the gym, bedroom and town sequence.

Explore all seven towns on foot. Try the [Fenlight sanctuary](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=fenlight) or [Coppervale clock works](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=coppervale). The six towns beyond the lane have 24 individually planned interiors, with working bays, partitions, windows and furniture arranged for each service. Sit under the shelter in Alder Reach or Pinecross and shop at the open-air stalls. In Sunkist, try the porch, pond and garden benches and follow the paved paths east. The trails contain 52 surface cave/ruin rooms and 52 hidden galleries, each with its own passage plan. See the [development bible](docs/LIVING_DEVELOPMENT_BIBLE.md#v27--distinct-places) for the full tour.

After Rowan’s tour, open **The Missing Chorus** to investigate the migrations. Explore the Amber Vault, restore both towns’ signals, and challenge Vale and the regional champions. [Open the story](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=story), [visit Alder Reach](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=alder) or [walk through Pinecross](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=pinecross) in a separate preview.

Choose **Town stops** for local trails, roads and a return point. Visit a town on foot to add it to **Bag → Phone → Call a taxi**. Drivers stop at Glimmerdeep. Walk through to call a taxi on the other side. See [the full route guide](docs/SUNKIST_REVIEW.md).

[Walk through South Tunnel](https://zlipson1999.github.io/companion-Quest/?sunkist=1&cave=tunnel) or [Start inside Lantern Hollow](https://zlipson1999.github.io/companion-Quest/?sunkist=1&cave=1) in an isolated preview. After the tour, choose **Places → South Tunnel** and travel north through Lantern Hollow, either bridge at Mirror Lake, and Windrise Steps to reach Alder Reach's waterfront directly.

Open **Companion gallery** on the title screen to compare 177 forms across 58 families. Select the family name to search the roster. For Pebblepup, switch between the evolution line and the three adult paths. Your party and progress stay unchanged.

[Play guide](docs/SUNKIST_REVIEW.md) · [Development bible](docs/LIVING_DEVELOPMENT_BIBLE.md) · [Current continuation and validation status](docs/CONTINUATION.md) · [Wildforms art and verification](docs/WILDFORMS.md)

Handheld pixel art gives Sunkist Lane warm timber, rich foliage, gravel walks,
and layered woodland. Rowan guides players through town after the home
tutorial, and Quest Fitness has distinct rowing, stair-climbing, and running
animations. The roster includes 58 three-stage companion families and
16 encounter opponents with drawn sprite art.

Trails use one continuous scenic view across the full canvas. The title and
forest trails use the mountain/forest vista; other trail environments use
their regional scene crops. Perspective foreground objects and the party's
walking poses share the same travel clock, so stopping freezes both together.
Battle layouts keep the larger nearby companion and farther
opponent clear of the status panels. Rooms open in a complete-room view that
includes artwork beyond the map grid; a closer view is optional. Natural prop
proportions, visible doors and stations, and clear controls remain part of the
verified room presentation.

The [image inventory](tools/current-art.json) lists the 154 images the app
loads. The [art kit](docs/ART_KIT.md) explains how to update them. Retired
pictures and reference boards remain in Git history at `60836bc`. The game
uses a vector emblem if an image fails to load.

**Browser first, then iPhone and Android.** A separate browser practice adventure
lets you play through the systems without a phone step counter. The normal
journey keeps real activity and practice data separate. See the
[project definition](docs/PROJECT_DEFINITION.md) for scope and release acceptance.

## Play in a browser

Install Node.js and npm, then run:

```bash
npm ci
npm run dev -- --port 4173
```

Open [localhost:4173](http://localhost:4173) and choose **Try a practice adventure**.
You can also open [practice directly](http://localhost:4173/?practice=1).

Practice starts with level-one Sproutle, Emberkit, and Dewbble, sample supplies,
and the first trail. Use the trail's practice walking controls to reach
discoveries and exercise challenges. Gym cardio consoles also provide sample
activity controls. A persistent banner identifies practice and offers reset or
exit. Practice has its own local save and cannot upload progress, access your
account, or contact friends or the remote Coach. The normal save stays intact.
See [practice mode](docs/PRACTICE.md) for the full isolation contract.

**Controls:** use arrow keys or WASD in rooms, click/tap a destination or station,
or use the on-screen movement controls. Approach doors, furniture, and equipment
to use them. Room navigation does not count as fitness distance. In a normal
journey, trail distance comes from supported device sensors; the browser does
not supply a phone pedometer.

## Run on iPhone or Android

```bash
npm start
```

Open the project in a compatible Expo Go installation, or use the project's
native development build. The phone journey uses the pedometer, accelerometer
fallback, and supported GPS activities. Motion, location, and camera features
need the relevant permissions. Camera form check is a live mirror with movement
cues; exercise repetitions are confirmed by the player.

Use [the phone test plan](docs/PHONE_TEST.md) to validate actual sensors,
permission denial, interruption, and resume behavior. A successful JavaScript
bundle or browser practice session does not verify those device features.

## What is implemented

- **A connected world:** Sunkist Lane, Quest Fitness, and a two-floor home with
  interactive stations, doors, room memory, keyboard navigation, and touch controls.
- **Companion progression:** 190 creature entries, comprising 174 companion forms
  across 58 three-stage families and 16 obstacles. The Team, Creature Index,
  bonding, leveling, and evolution systems use the existing roster and save data.
- **Trail adventure:** 26 trails across 11 regions, discoveries, exercise
  challenges, Kinship Knots, Keepers, regional Wardens, Quest Pins, and Trail Charms.
- **Training:** preset sessions, the Workout Forge, movement guidance, a muscle
  map, a camera mirror, and five cardio machine types with session history.
- **Daily care:** hydration, nourishment, sleep, stillness, recipes, personal
  tracking, and the weekly journal.
- **Quest economy:** earned Quest Credits, supplies, shop purchases, and the
  Quest Ledger. Completed sessions, challenge wins, habit goals, and eligible
  movement contribute according to the existing reward rules. Gym cardio uses
  measured active time and does not advance trail mileage or trail milestones.
- **Persistent progress:** local saving and migrations, interrupted cardio
  recovery, options, reduced motion, and original audio. Accounts, cloud saves,
  friends, and remote Coach replies require a configured backend. Factual Coach
  answers based on your saved game also work locally.

These are implemented systems, not a claim that every platform or online
provider has completed release validation. The
[acceptance checklist](docs/PROJECT_DEFINITION.md#release-acceptance) separates
code coverage, browser playtesting, and physical-device checks.

## Build for web hosting

```bash
npm run build
```

This produces a production web export in `dist/` for a site hosted at the domain
root, including the managed browser preview's hosting arrangement.

For the repository's existing GitHub Pages subpath:

```bash
npm run build:web
```

`build:web` keeps the `/companion-Quest` base path from `app.json`. Override the
base path explicitly for a different host:

```bash
CQ_WEB_BASE_URL= npm run build:web                 # domain root
CQ_WEB_BASE_URL=/your-path npm run build:web       # custom subpath
```

The app uses its own router and Expo's single-page web output. Serve the export
through an HTTP server; opening `dist/index.html` as a local file is not the
supported launch path. See [deployment](docs/DEPLOY.md) for backend and native
build configuration.

## Verify changes

The complete test command includes server checks, reproducible source-art
checks, and guards for the current runtime artwork.
Install their dependencies first:

```bash
npm ci
npm --prefix server ci
python3 -m pip install -r tools/requirements.txt
npm test
```

Local image tools use **Pillow==12.0.0** for repeatable results. The release
gate checks the original image bytes and current in-game crops directly.
The suite covers documentation, original art provenance, current character
and icon coverage, world atlas bounds, scene crops, connected trail landscapes,
complete-room framing, the runtime art import graph, saves, activity accounting,
progression, practice isolation, navigation, and backend auth/friends behavior.
It does not replace rendered UI inspection or testing with real motion, GPS,
camera, and account providers.

### Play through an isolated local build

The optional Chromium run starts a fresh Sunkist journey. It uses the real interface for the opening, rooms, battles, return trip and save reload. It simulates workouts and builds practice checkpoints between those sections. The local server listens only on loopback. The script prints a temporary folder for screenshots and practice saves.

```bash
python3 -m pip install playwright
python3 -m playwright install chromium
CQ_WEB_BASE_URL="" npx expo export --platform web --output-dir /tmp/cq-web
python3 tools/qa/walkthrough.py /tmp/cq-web
```

Run just the opening with `--suite opening`. Reuse its printed folder with `--fixtures /path/to/practice --suite routes`. Other suites include `rooms`, `seals`, `story`, `home` and `league`. The route run checks 320, 390 and 1366 pixel widths. Set `CQ_CHROMIUM` to use a local Chromium executable.

Focused checks for current art and place layouts:

```bash
python3 tools/check_handheld_world.py
node --import ./tools/register-esm.mjs tools/test_world_scene_art.mjs
node --import ./tools/register-esm.mjs tools/test_trail_landscape.mjs
node --import ./tools/register-esm.mjs tools/test_world_frame.mjs
node tools/test_runtime_art.mjs
node --import ./tools/register-esm.mjs tools/test_place_identity.mjs
```

The runtime guard follows local imports, re-exports, and literal loads from
`App.js` without executing the application. Every reachable raster must exist
in an approved directory. The graph and Git must match the same inventory.

Bundle checks:

```bash
npm run build
EXPO_OFFLINE=1 CI=1 npx expo export --platform android --output-dir /tmp/cq-android
```

The field atlas checker reads the original drawing sheets and compares
the registered crops with the data in the game. Use `python3 tools/make_audio.py`
only when changing synthesized sound effects. Review all generated changes.

## Project structure

```text
src/
  theme/       ink-blue/teal handheld palette, readable type, surfaces, spacing
  data/        creatures, regions, maps, activities, and image manifests
  state/       reducer, persistence, progression, sensors, practice isolation
  components/  world renderer, illustrated characters, controls, shared UI
  modules/     life-module plugin system + 5 modules, including the Workout Forge
  screens/     game screens and the back-stack router
  coach/       local game-aware answers and optional remote Coach client
  audio/       sound manager
assets/
  handheld-world/ current pixel props, nature, materials, scenes, vista, manifests
  illustrated/
    characters/      current compact human kits and provenance
    companions-authored/field14/ current companion sheets and pose registry
    companions-authored/        stationary opponents
  sfx/         synthesized effects and music
tools/
  current-art.json   image paths and hashes
  test_*.mjs    regression checks
server/         optional account, cloud, friends, and remote Coach backend
```

The [art record](docs/ILLUSTRATED_ART.md) describes the current sources.

The stack is Expo/React Native with React Native Web, AsyncStorage,
expo-sensors, expo-location, expo-camera, expo-av, and Three.js for the muscle
map. Progression runs through one reducer and a small custom router.

## Project references

- [Project definition and release acceptance](docs/PROJECT_DEFINITION.md)
- [Browser practice adventure](docs/PRACTICE.md)
- [Illustrated art direction and provenance](docs/ILLUSTRATED_ART.md)
- [Game Bible: mechanics, formulas, and save schema](docs/GAME_BIBLE.md)
- [Adding characters](docs/CREATING_CHARACTERS.md)
- [Accounts and friends](docs/ACCOUNTS.md)
- [Deployment](docs/DEPLOY.md) and [phone testing](docs/PHONE_TEST.md)
- [Development history](docs/HISTORY.md) and [contributor verification](docs/AGENTS.md)

For optional online services, configure `EXPO_PUBLIC_COACH_API_URL` to point at
your backend and follow the deployment/account setup. Provider credentials and
remote model keys belong on the server. Practice remains local even when those
services are configured.
