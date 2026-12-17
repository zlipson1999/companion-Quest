// Small working exhibits give each building a reason to be remembered.
// Their state belongs to the open exhibit, never to fitness or reward state.
const visit=(title,fixture,shape,mode,action,scenes,extra={})=>({
  title,fixture,shape,mode,action,scenes,...extra,
});
const scene=(label,words)=>({label,words});

export const buildingFeatures={
  'alder-gym':visit('Harbor tide gauge','Race results','tide','dial','Turn tide dial',[
    scene('Low water','The gauge uncovers the lower rowing steps. Lio starts the harbor warm-up here.'),
    scene('Rising tide','The float climbs past the blue mark. The rowing deck stays above the water.'),
    scene('High water','The red line marks the highest safe landing. Lio moves the crews to the upper steps.'),
  ]),
  'pinecross-lodge':visit('Track casting tray','Tracking log','tracks','select','Compare print',[
    scene('Forked print','Two narrow points mark a careful climber. Jules casts prints before rain can wash them away.'),
    scene('Round paw','The broad pad leaves four small toe marks. Its trail crossed the climber’s path by the brook.'),
    scene('Feather trace','A sweep of feather tips brushes the mud without leaving a deep heel.'),
  ]),
  'alder-inn':visit('Harbor shutters','Guestbook','shutters','shutters','shutter',[
    scene('Bluebell sea room','Open the three shutters to frame the fishing boats, the bell buoy and the distant lighthouse.'),
  ],{parts:['Fishing-boat','Bell-buoy','Lighthouse']}),
  'pinecross-inn':visit('Hearth air lever','Storm lamp','hearth','dial','Move air lever',[
    scene('Banked embers','Fern banks the coals while the bunk rooms sleep. The drying shelf stays gently warm.'),
    scene('Evening fire','A narrow draft lifts the flame. The inn’s two sleeping wings share this central hearth.'),
    scene('Bright cooking fire','The upper vent opens above the kettle. Fresh cedar stays in the basket for tomorrow.'),
  ]),
  'alder-research':visit('Prism bench','Survey archive','prism','dial','Rotate prism',[
    scene('White beam','Sunlight meets the flat face of the prism. Rotate it to follow the separated colors.'),
    scene('Three bands','Red, green and blue spread across Ines’s measuring card. The middle band crosses the notch.'),
    scene('Folded light','The glass sends the outer rays toward the sample tray. Ines uses this angle to compare sea glass.'),
  ]),
  'alder-beacon':visit('Lantern cutaway','Spare wicks','beacon','dial','Turn model lantern',[
    scene('Harbor sector','The little model lights the inner bay. Sol’s full-size controls are still at the keeper’s desk.'),
    scene('Cliff sector','The lens sweeps toward the pale cliffs. Its stepped rings gather light into one broad beam.'),
    scene('Open-water sector','The beam clears the breakwater. A painted boat becomes visible beyond the harbor mouth.'),
  ]),
  'pinecross-signal':visit('Valley echo receiver','Replacement cogs','echo','select','Tune receiver',[
    scene('Mill channel','The mill wheel answers with a steady wooden knock. Eli labels this receiver with a cedar tooth.'),
    scene('River channel','Water fills the horn with a low continuous rush. The river microphone hangs above the bridge.'),
    scene('Ridge channel','A distant signal returns after a pause. Eli compares the echo before sending a real mountain call.'),
  ]),
  'pinecross-mill':visit('Gear testing jig','Drying rack','gear','dial','Turn test handle',[
    scene('Mark at the top','Two cedar wheels meet tooth to tooth. The small paint marks show where Ida began the cut.'),
    scene('Half turn','The wider wheel turns more slowly. The smaller wheel carries the motion into the signal crank.'),
    scene('Marks meet again','Both marks return to the joining edge. A smooth turn means no tooth is catching.'),
  ]),
  'fenlight-hall':visit('Listening shutters','Visitor log','hide','select','Aim listening slit',[
    scene('Reed bed','A narrow opening keeps the hide dark. A reed stem bends before its hidden singer appears.'),
    scene('Open pool','The middle slit frames a wake on the pool. Ivo records its direction without disturbing the bank.'),
    scene('Sky window','The upper flap catches the returning flock. Ivo closes it before the nesting birds settle.'),
  ]),
  'fenlight-craft':visit('Nest camera','Quiet corner','nest','select','Check nest lens',[
    scene('Willow basket','A remote lens shows two speckled eggs. The small screen lets Pip check the nest from outside it.'),
    scene('Reed shelf','Three chicks sleep beneath the sheltering weave. Their parent is returning across the pool.'),
    scene('Old stump','This nest is empty. Pip leaves it intact for the next pair that finds the sanctuary.'),
  ]),
  'fenlight-inn':visit('Rain chain','Dry blankets','rain','dial','Guide the rain cup',[
    scene('Roof cup','Water gathers below the reed eaves. A copper cup catches the drops before they strike the porch.'),
    scene('Middle cup','The chain leads the water past the sleeping-room window. Each cup makes a softer note.'),
    scene('Garden basin','The last cup empties into the fern basin. Lark uses this water on dry mornings.'),
  ]),
  'fenlight-taxi':visit('Flood marker','Dry-boot shelf','flood','dial','Raise model waterline',[
    scene('Dry causeway','The lower road and raised waiting deck are both exposed. The blue peg marks ordinary water.'),
    scene('Marsh rise','Water reaches the lower roadside reeds. The dispatch hut and its dry-boot shelf stand higher.'),
    scene('Flood mark','The old red notch records a past flood. This model explains the long, raised approach to the hut.'),
  ]),
  'coppervale-hall':visit('Historic timetable drum','Timetable archive','timetable','page','Turn timetable drum',[
    scene('First freight','The first drum card pairs the canal lock with the morning goods train. A copper tab marks their meeting.'),
    scene('Market coach','The middle card leaves a gap for the market coach to cross the lock road.'),
    scene('Last arrival','The evening card leaves the inn lantern lit after the signal office closes. These are archive cards, not live departures.'),
  ]),
  'coppervale-craft':visit('Pendulum bench','Timing lamp','pendulum','dial','Adjust pendulum length',[
    scene('Short rod','The short model sweeps a tight arc. Bram compares the two ends of each swing before tuning a clock.'),
    scene('Middle rod','The brass weight hangs level with the chalk line. The bench keeps it clear of passing coats.'),
    scene('Long rod','The weight reaches the lower bay. The long pendulum is why Clock Works has its tall front window.'),
  ]),
  'coppervale-inn':visit('Carriage blind','Porter’s chest','carriage','shutters','blind',[
    scene('Quiet carriage room','Lift the three carriage blinds to see the lock, the station garden and the last signal lamp.'),
  ],{parts:['Canal','Garden','Signal']}),
  'coppervale-taxi':visit('Luggage scale','Left luggage','luggage','balance','Place luggage',[
    scene('Goods-office scale','Balance the demonstration cases on the two pans. The old goods office still has room to weigh a whole trunk.'),
  ],{noun:'case'}),
  'amberwick-hall':visit('Finish ribbon loom','Visitor log','loom','weave','Weave stripe',[
    scene('Studio ribbon','Choose the three strands of a little finish ribbon. Vale hangs the race’s original ribbon above this hand loom.'),
  ],{parts:['Edge','Middle','Border']}),
  'amberwick-craft':visit('Press cutaway','Delivery box','press','dial','Turn press screw',[
    scene('Fruit basket','The model shows washed apples above the slotted press bed. Alba keeps fruit delivery on the west side.'),
    scene('Pressing plate','The screw lowers the plate onto the fruit. The cutaway reveals the juice channel beneath it.'),
    scene('Bottle channel','Juice follows the gutter into the bottle bay. The real harvest work stays at Alba’s main workbench.'),
  ]),
  'amberwick-inn':visit('Honeyglass window','Evening tea','honeyglass','dial','Turn glass rosette',[
    scene('Morning amber','Amber panes turn the sunroom floor gold. Cora serves the first tea in this patch of light.'),
    scene('Orchard green','The rosette brings its green panes over the view. Apple leaves outside make moving shapes on the sill.'),
    scene('Rose evening','Rose glass softens the low sun. The hexagonal frame gives Honeycomb House its name.'),
  ]),
  'amberwick-taxi':visit('Harvest balance','Lost property','harvest','balance','Load basket',[
    scene('Coach loading model','Put sample baskets on either side of the coach rack. The harvest canopy leaves room to balance loads before departure.'),
  ],{noun:'basket'}),
  'ringhaven-hall':visit('Tide projection','Bound charts','projection','select','Project tide',[
    scene('Low tide','The projection uncovers the old root channel. Sela’s earliest charts follow these roots before the boardwalk existed.'),
    scene('Turning tide','Water separates the two low banks. The raised reading gallery stays above the blue line.'),
    scene('High tide','The inlet fills beneath the gallery. Only the marked landing stands clear of the projected water.'),
  ]),
  'ringhaven-craft':visit('Bearing instrument','Chart case','compass','dial','Rotate sighting arm',[
    scene('Red buoy','The first sighting points offshore. Ori fixes the buoy before drawing the entrance to the channel.'),
    scene('Mangrove gap','The second arm lines up with the gap between roots. The little window makes small shifts easy to see.'),
    scene('Sheltered dock','The last bearing falls inside the protected dock. Ori checks this angle before the skiff leaves.'),
  ]),
  'ringhaven-inn':visit('Story exchange','Borrowed books','book','page','Open next story',[
    scene('A cedar bookmark','A visitor from Pinecross left a sketch of a wheel turning after the river thawed. A thin cedar shaving marks the page.'),
    scene('A blue ribbon','A letter from Alder describes the first night the beacon returned. The writer tied a blue ribbon around the cover.'),
    scene('A pressed apple leaf','An Amberwick picker wrote down the names of everyone who helped with the final basket. Ren keeps the leaf between clean pages.'),
  ]),
  'ringhaven-taxi':visit('Dock signal model','Lost property','dock','shutters','signal',[
    scene('Dock dispatch','Raise the model’s approach flag, landing lamp and departure pennant. Ori’s crew can read them from the root bridge.'),
  ],{parts:['Approach flag','Landing lamp','Departure pennant']}),
};

export function featureInitial(id){
  if(!buildingFeatures[id])return null;
  return {step:0,bits:[false,false,false],strands:[0,1,2],left:0,right:0};
}
export function featureActions(id,value){
  const f=buildingFeatures[id];
  if(!f||!value)return [];
  if(f.mode==='shutters')return f.parts.map((label,i)=>({id:'toggle:'+i,label:(value.bits[i]?'Lower ':'Raise ')+label.toLowerCase()}));
  if(f.mode==='weave')return f.parts.map((label,i)=>({id:'strand:'+i,label:'Change '+label.toLowerCase()+' strand'}));
  if(f.mode==='balance')return [
    {id:'left',label:'Add '+f.noun+' on left',disabled:value.left===3},
    {id:'right',label:'Add '+f.noun+' on right',disabled:value.right===3},
    {id:'reset',label:'Clear both sides',disabled:!value.left&&!value.right},
  ];
  if(f.mode==='select')return f.scenes.map((s,i)=>({id:'select:'+i,label:s.label,selected:i===value.step}));
  return [{id:'next',label:f.action},{id:'previous',label:f.mode==='page'?'Previous page':'Turn back'}];
}
export function featureChange(id,value,action){
  const f=buildingFeatures[id],available=featureActions(id,value).find(a=>a.id===action);
  if(!f||!available||available.disabled)return value;
  if(action==='reset')return {...value,left:0,right:0};
  if(action==='left'||action==='right')return {...value,[action]:value[action]+1};
  const [kind,num]=action.split(':'),i=Number(num);
  if(kind==='toggle')return {...value,bits:value.bits.map((b,n)=>n===i?!b:b)};
  if(kind==='strand')return {...value,strands:value.strands.map((c,n)=>n===i?(c+1)%4:c)};
  if(kind==='select')return {...value,step:i};
  return {...value,step:(value.step+(action==='previous'?-1:1)+f.scenes.length)%f.scenes.length};
}
export function featureReading(id,value){
  const f=buildingFeatures[id];
  if(!f||!value)return null;
  const current=f.scenes[value.step]||f.scenes[0];
  if(f.mode==='balance'){
    const {left,right}=value;
    return {...current,status:`Left ${left} · Right ${right} · ${left===right?'Level':left>right?'Left side lower':'Right side lower'}`};
  }
  if(f.mode==='shutters')return {...current,status:f.parts.map((p,i)=>p+': '+(value.bits[i]?'raised':'lowered')).join(' · ')};
  if(f.mode==='weave')return {...current,status:value.strands.map(n=>['Cider gold','Leaf green','Berry red','Linen cream'][n]).join(' · ')};
  return {...current,status:current.label};
}

const validModes=new Set(['dial','select','shutters','balance','weave','page']);
for(const [id,f] of Object.entries(buildingFeatures)){
  if(!validModes.has(f.mode)||!f.fixture||!f.shape||!f.scenes.length)
    throw Error('Incomplete building feature '+id);
}
if(new Set(Object.values(buildingFeatures).map(f=>f.shape)).size!==Object.keys(buildingFeatures).length)
  throw Error('A building feature needs its own instrument silhouette');
