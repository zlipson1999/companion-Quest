const gaits={
  bound:['Spring step','pounces twice, then waits for your hand',13,4,235],
  glide:['Glide','traces a small circle above your shoulder',9,6,540],
  pad:['Soft paws','presses its forehead to your knee',4,3,330],
  sway:['Tidal sway','sways in time with your breathing',6,8,440],
  plant:['Heavy tread','plants its feet and gives a proud stomp',3,2,470],
  sprout:['Leaf skip','lifts its leaves and skips around you',10,4,370],
};
export function gaitOf(member) {
  if(!member)return null;
  const id=member.baseId||member.id, c=member.creature||member;
  const key=/pup|kit|purr|pounce|fox|lynx|fernap/.test(id)?'pad'
    :/fin|cup|dewb|brine/.test(id)?'sway'
    :/wisp|kite|loft|wing|moth|feather|whist/.test(id)?'glide'
    :({stone:'plant',grove:'sprout',wind:'glide',tide:'sway',ember:'bound',rest:'pad'})[c.type]||'bound';
  const [name,line,rise,turn,pace]=gaits[key];
  return {key,name,line,rise,turn,pace:pace+24*((c.stage||1)-1)};
}
export const abilities=[
  [15,'Early Guard','Absorb 3 damage on the first counter.'],
  [35,'Tandem Strike','Your opening move gains 5 power.'],
  [60,'Open Heart','Gain 8 percentage points on a Kinship Knot offer.'],
];
export function bondArts(member,enabled=true) {
  const n=enabled?member?.bond||0:0;
  return {shield:n>=15?3:0,strike:n>=35?5:0,friend:n>=60?.08:0};
}
const tastes={
  Adventurous:['hills','celebrate','Dashes ahead to scout your next climb.'],
  Protective:['strength','watch','Checks your footing, then nods once.'],
  Shy:['mobility','love','Takes a little step closer and leans against you.'],
  Mischievous:['intervals','chase','Repeats your last rep backwards.'],
  Affectionate:['cooldowns','love','Runs over for a long cuddle.'],
  Competitive:['intervals','celebrate','Bounces on the spot, ready for a rematch.'],
  Lazy:['cooldowns','sleep','Curls up by your shoes, perfectly content.'],
  Curious:['mobility','watch','Tries your last stretch with a puzzled tilt.'],
};
export function workoutMood(trait,work='') {
  const [favorite,pose,line]=tastes[trait.name]||tastes.Curious;
  const style=/strength|core|rower/.test(work)?'strength':/warmup|mobility/.test(work)?'mobility':
    /cool|rest/.test(work)?'cooldowns':/stair|climb|tread/.test(work)?'hills':'intervals';
  return {favorite,pose:favorite===style?'celebrate':pose,line:favorite===style?'That’s my favorite! '+line:line};
}
export function attraction(map,player,trait) {
  const options=[
    [/sofa|chair|bed|mat|bench/i,'sleep','Found a nap spot.'],
    [/book|desk|shelf|piano/i,'watch','What’s on the next page?'],
    [/plant|fern|herb|flower|tree/i,'love','A new leaf!'],
    [/table|counter|bowl|basket|sink/i,'watch','Smells good!'],
    [/lantern|geode|stone|seam|crystal/i,'find','A tiny light!'],
    [/chest|rug|toy|cushion/i,'celebrate','A hiding place!'],
  ];
  const found=[];
  for(const f of map.furnishings||[]){
    const kind=options.find(([pattern])=>pattern.test(f.name));
    if(!kind)continue;
    const gap=p=>Math.max(f.x-p.x,0,p.x-f.x-(f.width||1)+1)+Math.max(f.y-p.y,0,p.y-f.y-(f.height||1)+1);
    if(gap(player)>trait.range+2)continue;
    const pose=kind[1];
    const favorite=({sleep:'rest',watch:'watch',love:'pet',celebrate:'play'})[pose]===trait.favorite;
    found.push({gap,pose,words:kind[2],rank:gap(player)-(favorite?3:0)});
  }
  return found.sort((a,b)=>a.rank-b.rank)[0];
}
