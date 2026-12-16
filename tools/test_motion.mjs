// Reduced motion, and specifically the flashing.
//
// Two different needs share one switch. The vestibular one — big movement — is
// a comfort issue. The photosensitive one is not: a flash above roughly three
// per second is a published seizure risk, and this app shipped two of them.
//
//   - BattleTransition: four full-SCREEN white flashes at 70ms each. That is
//     about seven per second, over the whole display, every time a battle
//     starts.
//   - PixelSprite: a white overlay across the whole sprite at 60ms on /
//     120ms off, fired once per hit, on a screen where you are hit repeatedly.
//
// Thirteen components animate and exactly one asked whether the person wanted
// any of it. So this checks the rule rather than the count: anything that
// FLASHES must consult the setting, and under it a flash is removed rather
// than shortened — a shorter flash is still a flash.
//
//   node --import ./tools/register-esm.mjs tools/test_motion.mjs

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { parseSync } from '@babel/core';

let pass = 0;
let fail = 0;
function ok(name, cond, detail = '') {
  if (cond) {
    pass += 1;
    console.log(`ok   ${name}${detail ? '  ' + detail : ''}`);
  } else {
    fail += 1;
    console.log(`FAIL ${name}${detail ? '  ' + detail : ''}`);
  }
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}

const FILES = walk('src');
const read = (f) => readFileSync(f, 'utf8');

// ---- one copy of the question --------------------------------------------

// Reading AccessibilityInfo directly is how the answer ended up living in one
// component instead of being available to all of them.
const direct = FILES.filter((f) =>
  !f.endsWith('useReducedMotion.js') && /isReduceMotionEnabled|reduceMotionChanged/.test(read(f)));
ok('the setting is read in exactly one place', direct.length === 0,
  direct.join(', ') || 'src/state/useReducedMotion.js');

// ---- everything that flashes asks ----------------------------------------

// A "flash" here is an opacity animation over a white or full-bleed overlay.
// These two are named because they are the two that existed; the check is that
// each one consults the hook, so removing the guard fails rather than the file
// merely being on a list.
const FLASHERS = ['src/components/BattleTransition.js', 'src/components/PixelSprite.js'];
for (const f of FLASHERS) {
  const src = read(f);
  ok(`${f.split('/').pop()} consults reduced motion`, src.includes('useReducedMotion'));
}

// The battle transition's flash sequence must be UNREACHABLE under the flag,
// not merely quicker. An early return before the flashes is what that looks
// like; a `duration:` made conditional is what it must not look like.
const bt = read('src/components/BattleTransition.js');
const flashIdx = bt.indexOf('const flashes');
const guardIdx = bt.indexOf('if (reduce)');
ok('the screen flashes are skipped entirely, not shortened',
  guardIdx > 0 && flashIdx > guardIdx,
  'the reduced path returns before the flash sequence is built');

// The per-hit white overlay likewise.
const ps = read('src/components/PixelSprite.js');
const hitGuard = ps.indexOf('if (reduce) {');
const whiteFlash = ps.indexOf('Animated.timing(flash, { toValue: 1');
ok('the per-hit white overlay is skipped entirely',
  hitGuard > 0 && whiteFlash > hitGuard,
  'the reduced path returns before the flash');

// ...and a hit still has to register. Silence is not an accessible alternative
// to a flash; it is a missing signal.
ok('a hit still reads without the flash', ps.includes('hitDim'),
  'opacity dip replaces the strobe');

// ---- the large movements ask too -----------------------------------------

for (const f of [
  'src/components/PixelSprite.js',
  'src/components/BattleTransition.js',
  'src/components/GrowthCeremony.js',
  'src/screens/BattleScreen.js',
]) {
  ok(`${f.split('/').pop()} honours reduced motion`, read(f).includes('useReducedMotion'));
}

// The idle breath runs on every companion on every screen at once, which is
// exactly the case the setting exists for, and it was added without one.
ok('the idle breath stops under reduced motion',
  (ps.match(/if \(!bob \|\| walking \|\| reduce\)/g) || []).length === 2,
  'both idle clocks stop during walking and under reduced motion');
// Execute the real walk effect instead of requiring one exact spelling of its
// guard. An externally supplied trail gait legitimately adds another stop
// condition, but must never weaken the stopped/reduced-motion conditions.
const parsedSprite = parseSync(ps, { babelrc: false, configFile: false, parserOpts: { plugins: ['jsx'] } });
const spriteNodes = [];
function collectNodes(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type) spriteNodes.push(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(collectNodes);
    else if (value && typeof value === 'object') collectNodes(value);
  }
}
collectNodes(parsedSprite.program);
const gaitEffect = spriteNodes.find((node) => node.type === 'CallExpression' && node.callee.name === 'useEffect'
  && ps.slice(node.arguments[0].start, node.arguments[0].end).includes('setWalkCycle'));
const gaitDeclaration = spriteNodes.find((node) => node.type === 'VariableDeclaration'
  && node.declarations.some((declaration) => declaration.id.name === 'sceneGait'));
ok('the actual illustrated gait effect is available to exercise', Boolean(gaitEffect && gaitDeclaration));
if (gaitEffect && gaitDeclaration) {
  const source = ps.slice(gaitDeclaration.start, gaitDeclaration.end) + '\n('
    + ps.slice(gaitEffect.arguments[0].start, gaitEffect.arguments[0].end) + ')()';
  for (const walking of [false, true]) {
    for (const reduce of [false, true]) {
      for (const gaitCycle of [undefined, 2]) {
        let phase = 3;
        const timers = [];
        const cleanup = runInNewContext(source, {
          walking, reduce, gaitCycle,
          setWalkCycle: (next) => { phase = typeof next === 'function' ? next(phase) : next; },
          setInterval: (callback, ms) => { const timer = { callback, ms, cleared: false }; timers.push(timer); return timer; },
          clearInterval: (timer) => { timer.cleared = true; },
        });
        const label = `walking=${walking}, reduced=${reduce}, external=${gaitCycle !== undefined}`;
        if (!walking || reduce || gaitCycle !== undefined) {
          ok(`gait is neutral without an independent timer (${label})`, phase === 0 && timers.length === 0 && cleanup === undefined);
        } else {
          ok('independent walking starts exactly one gait timer', timers.length === 1 && typeof cleanup === 'function');
          if (timers.length === 1 && typeof cleanup === 'function') {
            const observed = [];
            for (let step = 0; step < 4; step += 1) { timers[0].callback(); observed.push(phase); }
            ok('the active gait cycles both feet and passing poses', observed.join(',') === '0,1,2,3');
            cleanup();
            ok('stopping the active gait clears its timer', timers[0].cleared);
          }
        }
      }
    }
  }
}

// ---- the hook itself is defensive ----------------------------------------

const hook = read('src/state/useReducedMotion.js');
ok('the hook guards a platform that lacks the API',
  hook.includes('if (AccessibilityInfo.isReduceMotionEnabled)'),
  'react-native-web does not always define it');
ok('the hook unsubscribes', hook.includes('sub.remove'));
ok('the hook defaults to full motion', /useState\(false\)/.test(hook),
  'so a platform that cannot answer is not silently reduced');

{
  const cleanup=[], states=[];
  let adds=0,removes=0,notify,finish;
  const mount = runInNewContext(hook.replace(/^import .*$/gm,'').replace('export default ','')+';useReducedMotion',{
    useState(initial){const index=states.push(initial)-1;return [initial,v=>{states[index]=v;}];},
    useEffect(f){cleanup.push(f());},
    AccessibilityInfo:{
      isReduceMotionEnabled:()=>new Promise(resolve=>{finish=resolve;}),
      addEventListener(k,fn){adds++;notify=fn;return {remove(){removes++;}};},
    },
  });
  for(let i=0;i<100;i++)mount();
  notify(true);finish(false);await Promise.resolve();
  ok('one motion listener serves a hundred sprites and ignores a stale first read',adds===1&&states.every(Boolean));
  cleanup.shift()();notify(false);
  ok('unmounted sprites stop receiving updates',states[0]&&states.slice(1).every(v=>!v)&&removes===0);
  cleanup.forEach(f=>f());
  ok('the last sprite releases the observer',removes===1);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
