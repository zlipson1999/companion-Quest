import React, { useRef, useState } from 'react';
import { CompanionStatus, WorldScreen } from '../components';
import { GARDEN_COTTAGE, HUB, interactionAt, isWalkable, tileAt } from '../data/maps';
import { playSfx } from '../audio';
import { useCompanion, useGame } from '../state';
import useWorldTransition from '../state/useWorldTransition';
import { useNav } from './navContext';
import { forgetSpot, recallSpot, rememberSpot } from './placeMemory';

export default function GardenCottageScreen() {
  const { state } = useGame();
  const companion = useCompanion();
  const { navigate } = useNav();
  const transition = useWorldTransition(GARDEN_COTTAGE.visualId);
  const [player, setPlayer] = useState(() => recallSpot('cottage', GARDEN_COTTAGE.spawn,
    ({ x, y }) => isWalkable(GARDEN_COTTAGE, x, y)));
  const [inspected, setInspected] = useState(null);
  const playerRef = useRef(player);

  const move = (dir) => {
    if (transition.isBlocked()) return false;
    const { x, y } = playerRef.current;
    const nx = dir === 'left' ? x - 1 : dir === 'right' ? x + 1 : x;
    const ny = dir === 'up' ? y - 1 : dir === 'down' ? y + 1 : y;
    const walkable = isWalkable(GARDEN_COTTAGE, nx, ny);

    const next = walkable ? { x: nx, y: ny, facing: dir } : { x, y, facing: dir };
    playerRef.current = next;
    setPlayer(next);
    rememberSpot('cottage', next);

    if (walkable && tileAt(GARDEN_COTTAGE, nx, ny) === 'X') {
      playSfx('confirm');
      transition.schedule(() => {
        forgetSpot('cottage');
        rememberSpot('hub', HUB.anchors.fromCottage);
        navigate('hub');
      }, 130);
      return false;
    }

    const station = walkable ? null : interactionAt(GARDEN_COTTAGE, nx, ny);
    setInspected(station);
    if (station?.screen) {
      playSfx('confirm');
      transition.schedule(() => navigate(station.screen, station.params || {}), 140);
    }
    return walkable;
  };

  return (
    <WorldScreen map={GARDEN_COTTAGE} player={player} onMove={move}
      place="Garden Cottage"
      objective={inspected?.label || 'Browse the field shelf, open the trail almanac, or sit with your companion.'}
      status={<CompanionStatus companion={companion} stats={state.stats} />} />
  );
}
