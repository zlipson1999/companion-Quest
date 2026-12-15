// Postcards capture a few town facts. Everything else here, including the
// visitor's position, dialogue and guestbook page, lives only for this visit.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GameContext, useGame } from '../state';
import { clockLabel } from '../state/livingClock';
import { nickname } from '../state/postOffice';
import { ScoutedHour } from '../state/useDaylight';
import useWorldNavigation from '../state/useWorldNavigation';
import { getCreature } from '../data/creatures';
import { interactionAt, interactionFrom, isWalkable, tileAt } from '../data/maps';
import { EAST, BRIDGE_MAP, LANE_MAP, MILL_HOUSE, VACANT_MILL, SOUTH_TUNNEL, community, stroll } from '../data/neighbours';
import { cue } from '../audio/livingSound';
import { tokens } from '../theme';
import Screen from './Screen';
import PixelText from './PixelText';
import PixelButton from './PixelButton';
import MoveControl from './MoveControl';
import TileMap from './TileMap';

const offsets = { up: [0,-1], right: [1,0], down: [0,1], left: [-1,0] };
const beside = (p, dir) => ({ x: p.x + offsets[dir][0], y: p.y + offsets[dir][1] });
const same = (a, b) => a.x === b.x && a.y === b.y;
const row = { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 };
const readOnly = () => {};

export default function GuestVisit({ friend, onClose }) {
  const game = useGame();
  const lane = useMemo(() => ({
    bridge: !!(friend.flags & 1), moved: !!(friend.flags & 2),
    rescue: friend.flags & 4 ? 'home' : null,
  }), [friend.flags]);
  const meta = { ...game.state.meta, lane, almanac: { hour: friend.hour } };
  const guest = { ...game, state: { ...game.state, meta }, dispatch: readOnly };
  return (
    <GameContext.Provider value={guest}>
      <ScoutedHour.Provider value={friend.hour}>
        <Walk key={friend.id} friend={friend} lane={lane} onClose={onClose} />
      </ScoutedHour.Provider>
    </GameContext.Provider>
  );
}

function Walk({ friend, lane, onClose }) {
  const name = nickname(friend.id);
  const lead = getCreature(friend.lead);
  const [place, setPlace] = useState('hub');
  const inside = place !== 'hub';
  const tunnel = place === 'tunnel';
  const [player, setPlayer] = useState({ x: 9, y: 20, facing: 'up' });
  const [viewport, setViewport] = useState(null);
  const [step, setStep] = useState(0);
  const [page, setPage] = useState(0);
  const [line, setLine] = useState('Tap a friend to say hello. Follow the south road to Mill House or the tunnel.');
  const east = EAST[place];
  const map = east ? east.room : tunnel ? SOUTH_TUNNEL : inside ? (lane.moved ? MILL_HOUSE : VACANT_MILL) : (lane.bridge ? BRIDGE_MAP : LANE_MAP);

  // A postcard has no personal appearance data. Give the host a consistent
  // illustrated stand-in from the resident wardrobe, seeded by their alias.
  const hosts = useMemo(() => {
    if (inside) return [];
    const seed = parseInt(friend.id, 36);
    return [
      { id: 'host', name, x: 9, y: 19, kind: 'resident', kit: ['hero_woman','hero_man','hero_nonbinary'][seed % 3],
        outfit: ['grove','spark','pace'][Math.floor(seed / 3) % 3], facing: 'down', smallTalk: 'Welcome!' },
      { id: 'partner', name: lead.name, spriteKey: lead.sprite, x: 11, y: 19, facing: 'down' },
    ];
  }, [inside, friend.id, name, lead]);
  const routes = east || tunnel ? [] : community(lane, friend.hour, place);
  const people = [...hosts, ...routes.map(route => stroll(route, step)).filter(person => !same(person, player))];
  const personAt = at => people.find(person => same(person, at));
  const front = beside(player, player.facing);
  const nearby = personAt(front) || people.find(p => Math.abs(p.x - player.x) + Math.abs(p.y - player.y) === 1);
  const book = [
    lane.bridge ? 'Beck · First sunrise on the new bridge. Even the ducks came.' : 'Beck · Saved a plank for the last gap. Come back for the first crossing!',
    lane.moved ? 'Kit · Our first duet at Mill House made the windows hum.' : 'Oren · We sent a chest ahead. Hope the fiddle stayed in tune.',
    lane.rescue === 'home' ? 'Nia · Button is home! I found tiny footprints in the mint again.' : 'Nia · Has anyone seen Button? Try the grass south of Stretch Green.',
  ];
  function readBook() {
    setLine('Guestbook ' + (page + 1) + '/3   ' + book[page]);
    setPage((page + 1) % book.length);
  }
  function speak(person) {
    const lines = {
      host: lane.bridge ? 'Come see the bridge! Just past the bench on the left.' : 'We walk around the pond for now. Beck’s still working on the crossing.',
      partner: 'Leans close to greet you. ' + (lead.species || 'A companion from Sunkist Lane') + '.',
      button: lane.rescue === 'home' ? 'Nuzzles a sprig of mint.' : 'Peeks out of the tall grass.',
      oren: inside ? 'Try the case on the coffee table. Kit’s first fiddle.'
        : lane.moved ? 'Follow the south road to see my workbench.' : 'The tools are packed. We’re waiting to move in.',
      beck: book[0].split(' · ')[1], nia: book[2].split(' · ')[1],
    };
    if (person.spriteKey) cue('cry', person.spriteKey);
    setLine(person.name + ' · ' + (lines[person.id] || person.about || person.smallTalk || 'Glim!'));
  }
  function inspect(at) {
    const code = tileAt(map, at.x, at.y);
    const entrance = interactionFrom(map,at.x,at.y,player);
    if (tunnel && entrance?.screen === 'caverns') {
      setLine('Glimmerdeep Caves. Return to your own lane to take your companion through the pass.');
      return true;
    }
    if (inside && code === 'X') {
      setPlayer(east ? east.approach : tunnel ? LANE_MAP.anchors.fromTunnel : LANE_MAP.anchors.fromMill);
      setLine('Back on the lane.');
      setPlace('hub');
      return true;
    }
    if (!inside && entrance?.screen === 'tunnel') {
      setPlayer(SOUTH_TUNNEL.spawn);
      setPlace('tunnel');
      setLine('The guards are on duty at the far end.');
      return true;
    }
    if (!inside && EAST[entrance?.params?.east]) {
      const building = EAST[entrance.params.east];
      setPlayer(building.room.spawn);
      setLine(building.detail);
      setPlace(entrance.params.east);
      return true;
    }
    if (!inside && entrance?.params?.mill) {
      setPlayer({ x: 6, y: 9, facing: 'up' });
      setLine(lane.moved ? 'Cedar shavings curl beneath Oren’s workbench.' : 'One packing chest waits in the empty house.');
      setPlace('mill');
      return true;
    }
    if (code === '%' || (inside && code === 'f')) { readBook(); return true; }
    const fixture = interactionAt(map, at.x, at.y);
    const caption = {
      D: 'A private home. A pair of muddy boots dries by the door.',
      d: 'Quest Fitness · You can train again when you return home.',
      '$': 'Garden Cottage · Two sets of tracks lead up to the door.',
      G: 'The trails are beyond the edge of this postcard.',
      '~': 'Ripples spread from a diving duck.',
      '1': 'The mint smells like fresh tea.', '2': 'A bee disappears inside a bellflower.',
      '3': 'Young vines twist around the trellis.',
    }[code] || fixture?.words || fixture?.label;
    if (caption) setLine(caption);
    return !!caption;
  }
  function move(dir) {
    const at = beside(player, dir);
    const person = personAt(at);
    if (person || !isWalkable(map, at.x, at.y) || 'Dd$GX'.includes(tileAt(map, at.x, at.y))) {
      setPlayer({ ...player, facing: dir });
      if (person) speak(person);
      else inspect(at);
      return false;
    }
    setPlayer({ ...at, facing: dir });
    setLine(!inside && at.y === 17 && at.x >= 2 && at.x <= 6 ? 'The boards creak softly over the water.' : '');
    return true;
  }
  const frontDoor = interactionFrom(map,front.x,front.y,player);
  const exit = inside ? tileAt(map, front.x, front.y) === 'X' : frontDoor?.params?.east || frontDoor?.params?.mill || frontDoor?.screen === 'tunnel';
  const look = exit || interactionAt(map, front.x, front.y) || 'Dd$G~123'.includes(tileAt(map, front.x, front.y));
  function interact() {
    if (nearby && !exit) speak(nearby);
    else if (!look || !inspect(front)) readBook();
  }
  // Residents block through routes but can be the final step of a tap.
  // Let an addressed walker wait while the visitor approaches.
  const pathMap = { ...map, grid: [...map.grid] };
  for (const { x, y } of people) {
    const cells = pathMap.grid[y];
    pathMap.grid[y] = cells.slice(0, x) + 'T' + cells.slice(x + 1);
  }
  const nav = useWorldNavigation({ map: pathMap, player, onMove: move, onInteract: interact, enabled: true, smoothWalk: true });
  const waiting = !!(nav.target && personAt(nav.target));
  useEffect(() => {
    if (waiting) return undefined;
    const timer = setInterval(() => setStep(previous => previous + 1), 560);
    return () => clearInterval(timer);
  }, [waiting]);

  const action = exit ? (inside ? 'Back to the lane' : frontDoor.verb)
    : nearby ? 'Greet ' + nearby.name : look ? 'Look closer' : 'Guestbook';
  return (
    <Screen maxWidth={840}>
      <View style={row}>
        <View style={{ flex: 1 }}>
          <PixelText size="small" color={tokens.accent}>{east ? east.label : tunnel ? 'South Tunnel' : inside ? 'Mill House' : 'Sunkist Lane'} · {clockLabel({hour: friend.hour, minute: 0})}</PixelText>
          <PixelText size="small">{name}’s postcard</PixelText>
        </View>
        <PixelButton label="Leave visit" size="small" tone="plain" onPress={onClose} />
      </View>
      <View style={{ flex: 1, overflow: 'hidden' }} onLayout={({ nativeEvent: { layout: { width, height } } }) => {
        if (width && height) setViewport({ width, height });
      }}>
        {viewport && <TileMap key={map.visualId || map.id} map={map} player={player} viewport={viewport}
          tileSize={Math.max(26, Math.min(48, Math.round(viewport.width / 11)))} fit={inside}
          groundedActors townResidents={people} onTilePress={nav.walkTo} highlightTile={nav.target} />}
      </View>
      <View style={row}>
        <MoveControl compact onMove={nav.move} />
        <View style={{ flex: 1, gap: 7 }}>
          <PixelText size="small" accessibilityLiveRegion="polite">{line || (tunnel ? 'Walk down to return to the lane.' : inside ? 'Walk through the south door to return.' : 'Tap to walk or greet a neighbor.')}</PixelText>
          <PixelButton label={action} size="small" tone="gold" onPress={() => { nav.cancel(); interact(); }} />
        </View>
      </View>
    </Screen>
  );
}
