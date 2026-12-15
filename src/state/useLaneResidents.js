import { useLayoutEffect, useRef, useState } from 'react';
import { besideLaneActor, LANE_ROUTINE, LANE_STEP_INTERVAL_MS, LANE_TOUR, SUNKIST_ROUTINE, SUNKIST_TOUR, laneDistance, laneFacing, laneYield, sameLaneTile } from '../data/laneRoutine';
import { HUB } from '../data/maps';

const GUIDE_LEAD = 4;

export default function useLaneResidents({ available, toured, player, playerRef, escort, onWalk }) {
  // Finish the walk into the cottage before another town visit begins their ordinary rounds.
  const [onRounds] = useState(Boolean(toured));
  const [index, setIndex] = useState(0);
  const [releasedStop, setReleasedStop] = useState(-1);
  const [sidestep, setSidestep] = useState(null);
  const [lines, setLines] = useState(null);
  const route = escort ? (onRounds ? SUNKIST_ROUTINE : SUNKIST_TOUR) : (onRounds ? LANE_ROUTINE : LANE_TOUR);
  const partner = route[0].actors[1].name;
  const frame = route[index];
  const nextIndex = onRounds ? (index + 1) % route.length : index + 1;
  const nextFrame = route[nextIndex];
  const targets = sidestep ? frame.actors : nextFrame?.actors;
  const waiting = Boolean(frame.label) && releasedStop !== index;
  const actors = available ? sidestep || frame.actors : null;
  // The first morning is one continuous walk. Keep the party two tiles
  // behind Rowan, on the actual footsteps vacated by his partner. Subsequent
  // outings retain the ordinary, interruptible resident routine.
  const guiding = Boolean(escort && available && !onRounds && actors?.length);
  const walk = useRef(onWalk);
  walk.current = onWalk;
  const [noticed, setNoticed] = useState(false);
  useLayoutEffect(() => {
    if (!guiding || index !== 0 || noticed) return undefined;
    const timer = setTimeout(() => setNoticed(true), 1050);
    return () => clearTimeout(timer);
  }, [guiding, index, noticed]);
  useLayoutEffect(() => {
    if (!guiding || !waiting || lines || (!index && !noticed)) return undefined;
    const text = index === 0
      ? `Hey, over here! ${partner} heard you coming down the stairs. How did you sleep? Come on, let us show you around.`
      : nextFrame?.leaving
        ? `This is Garden Cottage. ${partner} and I live here. The north gate leads to Maple Trail. Why don’t you start by exploring the trails?`
        : frame.text;
    const timer = setTimeout(() => setLines([{ speaker: 'Rowan', text }]), 540);
    return () => clearTimeout(timer);
  }, [guiding, waiting, lines, index, noticed, frame, nextFrame, partner]);
  const actual = useRef(actors);
  actual.current = actors;

  useLayoutEffect(() => {
    if (!available || lines || !nextFrame || (waiting && !sidestep)) return undefined;
    let active = true;
    const advance = () => {
      if (!active) return;
      const follow = !onRounds && !sidestep && !nextFrame.leaving && !frame.leaving;
      const player = playerRef.current;
      if (guiding) {
        if (index >= 1 && !nextFrame.leaving && !frame.leaving) {
          const previous = frame.actors[1];
          walk.current({ x: previous.x, y: previous.y, facing: laneFacing(previous, frame.actors[0]) });
        }
        actual.current = targets;
        setIndex(nextIndex);
      } else if (targets.some((actor) => sameLaneTile(actor, player)) || (follow && laneDistance(player, frame.actors[0]) > GUIDE_LEAD)) {
        timer = setTimeout(advance, LANE_STEP_INTERVAL_MS);
      } else if (sidestep) {
        actual.current = targets;
        setSidestep(null);
      } else {
        actual.current = targets;
        setIndex(nextIndex);
      }
    };
    let timer = setTimeout(advance, sidestep ? LANE_STEP_INTERVAL_MS : frame.pause ?? LANE_STEP_INTERVAL_MS);
    return () => { active = false; clearTimeout(timer); };
  }, [available, guiding, index, frame, lines, nextFrame, nextIndex, onRounds, playerRef, sidestep, targets, waiting]);

  const makeRoom = (next) => {
    if (!actual.current) return true;
    const placed = laneYield(HUB, actual.current, playerRef.current, next, frame.actors);
    if (!placed) return false;
    if (placed !== actual.current) {
      actual.current = placed;
      setSidestep(placed);
    }
    return true;
  };

  const rowan = actors?.find(({ id }) => id === 'rowan');
  const atCottage = waiting && nextFrame?.leaving;
  const blockingCottage = atCottage && [...frame.actors, ...nextFrame.actors].some((actor) => sameLaneTile(actor, player));
  const canTalk = rowan && !blockingCottage && (onRounds || waiting) && besideLaneActor(player, rowan);
  const action = canTalk ? {
    x: rowan.x, y: rowan.y, label: `Rowan and ${partner}`,
    verb: onRounds ? 'Talk to Rowan' : index === 0 ? 'Join town tour' : 'Talk to Rowan',
    priority: !onRounds,
    onPress: () => {
      if (actual.current?.[0]?.id === 'rowan' && besideLaneActor(playerRef.current, actual.current[0])) {
        setLines([{ speaker: rowan.name, text: frame.text }]);
      }
    },
  } : null;

  const finished = available && !onRounds && (escort ? !actors.length : (frame.leaving || !nextFrame || (nextFrame.leaving && !waiting)));
  const blockingPath = targets?.some((actor) => sameLaneTile(actor, player));
  let objective = null;
  if (actors?.length && !onRounds) {
    if (blockingCottage) objective = 'Step beside the cottage path to talk to Rowan';
    else if (finished) objective = blockingPath ? `Step aside so Rowan and ${partner} can go inside` : `Rowan and ${partner} are heading home`;
    else if (waiting) objective = index === 0
      ? `Rowan is outside your front door with ${partner}. Walk up to join their town tour.`
      : `Walk up to Rowan at ${frame.label}`;
    else if (blockingPath) objective = 'Step aside to let Rowan lead the way';
    else objective = `Follow Rowan and ${partner}`;
  }

  if (guiding) objective = frame.leaving ? 'Garden Cottage' : index === 0
    ? (noticed ? 'Rowan spotted you!' : 'A familiar face by the door')
    : frame.label || `Walking with Rowan and ${partner}`;
  const guide = rowan && !onRounds && !finished ? { ...rowan, guide: true } : rowan;
  const speaker = guiding && index === 0
    ? { ...rowan, seated: waiting, guide: noticed && waiting, facing: noticed ? 'left' : 'down' }
    : lines && guide ? { ...guide, guide: guiding ? false : guide.guide, facing: laneFacing(guide, player) } : guide;

  return {
    actors: speaker ? [speaker, actors[1]] : actors,
    guiding, action: guiding ? null : action, lines, makeRoom, objective, finished,
    finishTalk: () => { setLines(null); if (!onRounds) setReleasedStop(index); },
  };
}
