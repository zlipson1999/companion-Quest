// The gym cardio contract is visual as well as numeric: the room and player
// remain visible, while real sensor deltas own the in-place exercise cycle.
// Check both the wide-room overlay and the separate phone console.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { CARDIO_MACHINES } from '../src/data/cardioMachines.js';
import { cardioExercisePose, exerciseTrack, EXERCISE_CYCLE_MS, rowerRig, rowStrokeDrive } from '../src/data/cardioExercise.js';

import { EXERCISE_PIXELS_PER_TILE, exercisePixelPath } from '../src/data/cardioPixels.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const gym = read('../src/screens/GymScreen.js');
const world = read('../src/components/WorldScreen.js');
const consoleSource = read('../src/components/CardioConsole.js');
const tileMap = read('../src/components/TileMap.js');
const worldArt = read('../src/components/IllustratedWorld.js');
const cardio = read('../src/screens/useCardio.js');
const distance = read('../src/state/useDistance.js');
const failures = [];

function requireMatch(label, source, pattern) {
  if (!pattern.test(source)) failures.push(label);
}

requireMatch('Gym cardio must render through the in-world overlay', gym, /worldOverlay=\{cardio[\s\S]*?<CardioConsole\s+[\s\S]*?compact/);
requireMatch('Gym cardio must not occupy the status pane', gym, /tour \|\| rush[\s\S]*?: cardio \? null :/);
// The bike animates only when the ride is live AND real GPS movement is
// arriving; every other machine animates only on its own real signal, and a
// paused session animates on none of them. The expressions moved into the
// machine registry when the floor grew to five, so these assert the
// generalized form rather than the old two-machine ternary.
requireMatch('Bike animation must require a live ride and real movement', gym, /machine\.tracking === 'gps'\s*\n?\s*\? !!\(cardio\.gpsStarted && cardio\.phase === 'running' && moving\)/);
requireMatch('Every other machine animates only on its own live signal', gym, /: sessionLive/);
requireMatch('A live session means running AND actually moving', gym, /const sessionLive = !!\(cardio && cardio\.phase === 'running' && machineMoving\)/);
requireMatch('The session summary stops the animation', gym, /done \? \{ type: done\.machineId, active: false[\s,]/);
requireMatch('A timer-only machine animates from logged strokes, not a sensor', gym, /machine\.tracking === 'timer' \? tapPulse : moving/);
// The responsive world no longer has a single fixed percentage. Guard the
// actual contract: the console floats inside the map viewport, has anchored
// gutters, leaves part of the room exposed on phones, and stops growing on a
// desktop. Matching only "absolute" anywhere after the prop declaration could
// accidentally accept the background image while a console moved below it.
const overlayProps = world.match(/\{worldOverlay && !stackedExercise\s*\?\s*<View\b([\s\S]*?)>/)?.[1] || '';
requireMatch('World overlay must be absolutely positioned over the room', overlayProps, /position:\s*'absolute'/);
requireMatch('World overlay must let uncovered room content receive input', overlayProps, /pointerEvents="box-none"/);
requireMatch('Wide overlay remains within the world viewport', world, /<TileMap\b[\s\S]*?highlightTile=\{navigation\.target\}\s*\/>\s*(?:\{veil[\s\S]*?: null\}\s*)?\{worldOverlay && !stackedExercise\s*\?/);
requireMatch('Wide overlay scrolls within its height limit', world, /\{worldOverlay && !stackedExercise\s*\?\s*<View\b[^>]*>\s*<ScrollView\b[^>]*>\s*\{worldOverlay\}\s*<\/ScrollView>/);
requireMatch('On phones, the gym console starts below the world and leaves the upper gameplay area clear', world,
  /<\/View>\s*\{stackedExercise \? <ScrollView testID="gym-cardio-console"[\s\S]*?maxHeight: Math\.min\(height \* 0\.48, 422\)[\s\S]*?\{worldOverlay\}/);
const overlayPercent = Number(overlayProps.match(/\bwidth:\s*'([\d.]+)%'/)?.[1]);
const overlayHeightPercent = Number(overlayProps.match(/\bmaxHeight:\s*'([\d.]+)%'/)?.[1]);
const overlayCap = Number(overlayProps.match(/\bmaxWidth:\s*(\d+(?:\.\d+)?)/)?.[1]);
const overlayLeft = Number(overlayProps.match(/\bleft:\s*(\d+(?:\.\d+)?)/)?.[1]);
const overlayBottom = Number(overlayProps.match(/\bbottom:\s*(\d+(?:\.\d+)?)/)?.[1]);
if (!(overlayPercent > 0 && overlayPercent < 100 && overlayCap > 0 && overlayLeft > 0 && overlayBottom > 0)) {
  failures.push('World overlay needs a percentage width, finite maximum width and visible left/bottom gutters');
} else {
  for (const viewportWidth of [320, 390, 768, 1440]) {
    const width = Math.min(viewportWidth * overlayPercent / 100, overlayCap);
    if (overlayLeft + width > viewportWidth - overlayLeft) {
      failures.push(`World overlay clips its right gutter at ${viewportWidth}px`);
    }
    if (width >= viewportWidth * 0.9) {
      failures.push(`World overlay hides nearly the entire room at ${viewportWidth}px`);
    }
  }
  if (Math.min(1440 * overlayPercent / 100, overlayCap) > 1440 / 2) {
    failures.push('World overlay must leave most of the desktop room visible');
  }
}
if (!(overlayHeightPercent > 0 && overlayHeightPercent < 100)) {
  failures.push('World overlay must cap its height below the map viewport so tall consoles can scroll');
}
requireMatch('Compact console must expose visible moving and stopped states', consoleSource, /moving \? 'MOVING' : 'STOPPED'/);
requireMatch('Compact console must expose a paused state', consoleSource, /paused \? 'PAUSED'/);
requireMatch('Compact bike console must expose its riding state', consoleSource, /moving \? 'RIDING'/);
requireMatch('Pausing must be reachable from the compact console', consoleSource, /label=\{paused \? 'Resume' : 'Pause'\}/);
// There is deliberately NO discard control once a session is running: a
// button next to Finish is a way to lose a hard workout to one tired thumb.
// Check for a rendered control, not the word: the files explain in prose
// why there is no discard, and that explanation must not trip the guard.
const discardControl = /label=(?:"|'|\{`)?Discard/;
if (discardControl.test(consoleSource)) failures.push('the live console must not offer a discard button');
requireMatch('Activity follows current player activity and respects reduced motion', tileMap, /const activityActive = Boolean\(playerActivity\?\.active\) && !reducedMotion/);
requireMatch('Activity frames must return to idle before starting any timer', tileMap, /if \(!activityActive \|\| !pose\)\s*\{\s*setActivityFrame\(0\);\s*return undefined;\s*\}/);
requireMatch('The bike and elliptical keep their existing cadence', tileMap, /legacyPose \? setInterval\(\(\) => setActivityFrame\(\(f\) => \(f === 1 \? 2 : 1\)\)/);
requireMatch('The player and the machine receive the same drive phase', tileMap,
  /phase: activityCycle,[\s\S]*?exercise: exerciseMs[\s\S]*?machineMotion=\{machineMotion\}/);
const equipment = read('../src/components/CardioMachineParts.js');
requireMatch('The mounted exercise uses the actual machine phase and ink bounds', equipment,
  /<CardioExerciseSprite type=\{type\} ink=\{ink\} tileSize=\{s\} phase=\{phase\}/);
requireMatch('Equipment motion applies to the mounted gym machine', worldArt, /map\.id === 'gym' && object\.mount && object\.name === machineMotion\?\.type/);

// Execute the actual effect with controlled timers, including its derived
// predicate and dependency list. This catches an idle branch that looks right
// in isolation but still starts a timer or leaves the previous cycle running.
const poseSource = tileMap.match(/const CARDIO_STANCE = \{[\s\S]*?\nconst CARDIO_POSE = [^\n]+/)?.[0];
const activityEffect = tileMap.match(/const activityType = playerActivity\?\.type;[\s\S]*?useEffect\(\(\) => \{[\s\S]*?\}, \[pose, activityActive, activityCycle, exerciseMs, legacyPose\]\);/)?.[0];
if (!poseSource || !activityEffect) {
  failures.push('The live activity effect must remain testable and rerun on both machine and movement changes');
} else {
  try {
    const runActivity = (playerActivity, initialFrame = 2, reducedMotion = false, platform = 'ios') => {
      const result = { frame: initialFrame, timers: new Map(), dependencies: null, cleanup: null, motion: false, cycle: null };
      let nextTimer = 0;
      runInNewContext(poseSource + '\n' + activityEffect, {
        playerActivity, reducedMotion, CARDIO_MACHINES, EXERCISE_CYCLE_MS,
        activityCycle: { setValue: (value) => { result.cycle = value; } },
        Easing: { linear: 'linear' }, Platform: { OS: platform },
        Animated: {
          timing: (_, options) => options,
          loop: (options) => ({ start: () => { result.motion = options; }, stop: () => { result.motion = false; } }),
        },
        useEffect: (effect, dependencies) => {
          result.dependencies = Array.from(dependencies);
          result.cleanup = effect();
        },
        setActivityFrame: (value) => { result.frame = typeof value === 'function' ? value(result.frame) : value; },
        setInterval: (tick, ms) => { const id = ++nextTimer; result.timers.set(id, { tick, ms }); return id; },
        clearInterval: (id) => result.timers.delete(id),
      });
      return result;
    };
    for (const activity of [undefined, null, {}, { type: 'bike' }, { type: 'bike', active: false }]) {
      const idle = runActivity(activity);
      assert.equal(idle.frame, 0, 'Missing or inactive activity resets a previous stride to idle');
      assert.equal(idle.dependencies[1], false, 'Inactive activity has a false live-state dependency');
      assert.equal(idle.timers.size, 0, 'Idle activity never schedules animation');
      assert.equal(idle.cleanup, undefined, 'Idle activity exits before the live timer branch');
    }
    for (const type of ['treadmill', 'bike', 'rower', 'stairclimber', 'elliptical']) {
      const live = runActivity({ type, active: true });
      assert.ok(live.dependencies[0] && live.dependencies[1] === true, 'Machine and movement changes both rerun the effect');
      const machine = CARDIO_MACHINES.find(({ id }) => id === type);
      assert.equal(live.dependencies[0].facing, machine.pose.facing, 'The mount and animation face the same way');
      assert.equal(live.motion.toValue, 1, 'The engine advances a single forward phase');
      assert.ok(live.motion.useNativeDriver && live.motion.easing === 'linear');
      assert.equal(runActivity({ type, active: true }, 2, false, 'web').motion.useNativeDriver, false,
        'Web keeps looping when the native animation module is unavailable');
      if (EXERCISE_CYCLE_MS[type]) {
        assert.equal(live.timers.size, 0, 'Articulated exercise does not use walking-frame timers');
        assert.equal(live.motion.duration, EXERCISE_CYCLE_MS[type]);
      } else {
        assert.ok(live.dependencies[0].height > 0, 'Each remaining machine has a fitted body stance');
        assert.equal(live.frame, 1);
        assert.equal(live.timers.size, 1, 'The bike and elliptical each own one stride timer');
        const timer = [...live.timers.values()][0];
        assert.equal(timer.ms, machine.pose.ms, 'The stride takes its cadence from the machine registry');
        assert.equal(live.motion.duration, timer.ms * 2);
        timer.tick();
        assert.equal(live.frame, 2);
        timer.tick();
        assert.equal(live.frame, 1);
      }
      live.cleanup();
      assert.equal(live.timers.size, 0, 'Stopping or changing activity clears the previous timer');
      assert.equal(live.motion, false, 'Cleanup stops the native body motion');
      assert.equal(live.cycle, 0, 'Cleanup returns the body to its resting position');
      const stopped = runActivity({ type, active: false }, live.frame);
      assert.equal(stopped.frame, 0, 'Stopping a live machine immediately restores the idle pose');
      assert.equal(stopped.timers.size, 0, 'Stopped movement never restarts the timer');
      assert.equal(runActivity({ type, active: true }, 2, true).timers.size, 0, 'Reduced motion stays still');
    }
  } catch (error) {
    failures.push('Live activity effect behavior: ' + error.message);
  }
}
assert.deepEqual(CARDIO_MACHINES.map(({ pose }) => pose.facing), ['up', 'left', 'left', 'up', 'left'], 'Mounts face their drawn equipment');
const px = 1 / EXERCISE_PIXELS_PER_TILE;
assert.equal(exercisePixelPath([[0, 0], [2 * px, 0], [2 * px, 2 * px], [0, 2 * px]], { fill: true }),
  'M0 0h2v1h-2zM0 1h2v1h-2z', 'Filled pixel shapes are drawn in integer horizontal spans');
assert.equal(exercisePixelPath([[0, 0], [4 * px, 4 * px]], { strokeWidth: px }),
  'M0 0h1v1h-1zM1 1h1v1h-1zM2 2h1v1h-1zM3 3h1v1h-1z',
  'A thin diagonal forms square steps across platforms');

// Validate contacts throughout the loop, including the hand-off between the
// two stair treads and the brief airborne phase of the running stride.
const ink = { x: 0.1, y: 0.2, width: 2, height: 1.25 };
const rig = rowerRig(ink);
const stairTrack = exerciseTrack('stairclimber', ink);
const belt = exerciseTrack('treadmill', ink);
let airborne = 0;
const climbingFeet = new Set();
for (let i = 0; i < 32; i += 1) {
  const phase = i / 32;
  const row = cardioExercisePose('rower', ink, phase);
  const drive = rowStrokeDrive(phase);
  assert.deepEqual(row.legs.map(({ end }) => end), rig.feet);
  assert.equal(row.hips[0], rig.seatX + drive * rig.seatTravel);
  assert.ok(row.arms.every(({ end }) => end[0] === rig.handleX + drive * rig.handleTravel));
  assert.ok(row.hips[1] < rig.seatY && row.legs.every(({ end }) => end[1] > rig.seatY));
  const climb = cardioExercisePose('stairclimber', ink, phase);
  const stance = climb.legs.findIndex(({ planted }) => planted);
  climbingFeet.add(stance);
  assert.equal(climb.legs.filter(({ planted }) => planted).length, 1);
  const tread = (climb.legs[stance].end[1] + 0.025 - stairTrack.y) / stairTrack.spacing - stairTrack.advance * phase;
  assert.ok(Math.abs(tread - Math.round(tread)) < 1e-7, 'The stair foot follows its moving tread');
  const run = cardioExercisePose('treadmill', ink, phase);
  if (run.legs.every(({ planted }) => !planted)) airborne += 1;
  const next = cardioExercisePose('treadmill', ink, phase + 0.01);
  for (const [index, foot] of run.legs.entries()) {
    if (foot.planted && next.legs[index].planted) {
      const delta = next.legs[index].end[1] - foot.end[1];
      assert.ok(Math.abs(delta - 0.01 * belt.advance * belt.spacing) < 1e-7,
        'The planted running foot travels at belt speed');
    }
  }
}
assert.deepEqual([...climbingFeet], [0, 1]);
assert.ok(airborne > 0, 'Each running stride has an airborne flight phase');
const catchPose = cardioExercisePose('rower', ink, 0);
const finishPose = cardioExercisePose('rower', ink, 0.4);
assert.ok(catchPose.legs[1].joint[1] < catchPose.hips[1] && finishPose.legs[1].joint[1] > finishPose.hips[1]);
assert.ok(catchPose.arms[1].joint[0] < catchPose.shoulders[0] && finishPose.arms[1].joint[0] > finishPose.shoulders[0]);

// The summary is where hand-entered totals are asked for: off the machine,
// stopped, reading its display.
const summary = read('../src/components/CardioSummary.js');
requireMatch('The summary must label hand-entered figures as hand-entered', summary, /ENTERED BY HAND/);
requireMatch('The summary must show the credits the session earned', summary, /Quest Credits/);
if (discardControl.test(summary)) failures.push('the completion summary must not offer a discard button');
requireMatch('Saving is the only way off the summary', summary, /Save session/);

const gpsHold = Number(cardio.match(/GPS_MOVING_MS\s*=\s*(\d+)/)?.[1]);
const gpsInterval = Number(distance.match(/timeInterval:\s*(\d+)/)?.[1]);
if (!(gpsHold > gpsInterval)) {
  failures.push(`bike movement hold (${gpsHold}ms) must bridge the GPS sample interval (${gpsInterval}ms)`);
}

if (failures.length) {
  console.error(`FAIL ${failures.length} gym-cardio UI check(s):`);
  failures.forEach((line) => console.error(`  ${line}`));
  process.exit(1);
}

console.log('ok     responsive, scrollable overlay keeps all five machines reachable; animation follows live activity');
