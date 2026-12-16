// The scene may smooth accepted distance; it never creates travel of its own.
// This keeps the visible route in the same place after a pause, battle or reload.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing } from 'react-native';
import { finiteTrailFrame } from '../data/finiteTrail';
import { trailTravelDuration } from '../data/trailMotion';
import useReducedMotion from '../state/useReducedMotion';

const EPSILON = 0.0000001;
export default function ScrollingTrail({ layout, progressMiles = 0, moving = false, finishSteps = false, endpointState = 'walking', onArrivalChange, onTravelFrame, children }) {
  const reduce = useReducedMotion();
  const target = endpointState === 'cleared' ? layout.trailMiles : Math.max(0, Math.min(layout.trailMiles, Number(progressMiles) || 0));
  // On Sunkist trails, Stop walking stops the step source immediately.
  // Finish only the distance already accepted before the tap. The position
  // stays frozen for a modal pause and the other trail modes keep their rules.
  const followTarget = moving || finishSteps;
  const distance = useRef(new Animated.Value(target)).current;
  const position = useRef(target);
  const requested = useRef(target);
  const [renderedMiles, setRenderedMiles] = useState(target);
  const [animating, setAnimating] = useState(false);
  const [active, setActive] = useState(() => AppState.currentState !== 'background'
    && AppState.currentState !== 'inactive' && (typeof document === 'undefined' || !document.hidden));

  useEffect(() => {
    const id = distance.addListener(({ value }) => {
      position.current = Math.max(0, Math.min(layout.trailMiles, value));
      setRenderedMiles(position.current);
    });
    return () => distance.removeListener(id);
  }, [distance, layout.trailMiles]);

  useEffect(() => {
    const visible = () => setActive(AppState.currentState !== 'background'
      && AppState.currentState !== 'inactive' && (typeof document === 'undefined' || !document.hidden));
    const sub = AppState.addEventListener('change', (state) => setActive(state === 'active'
      && (typeof document === 'undefined' || !document.hidden)));
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visible);
    return () => {
      sub.remove();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visible);
    };
  }, []);

  useEffect(() => {
    const changed = Math.abs(target - requested.current) > EPSILON;
    requested.current = target;
    distance.stopAnimation();
    setAnimating(false);
    if (!active || reduce || target < position.current) {
      distance.setValue(target);
      return undefined;
    }
    const arriving = target >= layout.trailMiles && target > position.current + EPSILON;
    if ((!followTarget && !changed && !arriving) || Math.abs(target - position.current) < EPSILON) return undefined;
    let cancelled = false;
    setAnimating(true);
    const animation = Animated.timing(distance, {
      toValue: target,
      duration: trailTravelDuration((target - position.current) * layout.pixelsPerMile),
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (cancelled || !finished) return;
      distance.setValue(target);
      setAnimating(false);
    });
    return () => { cancelled = true; animation.stop(); };
  }, [target, followTarget, active, reduce, distance, layout.pixelsPerMile, layout.trailMiles]);

  const frame = useMemo(() => finiteTrailFrame(layout, renderedMiles, endpointState),
    [layout, renderedMiles, endpointState]);
  useEffect(() => { onArrivalChange?.(frame.atEnd); }, [frame.atEnd, onArrivalChange]);
  useEffect(() => {
    onTravelFrame?.({ routeId: layout.routeId, miles: frame.miles, active });
  }, [layout.routeId, frame.miles, active, onTravelFrame]);
  const walking = animating && active && !reduce && !frame.atEnd;
  const cycle = walking ? Math.floor(frame.distance / 9) % 4 : 0;
  return typeof children === 'function' ? children({ frame, walking, cycle, active, reduce }) : children;
}
