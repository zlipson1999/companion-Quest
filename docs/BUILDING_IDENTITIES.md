# Building identities

## V28 · Towns with individual places

Every enterable building should communicate its work before the player opens
the door. Its silhouette, materials, porch or service yard should support its
interior. A changed name or roof color alone does not establish a new place.

The regional rooms keep their authored floor plans and established services.
Each now also has one **working feature** that can be operated inside the room.
These are short local interactions: turning a prism, raising shutters, changing
a pendulum, weaving a ribbon or balancing a loading model. They visibly change
the object and explain something about the building's daily use. They do not
grant exercise credit, inventory, trail progress or another reward.

## Sunkist Lane

These eight buildings already have their own playable purpose. Their services,
story milestones and companion connections remain part of their identities.

| Building | Visible identity | What makes the visit different |
| --- | --- | --- |
| Home | A two-floor house with its own porch and bedroom | The aligned stairs, bedroom closet and furnishing choices make it the player's personal place. |
| Quest Fitness | A working neighborhood gym with separate training areas | Real exercise, cardio machines, move learning and Rowan's matches belong to the equipment and people inside. |
| Garden Cottage | A planted cottage with a shared garden table | Rowan's flask refill, the cookbook, Creature Index, trail almanac and quiet meditation nook occupy different stations. |
| Mill House | A musician's home beside the southern road | Kit teaches the cave call; the fiddle case and sheet music explain the family's connection to Sunkist. |
| Potting Shed | A greenhouse and seed-library work area | Nia provides mint for the window-box errand, garden planning and passage supplies. |
| Beck's Workshop | A cedar workshop with patterns and offcuts | The player builds the planter, chooses furniture and obtains cave repair supplies. |
| Finch's Wagon | A postal wagon with sorting slots and parcel storage | Finch handles letters, tying the parcel cord and the Sunkist Post. |
| League Hall | A champions' gallery with a planted window | The planter errand ends here; the records connect to the League and Rowan's relay. |

## Alder Reach

| Building | Architectural character | Working feature and controls | Main service retained |
| --- | --- | --- | --- |
| Harbor Gym | Rowing-shed proportions, broad harbor windows and a tide marker | **Harbor tide gauge:** turn the dial between low, rising and high water; its float moves beside the landing steps. | Cardio workouts and Captain Lio's challenge. |
| Bluebell Inn | Blue bell, shuttered sea rooms and a sheltered arrival porch | **Harbor shutters:** open each of three views independently to reveal boats, buoy and lighthouse. | Rest, healing and a saved return point. |
| Tide Observatory | Copper dome and a sunlit glass-working bay | **Prism bench:** rotate the prism and watch the beam separate and fold across the measuring card. | Sea-glass research, sightings and beacon-lens work. |
| Lighthouse | Round keeper's tower and faceted upper lantern | **Lantern cutaway:** turn the model across harbor, cliff and open-water sectors. | The keeper's actual signal puzzle and rare encounter. |

## Pinecross

| Building | Architectural character | Working feature and controls | Main service retained |
| --- | --- | --- | --- |
| Pine Ranger Lodge | Gear porch, casting table and a broad training bay | **Track casting tray:** compare forked, round-paw and feather traces; the cast changes with the selection. | Strength training, tracking and Ranger Jules's challenge. |
| Fircone Inn | Two bunk wings sharing a central hearth | **Hearth air lever:** move the draft from banked embers to evening and cooking fires. | Rest, healing and a saved return point. |
| Watermill | Waterwheel, timber store and a gear-cutting loft | **Gear testing jig:** turn two meshed cedar wheels and follow their paint marks. | Cedar work and the replacement signal gear. |
| Signal Cabin | Listening horns, signal mast and a receiving bay | **Valley echo receiver:** tune separately to mill, river and ridge; the receiver diagram changes with the channel. | The repaired mountain signal and its encounter. |

## Fenlight

| Building | Architectural character | Working feature and controls | Main service retained |
| --- | --- | --- | --- |
| Marsh Hide | A low observation building with adjustable viewing slits | **Listening shutters:** aim at the reed bed, pool or sky and inspect the different view. | Ivo's local story and signal book. |
| Bird Sanctuary | A screened nesting annex with a quiet delivery aisle | **Nest camera:** switch among willow basket, reed shelf and old stump without approaching the nests. | Pip's daily sanctuary task. |
| Reed Nest | Reed eaves, a dry sleeping nook and rain-chain basin | **Rain chain:** guide water from the roof cup through the middle cup into the garden basin. | Lark's rest and save service. |
| Lane Taxi | A raised dispatch hut with a dry-boot shelf | **Flood marker:** raise the model waterline to see why the hut and approach stand above the lower road. | Taxi dispatch to eligible visited stops. |

## Coppervale

| Building | Architectural character | Working feature and controls | Main service retained |
| --- | --- | --- | --- |
| Signal Archive | A records wing and old timetable mechanism | **Historic timetable drum:** turn archived cards for freight, market coach and last arrival. These are clearly historical, not live schedules. | Nessa's story and signal book. |
| Clock Works | A tall pendulum bay visible from the street | **Pendulum bench:** change the rod's length and see how much clearance each model needs. | Bram's daily clock task. |
| Switchback Inn | A retired carriage fitted as a quiet sleeping wing | **Carriage blind:** raise the canal, garden and signal blinds independently. | Bo's rest and save service. |
| Lane Taxi | A converted goods office with a luggage-weighing bay | **Luggage scale:** load either pan, observe the tilt and clear the cases to begin again. | Taxi dispatch to eligible visited stops. |

## Amberwick

| Building | Architectural character | Working feature and controls | Main service retained |
| --- | --- | --- | --- |
| Finish Line Studio | A practice floor and ribbon-weaving room | **Finish ribbon loom:** choose three independent colored strands and see the woven ribbon change. | Vale's local story and signal book. |
| Cider Press | An open fruit-receiving bay, press shed and bottling side | **Press cutaway:** turn the screw through fruit loading, pressing plate and bottle channel. | Alba's daily harvest task. |
| Honeycomb House | A hexagonal honeyglass sunroom facing the orchard | **Honeyglass window:** rotate amber, green and rose panes through the rosette. | Cora's rest and save service. |
| Lane Taxi | A harvest-coach canopy and basket-loading rack | **Harvest balance:** place baskets on either side and balance the demonstration load. | Taxi dispatch to eligible visited stops. |

## Ringhaven

| Building | Architectural character | Working feature and controls | Main service retained |
| --- | --- | --- | --- |
| Signal Library | A tide-chart reading gallery above the inlet | **Tide projection:** compare low, turning and high water over the same roots and raised landing. | Sela's story and signal book. |
| Chart Room | A projecting compass bay with clear sightlines | **Bearing instrument:** rotate from the red buoy to the mangrove gap and sheltered dock. | Ori's daily charting task. |
| Tidepool House | A book-exchange porch and sleeping rooms above the water | **Story exchange:** open travelers' stories marked by cedar, a blue ribbon and a pressed apple leaf. | Ren's rest and save service. |
| Lane Taxi | A dock dispatch pavilion with flags, lantern and rope storage | **Dock signal model:** operate approach flag, landing lamp and departure pennant independently. | Taxi dispatch to eligible visited stops. |

## Implementation and checks

`src/data/buildingIdentity.js` owns all 24 regional identities and their local
control states. `src/data/venueDiagrams.js` owns their distinct native-vector
instrument diagrams. `src/components/VenueFeature.js` renders the controls and
the small furniture-mounted prop. The room compiler replaces one decorative
interaction in each room with that building's feature, while retaining the
staff and main service. It asserts exactly one mounted feature per room.

The diagrams are instrument views, not replacement world paintings. The
town's architectural art and the room's floor plan establish the physical
building; these controls explain a piece of its work.

Feature settings last while their panel is open. Closing and reopening a panel
returns its instrument to the initial demonstration state. No game-state
action is dispatched, so operating an exhibit cannot change fitness records,
earned progress, the save version or the reward economy.

Run `node --no-warnings --import ./tools/register-esm.mjs tools/test_building_features.mjs`.
It walks to every signature fixture, checks its actual interaction and rendered
metadata, verifies main services and exits, explores all bounded control states,
and mounts the real panel callbacks. The release verification is recorded in
`docs/CONTINUATION.md`.
