// Regression for an in-place turn at the end of a kinematic recovery path.
// No production debug hooks: inject a waypoint only inside this test's worker source.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const layouts=Function(read('sand-fox-mask.js')+'\n'+read('sand-woodland-masks.js')+'\n'+read('sand-stencils.js')+';return sandLayouts')();
const worker=read('../sand-flag.html').match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const nav=Function(read('sand-planner.js')+'\n'+read('sand-egress.js')+'\n'+read('sand-navigation.js')+';return sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation')();
const hook='id, color, pose, mouthVelocity, flights, localX, localZ,';
assert.ok(nav.includes(hook));
const exposed=nav.replace(hook,hook+'inject(points){recovery.push(...points)},get recover(){return recovery.length},');
const source=read('sand-yard.js')+'\n'+read('sand-rig.js')+'\n'+exposed+'\n'+worker;
const self={};
const w=Function('sandLayout','performance','self','postMessage','setTimeout','clearTimeout',source+`
 return {settle(){while(settling){step();settling=count!==total||activeCount!==0;}},
 scenario(points){
   const v=makeVacuumController(0,0,-6,6,0);vehicles.push(v);driving=v;v.launch();v.inject(points);
   const max=180;let steps=0;for(;steps<max&&v.recover;steps++)v.update();
   driving=null;vehicles.splice(vehicles.indexOf(v),1);
   return {x:v.pose.x,z:v.pose.z,yaw:v.pose.yaw,recovery:v.recover,steps};
 }};
`)(layouts.wolf,{now:()=>0},self,()=>{},()=>1,()=>{});
w.settle();
for(const points of [
 [{x:-6,z:6,yaw:.33}],
 [{x:-6,z:6,yaw:0},{x:-6,z:6,yaw:-.44}],
 [{x:-6,z:6,yaw:.25},{x:-5.85,z:6,yaw:.25},{x:-5.85,z:6,yaw:.63}]
]){
 const r=w.scenario(points),p=points.at(-1);
 assert.equal(r.recovery,0,'last recovery waypoint must finish');
 for(const k of ['x','z','yaw'])assert.ok(Number.isFinite(r[k])&&Math.abs(r[k]-p[k])<1e-6,`bad ${k}: ${JSON.stringify(r)}`);
 console.log('PASS recovery',r);
}
