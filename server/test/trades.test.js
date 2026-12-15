const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'cq-trade-'));
process.env.FRIENDS_DB=path.join(root,'test.db');
process.env.NODE_ENV='test';
process.env.FRIENDS_TEST_AUTH='1';
const express=require('express');
const app=express();
app.use(express.json({limit:'256kb'}));
app.use('/',require('../routes'));
const server=app.listen(0,'127.0.0.1',async()=>{
  try{
    async function call(account,url,body,method='POST',status=200){
      const r=await fetch('http://127.0.0.1:'+server.address().port+url,{method,headers:{
        'Content-Type':'application/json',...(account?{Authorization:'Bearer '+account.token}:{})},body:JSON.stringify(body)});
      const result=await r.json();
      assert.equal(r.status,status,url+' '+JSON.stringify(result));
      return result;
    }
    const login=sub=>call(null,'/auth/test',{sub,displayName:sub});
    const a=await login('August'),b=await login('Blair'),phone=await login('Blair');
    const save=id=>({version:14,started:true,meta:{},party:[{id:'sproutle'},
      {id,xp:14,bond:4,memories:['private'],behaviors:{miles:6},taughtMoves:['anchor']}],activeIndex:0,dex:{}});
    const write=(u,s,status)=>call(u,'/save',{save:s},'PUT',status);
    const read=async u=>(await call(u,'/save',undefined,'GET')).save;
    const trade=(u,op,p={},status)=>call(u,'/trades',{op,...p},'POST',status);
    const one=save('pebblepup'),two=save('emberkit');
    await write(a,one);await write(b,two);
    const offer={peer:b.me.id,index:1,expected:'pebblepup'};
    await trade(a,'offer',offer,409);
    await call(a,'/friends/request',{code:b.me.code});
    await call(b,'/friends/accept',{id:a.me.id});
    await trade(a,'offer',{...offer,index:0,expected:'sproutle'},409);
    const {trade:{id}}=await trade(a,'offer',offer);
    const open=await trade(phone,'list');
    assert.equal(open.trade.id,id);assert.ok(!JSON.stringify(open).includes('private'));
    await trade(a,'confirm',{id},409);
    await trade(b,'reply',{id,index:1,expected:'emberkit'});
    await trade(b,'confirm',{id},409);
    await write(b,{...two,activeIndex:1});
    await trade(a,'confirm',{id},409);
    assert.deepEqual(await read(a),one);
    await write(b,two);
    const res=await trade(a,'confirm',{id});
    assert.equal(res.receipts[0].received.id,'emberkit');
    assert.equal((await read(phone)).party[1].id,'pebblepup');
    assert.equal((await read(a)).party[1].behaviors,undefined);
    assert.deepEqual((await trade(phone,'list')).receipts[0].received.taughtMoves,['anchor']);
    await trade(a,'confirm',{id},409);
    await write(phone,two,409);
    const current=await read(b);
    assert.equal(current.meta.exchangeRev,1);
    await write(phone,current);
    const next=await trade(a,'offer',{...offer,expected:'emberkit'});
    await trade(b,'cancel',{id:next.trade.id});
    assert.equal((await trade(a,'list')).trade,undefined);
    console.log('PASS signed exchanges on isolated accounts, second session, consent, privacy, stale and replay protection');
  }finally{
    server.close();require('../db').db.close();fs.rmSync(root,{recursive:true,force:true});
  }
});
