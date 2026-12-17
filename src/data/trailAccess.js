// A town's own streets lead to its trails. This module describes access;
// it never creates an intermediate map or awards distance for town walking.
import { getRoute, ROUTES, trailGateRoute } from './routes';
import { trailTown, localTrail, whereabouts, townChallenge, towns } from './travel';

export function gateDetails(state,id,entrance={}) {
  const {town}=whereabouts(state);
  if(!town.trails.includes(id))return null;
  const route=getRoute(id),progress=state.trails.progress[id]||{},open=localTrail(state,id);
  const previous=trailGateRoute(id),host=previous&&trailTown(previous.id);
  const next=ROUTES[ROUTES.findIndex(r=>r.id===id)+1],dest=next&&trailTown(next.id);
  const unlock=!next?'Last trail of the journey':dest===town?'Opens '+next.name:
    'Next town · '+dest.name+' for '+next.name;
  const locked=!open&&previous?'Clear '+previous.name+(host===town?' first':' in '+host.name):'';
  return {...entrance,id,route,progress,open,locked,unlock,
    direction:entrance.direction||route.biomeName,level:townChallenge(id,progress.miles).level};
}

export function directions(state) {
  const {town}=whereabouts(state),next=town.trails.find(id=>!state.trails.progress[id]?.pin);
  if(next){
    const gate=gateDetails(state,next);
    return gate.locked||'Next trail · '+gate.route.name+' · '+gate.route.miles+' mi';
  }
  const target=towns[town.tier+1];
  if(!target)return 'All 26 trails cleared · Visit League Hall in Sunkist Lane';
  if(town.id==='pinecross')return 'Return to Sunkist Lane. Cross Glimmerdeep on foot to Alder Reach.';
  return 'Take the road to '+target.name+' for '+getRoute(target.trails[0]).name+'.';
}
