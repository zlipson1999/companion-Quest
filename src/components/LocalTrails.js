import React from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { FieldCard, PixelText, TrailAction } from './index';
import { gateDetails, directions } from '../data/trailAccess';
import { whereabouts } from '../data/travel';
import { tokens } from '../theme';

// Optional field-guide page over the current town. Physical open trailheads
// enter the route immediately; this page explains locked gates and choices.
export default function LocalTrails({state,gates=[],selected,onSelect,onEnter,onClose}) {
  const {town}=whereabouts(state);
  const describe=id=>gateDetails(state,id,gates.find(g=>g.id===id));
  const gate=selected&&describe(selected);
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={{flex:1,backgroundColor:'#110e0b99',justifyContent:'center',alignItems:'center',padding:12}}>
      <View style={{width:'100%',maxWidth:480,maxHeight:'90%',backgroundColor:'#2b1d16',borderWidth:2,
        borderColor:'#ba9357',borderRadius:10,overflow:'hidden'}}>
        <ScrollView contentContainerStyle={{padding:14,gap:10}}>
          <PixelText size="heading" color={tokens.textOnDark}>{gate?gate.route.name:town.name+' trails'}</PixelText>
          <PixelText size="small" color={tokens.textOnDarkDim}>
            {gate?gate.direction:'Trail entrances are on the town streets. '+directions(state)}
          </PixelText>
          {gate?<>
            <FieldCard tone="paper" title={gate.open?'Trail open':'Trail closed'}
              caption={(gate.locked||gate.unlock)+' · Lv '+gate.level}>
              <PixelText size="small">{gate.route.miles} mi · {gate.route.reps} reps</PixelText>
              <PixelText size="small">{Number(gate.progress.miles||0).toFixed(2)} mi and {gate.progress.reps||0} reps completed</PixelText>
            </FieldCard>
            {gate.open&&<TrailAction label={'Enter '+gate.route.name} tone="accent" onPress={()=>onEnter(gate.id)}/>}
            <TrailAction label="All local trails" tone="paper" onPress={()=>onSelect(null)}/>
          </>:town.trails.map(id=>{
            const g=describe(id);
            return <TrailAction key={id} tone={g.open?'paper':'quiet'} label={g.route.name}
              sublabel={g.direction+' · '+(g.progress.pin?'Cleared':g.open?'Open':g.locked)} onPress={()=>onSelect(id)}/>;
          })}
        </ScrollView>
        <TrailAction style={{margin:12,marginTop:0}} label={'Back to '+town.name} tone="quiet" onPress={onClose}/>
      </View>
    </View>
  </Modal>;
}
