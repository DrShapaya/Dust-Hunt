// Run from anywhere: node vacuum-model/sand-yard.test.cjs
// Tests the very worker assembled by sand-flag.html, not the separate game/ project.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),html=read('../sand-flag.html');
const context=vm.createContext({});vm.runInContext(read('sand-yard.js')+';globalThis.make=createSandYard;',context);
const y=context.make(5), step=n=>{for(let i=0;i<n;++i)y.advance(1/90,true,j=>({pose:{x:j.x,z:j.z,yaw:j.yaw,leftRoll:0}}),j=>j.controller.done)};
assert.equal(y.slots.length,5);assert.equal(y.jobs.length,9);assert.ok(!y.select(3));
for(const id of [0,1,2,3,4])assert.ok(y.select(id));
assert.ok(!y.select(5));assert.ok(!y.select(0));step(12);
assert.equal(y.snapshot().trays.length,9);assert.equal(y.snapshot().trays[0].x,y.snapshot().poses[0].x);assert.ok(y.jobs[0].z>5.15&&y.jobs[0].z<7.70);assert.ok(y.jobs[6].z<12.00);
step(100);assert.ok(y.jobs.slice(0,5).every(j=>j.phase==='working'));
y.jobs[0].controller.done=true;step(15);assert.equal(y.jobs[0].phase,'exit');assert.ok(y.snapshot().trays.some(t=>t.id===0&&t.alpha>0&&t.alpha<1));
assert.ok(y.snapshot().slots[0].alpha>0&&y.snapshot().slots[0].alpha<1);assert.ok(!y.select(5));
step(32);assert.ok(y.select(5));const leaveZ=y.jobs[0].z;
step(1000);assert.equal(y.jobs[0].phase,'gone');assert.ok(y.jobs[0].z<leaveZ);assert.ok(!y.snapshot().poses.some(p=>p.id===0));
for(const j of y.jobs)if(j.controller)j.controller.done=true;step(1200);assert.equal(y.hasWork(),false);
console.log('PASS five leases, top-only, duplicate click, full rack, smooth movement, fade/reuse, upward exit and idle.');
// Physical run with a small deterministic three-grain layout and the actual navigation controller.
// Manually clean a shared color through the production cursor: both duplicate-color robots must finish;
// their slots must become reusable, without waiting for all other colors.
const clock={now:0}, timers=new Map();let seq=0,frame;
const sandbox={atob,Uint8Array,performance:{now:()=>clock.now},postMessage:d=>{if(d.vehicles)frame=d;},
  setTimeout:(fn)=>{const id=++seq;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id)};
sandbox.self=sandbox;const cx=vm.createContext(sandbox);
const physics=html.match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const layout={colors:[{},{},{}],mask:{width:3,height:1,samples:Buffer.from([0,1,2]).toString('base64')}};
vm.runInContext(read('sand-rig.js')+'\n'+read('sand-yard.js')+'\n'+read('sand-planner.js')+'\n'+read('sand-egress.js')+'\n'+read('sand-navigation.js')+
  ';globalThis.program=sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation;',cx);
vm.runInContext('const sandLayout='+JSON.stringify(layout)+';\n'+cx.program+physics,cx);
function pump(n,ms=1000/30){for(let i=0;i<n;i++){clock.now+=ms;const queue=[...timers.values()];timers.clear();for(const f of queue)f();}}
const cmd=data=>cx.self.onmessage({data}), inspect=s=>vm.runInContext(s,cx);
pump(250);assert.ok(inspect('!settling'));assert.equal(frame.state.length,12);
cmd({dispatch:3});assert.equal(frame.slots.filter(Boolean).length,0);
for(const id of [0,1,2,5])cmd({dispatch:id});
pump(120);assert.ok(frame.vehicles.some(v=>v.phase==='working'));
cmd({controls:true,paused:true,speed:1});const tick=frame.tick;pump(50);assert.equal(frame.tick,tick);
cmd({dispatch:4});assert.equal(frame.slots.filter(Boolean).length,4);
cmd({controls:true,paused:false,speed:1});pump(15);const slow=frame.tick-tick;
cmd({controls:true,paused:false,speed:3});const mark=frame.tick;pump(15);const fast=frame.tick-mark;
assert.ok(Math.abs(fast/slow-3)<.1);
for(let attempt=0;attempt<80 && !frame.vehicles.some(v=>v.phase==='exit');attempt++){
  const p=inspect('Array.from(position.slice(0,4))');cmd({suction:true,x:p[0],z:p[2]});pump(5);
}
cmd({suction:false});pump(250);
assert.equal(inspect('stock[0]'),0);assert.ok(!frame.vehicles.some(v=>v.id===0&&v.phase==='working'));
assert.ok(!frame.slots.some(s=>s?.id===0||s?.id===5));assert.ok(!frame.vehicles.some(v=>v.id===5&&v.phase==='working'));console.log('PASS actual fixed-step physics worker, cursor pickup, completion, paused dispatch and 3x tick ratio:',fast+'/'+slow);
