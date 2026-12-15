// Two consents to a specific pair. Only the server commits the exchange.
// Keep workout records, names, correspondence and custom memories private.
const { randomUUID,createHash }=require('node:crypto');
const {db,pairOf}=require('./db');
const species=require('./tradeSpecies.json');
db.exec(`CREATE TABLE IF NOT EXISTS exchange (
  id TEXT PRIMARY KEY, sender TEXT NOT NULL REFERENCES player(id) ON DELETE CASCADE,
  receiver TEXT NOT NULL REFERENCES player(id) ON DELETE CASCADE,
  offer TEXT NOT NULL, reply TEXT, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS delivery (
  owner TEXT NOT NULL REFERENCES player(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL, receipt TEXT NOT NULL, PRIMARY KEY(owner,revision));`);
const fail=(message)=>{throw Object.assign(new Error(message),{trade:true});};
const connected=(x,y)=>{
  if(typeof y!=='string'||x===y)return false;
  const {a_id,b_id}=pairOf(x,y);
  return !!db.prepare("SELECT 1 FROM friendship WHERE a_id=? AND b_id=? AND state='accepted'").get(a_id,b_id);
};
const revision=id=>db.prepare('SELECT COALESCE(MAX(revision),0) AS v FROM delivery WHERE owner=?').get(id).v;
const fingerprint=m=>createHash('sha256').update(JSON.stringify(m)).digest('hex');
const read=id=>{
  const row=db.prepare('SELECT blob FROM game_save WHERE player_id=?').get(id);
  const s=row&&JSON.parse(row.blob);
  if(!s?.started||s.meta?.practice||!Array.isArray(s.party)||s.party.length>6||
     !Number.isInteger(s.activeIndex)||!s.party[s.activeIndex]||(s.meta?.exchangeRev||0)!==revision(id))fail('Refresh the signed-in adventure first.');
  return s;
};
function select(save,index){
  const m=save.party[index];
  if(!Number.isInteger(index)||index<0||!m||m.guest||m.loan||m.charm||index===Number(save.activeIndex)||
     typeof m.id!=='string'||!Object.hasOwn(species,m.id))fail('Choose an unequipped reserve companion.');
  const stats=['bond','evo','xp'];
  if(stats.some(k=>!Number.isFinite(m[k]??0)||(m[k]??0)<0||(m[k]??0)>10000000))fail('Check the companion’s records.');
  const [baseId,hp]=species[m.id];
  const member={id:m.id,baseId,xp:m.xp||0,bond:m.bond||0,evo:m.evo||0,hp,memories:[],
    taughtMoves:['switchback','anchor','ridge'].filter(k=>Array.isArray(m.taughtMoves)&&m.taughtMoves.includes(k))};
  if(m.id==='monolithound'&&['power','guard','swift'].includes(m.growthPath))member.growthPath=m.growthPath;
  return {index,member,digest:fingerprint(m),rev:save.meta?.exchangeRev||0};
}
function transfer(owner,s,outgoing,incoming){
  const rev=outgoing.rev+1,index=outgoing.index;
  s.party[index]=incoming.member;
  s.meta={...s.meta,exchangeRev:rev};
  s.dex={...s.dex,[incoming.member.id]:'owned'};
  const json=JSON.stringify(s);
  if(Buffer.byteLength(json)>204800)fail('Make room in the cloud save first.');
  db.prepare('UPDATE game_save SET blob=?,updated_at=? WHERE player_id=?').run(json,new Date().toISOString(),owner);
  const receipt={rev,index,sent:outgoing.member.id,received:incoming.member};
  db.prepare('INSERT INTO delivery VALUES(?,?,?)').run(owner,rev,JSON.stringify(receipt));
}
function summary(owner){
  const open=db.prepare('SELECT * FROM exchange WHERE sender=? OR receiver=?').get(owner,owner);
  const receipts=db.prepare('SELECT receipt FROM delivery WHERE owner=? ORDER BY revision').all(owner).map(r=>JSON.parse(r.receipt));
  if(!open)return {receipts};
  const outgoing=owner===open.sender;
  return {receipts,trade:{id:open.id,outgoing,other:outgoing?open.receiver:open.sender,expires:open.expires,
    offer:JSON.parse(open.offer).member,reply:open.reply?JSON.parse(open.reply).member:null}};
}
const transact=db.transaction((me,{op,id,peer,index,expected})=>{
  db.prepare('DELETE FROM exchange WHERE expires<=?').run(Date.now());
  const ready=summary(me);
  if(op==='list')return ready;
  if(op==='offer'){
    if(!connected(me,peer))fail('Both players must be connected friends.');
    if(ready.trade||db.prepare('SELECT 1 FROM exchange WHERE sender=? OR receiver=?').get(peer,peer))fail('A trade is still open.');
    const chosen=select(read(me),index);
    if(chosen.member.id!==expected)fail('The reserve changed. Refresh first.');
    db.prepare('INSERT INTO exchange VALUES(?,?,?,?,NULL,?)').run(randomUUID(),me,peer,JSON.stringify(chosen),Date.now()+86400000);
  }else{
    if(!ready.trade||ready.trade.id!==id)fail('This trade is closed.');
    const row=db.prepare('SELECT * FROM exchange WHERE id=?').get(id);
    if(op==='cancel'){db.prepare('DELETE FROM exchange WHERE id=?').run(id);return summary(me);}
    if(!connected(row.sender,row.receiver))fail('The friendship has ended.');
    if(op==='reply'&&me===row.receiver&&!row.reply){
      const chosen=select(read(me),index);
      if(chosen.member.id!==expected)fail('The reserve changed. Refresh first.');
      db.prepare('UPDATE exchange SET reply=? WHERE id=?').run(JSON.stringify(chosen),id);
    }else if(op==='confirm'&&me===row.sender&&row.reply){
      const a=JSON.parse(row.offer),b=JSON.parse(row.reply);
      const first=read(me),second=read(row.receiver);
      for(const [s,p] of [[first,a],[second,b]]){
        const current=select(s,p.index);
        if(current.rev!==p.rev||current.digest!==p.digest)fail('A partner changed. Cancel and offer again.');
      }
      transfer(me,first,a,b);transfer(row.receiver,second,b,a);
      db.prepare('DELETE FROM exchange WHERE id=?').run(id);
    }else fail('This trade is waiting for another player.');
  }
  return summary(me);
});
module.exports={revision,transact};
