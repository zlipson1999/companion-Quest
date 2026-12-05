// A doorway/stair animation owns one delayed action in one mounted scene.
// Lock immediately, then retain that lock until the destination has committed.
import { useCallback, useLayoutEffect, useRef } from 'react';

export default function useWorldTransition(scene) {
  const state = useRef({ scene, mounted: false, timer: null, generation: 0, pending: false });
  state.current.scene = scene;
  const cancel = useCallback(() => {
    const current = state.current;
    current.generation += 1;
    if (current.timer != null) clearTimeout(current.timer);
    current.timer = null;
    current.pending = false;
  }, []);
  useLayoutEffect(() => {
    const current = state.current;
    current.mounted = true;
    cancel();
    return () => { current.mounted = false; cancel(); };
  }, [scene, cancel]);

  const isBlocked = useCallback(() => {
    const current = state.current;
    return !current.mounted || current.scene !== scene || current.pending;
  }, [scene]);
  const schedule = useCallback((action, delay) => {
    if (isBlocked()) return false;
    const current = state.current;
    current.pending = true;
    const generation = ++current.generation;
    current.timer = setTimeout(() => {
      if (!current.mounted || current.scene !== scene || current.generation !== generation || current.timer == null) return;
      current.timer = null;
      // Keep pending true through the callback/commit gap. A second input
      // cannot move on the outgoing scene while React mounts the destination.
      action();
    }, delay);
    return true;
  }, [scene, isBlocked]);
  return { schedule, isBlocked, cancel };
}
