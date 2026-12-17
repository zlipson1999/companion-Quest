import React,{memo,useState} from 'react';
import {View} from 'react-native';
import Svg,{Rect,Circle,Ellipse,Path,Line,G} from 'react-native-svg';
import PixelText from './PixelText';
import TrailAction from './TrailAction';
import {buildingFeatures,featureInitial,featureActions,featureChange,featureReading} from '../data/buildingIdentity';
import {venueDiagram} from '../data/venueDiagrams';

const primitives={Rect,Circle,Ellipse,Path,Line,G};
function shapes(nodes){
  return nodes.map(({tag,props,children},i)=>React.createElement(primitives[tag],{...props,key:i},children?shapes(children):undefined));
}
export function FeatureDiagram({id,value,width='100%',height=132}){
  const f=buildingFeatures[id];
  if(!f)return null;
  return <Svg width={width} height={height} viewBox="0 0 240 120" accessibilityElementsHidden>
    {shapes(venueDiagram(f.shape,value))}
  </Svg>;
}

function Controls({id}){
  const [value,setValue]=useState(()=>featureInitial(id));
  const reading=featureReading(id,value);
  return <View style={{gap:10}}>
    <View accessibilityLabel={reading.status} style={{backgroundColor:'#f3e5c4',borderWidth:2,borderColor:'#98794b',padding:5,borderRadius:5}}>
      <FeatureDiagram id={id} value={value}/>
    </View>
    <PixelText size="small" style={{fontWeight:'700'}}>{reading.status}</PixelText>
    <PixelText size="small">{reading.words}</PixelText>
    <View style={{gap:7}}>
      {featureActions(id,value).map(action=><TrailAction key={action.id}
        label={action.label} tone={action.selected?'accent':'paper'} disabled={action.disabled}
        onPress={()=>setValue(current=>featureChange(id,current,action.id))}/>)}
    </View>
  </View>;
}

export default function VenueFeature({id}){
  return buildingFeatures[id]?<Controls key={id} id={id}/>:null;
}

export const VenueFeatureProp=memo(function VenueFeatureProp({id,width,height}){
  const model=featureInitial(id);
  if(!model)return null;
  // Mount on the furniture top, keeping its established footprint and depth.
  return <View pointerEvents="none" style={{position:'absolute',left:width*.05,
    bottom:height*.46,width:width*.9,height:Math.min(height*.66,width*.55)}}>
    <FeatureDiagram id={id} value={model} width="100%" height="100%"/>
  </View>;
});
