import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {transformSync} from '@babel/core';
import * as identity from '../src/data/buildingIdentity.js';
import * as diagrams from '../src/data/venueDiagrams.js';
import {venues} from '../src/data/districtRooms.js';
import {isWalkable,interactionFrom} from '../src/data/maps.js';
import {pathToTile} from '../src/state/worldNavigation.js';

const {buildingFeatures,featureInitial,featureActions,featureChange,featureReading}=identity;
const assetSource=readFileSync(new URL('../src/data/illustratedAssets.js',import.meta.url),'utf8').replaceAll('export ','');
const {illustratedObjects}=runInNewContext(assetSource+'\n({illustratedObjects});',{require:path=>path});
const serialize=value=>JSON.stringify(value);
const rooms=Object.values(venues).flatMap(Object.values);
assert.equal(rooms.length,24);
assert.deepEqual(new Set(rooms.map(r=>r.buildingFeature)),new Set(Object.keys(buildingFeatures)));
let visited=0,changes=0;
const silhouettes=new Set();
for(const room of rooms){
  const id=room.buildingFeature,feature=buildingFeatures[id];
  const matching=room.furnishings.filter(f=>f.venueFeature===id);
  assert.equal(matching.length,1,id+' has one reachable working object');
  const f=matching[0],p=f.approach;
  assert.equal(f.interaction.kind,'venueFeature');
  assert.equal(f.interaction.feature,id);
  assert.equal(f.interaction.label,feature.title);
  assert.ok(isWalkable(room,p.x,p.y),id+' approach remains clear');
  assert.ok(pathToTile(room,room.spawn,p).length,id+' can be approached from its entrance');
  assert.ok([[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>interactionFrom(room,p.x+dx,p.y+dy,p)===f.interaction),id+' bump opens its own feature');
  assert.ok(illustratedObjects(room).some(o=>o.venueFeature===id),id+' signature reaches the renderer');
  assert.ok(room.furnishings.some(o=>o.interaction.kind===room.venue),id+' main service remains usable');
  assert.ok(pathToTile(room,p,{x:5,y:10}).length,id+' still has an exit');

  const initial=featureInitial(id),seen=new Set(),queue=[initial];
  const originalPicture=serialize(diagrams.venueDiagram(feature.shape,initial));
  assert.ok(!silhouettes.has(originalPicture),id+' owns a distinct instrument');
  silhouettes.add(originalPicture);
  let changedPicture=false;
  for(let i=0;i<queue.length;i++){
    const value=queue[i],key=serialize(value);
    if(seen.has(key))continue;
    seen.add(key);visited++;
    const before=serialize(value),reading=featureReading(id,value);
    assert.ok(reading.status&&reading.words);
    const shapes=diagrams.venueDiagram(feature.shape,value),picture=serialize(shapes);
    changedPicture ||= picture!==originalPicture;
    assert.ok(!picture.includes('NaN')&&!picture.includes('undefined'),id+' drawing has valid coordinates');
    assert.equal(featureChange(id,value,'not-a-control'),value,id+' rejects unknown controls');
    for(const action of featureActions(id,value)){
      const next=featureChange(id,value,action.id);
      assert.equal(serialize(value),before,id+' controls do not mutate prior state');
      assert.deepEqual(Object.keys(next).sort(),['bits','left','right','step','strands'],id+' keeps all changes local to the instrument');
      assert.ok(next.step>=0&&next.step<feature.scenes.length);
      assert.ok(next.left>=0&&next.left<=3&&next.right>=0&&next.right<=3);
      if(action.disabled)assert.equal(next,value,id+' disabled controls are inert');
      if(serialize(next)!==key)changes++;
      if(!seen.has(serialize(next)))queue.push(next);
    }
    assert.ok(queue.length<1000,id+' controls have a bounded state space');
  }
  assert.ok(changedPicture,id+' working controls visibly change its instrument');
}

// Mount the real component and operate real onPress handlers. React Native
// hosts are inert, but the component's state and public data functions run.
const code=transformSync(readFileSync(new URL('../src/components/VenueFeature.js',import.meta.url),'utf8'),{
  babelrc:false,configFile:false,
  plugins:['@babel/plugin-transform-react-jsx','@babel/plugin-transform-modules-commonjs'],
}).code;
const nodes=value=>!value||typeof value!=='object'?[]:Array.isArray(value)?value.flatMap(nodes):[value,...nodes(value.children)];
for(const id of Object.keys(buildingFeatures)){
  let values=[],cursor=0;
  const React={
    createElement:(type,props,...children)=>({type,props:props||{},children}),
    memo:fn=>fn,
    useState:initial=>{
      const index=cursor++;
      if(!(index in values))values[index]=typeof initial==='function'?initial():initial;
      return [values[index],next=>{values[index]=typeof next==='function'?next(values[index]):next;}];
    },
  };
  const dependencies={
    react:{__esModule:true,default:React,...React},
    'react-native':{View:'View'},
    'react-native-svg':{__esModule:true,default:'Svg',...Object.fromEntries(['Rect','Circle','Ellipse','Path','Line','G'].map(n=>[n,n]))},
    './PixelText':{__esModule:true,default:'PixelText'},'./TrailAction':{__esModule:true,default:'TrailAction'},
    '../data/buildingIdentity':identity,'../data/venueDiagrams':diagrams,
  };
  const exports={};
  runInNewContext(code,{exports,require:name=>{
    assert.ok(name in dependencies,'A local exhibit must not import game state or reward actions: '+name);
    return dependencies[name];
  }});
  const render=()=>{cursor=0;const wrapper=exports.default({id});return wrapper.type(wrapper.props);};
  let tree=render();
  const action=nodes(tree).find(n=>n.type==='TrailAction'&&!n.props.disabled&&!n.props.label.includes('Previous')&&
    (!buildingFeatures[id].scenes.find(s=>s.label===n.props.label)||n.props.tone!=='accent'));
  assert.ok(action,id+' exposes a usable control');
  const before=serialize(values);
  action.props.onPress();
  tree=render();
  assert.notEqual(serialize(values),before,id+' onPress updates the visible local model');
  assert.ok(nodes(tree).some(n=>n.type==='PixelText'&&n.children.includes(featureReading(id,values[0]).status)));
}
console.log(`PASS building identities: ${rooms.length} usable features, ${visited} reachable instrument states, ${changes} control transitions, real panel callbacks, services and exits preserved`);
