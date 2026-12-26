'use strict';
// Causal fixture: only the worker's pose/controller is pinned. Authentic
// emitted grains, indexed material, pickup, charge, flight, aperture and
// acceptance all execute from the given packed production kernel.
const fs=require('fs'),P=require('path'),M=require('module'),assert=require('assert');
const kernel=P.resolve(process.argv[2]||P.join(__dirname,'../SandKernel.js')),base=process.argv.includes('--base'),raw=fs.readFileSync(kernel,'utf8');
function run(name){
 const N=128,mask=Buffer.alloc(N*N,255),put=(x,z,c)=>{mask[z*N+x]=c;};put(64,65,0);if(!['exit-edge','peer-edge','peer-deep'].includes(name))put(65,65,0);put(20,25,1);
 if(name==='dot-lip')put(64,63,1);
 if(name==='dot-arm')put(64,55,1);
 if(name==='slit-left'||name==='slit-right')for(let x=45;x<85;x++)if(x!==(name==='slit-left'?63:65))put(x,63,1);
 if(name==='corner')for(let x=45;x<85;x++){if(x!==64)put(x,63,1);if(x!==65)put(x,64,1);}
 if(name==='wall'||name==='exit-wall')for(let x=45;x<85;x++)put(x,63,1);
 if(name==='ring')for(let z=62;z<=69;z++)for(let x=60;x<=70;x++)if(x===60||x===70||z===62||z===69)put(x,z,1);
 if(name==='own-dot')put(64,63,0);
 const colors=[[120,60,30],[10,30,40]],data={colors:colors.map(rgb=>({rgb})),mask:{width:N,height:N,tones:colors,samples:mask.toString('base64')},fitToScene:true};
 const start='  total,stage,palette:',code=`qaPin(which){const x=(64.5-materialCols/2)*access.cellW,z=(61.5-materialRows/2)*access.cellD;
 const pos={x:x,z:z-1.10,yaw:0,mouthX:x,mouthZ:z,mouthY:.25,mouthYaw:0,pitch:Math.PI/3,flow:1};
 if(which==='ring'){pos.mouthZ=(64.6-materialRows/2)*access.cellD;pos.z=pos.mouthZ-1.25;}
 const departure=which.startsWith('exit-');
 let startPositions=null;
 if(departure){allowRobotPassThrough=which!=='exit-off';
 const body={id:900,x:pos.mouthX,z:pos.mouthZ+.07,yaw:0};
 if(which==='exit-edge'){const id=Array.from({length:total},(_,id)=>id).find(id=>grain[id*3+1]===0),j=id*4,r=grain[id*3];body.x=position[j];body.z=position[j+2]-rig.halfLength*stage.robotScale-r-.012-.0003;leavingBodies.add(body);
  if(rolledIntoDeparting(position[j],position[j+2],position[j],position[j+2],r)||!rolledIntoDeparting(position[j],position[j+2],position[j],position[j+2]-.002,r))throw Error('invalid edge fixture');
 }else leavingBodies.add(body);
 startPositions=new Map(Array.from({length:total},(_,id)=>id).filter(id=>grain[id*3+1]===0).map(id=>[id,[position[id*4],position[id*4+2]]]));}
 const peerSingle=which==='peer-edge'||which==='peer-deep',peerBoth=which==='peer-both';
 if(peerSingle){
   const id=Array.from({length:total},(_,id)=>id).find(id=>grain[id*3+1]===0),j=id*4,r=grain[id*3]+.012,hv=rig.halfLength*stage.robotScale;
   const body={x:position[j],z:position[j+2]-(which==='peer-edge'?hv+r:hv-.03)-.0003,yaw:0};
   vehicles.push({id:900,pose:body});
   startPositions=new Map([[id,[position[j],position[j+2]]]]);
 }
 let ownHeld=0,ownN=0,peerHeld=0,peerN=0,peerCredit=8;
 let held=0,n=0,credit=8,flightMaskIntrusions=0,wrong=0,reserve=0;const received=new Set(),initial=[...stock],lasts=new Map(),trace=[];
 const v={pose:pos,color:0,mouthVelocity:{x:0,y:0,z:0},flights:[],localX:x=>x,localZ:(x,z)=>-z,get pickupCredit(){return credit;},get capacityAvailable(){return peerBoth?1-ownHeld-ownN:peerSingle?1-held-n:2-held-n;},accessRecovery:false,frontWeightProjected(){return 1},noteExposed(){},takeGrain(id){if(status[id]!==1||grain[id*3+1]!==0)wrong++;credit--;stock[0]--;held++;ownHeld++;reserve++;},acceptGrain(x,z,id){if(received.has(id))throw Error('duplicate');received.add(id);held--;ownHeld--;ownN++;n++;},changeCount(d){held-=d;ownHeld-=d;stock[0]+=d;}};
 let other=null;
 if(peerBoth){
  // Two real intake sweeps contend for precisely the same two IDs in the
  // same tick. The mock controllers implement independent unit quotas;
  // production pickUp/status/flight/aperture are untouched.
  v.id=901;other={id:902,pose:{...pos},color:0,mouthVelocity:v.mouthVelocity,flights:[],localX:v.localX,localZ:v.localZ,get pickupCredit(){return peerCredit;},get capacityAvailable(){return 1-peerHeld-peerN;},accessRecovery:false,frontWeightProjected(){return 1},noteExposed(){},takeGrain(id){if(status[id]!==1||grain[id*3+1]!==0)wrong++;peerCredit--;stock[0]--;held++;peerHeld++;reserve++;},acceptGrain(x,z,id){if(received.has(id))throw Error('duplicate');received.add(id);held--;peerHeld--;peerN++;n++;},changeCount(d){held-=d;peerHeld-=d;stock[0]+=d;}};
  vehicles.push(v,other);
 }
 function grainProbe(id){const j=id*4,bx=position[j],bz=position[j+2],st=status[id];
  const body=visible(pos.x,pos.z,bx,bz,0),lip=materialRay(x,pos.mouthZ,bx,bz,0),r=typeof r11IntakeRoute==='function'&&st===0?r11IntakeRoute(pos,bx,bz,0,id):undefined;
  const why=st===2?'accepted':st===1?'in-flight':2-held-n<=0?'quota-full':r===null?'no-connected-local-route':r!==undefined?r.length?'reachable-bend':'reachable-clear':!body?'body-rays-blocked':!lip?'direct-lip-blocked':'reachable-clear';
  return {id,state:st,at:[bx,position[j+1],bz],why,dry:tick-lastExposed[id],charge:liftCharge[id],mouth:[pos.mouthX,pos.mouthY,pos.mouthZ],body,lip};
 }
 let groundDrift=0,first=null,proof=[];for(let i=0;i<total;i++)if(grain[i*3+1]===0){const j=i*4,t=typeof r11IntakeRoute==='function'?r11IntakeRoute(pos,position[j],position[j+2],0):undefined;proof.push({id:i,body:visible(pos.x,pos.z,position[j],position[j+2],0),lip:materialRay(x,pos.mouthZ,position[j],position[j+2],0),route:t===undefined?undefined:t,at:[position[j],position[j+2]]});}
 for(let k=0;k<200;k++){tick++;credit=peerCredit=8;lasts.clear();for(const w of other?[v,other]:[v]){pickUp(w);for(const f of w.flights)lasts.set(f.id,[position[f.id*4],position[f.id*4+2]]);flyToNozzle(w);}for(const [id,o] of lasts){const p=id*4;if(status[id]!==0&&!access.ray(o[0],o[1],position[p],position[p+2],0))flightMaskIntrusions++;}
 if(departure||peerSingle)for(const [id,p] of startPositions)if(status[id]===0&&(position[id*4]!==p[0]||position[id*4+2]!==p[1]))groundDrift++;if(n&&first===null)first=k+1;trace.push({tick:k+1,held,accepted:n,ids:[...received],grains:proof.map(q=>grainProbe(q.id))});}
 let sweep=null;if(typeof r11SweepFree==='function'){const id=Array.from({length:total},(_,i)=>i).find(i=>grain[i*3+1]===1),p=id*4,cx=position[p],cy=position[p+1],cz=position[p+2],r=grain[id*3];sweep={inBed:r11SweepFree(cx-.09,cy,cz,cx+.09,cy,cz,r,0),above:r11SweepFree(cx-.09,cy+.3,cz,cx+.09,cy+.3,cz,r,0)};}const rollProbe=typeof r11PeerRollClear==='function'?(()=>{const p=[{x:0,z:0,co:1,si:0}],hw=rig.halfWidth*stage.robotScale,hl=rig.halfLength*stage.robotScale,r=.10;
 return {newTouch:r11PeerRollClear(p,0,hl+r+.001,0,hl+r-.001,r),newDeep:r11PeerRollClear(p,0,hl-.029,0,hl-.031,r),movingOut:r11PeerRollClear(p,0,hl-.032,0,hl+.20,r),corner:r11PeerRollClear(p,hw+.101,hl-.001,hw-.001,hl+.101,r)};
 })():null;
 return {name:which,departure,peerSingle,peerBoth,ownN,peerN,rollProbe,groundDrift,sweep,proof,n,held,reserve,wrong,first,flightMaskIntrusions,unchangedForeign:stock[1]===initial[1],conservation:n+held+stock[0]===initial[0],trace};},`;
 let s=raw.replace('function makeKernel(id){',`sandLayouts['r11-fixture']=${JSON.stringify(data)};\nfunction makeKernel(id){`).replace(start,code+start);
 if(!raw.includes('const allowRobotPassThrough')&&!raw.includes('let allowRobotPassThrough'))s=s.replace('let exitingSelf=null;const leavingBodies=new Set();','let allowRobotPassThrough=false;let exitingSelf=null;const leavingBodies=new Set();');
 else s=s.replace('const allowRobotPassThrough=','let allowRobotPassThrough=');
 const m=new M(kernel,module);m.filename=kernel;m.require=()=>({RefCounted:class{}});m._compile(s,kernel);
 const k=new m.exports.default();k.init_level('r11-fixture');while(JSON.parse(k.summary_json()).settling)k.advance_steps(15);
 const res=k.sim.qaPin(name);assert(res.conservation&&res.unchangedForeign&&res.wrong===0);
 console.log(JSON.stringify({...res,trace:process.argv.includes('--trace')?res.trace:res.trace.filter((v,i,a)=>i===0||i===a.length-1||v.held!==a[i-1].held||v.accepted!==a[i-1].accepted)}));
 if(!base){assert.deepStrictEqual(res.sweep,{inBed:false,above:true});assert.deepStrictEqual(res.rollProbe,{newTouch:false,newDeep:false,movingOut:true,corner:false});if(res.departure||res.peerSingle)assert.strictEqual(res.groundDrift,0,name);
 if(res.peerBoth){assert.strictEqual(res.ownN,1);assert.strictEqual(res.peerN,1);}if(name==='wall'||name==='ring'||name==='corner'||name==='exit-off'||name==='exit-wall'||name==='exit-edge')assert.strictEqual(res.n+res.held,0);else assert.strictEqual(res.n,res.peerSingle?1:2,name);assert.strictEqual(res.flightMaskIntrusions,0,name);}
}
for(const n of ['clear','own-dot','dot-arm','dot-lip','slit-left','slit-right','corner','wall','ring','exit-on','exit-off','exit-wall','exit-edge','peer-edge','peer-deep','peer-both'])run(n);
