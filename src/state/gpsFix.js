function haversineMeters(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(Math.min(1,h)));
}

// Only the most recent anchor lives in the watcher. Coordinates never go to
// the journey, storage or sync. A gap starts a fresh segment, never a shortcut.
export function acceptFix(previous,location){
  const {latitude,longitude,accuracy}=location?.coords||{};
  const t=location?.timestamp;
  if(!Number.isFinite(t)||t<0||!Number.isFinite(latitude)||!Number.isFinite(longitude)||
    Math.abs(latitude)>90||Math.abs(longitude)>180||!Number.isFinite(accuracy)||accuracy<0||accuracy>25)
    return {anchor:null,meters:0,weak:true};
  const anchor={latitude,longitude,accuracy,t};
  if(!previous||t-previous.t>30000)return {anchor,meters:0};
  if(t<=previous.t)return {anchor:previous,meters:0};
  const distance=haversineMeters(previous,anchor);
  if(distance<Math.max(2,.35*Math.max(accuracy,previous.accuracy)))return {anchor:previous,meters:0};
  if(distance>Math.max(10,20*(t-previous.t)/1000))return {anchor:previous,meters:0,weak:true};
  return {anchor,meters:distance};
}
