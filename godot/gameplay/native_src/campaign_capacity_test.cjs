'use strict';
const fs=require('fs'),path=require('path'),M=require('module'),assert=require('assert/strict');
const script=process.env.DUST_TEST_KERNEL?path.resolve(process.env.DUST_TEST_KERNEL):path.resolve(__dirname,'../SandKernel.js'),ss=fs.readFileSync(script,'utf8');
const ids=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../menu/menu_store.gd'),'utf8').match(/^const IDS = (\[.*\])/m)[1]);
const m=new M(script,module);m.filename=script;m.require=x=>{assert.equal(x,'godot');return {RefCounted:class{}};};m._compile(require('./campaign_collision_observer.cjs')(ss),script);
const kernel=id=>{const k=new m.exports.default();k.init_level(id);return k;};
const initial=(k,id)=>{
 const v=JSON.parse(k.snapshot_json()),n=v.poses.length;
 assert(ids.includes(id));assert(v.stage.capacityMode);assert(n>=18&&n%3===0);
 const sum=v.stock.map(()=>0),sizes=[0,0,0];
 for(const p of v.poses){assert(Number.isInteger(p.quota)&&p.quota>0);sum[p.color]+=p.quota;sizes[p.col]++;}
 assert.deepEqual(sum,v.stock);assert.deepEqual(sizes,[n/3,n/3,n/3]);return v;
};
function run(id,policy){
 const k=kernel(id),before=initial(k,id),read=()=>JSON.parse(k.summary_json()),snap=()=>JSON.parse(k.snapshot_json());
 let s=read(),start=Date.now();while(s.settling&&s.tick<9000){k.advance_steps(12);s=read();}assert(!s.settling);
 const settled=s.tick,sent=new Set(),hints=[],denied=new Set();let dry=0,last=0;
 let seed=0x22b3f84;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let next=0;
 for(;s.tick-settled<900*90&&dry<100*90;){
   const t=s.tick-settled;
   if(s.free>0&&t>=next){
     const picks=snap().poses.filter(p=>p.phase==='queue'&&p.rank===0);
     if(policy==='right')picks.sort((a,b)=>b.col-a.col);
     else if(policy==='left')picks.sort((a,b)=>a.col-b.col);
     else if(policy==='varied')for(let i=picks.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[picks[i],picks[j]]=[picks[j],picks[i]];}
     else picks.sort((a,b)=>a.id-b.id);
     for(const p of picks){
       if(!k.dispatch_robot(p.id)){denied.add(p.dispatchStatus);continue;}
       assert(!sent.has(p.id));sent.add(p.id);hints.push(p.id);break;
     }
     next=t+((policy==='right'||policy==='left')?120:policy==='varied'?45:90);
   }
   k.advance_steps(30);s=read();const abs=s.total-s.stock.reduce((a,b)=>a+b,0);dry=(abs===last)?dry+30:0;last=abs;
   if(s.cleared)break;
 }
 for(let i=0;s.cleared&&i<9000&&snap().poses.some(p=>p.phase!=='gone');i+=30)k.advance_steps(30);
 const ledger=k.sim.capacityLedger(),stats=k.sim.exitStats();
 const good=s.cleared&&s.free===5&&sent.size===before.poses.length&&ledger.jobs.every(j=>j.accepted===j.quota&&j.reserved===0&&j.phase==='gone')&&s.stock.every(n=>n===0)&&!stats.denseFrames&&!stats.exitDenseFrames&&!stats.strictExitNew;
 return {id,policy,ok:good,seconds:(s.tick-settled)/90,wallSec:(Date.now()-start)/1000,total:s.total,jobs:before.poses.length,used:sent.size,stats,stock:s.stock,free:s.free,denied:[...denied],...(!good?{order:hints,poses:snap().poses.filter(p=>p.phase!=='gone').map(p=>[p.id,p.color,p.phase,p.quota,p.filled,p.dispatchStatus,p.x,p.z])}:{})};
}
if(process.argv[2]==='--inventory'){
 const inventory=ids.map(id=>{const v=initial(kernel(id),id);return {id,count:v.total,jobs:v.poses.length,sizes:v.poses.map(x=>x.quota)}});console.log(JSON.stringify(inventory));
}else{const p=process.argv[3]||'front';assert(['front','right','left','varied'].includes(p),'Unknown dispatch policy '+p);const r=run(process.argv[2]||'fox',p);console.log(JSON.stringify(r));if(!r.ok)process.exitCode=1;}
