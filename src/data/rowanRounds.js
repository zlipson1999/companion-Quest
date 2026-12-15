// One shared loop. Each actor occupies exactly one room at a time. All
// coordinates are floor tiles, even at the two ends of a doorway.
import { worldClock } from '../state/livingClock';
import { SUNKIST_PARTNER as partner } from './rowanSpar';
import { GARDEN_COTTAGE, GYM, HUB, isWalkable, tileAt, triggerForCode } from './maps';
import { laneFacing, sameLaneTile } from './laneRoutine';

export { streetPath } from './streetWalk';
const stride = 340;
const rowan = { id: 'rowan', kind: 'rowan', name: 'Rowan', stepMs: 300 };
const friend = { id: partner.id, spriteKey: partner.sprite, name: partner.name, stepMs: 300 };

// Expand the corners of each walk into individual footsteps. During a stop
// both turn toward the same point of interest without changing footprints.
function route() {
  const steps = [];
  function walk(place, label, text, corners, pause = stride, look) {
    for (const [x, y] of corners) {
      const prev = steps[steps.length - 1];
      const dx = prev?.place === place ? x - prev.x : 0;
      const dy = prev?.place === place ? y - prev.y : 0;
      if (dx && dy) throw new Error('Missing turn on the walk to ' + label);
      const distance = Math.abs(dx || dy);
      for (let left = Math.max(0, distance - 1); left >= 0; left -= 1) {
        steps.push({ place, label, text, x: x - Math.sign(dx) * left, y: y - Math.sign(dy) * left });
      }
    }
    Object.assign(steps[steps.length - 1], { pause, look });
  }
  const cottage = HUB.anchors.cottageDoor;
  const gym = HUB.anchors.gymDoor;
  const door = GARDEN_COTTAGE.anchors.door;
  const exit = [GYM.spawn.x, GYM.spawn.y + 1];

  walk('cottage', 'Garden Cottage',
    'Come in! I’ve got the cookbook open on the table. The trail almanac’s over by the window if you’re planning a walk.',
    [[4, 5]], 40000, 'down');
  walk('cottage', 'Garden Cottage',
    `Hear those paws? ${partner.name} always knows when it’s time for our pond walk.`,
    [[4, 8], [5, 8], [door.x, door.y]]);
  walk('hub', 'Sunkist Lane',
    'We’re taking the long way to Quest Fitness. Come along if you’d like a little company.',
    [[cottage.x, cottage.y], [16, 27], [10, 27], [10, 21]]);
  walk('hub', 'Pond Bench',
    `See those little ripples? ${partner.name} watches for them from the bench. Sit a while and you might spot a fish.`,
    [[8, 21], [8, 19], [7, 19], [7, 18]], 8800, 'left');
  walk('hub', 'Wellness Board',
    'I check the board after our morning loop. I like seeing all those little walks add up.',
    [[7, 16], [9, 16], [9, 15]], 7200, 'left');
  walk('hub', 'Home',
    'Remember that first morning I waved you over? I still stop by this bench to see who’s up for a walk.',
    [[9, 12], [6, 12]], 6300, 'up');
  walk('hub', 'Trail Gate',
    `I always wave to the folks heading up Maple Trail. ${partner.name} likes to send them off with a howl.`,
    [[6, 11], [7, 11], [7, 12], [10, 12], [10, 2], [11, 2]], 7600, 'up');
  walk('hub', 'Quest Fitness',
    'Time to see Coach Maple! She likes to hear how we’re getting on out on the trails.',
    [[11, 12], [16, 12], [gym.x, gym.y]]);

  walk('gym', 'Quest Fitness',
    'I say hello at reception first. Some of my favorite walks started with a chat right here.',
    [exit, [10, 15]]);
  walk('gym', 'Free Weights',
    'Coach helped me put my first session together here. You can plan your own at the dumbbell rack.',
    [[4, 15], [4, 12]], 6900, 'left');
  walk('gym', 'Cardio Deck',
    `When I row, ${partner.name} taps a paw to the rhythm. I think he’s trying to set the pace.`,
    [[4, 5], [10, 5]], 7300, 'up');
  walk('gym', 'Water Station',
    'I fill my bottle here before we head back out. This is where I catch up with my daily habits, too.',
    [[18, 5]], 6800, 'right');
  walk('gym', 'Smoothie Bar',
    `I’m here for a smoothie. ${partner.name} has his eye on those Kinship Knots. We’ll pack a few for our next walk.`,
    [[18, 14], [16, 14]], 8400, 'down');
  walk('gym', 'Quest Fitness',
    'We’re off to check on the garden. The volunteers planted herbs by the fountain.',
    [[11, 14], [11, 17], [10, 17], exit]);

  walk('hub', 'Community Garden',
    'I promised I’d look in on the herbs. You can smell them all the way from the garden gate.',
    [[gym.x, gym.y], [16, 12], [17, 12], [17, 14], [16, 14]]);
  walk('hub', 'Garden Fountain',
    `Come listen. ${partner.name} tilts his head every time the water splashes over the edge.`,
    [[16, 16]], 7600, 'right');
  walk('hub', 'Garden Bench',
    'This is my favorite spot to wind down. The folks who tend these flowers always save us a seat.',
    [[13, 16], [13, 18], [16, 18]], 8200, 'right');
  walk('hub', 'Garden Cottage',
    'We’re heading home to pick out a recipe. You’re welcome to stop by and look through our cookbook.',
    [[16, 21], [14, 21], [14, 22], [12, 22], [12, 27], [16, 27], [cottage.x, cottage.y]]);
  walk('cottage', 'Garden Cottage',
    `Home again! ${partner.name} knows the path from the door to the kitchen table by heart.`,
    [[door.x, door.y], [5, 5]]);
  return steps;
}

function rounds(steps) {
  function actor(who, i, look) {
    const { x, y, place } = steps[i];
    const from = steps[(i + steps.length - 1) % steps.length];
    const to = steps[(i + 1) % steps.length];
    const facing = look || (from.place === place ? laneFacing(from, steps[i]) : laneFacing(steps[i], to));
    return { ...who, x, y, facing };
  }
  const frames = [];
  steps.forEach(({ place, label, text, pause = stride, look }, i) => {
    const prior = (i + steps.length - 1) % steps.length;
    const actors = [actor(rowan, i, look)];
    if (steps[prior].place === place) actors.push(actor(friend, prior, look));
    frames.push({ place, label, text, actors, pause });
    // Let the companion cross the threshold before Rowan appears outside.
    if (steps[(i + 1) % steps.length].place !== place) {
      frames.push({ place, label, text, actors: [actor(friend, i)], pause: stride });
    }
  });
  return frames;
}

export const ROWAN_ROUNDS = rounds(route());
export const FREE_ROUND_INDEX = ROWAN_ROUNDS.findIndex((frame) => frame.label === 'Pond Bench' && frame.pause > stride);

// If somebody stops on the path, take the short way around them. Rejoin on
// the other side with Shale still one footstep behind. At a one-tile doorway
// they wait their turn instead of cutting through the wall.
export function walkAroundPlayer(map, index, player, pathFrames = ROWAN_ROUNDS) {
  const current = pathFrames[index];
  const blocked = pathFrames[(index + 1) % pathFrames.length];
  const resume = (index + 2) % pathFrames.length;
  const after = pathFrames[resume];
  if ([current, blocked, after].some(f => f.place !== current.place || f.actors.length < 2)) return [];
  const [leader, companion] = current.actors;
  const end = after.actors[0];
  if (!sameLaneTile(blocked.actors[0], player) || sameLaneTile(leader, end)) return [];
  const dx = player.x - leader.x, dy = player.y - leader.y;
  const turning = end.x !== leader.x + 2 * dx || end.y !== leader.y + 2 * dy;
  for (const sign of [1, -1]) {
    const aside = p => ({ x: p.x + sign * dy, y: p.y - sign * dx });
    const path = turning ? [{ x: leader.x + end.x - player.x, y: leader.y + end.y - player.y }, end]
      : [aside(leader), aside(player), aside(end), end];
    if (sameLaneTile(path[0], companion) || path.some(p =>
      !isWalkable(map, p.x, p.y) || triggerForCode(tileAt(map, p.x, p.y)))) continue;
    let last = leader;
    return path.map((at, n) => {
      const final = n === path.length - 1;
      const facing = laneFacing(last, at);
      const frame = { ...after, pause: final ? after.pause : stride, actors: [
        { ...rowan, x: at.x, y: at.y, facing: final ? end.facing : facing },
        { ...friend, x: last.x, y: last.y, facing },
      ], resume: final ? resume : null };
      last = at;
      return frame;
    });
  }
  return [];
}

// Between appointments Rowan walks the original continuous circuit. During a
// visit, give him a short path at his destination instead of parking him.
function appointment(place, label, pose, text, corners, restMs, step = stride) {
  const steps = [];
  corners.forEach(([x, y, look], i) => {
    const [nextX, nextY] = corners[(i + 1) % corners.length];
    const dx = Math.sign(nextX - x), dy = Math.sign(nextY - y);
    for (let j = 0; j < Math.abs(nextX - x) + Math.abs(nextY - y); j++) {
      steps.push({ x: x + dx * j, y: y + dy * j, place, label, text,
        pause: !j && look ? restMs : step, look: !j && look ? look : undefined });
    }
  });
  return rounds(steps).map(f => ({ ...f, actors: f.actors.map(a => ({
    ...a, stepMs: Math.min(step - 24, 300),
    pose: f.pause === step ? (step < stride ? 'run' : undefined) : pose,
  })) }));
}

export const ROWAN_DAY = {
  dawn: appointment('hub', 'Pond Run', 'exercise',
    'We take one lap to say good morning to every duck on this pond. I think that one at the back recognizes us now.',
    [[8, 19], [8, 21], [1, 21], [1, 14, 'right'], [6, 14], [6, 15], [7, 15], [7, 19, 'left']], 4300, 250),
  opening: appointment('gym', 'Opening Bell', 'exercise',
    'Maple has us check the machines before the doors open. Shale takes that to mean counting every stroke.',
    [[10, 5, 'up'], [13, 5], [13, 6], [4, 6], [4, 5, 'up']], 8500),
  lunch: appointment('hub', 'Picnic', 'sit',
    'Beck always packs one more roll than he needs. I used to think it was for me, until I saw Shale waiting with his mouth open.',
    [[6, 21, 'left'], [8, 21], [8, 24], [5, 24], [5, 21, 'left']], 12000),
  garden: appointment('hub', 'Mint Bed', 'talk',
    'Nia saved us a patch of mint. Shale digs the holes, I put the roots in and Nia puts everything back where it belongs.',
    [[14, 16, 'up'], [13, 16], [13, 14], [16, 14, 'left'], [16, 16]], 8000),
  evening: appointment('hub', 'Sparring Club', 'exercise',
    'The evening crowd is here for friendly rounds. You can join the arena at Quest Fitness. I’ve kept our first scorecard for the day you challenge me again.',
    [[15, 11, 'left'], [15, 10], [18, 10], [18, 12, 'right'], [15, 12]], 7500),
  home: appointment('cottage', 'Lights Out', 'sit',
    'I always read one page to Shale before bed. He only ever stays awake for the first sentence.',
    [[4, 5, 'down'], [4, 7], [6, 7], [6, 5]], 22000, 560),
};

export function rowanPath(state, now = Date.now()) {
  const meta = state.meta;
  if (!meta.practice || !meta.sunkistChapter) return ROWAN_ROUNDS;
  // The player can follow the pair straight inside after the tour.
  if (meta.sunkistChapter !== 'free' && meta.rowanStartedAt &&
    now - meta.rowanStartedAt < 40000 && meta.almanac?.hour == null) return ROWAN_ROUNDS;
  const { hour } = worldClock(state);
  if (hour >= 21 || hour < 5) return ROWAN_DAY.home;
  if (hour === 6 || hour === 7) return ROWAN_DAY.dawn;
  if (hour === 9 || hour === 10) return ROWAN_DAY.opening;
  if (hour === 12 || hour === 13) return ROWAN_DAY.lunch;
  if (hour === 15 || hour === 16) return ROWAN_DAY.garden;
  if (hour === 18 || hour === 19) return ROWAN_DAY.evening;
  return ROWAN_ROUNDS;
}
