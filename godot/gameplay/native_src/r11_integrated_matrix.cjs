'use strict';
// Integrated R11 QA. Only the historical legacy regression mode removes the
// campaign plan in the in-memory test; every production campaign case starts
// the exact packed JavaScript with no gameplay overrides.
const fs=require('fs'),path=require('path'),M=require('module'),assert=require('node:assert/strict'),crypto=require('crypto');
let [file,mode,level,order='front']=process.argv.slice(2);
let src=fs.readFileSync(file,'utf8');
const digest=crypto.createHash('sha256').update(src).digest('hex');
function one(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b);}
if(mode==='legacy')one(' const sandLayout=trial?trialLayouts[id]:(sandLayouts[id]||sandLayouts.fox);',' const sandLayout={...(sandLayouts[id]||sandLayouts.fox),campaignCapacity:false,capacityPlan:null};');
if(mode==='strict'){mode='campaign';one('const DEFAULT_ROBOT_PASS_THROUGH=true','const DEFAULT_ROBOT_PASS_THROUGH=false');}
if(mode==='fixture'){
 const f=JSON.parse(fs.readFileSync(level,'utf8'));
 if(f.capacityPlan?.length===4){for(let i=0;i<2;i++){const j=f.capacityPlan[i],q=Math.floor(j.quota/2);j.quota-=q;f.capacityPlan.push({...j,quota:q,col:2});}}
 one('function makeKernel(id){','sandLayouts.r11test='+JSON.stringify(f)+';\nfunction makeKernel(id){');
}
src=require('./campaign_collision_observer.cjs')(src);
const audit={wrong:0,wrongLift:0,duplicate:0,returns:0,lifts:0,accepted:0,acceptedIds:new Set(),seenColors:null,maxLoaded:0};
globalThis.r11Qo=audit;
const arcTrace=!!process.env.R11_ARC_TRACE;globalThis.r11ArcEvents=[];globalThis.r11ArcAccepts=[];
if(arcTrace&&src.includes("r11ArcSteps(job)"))one("terminal={x:p.x,z:p.z,yaw:p.yaw,...aim,birth:tick,age:0,n:stock[color]};","globalThis.r11ArcEvents.push({tick,id:controller.id,color,witness:aim.r11Witness,from:[pose.x,pose.z,pose.yaw],end:[p.x,p.z,p.yaw],path:path.flat(),verified:r11ProjectedIntake(p.x,p.z,p.yaw,aim.r11Witness,color),strict:path.flat().every(q=>insideDriveArea(q.x,q.z)&&!groundBlocked(q.x,q.z,q.yaw,.006,false))});terminal={x:p.x,z:p.z,yaw:p.yaw,...aim,birth:tick,age:0,n:stock[color]};");
one('acceptGrain(x,z,grainId) {','acceptGrain(x,z,grainId) {const a=globalThis.r11Qo;a.accepted++;if(grain[grainId*3+1]!==color)a.wrong++;if(a.acceptedIds.has(grainId))a.duplicate++;a.acceptedIds.add(grainId);if(globalThis.r11ArcEvents.length&&globalThis.r11ArcEvents.some(e=>e.id===id))globalThis.r11ArcAccepts.push([tick,id,grainId]);');
one('takeGrain(grainId) {','takeGrain(grainId) {const a=globalThis.r11Qo;a.lifts++;if(grain[grainId*3+1]!==color)a.wrongLift++;');
one('changeCount(delta,returnedId=-1) {','changeCount(delta,returnedId=-1) {if(delta>0)globalThis.r11Qo.returns++;');
const m=new M(file,module);m.filename=file;m.require=(r)=>{assert.equal(r,'godot');return {RefCounted:class{}};};m._compile(src,file);
const k=new m.exports.default();k.init_level(mode==='capacity'?'trial:'+level:mode==='fixture'?'r11test':level);
const summary=()=>JSON.parse(k.summary_json()),snap=()=>JSON.parse(k.snapshot_json());
const start=snap(),cm=!!start.stage.capacityMode,n=start.stock.length,jobCount=start.poses.length;
assert.equal(cm,mode!=='legacy');
assert(start.stock.every(v=>Number.isSafeInteger(v)&&v>=0));
if(cm){
 const sum=start.stock.map(()=>0),cols=[0,0,0];for(const p of start.poses){assert(Number.isInteger(p.quota)&&p.quota>0);sum[p.color]+=p.quota;cols[p.col]++;}
 assert.deepEqual(sum,start.stock);
 if(mode==='campaign')assert(jobCount>=18&&jobCount%3===0&&cols.every(x=>x===jobCount/3));
}
let s=summary();while(s.settling&&s.tick<9000){k.advance_steps(15);s=summary();}
assert(!s.settling);
const displaySettle=snap().renderTick??s.tick;const settled=s.tick,sent=new Set(),colorsSent=new Set(),orderIds=[],denied=new Set();
let seed=0x22b3f84;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let ids=Array.from({length:jobCount},(_,i)=>i);
if(mode==='legacy')ids=order==='mixed'?[0,2,1,4,3,5,8,7,6]:order==='shift'?[1,2,0,3,4,5,6,8,7]:n===5&&order==='reverse'?[2,1,0,4,3,5,8,7,6]:order==='reverse'?[2,1,0,5,4,3,8,7,6]:order==='left'?[0,3,6,1,4,7,2,5,8]:[0,1,2,3,4,5,6,7,8];
else if(order==='reverse')ids.sort((a,b)=>a%3===b%3?a-b:b%3-a%3);
else if(order==='left')ids.sort((a,b)=>a%3===b%3?a-b:a%3-b%3);
let next=0,win=0,end=0,dry=0,longest=0,last=0;
const clock=Date.now(),cadence=mode==='campaign'?(order==='right'?120:order==='varied'?45:90):(order==='burst'?0:order==='reverse'&&cm?120:180);
const step=mode==='campaign'?30:15;
let bad=null;
for(let t=0;t<90000;t+=step){
 if(!win&&t>=next&&s.free){
  let available=snap().poses.filter(p=>p.phase==='queue'&&p.rank===0);
  if(mode==='campaign'){
   if(order==='right')available.sort((a,b)=>b.col-a.col);
   else if(order==='varied')for(let j=available.length-1;j>0;j--){const a=Math.floor(rand()*(j+1));[available[j],available[a]]=[available[a],available[j]];}
   else available.sort((a,b)=>a.id-b.id);
  }else available.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
  for(const p of available){
   if(mode==='legacy'&&colorsSent.has(p.color))continue;
   if(!k.dispatch_robot(p.id)){denied.add(p.dispatchStatus??p.color);continue;}
   assert(!sent.has(p.id));sent.add(p.id);colorsSent.add(p.color);orderIds.push([t,p.id,p.color]);next=t+cadence;
   if(cadence!==0)break;
  }
  if(mode==='campaign')next=t+cadence;
 }
 k.advance_steps(step);s=summary();
 assert(s.free>=0&&s.free<=5);assert(s.stock.every(v=>v>=0));
 audit.maxLoaded=Math.max(audit.maxLoaded,5-s.free);
 if(audit.accepted===last)dry+=step;else{last=audit.accepted;dry=0;}longest=Math.max(longest,dry);
 if(cm&&t%900===0)k.sim.capacityLedger(); // conservation and per-owner checks
 if(!win&&s.cleared){win=(t+step)/90;if(s.free!==5||s.stock.some(Boolean)||audit.accepted!==s.total)bad='false victory';if(bad)break;}
 if(win&&!snap().poses.some(p=>p.phase==='exit')){end=(t+step)/90;break;}
 if(!win&&dry>=90*115){bad='dry stall';break;}
}
const stats=k.sim.exitStats();
const ledger=cm?k.sim.capacityLedger():null;
if(cm&&(!ledger.jobs.every(j=>j.accepted===j.quota&&j.reserved===0&&j.phase==='gone')||sent.size!==jobCount))bad??='incomplete quotas';
if(!win||!end)bad??='timeout';
if(audit.acceptedIds.size!==s.total||audit.wrong||audit.wrongLift||audit.duplicate)bad??='colour or identity/conservation failure';
if(stats.denseFrames||stats.exitDenseFrames||stats.strictExitNew||stats.sand)bad??='forbidden sand contact';
if(process.argv[3]==='strict'&&(stats.activeHits||stats.pair))bad??='strict peer contact';
const row={mode:process.argv[3],level,order,digest,ok:!bad,error:bad,win,end,settled,displaySettle,total:s.total,jobs:jobCount,used:sent.size,stock:s.stock,free:s.free,wall:(Date.now()-clock)/1000,longestDry:longest/90,accepted:audit.accepted,unique:audit.acceptedIds.size,wrong:audit.wrong,wrongLift:audit.wrongLift,duplicates:audit.duplicate,returns:audit.returns,lifts:audit.lifts,maxLoaded:audit.maxLoaded,stats,denied:[...denied],...(arcTrace?{arcEvents:globalThis.r11ArcEvents,arcAccepts:globalThis.r11ArcAccepts,orderIds}:{}),...(!bad?{}:{orderIds,poses:snap().poses.filter(p=>p.phase!=='gone').map(p=>[p.id,p.color,p.phase,p.quota,p.filled,p.dispatchStatus,p.x,p.z])})};
console.log(JSON.stringify(row));if(bad)process.exitCode=1;