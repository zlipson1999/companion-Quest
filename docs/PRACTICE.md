# Browser practice adventure

Open the app with `?practice=1`, or choose **Try a practice adventure** on
the title screen. This is a separate browser journey for exploring the game
without a phone step counter. Native apps and the normal browser journey keep
the real-movement rules unchanged.

The practice journey begins with level-one Sproutle, Emberkit, and Dewbble,
the first trail, five sample Kinship Knots, and 40 sample Quest Credits.
Training history starts empty. Introductory lessons are marked complete so a
tester can immediately explore the world, tools, and companion systems.

## What works

- Trail buttons supply bounded sample steps through the existing distance,
  encounter, milestone, and exercise-challenge flow.
- Each gym cardio machine has **Start sample activity**. This supplies step,
  ride, or rowing-stroke signals in real time through the existing session
  accounting. Pausing, backgrounding, finishing, and leaving stop simulation.
  The regular active-time minimum and reward formula still apply.
- Workouts, habits, quests, companion growth, the shop, and session history
  operate on this sample journey. Coach answers locally from its sample data.
- A persistent banner labels every screen. **Reset practice** resets only
  practice after confirmation; **Exit practice** reloads the normal journey.

## Isolation contract

`src/state/practice.js` fixes the mode once per page load. It requires both a
browser document and the exact `practice=1` query value. Changing query text
without reloading cannot redirect an in-flight write.

| Data | Normal journey | Practice journey |
| --- | --- | --- |
| Save | `companionquest:save:v1` | `companionquest:practice:save:v1` |
| Interrupted cardio | `companionquest:cardio-draft:v1` | `companionquest:practice:cardio-draft:v1` |
| Account / cloud / friends | Existing configured behavior | Disabled |

Practice saves carry `meta.practice: true`. Storage rejects a payload that
belongs to the other namespace. Cloud uploads reject sample data even outside
practice. Practice never loads or writes the real account, never restores a
cloud save, and cannot call the friends API or the remote coach. Sensor and
GPS subscriptions remain disabled in practice.

The original `__DEV__` sensor injector remains development-only. Practice
uses a separate, mode-guarded input; it does not expose fake movement in the
normal game or contribute sample rewards to real fitness records.

## Verification

Run `node --import ./tools/register-esm.mjs tools/test_practice.mjs`. It checks
mode selection, separate keys, bounded input, reset protection, rejected
cross-mode payloads, blocked account reads/writes and cloud, friends, and
coach requests, and preservation of normal saving and configured requests.
The existing cardio and trail tests verify the unchanged
accounting pipeline. Physical step counters, GPS, and account-provider flows
still require real-device testing outside practice.
