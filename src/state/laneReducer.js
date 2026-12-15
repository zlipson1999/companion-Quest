import { passageVisit } from '../data/passage';
// Stories in Sunkist Lane can be completed in any order. The reducer repeats
// the dialogue's guards so a second tap cannot mint another reward.
import { worldClock } from './livingClock';

export const NEIGHBORS = {
  nia: { name: 'Nia', kit: 'hero_woman', outfit: 'spark', home: 'The potting shed', job: 'Gardener', about: 'Tends the mint at Garden Cottage. She and Beck exchange seedlings for loaves of bread.' },
  beck: { name: 'Beck', kit: 'hero_man', outfit: 'pace', home: 'East lane workshop', job: 'Carpenter', about: 'Brings a picnic to the pond every day. Nia says he can fix anything with a board and an afternoon.' },
  finch: { name: 'Finch', kit: 'hero_nonbinary', outfit: 'grove', home: 'East lane wagon', job: 'Trader', about: 'Packs up before sunset. Brings odd supplies from the trail and letters from Oren.' },
  oren: { name: 'Oren', kit: 'hero_man', outfit: 'spark', home: 'Mill House', job: 'Luthier', about: 'A friend of Finch and a maker of fine wooden instruments. His daughter Kit writes the tunes.' },
  kit: { name: 'Kit', kit: 'hero_nonbinary', outfit: 'pace', home: 'Mill House', job: 'Fiddler', about: 'Learned to play in Oren’s workshop. She makes up songs about the people she meets.' },
};
export const TRADE = { apple: 2, water: 3, energybar: 5, knot: 7 };
export const FESTIVALS = { spring: 'Petal Parade', summer: 'Firefly Fair', autumn: 'Harvest Lights', winter: 'First Frost' };
export const LAMPS = [
  { x: 9, y: 11, name: 'Home bend', clue: 'Beside the lantern east of your house' },
  { x: 19, y: 12, name: 'Gym bend', clue: 'At the lantern east of the gym' },
  { x: 19, y: 19, name: 'Garden bench', clue: 'At the lantern beyond the garden bench' },
];
const glass = {x:27,y:8,name:'Rose arch',clue:'Below the Potting Shed'};
const bench = {x:27,y:16,name:'Wood shavings',clue:'Next to the Workshop lantern'};
const wagon = {x:27,y:25,name:'Canvas roof',clue:'Under the striped wagon awning'};
const hall = {x:27,y:33,name:'Gold shield',clue:'By the League Hall steps'};
const walks = {
  spring:[LAMPS[2],glass,bench], summer:[LAMPS[0],LAMPS[1],wagon],
  autumn:[bench,wagon,hall], winter:[LAMPS[0],LAMPS[1],LAMPS[2]],
};
export const festivalRoute = event => event?.route === 2 && walks[event.season] || LAMPS;
export const pinCount = state => Object.values(state.trails?.progress || {}).filter(p => p.pin).length;
function milestone(state) {
  const lane = state.meta.lane || {};
  const evolved = state.meta.lastGrowth?.to;
  const pins = pinCount(state);
  if (lane.rowanResult && lane.rowanResult !== lane.discussed) {
    return { discussed: lane.rowanResult, line: lane.rowanResult === 'final-win'
      ? 'I went back to the old bench after you won. All I could think was how proud I was of you two.'
      : lane.rowanResult === 'mid-win' ? 'I kept that first scorecard. You and Shale finally traded places. Want to hear why that means so much to me?'
        : 'We both know a loss can be the first page of a good story. The gym floor is yours whenever you’re ready.' };
  }
  if (typeof evolved === 'string' && evolved && evolved !== lane.growth) {
    return { growth: evolved, line: 'Look at ' + evolved + '! Shale had to learn to corner all over again after he grew. Give it time.' };
  }
  if (pins > (lane.pins || 0)) {
    return { pins, line: pins === 1 ? 'Your first Keeper win! I promised you a rematch. Check the challenge in our journal when you’re ready.'
      : 'That makes ' + pins + ' trail victories. The whole gym has heard about you two.' };
  }
  if (!lane.hike) return { hike: 'invited', line: 'What do you say to a walk together? Stop by camp on your next trail. I’ll bring Shale and a couple of mugs.' };
  if (lane.hike === 'done' && !lane.recalled) return { recalled: true, line: 'Remember our little camp? Every time the breeze comes off the pond it smells like that morning.' };
  return {};
}

// Always play the local line first on the first introduction. Interleave
// story memories with the ongoing walks so a conversation stays short.
export function rowanMemory(state) {
  return milestone(state).line;
}
// A milestone reaches each neighbor in their own time. Use the same choice
// for the line on screen and the save so revisiting cannot swallow a story.
function wordOfMouth(state, id) {
  const lane = state.meta.lane || {};
  if (!lane.met?.[id] || !Object.hasOwn(NEIGHBORS, id)) return null;
  const heard = lane.heard?.[id] || {};
  const growth = state.meta.lastGrowth?.to;
  const pins = pinCount(state);
  if (typeof growth === 'string' && growth && growth !== heard.growth) {
    const reaction = {
      nia: 'Look at ' + growth + '! When Button grows up, I hope I still recognize those muddy little feet.',
      beck: 'I’d better widen the bench for ' + growth + '. Have you seen how big that little one is now?',
      finch: 'So this is ' + growth + '! I had a letter about the change and still nearly walked right past you.',
      oren: 'Hear that new call? I’ll have to tune a string to match ' + growth + '.',
      kit: 'I’m writing a song about ' + growth + '. Will you two dance to it when I’m finished?',
    };
    return { memory: { ...heard, growth }, text: reaction[id] };
  }
  if (pins <= (heard.pins || 0)) return null;
  const cheer = {
    nia: 'A Keeper pin! Button and I were rooting for you.',
    beck: 'Rowan told me about that Keeper win. Saving you the crust of the next loaf.',
    finch: 'Word of your victory reached my wagon before I got off the trail.',
    oren: 'I heard you beat a Keeper. Kit’s been playing the victory march ever since.',
    kit: 'Da-da DUM! That’s the bit when you win the Keeper match.',
  };
  return { memory: { ...heard, pins }, text: cheer[id] };
}

export function neighbourTalk(state, id) {
  const lane = state.meta.lane || {};
  const met = lane.met?.[id] || 0;
  const clock = worldClock(state);
  const evening = clock.hour >= 17 && clock.hour < 21;
  const hello = {
    nia: 'I’m Nia. See the little feet in the dirt? My companion Button slipped through the garden fence.',
    beck: 'Beck. I build footbridges. The last storm pulled up the planks across this pond.',
    finch: 'Finch here. I come down from Maple Trail with a wagon of odds and ends.',
    oren: 'Oren, at your service. Kit and I brought a wagon of fiddles as far as that broken bridge.',
    kit: 'I’m Kit. Dad builds fiddles. I make them sing. My first piece here is for you.',
  };
  const lines = [];
  const name = NEIGHBORS[id]?.name || (id === 'button' ? 'Button' : id === 'drip' ? 'Drip' : 'Glim');
  const add = text => lines.push({ speaker: name, text });
  if (hello[id] && !met) add(hello[id]);
  if (id === 'nia') {
    if (lane.rescue === 'found') add('Those muddy little feet! Thank you for bringing Button home. Here’s a Bond Charm for the two of you.');
    else if (lane.rescue !== 'home') add('Please check the lawn just below Stretch Green. Look for a small mushroom cap and tap it. Then come find me.');
    else add(met % 2 ? 'Your muddy little friend is right here. Button hasn’t left my side since you found him.' : 'Beck brought bread. I’ll trade you the end piece for a story about your last trail.');
  }
  if (id === 'drip') add(lane.rescue === 'home' ? 'Drip flips a wet pinecone at Button. Button flips it back. You duck just in time!' : 'A pinecone lands at your feet. You roll it back across the lawn. Drip scoops it up, ready to go again.');
  if (id === 'button') add(lane.rescue === 'home' && [12,13].includes(clock.hour) ? 'Button dives for a pinecone, then rolls onto his back, little feet in the air.' : lane.rescue === 'home' ? 'Button pats the earth around a seedling.' :
    lane.rescue === 'found' ? 'Button is ready to go home.' : 'A tiny mushroom stirs in the grass. The tag reads “Button, care of Nia.” Take the little one back to Nia in the garden.');
  if (id === 'beck') {
    if (lane.bridge) add(evening ? 'Those lamps by the gardens were Kit’s idea. Have you heard her play?' : 'Go on, try the new crossing. First boards I ever put down with my own neighbors.');
    else if (lane.boards) add('Just the size I needed! You hold the end while I fasten this last plank. There. You can walk across the pond now.');
    else add('Will you bring me the spare boards? Rowan keeps them behind a potted fern in Garden Cottage. Check the left wall, then come back here.');
  }
  if (id === 'finch') add(met ? 'I set aside a few things for you. I’m packing up at six.' : 'I carry Kinship Knots and food for the road. Pick out something for your next outing.');
  if (id === 'oren') add(!lane.bridge ? 'Beck could use help by the pond. Once that span is open, we can get all our things across.'
    : !lane.moved ? 'Thank you for fixing the crossing! Kit and I will move into Mill House on the south road. Come hear her play after sunset.'
      : 'Kit’s been practicing a new tune. Listen for the little skip between the long notes. She got that from the pond frogs.');
  if (id === 'kit') add(lane.festival?.done ? 'Did you see the last lantern light? That was exactly when I played the last note.' : 'We light the neighborhood lamps at dusk. Open Around town after five and I’ll show you the route.');
  if (id === 'glim') add('A little light floats above the pond. It’s a wild Glim! A soft chirp echoes across the water.');
  const news = wordOfMouth(state, id);
  if (news) add(news.text);
  else if (met && [12,13].includes(clock.hour)) {
    if (id === 'beck') add('Nia brought the mint, I brought the rolls. Sit with us before the butter melts.');
    if (id === 'nia') add('The last time Beck sat here, Shale ran off with his sandwich.');
  } else if (met && [18,19].includes(clock.hour)) {
    if (id === 'beck') add('Nia keeps getting past my guard. Watch her feet this time.');
    if (id === 'nia') add('Beck always looks at my feet. Tonight I’m trying something new.');
  }
  return lines;
}

export function laneReducer(state, { type, payload = {} }) {
  if (!state.meta?.practice || !state.meta.sunkistChapter || !state.meta.townTourDone) return state;
  const lane = state.meta.lane || {};
  const clock = worldClock(state);
  const save = (changes, more) => ({ ...state, ...more, meta: { ...state.meta, lane: { ...lane, ...changes } } });
  const add = item => ({ ...state.bag, [item]: (state.bag?.[item] || 0) + 1 });
  const { id, stage, result } = payload;
  switch (type) {
    case 'LANE_PASSAGE': {
      const book = lane.passage || {};
      const result = passageVisit(book, id, clock.dayKey);
      if (!result?.changes) return state;
      return save({passage:{...book,...result.changes}}, result.item ? {bag:add(result.item)} : {});
    }
    case 'LANE_PLANTER':
      if ((lane.planter || 0) !== id || !Number.isInteger(id) || id < 0 || id > 3) return state;
      return save({planter:id+1},id === 3 ? {bag:add('knot')} : {});
    case 'LANE_TALK': {
      if (!Object.hasOwn(NEIGHBORS, id) && !['button', 'rowan', 'glim', 'drip'].includes(id)) return state;
      if (id === 'rowan') {
        const update = milestone(state);
        delete update.line;
        return save({ ...update, rowanTalks: (lane.rowanTalks || 0) + 1 });
      }
      const changes = { met: { ...lane.met, [id]: Math.min(9999, (lane.met?.[id] || 0) + 1) } };
      const news = wordOfMouth(state, id);
      if (news) changes.heard = { ...lane.heard, [id]: news.memory };
      if (id === 'button' && lane.rescue !== 'home') changes.rescue = 'found';
      if (id === 'nia' && lane.rescue === 'found') return save({ ...changes, rescue: 'home' }, { bag: add('charm') });
      if (id === 'beck' && lane.boards) changes.bridge = true;
      if (id === 'oren' && lane.bridge) changes.moved = true;
      return save(changes);
    }
    case 'LANE_BOARDS':
      return lane.boards || !lane.met?.beck ? state : save({ boards: true });
    case 'LANE_TRADE': {
      if (clock.hour < 8 || clock.hour >= 18 || !lane.met?.finch || !Object.hasOwn(TRADE, id) ||
          !(state.credits >= TRADE[id]) || lane.stock?.[id] === clock.dayKey) return state;
      return save({ stock: { ...lane.stock, [id]: clock.dayKey } }, { credits: state.credits - TRADE[id], bag: add(id) });
    }
    case 'LANE_FESTIVAL': {
      if (clock.hour < 17 || clock.hour >= 21 || lane.festival?.day === clock.dayKey) return state;
      return save({ festival: { day: clock.dayKey, season: clock.season, route:2, lamps: [] } });
    }
    case 'LANE_LIGHT': {
      const f = lane.festival;
      if (!f || f.done || f.day !== clock.dayKey || !festivalRoute(f).some(lamp => lamp.name === id) || f.lamps.includes(id)) return state;
      const lamps = [...f.lamps, id];
      const done = lamps.length === festivalRoute(f).length;
      return save({ festival: { ...f, lamps, done }, ...(done ? { seals: { ...lane.seals, [f.season]: true } } : {}) },
        done ? { bag: add('berryblend') } : {});
    }
    case 'LANE_ROWAN_RESULT':
      return ['mid', 'final'].includes(stage) && ['win', 'loss'].includes(result)
        ? save({ rowanResult: stage + '-' + result, discussed: null }) : state;
    case 'LANE_HIKE_DONE':
      return lane.hike === 'invited' ? save({ hike: 'done' }) : state;
    default: return state;
  }
}
