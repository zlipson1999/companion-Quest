# Companion Quest

Current source revision: [V28 · Town streets and direct trailheads](#v28--town-streets-and-direct-trailheads).
[Continuation](CONTINUATION.md) records the recovered baseline, implementation
files and validation status for the next session.

## 00   The first five minutes

Take the west path to the pond at noon. Look for a baker with an extra roll, a gardener looking for a lost companion and a pair of familiar faces from the gym. Come back after dark. The picnic has packed up. Something small is moving along the bank.

### Play the town first

Choose **Free exploration** on a fresh title screen. If you already have a Sunkist save, choose **Continue** to keep it. Starting a different chapter replaces that local practice slot after confirmation. The full opening starts with **Play from the beginning**. To see the turning point first, choose **Battle Rowan**.

Tap the clock and try Noon, 6 pm and Midnight. Speak to the neighbors at each stop. Help Beck repair the bridge, then walk across the water to see what your work changed. The first chapter gives the routes and chapter 11 covers the rewards.

### The game we are building

A place worth returning to. A partner who knows you. Training that means something in the next battle. The player should recognize a street by its landmarks, a companion by its habits and an old rival by the way he treats people after a loss.

This book pairs the design with playable routes, implementation notes and release checks. Sunkist Lane runs a local practice journey. A future production milestone needs its own acceptance pass, even where the current game already has a playable first version.

## 01   Sunkist Lane

At noon Beck and Nia lay a checked picnic blanket beside the pond. He has packed an extra roll. Ask Rowan who gets it and he points you toward Shale. A detail like that gives a player a reason to stop on a familiar street.

### A day on the lane

In the opening story the first gym defeat leads to bed, a guided walk through both floors and Rowan spotting the player from his bench. Let him point out the trail gate and walk into Garden Cottage with Shale. Follow them through the door if you like. The first moments on the local clock give them time to arrive. Free exploration begins with the town already active.

Tap the location at the top of the screen or choose **Around town → News → Open almanac**. Pick an hour and return to the world. Choose **Local** to follow the phone clock again. The weather and season can also be changed. Shopping, training and daily rewards keep the real local date.

| Hour | What to look for |
| --- | --- |
| 6 am | Rowan and Shale jog around the pond. Beck starts work along the north bank. |
| 9 am | Maple opens the gym. Rowan and Shale check the cardio deck. Finch trades near the gym. |
| Noon | The neighbors picnic west of the main road. Drip plays on the lawn. A rescued Button joins in. |
| 3 pm | Nia tends the mint near the garden. Rowan and Shale stop to help. Finch sorts letters. |
| 6 pm | Nia, Beck and Rowan practice friendly rounds in the gym courtyard. The wagon shuts. |
| 9 pm | Neighbors head indoors. Rowan reads to Shale at Garden Cottage. Once settled, Oren and Kit are at Mill House. |
| Midnight | The market stays closed. A wandering Glim lights the pond bank. |

### Follow the lanterns south

After Rowan’s tour, look for the fork below Garden Cottage. West leads to the red roof and fiddle over the Mill House door. Follow the lanterns around the hill to the stone arch. Mara and Pax let you enter. The daylight ahead frames a bend in a forest path. Iris and Sol guard the passage into Glimmerdeep. The trail now leads to Alder Reach.

### A familiar face

Tap a resident to approach, or stand beside them and use the talk action. A greeting can pass without interrupting movement. Rowan and Shale share one route across the lane, gym and cottage. Between commitments they make a longer circuit. Rowan has no locator. His second line remembers a rematch, a companion’s growth, a new Keeper pin or a shared camp in that order. The first meeting without a pending milestone brings a hiking invitation. Show one passing remark at a time. Fade a canopy that would hide the player’s face.

**Around town → People** gives each neighbor a trade, a home and a conversation count. Each reacts in their own words to a new companion form and Keeper win. Nia and Beck swap garden produce for bread. Finch carries Oren’s letters. Kit plays the fiddles her father makes. Enter Mill House and Garden Cottage on the original lane. After the tour, take the east road to the Potting Shed, Beck’s Workshop, Finch’s Wagon and League Hall. The back counter carries the window box story. The right side opens gardening, furnishings, the post or the League record.

### Implementation and acceptance

`src/data/rowanRounds.js` and `src/data/neighbours.js` define floor paths. `useRowanRounds` and `useNeighbours` handle pauses, approaches and yielding. When the hour changes during a visit, residents follow walkable tiles toward the new circuit or the door. A short memory bridges the time spent in the almanac. A long absence starts with the current schedule. Quest Fitness remains usable overnight. Save progress lives in `meta.lane`, separate from momentary movement.

`tools/test_lane_life.mjs` checks all 24 hours against walkability, door triggers and conflicting patrols. `tools/test_world_navigation_lifecycle.mjs` exercises the opening, a full Rowan circuit, garden and Mill House conversations and timer cleanup. On a phone, repeat the seven visits above, then go through the nearest door and back. Check that only one Rowan and one Shale appear.

## 02   Companion intelligence

A player who puts the phone down for a few seconds should have a reason to look back. An adventurous Pebblepup can wander off after a butterfly. Another Pebblepup might sit at the player's heels. Their species gives them a shared visual identity. Their habits make them individuals.

### Meet your companion

Finish Rowan's walk or enter free exploration. Stop on an open part of Sunkist Lane. After about three seconds the active companion can investigate, greet someone or settle beside you. Start walking again to call them back automatically. Tap their tile or open **Team → Bond** to spend time together. The latter works for a resting party member too.

| Temperament | Extra steps | Favorite activity | Distinguishing behavior |
| --- | --- | --- | --- |
| Adventurous | 3 | Play | Scouts the wider area and looks around |
| Protective | 1 | Look around | Stays within easy reach |
| Shy | 1 | Rest together | Moves cautiously and settles close |
| Mischievous | 3 | Play | Dashes away and chases butterflies |
| Affectionate | 1 | Pet | Offers a heart when content |
| Competitive | 2 | Play | Has the fastest stride |
| Lazy | 1 | Rest together | Dozes in quiet moments |
| Curious | 2 | Look around | Pauses to investigate |

The initial trait uses species and party position. The first saved interaction records it on the member. In **Together**, pet the portrait or use any of the four activities. Each grants one bond point on its first use per local day. The favorite grants two, for five points total. Repeat freely for reactions. Changing the town clock leaves reward dates alone.

### Small discoveries

Select a route in Trails, then choose it in Together. Maple is the initial favorite. Pause near the north exit with the favorite route active to see a celebration. Elsewhere, rainy spells invite splashes and broad-ranging companions chase butterflies in daylight. Gym visits alternate imitation and rest. Near the upstairs bed the companion curls up. Other party members settle in their assigned home habitats and sleep at night.

A nearby named neighbor or companion can earn a greeting. Next time, the greeting changes. **Memories** keeps the last 18 diary entries and remembers up to 48 names. **Keepsakes** holds eight distinct finds such as a robin feather or a glass pebble. Each active companion can bring one home per day until its collection is complete.

### Implementation and acceptance

`src/state/useBuddyPatrol.js` checks nearby residents, the floor, the hour and current activity. It rechecks each outward step and cancels pending movement when the player leaves. Reduced motion keeps discoveries available in place. `src/state/buddyReducer.js` validates member identity and stores progress. `src/screens/BuddyScreen.js` presents reactions and history.

Run `tools/test_buddy_life.mjs` for save round trips, daily limits and 6,656 candidate walks across five spaces. Also interrupt a chase, swap the active member and revisit a neighbor. A greeting can get a reply. After rain, the search checks the same puddles that the player can see. Emberkit, Sproutle and Drip have their own sleep, greeting and play poses. Other families share gesture animations.

## 03   Battle design

### A decision worth making

Give the player a reason to pass up the biggest number. With 6 Resolve left, a focused Thunder Stride can evade a counter. At full health, a focused Burst might end the fight. Read the opposing meter, review the four choices and check the exercise before committing. A player can back out of the exercise prompt without spending a turn.

Open **Move Learner** to preview the next four choices. **Practice battle** simulates attacks against Shale. Practice moves the rotation forward while leaving health, XP, exercise records and mastery untouched. Use a trail battle or a competitive gym match to earn mastery.

### Six reference attacks

These are level 1, first-form values at full pace before charms and trail bonuses. A gym exercise unlocks a move that can be used away from the equipment.

| Move | How to learn it | Battle activity | Damage | Effect |
| --- | --- | --- | --- | --- |
| Boulder Break | Bench Press | 6 push-ups | 21 | Break guard for 5 extra damage next attack |
| Oak Guard | Front Plank | 12 seconds of plank | 21 | Block 7 now and 4 on the next attack |
| Thunder Stride | Barbell Reverse Lunge | 6 reverse lunges | 20 | Halve the counter or evade it with focus |
| Solar Burst | Jumping Jacks | 8 jumping jacks | 19 | Store 2 energy |
| Root Reach | Sproutle family | 8 bird dogs | 20 | Focus the next hit and add 3 damage |
| Iron Foundation | Wall Sit | 12 seconds of wall sit | 20 | Use the same defensive stance as Oak Guard |

### Seven techniques

Strength opens a gap in the opponent’s guard. Endurance charges up to 3 energy, then releases 10 extra damage on the next hit. Agility and Core reduce incoming damage. Mobility heals up to 8 Resolve and clears fatigue. Explosive attacks have a one-in-four critical chance. A regular Burst leaves a 3-power penalty next turn. A family Signature primes a guaranteed critical Burst or a clean Agility dodge. These rules represent speed and accuracy through specific actions. Separate speed and accuracy meters remain outside this build.

### Progress that belongs to a partner

All four slots advance on a confirmed attack. A stable pool of N moves offers each move exactly four times in N turns. Five known moves produce one new option per turn. With eight or more, all four change.

Each level adds 2 damage and one rep or two timed seconds. The extra workload from levels stops at 10 reps or 20 seconds. **Mastery · Workout pace · Evolution** offers full targets, half targets rounded up or a movement of the player’s choosing for up to five reps. Each option grants equal damage, mastery and trail progress. The local activity log uses the chosen amount.

| Rank | Confirmed uses | Benefit |
| --- | --- | --- |
| Bronze | 0 | Standard technique |
| Silver | 3 | Add 2 damage |
| Gold | 7 | Gain a second effect specific to the technique |
| Diamond | 12 | Spark ring on impact |
| Master | 20 | Geometric flourish on a winning blow |

### Implementation and QA

`src/data/combatArts.js` computes attack effects. `src/state/combatReducer.js` records mastery. `src/screens/BattleScreen.js` resolves attacks. Run `tools/test_combat12.mjs` and `tools/test_move_rotation.mjs`. Check canceled holds, duplicate confirmations, swaps, reloads and reduced motion. Random critical hits can exceed the ordinary damage preview.

## 04   Evolution and lifelong growth

### The player chooses the moment

Evolution is a milestone a player may want to share with someone, save for a special occasion or postpone indefinitely. Preserve the companion’s identity, history and training through the change. A player who likes their current partner can continue adventuring in that form.

From **Team**, select a companion’s **Move Learner**. Open **Mastery · Workout pace · Evolution**, then **Growth**. The notebook shows the next possible form, unmet requirements and recent memories. Review the choices, select a form and confirm **Evolve**. **Later** dismisses the selection without spending progress. A completed choice is permanent.

### What determines readiness

XP determines level. Evolution points track effort across different activities. A personal record earns 5 points, a workout session earns 3, a distance milestone or completed daily goal earns 2 and a battle victory earns 1. Each partner has an individual record. Some lineages also require a behavior milestone. Display the actual requirement from the creature record, including what remains to be earned.

Pebblepup reaches Shaloper at level 5 with 30 evolution points. Shaloper’s last transformation requires level 14 and 110 points. Training history suggests a path. Strength attacks and workouts favor Force. Rest, sleep and bond favor Guardian. Walking, cardio and Agility favor Runner. The player can choose any of the three when the final transformation is ready.

| Path | Player’s adult form | New signature | Battle effect |
| --- | --- | --- | --- |
| Force | Bouldog | Summit Break | Add 5 damage to every attack |
| Guardian | Mossward | Shelter Song | Block 3 incoming damage on attack turns |
| Runner | Fellstride | Wind Sprint | Dodge every third attack response |

All 58 families can choose these specializations at their final transformation. The 57 other families keep their species artwork across those paths. Their path moves and effects still apply. The original shoulder overlays have been retired so no generic equipment covers the animal. The three mountain dogs share an adult save ID and each has four distinct illustrations. Rowan’s own Shaloper and Cairnine have the nicknames Shale and Cairn.

### The transformation

A musical cue starts the ceremony. The old form recedes, the backdrop changes color and a ring of sparks reveals the evolved sprite. A companion cry follows. With reduced motion enabled, the transition shortens and text identifies both forms. Resolve refills, the species enters the index and the new signature joins the rotation at the final stage. The growth journal keeps a permanent entry. Rowan can acknowledge the transformation in a later conversation.

### Implementation and QA

`src/state/evolution.js` owns readiness. `src/state/combatReducer.js` validates the selected member and path, records the new form and stores its memory. `src/screens/LegacyScreen.js` presents the decision. `src/components/GrowthCeremony.js` presents the transformation.

Check readiness one point below each threshold, postpone and reopen, then evolve an inactive party member. Verify its name, path ability, learned moves, mastery and history after a reload. Check the other teammates remain unchanged. Run `tools/test_combat12.mjs` for branch coverage, repeated confirmations and all three Shale outcomes.

## 05   Quest Fitness

### Make the building teach the player

The first visit still belongs to Maple and Rowan. The opening spar, the morning at home and the town tour come before the Clubhouse. Return to Quest Fitness after Rowan finishes his walk. Open the gym menu for the Clubhouse, step up to the whiteboard to plan a week, or walk to the lockers for the leather bag, wardrobe and companion gear.

### Train on the floor

Walk over to equipment, tap it, or choose it in the station guide. Nine stations offer 35 choices covering 34 distinct movements. The barbell row appears at two stations. The treadmill, bike, rower, stair climber and elliptical retain their own activity consoles.

| Station | Example choices |
| --- | --- |
| Dumbbells, power rack and EZ-bar | Shoulder press, back squat and curls |
| Pull-up rig and cables | Dead hang, pull-up and seated row |
| Bench and kettlebells | Bench press, fly and goblet squat |
| Mats and turf | Bird dog, plank, marching and guided circuits |

Select an exercise to see the player demonstrate it beside the active companion. Enter completed sets, reps or seconds and optional load. The preview never records exercise on its own. Log set writes the session, personal best, training load and movement lesson together. Repeating the save cannot pay twice. Open Move Learner to see how the new technique joins the battle rotation.

### Make a routine worth returning to

The Week tab holds a repeating seven-day plan. Set a day to rest, choose a shelf routine or assign a saved Forge plan. The daily count reflects completed sessions. Personal records survive the Monday reset.

Each new move in the shared gym library contributes one reputation point. Maple awards two more per claimed stamp. Learn three moves, train on two different days in one week, or match eight signs in the monthly Maple Cup. The Cup is a local memory relay against three fixed scores. Study three, four and five signs in turn, hide each sequence and tap the signs in order. Keep the best monthly score out of twelve. No online standings are required.

| Reputation | Unlock |
| --- | --- |
| 0 | Counting bell sounds on manual counts |
| 2 | Sunroom opens and the team scarf adds two bond on the first scarf set each day |
| 4 | Memory visor recalls each round’s first sign |
| 5 | Iron Hall opens for strength work |

Each partner has one training slot separate from its trail charm. Both rooms are walkable and use the gym’s flooring, fixtures and station controls. Exit south to return.

### Meet the regulars

Jules, Tari and Sam rotate between equipment and breaks on overlapping shifts from morning to evening. Meet them on the floor or open Arena for a friendly trainer battle. Rowan’s rematch follows its own trail pin requirements.

### Implementation and checks

`GymScreen.js` and `ClubhouseScreen.js` use `clubLife.js` for routes and layouts. `StationPanel.js` shares the cardio character renderer and respects reduced motion. `clubReducer.js` reuses Forge records and reward limits inside the local Sunkist save. `tools/test_club12.mjs` exercises all station choices, 700 animation frames, 900 trainer positions, room approaches and exits, replay protection, save reload, weekly plans and monthly score validation. The previews illustrate movements. They cannot measure the player’s form or count real repetitions.

## 06   Graphics and animation

The visual target is an original handheld adventure in the tradition of the early 2000s through the mid 2010s. The town should look inhabited before anyone speaks. A shoe meets the path at the same height as a companion's paws. A bench faces somewhere worth looking. The glow from a window belongs to a room the player can enter.

### A shared scale

Use the walking tile as the unit of measurement. Frame houses and the gym around their actual door positions. Preserve the upstairs stair landing and the clear approach to each piece of furniture. Check every new prop against a standing character, a seated character and the smallest companion. Keep comparable pixel density, dark outlines, shadow direction and material colors throughout.

`src/data/worldFrame.js` supplies structure geometry. `src/components/IllustratedWorld.js` composes the terrain, buildings and furnishings. `src/components/TileMap.js` places the player, followers and residents. In the lane, depth follows the animated foot position, so a figure passing behind a canopy or building is covered by it. Contact shadows hold characters to the floor.

### A walk through four seasons

Tap the town clock to preview different conditions. At dawn, trees and lamps cast long slanted shadows. At dusk the shadows change direction. Warm pools of light appear around windows and lanterns. Small chimney plumes rise over the cottages in calm weather.

Spring brings drifting pink petals, autumn brings copper leaves and clear nights outside winter bring fireflies. Selected trees, flowers and grasses sway. Pond highlights slide over dark reflected shapes and ripple rings. A completed bridge places timber planks underfoot across five pond tiles. Rain darkens the scene and leaves shallow puddles on paving. In snow, blue tracks stand out against the paler ground. The last six steps leave increasingly faint prints, clearing after a pause. Surface sounds distinguish grass, sand, wood, stone and snow.

`src/components/LaneWeather.js` separates effects attached to the map from precipitation attached to the viewport. Trails reuse the weather layer. A single animated transform moves the repeated particle sheet. Reduced motion removes moving precipitation and suppresses environmental loops.

### Character direction and checks

The player walks one tile in 120 milliseconds. Residents use directional walking frames with individual outfits. Rowan rises from his bench. The player wakes under the covers and exercises on equipment. `src/components/LivingMotion.js` adds shared gestures for running, sitting, sleeping, celebrating, exercising, talking and reacting. A butterfly, splash ring or heart helps identify an action at phone scale.

Run `tools/test_world_depth.mjs`, `tools/test_follower.mjs` and `tools/test_gym_cardio_ui.mjs`. Walk behind the trees, approach both doors, cross the bridge and mount a machine. Repeat with reduced motion. Confirm that particles never intercept taps and that the destination marker remains legible.

For new actors, match the baseline of the original sheets. The starters have dedicated expression frames. Other gestures combine the current pose, movement and a small cue. A full pixel density check and physical phone frame timing remain release tasks.

## 07   The leather backpack

The bag should feel like a favorite object. The player wears it when walking, opens it to find a pressed page of field notes and closes it with the next destination in mind. Keep the brass hardware, dark edging, woven lining and stitched tabs consistent with the carried sprite. A bright thread around the selected pocket helps the player see which section is open.

### Nine places for the things you carry

Tap **Bag** in the town. It opens to the journal. Choose a tab at the top in portrait or the side in a wide view. A tray inside a compartment has its own return button.

| Pocket | What belongs here |
| --- | --- |
| Front Pocket · Quick use | Food and recovery for the partner who needs them now. |
| Main Compartment · Supplies | Trail gear, charms, snacks, Kinship Knots, manuals and keepsakes. |
| Leather Journal | Town stories, almanac, field guide, mail, Quest Log and personal notes. |
| Folded Map | Active trail, camp, regional routes and earned pins. |
| Training Notebook | Move Learner, mastery, growth, weekly plans, records and Phone. |
| Companion Album | Bond, team, species index, souvenirs and trophies. |
| Key Ring | Garden Cottage, Quest Fitness, Mill House, sunroom and access to rooms. |
| Badge Case | Keeper pins and the badges earned by clearing regions. |
| Wallet | Quest Credits, signed transaction amounts and resulting balances. |

### Keep a real record

A note can hold 180 characters. The game keeps the last 60 notes, up to 100 automatic milestones and 40 credit receipts. The journal displays the eight newest milestones. A repaired bridge or a safe return for Button stays visible. The paper uses ruled lines and a handwriting typeface when one is available, with a serif fallback. Personal notes stay on the device.

Use the thirteen-page **Field guide** inside Journal to try a feature. For example, chapter 01 opens the clock. Chapter 11 opens current stories. Chapter 13 leads to the post office.

### Materials and behavior

An opening buckle moves on a spring and pages turn in 195 milliseconds. Reduced motion skips the movement. Each of the nine pockets has a cross-stitch motif. The map folds out along two creases. Its paths and repaired bridge follow the free-roam grid. A red pin marks the last town position.

The regular adventure and the compact bag on a trail keep their existing controls. In battle, using an item follows the combat rules. A visit to the journal cannot spend a turn.

### Implementation and checks

Start with `BackpackFrame.js`, `BagScreen.js`, `FieldJournal.js` and `PocketGuide.js`. Inspect before using. Open gear, equip a charm, change your party lead and inspect again. Buy a snack and compare the receipt with the new balance. Save a note, reload and make sure it appears only in this practice slot. Run the backpack and living journey tests before changing the pocket order.

## 08   Walking and the wilderness

### A walk with a reason to stop

Keep the walking view clear. On Maple Trail, the stop guide sits beside the walking controls. It shows the next place by name and the distance left. Select the guide to browse **Discoveries**. Use **Explore farther** once. When the party reaches 0.05 mi, the guide turns gold and offers **Abandoned camp**. Choose **Visit now** to repair the shelter. The fishing pool follows at 0.10 mi.

All 26 trails have ten discoveries. The first four appear within 0.30 mi. Stopping a practice walk finishes only the steps you already earned. The guide follows the party’s position, so the camp stays available when you stop at 0.06 mi. You can revisit any reached place through **Camp → Discoveries**, including on previously cleared trails. Keep the tent, bobber and other illustrated symbols with their labels in the journal. The scenery behind the party stays clear of icons and floating diamonds.

### The field journal

| Place | What you can do |
| --- | --- |
| Abandoned camp | Mend the roof, collect supplies and make a daily rest restore full Resolve. |
| Fishing pool | Cast, watch two ripples and reel on the bite. Untimed fishing lets you advance each ripple manually. |
| Traveling merchant | Spend existing Quest Credits on food, water or weather-dependent stock. |
| Fallen tree | Pull branches aside together to expose a white trail blaze. |
| Whispering cave | Follow the sound of water through three passages to find a Knot and unusual tracks. |
| Wandering trainer | Take a friendly challenge with your current party and regular moves. |
| Secret shortcut | Follow the blaze to reach the wildlife hide early. Keeper requirements stay intact. |
| Ancient ruins | Match three stone discs to the carvings and collect a Bond Charm. |
| Hidden habitat | Meet an eligible local species. Carry a Kinship Knot if you hope to make a friend. |
| Scenic overlook | Save an illustrated portrait of the player and active companion in the album. |

### Life by the fire

Brush your companion, rest after a difficult battle, switch the trail lead or gather berries. Bake two portions into a portable Energy Bar. Combine a fillet and berries to restore up to 40 Resolve and add six bond. Gathering, brushing, resting, fishing and the two optional encounters each have their own daily limit per route. Summer adds an extra portion to the harvest. A rainy evening changes the catch and merchant stock. If Rowan has invited you on a walk, he and Shale meet you for tea at camp.

### Implementation and verification

`RouteScreen.js` keeps the current walk mounted while its camp overlay is open. `TrailScene.js` follows the road painted into the terrain. `TrailCampScreen.js` and `WildernessArt.js` render the activities. `wildernessReducer.js` checks the active trail, distance, supplies, encounter eligibility and daily limits before saving changes.

Run `tools/test_wilderness.mjs` and `tools/test_route_journey.mjs` with the project’s Node loader. Check very narrow screens, reduced motion, switching routes, a mid-walk reload and returning from battle. The Sunkist edition uses simulated steps and a separate save. Walk the cave and ruins or use the shorter text choices at earned discoveries. A route seed varies the walls in two shared templates across 26 trails. Practice at camp never dispatches a discovery reward. Each overlook stores one replaceable game portrait. No device photo, location or fitness record is required.

## 09   Rowan’s full arc

### Begin and end on the same gym floor

Rowan is the neighbor who remembers the player’s first morning. He is also the rival who can measure how far they have come. Give each encounter a reason to happen. His route through town should make sense even on days when the player never speaks to him.

### Act I   The loss

The first Quest Fitness contest pairs a new companion with Rowan’s level 5 Shale, the first evolution of Pebblepup. The player has one lesson, Push-Up Press. Shale braces. His slower Resolve meter drops from 78 to 72, 66 and 60 against the starting partner. His third counter settles the contest. Rowan notices that the player made Shale move.

Coach Maple sends the pair home. The player sleeps, wakes in their own bed and follows Maple’s guided tour through the interactive rooms. Walking out the front door triggers the bench scene. Rowan notices the player, gets up and leads the walking tour with Shale. He closes with “Why don’t you start by exploring the trails?” Both enter Garden Cottage before the player takes over.

### Act II   A familiar face

Look for Rowan jogging near the pond in the morning, visiting Quest Fitness, eating lunch, tending the garden or going home at night. Approach him or greet Shale. His route, small talk and memories create natural meetings. Keep the player free to walk past. A tracking button would spoil the pleasure of recognizing him across the square.

Watch for a comment after a Keeper victory, a new form or a previous match. A trail invitation gives the pair a shared memory outside the gym. Future writing should expand his goals beyond competitive training and let his earlier setbacks surface in ordinary conversations.

### Act III   Earn the rematch

Open **Move Learner**, then **Mastery · Workout pace · Evolution** and **Rowan**. Finishing the town tour and clearing one trail unlocks a competitive rematch against Shale with 84 Resolve. The full move rotation is available. This time the player can win.

After that victory and four total trail clearances, return to Quest Fitness for a relay. Rowan explains how his team once broke apart after a defeat. Shale stayed with him. The trails brought them back together.

| Bout | Opponent | Level | Resolve |
| --- | --- | --- | --- |
| 1 | Squall | 12 | 100 |
| 2 | Bower | 13 | 126 |
| 3 | Cairn, Shale’s final form | 14 | 170 |

The player may switch partners. Health carries forward while each opponent begins fresh. A loss leaves the challenge available. A final victory earns the closing exchange.

> Remember that first morning? You couldn’t even get Shale to take a step back.
>
> Look at you now.

### Implementation and QA

`src/data/rowanSpar.js` defines the opening. `src/data/rowanRounds.js` and `src/state/useRowanRounds.js` coordinate his rounds. `src/state/combatReducer.js` gates the relay. The finale uses four clearances. The longer regional campaign continues afterward. After winning, look for Cairn beside Rowan on the street and when he visits your home. The opening still uses Shale.

### Act IV   The cedar shield

The shelf in League Hall shows your new opponents. After Rowan’s relay, win the matches in order. A loss leaves the next challenge available. Each win records one carving and a journal entry.

| Pins | Opponent | Read the match |
| --- | --- | --- |
| 4 | Beck and Bouldog | Counters hit four points harder. |
| 10 | Nia and Mossward | Each attack loses three points of damage, with a minimum of one. |
| 18 | Finch and Fellstride | Every third attack loses half its impact. The preview shows the adjusted damage. |
| 26 | Rowan and Cairn | Finish the last exhibition to hear what Rowan wrote on the day you met. Find him at the pond afterward. |

The challenge comes from `hallChallenge` in `combatReducer.js`. The reducer checks eligibility again before updating `meta.hallWins`. The original victory count stays at two.

Run `tools/test_rowan_spar.mjs`, `tools/test_rowan_rounds.mjs` and `tools/test_combat12.mjs`. Replay the bench sequence, interrupt a conversation, return after a loss and verify that a completed finale cannot pay twice.

## 10   Home and lifestyle

### An afternoon at home

After Rowan and Shale show you around Sunkist Lane, head home and open the menu. A good first visit takes about a minute. Plant mint, water it, invite Rowan, then find him and Shale beside the dining table. Make tea with your first harvest and share it. A framed memory of the visit goes above the television. These activities never create exercise or food records.

| Player goal | Where to go | What changes |
| --- | --- | --- |
| Buy and rearrange furniture | Furnish the house → Rooms | Pick a marked spot and a piece. The floor plan and walkable house both change. |
| Customize the bedroom | Rooms → Bedroom | Choose the dressing corner, landing or reading corner. The closet and main fixtures keep their approaches. |
| Expand the house | Expand the house → Build sunroom | Spend 16 credits. Walk through the new arch east of the dining table. Exit south to return. |
| Grow a garden | Garden & kitchen | The kitchen planter is free. The sunroom adds two more planters. |
| Cook a meal | Garden or the downstairs cooker | Turn mint, sunberries and snap beans into tea, tarts and stew. Share a serving to make a keepsake. |
| Change clothes | Wardrobe or the upstairs closet | Try on clothes, turn the character and keep the chosen outfit. |
| Display trophies and photographs | Memory shelf | Choose an earned trophy and a print from a trail overlook or shared meal. |
| Prepare companion beds | Company → Beds & habitats | Pick a quilt, fern nest, pebble pool or boulder den for each teammate. |
| Invite neighbors | Company | Coach Maple and Rowan are available after the tour. Meet Nia, Beck, Finch, Oren and Kit on the lane to unlock their visits. |

### Rules and limits

The cedar chest comes free. Thirteen additional furniture designs cost three to eight credits each. Moving a piece between occupied spots swaps the pair. Packing it away keeps ownership. Eight marked positions across three rooms preserve clear paths around doors, stairs and furniture. The fixed kitchen, bed and original room layout stay in place.

Seeds cost nothing. After watering, mint grows in 12 seconds, sunberries in 20 and beans in 30. Each harvest provides one ingredient. Players can leave and come back. A new photo replaces the earlier print of that occasion. The album stores enough information to redraw the scene using game art, without accessing a camera.

The active companion follows the player. Up to five others use resting spots across the rooms and sleep at night. Each habitat design unlocks for the whole team. One neighbor visits at a time. Rowan brings Shale.

### Implementation and checks

`src/data/homestead.js` adds furnishings and residents to copies of the maps. `src/state/homeReducer.js` owns purchases and saves under `meta.homestead`. `HomeRestScreen.js`, `HomesteadScreen.js` and `HomeDetails.js` handle walking, decorating and displays.

`tools/test_homestead.mjs` checks 544 paths, a full team, credits, harvest timing, reloads and repeat actions. `tools/test_world_navigation_lifecycle.mjs` checks a real guest conversation, crossing the arch both ways and opening a placed chest, alongside the original morning tour.

## 11   Stories that change the lane

A new crossing should shorten a walk. Welcoming a family should fill an empty room. The village post tells players who might need help, then leaves the work to the people on the street.

### First afternoon

Finish Rowan’s walk or use free exploration. Open **Around town → News** from the lane menu, bag or mailbox. Pick a story and return to the street. **People** gives the neighbors’ present shifts and usual homes.

1. **The missing mushroom.** Nia has lost Button. Look below Stretch Green during daylight, tap the little mushroom and return to Nia. You can find Button first. Nia gives one Bond Charm. Button moves to the garden and joins Drip for lunch.
2. **Storm over the pond.** Talk to Beck. Walk into Garden Cottage and inspect the fern on the lower left wall. Return the planks to Beck. Five water tiles become a walkable timber bridge. The storm predates the opening. Changing the weather never destroys the repair.
3. **A fiddle at Mill House.** Visit **Places → South road → Mill House** before helping. Read the note in the packing chest. After the repair, greet Oren near the south road. Return to see the workbench, fiddle case and music shelf. After 9 pm Oren and Kit can talk indoors. Kit plays outside at Stretch Green and along the evening lamp walk.
4. **The window box.** Bring Nia’s mint to Beck, tie the frame with Finch’s cord and hang the planter at League Hall. A single saved stage controls progress. The fourth step places the box and awards one Kinship Knot.

### Passing opportunities

Finch trades from 8 am until 6 pm. Speak once to open **Market**. An apple costs two credits, water three, an energy bar five and a Kinship Knot seven. Each item has one sale per local day. Watch for Glim along the north bank from 8 pm until 6 am. Greet it to start a wild encounter with the usual battle and bonding controls.

Open **News → Visit the arena** for the gym competition. When Rowan invites you, visit camp on a trail and finish the conversation. He remembers the outing next time you meet. **Read the challenge** opens the rematch record.

### Light the lane

Join the lantern walk in **News** from 5 pm until 9 pm. Each season selects a different set of three lights. Use the current clues and visit them in any order. The walk keeps its starting season until the local date changes. Finishing earns a Bramble Blend and a seasonal seal. Collect all four seals over at least four dates.

### Implementation and acceptance

`LaneLifeScreen.js` reads the same `meta.lane` used by `HubScreen.js` and `GardenCottageScreen.js`. The same screen hosts Mill House and the four east rooms. Each uses a separate return point. `src/state/laneReducer.js` records favors, stock, greetings, lamps, seals and Rowan’s recollections. The chapter save owns these changes.

Run `tools/test_lane_life.mjs` for rewards, crossing distance, market restrictions, lantern duplicates and save isolation. The navigation lifecycle test exercises the fern and Kit’s conversation. Play through once with the almanac. Reload between collecting and returning the boards, revisit the occupied house and repeat the last lantern. The crossing must stay open and the bag must receive a single blend.

## 12   Sound you can navigate by

Walk across the lane toward the front door, then step indoors. With your eyes closed, the change in footfall should tell you where you are. Reopen the bag and listen for the little brass sound at the end of the creak. The sound of an action should finish with the action.

### Listening tour

Tap the clock, open **Sound & controls** and turn on **Sound FX** and **Music**. Tap again to let the browser start sound. Come back at night and repeat the same route. A muted player should still see every important prompt.

| Listen for | What changes |
| --- | --- |
| Region music | Each regional key selects the pitch, melody, scale and rhythmic variation for a trail. |
| Night arrangements | The register drops and the lead softens. A longer note hangs over the same street. |
| Footsteps | Wood, stone, grass, sand and snow have different noise and percussion settings. |
| Quest Fitness | A low thump and higher metal tones give equipment a sense of weight. |
| Companion voices | A species key shapes a short rising call and its answering note. |
| Outdoors | Birds in daylight, insects at night, a bed of wind and water, rain and heavier storms. |
| Conversation | A soft exchange of two wordless voices marks a busy gym or daytime square. |
| Leather and paper | A buckle rings against leather. The turned page has two overlapping swishes. |
| Battles and growth | Trainer or region selects a battle variation. The tempo rises as Resolve drops. A rising flourish marks evolution. |

### How the score works

The browser builds original layered arrangements from a small library of phrases. Home, Garden Cottage, Sunkist Lane, Quest Fitness, trails and fights each select a musical key. In a rotating battle, pressure begins when your partner has at most 30 percent Resolve or the opponent reaches 25 percent. Leaving the encounter cancels the pressure cue. The visible meters remain authoritative.

Eleven regions have individually written melody, bass and tempo patterns. The additional synthesizer uses Web Audio. Native builds retain their original sound system. Studio recordings, full-length arrangements and a device mixing pass remain production work.

### Implementation and checks

`src/audio/livingSound.js` schedules a short window of notes and listens for page visibility. `Router.js` chooses the score. Equipment, movement, companion and page cues come from their respective components. Check the transition between town and battle, a night switch, closing a tab and returning from the background. Repeat with sound disabled. Compare levels through phone speakers and headphones before release.

## 13   Connected adventures

Two people with different schedules can still explore each other’s version of Sunkist Lane. In this build they exchange short cards through a channel they already trust. A friend can leave a challenge for tonight or finish the last stretch of a shared journey tomorrow morning.

### Send the first card

After the walking tour, choose **Bag → Journal → Post office**. In **Post**, choose three defensive moves and copy your card. Your friend pastes it into Incoming mail, checks the alias and taps **Receive card**. Ask for theirs in return. Nothing leaves the game until the player shares it.

### Sunkist Post and the storm guardian

Open **Post → Incoming mail** to receive a trusted friend’s CQ12 card. **Friends → Visit town** opens a walkable snapshot with their hour, bridge, Mill House, Button’s whereabouts and lead companion. A portrait chosen from their alias stands in for the host. Walk south to visit Mill House. Read the guestbook, greet the neighbors and choose **Leave visit** to return. This visit leaves both stories unchanged.

Choose **Join their club**, then open **Club**. At each of six stops from Pine Bridge to Sky Meadow, read Cairn’s stance and choose a response. Guard blocks Dash, Feint slips past Guard and Dash catches Feint. You can retry a tie or miss freely. Each win lights one marker. Six turns follow each trainer between clubs until Monday.

Swap updated cards after playing. Each trainer’s best reported total for that week and club counts once. At 12 turns Cairn’s shield breaks. At 18 the ridge lights up. Contribute a turn to claim a Kinship Knot at each milestone, once a week. Claiming the second also adds a permanent Ridge Lantern seal to your local Post profile. Cards are shared by hand and depend on trust.

### Friends, gifts and trades

**Async battle.** A friend’s card carries three defensive moves. Set a sequence of Dash, Guard and Feint in Friends, then play three turns. Compare the rounds. Rematches are free and independent of the main story.

**Gifts.** Spend one Kinship Knot to write a gift. Check the recipient in Outbox. Only that friend can redeem the letter in the normal flow. Replaying the same letter cannot award a second Knot.

**Companion exchange.** Select a reserve partner and send an offer. A friend chooses their own reserve partner and sends back the reply. Each player hosts a temporary guest of the other’s species. Switch guests out of the lead before recalling a partner from Outbox. Your original companion returns with its own history. A charm worn by a departing guest returns to the bag. Guest progress ends with the visit.
### Lantern Relay

At Sunkist Post choose **Lantern Relay**. Light three gold lanterns with Pebblepup and three blue ones with Drip. Bring both to the bridge rings. Controls work on one keyboard or touch screen. A private invitation links two tabs. For two devices, exchange invitation and reply cards over a trusted channel. A direct WebRTC link requires compatible networking and can disclose local addresses. No camera, microphone, saved items or rewards are involved. See the [play guide](SUNKIST_REVIEW.md) for pairing and fallback instructions.

### Boundaries and acceptance

Cards contain an alias identifier, species, in-game hour, three town flags, a battle plan, club and weekly progress. Directed letters also carry a recipient and reference. Names, exercise logs, location, journal text and device photos stay out. These codes are readable and editable. They do not authenticate anyone.

Keep visits, gifts, trading, shared trails, bosses, clubs and weekly community goals playable through cards. A live service would need identities, consent controls, transaction recovery, moderation and independent checks for rewards before permanent transfers. The current game has no live matchmaking or permanent trade economy.

Test two different saves. Import the same gift twice, decline a loan, finish a return after reloading, switch clubs midway through the week and repeat the encounter after a failed counter. Review `postOffice.js`, `GuestVisit.js` and `ClubGuardian.js` together.

## 14   Release plan and acceptance

The current source revision is **V28 Town streets and direct trailheads**. The nine original milestone names below track areas of work. They do not imply release approval for future versions. See [Continuation](CONTINUATION.md) for the recorded checks and publication status.

## V28 · Town streets and direct trailheads

The extra trail-selection landscapes made the world harder to understand.
Retire those seven maps and their screen. Each town now owns its trailheads
as part of its ordinary street plan. Walking into an open entrance selects
its permanent route ID and starts the trail immediately. A closed entrance
explains its real prerequisite in place. The optional **Local trails** field
guide stays over the current town; it does not load another outdoor area.
Ending a trail resumes that town at the remembered approach.

Expand the towns according to their terrain and work. Preserve Sunkist's
intro, home, gym, Garden Cottage, mill and tunnel; its orchard and workshop
edges become part of one continuous town. Preserve the 35 × 35 painted core
of Pinecross and Alder at its original scale and coordinates, extending their
river/work yards and harbor/limestone terraces on the same map. Fenlight,
Coppervale, Amberwick and Ringhaven have individually authored island,
freight, orchard and root-boardwalk extensions, not resized copies of one plan.

The 57 outdoor neighbors remain present. The three former junction residents
in each town now have patrols in its expanded outskirts. The six regional
main-street residents retain their own routes. The original Sunkist cast
continues its schedule and the three orchard residents join the free-play map.

### Current town bounds and trail directory

Coordinates below belong to the actual town map. Gate approaches are the
walkable tile immediately in front of each entrance. The 26 permanent trail
IDs and local unlock order remain unchanged.

| Town | Map cells | Boundary character |
| --- | --- | --- |
| Sunkist Lane | 43 × 42 | Orchard lane joins the existing workshop courts |
| Pinecross | 47 × 35 | Mill stream, cedar courts and drying yards |
| Alder Reach | 47 × 35 | Harbor streets join shore walk and limestone terraces |
| Fenlight | 45 × 39 | Reed islands linked by raised boardwalks |
| Coppervale | 47 × 37 | Canal crossings, goods yards and rail approaches |
| Amberwick | 43 × 47 | Uneven orchard terraces and working fruit courts |
| Ringhaven | 47 × 43 | Lagoon edge, mangrove walks and dock landings |

| Town | Trail | Street direction | Gate | Approach |
| --- | --- | --- | --- | --- |
| Sunkist Lane | Maple Trail | North lane gate | (10, 0) | (10, 1) |
| Sunkist Lane | Gale Reach | Northeast orchard climb | (38, 4) | (38, 5) |
| Sunkist Lane | Cairn Cut | East ridge path | (40, 24) | (40, 25) |
| Pinecross | Canopy Run | North cedar climb | (39, 2) | (39, 3) |
| Pinecross | Rill Crossing | East riverbank | (45, 19) | (45, 20) |
| Pinecross | Ember Grade | Southeast seasoning road | (45, 26) | (45, 27) |
| Alder Reach | Saltglass Strand | Lower shore walk | (45, 18) | (45, 19) |
| Alder Reach | Blackwave Traverse | Palm steps | (40, 1) | (40, 2) |
| Alder Reach | Suncrack Trail | East dry terrace | (45, 10) | (45, 11) |
| Alder Reach | Glassfire Descent | Upper limestone path | (45, 1) | (45, 2) |
| Fenlight | Silver Reed Walk | Northwest reed boardwalk | (3, 3) | (3, 4) |
| Fenlight | Petalwater Trail | East lotus landing | (40, 19) | (40, 20) |
| Fenlight | Needle-Snow Pass | North ridge approach | (18, 4) | (18, 5) |
| Fenlight | Iceflower Circuit | Northeast spring path | (39, 3) | (39, 4) |
| Coppervale | Echo Rail | Northwest rail cut | (3, 3) | (3, 4) |
| Coppervale | Steamstone Walk | Northeast signal rise | (35, 4) | (35, 5) |
| Coppervale | Cometgrass Run | East prairie road | (43, 23) | (43, 24) |
| Coppervale | Grainwheel Road | North grain road | (14, 3) | (14, 4) |
| Amberwick | Honeyfall Lane | Northwest honey rows | (4, 3) | (4, 4) |
| Amberwick | Cindergrass Route | East cinder meadow | (39, 20) | (39, 21) |
| Amberwick | Static Ridge | Northeast ridge climb | (37, 3) | (37, 4) |
| Amberwick | Heartstone Walk | Upper orchard steps | (37, 31) | (37, 32) |
| Ringhaven | Rootwater Boardwalk | Northeast root bridge | (35, 3) | (35, 4) |
| Ringhaven | Giant Step Trail | Northwest old-growth path | (3, 3) | (3, 4) |
| Ringhaven | Ringwood Path | East stone grove | (43, 18) | (43, 19) |
| Ringhaven | Bubble Archway | Moonstone shore landing | (40, 35) | (40, 36) |

### Buildings worth entering

Each of the 16 eastern buildings has its own illustrated façade, measured
doorway and architectural detail. The interior echoes that feature: a nesting
annex, exposed pendulum bay, carriage sleeping wing, honeyglass sunroom,
compass bay or dock dispatch lantern. Existing services remain at their
staffed counters. All 24 regional interiors now also include one usable
local exhibit with its own drawing and controls. These are optional
exploration interactions; they do not dispatch fitness or reward actions.

Sunkist's eight enterable buildings already have separate roles and stories:
the home, gym, Garden Cottage, Mill House, Potting Shed, Beck's Workshop,
Finch's Wagon and League Hall. [Building identities](BUILDING_IDENTITIES.md)
records all 32 buildings, exterior cues, services and interactive details.

### Continuity and verification

Keep all 26 trail IDs, unlocks, quotas, difficulty curves, save keys and
real/practice boundaries. Existing saves resume on the actual town street.
Legacy `junction` navigation and preview parameters resolve to the town.
The direct Windrise-to-Alder crossing, daily mail and on-foot mountain
transfer remain as released in V27.1. Town movement never creates trail miles.

Verify every physical gate through the actual town screen handler, locked
prerequisites, all service approaches, terrain/collision alignment, resident
patrols, route returns and old saves. Check façade door positions against
artwork. The user's prohibition on browser use remains in force. Record
actual test/build results in [Continuation](CONTINUATION.md).

## Earlier geography revisions (historical)

The following V27/V27.1 descriptions record the previous design. V28 above
supersedes their standalone junctions, gate positions and outdoor dimensions.

## V27.1 · Direct harbor connection

The grassy intermediate area did not fit the journey from the caves into the
water town. Remove it so the north exit of **Windrise Steps** opens directly
onto **Alder Reach's harbor causeway**. The three-cave crossing remains
Lantern Hollow, Mirror Lake and Windrise Steps, with the Amber Vault as its
separate side chamber. The waterfront and Saltwind Gardens keep their existing
V27 layouts.

| Connection or service | Position and behavior |
| --- | --- |
| Arrive from Windrise | Alder's existing causeway spawn at (17, 32), facing north |
| Return to the caves | South causeway exit at (17, 34), approached from (17, 33); arrive at Windrise's northern landing at (12, 5), facing south |
| Finch's red postbox | Upper street between Harbor Gym and Bluebell Inn, at (13, 10), approached from (13, 11) |
| Continue and taxi transfer | Existing Alder town saves and eastern-road transfers arrive in the waterfront district; the crossing remains on foot |

Carry Finch's daily letter from the wagon to the relocated postbox for the
same one-Kinship-Knot delivery fee. The letter, delivery date, survey stones,
crossing flag, visited towns and saved return stop retain their existing save
keys. Reaching the waterfront still satisfies the crossing part of the Amber
Vault ore-car requirement. Cave encounters and their return positions remain
inside their own chambers.

Retire `CAVERNS.alder` and
`assets/handheld-world/glimmerdeep/alder.png`. This removes one runtime image,
bringing the current inventory from 155 to **154 files**. The seven individual
junction paintings, 26 local gates, 57 outdoor residents, 24 regional interiors
and 104 discovery plans remain as documented below.

The user has prohibited browser use for this task. Validate the change through
code checks, build exports and local asset inspection. Check both crossing
directions, the postbox approach and daily reward, existing-save continuation,
taxi transfers and underground restrictions. Record actual results in
[Continuation](CONTINUATION.md); earlier V27 checks do not establish a V27.1
pass or a new deployment.

## V27 · Distinct places

Every town, area and new playable place needs its own geography and purpose.
The route through a place should follow its water, slopes, buildings and work.
A player should be able to recognize it from the paths and landmarks alone.
V27 continues from V26's expansion and replaces the repeated junction and
street arrangements while retaining the local people, services and trail progression.

### Seven trail districts

Each 35 × 35 district has a separate terrain painting, collision plan and
three resident patrols. The trail arches, board, bench and road signs are live
objects positioned on the painted ground. The 57 outdoor residents remain:
six on each of the six main streets beyond Sunkist, plus three in each of the
seven trail districts. Narrow paths still allow the player and residents to pass.

| Town | Trail district | Geography | Entrance from town |
| --- | --- | --- | --- |
| Sunkist Lane | Orchard Common | Irregular orchard paths around the crooked maple | Trail Gate after Rowan's tour |
| Pinecross | Millrace Green | Cedar yard and waterwheel banks joined by a timber bridge | West end of the upper street |
| Alder Reach | Saltwind Gardens | A coastal crescent with stairways to the upper terraces | West end of the upper street |
| Fenlight | Reedbank Walk | A crooked boardwalk through reed islands and remote decks | Northwest boardwalk beyond Marsh Hide |
| Coppervale | Switchyard Square | An offset canal crossing above the rail cut | Northeast signal rise above Clock Works |
| Amberwick | Windfall Park | Uneven orchard terraces joined by switchbacks | Top of the west orchard climb |
| Ringhaven | Tide Ring | A stilt loop around the old root island and stone ring | Northeast root bridge beyond the Chart Room |

The gate directions below match the current board. Numbers show local unlock
order, which can differ from the order encountered while walking around the
district. Compare the distance, repetitions, level and next destination before
entering. Inspecting a closed gate explains its prerequisite without changing
the selected trail.

| Town | Local trail mouths |
| --- | --- |
| Sunkist Lane | West orchard: Maple Trail (1); east ridge: Cairn Cut (2); northeast hill: Gale Reach (3) |
| Pinecross | Northwest cedars: Canopy Run (1); east riverbank: Rill Crossing (2); northeast mill path: Ember Grade (3) |
| Alder Reach | West shore: Saltglass Strand (1); north palm walk: Blackwave Traverse (2); east dry terrace: Suncrack Trail (3); northeast cliffs: Glassfire Descent (4) |
| Fenlight | North: Silver Reed Walk (1); west: Petalwater Trail (2); northeast: Needle-Snow Pass (3); southeast: Iceflower Circuit (4) |
| Coppervale | Southwest: Echo Rail (1); west: Steamstone Walk (2); east: Cometgrass Run (3); north: Grainwheel Road (4) |
| Amberwick | Northwest: Honeyfall Lane (1); lower orchard: Cindergrass Route (2); east ridge: Static Ridge (3); north: Heartstone Walk (4) |
| Ringhaven | West: Rootwater Boardwalk (1); northwest: Giant Step Trail (2); east: Ringwood Path (3); northeast: Bubble Archway (4) |

The board and road sign continue to explain the next local trail or town.
Gale Reach opens Pinecross. After Ember Grade, return through Sunkist and cross
Glimmerdeep on foot to reach Alder Reach. Each later town's final clear opens
the next road. After Bubble Archway, return toward League Hall. The taxi still
stops at the cave crossing.

### Four expanded streets

Each eastern street now has its own dimensions, arrival road, trail entrance,
building arrangement, landmark and six resident walks. The four business
roles retain their existing hosts, stories and daily jobs.

| Town | Grid | Street and arrival | Local landmark |
| --- | --- | --- | --- |
| Fenlight | 35 × 31 | Timber walks connect reed islands from the south causeway | Heron roost beside Marsh Hide |
| Coppervale | 39 × 29 | Two bridges join the canal banks; the freight road enters from the east | First freight chest near the working yard |
| Amberwick | 33 × 39 | Three long turns climb the orchard from the southeast harvest road | Mira's three-apple tree |
| Ringhaven | 39 × 35 | A boardwalk surrounds the lagoon, with a branch to the quiet root island; arrival is at the west dock | The first root marked with generations of high water |

### Rooms shaped by their work

The six regional towns contain 24 individual interior plans. Room widths vary
from 11 to 15 cells; windows, internal partitions, staff and furnishings follow
the service. The observatory separates its lens work from the archive, the mill
leaves room for the gear bench, the sanctuary protects its nesting bay, and the
cider press separates washing from bottling. Each inn and taxi office has its
own arrangement. The familiar south doorway and return landing remain consistent
so leaving a room returns to its actual street entrance.

Each trail also has four separate discovery plans: a surface cave, surface
ruins, a lower cave gallery and an inner ruin court. That is 104 passage layouts
across 26 trails. Their puzzle positions and approach routes are part of the
individual plan. Existing puzzle rules, first-clear rewards and rehearsal
restrictions still apply. Shared regional materials keep the caves and ruins
part of the same world.

### Trails that change as you travel

`trailItineraries.js` defines a named three-part landscape itinerary for each
of the 26 trails. Canopy passes from old roots to a flooded grove and a clearing;
Saltglass moves through shore, saltmarsh and bluff; Needle-Snow climbs from
pines through snowline stairs to a cloud saddle. Each route selects its own
terrain sequence after the opening. Maple retains its dedicated crooked-maple,
spring-bank and sun-gate opening.

The camp at 0.05 mi, fishing dock at 0.10 mi, merchant wagon at 0.20 mi and fallen
tree at 0.30 mi stay at the same distances. The traced trail keeps 6,000 world
pixels per mile. These visual changes preserve trail IDs, saved progress,
Keeper and Warden order, exercise accounting and the separation of practice
from the standard journey.

### Check the places on foot

Run `node --import ./tools/register-esm.mjs tools/test_place_identity.mjs`.
It compares collision footprints, including horizontal reflections, and checks
station approaches, resident paths, local gates, room exits, puzzle solutions
and the distance scale. Follow with the existing navigation, travel, wilderness,
interior and campaign checks plus web and Android exports.

In the rendered game, enter and leave all seven junctions, use each board and
bench, approach every gate, and return to the correct town. Walk each expanded
street from its arrival point into all four businesses and out again. Inspect
the narrow boardwalks, bridge decks, stairs and sea edges at normal walking
scale. Compare regional rooms and discoveries with different floor plans,
repeat a return after reloading an existing save, and check narrow-screen
controls and reduced motion. Record actual results in [Continuation](CONTINUATION.md)
before calling the revision verified or published.

## V26 · Town gardens and trail gates

This section records the earlier V26 arrangement. The V27 directory and
individual plans above govern the current geography.

After Rowan’s tour, the opening on each town map leads to a second walkable district. Six neighbours walk each of the six main streets beyond Sunkist. Three more walk through each of the seven gardens. That adds 57 named residents using the current trainer outfits. Tap to meet a net mender, a signal runner or a chart reader. Walkers pause at turns, wait when approached and yield on narrow paving. Indoors the existing proprietors keep their jobs.

### Gate directory

Walk the upper promenade from left to right. In three-gate towns the middle arch faces north. In four-gate towns the middle pair face northwest and northeast. The number in parentheses gives local unlock order. Cleared paths stay available when you return to their town.

| Town | Junction | West | North or northwest | Northeast | East |
| --- | --- | --- | --- | --- | --- |
| Sunkist Lane | Orchard Common | Maple Trail (1) | Gale Reach (3) | — | Cairn Cut (2) |
| Pinecross | Millrace Green | Rill Crossing (2) | Canopy Run (1) | — | Ember Grade (3) |
| Alder Reach | Saltwind Gardens | Saltglass Strand (1) | Blackwave Traverse (2) | Glassfire Descent (4) | Suncrack Trail (3) |
| Fenlight | Reedbank Walk | Petalwater Trail (2) | Silver Reed Walk (1) | Needle-Snow Pass (3) | Iceflower Circuit (4) |
| Coppervale | Switchyard Square | Echo Rail (1) | Steamstone Walk (2) | Grainwheel Road (4) | Cometgrass Run (3) |
| Amberwick | Windfall Park | Cindergrass Route (2) | Honeyfall Lane (1) | Static Ridge (3) | Heartstone Walk (4) |
| Ringhaven | Tide Ring | Rootwater Boardwalk (1) | Giant Step Trail (2) | Bubble Archway (4) | Ringwood Path (3) |

Take the Trail Gate in Sunkist, the west end of the upper street at the mill and harbour, or the north arch in the four eastern villages. The 33 × 27 gardens share a walkable lower loop, a seat for resting with a companion, a road sign and a south path back into town. Each town has its own painting. The board compares local gates by direction, terrain, mileage, repetitions, current level and next unlock. A closed arch names the prerequisite. Inspecting one never switches trails. Only entering an available route changes the active walk.

### Crossing the pass

Gale Reach opens Pinecross. After Ember Grade, return to Sunkist Lane and walk through South Tunnel and Glimmerdeep to Alder Reach. Explorers can cross early and meet the harbour residents. Saltglass Strand waits for Ember Grade. Each later town opens the next road on its last clear. Bubble Archway sends the player back toward League Hall. The taxi still stops at the cave.

### Release checks

The walking tests cover landings, all 26 gates, the 57 outdoor residents and all 24 starting hours. The travel test follows the trail order through seven towns and checks early arrival and cave restrictions. Run the browser walkthrough with `--suite junctions` to check all seven entrances, closed gates and first trail departures. Disposable previews accept `?sunkist=1&visit=alder&gates=1` and the other six town IDs. They start with the preceding towns’ clears and use the preview storage key.

## V25 · Trailheads and town stops

### What the player sees

Start any of the 26 trails and follow the bends. The same path carries the player, their companion and the four early landmarks. Keep their distances stable for existing saves.

| Distance | Landmark | What to look for |
| --- | --- | --- |
| 0.05 mi | Abandoned camp | A canvas shelter, stacked wood and a cold stone fire ring |
| 0.10 mi | Fishing pool | A small timber dock below the falls. Follow the ripples to fish. |
| 0.20 mi | Merchant | A covered wagon pulled off the inside bend |
| 0.30 mi | Fallen tree | A trunk on the shoulder leaves the road clear |

The four trailhead paintings cover forest, mountain snow, dry canyon and coastal mangroves. Each has a matching discovery view. The path may be mirrored. The companion turns toward the local landmark on arrival and rejoins the walking line as the player moves on. The forest sun gate still belongs to Maple. The other ruins appear in their discovery views.

Preserve the original sixteen regional landscapes and keeper clearings beyond the trailheads. Lay out entire bends between the entrance and the clearing. Scale each bend uniformly about the centre line and keep 6,000 world pixels per mile along the traced curve. Do not grant progress from a camera change, a party animation or a screen resize.

On narrow screens, show the full trail name with a compact distance and rep count. Retain accessible names for the camp, bag and journal icons. Inside the Potting Shed, workshop, wagon and League Hall, point to the two services actually in the room. Keep the window box errand at the central workbench. League entry stays on the right even if the player has never collected mint.

### Playthrough checks

Use the [browser walkthrough](../tools/qa/walkthrough.py) against a local export. Follow the first loss into the player's bed, the home tour, Rowan's bench and Garden Cottage. Test the camp repair and catch a fish on Maple. Open each regional building from the street, leave through its door, then try the two local seal matches. Ride from Ringhaven toward Sunkist, change at Alder Reach and cross the caves on foot. The saved eastern stop must survive.

Fight all trail keepers, the seven story leaders, both gym rematches and the four League opponents. Check the finished shield after a reload. The harness creates separate practice checkpoints from the opening save. The reducer supplies distance, exercise credit, rest, puzzle results and prior progression between browser checks. It never touches player accounts. Device sensors, camera, cloud sync and hardware performance still require separate device testing.

## V24 · The world comes alive

### 1 · Maple Trail and field discoveries

Maple’s first bend contains a canvas shelter, cold fire ring, firewood, stool and a spring feeding the fishing dock. Follow the road past the cart and fallen trunk. The old sun gate stands above the later switchback. These are two full terrain sections sharing the walking camera. On all 26 trails, opening a shelter, pool, merchant or ruin reveals one of four regional paintings for that stop. The campsite portrait and discovery thumbnails use the same artwork. Fish by reading the rings on the water or advance them by hand. V25 adds the first four landmarks to the other walking panoramas. Keep labels in the guide and journal.

### 2 · Walkable streets

Review each street at walking scale and full map scale. Sunkist keeps its porch landing and east crossover clear. Alder Reach and Pinecross keep the authored quayside and mill paths with seated overlooks. Fenlight follows the marsh, Coppervale opens to a canal square, Amberwick leads through the orchard and Ringhaven follows the inlet. Each of the latter four has a dedicated pull-off with a seat and a separate companion tile. Only explicit inside destinations create a room. The street tests walk the approaches, check bench interactions, and follow paved paths from home.

### 3 · Acting and body language

A reversal passes through a profile before the next facing settles. Both walking cycles settle on the support foot within a step. When idle, trainers blink with lids fitted to their standing frames and take a side stretch. Neighbors trade different lines on later laps and turn to listen. Seated speakers keep their knees folded. Reduced motion skips the pivot, blink and stretch.

### 4 · Habits shared with a companion

Each partner remembers the first care choice on up to seven separate days. Two matching visits establish a visible habit in the companion book. The latest choice breaks a tie. Play invites races, rest brings a quiet pause, and petting and watching result in different greetings. Snow, shyness and storms change those responses. On Maple, your partner steps closer and looks toward the dock, camp, cart and ruins. Investigations use the traced ground without adding distance, rewards or collisions.

### 5 · Combat and growth

Technique trails reach the target at the damage beat. A small push follows the strike, the target recoils, and counters shift the focus back. Guards shorten the recoil. Gauges remain fixed. Terrain sets spray, grit or leaves. A companion’s form and branch determine its growth orbit, with a family motif, angle, number of shapes and rise. Reduced motion skips the camera and rings. Check the two Resolve changes in the Move Learner practice spar against Shale.

### 6 · Water, weather and light

Maple’s dock sits on the painted pond. A fish breaks the surface, rings spread at the landing and streaks of foam travel down the falls. Regional streets carry their weather into the scene with moving foliage, smoke, leaves, wet reflections and directional shadows. The clock sets the light. Reduced motion holds the scene still. Check the dock at 0.10 mi and a snowy evening in Fenlight.

### 7 · Rooms built around their work

The 24 regional rooms now place mats by the equipment, tile below the lens table, and use locally dyed runners and reading rugs. Hall, waiting room and inn seats let you sit with a partner and get back up on the same walkable tile. Check Pip’s nest, Bram’s watch, Alba’s apples and Ori’s chart on their working surfaces. The east lane’s greenhouse, workshop, post and gallery each have their own floor plan details and things to read. Leave the home stairs and original return landings intact. Every guided station must have a free approach and every seated buddy a free floor tile.

### 8 · One set of controls for the field journal

Carry the backpack’s stitching and brass into the shared controls. The book face marks headings, with larger secondary text and a diamond for selected options. A page settles over 145 ms while the world stays responsive. Reduced motion skips both the page slide and dialogue typing. Buttons prefer the item’s own effect over their default click. Verify keyboard focus, touch size, contrast, mute and the narrow portrait menu.

### 9 · Walking and scene loading

Batch ground shadows, grass, reflections and puddles by material. Prepare prop views only in the padded camera area. Keep the trail image and join mask stable during a pan, share one motion listener and wait for Form Check to load the camera. Repeated walks north and south from the Sunkist spawn at noon in a 390 × 844 Chromium viewport ended with 1,695 page elements, down from 2,006. Both versions averaged about 59 fps here. This measures desktop Chromium, with physical phone performance still to be checked.

### 10 · From the first spar to the cedar shield

In the browser, choose Battle Rowan in a fresh practice save. Advance promptly, including with reduced motion. The three counters should take Sproutle from 60 to 39, 18 and 0 Resolve. Shale should hold 60 of 78. Wake in bed, follow Maple across both floors, walk through the front door and follow Rowan and Shale until they enter Garden Cottage. Fast dialogue now waits for the counter before another turn can start.

Run `node --import ./tools/register-esm.mjs tools/test_finish.mjs` for a continuous campaign simulation. It uses the game reducer and reloads after each accepted action. It covers the loss, stops on both floors, starter pack, move learning, all seven towns, 26 trails, 104 puzzles, backtracking across Glimmerdeep, saved stop, both gym rematches and the four League carvings. It simulates exercise inputs and bout results. Stale claims must never advance the shield a second time.

The final victory belongs on the shield. A gym relay win earns the gym title. Only the fourth Hall win earns League champions. Win, loss and retreat return to the shield, with Back leading to the room where you started. A browser that declines to keep the screen awake can still run the session.

## V23 · Beyond the pass

### V23.1 · Sitting outside

In Sunkist Lane, open **Places** after Rowan’s tour and choose **Porch bench**, **Pond Bench** or **Garden Bench**. Sit to stay in the scene with your companion. **Stand up** or walk away to leave. The benches by the pond and fountain offer **Meditate** as a separate choice. The road east from Quest Fitness leads to the Potting Shed and the workshop. The road beside Garden Cottage joins the wagon and League Hall.

In [Alder Reach](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=alder) and [Pinecross](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=pinecross), the seats overlook the pier and the stream. Shop with Orla or Remy right at the stall. For a ride, choose **Lane Taxi** from the town menu or use your phone in the bag.

### Exploring each town

Every town now has walkable streets. In **Town stops**, choose **Explore**. Tap a roof or use the compass, then walk through the doorway. Inside, speak to the host or examine the furniture. Leave by the south door to return to the same street. Inns restore the party and mark a return point. Taxi routes respect the cave crossing and the towns you have actually visited.

| Town | People and places | What to try |
| --- | --- | --- |
| Sunkist Lane | Rowan and Shale | Take the old ribbon along Maple and decide where it belongs. |
| [Pinecross](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=pinecross) | Ida, Jules and the watermill | Find cedar, cut a cog and help Ida tell the story of the repair. |
| [Alder Reach](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=alder) | Vale, the observatory and the lighthouse | Land a fish, restore the light and decide who needs it most. |
| [Fenlight](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=fenlight) | Ivo at Marsh Hide and Pip at the Bird Sanctuary | Settle the birds and find a quieter campsite on the marsh. |
| [Coppervale](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=coppervale) | Nessa at Signal Archive and Bram at Clock Works | Repair the clock and recover a sound from a local cave or ruin. |
| [Amberwick](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=amberwick) | Vale at Finish Line Studio and Alba at Cider Press | Press the harvest and bring back a trail photograph. |
| [Ringhaven](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=ringhaven) | Sela at Signal Library and Ori at Chart Room | Guide a boat through the roots and decide who carries the signal book. |

The direct links start fresh and keep the ongoing journey separate. For a continuing save, use [Sunkist Lane](https://zlipson1999.github.io/companion-Quest/?sunkist=1). Open **Town stops** to start a local errand. Each has two endings and pays eight credits once. In the four eastern villages, the craft rooms give a daily job. A spring water or apple goes into the bag after the correct sequence. The six towns outside Sunkist have 24 walkable rooms in total. Two market counters and two sheltered benches stay outdoors.

### Discoveries and combat

After solving a cave or ruins puzzle, choose **Enter hidden gallery** in the room menu. The 26 trails each have two additional chambers. The sluice, echo court, orchard lights and dial use different rules. A first clear on the trail pays five credits and a Kinship Knot. Rehearsals pay nothing.

The title screen’s **Companion gallery** offers Sleep, Pet, Listen and Greet. The three starters keep their painted sleep frames. The remaining forms close their eyes using face positions fitted to the current illustrations. All 177 forms use their existing body drawings. The battle catalog assigns 286 moves a path, height and timing. Twelve motion patterns share the same terrain effects. The nine trainer encounters use a level-based Resolve curve and a cap on counters.

### Controls, sound and recovery

Use **Options** to switch town effects to Light and the music mix to Soft. The browser score cycles through eight sections over 64 bars with separate town themes, a quieter passage and a closing cadence. The map filters offscreen objects and aligns web sprites to device pixels. Reduced motion pauses decorative animation. The gallery has larger touch targets.

Saves write in order and retain one earlier valid generation per journey. If the current record cannot be read, the loader tries that journey’s previous record. Erasing the game also clears this copy. A GPS session discards weak fixes, backwards timestamps and large jumps. After a loss of signal, the next valid fix starts a new segment. Only distance is applied to the game.

### Connected play and release checks

Sunkist Post still uses temporary guests. Permanent trades use **Friends → Permanent trade** in a signed-in standard adventure connected to the updated account server. [Account setup and exchange rules](ACCOUNTS.md) cover delivery and recovery. The public Pages preview has no account server.

Run the root and server test suites. Before a production release, repeat the opening and final homecoming on hardware, compare a measured outdoor walk against the recorded distance, interrupt tracking, check speaker balance, and trade between two signed-in phones. Synthetic distance samples, local sessions and exported bundles cover different risks from these device checks.

## V17–V22 · The Missing Chorus

Start in [Sunkist Lane](https://zlipson1999.github.io/companion-Quest/?sunkist=1). Finish Rowan’s tour or choose **Free exploration**. Open **The Missing Chorus** from the town menu or **Town stops**. The story follows your Sunkist save. Direct previews start fresh and leave your journey untouched.

### V17 · Amber Vault

Take South Tunnel north. In Lantern Hollow, read the miners’ ledger and inspect the blue seam below the abandoned cart. In the vault, push the two boulders north into the brass sockets. Approach the Keeper after both plates lock. Use the west winch if a rock gets stuck. Defeat the Keeper and reach Alder Reach to take the ore car between Lantern Hollow and Windrise Steps. Lane Taxi still stops at the cave.

The waterfalls, lamps and echoes mark the old workings. Wild companions appear only during encounters. Three rare color variants have separate habitats. Watch for Cindervein in Lantern Hollow, Moonpearl at Mirror Lake and Violetwind on Windrise Steps. Check the Tide Observatory with a rare companion in your party.

### V18 · Two working towns

Walk to **Pinecross** from Sunkist after earning the Gale Reach pin. Collect cedar, repair the mill and use the Signal Cabin. Visit the lodge for strength training, tracking and Ranger Jules’s Cedar seal. Trade pinecones for local supplies.

Leave Windrise Steps north to arrive directly on **Alder Reach's harbor causeway**. The red postbox is on the upper street between Harbor Gym and Bluebell Inn. Fish off the pier, wait for a bite, then reel in. Take sea glass to the Tide Observatory and install the lens at the lighthouse. Visit Harbor Gym for endurance and cardio sessions or challenge Captain Lio for the Tideglass seal. Spend sea glass at the market. In both towns, use the inn to restore Resolve and save a stop. Use the taxi for visited places on that road. Walk up to a door or tap the roof to open its service panel.

### V19 · Companions

Six gaits follow body shape. Temperament affects workout preferences and how companions respond to nearby furniture. They can watch, doze and celebrate. Bond 15 blocks three points on the opening counter. Bond 35 adds five power on the first strike. Bond 60 adds eight percentage points to a bond attempt before the cap. Rehearsals keep these bonuses separate.

### V20 · Read the challenge

The leader announces a pattern. Check the next attack above the rotating moves. Matching the indicated art grants eight damage and blocks up to four points of the counter. If the match is missing, use the other moves to prepare or defend. A change of pace still preserves the move. Seven effect families use individual trajectories, impact particles and terrain colors. Evolution uses a halo and a reveal. Reduced motion keeps the outcome in text.

### V21 · Seven signals

Read the signal book at each stop, follow fresh tracks, then complete the chapter’s local objective. You can leave the sighting without catching the visitor. Vale returns at Sunkist Lane, Alder Reach and Amberwick. Orla, Ivo, Nessa and Sela guard the other four calls. A loss allows another attempt. Completed chapters stay in **Field notes**. The final call at Ringhaven refers to the flashes in the first scene. Return to Sunkist for the bench scene. Migrating visitors then rotate by town and day.

### V22 · Visual and performance standard

The shared [art direction](ILLUSTRATED_ART.md) governs terrain, sprites, furniture, foreground props and contact shadows. Light mode suppresses animated surf and cave shimmer. Offscreen residents outside the camera margin can stop rendering while their schedules continue. The story, districts, mine, seals and route progress use the same local chapter save.

Quick previews in disposable sessions · [Amber Vault approach](https://zlipson1999.github.io/companion-Quest/?sunkist=1&cave=1) · [Alder Reach](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=alder) · [Pinecross](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=pinecross) · [Story opening](https://zlipson1999.github.io/companion-Quest/?sunkist=1&visit=story)

### V16 · Town stops and Lane Taxi

After Rowan’s tour, open **Town stops** from Sunkist Lane or the travel desk at League Hall. **Save this stop** marks a town and the currently selected local trail. End a trail session to keep partial progress. Open **Bag → Phone → Call a taxi** for the saved stop, a visited town, or the road home. Your first visit is on foot. All seven towns have walkable streets and their own local trail junctions. Alder's eastern-road transfer stops at the harbor causeway beside the direct return to Windrise Steps.

| Road | Stop | Local trails | First visit |
| --- | --- | --- | --- |
| West | Sunkist Lane | Maple, Cairn, Gale | Home |
| West | Pinecross | Canopy, Rill, Ember | Clear Gale Reach, then walk from Sunkist Lane |
| East | Alder Reach | Saltglass, Blackwave, Suncrack, Glassfire | Cross Glimmerdeep on foot. Clear Ember Grade to start Saltglass Strand. |
| East | Fenlight | Silver Reed, Petalwater, Needle-Snow, Iceflower | Clear Glassfire Descent |
| East | Coppervale | Echo Rail, Steamstone, Cometgrass, Grainwheel | Clear Iceflower Circuit |
| East | Amberwick | Honeyfall, Cindergrass, Static Ridge, Heartstone | Clear Grainwheel Road |
| East | Ringhaven | Rootwater, Giant Step, Ringwood, Bubble Archway | Clear Heartstone Walk |

Each local trail still requires the previous Keeper or Warden. The next town adds one challenge rep to the base move, up to six extra at Ringhaven. Opponent levels, Resolve and counter strength rise with trail progress. The player's chosen training pace and rotating move list still apply.

From Ringhaven, **Go home** offers a ride to Alder Reach's harbor causeway. Follow the causeway south directly into Windrise Steps, then continue through Mirror Lake and Lantern Hollow. Leave South Tunnel for Sunkist Lane. To return, walk north through the same rooms to the waterfront, then call again from Alder Reach. The saved destination survives both transfers. Drivers never enter caves. Training distance changes only on the trails, never in a cab or on the road.

### V15 · Glimmerdeep Caves

After Rowan's tour, head south past Garden Cottage. Walk through South Tunnel between Iris and Sol, then follow the cobbles past the blue crystals to the top edge. Your companion follows you on every floor. Use the arrows, WASD, the D-pad or tap the floor. Tap the map control for an overview.

Follow either side of the abandoned cart in **Lantern Hollow**, cross either bridge at **Mirror Lake**, and climb **Windrise Steps** directly onto **Alder Reach's harbor causeway**. Deliver letters at the red postbox between Harbor Gym and Bluebell Inn on the upper street. Follow the south causeway to return straight to Windrise and retrace the trip.

Wild companions stay hidden until a chance encounter interrupts your walk. Bright moss raises the odds. Pack glowmint to quiet the caves. You can offer a Kinship Knot, battle or flee. You return to the same place with a short respite. Movement here never adds workout distance.

| Building | What to do there |
| --- | --- |
| Home | Sleep, change clothes, manage the garden and furnish rooms. |
| Quest Fitness | Learn moves, train, spar and shop for supplies. |
| Garden Cottage | Fill your flask at Rowan’s tea table each day. |
| Potting Shed | Pick up glowmint for a quiet round trip through the pass. |
| Beck’s Workshop | Fit an amber lens that lights up unrecorded stones. |
| Finch’s Wagon | Pick up a daily letter. Deliver it to the red postbox between Harbor Gym and Bluebell Inn in Alder Reach for a Kinship Knot. |
| Mill House | Learn Kit’s call at the packing chest or workbench. Ring the brass bell at Windrise Steps to meet Whistlet. |
| League Hall | Turn in three rubbings for the Surveyor seal and a Bond Charm. |

The new East Lane services are on the left. The planter errand stays at the back counter and the original services remain on the right. Check the mailbox news to review your progress. The three-cave crossing works without collecting anything. The separate Trail Camp puzzle still works as before.

### V14 Wildforms

Open **Companion gallery** on the title screen. The first page compares the three adult choices. Select **View Pebblepup’s evolution** to see the lineage. Select the family name to browse or search all 58 families, including names you have yet to discover. This reference view leaves the Creature Index, training history and party untouched.

At rest Bouldog is a copper wedge with a short tail and oversized digging paws. Mossward looks like a tall bell, with upright leaf ears and a coat that hangs nearly to the ground. Fellstride’s swept ears and crescent tail frame a narrow waist. Compare the three as silhouettes. Their shared diamond and amber eyes tie them to Pebblepup.

The live roster has 174 main forms, three additional adult choices and 16 separate obstacles. Each of the 177 companions has a front pose, a rear pose and a moving pose from each angle. The three starters also have a sleeping pose. Workout feedback uses a family-specific line on signature hits. A motion setting can hold a companion still while the player moves. The study controls show one chosen drawing at a time.

For atlas registration, progression rules and tests see [Wildforms](WILDFORMS.md).

### V13 East Lane

Start with **Places → Potting Shed** after the tour. Four new buildings share a window box errand. The 35 × 38 grid keeps the old doorway coordinates. Culled objects and facades stay outside the active drawing area until the camera approaches. For a quieter scene on desktop, use **Options → Town effects → Light**. Try the two puzzles at camp, visit the League Hall shelf and play Lantern Relay through Sunkist Post.

Run `npm run test:living` for focused checks. The East Lane suite walks each door and puzzle approach, checks patrols with both bridge states and tests all four post-League gates. The [play guide](SUNKIST_REVIEW.md) records manual checks and limits.

### V12.2 South Tunnel

The 23 × 38 town adds the guarded tunnel and a separate entrance for Mill House. Both routes work before and after the pond bridge repair. The far exit leads into Glimmerdeep. Two guards stand at each end. Test clicks on their caps as well as their uniforms, repeat visits through the arch and the three return tiles. Keep guest visits separate from local progress.

### V12.1 Desktop walking

Walking should feel continuous along the main road. On the Sunkist web build, held arrows, WASD, the D-pad and click paths use the same 135 ms step. A new direction interrupts the previous path. The camera moves with the player. A doorway or loss of focus stops held movement.

The **Town effects** setting in Options changes only the presentation. Full keeps wind moving in view. Light reduces weather particles and pauses decorative motion and footprints. In both modes, check that Rowan and Shale keep their schedule, the player can approach a neighbor, and the lantern festival still works. Test both modes on the target computer before making a frame-rate claim.

### Protect the opening

The player loses to Rowan’s evolved Pebblepup at Quest Fitness. Coach Maple gets them home. They wake in their bed. Each guided conversation walks them to the object it describes. The stairs connect both floors. The closet works. Rowan sees the player from a bench outside and leads them around town. He recommends the trails and walks into Garden Cottage with Shale. The player can then go anywhere their progress allows. Keep Rowan a neighbor without a tracking button.

### Nine milestones

| Release | In this build | Before sign-off |
| --- | --- | --- |
| V12 Living Sunkist Lane | Schedules, visible commutes, the pond, four east doors and two changing homes | Check the route on physical phones. |
| V13 Companion Life | Eight temperaments, greetings and fitted expressions for all 177 forms | Review the eye alignment and gestures at phone scale. |
| V14 Battle Overhaul | 286 scripted attacks, move rotation, seven techniques, mastery and three distinct adult hounds | Playtest balance at each pin threshold. |
| V15 Quest Fitness | Stations, demonstrations, records, routines, gear, trainers and Cup | Check movement previews and test each console on native devices. |
| V16 Wilderness | 260 discovery slots, 52 base rooms and 52 hidden galleries, fishing and camp | Verify outdoor distance on device. |
| V17 Adventure Journal | Nine embroidered pockets, folding map, notes, pin history and guide | Test text scaling on more phone sizes. |
| V18 Living World | Seven walkable towns, 24 additional rooms and four outdoor stops, seven errands, weather and 64-bar arrangements | Check the sound mix on phone speakers. |
| V19 The Companion League | Rematch, relay, evolved field partner and four cedar shield matches | Test late-game difficulty with returning players. |
| V20 Connected Adventures | Cards, visits, loans, clubs, relay and permanent account trades | Deploy the account service and test recovery on two physical devices. |

### A release check that matters

Carry an existing save into the new build. Train once, equip a charm and write a journal note. Change the hour, take a walk, recover at camp and return to a different town scene. Quit and reload. Confirm the log, equipment, lesson and story changes survived exactly once. Repeat after an interruption, with reduced motion and with audio off.

Preserve stable species and movement identifiers, full-color source masters and the original save. Keep experimental pixel depth optional. Never let an indoor machine award outdoor distance. Respect rest, alternatives and the player’s choice of pace. The private practice build uses simulated travel and local records. Keep it separate from the ordinary fitness journey. Only tracked game code and current assets belong in the release. Private handoff archives and personal saves stay out of source control.
