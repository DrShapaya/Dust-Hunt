'use strict';
// Manual Node runner; exercises the production game entry points, no APK, no mutations of
// physics or timers. Optional test input 'fox15' splits existing per-job quotas only.
const fs=require('fs'),path=require('path'),M=require('module'),assert=require('assert/strict');
const [file,level,ordering='normal',maxSecs='700']=process.argv.slice(2);
let s=fs.readFileSync(file,'utf8');
if(process.env.R11_SUCTION_RECIPE)s=require(path.resolve(process.env.R11_SUCTION_RECIPE))(s);
if(process.env.R11_TRANSIT_RECIPE)s=require(path.resolve(process.env.R11_TRANSIT_RECIPE))(s);
const digest=require('crypto').createHash('sha256').update(s).digest('hex');
if(level==='fox15'){
  const marker='function makeKernel(id){',str="const oldFox=trialLayouts.fox.capacityPlan;trialLayouts.fox={...trialLayouts.fox,capacityPlan:oldFox.map(j=>({...j}))};for(let k=0;k<3;k++){const a=trialLayouts.fox.capacityPlan;let i=0;for(let j=1;j<a.length;j++)if(a[j].quota>a[i].quota)i=j;const q=Math.floor(a[i].quota/2);a[i].quota-=q;a.push({color:a[i].color,quota:q});}\n";
  assert.equal(s.split(marker).length,2);s=s.replace(marker,str+marker);
}
if(level==='ring')throw Error('Use an authored ring fixture, not an unknown fallback level');
if(level.startsWith('fixture:')){
 const f=level.slice(8),obj=JSON.parse(fs.readFileSync(f,'utf8'));
 if(obj.capacityPlan?.length===4){for(let i=0;i<2;i++){const j=obj.capacityPlan[i],q=Math.floor(j.quota/2);j.quota-=q;obj.capacityPlan.push({...j,quota:q,col:2});}}

 s=s.replace('function makeKernel(id){','sandLayouts.r11test='+JSON.stringify(obj)+';\nfunction makeKernel(id){');
}
const hist={station:0,invalidated:0,peerAlternative:0,failed:0,dispatched:[],waitReasons:{},acceptedWrong:0};
function add(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
add('raw.reverse();\n  const path = [];','raw.reverse();\n  globalThis.r11Stat.station++;const path = [];');
if(s.includes('if(next<0){station=null;waypoint=null;'))add('if(next<0){station=null;waypoint=null;','if(next<0){globalThis.r11Stat.invalidated++;station=null;waypoint=null;');
if(s.includes('station.witness=next;'))add('station.witness=next;','globalThis.r11Stat.peerAlternative++;station.witness=next;');
add('acceptGrain(x,z,grainId) {','acceptGrain(x,z,grainId) {if(grain[grainId*3+1]!==color)globalThis.r11Stat.acceptedWrong++;');
add('if (!best){driving?.saveRefineGrid?.(pose,queue,predecessor,distance);return null;}','if (!best){globalThis.r11Stat.failed++;driving?.saveRefineGrid?.(pose,queue,predecessor,distance);return null;}');
add('function parkRaw(reason){','function parkRaw(reason){globalThis.r11Stat.waitReasons[reason]=(globalThis.r11Stat.waitReasons[reason]||0)+1;');
// Optional bounded replay of planner evidence. Observers do not choose a route or alter intake.
const trace=!!process.env.R11_TARGET_TRACE;hist.witnessStations=0;hist.unreachableShortlist=0;hist.trace=[];
if(s.includes('best.witness*4')){
 add('if(!r11ProjectedIntake(x,z,yaw,witness,color))continue;','if(!r11ProjectedIntake(x,z,yaw,witness,color)){globalThis.r11Stat.unreachableShortlist++;continue;}');
 add('return { path, yaw: best.yaw, detail, witness:best.witness,','globalThis.r11Stat.witnessStations++;if(globalThis.r11Trace&&globalThis.r11Stat.trace.length<16){const b=best,w=b.witness*4;globalThis.r11Stat.trace.push({tick,color,witness:b.witness,witnessColor:grain[b.witness*3+1],grainXZ:[position[w],position[w+2]],body:[pose.x,pose.z,pose.yaw],work:[b.x,b.z,b.yaw],feasible:r11ProjectedIntake(b.x,b.z,b.yaw,b.witness,color),path:path.slice(0,12)});}return { path, yaw: best.yaw, detail, witness:best.witness,');
}
globalThis.r11Trace=trace;
globalThis.r11Stat=hist; const m=new M(file,module);m.filename=file;m.require=()=>({RefCounted:class{}});m._compile(s,file);const k=new m.exports.default();k.init_level(level==='fox15'?'trial:fox':level.startsWith('fixture:')?'r11test':level);
const summary=()=>JSON.parse(k.summary_json()),sn=()=>JSON.parse(k.snapshot_json());
const prevPose=new Map(),routeStats={activeDistance:0,turnRadians:0,peerOverlapSamples:0};
let h=summary();while(h.settling&&h.tick<12000){k.advance_steps(15);h=summary();}assert.equal(h.settling,false);const settled=h.tick;
const baseline=sn();let accepted=0,dry=0,longest=0,done=false,end=null;
const clock=Date.now(); for(let t=0;t<Number(maxSecs)*90;t+=15){
 const q=sn();const active=q.poses.filter(o=>o.phase==='field'||o.phase==='working'||o.phase==='active');for(let i=0;i<active.length;i++){const o=active[i],p=prevPose.get(o.id);if(p){routeStats.activeDistance+=Math.hypot(o.x-p.x,o.z-p.z);const a=o.yaw-p.yaw;routeStats.turnRadians+=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));}prevPose.set(o.id,o);for(let j=0;j<i;j++)if(Math.hypot(o.x-active[j].x,o.z-active[j].z)<.55)routeStats.peerOverlapSamples++;} if(!h.cleared&&h.free){let js=q.poses.filter(o=>o.phase==='queue'&&o.rank===0).sort((a,b)=>a.id-b.id);if(ordering==='reverse')js.reverse(); for(const j of js){if(k.dispatch_robot(j.id))hist.dispatched.push([t,j.id,j.color]);}}
 k.advance_steps(15);h=summary();const got=h.total-h.stock.reduce((x,y)=>x+y,0);if(got>accepted){accepted=got;dry=0;}else dry+=15;longest=Math.max(longest,dry);
 if(t%900===0&&q.stage.capacityMode)k.sim.capacityLedger();
 if(h.cleared && !sn().poses.some(j=>j.phase==='exit')){done=true;end=(t+15)/90;break;} if(dry>90*110)break;
}
const led=sn().stage.capacityMode?k.sim.capacityLedger():null;if(led&&done)assert(led.jobs.every(j=>j.accepted===j.quota));
const row={digest,level,ordering,ok:done,end,total:h.total,stock:h.stock,free:h.free,settled,wallSec:(Date.now()-clock)/1000,longestNoRemoval:longest/90,jobCount:baseline.poses.length,routeStats,...hist};
console.log(JSON.stringify(row));if(!done||hist.acceptedWrong)process.exitCode=1;
