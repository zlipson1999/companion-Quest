// Sunkist Lane has one local calendar. Scouting another hour changes the
// daylight and residents together, never the date that pays daily rewards.
const seasons = ['winter', 'spring', 'summer', 'autumn'];
const skies = ['clear', 'rain', 'storm', 'snow'];
export function worldClock(state, date = new Date()) {
  const plan = state?.meta?.sunkistChapter && state.meta.almanac || {};
  const humanHour = date.getHours();
  const hour = Number.isInteger(plan.hour) && plan.hour >= 0 && plan.hour < 24 ? plan.hour : humanHour;
  const minute = hour === humanHour && plan.hour == null ? date.getMinutes() : 0;
  const month = date.getMonth();
  const day = date.getDate();
  const dayKey = [date.getFullYear(), String(month + 1).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
  const season = seasons.includes(plan.season) ? plan.season : seasons[Math.floor(((month + 1) % 12) / 3)];
  const front = (date.getFullYear() + month * 17 + day * 13 + Math.floor(hour / 4) * 7) % 17;
  const natural = front < 10 ? 'clear' : season === 'winter' ? 'snow' : front === 16 ? 'storm' : 'rain';
  const weather = skies.includes(plan.weather) ? plan.weather : natural;
  const period = hour < 5 || hour >= 20 ? 'night' : hour < 8 ? 'dawn' : hour < 17 ? 'day' : 'dusk';
  return { hour, minute, dayKey, season, weather, night: period === 'night', period };
}
export const clockLabel = ({ hour, minute }) => (hour % 12 || 12) + ':' + String(minute).padStart(2, '0') + (hour < 12 ? ' am' : ' pm');
export function adjustSky(state, { payload }) {
  const { hour, season, weather } = payload || {};
  const almanac = {
    hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : null,
    season: seasons.includes(season) ? season : null,
    weather: skies.includes(weather) ? weather : null,
  };
  return { ...state, meta: { ...state.meta, almanac } };
}
