// First morning. Route between usable floor squares using the same collision
// rules as a screen tap. Facing furniture is deliberate. A tutorial visit must
// never open a log, change clothing, spend a manual or leave the house.
import { BEDROOM, DOWNSTAIRS, isWalkable, tileAt } from '../data/maps';
import { pathToTile } from './worldNavigation';

const delta = { up: [0, -1], down: [0, 1], right: [1, 0], left: [-1, 0] };

export function morningWalk(name, collected) {
  const frames = [];
  let floor = 'upstairs';
  let position = { ...BEDROOM.anchors.bed, facing: 'down', inBed: true };
  const step = (player, delay = 195) => {
    position = player;
    frames.push({ floor, player, delay });
  };
  const stop = (x, y, facing, title, text) => {
    const room = floor === 'upstairs' ? BEDROOM : DOWNSTAIRS;
    for (const dir of pathToTile(room, position, { x, y })) {
      const [dx, dy] = delta[dir];
      const nx = position.x + dx, ny = position.y + dy;
      if (!isWalkable(room, nx, ny) || ['s', 'D'].includes(tileAt(room, nx, ny))) {
        throw new Error('Blocked home tour approach to ' + title);
      }
      step({ x: nx, y: ny, facing: dir });
    }
    if (position.x !== x || position.y !== y) throw new Error('Unreachable home stop ' + title);
    const [dx, dy] = delta[facing];
    position = { x, y, facing };
    frames.push({ floor, player: position, title, target: { x: x + dx, y: y + dy },
      lines: [{ speaker: 'Coach Maple · ' + title, text }] });
  };
  frames.push({ floor, player: position, title: 'Good morning', lines: [
    { speaker: 'The next morning', text: `You wake up in your own bed. After a night’s sleep, ${name} is back at full Resolve. Your phone rings.` },
    { speaker: 'Coach Maple', text: 'Morning! That was quite a first spar. Come on, I’ll stay on the phone while we take a look around your place.' },
    { speaker: 'Coach Maple · Bed', text: 'Your bed restores your whole team’s Resolve. Come back here to rest after a tough day on the trails.' },
  ] });
  step({ x: 4, y: 3, facing: 'down' }, 365);
  stop(3, 6, 'left', 'Closet', 'See the wooden doors? Open the closet to change your outfit. You can come back and switch looks whenever you like.');
  stop(3, 9, 'left', 'Creature Index', 'This shelf holds your Creature Index. Check it as you meet new companions to see who you’ve found so far.');
  stop(9, 7, 'down', 'Desk', collected
    ? 'Your desk keeps your daily habits together. Open it to choose a habit and record how your day is going.'
    : 'See that Trail Manual? Pick it up here later, then open Personal Items in your bag to teach a move. The desk also opens your daily habits.');
  stop(6, 2, 'up', 'Weekly review', 'Turn on the TV to see your week so far. The one downstairs shows the same progress.');
  stop(7, 2, 'right', 'Stairs', 'Walk onto the stairs to switch floors. Let’s head downstairs and see what’s in the kitchen.');
  step({ ...BEDROOM.anchors.stairs, facing: 'right' }, 320);
  floor = 'downstairs';
  step({ ...DOWNSTAIRS.anchors.fromStairs }, 360);
  stop(8, 2, 'up', 'Cookbook', 'The shelf by the fridge holds your cookbook. Browse it for ideas when you’re deciding what to make.');
  stop(7, 3, 'up', 'Kitchen', 'Use the fridge to log a meal. You can start the same entry at the sink, counter or stove.');
  stop(6, 5, 'left', 'Dining table', 'You can also log a meal right here after you eat. Pick whichever spot feels natural. One entry is plenty.');
  stop(5, 10, 'up', 'Living room', 'Here’s the other TV. Use it to look back at your week, then head over to the sofa.');
  stop(5, 12, 'down', 'Sofa', 'Sit on the sofa for a quiet meditation break. Even a little time to breathe counts.');
  stop(11, 10, 'up', 'Reading shelf', 'This bookshelf opens the cookbook too. You can pick out a recipe here before you go back to the kitchen.');
  stop(11, 11, 'down', 'Reading bench', 'The bench gives you another place to meditate. I like this corner in the morning.');
  stop(7, 15, 'down', 'Front door', 'Hear those paws on the porch? Someone’s waiting for you. I’ll let you go. Step outside when you’re ready!');
  return frames;
}

