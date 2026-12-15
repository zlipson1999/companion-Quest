// Read actual in-game registry without bundling Expo on Node.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { familyChain, WILD_COMPANION_IDS, OBSTACLE_IDS } from '../src/data/creatures.js';
import { hydrateSave, FRESH } from '../src/state/hydrate.js';
import { FIELD_NOTES, PATH_NOTES } from '../src/data/fieldNotes.js';
import { PATHS } from '../src/data/combatArts.js';
import { learnedMovesFor } from '../src/data/battleMoves.js';
import { pathOptions } from '../src/state/combatReducer.js';
import { SUNKIST_PARTNER } from '../src/data/rowanSpar.js';
const read=f=>readFileSync('src/data/'+f+'.js','utf8').replace(/^import .*;$/gm,'').replaceAll('export default ','const pages = ').replaceAll('export ','');
const { illustratedArtFor, fieldRegistry }=runInNewContext(['fieldPages','fieldArt','residentAtlas','characterArt'].map(read).join('\n')+'\n({illustratedArtFor,fieldRegistry})',{require:p=>p});
const families=WILD_COMPANION_IDS.flatMap(familyChain);
assert.equal(families.length,174);
assert.deepEqual(Object.keys(fieldRegistry).sort(),families.slice().sort());
assert.deepEqual(Object.keys(FIELD_NOTES).sort(),WILD_COMPANION_IDS.slice().sort());
const unique=new Set();
for(const [id,path] of [...families.map(id=>[id]),...Object.keys(PATH_NOTES).map(p=>['monolithound',p])]){
  const get=extra=>illustratedArtFor(id,{growthPath:path,...extra});
  const front=get({}), rear=get({locomotion:true,facing:'up'});
  const stride=get({walking:true,cycle:0}),away=get({walking:true,cycle:0,facing:'up'});
  const views=[front,rear,stride,away];
  assert(learnedMovesFor({id,xp:0,growthPath:path})[0].exercise);
  for (const [index,art] of views.entries()){
    assert(art.source.includes('/field14/page') && art.fieldKey===(path||id));
    if(path)assert(art.source.endsWith('page49.png'));
    assert.equal(art.slot,index);
    const [x,y,w,h]=art.frame;
    assert(x>=0 && y>=0 && w>75 && h>75 && x+w<=art.sheet[0] && y+h<=art.sheet[1],id);
    unique.add(art.source+'|'+art.frame.join(','));
    if(art.outline)assert(art.clipPath.startsWith('polygon('));
  }
  assert.equal(get({walking:true,cycle:2,facing:'up'}).mirror,!away.mirror);
  assert.equal(get({walking:true,cycle:1,facing:'up'}).frame,rear.frame);
  assert.equal(get({walking:true,cycle:0,facing:'up',reduceMotion:true}).frame,rear.frame);
  assert.equal(get({walking:true,reduceMotion:true}).frame,front.frame);
  assert.equal(get({facing:'left'}).mirror,false);
  assert.equal(get({facing:'right'}).mirror,true);
}
assert.equal(unique.size,708);
for(const id of OBSTACLE_IDS)assert(illustratedArtFor(id) && !fieldRegistry[id]);
for(const id of ['emberkit','sproutle','dewbble'])assert(illustratedArtFor(id,{expression:'sleep'}).source.endsWith('page12.png'));
assert.equal(SUNKIST_PARTNER.name,'Shale');
for(const [i,{key,form}] of pathOptions({id:'cairnhound'}).entries()){
  assert.equal(form.name,PATHS[key].hound);
  const item={id:form.id,baseId:'pebblepup',pathName:['Granitusk','Cairnheart','Cragrunner'][i],growthPath:key,bond:33,xp:277,hp:33};
  const old=hydrateSave({...FRESH,party:[item],started:true});
  assert.equal(old.party[0].pathName,form.name);
  for(const p of ['xp','hp','bond','id','growthPath'])assert.equal(old.party[0][p],item[p]);
}
console.log('PASS 177 forms × 4 distinct poses, three sleeping starters, 16 separate obstacles, path upgrades, move signatures and reduced motion.');
