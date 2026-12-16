import assert from 'node:assert/strict';
import { ROUTES, emptyTrails } from '../src/data/routes.js';
import { priceOf } from '../src/data/shop.js';
import { finiteTrailFrame, finiteTrailLayout } from '../src/data/finiteTrail.js';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState } from '../src/state/sunkistReview.js';
import { expeditionBattle, survey, trailNotes, trailGuideAt, waypointsFor, wildernessReducer, wildDay } from '../src/state/wildernessReducer.js';

const make = (miles = 0) => {
  const s = hydrateSave(episodeState(FRESH, createPracticeSave(FRESH, FRESH.meta.createdAt), 'free'));
  s.trails = emptyTrails();
  s.trails.progress.maple.miles = miles;
  s.meta.almanac = { season: 'summer', hour: 12, weather: 'clear' };
  return s;
};
const run = (s, job, value, routeId = s.trails.activeId) =>
  wildernessReducer(s, { type: 'WILD_LIFE_DO', payload: { routeId, job, value } });
const initial = make();
for (const job of ['mend','catch','buy','clear','search','trainer','cut','decipher','habitat','photograph']) {
  assert.equal(run(initial, job), initial);
}
assert.equal(run(initial, 'care', null, 'cairn'), initial);
const ordinary = { ...initial, meta: {} };
assert.equal(run(ordinary, 'forage'), ordinary);
const stale = { ...initial, meta: { ...initial.meta, practice: false } };
assert.equal(run(stale, 'forage'), stale);
const missing = { ...initial, party: [] };
assert.equal(run(missing, 'forage'), missing);
assert.equal(run(initial, 'bake'), initial);
assert.equal(run(initial, 'stew'), initial);
assert.equal(expeditionBattle(survey(initial), 'trainer'), null);

const camp = run(initial, 'forage');
assert.equal(survey(camp).berries, 3);
assert.equal(run(camp, 'forage'), camp);
const food = run(camp, 'bake');
assert.equal(food.bag.energybar, 1);
assert.equal(run(food, 'bake'), food);
const brushed = run(food, 'care');
assert.equal(brushed.party[0].bond, 3);
assert.equal(run(brushed, 'care'), brushed);
assert.equal(brushed.party[1], initial.party[1]);
const wounded = make(0.05);
wounded.party[0].hp = 1;
assert.equal(run(wounded, 'rest').party[0].hp, 16);
const mended = run(wounded, 'mend');
assert.equal(mended.bag.apple, 1);
assert.equal(mended.bag.water, 1);
assert.equal(run(mended, 'mend'), mended);
const rested = run(mended, 'rest');
assert.equal(rested.party[0].hp, 60);
assert.equal(run(rested, 'rest'), rested);
assert.equal(rested.trails, wounded.trails);
assert.equal(rested.stats, wounded.stats);
assert.equal(rested.history, wounded.history);
console.log('ok   shelter, camp cooking, partner care, daily limits, save boundaries and untouched fitness records');

const shore = run(make(0.1), 'forage');
assert.equal(run(shore, 'catch', 'made-up'), shore);
const catchOfDay = survey(shore).fish;
assert.equal(catchOfDay, 'Sunscale');
const landed = run(shore, 'catch', catchOfDay);
assert.equal(survey(landed).fillets, 1);
assert.equal(run(landed, 'catch', catchOfDay), landed);
const meal = run(landed, 'stew');
assert.equal(meal.party[0].bond, 6);
assert.equal(survey(meal).fillets, 0);
assert.deepEqual(meal.meta.wilderness.species, [catchOfDay]);
assert.equal(wildDay({ night: true, weather: 'snow' }), 'Glass char');
assert.equal(wildDay({ night: false, weather: 'rain' }), 'Raindrop loach');
const market = make(0.2);
assert.equal(run(market, 'buy', 'knot'), market);
const purchase = run(market, 'buy', 'apple');
assert.equal(purchase.bag.apple, 1);
assert.equal(purchase.credits, market.credits - priceOf('apple'));
const poor = { ...market, credits: 0 };
assert.equal(run(poor, 'buy', 'apple'), poor);
const night = survey({ ...market, meta: { ...market.meta, almanac: { hour: 23, weather: 'clear' } } });
assert.equal(night.stock[2], 'charm');
assert.notEqual(night.trainer, survey(market).trainer);
const wet = survey({ ...market, meta: { ...market.meta, almanac: { hour: 10, weather: 'storm' } } });
assert.equal(wet.stock[2], 'knot');
console.log('ok   seasonal fish, camp meals, merchant stock, hour, weather and credit validation');

const woods = make(0.9);
assert.equal(run(woods, 'cut'), woods);
assert.equal(run(woods, 'search', -1), woods);
const cave = run(woods, 'search', survey(woods).tunnel);
assert.equal(cave.bag.knot, woods.bag.knot + 1);
assert.equal(run(cave, 'search', survey(cave).tunnel), cave);
const {underPlan}=await import('../src/data/underways.js');
const plan=underPlan(cave.trails.activeId,'cave');
const answer=[[2,2],[...plan.notes].reverse(),[0,2],[2,1,0]][plan.kind];
assert.equal(run(woods,'caveDeep',answer),woods);
assert.equal(run(cave,'caveDeep',[4]),cave);
const deep=run(cave,'caveDeep',answer);
assert.equal(deep.credits,cave.credits+5);
assert.equal(deep.bag.knot,cave.bag.knot+1);
assert.equal(run(deep,'caveDeep',answer),deep);
const clear = run(cave, 'clear');
assert.equal(expeditionBattle(survey(clear), 'habitat'), null);
const bypass = run(clear, 'cut');
assert.equal(survey(bypass).stops.find((p) => p.id === 'habitat').shortcut, true);
assert.equal(bypass.trails, woods.trails);
for (const id of ['habitat', 'trainer']) {
  const encounter = expeditionBattle(survey(bypass), id);
  assert.equal(encounter.from, 'route');
  assert.equal(encounter.routeId, 'maple');
  assert.equal(encounter.isCompanion, id === 'habitat');
  assert.equal(!!encounter.warden, false);
  assert.equal(!!encounter.trainerBattle, id === 'trainer');
  assert.equal(run(bypass, id, 'wrong'), bypass);
  const accepted = run(bypass, id, encounter.creatureId);
  assert.equal(accepted.trails, woods.trails);
  assert.equal(expeditionBattle(survey(accepted), id), null);
}
const crest = make(1.5);
assert.equal(run(crest, 'decipher', 'no'), crest);
const solved = run(crest, 'decipher', survey(crest).runes.join('/'));
assert.equal(solved.bag.charm, 1);
assert.equal(run(solved, 'decipher', survey(crest).runes.join('/')), solved);
const photo = run(solved, 'photograph');
const loaded = hydrateSave(JSON.parse(JSON.stringify(photo)));
assert.deepEqual(trailNotes(loaded), trailNotes(photo));
assert.equal(trailNotes(photo).photo.memberId, photo.party[0].id);
assert.equal(trailNotes(photo).photo.season, 'summer');
console.log('ok   cave and ruins puzzles, secret passage, trainer and habitat handoffs, side-path rewards and saved portraits');

for (const route of ROUTES) {
  const sites = waypointsFor(route, { miles: 0 });
  assert.equal(sites.length, 10);
  assert.equal(new Set(sites.map((s) => s.id)).size, 10);
  assert.ok(sites.every((s, i) => !s.reached && s.miles < route.miles && (!i || s.miles > sites[i - 1].miles)));
  assert.ok(waypointsFor(route, { miles: 0, pin: true }).every((s) => s.reached));
  for (const [width, height] of [[320, 255], [390, 568], [800, 400]]) {
    const layout = finiteTrailLayout({ width, height, routeId: route.id, trailMiles: route.miles, group: route.stageTone });
    for (const site of sites) {
      const frame = finiteTrailFrame(layout, site.miles);
      const reached = waypointsFor(route, { miles: site.miles });
      const before = trailGuideAt(reached, frame.miles - 0.001);
      assert.equal(before.next, site.id);
      assert.equal(before.remaining, 0.01);
      assert.equal(before.site, undefined);
      assert.equal(trailGuideAt(sites,frame.miles).site, undefined, 'No distance credit from rendering');
      assert.equal(trailGuideAt(reached,frame.miles).site, site.id, route.id+' '+site.id);
      assert.ok(frame.screen.x>0 && frame.screen.x<width && frame.screen.y>0 && frame.screen.y<height);
    }
  }
}
console.log('ok  ', ROUTES.length * 10, 'named stops unlock as the visible party arrives at three screen sizes');
