---
name: companion-quest-movement-qa
description: Verify Companion Quest movement, sensor fallback, trail progression, gym workout persistence, Quest Credit awards, and the release step-injector gate. Use when changing the distance hook, permissions, GPS, cardio, rewards, save recovery, or release builds.
---

# Companion Quest Movement and Rewards QA

Start in the Companion Quest repository. Read the repository guidance, `docs/STEP_COUNTING.md`, the relevant Game Bible section, and the current code and tests. If docs and implementation disagree, record the mismatch and verify the intended rule before changing behavior.

## Sources to inspect

- `src/state/useDistance.js` and `app.json` for sensor availability, permissions, step baselines, GPS subscriptions, and source handoffs.
- `src/state/distancePolicy.js`, `src/state/economy.js`, and the `COMPLETE_CARDIO` reducer case in `src/state/GameContext.js` for progress, awards, and deduplication.
- The current session and storage code for pause, backgrounding, restore, and completion. Find the paths from the existing tests when needed.
- `package.json`, `eas.json`, and `.github/workflows/web.yml` for the supported test and build commands.

## Run focused checks

From the repository root, use the commands in `package.json` for the checked-out revision. At the revision used to author this skill they include:

```sh
node --import ./tools/register-esm.mjs tools/test_trail_session.mjs
node --import ./tools/register-esm.mjs tools/test_cardio_machines.mjs
node --import ./tools/register-esm.mjs tools/test_hydrate.mjs
```

For changes that span state or release entry points, also run `npm test` with the project's documented dependencies. Read assertions that match source text as source checks. Verify actual UI behavior separately when the change affects player interaction.

## Check the rules

- Eligible outdoor trail movement changes the active trail using the selected route and activity. Check an unselected trail and a gym or ride session separately. Gym and ride data cannot increase trail distance, milestones, or trail-mileage credits.
- GPS and pedometer deltas must not both contribute distance during the same tracked GPS interval. Check start, stop, source swaps, stationary jitter, and leaving or reentering the screen.
- The gym award uses detected active time. The audited formula is zero below 300 seconds and otherwise the lower of 15 and the number of complete 240-second intervals. Check the threshold, cap, and equal eligible time on each machine. Paused, inactive, or background time cannot add active time.
- Completing a qualifying session appends one record and awards credits once for that session ID. Reopen the summary, repeat the finish event, and restart the app. Check the saved workout, balance, and unchanged trail state after each action. Cover deliberately discarded and short sessions.
- Use a development build to drive repeatable progression with the injector where the repo permits it. Inspect an actual release build for the absence of the injector and whether the remaining measurement and permission flows still work.

## Run the device matrix

| Platform | Scenarios |
| --- | --- |
| Physical Android and iPhone | Fresh install, permission allowed or denied, permission revoked and restored through Settings, known walking segment, stationary control, background and resume, force quit and reopen |
| Physical device with accelerometer fallback | Record why fallback activates, check a counted walk and a stationary control, compare power-saving behavior, and document foreground limits |
| Physical device with GPS | Known outdoor segment, denied location, start and stop while step events also arrive, weak or interrupted fixes, and stopping tracking when the session ends |
| Development emulator or simulator | Repeatable gym save and resume, permission UI, duplicate completion, and synthetic location where supported |
| Release web and native builds | Verify the step injector is absent. Report each build type inspected and use physical devices for sensor evidence |

Use a disposable save for deterministic tests. Record build, device and OS, source, before and after distance, trail progress, active time, reward balance, and session record count. Use a short, nonpersonal test route for any captured location evidence. Mark cases as passed, failed, or untested and describe what evidence supports each result.
