// Native vector diagrams of the working instruments. Shared primitives keep
// tiny props legible; every building owns a different silhouette and motion.
const ink='#4b3425',paper='#f4dfad',brass='#b98538',wood='#985b32',blue='#438d9a',green='#54805a';
const node=(tag,props,children)=>({tag,props,children});
const rect=(x,y,width,height,fill=paper,extra={})=>node('Rect',{x,y,width,height,fill,stroke:ink,strokeWidth:2,...extra});
const circle=(cx,cy,r,fill=brass,extra={})=>node('Circle',{cx,cy,r,fill,stroke:ink,strokeWidth:2,...extra});
const ellipse=(cx,cy,rx,ry,fill=paper,extra={})=>node('Ellipse',{cx,cy,rx,ry,fill,stroke:ink,strokeWidth:2,...extra});
const path=(d,fill='none',extra={})=>node('Path',{d,fill,stroke:ink,strokeWidth:2,strokeLinejoin:'round',...extra});
const line=(x1,y1,x2,y2,stroke=ink,width=2)=>node('Line',{x1,y1,x2,y2,stroke,strokeWidth:width});
const group=(transform,children)=>node('G',{transform},children);
const wave=(y,color=blue)=>path(`M12 ${y}Q27 ${y-7} 42 ${y}T72 ${y}T102 ${y}T132 ${y}T162 ${y}T192 ${y}T222 ${y}`, 'none',{stroke:color,strokeWidth:3});
const ring=(cx,cy,r)=>circle(cx,cy,r,'none',{stroke:brass,strokeWidth:5});
const gear=(x,y,r,angle)=>group(`translate(${x} ${y}) rotate(${angle})`,[
  ...Array.from({length:8},(_,i)=>group(`rotate(${i*45})`,[rect(-5,-r-6,10,14,wood)])),
  circle(0,0,r,wood),circle(0,0,r*.55,paper),line(0,-r+3,0,-r*.58,'#eee2bd',4),circle(0,0,4,brass),
]);
const boat=(x,y,color=wood)=>group(`translate(${x} ${y})`,[
  path('M-24 2H25L15 14H-15Z',color),line(0,2,0,-27),path('M2-25L19-4H2Z',paper),
]);
const egg=(x,y,color=paper)=>ellipse(x,y,9,13,color);
const apple=(x,y)=>group(`translate(${x} ${y})`,[circle(0,0,6,'#b94d38'),path('M0-5L2-11L8-10L3-6Z',green)]);
const book=(x,y,w=65)=>group(`translate(${x} ${y})`,[
  path(`M0 0Q${w/2} -10 ${w} 0V61Q${w/2} 51 0 61Z`,paper),
  line(w/2,-2,w/2,56),line(7,15,w/2-6,13,brass),line(w/2+6,13,w-7,15,brass),
]);
const lamp=(x,y,on)=>group(`translate(${x} ${y})`,[
  path('M-13-18H13L19 18H-19Z',on?'#efd077':'#687477'),rect(-17,18,34,5,wood),line(0,-18,0,-30),
  ...(on?[line(-23,-4,-31,-4,brass),line(23,-4,31,-4,brass)]:[]),
]);

export function venueDiagram(shape,value){
  const s=value.step||0,b=value.bits||[],strands=value.strands||[0,1,2];
  switch(shape){
    case 'tide':return [
      rect(43,10,30,99,paper),...Array.from({length:7},(_,i)=>line(48,21+i*12,64,21+i*12)),
      rect(15,90-s*23,210,20+s*23,blue,{stroke:'none',opacity:.65}),wave(90-s*23),
      rect(90,17,12,82,wood),rect(103,66-s*23,45,13,'#b34938'),line(96,19,124,19),line(124,19,124,66-s*23),
      path('M164 91V54H210V91',wood),line(158,54,217,54,ink,4),
    ];
    case 'tracks':return [
      rect(24,20,191,83,wood),rect(35,29,169,64,'#c8b894'),
      ...(s===0?[path('M90 46Q75 42 76 70L89 82L95 65Z',ink),path('M118 46Q134 43 132 71L119 82L113 65Z',ink)]:
        s===1?[ellipse(119,74,22,15,ink),...[[88,52],[107,43],[128,43],[147,52]].map(([x,y])=>ellipse(x,y,7,10,ink))]:
          [path('M84 86Q114 23 156 40Q151 69 84 86Z','#8a795a'),line(82,91,145,44,paper,3),line(104,69,104,50,paper),line(119,57,126,77,paper)]),
      rect(163,77,30,8,paper),
    ];
    case 'shutters':return [
      rect(13,14,214,93,wood),...Array.from({length:3},(_,i)=>{
        const x=23+i*69;return group('',[
          rect(x,23,58,74,b[i]?'#b0d5cb':'#5c7a90'),
          ...(b[i]?[rect(x,65,58,32,blue,{stroke:'none'}),i===0?boat(x+29,70):i===1?group('',[line(x+29,84,x+29,43),circle(x+29,64,8,'#b34938')]):group('',[path(`M${x+20} 87L${x+24} 36H${x+36}L${x+40} 87Z`,paper),circle(x+30,41,5,brass)])]:
            [line(x+4,38,x+54,38,ink),line(x+4,52,x+54,52,ink),line(x+4,66,x+54,66,ink),circle(x+47,78,3,brass)]),
        ]);
      }),
    ];
    case 'hearth':return [
      path('M40 108V24L58 8H184L201 24V108Z','#a1856d'),rect(34,23,174,14,paper),
      path('M63 103V61Q118 15 176 61V103Z','#42362c'),
      line(80,94,157,83,wood,10),line(81,83,159,95,wood,10),
      path(s===0?'M94 93Q118 75 141 93Z':s===1?'M89 94Q94 67 110 57L120 76L134 46Q151 77 151 94Z':'M78 94Q88 49 103 42L112 60L127 31Q151 47 160 94Z','#e08e35'),
      circle(190,51,5,brass),line(190,51,203,58-s*10,ink,5),rect(14,78,32,23,wood),
    ];
    case 'prism':return [
      rect(22,94,195,12,wood),path(`M110 ${24+s*4}L78 88H151Z`,'#9bc5bf'),
      line(22,58,98,58,'#f6d981',5),
      ...['#c75942','#5f946a','#508eae'].map((color,i)=>line(130,58,211,40+i*(12+s*8),color,4)),
      rect(210,25,9,64,paper),line(209,60,222,60,ink,3),circle(57,56,8,brass),line(57,65,57,94,ink,3),
    ];
    case 'beacon':return [
      path('M53 108L68 49H114L128 108Z',paper),rect(61,24,59,27,'#d0c6a5'),path('M57 24L90 7L124 24Z',wood),
      circle(90,37,14,'#f5d577'),...[-1,0,1].map(i=>path(`M${81+i*7} 24Q${93+i*7} 37 ${81+i*7} 50`)),
      path(`M98 32L${218-s*9} ${14+s*34}L${218-s*9} ${48+s*25}L98 44Z`,'#edd68d',{stroke:'none',opacity:.8}),
      boat(185,89),wave(109),
    ];
    case 'echo':return [
      rect(21,81,103,25,wood),circle(64,74,18,brass),line(64,74,64+13*Math.cos(s*2),74+13*Math.sin(s*2),ink,3),
      path('M85 74L100 40L130 49L113 82Z',brass),path('M99 41L127 17L151 52L129 50Z',paper),
      ...Array.from({length:s+1},(_,i)=>path(`M${164+i*17} ${29-i*8}Q${183+i*17} 50 ${165+i*17} ${72+i*8}`,'none',{stroke:blue,strokeWidth:4})),
      line(33,90,47,90,paper,3),line(75,90,109,90,paper,3),
    ];
    case 'gear':return [rect(20,93,199,14,wood),gear(93,56,31,s*45),gear(153,60,22,-s*60),line(93,56,93,102),line(153,60,153,102),line(153,60,186,72,ink,5),circle(187,73,7,brass)];
    case 'hide':return [
      rect(19,17,204,91,wood),...Array.from({length:3},(_,i)=>group('',[
        rect(29+i*65,29,54,56,i===s?'#adc6a1':'#6e8065'),
          ...(i===s?[i===0?path('M40 80L51 42L57 78L68 45L72 78',green):i===1?path('M97 68Q109 61 121 68T145 68','none',{stroke:blue,strokeWidth:3}):path('M170 54L179 49L188 54M188 54L197 49L206 54','none',{strokeWidth:3})]:[rect(33+i*65,36,46,41,wood),line(36+i*65,49,76+i*65,49)]),
      ])),rect(28+s*65,88,56,6,paper),
    ];
    case 'nest':return [
      rect(20,16,159,89,'#586d60'),rect(29,25,141,69,'#b5c69a'),
      ellipse(99,72,49,20,wood),...[-1,0,1].map(i=>path(`M${52+i*8} 65Q98 ${93+i*4} ${146-i*6} 64`,'none',{stroke:paper})),
      ...(s===0?[egg(88,60),egg(111,60)]:s===1?[...[-1,0,1].map(i=>group('',[circle(99+i*23,57,11,'#d6b26b'),path(`M${105+i*23} 55L${113+i*23} 59L${105+i*23} 62Z`,brass)]))]:[]),
      circle(200,48,15,brass),circle(200,48,6,ink),line(189,61,178,80,ink,4),rect(190,77,20,25,wood),
    ];
    case 'rain':return [
      path('M29 28L119 9L213 28Z',wood),line(120,25,120,108,brass,4),
      ...Array.from({length:3},(_,i)=>group('',[path(`M${101-i*2} ${31+i*25}H${139+i*2}L${132+i*2} ${48+i*25}H${108-i*2}Z`,i===s?blue:brass),line(120,47+i*25,120,56+i*25,blue,4)])),
      ellipse(120,109,52,8,blue),path('M52 108Q51 78 30 75Q37 98 52 108Z',green),
    ];
    case 'flood':return [
      rect(20,82-s*22,201,28+s*22,blue,{stroke:'none',opacity:.7}),wave(82-s*22),
      rect(49,10,20,100,paper),...Array.from({length:9},(_,i)=>line(49,20+i*10,61,20+i*10)),
      line(42,34,75,34,'#b54d37',4),rect(120,35,94,14,wood),line(130,47,130,110,wood,5),line(203,47,203,110,wood,5),path('M120 35L144 12H191L214 35Z',green),
    ];
    case 'timetable':return [
      rect(20,15,200,88,wood),...Array.from({length:3},(_,row)=>group('',[
        rect(30,25+row*23,180,19,row===s?'#e7c46f':'#b8b29b'),circle(41,34+row*23,4,row===s?'#874d32':ink),
        ...Array.from({length:5},(_,col)=>rect(59+col*29,30+row*23,19,7,row===s?paper:'#6c7266',{stroke:'none'})),
      ])),circle(221,57,8,brass),
    ];
    case 'pendulum':return [
      rect(47,11,146,10,wood),line(60,21,60,109,wood,5),line(179,21,179,109,wood,5),
      path('M75 90Q120 115 163 90','none',{stroke:brass,strokeDasharray:'4 5'}),
      group(`rotate(${[-24,0,24][s]} 120 22)`,[line(120,22,120,62+s*13,ink,4),circle(120,62+s*13,17,brass),circle(120,62+s*13,9,paper)]),
      circle(120,22,6,ink),line(48,109,191,109,ink,6),
    ];
    case 'carriage':return [
      path('M17 91V30Q18 10 40 10H201Q223 10 223 30V91Z',wood),rect(17,82,206,15,green),
      ...Array.from({length:3},(_,i)=>group('',[
        rect(31+i*64,23,49,50,b[i]?'#a9ccbf':paper),
        b[i]?path(`M${34+i*64} 62Q${52+i*64} 43 ${77+i*64} 61V70H${34+i*64}Z`,i===1?green:blue):line(35+i*64,31,76+i*64,31,brass,4),
      ])),circle(57,99,12,ink),circle(181,99,12,ink),
    ];
    case 'luggage':case 'harvest':{
      const tilt=(value.right-value.left)*4;
      return [rect(105,42,30,62,wood),rect(70,103,100,10,wood),circle(120,45,8,brass),
        line(47,38-tilt,193,38+tilt,brass,5),line(47,38-tilt,47,72-tilt),line(193,38+tilt,193,72+tilt),
        path(`M18 ${72-tilt}H77L68 ${88-tilt}H27Z`,brass),path(`M163 ${72+tilt}H222L213 ${88+tilt}H172Z`,brass),
        ...Array.from({length:value.left},(_,i)=>shape==='harvest'?apple(29+i*18,62-tilt):rect(22+i*17,55-tilt,16,17,'#716c51')),
        ...Array.from({length:value.right},(_,i)=>shape==='harvest'?apple(174+i*18,62+tilt):rect(167+i*17,55+tilt,16,17,'#a26b43')),
        ...(shape==='harvest'?[path('M100 32L107 20L116 31L125 18L140 32Z',green)]:[rect(106,17,28,18,paper),line(112,22,128,22)]),
      ];
    }
    case 'loom':return [
      rect(33,12,174,11,wood),rect(33,98,174,11,wood),line(42,22,42,99,wood,7),line(198,22,198,99,wood,7),
      ...strands.map((n,i)=>rect(61+i*40,23,31,76,['#d6a13f','#5e8561','#a9473a','#e8dcbb'][n])),
      ...Array.from({length:8},(_,i)=>line(58,30+i*8,183,30+i*8,paper,2)),path('M29 64L84 56L194 63L150 70Z',brass),
    ];
    case 'press':return [
      rect(45,13,148,12,wood),line(58,24,58,105,wood,9),line(181,24,181,105,wood,9),
      line(120,6,120,54+s*12,ink,5),line(93,8,147,8,ink,5),rect(77,48+s*12,87,9,brass),
      path('M76 72H165L156 105H85Z',wood),...Array.from({length:5},(_,i)=>line(84+i*16,76,90+i*14,103,paper)),
      ...(s===0?[apple(100,67),apple(117,64),apple(139,67)]:[]),
      ...(s===2?[path('M159 99H202V108','none',{stroke:'#d2a03b',strokeWidth:5}),rect(192,88,24,24,paper),rect(195,99,18,10,'#d2a03b',{stroke:'none'})]:[]),
    ];
    case 'honeyglass':return [
      path('M120 7L183 36V85L120 114L57 85V36Z',wood),
      ...Array.from({length:6},(_,i)=>group(`rotate(${i*60+s*20} 120 60)`,[
        path('M120 60L120 15L159 38Z',['#d6a34f','#809b66','#bb776b'][(i+s)%3]),
      ])),circle(120,60,15,paper),circle(120,60,7,brass),line(57,60,183,60,wood,3),
    ];
    case 'projection':return [
      rect(30,20,181,85,paper),path('M43 94L57 66L48 41L76 29L97 56L111 40L142 30L155 61L188 38L201 90Z',green),
      path(`M36 99L38 ${82-s*20}Q80 ${65-s*15} 108 ${86-s*18}T205 ${75-s*20}V99Z`,blue,{opacity:.8,stroke:'none'}),
      path('M49 94L79 72L106 76L134 56L177 59L196 80','none',{stroke:wood,strokeWidth:6}),
      rect(17,5,42,19,wood),circle(49,15,8,'#d9bd65'),path('M57 15L112 32L37 70Z','#ead6a0',{stroke:'none',opacity:.3}),
    ];
    case 'compass':return [
      ring(121,61,47),circle(121,61,37,paper),path('M121 20L128 53L162 61L128 69L121 103L114 69L80 61L114 53Z',brass),
      group(`rotate(${[-55,25,100][s]} 121 61)`,[line(121,61,121,15,'#ac4537',5),rect(112,7,18,13,wood),path('M116 8H126V14H116Z',paper),line(121,61,121,91,blue,4)]),
      circle(121,61,6,ink),line(41,95,70,95,wood,5),line(171,28,204,28,wood,5),
    ];
    case 'book':return [
      book(40,29,159),
      ...(s===0?[gear(80,64,16,0),path('M133 57L173 71L135 78Z',wood)]:s===1?[path('M69 82L77 43H88L96 82Z',paper),path('M84 45L107 39L107 53Z','#d6b864'),rect(144,29,11,61,blue)]:
        [path('M73 83Q51 58 93 46Q110 70 73 83Z',green),line(66,88,96,47,ink),line(142,48,178,48,brass),line(142,60,178,60,brass),line(142,72,169,72,brass)]),
    ];
    case 'dock':return [
      rect(24,94,197,13,wood),line(49,13,49,94,wood,4),path(`M49 ${b[0]?14:52}L89 ${b[0]?24:65}L49 ${b[0]?36:78}Z`,b[0]?'#a54638':'#6e7b70'),
      lamp(125,53,b[1]),line(125,76,125,94,wood,5),line(194,13,194,94,wood,4),
      path(`M194 ${b[2]?14:52}L219 ${b[2]?25:63}L194 ${b[2]?36:75}Z`,b[2]?green:'#6e7b70'),
      wave(114),
    ];
    default:throw Error('Missing venue diagram '+shape);
  }
}

export function diagramMarkup(nodes){
  return nodes.map(({tag,props,children})=>{
    const attrs=Object.entries(props).map(([key,value])=>`${key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${value}"`).join(' ');
    const name=tag.toLowerCase();
    return `<${name} ${attrs}>${children?diagramMarkup(children):''}</${name}>`;
  }).join('');
}
