// A lesson belongs to the exercise that unlocked it. Related lifts can teach
// different skills even when their equipment-free versions share a log entry.
// Keep the target, unit and cue together so every variant plays the same way.
import { getMovement } from './movements';
import { LANE_WARMUP_ID } from './workouts';

function lessons(movementId, target, power, blurb, sources) {
  const exercise = getMovement(movementId);
  return Object.entries(sources).map(([gymId, name]) => ({
    id: 'gym-' + gymId,
    gymId,
    gymName: getMovement(gymId).name,
    name,
    exercise: exercise.name,
    movementId,
    kind: exercise.unit === 'seconds' ? 'hold' : 'reps',
    target,
    power,
    blurb,
  }));
}

export const GYM_MOVES = [
  // Presses and pulls
  ...lessons('pushup', 6, 21, 'Push the floor away. Knees down or a wall both count.', {
    pushup: 'Flint Flash', widepushup: 'Wing Burst', declinepushup: 'High Tide',
    dbbench: 'Twin Flare', bbbench: 'Boulder Break', chestpressmachine: 'Gate Crash',
    archerpushup: 'Willow Arc',
  }),
  ...lessons('kneepushup', 6, 19, 'Keep hips in line with knees and shoulders, or use a wall.', {
    kneepushup: 'Moss Spring', diamondpushup: 'Gem Spark', sphinxpushup: 'Sphinx Paw',
    dbfloorpress: 'Flame Bloom', bbclosegrip: 'Crystal Fang', paralleldip: 'Brook Vault',
    dbtricepext: 'Tail Flick', cabletriceps: 'Reed Snap',
  }),
  ...lessons('wallpushup', 8, 18, 'Press away from the wall. Step closer for a lighter push.', {
    wallpushup: 'Maple Palm', inclinepushup: 'Hill Spark', bandchestpress: 'Vine Snap',
    dip: 'Acorn Pop', bandpressdown: 'Fern Flick', dbfly: 'Petal Fan',
    cablefly: 'Dawn Wings', sledpush: 'Snow Plow',
  }),
  ...lessons('armcircles', 15, 17, 'Draw small circles with your arms. Seated works too.', {
    armcircles: 'Sun Ring', dblateral: 'Sky Ripple', dbrearfly: 'Moth Wings',
    dbshrug: 'Pebble Roll', bbshrug: 'Crag Roll', bandlateral: 'Leaf Halo',
    kbhalo: 'Moon Ring', dbfrontraise: 'Sunrise Arc', cablelatraise: 'Mist Wings',
    bandpassthrough: 'Rainbow Loop', dbcurl: 'Twin Swirl', bbcurl: 'Iron Orbit',
    dbhammer: 'Forge Spark', cablecurl: 'Whirlpool', bandcurl: 'Ivy Coil',
    dbconcentration: 'Spiral Seed', battlerope: 'Storm Pulse',
  }),
  ...lessons('shoulderopener', 15, 17, 'Open your arms, palms up. Relax your shoulders and breathe.', {
    shoulderopener: 'Morning Bloom', pullup: 'Sky Claw', scapularpull: 'Finch Wing',
    chinup: 'Cloud Hook', negativepullup: 'Dusk Dive', hang: 'Vine Swing',
    latpulldown: 'Cloudfall', bandpullapart: 'Briar Split', bandfacepull: 'Leaf Veil',
    dbpullover: 'Nightfall',
  }),
  ...lessons('sidebend', 8, 18, 'Reach up and lean gently to each side in turn. Seated is fine.', {
    sidebend: 'Willow Sway', pikepress: 'Peak Ray', wallhandstand: 'Skyroot',
    bboverhead: 'Summit Star', dbshoulderpress: 'Twin Peaks', dbzpress: 'Zenith',
    kbcleanpress: 'Comet Rise', kbsnatch: 'Falling Star', dbwaiter: 'Star Carry',
    bandshoulderpress: 'Branch Lift', shoulderpressmachine: 'Cloud Crest',
  }),
  ...lessons('superman', 6, 19, 'Lie face down and lift your chest a little, or sit tall and draw elbows back.', {
    row: 'Brook Pull', dbrow: 'River Hook', dbbentrow: 'River Bend', bbrow: 'Tidal Pull',
    bandrow: 'Creek Curl', kbrow: 'Anchor Haul', rowerg: 'Riptide',
    seatedrow: 'Undertow', towelrow: 'Otter Tug', superman: 'Hawk Glide',
    backextmachine: 'Condor Glide',
  }),

  // Steps, squats and hinges
  ...lessons('squat', 8, 20, 'Sit your hips back and rise. A small bend counts.', {
    squat: 'Oak Stomp', sittostand: 'Sprout Pop', pistolbox: 'Lone Pine',
    dbthruster: 'Rocket Root', bbsquat: 'Quarry Quake', bbfrontsquat: 'Ridge Ram',
    legpress: 'Magma Step', bandsquat: 'Vine Spring', hacksquat: 'Granite Drop',
    squatjump: 'Leaf Launch', burpee: 'Ash Burst', burpeebroad: 'Meteor Hop',
    dbdevilpress: 'Blaze Leap', bbpushpress: 'Crater Pop',
  }),
  ...lessons('sumosquat', 8, 20, 'Use a comfortable wide stance. A shallow squat works.', {
    sumosquat: 'Cedar Stomp', dbgoblet: 'Honey Drop', kbgoblet: 'Amber Drop',
    cossack: 'Bear Stance', adductormachine: 'Stone Seal',
  }),
  ...lessons('lunge', 6, 20, 'Step back on alternating feet. Tap a toe back for a lighter version.', {
    lunge: 'Fox Retreat', dblunge: 'Twin Tracks', bblunge: 'Thunder Stride',
    curtsylunge: 'Doe Bow', walkinglungetwist: 'Briar Turn',
  }),
  ...lessons('forwardlunge', 6, 20, 'Alternate short steps forward, bending as little as you like.', {
    forwardlunge: 'Fox Pounce', splitsquat: 'Forked Path', bulgarian: 'Cliff Step',
    dbsplitsquat: 'Ravine Leap', spiderman: 'Web Reach',
  }),
  ...lessons('sidelunge', 6, 20, 'Step to each side in turn. A small side step also counts.', {
    sidelunge: 'Dune Dodge', skater: 'Ice Drift', bandmonster: 'Bramble Run',
    abductormachine: 'Shell Split', legswingside: 'Tail Sweep', carioca: 'Cave Weave',
  }),
  ...lessons('wallsit', 12, 20, 'Lean lightly against a wall. A slight bend is plenty.', {
    wallsit: 'Iron Foundation', legextension: 'Rock Shelf',
  }),
  ...lessons('calfraise', 10, 18, 'Lift and lower both heels together. Try it seated if you like.', {
    calfraise: 'Tiptoe Tap', singlecalf: 'Crane Step', donkeycalf: 'Mule Kick',
    calfmachine: 'Stone Spike', dbcalfraise: 'Twin Spires', jumprope: 'Skip Spark',
    pogo: 'Pond Hop', anklebounce: 'Dew Bounce', tuckjump: 'Star Hop',
  }),
  ...lessons('hipbridge', 8, 19, 'Lie on your back with knees bent. Raise hips a little, or squeeze your glutes.', {
    hipbridge: 'Moss Arch', singlebridge: 'Rainbow Rise', bbhipthrust: 'Lava Arch',
    reverseplankraise: 'Moon Bridge', frogpump: 'Frog Splash',
    nordiceccentric: 'Frost Curl', legcurl: 'Root Curl', cablepullthrough: 'River Arch',
  }),
  ...lessons('glutemarch', 6, 20, 'Lift your hips and alternate lifting each foot. A tiny heel lift counts.', {
    glutemarch: 'Pebble Path',
  }),
  ...lessons('goodmorning', 8, 19, 'Soften knees and tip forward from the hips. A small bow counts.', {
    goodmorning: 'Dawn Bow', bbgoodmorning: 'Sun Salute', dbrdl: 'Talon Dip',
    bbrdl: 'Falcon Dip', bbdeadlift: 'Bedrock Rise', kbdeadlift: 'Geode Lift',
    kbswing: 'Acorn Swing', bandgoodmorning: 'Bud Bow', banddeadlift: 'Thorn Lift',
    skierg: 'Snow Sweep',
    inchworm: 'Caterpillar', downdogpedal: 'Paw Stretch',
  }),
  ...lessons('singleleg', 6, 19, 'Reach forward on alternating legs. Keep your back toes down for balance.', {
    dbsinglerdl: 'Heron Dip', singleleg: 'Heron Reach',
  }),
  ...lessons('glutekickback', 6, 19, 'On all fours, raise one heel at a time. Or step a foot back standing.', {
    glutekickback: 'Foal Kick',
  }),
  ...lessons('firehydrant', 6, 19, 'From all fours, lift a bent knee to the side. Or tap a foot out standing.', {
    firehydrant: 'Pup Kick', bandclamshell: 'Pearl Pop',
  }),

  // Core
  ...lessons('plank', 12, 21, 'Keep a steady line. Try it with knees down or hands on a wall.', {
    plank: 'Oak Guard', plankupdown: 'Oak Rampart', bearcrawl: 'Bear Guard',
    palloffhold: 'Deep Roots', bandpallof: 'Tangled Roots', farmerbw: 'Trail Shield',
    hollowhold: 'Shell Ward',
    lsit: 'Ice Shelf', crabwalk: 'Crab Guard',
  }),
  ...lessons('sideplank', 12, 21, 'Use bent knees if you like. Switch sides halfway through.', {
    sideplank: 'Reef Guard', copenhagen: 'Coral Wall',
  }),
  ...lessons('shouldertap', 8, 20, 'From a plank, tap the opposite shoulder in turn. Knees down is fine.', {
    shouldertap: 'Rain Tap', dbrenegade: 'Rogue Tap', kbturkish: 'Phoenix Rise',
  }),
  ...lessons('deadbug', 6, 19, 'On your back, reach opposite arm and leg. Heel taps alone work too.', {
    deadbug: 'Beetle Flip', legraise: 'Fern Frond', flutterkick: 'Fin Flurry',
    vup: 'Valley Fold', hollowrock: 'Shell Roll',
  }),
  ...lessons('bicyclecrunch', 8, 20, 'Alternate twists toward the opposite knee. Gentle seated twists count too.', {
    bike: 'Wheel Whirl', bicyclecrunch: 'Cyclone',
  }),
  ...lessons('birddog', 6, 19, 'On all fours, reach opposite hand and foot. Try just the hand.', {
    birddog: 'Sparrow Scout', scorpion: 'Sting Arc',
  }),
  ...lessons('russiantwist', 8, 18, 'Sit tall with feet down. Gently turn left, then right.', {
    russiantwist: 'Seed Twirl', cablewoodchop: 'Timber Twist', kbfigure8: 'Twin Eddies',
  }),

  // Footwork and cardio
  ...lessons('marchinplace', 15, 18, 'Alternate steps at your pace. Seated marching counts too.', {
    marchinplace: 'Trail Beat', bagcarry: 'Pack March', dbfarmer: 'Harvest Run',
    dbsuitcase: 'Parcel Dash', kbracked: 'Caravan', kbsuitcase: 'Courier Run',
    treadmillrun: 'Swift Tracks', shuttlerun: 'Flash Return',
  }),
  ...lessons('highknees', 12, 19, 'Lift alternate knees and swing opposite arms. A low, easy march works.', {
    highknees: 'Hare Dash', mountain: 'Peak Rush', elliptical: 'Mist Glide',
  }),
  ...lessons('buttkicks', 12, 18, 'Lift alternate heels behind you. Take walking steps if you like.', {
    buttkicks: 'Foxtrot', walkingquadpull: 'Fawn Step',
  }),
  ...lessons('standingkneeraise', 10, 18, 'Alternate knees. Gentle toe taps or seated lifts count.', {
    standingkneeraise: 'Thistle Kick', hangingkneeraise: 'Vine Kick', stepup: 'Hill Hike',
    dbstepup: 'Twin Steps', boxstepover: 'Stump Skip', stairclimb: 'Summit Dash',
  }),
  ...lessons('walkingkneehug', 6, 18, 'Take small steps, lifting each knee in turn. Skip the hug for balance.', {
    walkingkneehug: 'Cub Hug', walkingcradle: 'Nest Swing',
  }),
  ...lessons('legswingfront', 8, 18, 'Swing each foot gently forward and back. Toe taps count too.', {
    legswingfront: 'Breeze Kick', toysoldier: 'Pine March',
  }),
  ...lessons('jumpingjack', 8, 19, 'Reach out and back. Step one foot out at a time to skip the jump.', {
    jumpingjack: 'Solar Burst',
  }),
  ...lessons('shadowbox', 12, 18, 'Alternate easy reaches into the air. Standing or seated works.', {
    shadowbox: 'Paw Flurry',
  }),

  // Mobility
  ...lessons('standingpike', 6, 17, 'Soften your knees, fold a little and return slowly. Keep breathing.', {
    standingpike: 'Petal Fold',
  }),
  ...lessons('hamstretch', 15, 17, 'Soften both knees and tilt gently from the hips. Keep breathing.', {
    hamstretch: 'Clover Fold',
  }),
  ...lessons('childspose', 15, 17, 'From kneeling, sit back and reach forward. A seated reach works too.', {
    childspose: 'Quiet Bud',
  }),
  ...lessons('hipcircles', 8, 17, 'Trace gentle circles with your hips. Switch direction halfway.', {
    hipcircles: 'Fairy Ring', hipopener: 'Lotus Turn', hipflexorrock: 'Fern Rock',
    couchstretch: 'Lily Curl', dynamicpigeon: 'Dove Dance', kbwindmill: 'Wind Spinner',
  }),
  ...lessons('torsotwist', 12, 17, 'Turn your shoulders gently side to side. Seated works too.', {
    torsotwist: 'Maple Twist', worldsgreatest: 'Globe Spin',
  }),
  ...lessons('threadneedle', 6, 18, 'Reach under your opposite arm from all fours, or reach across seated.', {
    threadneedle: 'Silk Thread',
  }),
  ...lessons('openbook', 6, 18, 'Lie on your side and open your top arm. Or open one arm at a time seated.', {
    openbook: 'Page Turn', thoracicrotation: 'Gale Turn',
  }),
  ...lessons('calfrocker', 8, 17, 'Roll gently from heels to toes. Seated is fine.', {
    calfrocker: 'Tide Rock',
  }),
  ...lessons('ankledorsi', 8, 17, 'Keep your heels down and rock your knees forward gently. Try it seated.', {
    ankledorsi: 'Pebble Tilt',
  }),
  ...lessons('catcow', 6, 17, 'On all fours or sitting tall, gently round and release your back.', {
    catcow: 'Kitten Curl',
  }),
  ...lessons('neckrolls', 12, 17, 'Relax your shoulders. Tilt your head gently from one side to the other.', {
    neckrolls: 'Dew Roll',
  }),
  ...lessons('wristcircles', 12, 17, 'Draw little circles with your hands. Keep your shoulders easy.', {
    wristcircles: 'Firefly Loop',
  }),
];

const bySource = new Map(GYM_MOVES.map((move) => [move.gymId, move]));
const learnedIds = new Set(GYM_MOVES.map((move) => move.id));

export function gymMoveFor(gymId) {
  return bySource.get(gymId) || null;
}

export function normalizeGymMoves(ids) {
  return Array.isArray(ids) ? [...new Set(ids.filter((id) => learnedIds.has(id)))] : [];
}

const CARDIO = new Map([
  ['treadmill', 'treadmillrun'], ['bike', 'bike'], ['rower', 'rowerg'],
  ['stairclimber', 'stairclimb'], ['elliptical', 'elliptical'],
]);

export function cardioGymId(machineId) {
  return CARDIO.get(machineId) || null;
}

// Maple's easier options teach the same lesson. Only completed stages count.
const MAPLE = ['marchinplace', 'squat', 'wallpushup', 'standingkneeraise', 'standingpike'];

export function mapleGymId(stageIndex) {
  return Number.isInteger(stageIndex) ? MAPLE[stageIndex] || null : null;
}

// Routine text is for the player. Use stable exercise IDs for saves, one per
// exercise regardless of sets, sides or rounds. When a step suggests options,
// the first named movement anchors the lesson. Rest and coaching cues earn none.
const LEG_PRIMER = ['calfrocker', 'cossack', 'hipflexorrock', 'walkingquadpull', 'glutemarch', 'squat'];
const ROUTINES = new Map([
  ['mobility', ['neckrolls', 'armcircles', 'standingpike', 'hipcircles']],
  [LANE_WARMUP_ID, ['marchinplace', 'shoulderopener', 'calfraise', 'calfrocker']],
  ['strength', ['pushup', 'squat', 'lunge', 'plank']],
  ['hiit', ['jumpingjack', 'highknees', 'burpee']],
  ['warmup', ['walkingkneehug', 'walkingquadpull', 'toysoldier', 'walkinglungetwist']],
  ['core', ['deadbug', 'pushup', 'hollowhold', 'hipbridge', 'sideplank']],
  ['cooldown', ['standingpike', 'walkingquadpull', 'childspose']],
  ['fullwarmup', ['armcircles', 'hipcircles', 'legswingfront', 'legswingside',
    'walkingkneehug', 'walkinglungetwist', 'toysoldier', 'anklebounce']],
  ['lowerwarmup', LEG_PRIMER],
  ['upperwarmup', ['armcircles', 'bandpassthrough', 'wristcircles', 'threadneedle', 'scapularpull', 'inclinepushup']],
  ['runnerswarmup', ['anklebounce', 'legswingfront', 'legswingside', 'walkingkneehug', 'buttkicks', 'highknees']],
  ['agilitywarmup', ['carioca', 'pogo', 'shuttlerun']],
  ['mobilityflow', ['neckrolls', 'openbook', 'catcow', 'threadneedle',
    'dynamicpigeon', 'downdogpedal', 'cossack', 'standingpike']],
  ['coreblast', ['vup', 'bicyclecrunch', 'hollowrock', 'shouldertap', 'copenhagen']],
  ['backfriendly', ['deadbug', 'birddog', 'sideplank', 'hipbridge', 'palloffhold', 'childspose']],
  ['gluteburner', ['hipbridge', 'singlebridge', 'firehydrant', 'curtsylunge', 'frogpump', 'wallsit']],
  ['pushupladder', ['pushup']],
  ['sixminuteabs', ['plank', 'deadbug', 'sideplank', 'hollowhold']],
  ['balanceday', ['singleleg', 'stepup', 'walkingcradle', 'singlecalf']],
  ['isogauntlet', ['wallsit', 'plank', 'hipbridge', 'sideplank', 'hollowhold', 'lsit']],
  ['stretchflow', ['downdogpedal', 'couchstretch', 'dynamicpigeon', 'threadneedle', 'standingpike', 'childspose']],
  ['pushday', ['armcircles', 'bandpassthrough', 'pushup', 'dbshoulderpress', 'inclinepushup', 'dblateral', 'diamondpushup']],
  ['pullday', ['scapularpull', 'bandpullapart', 'pullup', 'row', 'bandfacepull', 'dbcurl', 'hang']],
  ['legday', [...LEG_PRIMER, 'bbrdl', 'splitsquat', 'calfraise', 'wallsit']],
  ['fullbodydb', ['dbgoblet', 'dbrow', 'dbshoulderpress', 'dbrdl', 'dbcurl']],
  ['kbflow', ['kbdeadlift', 'kbswing', 'kbgoblet', 'kbcleanpress', 'kbfigure8']],
  ['bandday', ['bandpassthrough', 'bandsquat', 'bandrow', 'bandchestpress', 'banddeadlift', 'bandcurl', 'bandpressdown']],
  ['hotelroom', ['squat', 'inclinepushup', 'hipbridge', 'shouldertap', 'lunge', 'wallsit']],
  ['sevenminute', ['jumpingjack', 'wallsit', 'pushup', 'deadbug', 'stepup', 'squat',
    'dip', 'plank', 'highknees', 'lunge', 'sideplank']],
  ['runnersstrength', ['singleleg', 'stepup', 'calfraise', 'copenhagen', 'glutemarch', 'pogo']],
  ['posturereset', ['bandpassthrough', 'bandpullapart', 'threadneedle', 'openbook', 'hipflexorrock', 'shoulderopener']],
  ['tabatasquats', ['squat', 'squatjump']],
  ['century', ['squat', 'pushup', 'lunge', 'mountain']],
  ['stairsession', ['stairclimb', 'stepup', 'inclinepushup', 'calfraise']],
]);

export function workoutGymIds(workoutId) {
  return [...(ROUTINES.get(workoutId) || [])];
}
