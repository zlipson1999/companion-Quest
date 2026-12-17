# Companion Quest — The Game Bible

For the current V28 expanded towns and direct trailheads, Wildforms and the Sunkist Lane chapter, read the [Living Sunkist Lane development bible](LIVING_DEVELOPMENT_BIBLE.md). The core adventure and local Sunkist slot are separate. [Continuation](CONTINUATION.md) records the source baseline and remaining release checks.


> **Release gate: IP separation and title clearance.** This document is a
> design record, not legal clearance. Before commercial release, qualified
> counsel must clear the product title, source-identifier risk, copyright,
> trade dress, trademarks, and any applicable patents in launch territories.
> A separate game is already publicly using “Companion Quest”; keep the title
> provisional until a professional search is complete.

## 0. Originality and separation contract

Companion Quest may use ideas common to games—progress, teams, turns,
collecting, and exercise inputs—but may not use another franchise as its
creative specification. The selection, arrangement, wording, art, audio,
characters, screen composition, ceremonies, world fiction, and marketing must
be independently authored and recognizably ours.

- Never request or approve “the look, feel, soul, structure, fidelity, or
  equivalent” of a named game or company product.
- Maintain source files, dates, prompts, licenses, and contributor records for
  every shipped asset. “AI-generated” or “original-looking” is not provenance.
- Run similarity review on names, silhouettes, icons, encounter language,
  challenge composition, growth ceremonies, item shapes, audio motifs, and
  store imagery as a whole—not only one asset at a time.
- Keep the Trail / Circle / Bond / Resolve / Growth / Hearth / Journal design
  language consistent in code, UI, documentation, screenshots, and marketing.
- Do not market the game by comparison to Pokémon, Nintendo, a Nintendo
  handheld, or “the closest legal” version of any franchise.
- New location/sensor interaction and exercise-verification mechanics require
  a targeted patent review before commercialization. This is a review trigger,
  not a claim that any particular patent applies.
- Counsel sign-off and documented provenance are release gates; this audit
  reduces avoidable risk but cannot guarantee non-infringement.

### Onboarding canon

Coach Maple is an original trail mentor, not a laboratory professor or a
substitute for any franchise character. New players begin upstairs at home,
walk downstairs and outside, cross to the neighbouring gym, Quest Fitness, and
learn the systems from Maple, then create a companion the same way they
created their character: three first-rendition faces on one plate. The
ceremony still names the bond; it is no longer a surprise reveal.
Recovery is spatial too: the
player returns home, walks upstairs, and sleeps to restore Resolve.
The morning after the first sleep at home, Maple calls (a beat in the sleep
dialogue) and the return to the gym is her guided first session
(`mapleSession`): five easy interactive movements, an easier version and a
skip on each, completed through the normal `COMPLETE_WORKOUT` and paid a
one-time starter package (5 Kinship Knots + 1 Bramble Blend,
`CLAIM_STARTER_PACK`). Only then does the loop open out: trails, Keepers,
the regional Warden.

The complete reference: every system, every screen, every number, every sprite.
Built by auditing the code, not from memory — where this document and the code
disagree, the code won and the document is the bug. Keep it that way: **change
a number in code, change it here in the same commit.**

CLAUDE.md is the working summary for a fresh session; this is the deep truth it
points into.

---

## 1. Vision and non-negotiables

A DS-era creature-companion RPG where **real fitness is the engine**. The
structure and feel of a classic handheld monster game, fully rebranded, where
the only way to progress is to actually move, lift, sleep, drink and rest in
the real world.

Hard rules, never traded away:

- **100% original IP.** Creatures, names, art, audio, type language — all
  invented here. No third-party names, sprites, music, movesets or trade dress.
- **Real life is the game.** No walk buttons. Distance comes from the pedometer,
  the accelerometer detector, or GPS. Battle damage is real exercise, confirmed
  on your honour. Rewards that could be minted by tapping are capped
  (see §5.3, §7.4).
- **DS-era presentation.** Dual-pane handheld layout, tile overworld, pixel font
  everywhere, typewriter dialogue, bordered/bevelled menus with a cursor,
  original chiptune and 8-bit SFX.
- **Advise, never block.** Recovery warns about overtraining; nothing ever
  refuses an adult a workout. Rest pays bond and healing, never XP.
- **Numbers shown are numbers paid.** Any reward printed on a button before it
  is granted must be exactly what the reducer grants (this killed goal
  multipliers on PR/habit XP — see §5.2).

## 2. Tech stack and repo map

Expo SDK 52 / React Native 0.76, runs in Expo Go, as a web SPA, and (pending)
as an EAS dev build. State is one reducer + AsyncStorage. There is no
navigation or state library. Current raster art is loaded from the compact
human, companion portrait/walk, and `assets/handheld-world` registries. World
art follows the user's selected detailed pixel references (§8). `GameIcon`
supplies current code-native items, charms, tokens, badges, and module icons.
The current build ships 153 image files including two expanded town-edge paintings, four unique regional façade sheets, the four trailhead paintings, the Maple sun gate and the regional discovery atlas. The [art kit](ART_KIT.md) describes the current
registries and checks. Historical image assets are available at `60836bc`.
Image errors use a quiet vector emblem. Original WAV effects and music remain under `assets/sfx/`.

### V27.1 direct harbor connection

Glimmerdeep's three crossing chambers are Lantern Hollow, Mirror Lake and
Windrise Steps. Windrise's north exit connects directly to the existing
Alder Reach waterfront, arriving at (17, 32). The south causeway
exit at (17, 34), approached from (17, 33), returns to Windrise's northern
landing, (12, 5), facing south. The former grassy `CAVERNS.alder` map and its
`assets/handheld-world/glimmerdeep/alder.png` background are retired. The
V28 town expansion retires the separate Saltwind Gardens junction.

The red postbox is on Alder's upper street at (13, 10), approached from
(13, 11), between Harbor Gym and Bluebell Inn. It uses the existing Finch
letter state and pays one Kinship Knot per delivered daily letter. Entering
the waterfront still records the mountain crossing, including the survey
and Amber Vault ore-car prerequisites. Existing Alder town saves resume in
the district; taxi transfers stop on its causeway and still require the
Glimmerdeep crossing on foot. Saved town stops, local trails, visited towns
and delivered-letter dates keep their existing keys.

### V28 town layouts and buildings

The seven towns contain all 26 physical local trailheads. An open entrance
starts its trail directly; a locked entrance explains the real prerequisite
without changing the selected route. The optional `LocalTrails` field guide
is a modal over the same town, not a destination. `trailAccess.js` supplies
access details and next-stop guidance. The old junction maps, screen and seven
backgrounds are retired. Legacy junction links resolve to the current town.

The outdoor plans extend around each town's terrain and working lots, with
reachable service doors, individual trail approaches and resident paths.
The 57 outdoor neighbors formerly split between streets and junctions are
now on town streets. Each regional town has its original six residents plus
three outer-street residents; Sunkist retains its established cast and adds
the three former orchard-junction residents. The original Sunkist tour uses
its unchanged 23 × 29 map before the expanded town becomes available.

The 16 eastern buildings use four illustrated façade atlases, with their
actual doorway positions measured in `villageFacades.js`. `districtRoomPlans.js`
retains 24 individual regional floor plans, 11–15 cells wide and 11 rows deep.
Each contains one working local exhibit from `buildingIdentity.js`. These
controls change only the open exhibit, never fitness rewards or progression.
The return sill stays at (5, 10), approached from (5, 9).
[Building identities](BUILDING_IDENTITIES.md) records all 32 enterable buildings,
including Sunkist's eight existing homes, workshops and public spaces.

`fieldPlacePlans.js` defines 104 discovery floor plans: 26 trails × cave or
ruins × surface or hidden gallery. Each 17 × 20 room has its own passages,
three puzzle positions and an exit. The existing puzzle solutions and reward
conditions still apply. `trailItineraries.js` supplies 26 named three-part
landscape sequences. Maple keeps its dedicated opening. The camp, dock,
merchant wagon and fallen-tree milestones stay at 0.05, 0.10, 0.20 and 0.30
miles, and trail geometry retains 6,000 world pixels per mile. Walking around
a town, room or gallery does not award trail distance.

`tools/test_place_identity.mjs` checks collision-plan distinctness, including
horizontal reflections, alongside approach paths, residents, exits, local
trail ownership, puzzle solutions and mileage. These checks complement the
rendered walkthrough; their presence alone is not a recorded test pass.

```
src/
  theme/       shared colors/surfaces, readable body/display typography, metrics
  data/        creatures, goals, exercises(+learnset/tiers/breakdown), items,
               wild, obstacles, workouts(34), maps(4 places + zones),
               movements(214), muscles(14), recipes(74), shop, characters,
               outfits, route(pacing), routes(six trails / Wardens / Quest Pins),
               fieldPages.js + residentAtlas.js
               (BOTH GENERATED — never edit by hand)
  state/       GameContext (reducer, save), leveling, evolution, history,
               recovery, economy (Quest Credits), cardioMaths (console numbers),
               useDistance, stepDetector, storage
  screens/     Router + 44 screens (§4), plus useCardio (the one path real
               distance takes into the game) and placeMemory (where you were
               standing in each place)
  components/  shared component registry and specialised renderers (§9)
  modules/     the life-module plugin system + 5 modules + forge/ (§7)
  coach/       persona, guardrail, lines, context, local (offline brain), api
  audio/       sfx.js (expo-av wrapper, degrades silently)
server/        Express proxy for the LLM coach (optional; key stays here)
tools/         make_sprites.py (art engine), make_audio.py (SFX synth),
               traced_*.json (converted reference art)
               [sprite_preview.png is generated locally, not tracked]
assets/sfx/    21 WAVs, ALL synthesized by make_audio.py
assets/tiles/  tile-atlas.png + room-light.png (GENERATED by make_sprites.py)
docs/          ART_KIT.md, STEP_COUNTING.md, PHONE_TEST.md, this file
.github/workflows/web.yml   web export → GitHub Pages on every push to main
```

Dependencies (all pinned to SDK 52): expo-av, expo-camera, expo-font,
expo-gl + three (3D body map), expo-keep-awake, expo-location, expo-sensors,
async-storage, react-native-web + react-dom + @expo/metro-runtime (web),
@expo-google-fonts/press-start-2p.

### Build & verify

```bash
npm install
npx expo start                                   # Expo Go
EXPO_OFFLINE=1 CI=1 npx expo export --platform android --output-dir /tmp/cq   # bundle check
npx expo export --platform web --output-dir dist # web build
python3 -m pip install -r tools/requirements.txt # Pillow, the only Python dep
python3 tools/make_sprites.py                    # regenerate ALL art
python3 tools/make_audio.py                      # regenerate ALL audio
node --check server/index.js                     # server is outside Metro graph
python3 tools/check_docs.py                      # this file still agrees with the code
python3 tools/check_art.py                       # every master still produces its sprite
```

Web deploy: `web.output: "single"` (SPA — `static` needs expo-router and
fails), `experiments.baseUrl: "/companion-Quest"` (Pages subpath), workflow
touches `.nojekyll` (Jekyll strips `_expo/`). Live at
`https://zlipson1999.github.io/companion-Quest/`.

## 3. The player journey

Title → Intro → Outfit → the scripted walk through your house → Sunkist Lane
→ walk into Quest Fitness → walk up to Coach Maple (goal) → Pairing → walk
up to Rowan, who challenges with his companion → finish Maple’s kitchen, desk,
and bedtime lesson → wake up to find Rowan and Pebblepup outside Home.

Join Rowan’s town tour from the doorstep. They use the town paths and wait for
you at the Wellness Board, Pond Bench, Pond Tap, Stretch Green, and Garden
Fountain. At Garden Cottage, Rowan suggests trying a run through the north
trail gate, then takes Pebblepup inside. On later visits they make their usual
pond and garden rounds.

**The room IS the menu, in all three places.** Sunkist Lane has walk-in triggers
(your front door, the gym door, the trail carrying on north) and a 6-entry menu;
the other eight destinations it used to list are things you now WALK to.
Quest Fitness: every piece of iron opens the Forge, Coach hands you a session
off the shelf, treadmills, GPS-linked bikes and rowers are cardio in the room, the turf and the
mats each open the routine they are FOR, the mirror is form check, lockers are
your bag, reception is your record, the cork noticeboard (`G`) is this week
among friends, the whiteboard is your week, the bar spends credit. Your house:
the bed sleeps or logs last night, the desk is your habits,
the kitchen counters log a meal, the kitchen shelf is the cookbook, the sofa is
stillness, and the wardrobe opens the clothing closet with a route to your bag.

## 4. Screens (all 49, registered in `screens/Router.js`)

**Caverns** connects South Tunnel directly to the Alder Reach waterfront through three crossing chambers. The postbox is on the harbor's upper street. See [Glimmerdeep](SUNKIST_REVIEW.md) for the field controls, encounters and station rewards.

Router holds the `SCREENS` map, `navigate(name, params)`, `toBattle(params)`
(which normally plays the `BattleTransition` flash/wipe first), a `TOWN_BGM` set — every
non-battle screen plays the town loop (missing an entry here = battle music
keeps playing; this was a real bug once) — and a **back stack**.
An arrived Keeper/Warden challenge with a captured trail viewport enters battle
directly: its terrain, camera and four actors remain on the same ledge.

**Back goes where you came from.** Every screen used to hardcode its exit and
say "Back to Town", so the Forge sent you to the hub whether you had walked in
from the gym or from your kitchen. `navigate` pushes, `goBack` pops, and
`back.label` names the destination so a screen never has to know which place it
is returning to. Two rules keep the stack honest: arriving somewhere you can
WALK AROUND (`PLACES`) clears it, because a place is a fresh context rather
than a step deeper; and returning to the screen you just left is a step BACK,
not another step deeper (without that the Forge → mirror → Forge round trip
left the mirror on the stack). Screens that genuinely END somewhere — blacking
out, sleeping, Continue on the title — still name the hub.

**A place remembers where you stood** (`screens/placeMemory.js`). The router
unmounts a screen when you leave, so walking into a rack and coming back put
you at the door. The gym, the lane and the house keep your square and facing —
and the house keeps which FLOOR you were on. Deliberately in memory, not in the
save: where you were standing is a fact about the last ten seconds. Sleeping
clears it.

| route | file | what it is |
|---|---|---|
| `title` | TitleScreen | logo, Continue, and (no save, server configured) "Sign in — continue a journey" → `friends`. Deliberately NO start-over here; erasing lives in Options (RESET then `title`, so outfit/character creation runs on Enter the World) |
| `intro` | IntroScreen | Coach's typewriter welcome |
| `goal` | GoalSelectScreen | companion creation — the first-rendition plate (Sproutle, Emberkit, Drip). Same type as character creation: three faces, pick one. The goal is that companion's temperament. |
| `pairing` | PairingScreen | first-bond ceremony + Coach lines |
| `outfit` | OutfitSelectScreen | character creation — the three-face player plate, then gym outfit |
| `wardrobe` | WardrobeScreen | bedroom closet — nine cosmetic choices, four-facing try-on preview, explicit Wear action, and Open backpack |
| `homeIntro` | HomeIntroScreen | the scripted walk: bedroom → downstairs → Sunkist Lane (`HUB`, not a stub) |
| `hub` | HubScreen | Sunkist Lane (23×29). Walk-around town with a pond, flower beds, three building entrances and a north trail gate |
| `gym` | GymScreen | Quest Fitness (21×19). Equipment IS the menu; also runs the in-room cardio session (§5.7) |
| `sparIntro` | SparIntroScreen | safety redirect; live path is bumping Rowan, who sends Pebblepup |
| `mapleSession` | MapleSessionScreen | Maple's guided first session: 5 interactive movements (real start/pause timers, tap-per-rep counters, left/right alternator), each with an easier version and a skip, no speed scoring. Completes `firstsession` through the normal `COMPLETE_WORKOUT`, then `CLAIM_STARTER_PACK` (once: 5 knots + 1 berryblend, reducer-gated on `meta.mapleSessionDone`). Entered by bumping Coach (`C`) once `homeTourDone` and until `mapleSessionDone` |
| `cookbook` | CookbookScreen | the kitchen shelf: 74 recipes, 18 categories, search over names/blurbs/tags/ingredients |
| `smoothiebar` | SmoothieBarScreen | the gym's bar; spends Quest Credits (§5.6) |
| `route` | RouteScreen | six trails — §5.4 |
| `world` | WorldMapScreen | region journey journal: the 11 regions, pins and Wardens per trail. Opened from the hub menu's Trails entry |
| `battle` | BattleScreen | §6 |
| `workout` | WorkoutScreen | 35 preset routines in `data/workouts.js`. Stations can open them by ID. The Green Warm-Up uses a checklist and logs a completed warm-up in the daily history. MapleSessionScreen runs the separate first-session routine. |
| `townWellness` | TownWellnessScreen | The Sunkist Lane Wellness Board reads today's hydration, Green Warm-Up and stillness logs and points to their town stations. |
| `rest` | HomeRestScreen | your house (15×17 downstairs, 13×15 bedroom); the bed sleeps (`HEAL_FULL`) |
| `station` | TravelScreen | Local trails, save point, town services and first visits on foot. |
| `taxi` | TravelScreen | Phone dispatch for visited stops. Opposite-road rides end at the near cave entrance. |
| `story` | StoryScreen | Seven chapters, migrating visitors, Vale, four champions and homecoming. |
| `district` | DistrictScreen | Explore the six streets beyond Sunkist Lane, meet residents and enter their local services. Alder's causeway connects directly to Windrise Steps; its upper-street postbox accepts Finch's daily letter. |
| `caverns` | CavernsScreen | Three crossing chambers plus Amber Vault, hidden encounters, interactive stones and the echo bell. Windrise's north exit leads directly to Alder Reach's waterfront. |
| `tunnel` | SouthTunnelScreen | Lantern-lit South Tunnel. Walk past the lamps and crystals into Lantern Hollow. The three open tiles at the bottom return to the guarded entrance. |
| `cottage` | GardenCottageScreen | Mill House on the west fork and the community cottage south of the garden. Offers the Creature Index, trail almanac, cookbook and Stillness |
| `reception` | ReceptionScreen | the desk (gym `N`): arrival records the day's first check-in; the Quest Ledger buys quests with Quest Credits, shows checklists and turns finished quests in for their Token (§5.6b). The Phone holds the full attendance record |
| `index` | IndexScreen | Creature Index: owned/seen/silhouetted-unknown |
| `bag` | BagScreen | items, use effects (heal/xp/bond) |
| `party` | PartyScreen | team of ≤6, swap active |
| `laneLife` | LaneLifeScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `buddy` | BuddyScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `homestead` | HomesteadScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `legacy` | LegacyScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `clubhouse` | ClubhouseScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `trailCamp` | TrailCampScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `post` | PostOfficeScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `almanac` | AlmanacScreen | [Sunkist Lane](SUNKIST_REVIEW.md) |
| `moveLearner` | MoveLearnerScreen | Sunkist Lane gym lessons, teammate teaching, trail manuals and four rotating choices. Practice against Shale reuses BattleScreen. |
| `habits` / `habit` | HabitsScreen / HabitLogScreen | module hub + per-module log (§7) |
| `forge` / `forgeEdit` | ForgeScreen / ForgeEditScreen | plan list/detail/session runner; builder (§7.4) |
| `formcheck` | FormCheckScreen | front camera as a MIRROR + cue ticker; explicitly NOT pose analysis; session state rides through `params.resume` |
| `week` | WeekScreen | this week vs the same elapsed days last week, honest verdict sentence |
| `coach` | CoachChatScreen | chat; local data-driven answers first (§10) |
| `friends` | FriendsScreen | who can see your training: account, add-by-code, circle, what-is-shared, leave. Off the hub menu. |
| `board` | BoardScreen | cork noticeboard (gym `G`). This week among people you chose; FieldCards, no rank/race. Same screen Friends opens. |
| `options` | OptionsScreen | SFX/BGM toggles, lb/kg units, control mode, body weight (§5.7), erase save |

`SummaryScreen.js` is not registered; current records live in the Phone.
`CoachTutorialScreen.js` is kept as copy only. It is not in `SCREENS`. Reaching
it used to `navigate('goal')` and skip the lane; the first-run walking beat
belongs in the rooms.

## 4b. Town and interiors (`data/maps.js`)

Every map is a grid of single-char codes plus, since the gym replan, a list of
**zones**. A zone is a REGION the map declares (`{ field, x0, y0, x1, y1 }`),
not a tile code: as codes a zone could only ever be the floor a tile WAS, so
the moment a rack went on a square the platform under it vanished. What stands
on a zone is a separate question — which is also how a floor plan is drawn.
`tile_zone_n/e/s/w` overlays draw the joint where one stops, because a
dead-straight value step four tiles long reads as a grid line even when neither
material does.

| place | size | zones | laid out as |
|---|---|---|---|
| Sunkist Lane (`HUB`) | 23×29 | plaza, paths, garden | the main street and cross-street connect Home, Quest Fitness, the pond, garden, north trail gate and Garden Cottage's southern forecourt |
| Quest Fitness (`GYM`) | 21×19 | platform, iron, cardio, turf, mats, entry | five cardio stations in one north-wall row, a clear shared aisle, strength and functional zones, front reception and bar |
| Downstairs (`DOWNSTAIRS`) | 15×17 | kitchen, dining, rug, entry | kitchen and dining north, low partition and three-cell passage, lounge facing its partition-backed screen, clear door and stair landings |
| Bedroom (`BEDROOM`) | 13×15 | bedside, study, reading | open floor with the bed by the north window, wardrobe and reading nook along the west side, study along the east wall, and a northeast stairwell |
| Garden Cottage (`GARDEN_COTTAGE`) | 11×11 | field shelf, almanac, dining, reading | an unobstructed central aisle connects the four stations and the south door |

Every furnishing declares one `{ code, name, x, y, width, height, facing }`
rectangle. Those cells are the collision footprint and draw as one object;
visual height may extend over the floor behind it without blocking that floor.
The upstairs desk meets the east wall, with a centered chair and connected
approaches around it. The bookcase belongs to the reading nook. The home's two floors retain the
`home` interaction family but have distinct
`visualId` values so following actors reset correctly on stair transitions.
Both stair flights occupy matching northeast corner bays against the right
wall. The preserved downstairs flight rises left-to-right. The upstairs view
has its lit landing on the left and descends into the dark opening by the
right wall. Their walkable entrances and safe return landings stay to the left,
with clear space to turn back into each room.

The home retains the original `cohesive-v3` furniture, windows, rugs and plant
art: rich greens, warm timber grain, detailed foliage and teal/rust textiles.
The 26 placed home furnishings (excluding structural stairs) have usable
approaches. Joined kitchen counters, a centered dining table/chair group,
a sofa-side lamp and a southeast reading nook make the downstairs groups explicit.
Upstairs, the open center connects the stair landing to the wardrobe, study
and southwest nook. The nook groups the bookcase, armchair, lamp and fern.

Indoor floors, textured walls, timber caps and wainscot retain the accepted
rich pixel-art treatment from the preceding release. The home and gym continue
to use their original material imagery and detailed furnishings. The current
changes improve placement, circulation and stair readability while preserving
that lush green, medieval woodland character. Window light and wall detail
provide atmosphere without adding obstacles.
Town keeps 37 trees, six flower clusters, no rocks, two lamps and two benches,
concentrated around its boundaries and destinations. Removed scatter becomes
walkable lawn; the garden, mailbox, signpost and all doors remain connected.

The gym aligns all five cardio types across the north wall with a shared
front baseline and two clear approach lanes. Racks and pull-up equipment sit
on the middle-west platform, free weights and the bench southwest, and guided
machines middle-east. Turf and mats occupy the southern training area; the
entry has lockers, reception, the friends noticeboard and smoothie bar. Every
station has a walkable approach. Each cardio furnishing supplies its current
mount position, so restored sessions can survive a redesigned floor plan.

Doorways, stair landings, guided-tour stops, NPC origins and trail-return steps
belong to the map data. All walking screens consume those anchors instead of
keeping independent coordinate copies. The house and gym have distinct
building footprints, and their entrances align with the visible facades.

**A station may be a LABEL with no screen.** The signpost and the post box put
their line in the objective ribbon and go nowhere — a signpost that opened a
menu would be a menu — so every walking screen checks `station.screen` before
navigating.

### 4c. Clothing closet and carried backpack

The bedroom wardrobe opens `WardrobeScreen`. There are **9 closet choices**:
the existing Pace, Grove and Spark training outfits, plus Oat Hoodie, Coral
Raglan, Harbor Stripes, Field Vest, Plum Knit and Trail Jacket. The starter
rail pairs the shared training outfits with Harbor Stripes and Trail Jacket
for Man, Coral Raglan and Plum Knit for Woman, and Oat Hoodie and Field Vest
for Nonbinary. All outfits opens the full rail. A garment the player is already
wearing appears on the starter rail. Selecting a garment updates the local
preview. Turn cycles through front, left, back and right. **Wear** dispatches
`SET_PLAYER_OUTFIT`.

`wardrobe.js` validates the existing and new IDs. The reducer changes only the
existing persisted `playerOutfit` field and requires a selected player identity;
invalid IDs are rejected. Clothing does not change gender, fitness records,
companion state, bag quantities or rewards. Re-entry and normal save hydration
retain the worn outfit without a save-version change.

Six original garments use 24 directional crops from the unchanged
`wardrobe-v1/clothing.png` atlas. Each garment resolves to an existing compact
body kit through `basePlayerOutfit`; `CharacterWearables` aligns it to that
body's direction and stride. The person carries a visible backpack in normal
room walking, on trails, in the closet preview and at the final clearing.
Front straps, side depth and a rear satchel share `packColors.js` with the
functional leather backpack UI. Companions and generic NPCs do not acquire
player clothing or a pack. The closet's Open backpack action retains the
existing six-pocket inventory.

## 5. Core systems and their numbers

### 5.1 Leveling (`state/leveling.js`)

- XP is a lifetime total; level is derived. `xpToNext(level) = 40 + 20·level`.
- `maxHp = creature.baseHp + 8·(level − 1)`.
- Party member shape: `{ id, baseId, xp, bond, evo, hp }` — `id` changes on
  evolution, `baseId` never does (the Index tracks the line by it).

### 5.2 Goals (`data/goals.js`, `data/route.js`)

Three goals = the three reasons people open a fitness app, named for the game
world. The `goal` screen is companion creation: the three first-rendition
starters on one plate, same type as character creation. Picking Emberkit
is picking Forge Might. Old saves migrate ids in HYDRATE (`distance→lean`,
`strength→muscle`, `balance→root`).

| id | name | starter | milestoneMi | encounter roll | workoutXpMult | mileXpMult | trail |
|---|---|---|---|---|---|---|---|
| `muscle` | Forge Might | Emberkit | 0.30 | 0.12–0.24 mi | ×1.3 | ×1.0 | Forge Road |
| `lean` | Travel Light | Drip | 0.20 | 0.08–0.16 mi | ×1.0 | ×1.4 | Swiftwater Run |
| `root` | Take Root | Sproutle | 0.25 | 0.10–0.20 mi | ×1.1 | ×1.15 | Grove Walk |

Goal multipliers apply ONLY to mile XP and workout XP — never to PR or habit
rewards, because those numbers are printed on buttons before being granted.

### 5.3 XP & evolve points (`state/evolution.js`)

One table prices every kind of real effort:

| source | evolve pts | XP | notes |
|---|---|---|---|
| personal best | 5 | 20 | covers weight-PRs, rep-PRs and hold-PRs alike via `beatsRecord` |
| forge session | 3 | (plan-derived) | via MODULE_LOG |
| distance milestone | 2 | — | milestone bonus only |
| daily habit goal met | 2 | — | once/day/module |
| battle won | 1 | (target xp) | |
| walking | — | 25/mile × mileXpMult | fractional carry in `stats.xpCarry` so no step is floored to zero |
| rest day | 0 | **0 — by design** | bond + heal only |

Evolve points are **per companion** — earned by whoever is active.

**Evolution gate** = level AND points, checked after battle level-ups
(`canEvolve`): stage 1→2 at Lv 5 + 30 pts; stage 2→3 at Lv 14 + 110 pts.
The roster has 58 complete families. The original six are Sproutle→Sweetpea→Bower,
Emberkit→Flicker→Wildfire, Drip→Skipper→Riptide,
Pebblepup→Shale→Cairn, Wispurr→Zephyr→Squall,
and Button→Russet→Parasol. Twelve early-trail families share those gates:
Maplekey→Sway→Samara, Bramblet→Briar→Hawthorn,
Glim→Taper→Lantern, Rubblet→Stack→Dolmen,
Chip→Wedge→Talus, Glint→Amethyst→Spire,
Whistlet→Whittle→Piper, Kitefin→Sash→Pennant,
Pom→Tuft→Dandelion, Curl→Fiddle→Bracken,
Dapple→Tansy→Luna, and Raincup→Basin→Wellspring. The forty Horizon families
also have route-specific training requirements. Creatures carry
explicit `stage: 1|2|3`. Only the stage-1 form is catchable; later stages
are grown, never knotted.

### 5.4 The Route & distance (`screens/RouteScreen.js`, `state/useDistance.js`)

- `STEPS_PER_MILE = 2000`. `ADD_DISTANCE` accrues miles, pays distance XP with
  the fractional carry, advances `routeMi`, and fires milestones
  (item from `PICKUP_POOL`: apple×2, water×2, energybar, charm, knot×2 —
  knots recur so befriending stays possible).
- Encounters roll every `encMin–encMax` miles (per goal) while on the Route.
- **`screens/useCardio.js` is the ONE path real distance takes into the game.**
  Read the pedometer, dispatch the delta, pulse `moving`, notice a milestone and
  pay out its pickup. The trail and the gym's cardio deck each used to own a
  copy of that, and two copies of "real movement counts" is the last thing this
  game can afford to let drift. Encounters stay with the trail — indoors there
  is nothing to meet — so the hook hands back the delta and the caller decides.
  **Gym cardio must not pass `routeId`** — `state/distancePolicy.js` throws
  if it does. Indoor miles still count as real movement (XP, lifetime stats,
  `cardioSessions` history) but `ADD_DISTANCE` gates the trail meter,
  milestones, trail-mile minting and `creditCarry` on the policy: a delta
  with `activity: 'gym-cardio'` or `'ride'` advances none of them and mints
  no Quest Credits. The gym bike is the deliberate hybrid: the in-game
  machine stays indoors, but Start begins a real Bike Ride measured through
  the same GPS watcher as a run. Those deltas carry `activity: 'ride'`, add
  to `cyclingMi`, and never receive a `routeId`.
- **Six trails** (`src/data/routes.js`), save `version: 14`. Maple Trail is
  unlocked from the start. Walk that trail's miles and confirm its reps in
  challenges, then Challenge the Warden. First win grants the Quest Pin, a
  Kinship Knot, and the next trail. Wild companion pick is random from that
  trail's pool. Pools grow with the walk: 3, 6, 10, 15, 20, 24. Later pools
  keep earlier faces and add new ones. Pin-path mileage is 1.5+3+5+8+12+18
  = 47.5 miles.

  | Trail | Miles | Reps | Pool | Warden | Pin |
  |---|---|---|---|---|---|
  | Maple Trail | 1.5 | 30 | 3 | Sludge | Maple Pin |
  | Cairn Cut | 3 | 60 | 6 | Doze | Stone Pin |
  | Gale Reach | 5 | 100 | 10 | Grumble | Gale Pin |
  | Canopy Run | 8 | 160 | 15 | Slump | Canopy Pin |
  | Rill Crossing | 12 | 220 | 20 | Cramp | Tide Pin |
  | Ember Grade | 18 | 320 | 24 | Burnout | Ember Pin |

  Each trail is a different place: Maple trees and grass; Cairn packed earth
  (`tile_gym_platform`); Gale open sky; Canopy shade on `tile_gym_turf`;
  Rill water margins; Ember warm mats (`tile_gym_mats`). BattleStage tones
  match. The Index silhouettes locked-trail creatures. Status lists Quest
  Pins. Original terms only: trail, Warden, Quest Pin. `creatures.js` does
  not import `routes.js`.
- RouteScreen used to carry a second mode for the cardio deck, rendered as
  the outdoor trail with its trees switched off; the deck lives in the gym
  now (§5.7).
- The trail visual is a deterministic scrolling tile field (`trailRow` per
  trail); it scrolls only while distance is actually arriving.
- **Step sources, in priority order** (see docs/STEP_COUNTING.md):
  1. OS pedometer (`Pedometer.watchStepCount`) — counts with the screen off;
     needs Physical activity / Motion permission; NOT always reachable inside
     Expo Go (this failed on the first real phone).
  2. Accelerometer detector (`state/stepDetector.js`) — no permission,
     works in Expo Go, FOREGROUND ONLY. Peak detection on |a| minus a running
     mean: THRESHOLD 0.13 g, RELEASE 0.05, MIN_STEP_MS 240 (shake-proof),
     BASELINE_ALPHA 0.08. Started by SUBSCRIBING and counting samples, not by
     trusting `isAvailableAsync` (which lies in Expo Go). Requests 50 Hz;
     measures the DELIVERED rate and warns below 15 Hz (Nyquist floor for a
     ~90 ms footfall — at 10 Hz it measurably lost 40% of steps).
  3. Manual injector buttons — **DEVELOPMENT ONLY**, gated on `__DEV__` AND
     `source === 'none'`. Buttons that add distance you did not walk are the
     exact thing this game is built not to have, so they never reach a phone or
     the published web build. Consequence for testing: a release build cannot
     be driven, so an end-to-end check of anything downstream of distance needs
     a throwaway build with the gate lifted, and the gate put back after.
  The Route names which source is live; `pedDiag` prints host/OS/permission/
  error in the failure box.
- GPS runs and bicycle rides: `watchPositionAsync` High accuracy, 5 m / 2 s; haversine per fix,
  deltas outside 1–80 m discarded as jitter/jumps; step-miles suppressed while
  GPS is live (no double count). Location is used for the delta and discarded.
  A ride must be started and stopped while the real bicycle is parked; the
  console tells the player to secure the phone and not use it while moving.

### 5.6 Quest Credits (`state/economy.js`, `data/shop.js`)

The only currency, and there is no way to buy it. A shop needs something to
spend, and the moment a game has a shop it has a pressure to sell the currency;
this one is minted by REAL EFFORT and nothing else. Renamed in #82 from its
trail-era name (the save's `credits` field is unchanged) — and the old name
is a BUILD FAILURE now: `check_docs.py` scans every live source and doc and
fails on any reappearance, so a pasted old coach line or a regenerated doc
cannot quietly bring back a second currency name.

| source | credit |
|---|---|
| a real distance mile (`CREDIT_PER_MILE`) | 10 |
| a completed session (`CREDIT_PER_SESSION`) | 8 |
| a challenge won (`CREDIT_PER_WIN`) | 6 |
| a habit goal hit (`CREDIT_PER_GOAL`) | 4 |

- Minted on the same fractional carry as walking XP (`stats.creditCarry`);
  rounding each thousandth-of-a-mile dispatch alone would floor every one of
  them to zero.
- No starting balance. Saves from before v7 migrate at **zero** rather than
  being back-paid for miles the app was not counting.
- Rest days pay bond and healing but never credit, for the same reason they
  never pay XP.
- Logging past a habit's daily goal pays nothing (`applyLog` only credits the
  portion inside the goal), so a log button is never a money button.
- An item bought and then drunk does not mint credit back (`logModule(...,
  { mintCredit: false })`) — a shop that can refund part of its own price is a
  thing to not have at all.

**The smoothie bar** (front of Quest Fitness). Prices are written in MILES and
converted through `CREDIT_PER_MILE`, so every price reads as "this much real
walking" and the whole board moves if the earn rate is retuned.

| shelf | item | price |
|---|---|---|
| The Board | Field Greens Blend | 1.2 mi = 12 |
| | Bramble Blend | 1.8 mi = 18 |
| | Sunrise Blend | 2.0 mi = 20 |
| On the Counter | Spring Water | 0.4 mi = 4 |
| | Crisp Apple | 0.5 mi = 5 |
| | Energy Bar | 1.0 mi = 10 |
| Behind the Till | **Kinship Knot** | 2.5 mi = 25 |
| | Bond Charm | 1.5 mi = 15 |

Rows you cannot afford are deliberately NOT disabled: a greyed row that will
not answer a tap tells you nothing, so each says how far short you are in miles.
The reducer looks the price up itself — a screen that could name its own price
is one bug away from a free shop.

**A smoothie is a two-part item.** The blend does something for your companion
and `logAs` records the drink as your own Nourish check-in, through the module's
normal path, so the daily cap applies and buying one can never pay more than
showing up would have.

### 5.5b The cardio floor — five machines, one pipeline (`data/cardioMachines.js`)

Quest Fitness has five interactable cardio machines in one north-wall row:
**Treadmill**, **Bike Ride**, **Rower**, **Stair Climber** (named to avoid a
trademark) and **Elliptical**. They are ONE table, not five implementations:
id, user-facing name, map code, tracking method, MET band, character pose and
cadence, manual-entry fields, safety line and tour line all live in
`src/data/cardioMachines.js`, and every screen, reducer, board and test reads
them from there.

| machine | code | tracking | character | console readouts | entered by hand |
|---|---|---|---|---|---|
| Treadmill | `t` | phone steps | faces away, 220ms | time, distance, laps, pace, kcal, steps | — |
| Bike Ride | `c` | real GPS | side-on, 180ms | time, distance, speed, cadence, kcal, GPS state | cadence (RPM) |
| Rower | `q` | timer + logged strokes | side-on, 420ms | time, metres, split /500 m, kcal | metres, strokes |
| Stair Climber | `x` | phone steps | faces away, 260ms | time, steps, floors, SPM, kcal, level | floors, level |
| Elliptical | `m` | phone steps | side-on, 300ms | time, strides, distance, kcal, resistance | distance, resistance |

Each console speaks its own machine's language: a rower is judged by metres
and the split it would hold over 500 m, a climber by floors and steps per
minute, a cyclist by speed and cadence. Figures the phone cannot sense are
blank (`--`) until they are entered, never guessed.

`x` and `m` are map-local codes (every letter is spoken for somewhere), the
same way `c` is the bike here and a kitchen counter at home.

**The session pipeline** (`state/cardioSession.js`) is the same for all five:
walk into the machine → the character steps onto it → the compact console
opens over the live room → start → track → pause/resume → finish → summary →
save exactly once. The clock banks ACTIVE, INACTIVE and PAUSED seconds
separately, and a backgrounded app pauses rather than accruing. Running is not
proof of work: treadmill, Stair Climber and elliptical seconds become ACTIVE
only when step deltas arrive; Bike Ride seconds become ACTIVE only when GPS
movement arrives; rower seconds become ACTIVE only when logged strokes confirm
them. A later real signal confirms the interval BEFORE it, within the plausible
reporting gap for that sensor. There is no forward-looking payment lease: the
unconfirmed tail after the final step, GPS sample or stroke earns nothing.

**Animation holds never decide payment** (`screens/useCardio.js`). Animation
uses 900ms for steps, 3.2s for GPS and 3s for a rower tap so the character is
readable without pretending the next seconds contain work. Confirmation may
bridge up to 3s between step reports, 3.2s between GPS reports and 5s between
rower strokes, but only after a second real signal proves the preceding
interval. A signal after a longer silence starts a new interval and pays none
of that silence. This handles sensor batching without ever crediting time after
movement stops.

The equipment and player share that visual cycle. The treadmill belt and
climber treads scroll, the bike and elliptical cranks turn, and the rower’s
seat and handle travel together while the flywheel turns. Pausing returns the
player and equipment to rest. Reduced motion uses the resting pose.

**There is no discard control once a session is running.** A button beside
Finish is a way to lose a hard workout to one tired thumb, and there is
nothing worth throwing away: a session under the minimum already pays zero
and simply joins the history as what it was. Saving is the only way off the
summary. The one exception is a bike whose GPS never started — nothing was
measured, so stepping off records nothing.

**The reward formula is duration-based and shared.** Mileage cannot be the
universal unit — a rower's metres, a climber's floors and an elliptical's
strides do not compare — but a minute of honest work does:

```
credits = activeSeconds < 300 ? 0 : min(15, floor(activeSeconds / 240))
```

(`CARDIO_MIN_ACTIVE_SEC = 300`, `CARDIO_SEC_PER_CREDIT = 240`,
`CARDIO_SESSION_CREDIT_CAP = 15`, all in `state/economy.js`.)

| active time | credits |
|---|---|
| 4:59 | 0 |
| 5:00 | 1 |
| 20:00 | 5 |
| 40:00 | 10 |
| 64:00+ | 15 (cap) |

Priced against the reference mile: a brisk outdoor mile takes about twenty
minutes and pays 10, so twenty indoor minutes pay 5 — deliberately about half
the outdoor rate, because trails want you outside and the gym should never
out-earn them. The movement gate, minimum and cap are the anti-spam rails. A
stationary running console banks INACTIVE seconds and earns nothing.

Credits are awarded **once**, by `COMPLETE_CARDIO`, from the row it actually
appended — `appendCardioSession` refuses an id already in the log, so a
duplicate finish event, a re-submitted summary, a reload or a replayed
dispatch changes nothing. The award is stored on the record as
`creditsAwarded`, and it is added to the credits pool directly rather than
through `mint()`: the fractional `creditCarry` belongs to walked trail miles
and gym cardio never touches it. A session under the minimum saves its honest
record and pays zero.

**A session the phone could not sense is still a session.** The rower's only
movement signal is the stroke the player taps, so a real row with no taps used
to bank zero active seconds and be thrown away entire at the finish guard —
twenty honest minutes, no row in the history, nothing to enter the machine's
metres into. The same shape catches an elliptical, whose stride keeps a foot
on the pedal and gives a pedometer very little to hear. So the guard now
measures ELAPSED time: a console that ran for
`CARDIO_LOGGABLE_SEC` (60s) opens its summary whatever the sensors heard,
because the summary is where the machine's own display gets typed in. Save
keeps that row only if a figure was actually entered (`cardioHistory` returns
null otherwise, and the button says "Nothing to save — step off"). Only the
rower, stair climber and elliptical have a work figure to enter, so only they
can take this path: the treadmill and the bike measure their own distance and
offer nothing to type in. The row
is honest about what it is: `activeSeconds: 0`, `creditsAwarded: 0`, `source:
'manual'`, and no quest progress — quest requirements count only sessions past
`CARDIO_MIN_ACTIVE_SEC` of DETECTED active time. Typed numbers buy history,
never credits and never progress. For the same reason `seconds` on a saved row
is defined to equal `activeSeconds`: code that reads `seconds` as a fallback
must not be able to see elapsed time.

The rower's tap starts only a 3s animation pulse, long enough to span a real rowing cadence. Payment is confirmed in
arrears between two strokes no more than `STROKE_CONFIRM_GAP_MS` (5s) apart.
The confirmation clock and animation pulse are cleared on pause, resume,
background, finish, leave, a new session and unmount, so neither a pause gap
nor the time after the final stroke can become active time.

**Reload recovery uses a separate draft key.** A running console and an
unsaved summary are stored at `companionquest:cardio-draft:v1`. A running
session always restores paused, with GPS stopped, its movement-confirmation
clock empty and its already confirmed counters intact. The draft never awards
credits; only saving a completed record through idempotent `COMPLETE_CARDIO`
can do that. Erasing the game clears the draft too.

**Trail isolation survives the credit change.** Earning Quest Credits does not
make an activity trail work. No gym session advances trail mileage, fills a
quota, moves a milestone meter, rolls an encounter or a Warden, completes a
trail, or awards a pin, charm or trail-only Token — `state/distancePolicy.js`
is still the single gate and still throws if gym cardio carries a `routeId`.
GPS alone does not qualify (the Bike Ride is gym cardio); hand-entered
distance never does.

**Honest metrics.** Nothing fabricates what the device cannot measure. A rower
is timed, because a phone cannot feel a stroke; its strokes are the player's
own taps or a figure read off the machine, and machine distance is entered by
hand AFTER the session, off the equipment. Every record carries a `source`
(`sensor`, `gps`, `timer`, `manual` for a row the phone never measured at all,
`mixed` where it measured something and the player topped it up, or `legacy`
for pre-v13 rows), and
hand-entered figures are marked with a `*` wherever they are shown. Manual
values are validated against per-field bounds and refused — not clamped —
when impossible.

### 5.6b The Quest Ledger and Quest Tokens (`data/quests.js`)

Quests are bought with Quest Credits — the other place besides the smoothie
bar that credits are spent. Prices run 5–15,
set by how easy the quest is and how good its reward is: the one-ride
errand is the cheapest way in, the seven-day flagship with the Kinship
Knot is the most expensive. Buying (`BUY_QUEST`) is the ONLY credit
movement in the ledger: abandoning refunds nothing and turning in mints
nothing (`test_quest_ledger.mjs` reads the reducer source and fails if the
abandon or turn-in cases so much as mention credits). A quest is completed
by real recorded behavior — the SAME stats and module buckets everything
else keeps, measured against a snapshot taken at purchase so only new
effort counts — and turned in at the desk for its category Token plus a
reward paid through the usual `{xp,bond,evo,heal}` contract.
7 Quest Tokens, one per category; 13 quests on
the board; at most 3 active; 7-day windows; abandoning frees the slot with
no refund. Tokens are collectible proof of completion, never money: they
cannot be spent or sold, never convert to credits, and never touch trail
progress. Reception check-in is attendance only, once per local day,
timestamped (§12 `gymCheckIns`); the Seven-Day Foundation counts
post-purchase check-in days.

**Scopes are enforced, not decorative.** `data/activityScopes.js` stamps every
requirement with the scopes its kind accepts, and `reqHave` now consults
`reqAcceptsScope` before counting anything — it used to declare the scopes and
never read them back. Each counter is a per-kind aggregate (`miles` reads one
odometer that trail and deck steps both feed), so a requirement must accept
EVERY scope its counter can contain or it measures nothing. Narrowing a
declaration without narrowing the source therefore produces a visibly stuck
quest instead of effort of the wrong kind quietly satisfying it, and no
requirement kind reaches trail quotas at all.

| quest | token | price | requirements | reward |
|---|---|---|---|---|
| Ten-Minute Trek | Stride | 6 | walk 0.5 real mi | +40 XP |
| Wheels in Motion | Stride | 5 | 1 Bike Ride | +30 XP |
| Foundation Set | Forge | 10 | 2 strength sessions | +6 Evolve Points |
| Balanced Bowl | Harvest | 8 | 3 meals logged | +30 Resolve, +6 bond |
| Fill the Flask | Rill | 8 | water goal on 2 days | +35 Resolve |
| Rest to Rise | Hearth | 9 | sleep logged 2 nights | Resolve fully restored |
| Five Calm Breaths | Stillwater | 7 | 2 stillness sessions | +12 bond |
| Pull With Purpose | Stride | 6 | 1 qualifying Rower session | +30 XP |
| Step by Step | Stride | 6 | 1 qualifying Stair Climber session | +30 XP |
| Smooth Strides | Stride | 6 | 1 qualifying Elliptical session | +30 XP |
| Cardio Circuit | Stride | 9 | qualifying sessions on 3 different machines | +45 XP |
| Five-Machine Circuit | Stride | 12 | a qualifying session on every cardio machine | +60 XP, +6 bond |
| Seven-Day Foundation | Root | 15 | 3 check-ins, 2 strength, 1 cardio, water×4, meals×3, sleep×2, stillness×1 | +10 bond + 1 Kinship Knot |

Rewards are matched to what each category already pays elsewhere: movement
is the XP engine, training earns Evolve Points, food and water restore,
sleep is the full heal, stillness pays bond, and consistency earns a
Kinship Knot. No quest mints credits — a bought quest that refunded its
price would be a money printer, and the economy has none. (The launch
ledger priced quests at 10–30; the v12 migration refunds those historical
prices exactly once, guarded by `quests.refundApplied`, and the 5–15
pricing applies from then on.)
The seven token designs use the handheld vector registry. The current art and inventory checks cover every token.

### 5.7 The cardio console (`components/CardioConsole.js`, `state/cardioMaths.js`)

Cardio is a machine you stand ON, in the room, not a screen that takes over the
phone. Walking into a treadmill or bike moves you onto the tile — the same 120 ms
tween every other step in that room uses, so no bespoke mount animation was
needed — the stick hides, movement is disabled (the button is how you get off,
the way the bar is on a real one), and the gym stays on screen above.

The trail runs the same console: the measurement outdoors is identical, so there
was no reason the trail should report it in a smaller vocabulary. It passes a
`title` (the trail names itself), `children` (its milestone and trail-sign
meters) and no `onStop`, because outdoors there is no getting off a trail.

| readout | source |
|---|---|
| TIME | a clock |
| DISTANCE | measured (pedometer / GPS) |
| LAPS | `miles / 0.25` — a lap is a quarter mile, the way a treadmill counts |
| PACE | distance over time; prints `--:--` below 0.02 mi or 5 s |
| KCAL | **the only ESTIMATE, and the console says so** |
| STEPS / SETS / REPS | measured / counted |
| SPEED (bike) | GPS distance over elapsed ride time; `--.-` below 0.02 mi or 5 s |
| GPS (bike) | `READY` before permission/start, `LIVE` once the watcher is active |

- `KCAL_PER_LB_MILE_WALK = 0.53`, `KCAL_PER_LB_MILE_RUN = 0.75`, chosen between
  by measured pace at `RUN_PACE_MIN_PER_MILE = 12`. About 82 and 116 kcal a
  mile at 155 lb; a 5K at 170 lb reads 395.
- Bicycle kcal uses gross MET bands from average GPS speed: 4 below 10 mph,
  6.8 below 12, 8 below 14, 10 below 16 and 12 above that. It is explicitly
  labelled an estimate because the phone cannot see grade, wind or resistance.
- Treadmill animation alternates the authored walk/run frames only when step
  deltas arrive. The rider uses the side-on frames only when GPS distance
  arrives. An idle sensor means an idle character; neither machine fakes work.
- Completing a bike session of at least 0.01 mi and 5 s adds one to
  `ridesDone` / that day's `rides`. Phone mileage and Reception show cycling
  miles and ride count separately while lifetime distance keeps the common total.
- That needs a body weight, which the app did not have.
  `settings.bodyWeightLb` is stored in POUNDS whatever the display unit is, set
  in Options, and read by nothing else.
- A number printed in the same style as three measurements reads as a fourth
  measurement unless you say otherwise, so the console says otherwise.
- Readouts are three to a row. Five across a phone put four characters under a
  five-character label and the band stopped being readable.

**A session survives a challenge.** A battle unmounts the trail and
`useDistance` restarts from zero with it, so the session baseline is taken from
the LIFETIME stats (which persist) and parked in `placeMemory` across the round
trip. **End Trail Session & Save** stops GPS, explicitly flushes the current
game state, then returns to Sunkist Lane. It can be used at any point: partial
miles, challenge reps, pickups and earned credits remain saved, while the trail
itself is not marked cleared until its normal Keeper/Warden win. The return
starts at the lane's north/top-centre trail gate and walks the character three
steps inward before unlocking the stick and menu; from there Home and Quest
Fitness remain ordinary walkable destinations.

**THIS SESSION** breaks it down: "20 Push-ups · 20s Plank · 15 Squats".
`stats.exercises` tallies per exercise id (routines under a `workout:` prefix,
counting times done rather than repetitions of anything), and `breakdownSince`
diffs that map against the session baseline exactly the way distance is diffed.

### 5.5 History & recovery (`state/history.js`, `state/recovery.js`)

- `history[dateKey]` day records, `KEEP_DAYS = 60`, written by one reducer
  helper (`remember`); numbers add, booleans OR.
- Training load: battle 2.5, mile 1.2, workout-XP × 0.06, forge session =
  `loadOf(analysis)`.
- Recovery: acute (7d) vs chronic (28d scaled to 7) ratio + consecutive
  training days. `HARD_STREAK_LIMIT 5`, `OVERREACH_RATIO 1.5`,
  `DETRAIN_RATIO 0.6`; ratio only trusted after `MIN_OBSERVED_DAYS 14` and
  `MIN_CHRONIC_LOAD 6` (a first session otherwise divides by ~0 and shouts
  "rest"). Streak counts over the chronic window and skips a still-blank
  today. `REST_DAY` action logs rest: bond + heal, never XP.
- WeekScreen compares equal elapsed day counts, never a partial week against a
  full one.

## 6. Battle

Encounter (~55% catchable companion / 45% obstacle, obstacle pool gated by
milestone count) → `toBattle` flash → BattleScreen.

- **Moves are real exercises** (`data/exercises.js`, `data/battleMoves.js`).
  Sproutle opens with Root Reach (Bird Dog), Emberkit with Ember Press (Wall
  Push-Up), and Drip with Ripple Step (Standing Knee Raise). Each family
  keeps its signature across evolution. In the classic game the four choices include a signature,
  a hold, and rotating exercise slots. One rotating slot draws from taught
  moves if the companion knows any. Choices are set when the battle opens.
  Rowan's scripted contest uses Push-Up Press.
- **Sunkist Lane move rotation** uses the full list of signature, gym,
  level and manual moves. Each companion saves its own order and offers
  four distinct options per attack. Confirming advances all four. Cancelling,
  swapping and opening a new encounter leave the order alone. Each level adds
  one rep or two seconds, capped at ten bonus reps or twenty bonus seconds.
  See [Sunkist Lane](SUNKIST_REVIEW.md) for the gym and training battle.
- **Shared learnset**: pushups/squats/jacks/plank at Lv1, lunges Lv3, situps
  Lv5, highknees Lv7, burpees Lv10. Level-ups announce new shared moves.
  Damage is `power + 2·(level−1)` before charm effects. Evolution Tier II
  multiplies the target by 1.5 and adds 8 power. Tier III doubles the target
  and adds 18 power.
- **Later trail challenges** scale with route order and distance along the
  current trail. The difficulty ramp adds up to 4 repetitions or 8 seconds
  to a move, up to 40% to an opponent's authored Resolve, and up to 3 to
  the usual counter of `4 + floor(targetHp/15) + rand(0..3)`. Route distances
  and exercise quotas retain their authored values.
- **Trail Manuals**: the Switchback Manual sits on the bedroom desk after
  the first home lesson and sleep. Picking it up files it under Backpack →
  Personal Items. One copy permanently teaches one selected companion
  Switchback Step (Reverse Lunge). First clears of Cairn Cut and Rill
  Crossing add the Anchor and Ridge Manuals. Teaching consumes the copy.
  Each move retains its real movement id in the exercise log.
- **Befriending costs a Kinship Knot** — a braided cord with two loops, one
  offered and one kept. It replaced the "Bond Token", which was a sphere with an
  equator band and a button in the middle thrown at a weakened creature: somebody
  else's object wearing somebody else's mechanic, and a direct breach of §0. No
  amount of renaming fixes a silhouette.
  The MECHANIC changed with it. It used to be
  `catchRate·(0.4 + 0.6·(1−wildHpRatio))` — wear it down and take it. Now:
  `chance = clamp(catchRate·(0.25 + 0.45·shared + 0.30·standing) + min(0.15, bond/300), 0.05, 0.95)`
  where `shared = 1 − wildHp/maxWildHp` (how far through the shared challenge
  you are) and `standing = companionHp/maxHp` (**your own** remaining Resolve).
  That inverts the incentive on purpose: finishing strong earns the knot, and
  grinding something into the ground at any cost earns nothing.
  Full Circle (6) → CATCH is a no-op: the Knot is not spent, the fight stays
  open, nothing is stamped in the Index. Make room first.
- **Every confirmed move is recorded.** `LOG_EXERCISE` banks the set into
  `stats.sets`, its repetitions into `stats.reps` (or seconds into
  `stats.holdSec`), a per-exercise tally into `stats.exercises`, and a row into
  the daily history. A challenge move is a real set of a real exercise, and it
  used to pay its damage and then vanish — so nothing in the app could say how
  many push-ups you had ever done, which is the one number a fitness game must
  not lose.
- **The bag opens mid-battle** — the promise in Maple's locker-room tour line
  ("same bag whether you open it here, at home, or mid-battle") is real. The
  menu's Item button lists everything carried that has an `effect`; using one
  runs the normal `USE_ITEM` (bag decrement, member effect, a smoothie still
  logs as your real Nourish check-in), lands its heal on the battle's live
  Resolve, and costs the turn — the wild counters through the same charm
  hooks as any hit. Knots stay their own button; held Trail Charms are worn,
  not consumed, so they never appear in the list. Hidden during Rowan's
  scripted contest.
- **Rowan challenges with his companion.** Walking up to him (`A`) starts a
  trainer battle against Pebblepup (`SPAR_PARAMS` in `SparIntroScreen.js`):
  `trainerBattle`, `catchRate: 0`, no Knot, no Index stamp. Winning sets
  `meta.sparDone`, and the gym then renders `mapWithout(GYM, ['A'])` — Rowan
  has finished his session and gone home. Coach stays; she keeps the place.
  The talk is bumping Coach (`C`) in the room, not `CoachTutorialScreen`.
- **Choreography** (timings in ms): attacker lunge 0 → victim flinch + white
  flash + damage pop 140 → counter lunge 650 → counter flinch/pop 790 → faint
  (KO) at 430 after its flinch. Entry: wild slides in from +90 px right,
  companion from −110 left, staggered 160. All timers cleared on unmount.
- **Stage**: real zoomed grass/path tiles (3× overworld scale) under the
  shared `HorizonSky` painter (`src/data/sceneSky.js` — zenith/sky/haze
  scanlines + a haze feather on the join, not a flat hex and a 4px line);
  horizon at 0.16 so BOTH combatants stand on ground. Platforms are
  stacked-rect discs with lit top / shaded underside. The trail and the
  stage share one tone table so they cannot drift.
- Defeat → `LOSE_BATTLE`, hub. Swap preserves per-member HP. Evolution beat:
  white strobe, sprite morph, EVOLVE action.

### 6.1 Trail Charm battle effects (`state/charmBattle.js`)

The shelf copy is enforced in code: all 15 charms have a live battle hook. A
companion wears at most ONE charm (`member.charm`, moved between the bag and
the member by `EQUIP_CHARM` / `UNEQUIP_CHARM` so a single charm can never be
worn twice; equipped from Backpack → Trail Gear), so effects never stack —
and Rowan's scripted push-up contest ignores charms entirely, because losing
it is the lesson. Every number lives in `CHARM_TUNING` and nowhere else:

| Charm | Live effect |
|---|---|
| Second Wind Band | once per battle, a lethal hit leaves exactly 1 Resolve |
| Steady Cord | ×1.2 on the first confirmed move |
| Hydration Bead | +2 Resolve after every confirmed move, before the counter |
| Restleaf Charm | arrives with 15% of max Resolve recovered |
| Focus Stone | ×1.08 on every confirmed move |
| Momentum Feather | +5% power per prior confirmed move, capped at +25% |
| Fuelseed | arrives with 8% of max Resolve recovered |
| Breath Bell | ×1.15 on hold (timed) moves |
| Form Ribbon | ×1.1 on every fully confirmed move |
| Pace Token | every incoming hit ×0.88 |
| Morning Dew | first incoming hit ×0.5 |
| Trail Spark | ×1.5 on the first confirmed move |
| Balance Root | once per battle, a refused Knot offer draws no backlash |
| Recovery Shell | recovers 12% of max Resolve on felling the opponent |
| Kinship Thread | power ×(1 + min(0.15, bond/2000)) |

Failed-Knot counters run through the same incoming hooks (and Second Wind);
arrival heals are announced in the battle intro; Second Wind and Balance
Root say their trigger out loud. Damage after a multiplier is rounded and
never below 1.

## 7. Life modules (the plugin system)

**Everything grows the companion through the same reducer path** — a module
never learns how progression works.

- `modules/daily.js`: pure calendar/reward engine. `todayKey()` is LOCAL date.
  Streak survives a roll only if the goal was met today or yesterday.
  `applyLog` credits ONLY the portion of a log inside the daily goal
  (no button is a free XP button); `replaces: true` modules (sleep) use a
  `paid` top-up ledger instead of pro-rating, plus `bonusPaid` so re-entering
  a night can't re-earn the goal bonus, and downward corrections roll back
  goal state without clawing back XP.
- `modules/index.js`: registry `MODULES = [HYDRATION, DIET, FORGE, SLEEP,
  MEDITATION]` + helpers. Interface: `{ id, name, tagline, blurb, sprite,
  spritePalette, color, unit, dailyGoal, actions | actions(modState),
  goalReward, initialState?(), screen?, replaces?, training?,
  progress?/summary?/cheer?(day) }`. `apply?` on an action can transform the
  day (sleep uses it to SET rather than add).
- Reducer: `MODULE_LOG` (reward + once-a-day goalReward via applyEffect),
  `MODULE_RESET_DAY` (self-heal roll), `MODULE_PATCH` (module-owned data).

| module | unit | daily goal | actions (amount → xp/bond[/heal]) | goal bonus |
|---|---|---|---|---|
| Hydration | glasses | 8 | glass 1→8/3 · bottle 3→22/7 · warm cup 1→8/4 | 50/18 |
| Nourish | check-ins | 5 | balanced 2→20/6 · produce 1→12/4 · mindful 1→10/6 · cooked 2→18/7 | 55/20 |
| Sleep (`replaces`) | hours | 8 | <6h 5→4/2 · 6-7 6.5→10/5/10 · 7-8 7.5→16/8/20 · 8+ 8.5→18/10/25 | 30/14 |
| Stillness | minutes | 10 | 2→4/3 · 5→10/6/8 · 10→20/12/15 · scan 15→26/14/20 | 28/12 |
| Forge (`training`) | sessions | 1 | actions = your saved plans; reward = analysed | 20/6 |

### 7.4 Workout Forge (`modules/forge/`)

- **Movements** (`data/movements.js`): 214 movements, 8 patterns (incl. carry),
  8 equipment kinds, each with muscles (primary/secondary), relative `load`
  1–3, 3–4 cues. **Movement ids are permanent** (saved plans store them).
  `searchMovements(q, {pattern, equipment})` matches names, muscle display
  names, and exact kit abbreviations (bb/db/kb).
- **Plans**: `{ id, name, note, blocks:[{ movementId, sets, amount, weight? }] }`,
  ≤ MAX_BLOCKS, stored in module state via MODULE_PATCH. Two seed plans ship.
- **Analysis** (`forge/analysis.js`) — deterministic, NOT an LLM: coverage,
  pattern balance, volume with `loadWeight = load^1.5` (hard short sets beat
  easy long ones), duration via SECONDS_PER_REP 3 + REST_BY_LOAD {15/30/45}s,
  intensity; explains every number. **Weight NEVER feeds analysis/XP** — it's
  unverifiable, so it drives records only.
- **Perks** (`forge/perks.js`): 9 — ironroot, sunforge, emberwind, stonegrip,
  stillwater, tidebalance, thunderstep, longtrail, fullbloom — each with a
  testable condition and plain-language reason, gated by PERK_MIN_SETS 4 /
  PERK_MIN_VOLUME 2 so token plans earn nothing.
- **Weight & PRs** (`forge/weight.js`): plan block = target; session runner
  edits reps/weight per block = transcript; what you DID is what logs
  (partial sessions log only ticked blocks — they used to mint PRs for skipped
  work). Records score by estimated 1RM (Epley-ish) for weighted sets, reps
  for bodyweight, gentler curve for holds; weighted always beats unweighted.
  20 XP + 5 evo per PR. lb/kg is a display label only.
- **History** (`forge/history.js`): per-plan sessions (KEEP_SESSIONS 120),
  per-movement records, per-plan volume bests, last-time-vs-now progression.
- **Body map**: `components/BodyMap3D.js` — procedural low-poly plates from
  muscle data via expo-gl+three; falls back to a 2D projection if GL fails.

## 8. Art — the whole pipeline

### Current reference-led pixel world

Fine pixel clusters, rich foliage, consistent light, layered forests, and
distant mountain depth define the world art. Compact top-down buildings,
readable paths, and natural prop scale define town exploration.

Nine transparent object atlases in `assets/handheld-world` contain 115 registered
props: `environment`, `home`, `homeDetail`, `gym`, `buildings`, `gardenCottage`,
`trailA`, `trailB` and `nature`. The original `cohesive-v3` home furniture and materials
remain active, preserving their rich greens, wood grain, detailed plants and
textiles. Nine material crops and the regional nature/biome props support the
rooms and landscapes. Ordinary encounters use seventeen
`battle-v3` backgrounds; each Keeper finale uses the actual route landscape.

The original 13 base-world jobs remain recorded in
[generation-prompts.json](../assets/handheld-world/generation-prompts.json) and
[provenance.json](../assets/handheld-world/provenance.json). Current replacement
and extension sheets have their own manifests, including
[cohesive-v3 provenance](../assets/handheld-world/cohesive-v3/provenance.json) and the
[wardrobe manifest](../assets/handheld-world/wardrobe-v1/manifest.json).
User references are preserved with their provenance. Generated PNG pixels remain
unchanged; runtime crop,
foot-contact and placement metadata select the original art.

`TrailScene` uses the sixteen original terminal maps plus sixteen native-size
middle sections in `assets/handheld-world/trail-sections-v3`. Their 670 traced
centerline samples and per-biome prompts/hashes record the new authored ground.
`trailSections.js` extends each route southward at **6000 world pixels per
mile** (three world pixels per accepted step at the unchanged 2000 steps per
mile). Longer quotas therefore add scenery and retain a consistent visible
pace. A 64-pixel low-ground overlap joins sections; only nearby planes render.
No source image is stretched to make a longer route. The exact-length entrance
retains 80 additional road pixels behind it for its follower and an 84-pixel
camera margin. These presentation distances do not alter fitness requirements,
challenge reps, encounter frequency or rewards. The practice-only Explore
farther action now accepts 100 steps per press, producing a manageable five-second
walk instead of a large jump.

The original entrance and terminal contacts remain fixed. `trailPath.js`
rounds traced road corners with a maximum **4-pixel centerline deviation**;
both travellers follow that path without lateral foot offsets. `trailMotion.js`
uses distance-scaled walking with a **60-world-pixels-per-second ceiling** and a
**500-millisecond minimum tween**. `ScrollingTrail` drives terrain, feet and gait
from the same displayed accepted distance, preserving stopped, background,
reduced-motion and re-entry behavior. Native field vegetation stays attached
to this terrain.

Ordinary discoveries still roll at the accepted distance threshold. The scene
finishes showing that accepted batch before its 550-millisecond reading pause
and battle handoff; later real steps remain recorded. Journal/background states
pause the handoff, while route/session changes and unmount cancel it.

The route's actual Keeper and companion wait at the final battle contacts and
are revealed by the approaching camera. During the last 80 world pixels, the
arriving player and companion settle into separate open contacts. The challenge
requires the existing mileage/reps gate **and visible arrival**. It cannot start
while the last accepted step batch is still being shown.

`TrailClearingStage` reuses the same `TrailGround`, completed `finiteTrailFrame`,
route geometry and mirror orientation as walking. `TrailBattlePane` preserves
the measured trail viewport and camera at entry, including its original
portrait/landscape arrangement. The player, allied companion, opposing
companion and Keeper keep their exact floor contacts and shared actor sizes;
the player's current outfit and pack stay visible. Status and actions sit
outside the ground. Finales skip the encounter wipe and arrival slide, with
only bounded attack motion on the existing ledge. Ordinary encounters and gym
sparring retain their dedicated scenes.

`worldFrame.js` shares full artwork bounds, natural prop aspect, grounded
placement, fitted room cameras, optional closer-view limits and continuous wall
runs. These visual layers preserve all doors, station actions, route IDs and
activity rules. `TRAIL_VISTA` remains the title's scenic artwork.

`PixelSprite` uses the current compact human and companion atlases. The runtime
art guard excludes older rasters and reference-only directories; a failed
image never restores an indexed sprite. See [the art record](ILLUSTRATED_ART.md) for the asset manifests and
verification history. Device sensors and account handshakes require
physical-device testing.

### Historical indexed pipeline

Sections 8.1–8.4 retain the original indexed-art encoding, generator inventory,
and engineering history for provenance and regression checks. Their runtime
descriptions refer to that earlier implementation. The generated grid counts
remain checked against their source records; these assets are not the current
runtime or fallback path. `tools/make_sprites.py` still emits the archival
`src/data/sprites.js` grids and palettes for reproduction checks.

### 8.1 Encoding

- Index alphabet: **90 printable ASCII chars** (everything but `.` quotes and
  backslash). `.` alone is transparent — `'0'` is a REAL index (a legacy
  `'0'`-is-transparent check once punched holes in 12 sprites).
  `PixelArt.ALPHABET` must equal `make_sprites.DIGITS` exactly.
- Ramps: 26 steps, hue-shifted in HSV (shadows cool+saturated, highlights
  warm+desaturated — the single biggest anti-"mechanical fade" lever).
- Bands per canvas: creatures 14, tiles 5. Ordered 4×4 Bayer dither only in a
  0.30 zone around band edges, and ONLY on lit surfaces (dithering flat fills
  turns them into checkerboard — this once made grass read as a screen door).
- Light from upper-left `(-0.55, -0.68, 0.48)`; keylines are each ramp's dark
  mixed 62% toward ink, never pure black.

### 8.2 Procedural engines (in make_sprites.py)

1. Primitive: lit spheres/tubes — legacy, tiles/items/hero still use it.
2. `Body`: height-field of parts fused with a smooth max, normal from the
   COMBINED gradient — one surface, lit once; killed the "connected shapes"
   seams.
3. `Drawn`: a character-grid mask (drawn, blurred, distance-transform
   inflated) + creases pressed into the surface — hand-drawn silhouettes.
4. `backlight()` (rim opposite the key light) and `spec()` (hotspots) are what
   read as "modern".

### 8.3 Sprite inventory (307 runtime sprites + 422 atlas cells) — historical indexed pass

The count includes the traced regalia set landed with the Warden/badge/charm
plates: 10 unique Warden bodies (the Horizon Wardens no longer wear recolored
stand-in sprites), 11 regional badges, 15 Trail Charms, and the retraced
Kinship Knot.

- Creatures 48×48 authored @2× = 96 px: **54 companions — 18 families of 3
  stages**. The first six families are TRACED (sproutle→bloomtail→groveheart,
  emberkit→pyrelynx→cindermane, dewbble→tidewade→maelstride,
  pebblepup→cairnhound→monolithound, wispurr→galegait→skywhorl,
  sporelet→mycobloom→canopore). Twelve trail families use the same evolve
  gates (stage 1 catchable → stage 2 at Lv 5 / 30 pts → stage 3 at Lv 14 /
  110 pts): spinseed→whirlkey→samaraile, bramblet→briarthicket→hedgeroot,
  lanternbud→gleambud→grovelamp, rubblet→cairnstack→dolmenhold,
  chockit→crackwedge→cliffchock, facetel→prismore→quartzspire,
  whistlet→reedgale→stormflute, kitefin→ribbonsail→skysheet,
  loftburr→driftpuff→cloudburr, fernap→fiddlefrond→frondrest,
  dapple→glimmoth→leaflight, stillcup→dewbasin→rainhold — plus 16 obstacles
  (sludgewad, snoozeghoul, achefang, couchlurk, brinegnash, cindergrind,
  and ten Horizon Warden partners: saltcramp, heatgrind, mirelurk,
  nightsnooze, muterail, stillhoof, skipcomb, flathorn, rootrush, voidglyph).
  All thirty-six trail forms are traced from isolated masters (approved
  lineups, then one creature per file). Horizon faces draw from matching
  palette/stage stand-ins until their own masters land. Horizon Warden
  partners reuse obstacle silhouettes with their own palettes. An evolution
  is its OWN master and a new silhouette —
  baby / adolescent / adult, never a tinted, scaled, or outlined copy
  of the base. `check_art.py` fails a family whose stages are too
  similar. Several committed trail evos currently fail that gate;
  the art is wrong, not the check.
  The first three families are the ones offered at first bond
  (each goal names its own via `GOALS[].companionId`; `STARTER_IDS` is a
  convenience list the running game does not read); all six are met on the
  trail (`WILD_COMPANION_IDS`), always
  as their base form. `INDEX_ORDER` in `creatures.js` is the roster order the
  Creature Index reads, built by walking each family whole with
  `familyChain()`, and the module **throws at import** if any creature reaches
  no Index entry. That guard exists because the Index used to build the order
  itself and followed `evolvesTo` exactly once: it listed 13 of the 22 and not
  one final evolution among them, while `EVOLVE` was stamping
  `dex[groveheart] = 'owned'` for a row the page could never print.
- People: six cube-built figures at 32×52, 4 facings × 3 frames each, drawn by
  `tools/cubecast.py` — the three player characters, **Rowan**, Coach Maple, and
  `hero_*` at 24×32 as the unstyled fallback. Resolved by `playerSprite()` /
  `coachSprite()` / `rowanSprite()` / `wardenSprite()` in `data/characters.js`.
  Every volume is a box showing three faces at three values (lit top, mid front,
  shaded side); each figure's palette is 57 colours — seven six-step material
  ramps plus TWO edge colours each.
  **The figure has an edge, not an outline.** It used to be 0.30 of the material
  all the way round — nominally hue-shifted, in practice black, and a uniform
  black line is what makes a sprite look like a sticker laid on the scene rather
  than somebody standing in it. It is much lighter now (0.46), so you can still
  read the material's colour in it, and it takes a SIDE: world light is
  upper-left, so the edge facing the light is a rim that catches it (0.72) and
  only the edge facing away is in shade. An outline that is identical all the
  way round describes nothing about where the light is. Dropping the line
  entirely was tried — the figure loses its silhouette against grass, and the
  eyes go with it, because they are drawn in the same colour.
  **Texture is per material and has a DIRECTION** (`TEXTURE` in cubecast.py).
  One speckle over everything is not texture, it is noise: the first pass ran a
  single hash over skin, wool, denim and hair, so a face came out as pitted as a
  jumper. Hair breaks into strands down its length, denim into courses across
  it, cloth into an even scatter, and skin barely at all (8%) because a face is
  not gravel. Cloth is deliberately NOT diagonal — a diagonal hash marches, so
  the break repeats every few diagonals and a jumper comes out wearing stripes.
  On top of the grain sit a few strokes drawn on purpose: hair strands and a
  brow shadow, two creases and a hem on the torso, a seam down the outside of
  each leg, a sole under the shoe trim. Grain shifts the ramp INDEX, never the
  colour, so texture itself costs no palette at all.
  Each facing is AUTHORED. The previous set derived all twelve frames from one
  traced front-facing card by squeezing it horizontally for the profile,
  mirroring that for the other side, and painting the face over in hair for the
  back — so left was right reversed and a turned back was a hidden face. Build
  differs per person (torso half-width 5–8, head half-width 6–7, head top 1–5),
  which is what makes five people readable by outline rather than by colour.
  Rowan no longer resolves to the `hero_man` kit; trail keepers still do
  (`wardens.js` `kit`), which is the next gap.
- Items/module icons 24×24: apple, water, energybar, charm, **knot**, three
  smoothie blends (green/berry/gold, one drawing and three palettes), droplet,
  plate, check (fallback), barbell, moon, still.
- **Tiles and props do not live in `sprites.js` any more.** They are packed
  into `assets/tiles/tile-atlas.png` with a frame table in `data/tileAtlas.js`
  (422 cells) and drawn by `TileImage`, which crops the atlas. Every cell is
  packed with a **2px gutter of its own edge pixels** (`ATLAS_PAD`). A tile is
  drawn by stretching the whole atlas and sliding one cell into a clipping
  window, and the device pixel ratio scales that image again, so the sampler
  blends across the cell boundary and picks up whichever tile is packed beside
  it. Packed edge to edge that landed as a darker line on EVERY tile edge and
  the outdoors read as a grid of squares — the seam was in the packing, not in
  the art, so no amount of work on the materials could reach it. The frame
  table still records the cell's true top-left, so `TILE_CELL` and TileImage's
  arithmetic are unchanged. `PixelArt` emits
  a View per colour run per row — 236 Views for one grass tile, ~28,000 for a
  map — and that was the ceiling that made higher resolution impossible. The
  live page is ~1,350 nodes at 4× the art resolution. `TILE_SCALE = 2`, so a
  16×16 authored tile is 32 px. Going higher is now a file-size question.
- Ground is a FIELD, not a tile: grass, path, water, canopy, walls, roofs, both
  indoor floors, the rug, the kitchen vinyl, the gym's rubber/wood/turf/matting
  are 64×64 textures windowed across a 4×4 tile block by world position, so
  they run continuously and repeat four tiles apart.
- Outdoor ground is SETTLED on the way out (`CALM_FIELDS` in `make_sprites.py`:
  grass 0.40, tree 0.30, path 0.22; water takes a dict that also dims and
  drains it — calm 0.30, gain 0.80, sat 0.92). The traced grass is drawn tuft-to-tuft, so
  detail is uniform and maximal and the eye has nowhere to rest — a wall of
  pixels rather than a field. Every colour's luminance is pulled toward the
  field's own mean, which keeps every shape and takes out the shout. Deleting
  tufts to open bare patches was tried instead; any cell-based thinning puts a
  visible grid back.
- **Water reads as depth, not as a texture.** Open water was drawn as tropical
  shallows: a bright caustic net at full strength over every square inch, the
  same value bank to bank, which reads as a swimming pool. A pond is DEEP in the
  middle and bright only where it runs out at the shore. Dimming and settling
  the `field_water` field supplies the deep middle; the shallow edge was already
  there, in the autotile masks, whose wet margin is drawn BRIGHTER than the
  water (`rim_mul` 1.18). Neither reads as depth alone. The masks composite the
  small `tile_water` tile rather than the field, so they keep their brightness
  while the open water drops away from them.
  The two animation frames are drawn 19 luminance steps apart, so the pond used
  to flash rather than shimmer — the whole surface changing brightness twice a
  second. `field_water_b` carries a higher gain (0.95) to sit level with frame
  A, leaving the caustics to move and the level to hold. Swing: 18.6 → 3.4.
- Scatter — flowers and tall grass — draws OVER the ground, never as its own
  tile. `SCATTER_OVERLAY` in `TileMap.js` maps `,` → `prop_flowers` and `^` →
  `prop_tallgrass`; both codes are floor codes, so the field runs underneath
  unbroken. Tall grass was a tile until it wasn't: an opaque square carrying
  its own plate of ground, stamped onto a fifth of every trail tile. Its
  palette is taken from the field it stands in, picked by luminance rank —
  drawn on the procedural `terra` ramp it came out sage plastic in an olive
  meadow. `^` is cosmetic and walkable; encounters are distance-driven.
- **The sky is bands plus one achromatic veil.** `HorizonSky` paints the trail,
  the challenge stage and the slack above the lane as weighted horizontal bands
  mixed from the scene's own tone. A band is a stripe, though, and eight of them
  read as a gradient tool rather than as air. Two things fix it and neither is
  thirty painted skies. `assets/tiles/sky-veil.png` (generated by
  `emit_sky_veil()`) is white where cloud catches the light, cool dark
  underneath, and an ordered dither everywhere else — no hue at all, so laid
  over any of the thirty tones it takes that tone's colour. It is authored at
  420×168, the width of a phone in points, so one veil pixel lands on two device
  pixels like everything else; at 128 wide it stretched six device pixels per
  veil pixel and the dither came out as a checkerboard over the sky. And
  `SKY_WEIGHTS` is twenty bands rather than eight: the veil's grain is
  deliberately far weaker than an eight-band step, so asking it to hide one only
  made the step look noisy. Fine bands, then grain to finish them.
  `skyBands()` also mixes zenith → sky → haze now. It went straight from zenith
  to haze, so the middle colour every tone declares was dead code and all thirty
  skies were two-point ramps.
- **The stations stand on the floor** (`ground_shadow()` in `make_sprites.py`).
  Nine of the ten gym stations grounded themselves with
  `c.rect(0, 15, 15, 15, 'ink', 0)` — a hard black line across the full sixteen
  pixels of the cell. A treadmill is ten pixels wide, so that is not a shadow,
  it is a stripe painted on the floor beside the machine, and the Hall showed
  nine of them in a row. `ground_shadow()` derives the shadow from what was
  actually drawn: per column, find the lowest inked row and lay two rows under
  THAT, near row darker than far, columns the machine does not occupy left
  clear. It must be called last, since it reads the canvas.
  The buildings got verges and a footing in this pass for the same reason. The
  equipment a player walks into to start a session had never had either.
- **The rower is on the gym ramp.** It was the only one of the five cardio
  machines drawn on `rock` — the stone ramp — while the treadmill, bike,
  climber and elliptical are all on `gymkit`. Painted in rubble beside four
  machines in gym grey and blue, it read as a boulder next to a crate. Its forms
  were the other half: a 5×8 box for the seat is larger than the flywheel
  housing and dominated the silhouette, which is backwards. The housing is the
  mass now, the seat is a saddle on a thin bright rail, and the handle is in
  `accent` like the bike's pedals.
  **Still open:** the ten stations are procedural, not traced. `CLAUDE.md`
  allows that for tiles, items and module icons, and the stations are arguably
  the interface rather than scenery — you walk into a treadmill to start cardio.
  Tracing them needs designed reference plates in `assets/characters/` that do
  not exist, so this pass fixed lighting, grounding and the one machine that did
  not read; it did not raise them to the traced bar.
- **The companion walks with you** (`components/TileMap.js` `Follower`,
  `data/follower.js`). It existed in menus and in battles and nowhere in the
  world you actually walk through, which is a strange absence for the creature
  the game is named after.
  It occupies the tile the player has just LEFT rather than pathing on its own:
  nothing to get stuck on, no chance of it standing where it could not have
  walked, and a creature exactly one step behind is what reads as following.
  Arrival is the case with a real decision in it — on a map change the footprint
  it was standing in is in another building, so it appears rather than walks,
  and `restingSpot()` puts it one tile back along the player's facing. On the
  player's own tile it would render as one sprite drawn over another, which
  reads as a bug rather than as company. Where the space behind is a wall,
  `restingSpot()` checks the other adjacent walkable cells before sharing the
  player's tile. Drawn at **1.15** tiles in the illustrated renderer, the
  companion uses tightly cropped high-resolution art and a shared extent for
  its walking poses. This keeps its face readable without the old indexed
  sprite's empty margins making the follower unnecessarily large.
  Three authored poses alternate its gait; stopping selects the standing pose
  from the same sheet. Horizontal mirroring supports left/right travel. These
  are not four separately authored creature facings; people have their own
  four-direction sets. Current image errors use the new vector emblem; the
  indexed art is retained only as an archival source record.
  `tools/test_follower.mjs` runs the placement rule
  over every walkable tile of all four hand-built maps at all four facings —
  2,224 placements, none inside a wall, none off the map, none further than one
  tile, and never on top of the player where there is room to step back.
- **Traced art owns its palette** (`data/spritePalette.js`). A `palette` prop
  used to win over the sprite's own, unconditionally. That prop exists for
  PROCEDURAL art, where one grid really is recoloured — module icons, stand-ins,
  an outfit swap on a hero kit — and it was never meant for art traced from a
  drawing, which arrives with the colours it was drawn in.
  It has now been the same bug three times: the overworld player as a flat blue
  ghost, every trail keeper in `BattleScreen`, and then **179 of the 190
  creatures**. Bower is drawn on `art_groveheart` — bark brown, olive, a
  tan heart, black eyes — and every screen passed `grove`, a single-hue ramp
  from before the roster was traced. That ramp climbs in luminance for 94% of
  its steps, because that is what a ramp is; the art's own palette climbs for
  67%. So neighbouring indices in the traced art became neighbouring
  brightnesses and the companion rendered flat green in horizontal bands —
  outlines and colour, no creature.
  The first two were fixed at the call sites that caused them, which is exactly
  why the third survived. The rule lives in one place now: a palette whose name
  begins `art_` came off a drawing and cannot be overridden.
  `tools/test_palette.mjs` checks it over the whole roster. `creature.palette`
  still disagrees with the art for 179 of them and no longer matters.
- **Sprites snap to whole device pixels, and drop resolution when they must**
  (`data/spriteLod.js`). `PixelArt` draws one View per run of pixels at
  `size / cols` points. Creature grids are 96 rows and the screens asked for 44
  points — **0.92 device pixels per sprite pixel** — so the layout had to snap
  sub-pixel boxes and neighbouring runs merged into each other. The player's own
  grid is 32×52 drawn at 48 points, which is 1.85, and that is precisely why the
  player looked right standing next to a companion that did not.
  Two halves are needed and neither works alone. `lodGrid` averages each 2×2
  block and re-quantises to the sprite's own palette, so a downsample carries
  the detail it drops instead of discarding three pixels in four; below
  **1.5** device pixels per sprite pixel it halves, never past 24 rows. Then
  `PixelSprite` rounds a sprite pixel to a whole number of device pixels — 48
  rows at 44 points is 1.83 per row, and a row cannot be 1.83 pixels tall, so
  the layout gave some rows two and some one and the creature came out in
  horizontal stripes. Fixing the density without the snapping only trades a blob
  for a barcode.
  In the indexed-art pass, companion sizes went up to match: the strip draws at **72**,
  while roster and trail portraits used 96 and 92. The illustrated
  renderer now sizes its trail party responsively and uses a 1.15-tile
  overworld follower with tight source crops. The indexed density rule remains
  covered by the historical-art tests: a face occupies about ten of its 96
  rows, and at 44 points that is twenty device pixels. It no longer describes
  an active image-loading fallback.
- **Creatures breathe, in two drawn frames** (`data/idleFrame.js`). All 194
  creature sprites were a single plate, and `PixelSprite` translated it three
  pixels on a loop and called that an idle. That slides a rigid card: the
  silhouette never changes, so nothing about the creature moves. The player
  character had twelve authored frames after the cube-cast pass; the animal the
  game is about had none.
  The second frame is a SQUASH, which is what a two-frame creature idle has
  always been — the body compresses, the head rides down with it, the feet stay
  planted. It happens in the pixel grid, which is the point: a `scaleY` moves
  the contact point and resamples the art off its own grid, while deleting a row
  re-forms the silhouette with every pixel still on a pixel.
  The row comes out of the band **55%–86%** down the subject, never the middle,
  because a front-facing companion's face sits there and compressing it warps
  the expression the design is carrying. Within that band it takes the row that
  already differs least from the row above it, so the deletion reads as
  compression rather than as lost detail.
  It is DERIVED, not authored: 194 more 96×96 grids would have added ~1.8MB to
  a `sprites.js` already at 2.8MB to encode a one-row difference. It is a few
  thousand character comparisons per creature, once, cached for the session.
  The amount scales with the RENDER size, not the grid (`squashRows`, targeting
  **0.75pt** of travel, capped at 3): a 96-row creature at size 110 gets 1.15
  points per row and one row is a visible breath, but the same creature at 44 in
  the status strip gets 0.46 and one row is under a device pixel — present and
  invisible. Same lesson as the sky veil, authored at display width.
  One timer drives both halves. An `Animated.loop` for the movement plus a
  separate interval for the frame is two clocks, and two clocks drift until the
  squash lands while the sprite is rising.
  What it deliberately does not attempt: blinks, ear flicks, tail sway. Those
  need to know where an eye IS, and a wrong guess puts a blink on a kneecap.
  Objects are excluded by NAME, not by size — `item_knot` is a full 96×96
  painted plate, the exact dimensions of a creature, and a Kinship Knot does not
  inhale. `tools/test_idle.mjs` runs the whole roster: feet planted, shorter
  never taller, seam between 50% and 92%, dimensions kept, registry unmutated.
- **The world runs on the device clock** (`data/daylight.js`, `state/useDaylight.js`).
  `phaseAt(date)` maps the local hour to one of **five phases** — night (21–03),
  dawn (04–06), golden hour (07 and 17–18), day (08–16), dusk (19–20) — and
  `daylightTone(tone, phase)` returns that biome's sky as it looks then.
  It is a TRANSFORM OVER a tone, not another entry in `SCENE_TONES`, because
  those thirty entries are PLACES: giving the lane a "dusk" tone would not make
  it evening, it would make it somewhere else. As a transform it reaches all
  twenty-eight trails and the challenge stage without a line of per-map work.
  Noon is an exact identity, so the authored tones are what you see by day.
  Each phase moves zenith, sky and haze by its OWN amount toward its OWN target
  rather than applying one multiply: at dawn and dusk the sun is on the horizon,
  so the haze warms hard while the zenith goes *darker*, and that opposition is
  what reads as low sun. Warm all three equally and you get orange fog. At night
  colour drains before light does — `desaturate()` runs before the darkening —
  because a desaturated blue dark reads as night while an equally dark but still
  vivid green reads as a bug.
  The GROUND is baked atlas PNGs and no tone maths reaches it, so each phase
  also carries one translucent plate (`VEILS`) drawn over the tiles: without it
  a midnight sky sits over noon-bright grass, which reads as broken rather than
  as late. Opacity runs 0 (day) to **0.52** (night).
  **Night has a deliberate floor.** This is a game played while walking outside
  at 9pm, so night dims the air hard and the ground much less — the darkness is
  carried by the sky, which has nothing in it to read, while the tiles being
  navigated stay legible. Interiors take no phase at all: a kitchen is lit by
  its own lamps and looks like a kitchen at any hour.
  `tools/test_daylight.mjs` holds the invariants — noon identity, the zenith
  ordering night < dusk < dawn < day, every phase visibly not-noon somewhere,
  golden hour landing on the horizon rather than overhead, and every one of the
  thirty biomes keeping a distinct sky at night.
- Interiors are lit by ONE image — `assets/tiles/room-light.png`, stretched over
  the whole map by `TileMap`: open in the middle, sitting back at the edges.
  There used to be a second, per-field layer: `light_pool()` baked a ceiling
  fixture's pool into each floor field, radial, bright at the field's centre and
  dropping below zero at its corners. The idea followed from the field system —
  a field is exactly one fixture cell across, so pools land every four tiles for
  free — but a gradient baked per field cannot cross a field boundary. Tiled, it
  gave every 4×4 block its own bright middle and dark rim, and that grid of
  chunks was most of what made the floors read as blocky. Removed from all seven
  indoor fields. A periodic falloff tiles seamlessly and was tried: it trades
  the grid for soft blobs that read as dirt.
- Autotile masks are EDGE OVERLAYS, not whole tiles. There are only sixteen per
  material — one per arrangement of same-material neighbours — so drawing one
  per square stamped the identical sprite across the middle of every path and
  pond: the material's own texture repeating once per tile, which reads as a
  grid of squares however well the seams between them are hidden. `blended_tile`
  punches the interior out, and `TileMap` lays the continuous FIELD down first
  and the mask on top. The middle of a path is the field running unbroken; only
  its edge is autotiled, and an edge is the one place a repeat cannot show,
  because its shape changes tile to tile anyway.
- A building gets its form from its own SHAPE, not from extra codes in the map.
  Four overlays land on neighbour tests: `prop_ridge` on a roof with no roof
  above, `prop_eave` on a wall with a roof above, `prop_verge_l`/`_r` on a roof
  with no roof beside it, and `prop_footing` on a wall with no building below.
  Before the verges the shingle field ran to the tile boundary and grass began,
  so a building read as a rectangle cut out with scissors. The two verges are
  deliberately NOT the same board — world light is upper-left, so the left one
  catches it and the right one is the shaded side; drawing both lit closes a
  bright line around all four edges and the roof comes out as a framed picture.
  The footing is two rows, not four: a facade here is one tile tall, so a proper
  base course covers a quarter of it and swallows the doors and windows.
- Multi-tile furniture autotiles (`RUN_PROPS`): a two-tile sofa was two sofas
  with four arms. `_l`/`_m`/`_r` are picked from a prop's own neighbours, the
  same way a path picks its edge.

### 8.4 Current field artwork

See the [art kit](ART_KIT.md) for the checked inventory, crop tables and
replacement procedure. The indexed tile and character inventory above
describes the earlier implementation. See Git revision `60836bc` for the
retired images and their original conversion notes.

## 9. UI components (32)

`src/components/index.js` contains 32 export declarations, the shared registry
count checked by `check_docs.py`. Some declarations also expose helpers;
specialised components can be imported directly by their consumers.

The current interface retains readable shared controls beside the detailed
pixel-art world selected in the accepted rebuild brief:
ink-blue and teal chrome, pale surfaces, gold accents, rounded panels, clear
keylines, and compact shadows. `Window`, `PixelButton`, `FieldCard`,
`TrailAction`, and `ObjectiveRibbon` share this system while retaining their
existing call sites and actions. Controls keep the 44px minimum touch target,
keyboard focus feedback, and reduced-motion behavior.

`PixelText` uses readable system body text and a rounded display stack from
`src/theme/typography.js`: tiny/small/body are 12/14/16px, and headings use the
display face. Surface context chooses suitable text colors on pale and dark
panels. `InterfaceGlyph` supplies code-native navigation symbols; `GameIcon`
and the handheld icon registry supply items, charms, tokens, badges, and
module illustrations. `Menu` and `DialogueBox` retain selection, sound,
typewriter, and tap-to-complete behavior within the shared styling.

`PixelSprite` renders the current human and companion atlases. A missing image
shows a quiet new vector emblem; undiscovered creatures use silhouette tint.
The unused `PixelArt` barrel export was removed. Older indexed artwork and
source portraits remain archival records, with no runtime fallback path.
`test_runtime_art.mjs` guards the reachable raster graph; see
[ILLUSTRATED_ART.md](ILLUSTRATED_ART.md) for approved asset sets and provenance.

`BarFill`, `HPBar`, `ProgressBar`, `StatusPlate`, and `CompanionStatus` share
readable meters and labels. Battle status plates show name, level, and HP,
with an experience strip on the player's plate. `BattleStage`, `Platform`,
and `HorizonSky` use current pixel scene art and native sky elements; measured card
heights constrain nearby/distant actor placement and attack travel.
`BattleTransition` and `GrowthCeremony` retain their feedback, with evolution
held at `motion.ceremony` and a reduced-motion text path.

`WorldScreen` frames walkable places, their HUD, navigation, and movement
controls. Its default indoor view includes the full room and artwork overhang.
Sunkist Lane opens with a broad playable view that follows the player near the
edges. Its Places list offers the full town map and walks the player to a
selected destination's entrance or interaction point. The optional closer
view shares camera bounds and pointer geometry. `TileMap` and the
illustrated world renderer use `worldFrame.js` for natural prop proportions,
grounded bases, full artwork bounds, and continuous cutaway walls, retaining
authored collision and interaction maps. `test_world_frame.mjs` guards those
relationships; `test_trail_landscape.mjs` guards the connected moving scenery.
Main rooms were visually checked at 390px phone width for complete framing and
natural prop sizing. Final browser review also covered forest/coast trails,
320 × 568 and 740 × 320 trail/encounter views, and a confirmed practice attack;
all 13 automated battle-layout cases passed. `DualPane`, `Screen`,
`Dpad`, `Joystick`, and `MoveControl` provide responsive layout and controls.
`CardioConsole` (§5.7), cardio history/summary, gym check-in lists, and
`BodyMap3D` retain their functions in the current theme; the anatomy and
activity rules are unchanged.

## 10. Coach

1. **Local brain** (`coach/local.js`) — answers factual questions from the
   save (rest/PRs/what-to-train/progress/water/sleep/food/streaks/plans/
   weight-to-add/steps). Runs FIRST even when a server exists: the save knows
   your bench PR, an LLM would guess. Says "no data" when there's no data.
2. **Pre-send guardrail** (`coach/guardrail.js`) — domain keyword allowlist,
   greeting/short-message pass, jailbreak regex → in-character refusals.
3. **Server proxy** (`server/`, optional) — Express + @anthropic-ai/sdk,
   default model `claude-opus-5` (COACH_MODEL to override), key in env, 1024
   max tokens. Domain-locked jailbreak-resistant system prompt; the player's
   activity brief (`coach/context.js`, incl. `neglectedMuscles` over 14 days)
   is fenced as DATA, capped at 2000 chars, `<` stripped. Client reads
   `EXPO_PUBLIC_COACH_API_URL`; unset = local-only, and the UI says answers
   come from your log (never shows an env-var error to players).

## 11. Audio

`tools/make_audio.py` synthesizes all 21 WAVs (square/triangle/noise, ~8-bit
idiom): blip, cursor, confirm, cancel, encounter, hit, lowhp, victory,
levelup, evolve, item, heal, milestone, catch, noticeboard, board_tab,
board_update, friend_request, friend_accept + bgm_town / bgm_battle loops.
`audio/sfx.js` wraps expo-av; every call degrades silently (web autoplay,
early calls). BGM switching lives in Router via TOWN_BGM.

## 12. Save format — `companionquest:save:v1` key, `version: 14`

An interrupted live cardio console is not part of the completed save schema.
It uses `companionquest:cardio-draft:v1` and always restores paused; see §5.6a.

```js
{ version: 14, started, goalId,                    // 'muscle'|'lean'|'root'
  playerOutfit, playerGender,                     // one-time, v6
  party: [{ id, baseId, xp, bond, evo, hp,
            charm }],                             // ≤6; charm = worn Trail
                                                  // Charm id or absent (§6.1)
  activeIndex,
  credits,                                        // Quest Credits, v7
  stats: { totalSteps, distanceMi, cyclingMi, ridesDone,
           routeMi, xpCarry, creditCarry,
           milestonesReached, battlesWon, battlesLost, caught, workoutsDone,
           itemsCollected, habitLogs, habitGoalsHit, daysActive, streak,
           cardioMinutes, cardioSessionsDone,     // v13 gym-cardio lifetime
           cardioCreditsEarned, treadmillMi,      // counters, per machine
           rowerStrokes, stairFloors, ellipticalStrides,
           rowerMeters,                           // v14: lifetime metres and
           machineSessions: { [machineId]: n },   // lifetime sessions per
                                                  // machine, so the Phone's
                                                  // by-machine panel is all
                                                  // lifetime — it used to
                                                  // count sessions out of the
                                                  // bounded 120-row log

           sets, reps, holdSec,                   // real exercise done
           exercises: { [exerciseId|'workout:<id>']: amount } },
  bag: { itemId: count }, dex: { creatureId: 'owned'|'seen' },
  quests: { active: [{ questId, startedDay,
                       base }],                   // stat snapshot at acceptance
            completed: [{ questId, day }],
            tokens: { tokenId: count },           // the Token Case
            refundApplied },                      // v12 one-time refund flag
  cardioSessions: [{ id, station, startedAt,      // gym cardio history only,
                     endedAt, activeSeconds,      // last 120. v13 unified the
                     inactiveSeconds,             // record across all five
                     pausedSeconds, miles, steps, // machines. Only
                     strokes, floors, strides,    // activeSeconds is paid;
                     level, cadence, machineMiles,// inactive is running-but-
                     machineMeters, kcal,         // still, paused is stopped.
                     creditsAwarded, source,      // `source` says whether a
                     completion }],               // figure was sensed, GPS'd,
                                                  // timed or typed by hand.
  gymCheckIns: [{ day: 'YYYY-MM-DD',              // reception attendance:
                  checkedAt }],                   // first arrival per day (v12)
  modules: { [id]: { date, count, entries, goalHit, streak, bestStreak,
                     lastGoalDate, goalDays, totalCount, totalLogs,
                     paid?, goalCredit?, bonusPaid?,        // replaces-modules
                     plans?, log?, records?, bests? } },    // forge-owned
  history: { 'YYYY-MM-DD': { xp, bond, distanceMi, cyclingMi, rides,
             battles, workouts, sessions, habitLogs, goalsMet,
             restDays→rested, load } },
  settings: { muted, bgmMuted, units, control, bodyWeightLb },
                                                  // units 'lb'|'kg' (a LABEL
                                                  // for the Forge); control
                                                  // 'stick'|'dpad';
                                                  // bodyWeightLb always POUNDS
  meta: { createdAt, lastPlayedDate,
          coachIntroDone, sparDone,               // gym tour seen; contest lost
          homeTourStep, homeTourDone,             // kitchen→desk→bed homework
          townTourDone,                           // Rowan's outdoor lesson
          mapleSessionDone },                     // guided first session +
                                                  // starter pack claimed (set
                                                  // ONLY by CLAIM_STARTER_PACK)
  trails: { activeId, progress: { [routeId]: { miles, reps, pin } } } }  // v9
```

Migrations, all in HYDRATE — and every one of them refuses to invent history:

| to | what changes |
|---|---|
| v1→2 | single `companion` → `party` |
| v2→3 | zeroed module buckets for every registered module; UTC day-keys → local |
| v3→4 | `history` starts recording from the upgrade; there is no honest way to reconstruct days nobody logged |
| v4→5 | `evo: 0` on members — starting at zero is the honest choice, since the app was not recording the work that would have earned them |
| v5→6 | `playerOutfit` / `playerGender`; null defaults keep older saves in setup |
| v6→7 | `credits: 0` — NOT back-paid for miles the app was not minting on |
| v7→8 | `bag.token` → `bag.knot`, carried across rather than voided: somebody's count is somebody's earned work |
| v8→9 | `trails` — Maple Trail at zero miles/reps, no pins. Older miles are not back-credited: they were not trail-tagged, and gym miles must never fill a trail quota |
| v9→10 | D-Pad becomes the default; a stored `stick` from before the choice existed migrates once |
| v10→11 | `cyclingMi` / `ridesDone` default to zero, preserving all existing lifetime distance without inventing old bicycle history |
| v12→13 | the five-machine cardio floor: legacy cardio rows carried forward through the unified normalizer (measurements kept, `creditsAwarded: 0` — duration pay starts at v13 and is never retroactive, and no interrupted session can become a rewarded one), new per-machine lifetime counters start at zero, and the whole migration is idempotent |
| v11→12 | quests became free: priced-era purchases refunded at their exact historical prices exactly once (`quests.refundApplied`); `quests.checkIns` day strings become timestamped `gymCheckIns` (synthesized noon — the old record never held the real time); `cardioSessions` starts empty |
| v13→14 | `machineSessions` and `rowerMeters` become lifetime counters. Unlike every migration above, these ARE seeded from existing data — once, from the retained 120-row log, because those are the exact figures the Phone was already displaying and an upgrade that reset them to zero would look like lost history. Version-gated: running the seed twice would double-count every session still in the log |

Plus, every load: goal ids translated, `rollAllModules` day roll, and a
`MODULE_RESET_DAY` self-heal from the Habits screens so a session left open past
midnight starts the new day clean.

`maps.js` also asserts its own grids at import — every map's grid must match the
cols and rows it claims. Added after a bulk edit spliced an entire map out of
the file between two anchors and nothing noticed until a door threw at runtime.

## 13. Developer handoff: decisions, questions and missing specifications

The sections above describe what the current code does. They do **not** by
themselves define a shippable product. A developer taking over the project
would still need the questions below answered. Never infer an answer from an
empty field or from a platform happening to work in Expo Go.

Status labels:

- **CURRENT** — observable in the repository now.
- **DECIDED** — a product rule that implementation must preserve.
- **OPEN** — the owner must choose; this document must be updated when they do.
- **GATE** — must be proven before the affected release can be called ready.

### 13.1 Product and release contract

| developer question | status / present answer |
|---|---|
| Who is the intended player and minimum age? | **OPEN.** The copy speaks to adults, but no age floor, child-safety position or account policy is defined. |
| What is the primary product: Android app, iOS app or web demo? | **OPEN.** Web deploys automatically; Android/iOS are configured but no native production build has been accepted. Sensor-dependent claims must not be based on web. |
| What exactly is the MVP? | **OPEN.** The repository contains a broad playable vertical slice, but there is no signed-off feature boundary or release acceptance checklist. |
| What devices and OS versions are supported? | **OPEN.** Portrait is forced and tablets are allowed; minimum Android/iOS versions, screen sizes, low-end device floor and tablet UX are unspecified. |
| Is the game free, paid, ad-supported or subscription-based? | **OPEN.** No monetization or entitlement code exists. |
| Is an account required? Is there cloud sync or multi-device play? | **CURRENT: no.** One local save, no auth, no cloud backup, no export/import. Whether this is permanent is **OPEN**. |
| What is the content target at launch? | **OPEN.** Current roster is 54 companion forms across 18 families plus 16 obstacles; roadmap expansion is aspiration, not a launch commitment. |
| What is the expected play cadence and session length? | **OPEN.** Daily modules and route pacing imply daily play, but retention, encounter-rate and time-to-evolution targets are not specified or validated. |
| Are notifications/reminders part of the product? | **CURRENT: no.** Desired reminders, quiet hours, consent and notification copy are **OPEN**. |
| What does “done” mean for a feature? | **DECIDED below in §13.7.** Code that merely renders in web is not sufficient for sensor, persistence, camera, GL or audio work. |

Until those choices are made, describe the project as a **development build
with a public web demo**, not as a production fitness app.

### 13.2 Platform, lifecycle and failure behavior

| developer question | status / present answer |
|---|---|
| Must steps count while the screen is locked and the app is backgrounded? | **DECIDED by the vision: yes for the production mobile experience. GATE:** prove it in an EAS build on physical Android and iOS devices. The accelerometer fallback is foreground-only and is not a release substitute. |
| What happens after permission denial? | **CURRENT:** GPS returns an inline error; pedometer diagnostics expose status; camera behavior is screen-owned. **OPEN:** retry/settings affordance and standardized denial copy. |
| What happens if a GPS run is interrupted, the app backgrounds or the OS kills it? | **OPEN.** No resume/reconciliation contract or partial-run record is specified. |
| What happens if the app closes during a battle or Forge session? | **OPEN.** Navigation/session state is in memory; only reducer state persists. Define checkpoint, abandon or resume behavior. |
| What happens when storage is full or a save is corrupt? | **CURRENT:** storage errors are swallowed; corrupt JSON loads as no save. **GATE:** preserve the bad payload for diagnosis, show recovery choices and never silently look like a new game. |
| Can time-zone or device-clock changes mint rewards or break streaks? | **PARTIAL.** Local date keys and migrations exist. Clock rollback, large timezone jumps and deliberate clock changes need tests and an explicit policy. |
| Does core play work offline? | **CURRENT: mostly yes.** Game systems and factual coach answers are local; live coach replies require the proxy. **OPEN:** offline status UI and reconnect/retry behavior. |
| What is the battery/data budget? | **OPEN.** Accelerometer requests 50 Hz and GPS high accuracy. No measured drain, thermal or network budget exists. |
| What are acceptable load time, frame rate and memory targets? | **OPEN.** Define budgets for low-end mobile, 3D fallback, large saves and generated sprite rendering. |

### 13.3 Data, privacy, safety and service operations

The app handles activity, workouts, sleep, diet, hydration, location during
runs, camera access for a local mirror, and optional coach messages. Even
without accounts, that is sensitive wellness data.

| developer question | status / present answer |
|---|---|
| What leaves the device? | **CURRENT:** GPS coordinates are used transiently and not saved; camera frames are not recorded or uploaded; the configured coach proxy receives chat history plus a capped activity brief. |
| Where is data stored and for how long? | **CURRENT:** one AsyncStorage JSON blob; history keeps 60 days; Forge keeps 120 sessions. **OPEN:** coach-server logs/retention and hosting-provider retention. |
| How does a player delete or export data? | **CURRENT:** Options can erase the local save. **MISSING:** export, backup, server-side deletion path, privacy notice and confirmation of what erase does not delete. |
| Is analytics or crash reporting collected? | **CURRENT: none.** If added, define events, consent, retention, redaction and a “never collect raw wellness/chat/location data” rule first. |
| What fitness and medical safety language is required? | **OPEN.** The coach refers injuries out and recovery only advises, but onboarding has no documented readiness warning, emergency disclaimer or age-specific policy. |
| Is exercise completion verified? | **DECIDED:** honour system; Form Check is a mirror, not pose analysis. **OPEN:** abuse/anti-cheat expectations for leaderboards or monetized rewards if either is ever added. |
| How is the coach service protected? | **MISSING:** production deployment, authentication/app attestation, rate limits, request-size limits, abuse controls, cost ceiling, observability, incident response and model deprecation policy. |
| What is the AI fallback contract? | **CURRENT:** local factual brain runs first; remote failure returns friendly copy. **OPEN:** whether generative chat is launch-critical and which responses must remain fully local. |
| Can external/generated art be shipped commercially? | **OPEN/GATE:** keep source and rights/provenance records for every reference image. “Original-looking” is not a licensing record. |

Before any public native release, add a plain-language privacy policy that
matches the code and app-store privacy disclosures. A developer must not add
telemetry, uploads or new permissions without updating this section.

### 13.4 Accessibility and presentation requirements

The DS-era look is a style goal, not permission to exclude players.

**Missing acceptance criteria:**

- Screen-reader labels, reading order and focus behavior for every actionable
  control.
- Minimum touch targets and non-D-pad alternatives for all navigation.
- Contrast checks for text, status bars and silhouettes; never encode state by
  color alone.
- A readable-text option: the pixel font at tiny sizes is not an accessibility
  strategy.
- Reduced-motion behavior for bobbing, wipes, screen shake, flashes and the
  evolution strobe. Photosensitive users need a non-flashing path.
- Captions/text equivalents for audio cues and independent SFX/BGM control
  (the two mute toggles already exist).
- Dynamic layout checks for small phones, tall phones, tablets and browser
  zoom. Portrait-only is current policy, not proof that every portrait viewport
  works.
- Localization policy. All copy is currently English and many layouts assume
  short strings.

**GATE:** keyboard/web, touch/mobile and screen-reader smoke passes must join
the release checklist before “accessible” appears in product copy.

### 13.5 Engineering quality, CI and observability

**CURRENT:** `package.json` has start scripts only. There is no test runner,
lint script, type checker, unit/integration/E2E suite, coverage target or PR
build. The only GitHub Action exports and deploys web after a push to `main`.
Storage and audio intentionally swallow errors, so field failures can be
invisible.

A production handoff needs:

1. A required CI workflow that runs a clean install, static checks, tests,
   Android export and web export before merge. Deployment must depend on those
   checks rather than being the first place a broken build is discovered.
2. Unit tests for leveling, evolution, rewards, daily rollover, streaks,
   recovery, catch probability, Forge analysis/records and every save
   migration. These are deterministic and should be the first test layer.
3. Reducer integration tests proving displayed rewards equal granted rewards,
   caps cannot be replayed, active-companion attribution is correct and old
   saves hydrate without data loss.
4. Device tests for permissions, pedometer/accelerometer priority, background
   counting, GPS double-count prevention, camera, audio interruption, GL
   fallback, app kill/resume and low-storage failures.
5. A deterministic content validator: permanent IDs unique, references resolve,
   every creature has a sprite/palette, every movement has valid muscles, every
   route/item/module key exists and generated outputs are up to date.
6. Error reporting that distinguishes expected capability fallback from actual
   failure. Never include chat text, coordinates, exercise transcripts or
   wellness values in logs by default.
7. A supported Node/npm/Python toolchain file and reproducible generator
   dependencies. “It ran on one machine” is not an asset pipeline contract.

### 13.6 Balance and content-authoring questions

The formulas are documented, but the intended player experience is not yet
measured. Before large content expansion, define and simulate:

- Time/effort to first encounter, first catch, level 5 evolution and level 14
  evolution for each goal and for low/median/high-activity players.
- Expected Kinship Knot income (milestone pickups + the bar at 25 credit)
  versus befriending attempts, including full-party behaviour.
- Whether the Quest Credits rates in §5.6 are right: 10/mile is the anchor and
  everything else is priced against it, but nobody has played a week on them.
- Battle length and exercise volume by level, fitness ability and move type;
  accessible substitutions for players who cannot perform a prescribed move.
- Recovery warning frequency and whether battle/workout load values map to
  plausible real sessions.
- Daily reward ceilings across walking, presets, Forge, PRs and habits, plus
  clock-change/replay abuse cases.
- Content authoring rules: permanent IDs, migration requirements for renamed or
  removed content, text limits, palette/sprite validation and rights metadata.
- A save-safe deprecation policy. Once an ID ships in a save, deleting or
  reusing it without a migration is forbidden.

### 13.7 Definition of done

A change is done only when all applicable items are true:

1. Behavior, visible reward numbers and this bible agree in the same commit.
2. Deterministic logic has tests; a bug fix includes a regression test when the
   test harness can express it.
3. Save-shape or permanent-ID changes include a versioned migration tested from
   every supported prior version.
4. Sensor/camera/audio/GL/lifecycle changes are verified on an affected physical
   device, not only web or a simulator.
5. Generated assets are regenerated from their source; generated files are
   never hand-edited and the validator passes.
6. Permission, offline, denial, timeout and recovery states have player-facing
   behavior.
7. Accessibility is checked for changed controls and motion.
8. The handoff states what was tested, on which platform/device, and any
   remaining risk. No silent “works on my machine” release.

## 14. Known gaps & debt (the honest list)

### Release blockers / decisions

1. **No agreed product/release contract** — audience, primary platform, MVP
   boundary, supported devices, business model and launch content are open
   (§13.1).
2. **(partly closed) Automated quality gate.** `npm test` runs lint, both
   doc/art checkers and every node suite; `.github/workflows` runs the
   checkers on each PR. Still missing: typecheck, a migration suite across
   all save versions, and content validation beyond the art and doc gates.
3. **Background step counting is unproven in a standalone app** — accelerometer
   fallback works only in the foreground. EAS physical-device proof is a gate.
4. **Save failure shows a red banner** (`saveError` on GameProvider / Router).
   Corrupt-save recovery, backup/export and cloud remain open.
5. **Accessibility is partly specified.** Reduced motion is honoured now
   (`state/useReducedMotion.js`, one copy of the question, checked by
   `tools/test_motion.mjs`): the two flashes are REMOVED rather than
   shortened under it — `BattleTransition`'s four full-screen white flashes
   at 70ms each, about seven a second against a published threshold of
   three, and `PixelSprite`'s per-hit white overlay on a screen where you
   are hit repeatedly. A hit still reads, as an opacity dip. Large travel
   (lunges, the battle entrance, the idle breath) stops too.
   Still open: tiny pixel text, focus order and labels, touch targets, and
   whether audio needs the same treatment.
6. **Privacy/safety/service operations are undocumented** — no privacy policy,
   coach retention/deletion contract, production rate limits or release safety
   language.
7. **Lifecycle behavior is undefined** for interrupted GPS runs/rides, battles and
   Forge sessions.
8. **No performance/battery/device budgets or compatibility matrix.**

### Product/content debt

9. **(closed) Every creature is traced.** All 190, obstacles included — the
   entry claiming six procedural obstacles was stale. `tools/test_palette.mjs`
   now fails if a companion is added on a procedural ramp, and enforces that
   traced art keeps its own palette: 179 of the 190 were being decoded
   against a single-hue ramp and rendered flat and banded.
10. `state/usePedometer.js` is gone (deleted in Phase 14).
11. **(closed) Evolution ceremony.** `GrowthCeremony` replaced the 120ms
    strobe with a single held beat and names both forms in text under reduced
    motion. This entry described the code it replaced.
12. No per-movement progression charts despite weight-aware PR data.
13. Train (presets) vs Forge (builder) naming still confuses (user-reported).
14. (closed) `dusk` battle tone deleted — no caller, no trail used it.
15. Scratchpad walkthrough artifact drifts from the app (preview-only).
16. The Coach proxy is undeployed; generative chat is unavailable in production.
17. Full Circle (6) is a CATCH no-op: Knot stays, fight stays, Index unchanged.
18. Balance targets and simulations in §13.6 do not exist.
19. Art-reference provenance is not tracked as release metadata.

## 15. Roadmap (risk-first recommendation; owner approval pending)

1. Lock §13.1: audience, primary platform, MVP boundary, supported devices and
   launch content. Turn the answers into a release checklist.
2. Add deterministic tests, save-migration fixtures, content validation and
   required CI before expanding systems.
3. Produce EAS development builds and prove permissions, pocket/background step
   counting, GPS non-duplication, kill/resume and save survival on physical
   Android and iOS devices (PHONE_TEST.md).
4. Define corrupt-save recovery, interruption behavior and the local-only versus
   cloud-sync decision.
5. Complete accessibility, privacy/safety and performance gates; deploy and
   harden the Coach only if generative chat is in the MVP.
6. Run balance simulations and a small real-player test; tune time-to-encounter,
   catch economy, exercise volume and evolution pacing.
7. Trace the wild/obstacle creatures; add a reduced-motion evolution ceremony.
8. Add progression charts from PR/weight history.
9. Expand past 18 companion families only after the content validator,
   rights/provenance record and balance targets exist.
10. Then consider per-exercise battle animation, a richer obstacle roster and
    town growth.

---
*Audited against the current codebase. Sections marked OPEN are deliberately
unresolved; update them when the owner decides rather than letting code make the
decision accidentally.*
