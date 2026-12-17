# Companion Quest continuation

**December 17, 2026 · V28 Town streets and direct trailheads**

## Active direction and source of truth

This work continues **Package Companion Quest Files**. The user's current
instruction is: remove the extra trail-selection place, expand the towns
within believable bounds, and give every building a unique twist. Their
standing instruction covers every town, area and new playable place: its
layout must follow its terrain and local work, rather than a repeated template.
Continue implementation, update the bible and publish the verified source to
GitHub **main**.

**The user explicitly prohibited browser use. Do not open, read or control any
browser, including a headless or cloud browser, for this work.** Use local
source checks, asset inspection, screen-callback tests, export builds and
repository/deployment APIs. Older browser-review instructions do not override
that restriction. Do not claim a browser or physical-device walkthrough.

V28 was built from `36d10e06c7164e87983e622c6bf8eacd988da5fc`, the published
V27.1 direct cave-to-harbor connection. Its Pages run `49837497263` completed
successfully. The older Library V14 package must not replace this repository.

Before continuing, read `git log -1`, `git status --short`, `CLAUDE.md` and
`docs/AGENTS.md`. The actual working tree and remote `main` determine what
has landed. Query workflow runs for that exact remote commit before treating
publication as unfinished.

## What V28 changes

| Area | Current implementation |
| --- | --- |
| Town-to-trail travel | All 26 trailheads are physical fixtures inside the seven towns. An unlocked gate starts its trail immediately. A locked gate explains its actual prerequisite. |
| Optional guide | **Local trails** opens a modal over the current town with route status, distance, challenge and direction. It does not introduce another map. Walking and street activity pause while it is open. |
| Trail return | Ending a local trail returns to its town and remembered entrance approach. Repeated or stale departure callbacks cannot start another transition. |
| Old links and saves | The retired `junction` screen and old `gates=1` preview parameter resolve to the appropriate town. Route IDs, earned progression and save version remain unchanged. |
| Western bounds | Sunkist gains an orchard/workyard lane. Alder gains shore paths and limestone terraces. Pinecross expands along its working mill stream and timber yards. Their established buildings and approaches retain their coordinates. |
| Eastern towns | Fenlight follows marsh islands and boardwalks; Coppervale follows a canal and goods yards; Amberwick climbs orchard terraces; Ringhaven follows a lagoon and its docks. Their existing arrivals remain in place. |
| Population | The former junction residents now belong to town streets: three additional Sunkist residents and nine residents in each of six regional towns, retaining all 57 people. |
| Buildings | Sixteen new eastern facades have measured doorsteps and silhouette tap targets. All 24 regional buildings have individual working interior features. The eight Sunkist buildings retain their established distinct uses; see `BUILDING_IDENTITIES.md` for all 32. |
| Artwork | Remove the seven junction paintings. Add two western terrain extensions and four eastern facade atlases, for 153 current runtime images. |

## Continuity that must remain intact

The caves still exist. Sunkist's tunnel leads through Glimmerdeep's three
chambers and Windrise Steps directly into Alder Reach's harbor. There is no
grassy meadow or Saltwind Gardens stop between them.

The harbor arrival remains (17, 32), facing north. Its south causeway at
(17, 34), approached from (17, 33), returns to Windrise at (12, 5), facing
south. Entering Alder from the cave must still record `LANE_PASSAGE` with
`cross`, preserving older saves and the Amber Keeper ore-car prerequisite.
The red postbox remains at (13, 10), approached from (13, 11); its letter,
delivery date and one-Kinship-Knot daily payment retain their existing state.

Taxi trips still require an eligible visited stop and cannot cross the cave
mountain. Existing town saves resume in the actual town. Keep the original
gym loss, bedroom sequence, guided house tour, Rowan's walk and Garden Cottage
arrival. The initial Sunkist tour map is distinct from the expanded playable
lane and retains its original geometry.

All 26 route IDs and their local order, Keeper/Warden prerequisites, 104
cave/ruin/gallery discoveries and trail itineraries remain stable. Camp,
fishing dock, merchant wagon and fallen tree remain at **0.05, 0.10, 0.20 and
0.30 miles**. Trail geometry remains **6,000 world pixels per mile**. Town,
interior and gallery walking never earns training distance. Standard and
practice saves remain separate. Working building features are local
illustrations and do not dispatch progression or reward actions.

## Where the work lives

| Source | Responsibility |
| --- | --- |
| `src/data/westernTownBounds.js` | Western expansion paths, trailheads, fixtures and extra resident patrols |
| `src/data/neighbours.js`, `districts.js` | Expanded Sunkist and registered western districts |
| `src/data/villagePlans.js`, `roadVillages.js` | Four individually authored eastern towns, compiled service doors, gates and patrols |
| `src/data/villageFacades.js`, `src/components/VillageFacade.js` | Measured atlas crops, doorsteps and building silhouettes |
| `src/data/worldFrame.js`, `src/state/worldNavigation.js` | Shared drawing geometry and visible-object tap targets |
| `src/components/DistrictArt.js`, `IllustratedWorld.js`, `TileMap.js` | Original-scale painted cores, extension ground, live buildings and town objects |
| `src/data/trailAccess.js`, `src/components/LocalTrails.js` | Pure trail guidance and optional in-town guide |
| `src/screens/HubScreen.js`, `DistrictScreen.js`, `RouteScreen.js` | Physical gate entry, locked explanations, modal pause and town return |
| `src/data/travel.js`, `src/state/sunkistReview.js`, `Router.js` | Save-safe redirects and existing journey continuation |
| `src/data/streetLife.js` | The 57 former street/junction residents on actual town patrols |
| `src/data/buildingIdentity.js`, `venueDiagrams.js` | Twenty-four distinct working interior mechanisms and their local control states |
| `src/components/VenueFeature.js`, `src/data/districtRooms.js` | Mount each feature without replacing the room's main service |
| `src/data/glimmerdeep.js`, `src/screens/CavernsScreen.js` | Preserved cave crossing and direct harbor arrival |
| `tools/test_alder_connection.mjs` | Actual screen callbacks, all 26 gate entries, locked prerequisites, save/mail/cave/taxi continuity and departure lifetime |
| `tools/test_building_features.mjs` | Fixture reachability, retained services, all bounded control states and actual feature callbacks |
| `tools/test_place_identity.mjs`, `test_finish.mjs` | Seven town layouts, all resident patrols, interior/discovery approaches and unchanged mileage |

The shared compilers register individually authored places; they must not
impose a common layout. Retired `TrailJunctionScreen`, `JunctionArt`,
`trailJunctions` and `junctionLayouts` modules are deleted. Historical V27
sections in the living bible describe superseded geography, not the current
map or its gate coordinates.

## Verification status

The integrated V28 source passed the final verification on December 17, 2026:

- Full `npm test`, including lint, documentation/art checks, server auth and
  friends tests, world navigation, save/reward guards and the living journey.
  The finish simulation retained its opening sequence, all 26 trail clears,
  104 puzzles, seven town calls, errands, League and **371 save reloads**.
- All **11 world-connection regression groups** passed: cave travel both ways,
  postbox delivery and reload/day guards, taxi boundaries, legacy saves and
  links, one-shot/lifetime entry guards, **26 actual town gate callbacks**,
  remembered return approaches and locked prerequisites.
- The seven town plans, 24 interiors and 104 discoveries passed identity and
  reachability checks for **405 usable controls**. All **57 residents** passed
  the patrol checks at every starting hour.
- All **16 new facades** passed measured doorstep alignment, real approach
  paths, **1,868 opaque roof taps** and **2,499 clear-gap samples**, using the
  original RGBA pixels and both native and scaled web coordinate conversion.
  Enclosed transparent spaces remain excluded from building tap targets.
- The **24 building features** passed **174 reachable control states** and
  **450 transitions**, including actual panel callbacks and preserved room
  services and exits.
- `python3 tools/check_docs.py` passed all **47 checked figures** and the
  matching client/server coach guardrail. The art checks passed **153 runtime
  images**, **177 forms** and **58 families**. The refreshed application graph
  contains **337 local modules**, **153 raster assets** and **21 audio files**.
- `git diff --check` and the staged equivalent passed.
- Final Android export: `Android Bundled 22570ms index.js (1270 modules)`;
  output `/tmp/cq-v28-android-final`.
- Final web export: `Web Bundled 50814ms index.js (924 modules)`;
  output `/tmp/cq-v28-pages-final`.

The exact-core western artwork composites and all four eastern facade/street
registration renders were inspected locally. Registration diagnostics use
simplified ground to inspect placement; they are not in-game screenshots.
No browser or CUA was opened.

Browser and physical-device inspection are excluded from these checks.
Local painted-ground composites, measured alpha outlines, navigation paths,
real screen/feature callbacks and Android/web exports establish only those
specific results. Native pedometer/GPS, permissions and two-account online
recovery remain separate release checks.

### Existing standalone hosting limitation

The optional `npm run build` packaging path previously exceeded its **256 MiB**
budget at **306.47 MiB**, despite passing 149 pixel-exact RGBA conversion
checks. Keep that budget and its checks. GitHub Pages has a separate Expo web
export path. A successful Pages export does not resolve this optional-package
size limit, and V28 does not claim to do so.

## Publication and player entry

Publish the verified tree to `main` with an expected-head lease. Confirm the
Pages and art workflows for that exact commit through repository APIs. The
normal game link is:

`https://zlipson1999.github.io/companion-Quest/?sunkist=1`

The player should choose **Continue** to keep their existing Sunkist journey.
Do not present an isolated preview as the player's main save. Developer
`visit=<town-id>` links use separate practice storage; the retired `gates=1`
option now simply opens that town. These URLs are player directions, not
permission to open a browser.

The player guide is `docs/SUNKIST_REVIEW.md`. The current topology and gate
directory belong in the V28 section of `docs/LIVING_DEVELOPMENT_BIBLE.md`.
The 32 building identities are in `docs/BUILDING_IDENTITIES.md`.
