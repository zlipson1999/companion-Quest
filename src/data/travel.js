// The road ends on both sides of Glimmerdeep. Visiting a stop, opening
// its first trail and being able to drive there are separate facts.
import { getRoute, isTrailUnlocked, trailGateRoute } from './routes';

export const towns = [
  ['sunkist','Sunkist Lane','west',['maple','cairn','gale'],'The orange trees mark the road home. The gym and Town Hall are a short walk from the stand.'],
  ['pinecross','Pinecross','west',['canopy','rill','ember'],'Above the sawmill, three paths climb from the river to the cinder fields.'],
  ['alder','Alder Reach','east',['saltglass','tideglass','suncrack','redmesa'],'Beyond the postbox, the old lighthouse overlooks a harbor full of life.'],
  ['fenlight','Fenlight','east',['reedwalk','moonfen','needlesnow','frostpine'],'Follow the reeds to the foot of the snow pass. The inn lights shimmer across the lake.'],
  ['coppervale','Coppervale','east',['echorail','copper','cometgrass','starfall'],'The clock tower rings across the old railway and the wheat fields beyond.'],
  ['amberwick','Amberwick','east',['honeyfall','amber','staticridge','thunderstep'],'The millers watch the upper ridge for lightning. Their orchard paths wind out toward the hills.'],
  ['ringhaven','Ringhaven','east',['rootwater','mangrove','ringwood','deephorizon'],'Beyond the stilt houses, the boardwalk runs between the roots of the oldest trees on the coast.'],
].map(([id,name,side,trails,note],tier)=>({id,name,side,trails,note,tier}));
export const townById = id => towns.find(t=>t.id===id);
export const trailTown = id => towns.find(t=>t.trails.includes(id));
export const onJourney = state => !!(state.meta?.practice && state.meta.sunkistChapter && state.meta.townTourDone);
export const crossing = ['sunkist','tunnel','lantern','mirror','windrise','alder'];
export function whereabouts(state) {
  const trip=state.meta?.travel || {};
  // Very old location records used "alder" as an outdoor cave area.
  const town=townById(trip.chamber==='alder'?'alder':trip.town) || towns[0];
  const chamber=trip.chamber==='vault' || crossing.slice(1,-1).includes(trip.chamber) ? trip.chamber : null;
  const visited={...trip.visited,sunkist:true,[town.id]:true};
  // A completed mountain crossing in a pre-road save is proof of a visit.
  if (state.meta?.lane?.passage?.crossed) visited.alder=true;
  const saved=townById(trip.saved?.town) && visited[trip.saved.town] ? trip.saved : null;
  return {town,chamber,visited,saved};
}
export function localTrail(state,id) {
  if (!isTrailUnlocked(id,state.trails)) return false;
  if (!onJourney(state)) return true;
  const {town,chamber}=whereabouts(state);
  return !chamber && town.trails.includes(id);
}
export function trailHint(state,id) {
  const gate=trailGateRoute(id);
  const host=trailTown(id);
  if (!host) return 'Unknown trail';
  if (!isTrailUnlocked(id,state.trails)) return host.name+' · Clear '+gate.name+' first';
  if (localTrail(state,id)) return host.name;
  return 'Start this trail in '+host.name;
}
export function roadOpen(state,id) {
  const {town,chamber,visited}=whereabouts(state);
  const next=townById(id);
  return !!(onJourney(state) && next && !chamber && town.side===next.side &&
    Math.abs(next.tier-town.tier)===1 && (visited[id] || isTrailUnlocked(next.trails[0],state.trails)));
}
export function taxiPlan(state,id) {
  const {town,chamber,visited}=whereabouts(state);
  const target=townById(id);
  if (!onJourney(state) || !target || chamber || !visited[id]) return null;
  const transfer=target.side!==town.side;
  const stop=transfer ? townById(town.side==='east'?'alder':'sunkist') : target;
  if (!visited[stop.id]) return null;
  return {stop,transfer};
}
export function homeScreen(state) {
  if (!onJourney(state)) return 'hub';
  const {chamber,town}=whereabouts(state);
  if (chamber) return chamber==='tunnel' ? 'tunnel' : 'caverns';
  return town.id==='sunkist' ? 'hub' : town.id==='alder' ? 'district' : 'station';
}
// A journal link, back button or old selected trail must not jump a cave.
export function reachableScreen(state,name) {
  if (!onJourney(state)) return name==='junction' ? 'hub' : name;
  const {town,chamber}=whereabouts(state);
  const here=homeScreen(state);
  if(name==='district' && (chamber || town.id==='sunkist'))return here;
  if (name==='route' && !localTrail(state,state.trails.activeId)) return here==='hub' ? 'station' : here;
  if (['station','story','junction'].includes(name) && chamber) return here;
  if (['caverns','tunnel'].includes(name) && name!==here) return here;
  if (['hub','gym','rest','cottage','homeIntro','clubhouse','homestead','laneLife','townWellness'].includes(name)
    && (town.id!=='sunkist' || chamber)) return here;
  return name;
}
export function travelReducer(state,action) {
  if (!onJourney(state)) return state;
  const {town,visited,saved,chamber}=whereabouts(state);
  const trip=state.meta.travel || {};
  const payload=action.payload || {};
  const write=(patch,trails=state.trails)=>({...state,trails,meta:{...state.meta,
    travel:{...trip,visited,town:town.id,...patch}}});
  function arrive(id,preferred) {
    const dest=townById(id);
    const choices=id===town.id ? state.trails.activeId : trip.selected?.[id];
    const open=dest.trails.filter(t=>isTrailUnlocked(t,state.trails));
    const activeId=[preferred,choices,...open].find(t=>open.includes(t)) || dest.trails[0];
    const selected={...trip.selected,[town.id]:state.trails.activeId};
    return write({town:id,chamber:null,visited:{...visited,[id]:true},selected}, {...state.trails,activeId});
  }
  switch (action.type) {
    case 'TRAVEL_STEP': {
      const from=crossing.indexOf(chamber || town.id);
      const to=crossing.indexOf(payload.id);
      if (from<0 || to<0 || Math.abs(from-to)!==1) return state;
      return townById(payload.id) ? arrive(payload.id) : write({chamber:payload.id,north:to>from});
    }
    case 'TRAVEL_ROAD': return roadOpen(state,payload.id) ? arrive(payload.id) : state;
    case 'TRAVEL_SAVE': {
      if (chamber) return state;
      return write({saved:{town:town.id,trail:localTrail(state,state.trails.activeId)?state.trails.activeId:null}});
    }
    case 'TRAVEL_TAXI': {
      const id=payload.resume ? saved?.town : payload.id;
      const ride=taxiPlan(state,id);
      if (!ride) return state;
      return arrive(ride.stop.id,payload.resume && !ride.transfer ? saved.trail : null);
    }
    default:return state;
  }
}

export function townChallenge(id,miles=0) {
  const town=trailTown(id);
  if (!town) return null;
  const progress=Math.min(1,Math.max(0,miles/getRoute(id).miles));
  const level=1+town.tier*8+town.trails.indexOf(id)*2+Math.floor(progress*2);
  return {level,extraReps:town.tier,resolveMult:1+(level-1)*.009,counterBonus:Math.floor((level-1)/10)};
}
