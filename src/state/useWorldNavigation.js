import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { pathToTile, typingIn, worldWalkTarget, WALK_STEP_MS, WORLD_KEYS } from './worldNavigation';

export default function useWorldNavigation({ map, player, onMove, onInteract, enabled, smoothWalk = false }) {
  const scene = [map.id, map.visualId, map.cols, map.rows].join(':');
  const refs = useRef({ player, onMove, onInteract, enabled, scene });
  refs.current = { player, onMove, onInteract, enabled, scene };
  const timer = useRef(null);
  const generation = useRef(0);
  const held = useRef(null);
  const mounted = useRef(false);
  const [target, setTarget] = useState(null);
  const stop = useCallback(() => {
    generation.current += 1;
    if (timer.current != null) clearInterval(timer.current);
    timer.current = null;
    held.current = null;
  }, []);
  const cancel = useCallback(() => {
    stop();
    setTarget(null);
  }, [stop]);
  // Tap paths and held inputs share one cancellable clock. A fresh press
  // always takes its first step immediately, even during a quick turn.
  // A key held across a doorway never repeats into the next room.
  const hold = useCallback((dir, key) => {
    if (!mounted.current || refs.current.scene !== scene || !refs.current.enabled) return undefined;
    const keys = key ? held.current?.keys || new Map() : null;
    if (keys) keys.set(key, dir);
    cancel();
    const run = generation.current;
    held.current = { dir, keys };
    const release = () => { if (run === generation.current) stop(); };
    const step = () => {
      if (run !== generation.current || !mounted.current || refs.current.scene !== scene || !refs.current.enabled) return;
      if (refs.current.onMove(held.current.dir) === false) release();
    };
    timer.current = setInterval(step, WALK_STEP_MS);
    step();
    return release;
  }, [cancel, scene, stop]);
  const move = useCallback((dir, repeat = false) => {
    if (!mounted.current || refs.current.scene !== scene || !refs.current.enabled) return undefined;
    if (repeat === true) return hold(dir);
    cancel();
    return refs.current.onMove(dir);
  }, [cancel, hold, scene]);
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
    timer.current = setInterval(step, smoothWalk ? WALK_STEP_MS : 175);
    step();
  }, [map, scene, cancel, smoothWalk]);

  useLayoutEffect(() => {
    // Invalidate before another paint/input, including floors with matching
    // dimensions. The render-time scene check also covers the effect boundary.
    mounted.current = true;
    cancel();
    return () => { mounted.current = false; stop(); };
  }, [enabled, scene, cancel, stop]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !enabled) return undefined;
    const handle = (event) => {
      if (!mounted.current || refs.current.scene !== scene || !refs.current.enabled) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.key === 'Tab' || typingIn(event.target)) {
        if (held.current) stop();
        return;
      }
      const dir = WORLD_KEYS[event.key] || WORLD_KEYS[event.key.toLowerCase()];
      if (dir) {
        event.preventDefault();
        const key = event.key.toLowerCase();
        if (!event.repeat && !held.current?.keys?.has(key)) hold(dir, key);
      } else if ((event.key === 'e' || event.key === 'E' || event.key === ' ') && !event.repeat && event.target.tagName !== 'BUTTON') {
        event.preventDefault();
        cancel();
        if (refs.current.onInteract) refs.current.onInteract();
      }
    };
    const releaseKey = (event) => {
      const current = held.current;
      if (!current?.keys?.delete(event.key.toLowerCase())) return;
      if (!current.keys.size) stop();
      else current.dir = Array.from(current.keys.values()).pop();
    };
    window.addEventListener('keydown', handle);
    window.addEventListener('keyup', releaseKey);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', handle);
      window.removeEventListener('keyup', releaseKey);
      window.removeEventListener('blur', cancel);
    };
  }, [enabled, scene, hold, stop, cancel]);
  return { move, walkTo, target, cancel };
}
