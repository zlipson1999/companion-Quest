import { useEffect, useRef, useState } from 'react';
import { CLUB_TRAINERS, floorMember } from '../data/clubLife';
import { laneFacing, besideLaneActor, sameLaneTile } from '../data/laneRoutine';
import { worldClock } from './livingClock';

// Split shifts change who is here. Each route is a short shuttle from a
// station to a break. A tap gives the player time to walk up for a chat.
export default function useGymFloor({ state, player, rounds, enabled, paused, meet }) {
  const [tick, step] = useState(0);
  const approaching = useRef(null);
  const { hour } = worldClock(state);
  const others = rounds?.actors || [];
  useEffect(() => {
    if (!enabled || paused) return undefined;
    const timer = setInterval(() => step((i) => i + 1), 490);
    return () => clearInterval(timer);
  }, [enabled, paused]);
  if (!enabled) return null;

  const actors = CLUB_TRAINERS.flatMap((person, i) => {
    if (hour < 6 || hour >= 22 || (hour < 9 && i > 0) || (hour >= 19 && i === 0)) return [];
    const focus = approaching.current;
    const actor = focus?.id === person.id && focus.until > Date.now() ? focus.actor : floorMember(person, tick + i * 9);
    const busy = (tile) => sameLaneTile(tile, player) || others.some((a) => sameLaneTile(tile, a));
    if (!busy(actor)) return [actor];
    const side = person.path.find(([x,y]) => Math.abs(x - actor.x) + Math.abs(y - actor.y) === 1 && !busy({x,y}));
    return side ? [{ ...actor, x: side[0], y: side[1], pose: 'talk', smallTalk: null }] : [];
  });
  const nearby = actors.filter((a) => besideLaneActor(a, player));
  const friend = nearby.find((a) => laneFacing(player, a) === player.facing) || nearby[0];
  const talk = (actor) => {
    approaching.current = null;
    meet(actor.id);
  };
  return {
    actors,
    action: friend ? { x: friend.x, y: friend.y, label: friend.name, verb: 'Meet ' + friend.name, onPress: () => talk(friend) } : null,
    approach: (x, y) => {
      const actor = actors.find((a) => a.x === x && a.y === y);
      approaching.current = actor ? { actor, id: actor.id, until: Date.now() + 7000 } : null;
    },
    canPass: (tile) => {
      if (!approaching.current || approaching.current.until <= Date.now()) return true;
      const actor = actors.find((a) => a.id === approaching.current.id && sameLaneTile(a, tile));
      if (!actor) return true;
      talk(actor);
      return false;
    },
  };
}
