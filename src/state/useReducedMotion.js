// Does this person want less motion?
//
// One copy of the question. `GrowthCeremony` asked it correctly and privately,
// and nothing else asked it at all — thirteen components animate and one
// checked. So the answer lived in the component least likely to hurt anyone and
// was missing from the two that could.
//
// What "less motion" has to cover here is two different needs that happen to
// share a switch:
//
//   - VESTIBULAR: large or sudden movement. Screen wipes, lunges, a whole
//     sprite sliding. Uncomfortable, not dangerous.
//   - PHOTOSENSITIVE: flashing. This one can trigger seizures, and the app
//     shipped two of them — a white full-sprite flash on every battle hit, and
//     four full-SCREEN white flashes at 70ms each entering a battle, which is
//     about seven per second against a published safety threshold of three.
//
// The second is why this is not a polish setting. A flash is removed under this
// flag, never merely shortened.

import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// One system observer for the entire screen, even with a forest of active
// sprites. A late promise must never undo a more recent setting change.
const listeners = new Set();
let current = false, generation = 0, sub;
function change(value) {
  generation++;
  current = !!value;
  for (const update of listeners) update(current);
}
function watch() {
  const token = ++generation;
  if (AccessibilityInfo.isReduceMotionEnabled) {
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (token === generation) change(value);
    }).catch(() => {});
  }
  sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', change);
}
export default function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    listeners.add(setReduce);
    if (listeners.size === 1) watch();
    setReduce(current);
    return () => {
      listeners.delete(setReduce);
      if (listeners.size === 0) {
        generation++;
        if (sub && sub.remove) sub.remove();
        sub = undefined;
      }
    };
  }, []);
  return reduce || current;
}
