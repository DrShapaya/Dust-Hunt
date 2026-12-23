// Targeted production-worker regression for two differently colored grains
// displaced into each other's authored cells after settling and creep.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const worker=read('../sand-flag.html').match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const nav=Function(read('sand-planner.js')+'\n'+read('sand-egress.js')+'\n'+read('sand-navigation.js')+';return sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation')();
const source=read('sand-yard.js')+'\n'+read('sand-rig.js')+'\n'+nav+'\n'+worker;
function start(mask){
 const self={},r=Function('sandLayout','performance','self','postMessage','setTimeout','clearTimeout',source+`
 return {step(n){for(let i=0;i<n;i++){if(settling){step();settling=count!==total||activeCount!==0;}else{tick++;cleanStep();}advanceYard();}},
 stock:()=>[...stock],settling:()=>settling,view:()=>yard.snapshot(),dispatch:id=>yard.select(id),
 // Test-only displacement: recreate a pair swapped between the authored
 // cells, as measured in the full squirrel campaign. No production shortcut.
 swap(){const [a,b]=[0,1],p=a*4,q=b*4,x=position[p],z=position[p+2];
 position[p]=position[q];position[p+2]=position[q+2];position[q]=x;position[q+2]=z;
 return [a,b].map(id=>{const p=id*4,t=grain[id*3+1];return access.ray(position[p],position[p+2],position[p],position[p+2],t);});},
 testClosed(){let id=-1;for(let i=0;i<total;i++)if(grain[i*3+1]===0)id=i;
 const x=position[id*4],z=position[id*4+2];
 return {own:access.ray(x,z,x,z,0),fallback:tailPhysicalRay(x+1,z,x,z,0),
 open:[...Array(16)].some((_,i)=>{const a=i*Math.PI/8;return visible(x+Math.sin(a),z+Math.cos(a),x,z,0);})};}
 };`)( {mask,colors:[{},{}]}, {now:()=>0},self,()=>{},()=>1,()=>{});
 while(r.settling())r.step(30);return r;
}
const w=196,h=188,raw=Buffer.alloc(w*h,255);
const mask=()=>({width:w,height:h,samples:raw.toString('base64')});
raw[90*w+94]=0;raw[90*w+95]=1;
const pair=start(mask());assert.deepEqual(pair.swap(),[false,false],'both source-cell rays reproduce the old deadlock');
assert.ok(pair.dispatch(0));assert.ok(pair.dispatch(1));
let sec=0;for(;sec<30;sec++){pair.step(90);if(pair.stock().every(n=>!n)&&!pair.view().slots.some(Boolean))break;}
assert.deepEqual(pair.stock(),[0,0]);assert.ok(!pair.view().slots.some(Boolean),'both leases must be released after actual collection');
console.log('PASS displaced cross-color pair actually collected, both empty slots restored in',(sec+1),'seconds');
raw.fill(255);const x=94,z=90;raw[z*w+x]=0;
for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]])raw[(z+dz)*w+x+dx]=1;
const enclosed=start(mask()),test=enclosed.testClosed();
assert.equal(test.own,true);assert.equal(test.fallback,false,'the fallback cannot apply to a normally owned point');
assert.equal(test.open,false,'a tiny closed source-cell ring still cannot be suctioned');
assert.ok(enclosed.dispatch(0));enclosed.step(90*20);assert.deepEqual(enclosed.stock(),[1,4]);assert.ok(enclosed.view().poses.find(p=>p.id===0)?.waiting);
console.log('PASS sparse enclosed pocket of five grains stays blocked despite tail fallback budget');

