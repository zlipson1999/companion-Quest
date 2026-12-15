import { BAYS, BUILD_PRICE, FURNITURE, CROPS, GUESTS, HABITATS, canHost, homeOf, plotState, printsOf, trophyList } from '../data/homestead';
import { worldClock } from './livingClock';

// Home activity changes the practice home only. Sharing pretend food, for
// example, cannot record a meal or earn real fitness rewards.
export function homeReducer(state, action, now = Date.now()) {
  if (!state.meta?.sunkistChapter || !state.meta.practice || !state.meta.townTourDone) return state;
  const h = homeOf(state);
  const { id, bay, index } = action.payload || {};
  const update = (patch, cost = 0) => Number.isFinite(state.credits) && state.credits >= cost
    ? { ...state, credits: state.credits - cost, meta: { ...state.meta, homestead: { ...h, ...patch } } } : state;
  const member = state.party[state.activeIndex];
  switch (action.type) {
    case 'HOME_LIFE_BUILD':
      return h.expanded ? state : update({ expanded: true }, BUILD_PRICE);
    case 'HOME_LIFE_PLACE': {
      const slot = BAYS.find((s) => s.id === bay && (h.expanded || s.room !== 'sunroom'));
      const item = FURNITURE.find((entry) => entry.id === id);
      if (!slot || (id !== null && !item) || h.layout[bay] === id) return state;
      const layout = { ...h.layout };
      const old = Object.keys(layout).find((key) => layout[key] === id);
      // Swap in one transaction, or pack the replaced item in storage.
      if (old) {
        if (layout[bay]) layout[old] = layout[bay];
        else delete layout[old];
      }
      if (id === null) delete layout[bay];
      else layout[bay] = id;
      if (!item || h.owned.includes(id)) return update({ layout });
      return update({ layout, owned: [...h.owned, id] }, item.price);
    }
    case 'HOME_LIFE_BED': {
      const bed = HABITATS.find((b) => b.id === id);
      if (!bed || !Number.isInteger(index) || !state.party[index] || h.beds[index] === id) return state;
      const purchased = 'habitat-' + id;
      const beds = { ...h.beds, [index]: id };
      return h.owned.includes(purchased) || !bed.price
        ? update({ beds }) : update({ beds, owned: [...h.owned, purchased] }, bed.price);
    }
    case 'HOME_LIFE_PLANT':
    case 'HOME_LIFE_WATER':
    case 'HOME_LIFE_PICK': {
      if (!Number.isInteger(index) || index < 0 || index >= (h.expanded ? 3 : 1)) return state;
      const plots = h.plots.slice();
      const { empty, dry, crop, ready } = plotState(plots[index], now);
      if (action.type === 'HOME_LIFE_PLANT' && empty && CROPS.some((c) => c.id === id)) {
        plots[index] = { crop: id };
        return update({ plots });
      }
      if (action.type === 'HOME_LIFE_WATER' && dry) {
        plots[index] = { crop: crop.id, readyAt: now + crop.seconds * 1000 };
        return update({ plots });
      }
      if (action.type === 'HOME_LIFE_PICK' && ready) {
        plots[index] = null;
        return update({ plots, harvests: h.harvests + 1,
          pantry: { ...h.pantry, [crop.id]: (h.pantry[crop.id] || 0) + 1 } });
      }
      return state;
    }
    case 'HOME_LIFE_COOK':
      if (!CROPS.some((c) => c.id === id) || !(h.pantry[id] > 0)) return state;
      return update({ pantry: { ...h.pantry, [id]: h.pantry[id] - 1 }, dishes: { ...h.dishes, [id]: (h.dishes[id] || 0) + 1 } });
    case 'HOME_LIFE_SHARE': {
      if (!member || !CROPS.some((c) => c.id === id) || !(h.dishes[id] > 0)) return state;
      const guest = GUESTS.find((g) => g.id === h.guest);
      const key = 'table-' + (guest?.id || 'family');
      const { dayKey, season, period } = worldClock(state, new Date(now));
      const picture = { id: key, memberId: member.id, growthPath: member.growthPath ?? null, guest: guest?.id, outfit: state.playerOutfit,
        gender: state.playerGender, title: guest ? 'Supper with ' + guest.name : 'A meal together', dayKey, season, period };
      return update({ dishes: { ...h.dishes, [id]: h.dishes[id] - 1 }, meals: h.meals + 1,
        visitors: { ...h.visitors, [key]: picture }, photo: key });
    }
    case 'HOME_LIFE_INVITE':
      return id === null || canHost(state, GUESTS.find((g) => g.id === id)) ? update({ guest: id }) : state;
    case 'HOME_LIFE_FRAME':
      return id === null || printsOf(state).some((print) => print.id === id) ? update({ photo: id }) : state;
    case 'HOME_LIFE_TROPHY':
      return trophyList(state).some((t) => t.id === id) ? update({ trophy: id }) : state;
    default:
      return state;
  }
}
