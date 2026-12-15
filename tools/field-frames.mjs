// Read-only sprite registration. Run with --import ./tools/register-esm.mjs.
// Retain every original RGBA source. Only a table of clipping rectangles is written.
import { PNG } from 'pngjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { WILD_COMPANION_IDS, familyChain } from '../src/data/creatures.js';

const dir = 'assets/illustrated/companions-authored/field14';
const names = WILD_COMPANION_IDS.map(familyChain);
names.splice(4, 0, ['power', 'guard', 'swift']);
names.push(['sproutle_sleep', 'emberkit_sleep', 'dewbble_sleep']);
assert.equal(new Set(names.flat()).size, 180);
const hash = data => createHash('sha256').update(data).digest('hex');
const overrides = {};
function register(file, png) {
  const { width:w, height:h, data } = png;
  const seen = new Uint32Array(w*h);
  const rows=file==='page49.png'?4:5;
  let part=0;
  const stack = new Int32Array(w*h);
  const regions = [];
  for (let s=0;s<w*h;s++) {
    if (seen[s] || data[s*4+3]<195) continue;
    let l=w, t=h, r=-1, b=-1, count=0, top=0;
    part++; stack[top++] = s;
    seen[s] = part;
    while (top) {
      const i=stack[--top], x=i%w, y=(i/w)|0;
      l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y);
      count++;
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
        const j=i+dy*w+dx;
        if (x+dx<0 || x+dx>=w || j<0 || j>=w*h || seen[j] || data[j*4+3]<195) continue;
        seen[j]=part; stack[top++]=j;
      }
    }
    if(count>25) regions.push({l,t,r,b,count,parts:[part]});
  }
  regions.sort((a,b)=>b.count-a.count);
  const primary=regions.splice(0,rows*3).sort((a,b)=>a.t+a.b-b.t-b.b);
  const sorted=[];
  for(let i=0;i<rows;i++) sorted.push(...primary.slice(i*3,i*3+3).sort((a,b)=>a.l+a.r-b.l-b.r));
  for(const extra of regions) {
    const {l,r,t,b}=extra;
    const dist=u=>Math.hypot(Math.max(0,l-u.r,u.l-r),Math.max(0,t-u.b,u.t-b));
    const u=sorted.slice().sort((a,b)=>dist(a)-dist(b))[0];
    if (dist(u)<43) {
      u.parts.push(...extra.parts);
      u.l=Math.min(u.l,l); u.r=Math.max(u.r,r); u.t=Math.min(u.t,t); u.b=Math.max(u.b,b);
    } else if(extra.count>200) console.warn('fragment',file,l,t,extra.count);
  }
  const frames=sorted.map(({l,t,r,b,count},i)=>{
    if(overrides[file]?.[i])return overrides[file][i];
    if(count<4400 || r-l>w*.49 || b-t>h*.27 || Math.abs((t+b)/2/h*rows-(Math.floor(i/3)+.5))>.58 || l<1 || t<1 || r>=w-1 || b>=h-1)
      console.warn('review',file,i,l,t,r,b,count);
    const x=Math.max(0,l-2), y=Math.max(0,t-2);
    return [x,y,Math.min(w,r+3)-x,Math.min(h,b+3)-y];
  });
  const clips={};
  const shouldClip=new Set();
  let background=0;
  for(let i=0;i<w*h;i+=1201) if(data[4*i+3]>12 && data[4*i+3]<145)background++;
  if(background>95) {
    console.log("soft matte",file,background);
    frames.forEach((_,i)=>shouldClip.add(i));
  }
  for(let i=0;i<frames.length;i++)for(let j=i+1;j<frames.length;j++) {
    const [x,y,a,b]=frames[i], [X,Y,A,B]=frames[j];
    let cross=0;
    for(let k=Math.max(y,Y);k<Math.min(y+b,Y+B);k++)
      for(let m=Math.max(x,X);m<Math.min(x+a,X+A);m++)
        if(data[(k*w+m)*4+3]>=110)cross++;
    if(cross) { shouldClip.add(i); shouldClip.add(j); }
  }
  // Some wings interleave. A vector clip follows the outside of a registered
  // component in these cells, while the game always samples the unedited PNG.
  for(const i of shouldClip){
    const [x,y,a,b]=frames[i], include=new Set(sorted[i].parts), pitch=a+1;
    const hit=(px,py)=>px>=0 && py>=0 && px<a && py<b && include.has(seen[(py+y)*w+px+x]);
    const edges=new Map();
    function edge(u,v){if(!edges.has(u))edges.set(u,[]);edges.get(u).push(v);}
    for(let py=0;py<b;py++) for(let px=0;px<a;px++) if(hit(px,py)) {
      const j=py*pitch+px;
      if(!hit(px,py-1)) edge(j,j+1);
      if(!hit(px+1,py)) edge(j+1,j+pitch+1);
      if(!hit(px,py+1)) edge(j+pitch+1,j+pitch);
      if(!hit(px-1,py)) edge(j+pitch,j);
    }
    const pts=[];
    for (const start of edges.keys()) while(edges.has(start)){
      let j=start; const poly=[];
      do {
        poly.push([j%pitch,Math.floor(j/pitch)]);
        const list=edges.get(j);
        if(list.length===1)edges.delete(j);
        j=list.pop();
      } while(j!==start);
      if(poly.length<23)continue;
      function simplify(l,r) {
        const [x1,y1]=poly[l],[x2,y2]=poly[r],dx=x2-x1,dy=y2-y1;
        let dist=1.35*Math.hypot(dx,dy),at=-1;
        for(let k=l+1;k<r;k++){
          const [xx,yy]=poly[k],d=Math.abs(dx*(yy-y1)-dy*(xx-x1));
          if(d>dist){dist=d;at=k;}
        }
        if(at===-1) {pts.push(poly[l]); return;}
        simplify(l,at);simplify(at,r);
      }
      const prev=pts[0];
      simplify(0,poly.length-1);
      pts.push(poly[0]);if(prev)pts.push(prev);
    }
    assert(pts.length>3);
    clips[i]=pts.map(([x0,y0])=>[x0,y0]);
  }
  assert.equal(frames.length,rows*3,file);
  return {frames,clips};
}
const pages=[];
const hashes=new Set();
for(let i=1;i<=49;i++){
  const file='page'+String(i).padStart(2,'0')+'.png';
  if(!existsSync(dir+'/'+file))continue;
  const raw=readFileSync(dir+'/'+file), png=PNG.sync.read(raw);
  const id=hash(raw);
  assert(!hashes.has(id)); hashes.add(id);
  const keys=i===49?Array.from({length:4},()=>['power','guard','swift']).flat():names.slice(((i-1)%12)*5,((i-1)%12+1)*5).flat();
  const {frames,clips}=register(file,png);
  pages.push({file,clips,sha256:id,sheet:[png.width,png.height],frames,keys});
  if(process.argv.includes('--bounds')) console.log(file,frames.map(a=>a.join(',')).join(' '));
}
const data=pages.map(({file,sheet,frames,keys,clips})=>'  { clips: '+JSON.stringify(clips)+', source: require(\'../../'+dir+'/'+file+'\'), sheet: '+JSON.stringify(sheet)+',\n    frames: '+JSON.stringify(frames)+',\n    keys: '+JSON.stringify(keys)+' },').join('\n');
const registry='// Generated by tools/field-frames.mjs. Keep frame rectangles with the original masters.\nexport default [\n'+data+'\n];\n';
for(const [f,s] of [['src/data/fieldPages.js',registry],[dir+'/registry.json',JSON.stringify(pages,null,1)+'\n']]){
  if(process.argv.includes('--write'))writeFileSync(f,s);
  else assert.equal(readFileSync(f,'utf8'),s);
}
console.log('Registered',pages.length,'original sheets and',pages.length*15,'frames.');
