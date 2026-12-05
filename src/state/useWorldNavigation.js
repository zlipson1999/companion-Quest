import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { pathToTile, typingIn, worldWalkTarget, WORLD_KEYS } from './worldNavigation';

export default function useWorldNavigation({ map, player, onMove, onInteract, enabled }) {
  const scene = [map.id, map.visualId, map.cols, map.rows].join(':');
  const refs = useRef({ player, onMove, onInteract, enabled, scene });
  refs.current = { player, onMove, onInteract, enabled, scene };
  const timer = useRef(null);
  const generation = useRef(0);
  const mounted = useRef(false);
  const [target, setTarget] = useState(null);
  const stop = useCallback(() => {
    generation.current += 1;
    if (timer.current != null) clearInterval(timer.current);
    timer.current = null;
  }, []);
  const cancel = useCallback(() => {
    stop();
    setTarget(null);
  }, [stop]);
  const move = useCallback((dir) => {
    if (!mounted.current || refs.current.scene !== scene || !refs.current.enabled) return;
    cancel();
    refs.current.onMove(dir);
  }, [cancel, scene]);
  const walkTo = useCallback((x, y) => {
    if (!mounted.current || refs.current.scene !== scene || !refs.current.enabled) return;
    cancel();
    const destination = worldWalkTarget(map, { x, y });
    const path = pathToTile(map, refs.current.player, destination);
    if (!path.length) return;
    setTarget(destination);
    const run = generation.current;
    const step = () => {
      // clearInterval cannot retract a callback already queued by the host.
      // That callback must neither move a new room nor cancel its newer path.
      if (!mounted.current || run !== generation.current || refs.current.scene !== scene || !refs.current.enabled) return;
      const dir = path.shift();
      if (!dir) { cancel(); return; }
      const proceed = refs.current.onMove(dir);
      if (run === generation.current && (proceed === false || !path.length)) cancel();
    };
    // Register before the immediate first step: an interaction may synchronously
    // leave this screen, and its cleanup must be able to cancel the timer too.
    timer.current = setInterval(step, 175);
    step();
  }, [map, scene, cancel]);

  useLayoutEffect(() => {
    // Invalidate before another paint/input, including floors with matching
    // dimensions. The render-time scene check also covers the effect boundary.
    mounted.current = true;
    cancel();
    return () => { mounted.current = false; stop(); };
  }, [enabled, scene, cancel, stop]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !enabled) return undefined;
    let last = 0;
    const handle = (event) => {
      if (!mounted.current || refs.current.scene !== scene || !refs.current.enabled) return;
      if (event.altKey || event.ctrlKey || event.metaKey || typingIn(event.target)) return;
      const dir = WORLD_KEYS[event.key] || WORLD_KEYS[event.key.toLowerCase()];
      if (dir) {
        event.preventDefault();
        if (Date.now() - last < 135) return;
        last = Date.now();
        move(dir);
      } else if ((event.key === 'e' || event.key === 'E' || event.key === ' ') && !event.repeat && event.target.tagName !== 'BUTTON') {
        event.preventDefault();
        cancel();
        if (refs.current.onInteract) refs.current.onInteract();
      }
    };
    window.addEventListener('keydown', handle);
    window.addEventListener('blur', cancel);
    return () => { window.removeEventListener('keydown', handle); window.removeEventListener('blur', cancel); };
  }, [enabled, scene, move, cancel]);
  return { move, walkTo, target, cancel };
}
