import React, { useState } from 'react';
import { View } from 'react-native';
import PixelButton from './PixelButton';
import PixelText from './PixelText';
import FieldCard from './FieldCard';
import { cue } from '../audio/livingSound';
import { useNav } from '../screens/navContext';
import { worldClock, clockLabel } from '../state/livingClock';

// Short, playable counterparts to the thirteen chapters in the design book.
export const GUIDE = [
  ['Life on Sunkist Lane','Set the clock to noon and walk to the west bank. Ask a neighbor who gets the extra bread. Take the path east of the gym and start the window box at the Potting Shed.', 'Change the hour','almanac'],
  ['Your companion','Pause on the grass for a few seconds. Your partner may wander a little. Tap them or visit Together to discover their favorite way to spend time.', 'Spend time together','buddy'],
  ['A lesson in every move','Confirm a new movement in Quest Fitness. Look for it in the Move Learner, then try it against Shale. All learned moves take turns in your hand.', 'Move Learner','moveLearner'],
  ['Growing together','Open Growth to see what your companion needs. You decide when to evolve. At the last stage, choose Force, Guardian or Runner.', 'Check growth','legacy'],
  ['Quest Fitness','The gym has a whiteboard for planning your week. Visit the stations to practice, then try remembering the sequence in the Maple Cup.', 'Visit the Clubhouse','clubhouse'],
  ['Look a little closer','Watch the lamps glow as the sun sets. Try spring petals, summer fireflies or fresh tracks after a snowfall. Local returns to your own clock.', 'Try a season','almanac'],
  ['Inside the leather bag','Use Quick use for food, Supplies for charms and manuals, and Wallet for recent changes to your balance. Write your own field notes below.'],
  ['Into the wilderness','Choose a trail. Walk until you reach a landmark. Stop at camp to revisit discoveries, fish or share a meal. Step inside the cave or ruins once you reach them.', 'Trail camp','trailCamp'],
  ['An old rival','Meet Rowan as you explore. Listen for an invitation to camp. A Keeper pin opens a friendly rematch. Beat his team after four trails, then visit League Hall. At 26 pins, Rowan has one more surprise.', 'Read the challenge','legacy'],
  ['Home and garden','Plant something at home, arrange a favorite corner and invite a friend over. The souvenir wall keeps memories from your travels.', 'Home & garden','homestead'],
  ['Leave your mark','Ask Beck about the broken bridge. When it opens, look for the new family on the south road. Check News between five and nine this evening for the lantern walk.', 'Around town','laneLife'],
  ['Listen to the lane','Turn on sound and music. Compare the same place by day and at night. Listen to your steps as you leave the road and cross the grass.', 'Sound & controls','options'],
  ['Sunkist Post','Exchange a card with someone you trust to visit their town, challenge their defense or help their club. Choose Lantern Relay to play together in real time.', 'Post office','post'],
];
export default function PocketGuide({ state }) {
  const [page,turn] = useState(-1);
  const { navigate } = useNav();
  if (page < 0) return <PixelButton tone="dark" label="Field guide · 13 chapters" size="small" onPress={()=>{cue('page');turn(0);}} />;
  const lane = state.meta.lane || {};
  const [title,hint,action,to] = GUIDE[page];
  function step(d) { cue('page'); turn((page+d+GUIDE.length)%GUIDE.length); }
  const milestones = [lane.bridge && 'Bridge open',lane.moved && 'Mill House occupied',lane.rescue==='home' && 'Button home'].filter(Boolean);
  return <FieldCard tone="paper" title={title} pad={12}>
    <View style={{gap:9}}>
      <PixelText size="tiny">FIELD GUIDE    {page+1} / {GUIDE.length}    ·    {clockLabel(worldClock(state))}</PixelText>
      <PixelText size="small">{hint}</PixelText>
      {page===10 && !!milestones.length && <PixelText size="small">{milestones.join(' · ')}</PixelText>}
      {action && <PixelButton label={action} size="small" tone="gold" onPress={()=>navigate(to)} />}
      <View style={{flexDirection:'row',gap:5}}>
        <PixelButton label="Prev" size="small" style={{flex:1}} tone="dark" onPress={()=>step(-1)} />
        <PixelButton label="Close" size="small" style={{flex:1}} tone="plain" onPress={()=>turn(-1)} />
        <PixelButton label="Next" size="small" style={{flex:1}} tone="dark" onPress={()=>step(1)} />
      </View>
    </View>
  </FieldCard>;
}
