// Trace the four observed exposed blue grains at the real left corner (no state edits).
// node vacuum-model/sand-witness.test.cjs [optional frozen worker source] [blue|duo]
const fs=require('node:fs'),path=require('node:path');
const f=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),ids=[1,540,2,181],mode=process.argv[3]||'duo';
const layout=Function(f('sand-fox-mask.js')+'\n'+f('sand-woodland-masks.js')+'\n'+f('sand-stencils.js')+';return sandLayouts.flag')();
const worker=f('../sand-flag.html').match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const nav=Function(f('sand-planner.js')+'\n'+f('sand-egress.js')+'\n'+f('sand-navigation.js')+';return sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation')();
const raw=process.argv[2]&&process.argv[2]!=='-'?fs.readFileSync(process.argv[2],'utf8'):f('sand-yard.js')+'\n'+f('sand-rig.js')+'\n'+nav+'\n'+worker;
const hash=require('node:crypto').createHash('sha256').update(raw).digest('hex').slice(0,12);
const mark='        const elapsed = tick - lastExposed[id];';if(!raw.includes(mark))throw Error('pickup anchor changed');
const parsed=raw.replace(mark,'        if(color===0&&pressure>=.19&&witness.has(id)){const w=witness.get(id);if(w.first===null)w.first=tick;w.last=tick;}\n'+mark);
const self={},w=Function('sandLayout','performance','self','postMessage','setTimeout','clearTimeout','witness',parsed+`
function record(){const v=vehicles.find(v=>v.color===0);for(const [id,m] of witness){
 if(m.first===null||m.done!==null)continue;if(status[id]===2){m.done=tick;continue;}
 if(status[id]===1){if(m.lift===null)m.lift=tick;continue;}
 if(v&&tick%9===0){const d=Math.hypot(v.pose.x-position[4*id],v.pose.z-position[4*id+2]);m.maxDist=Math.max(m.maxDist,d);if(d>2.45&&m.depart===null)m.depart=tick;}
}}
return {settled:()=>!settling,go:id=>{if(!yard.select(id))throw Error('dispatch');},step(n){for(let i=0;i<n;i++){if(settling){step();settling=count!==total||activeCount!==0;}else{tick++;cleanStep();record();}advanceYard();}},
 stock:()=>[...stock],done:()=>[...witness.values()].every(s=>s.done!==null),tick:()=>tick};`
)(layout,{now:()=>0},self,()=>{},()=>1,()=>{},globalThis.points=new Map(ids.map(id=>[id,{first:null,last:null,lift:null,done:null,depart:null,maxDist:0}])));
while(!w.settled())w.step(15);const begin=w.tick();w.go(0);for(let t=0;t<270&&!w.done();t++){if(t===2&&mode==='duo')w.go(1);w.step(90);}
const rows=Object.fromEntries([...points].map(([id,v])=>[id,{first:v.first===null?null:+((v.first-begin)/90).toFixed(2),taken:v.done===null?null:+((v.done-begin)/90).toFixed(2),wait:v.done===null||v.first===null?null:+((v.done-v.first)/90).toFixed(2),maxChassisDistance:+v.maxDist.toFixed(2),leftReach:v.depart!==null}]));
console.log(hash,mode,JSON.stringify(rows));if(!w.done())process.exitCode=1;
