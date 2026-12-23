// A/B quality probe. No changes to production state or controller behavior.
// Each variant executes the real worker at its native fixed step and uses legal queue clicks.
// node vacuum-model/sand-cleanup.test.cjs blue [optional frozen worker source]
// Modes: blue, yellow, normal (blue/yellow/red), tiny (4 exposed islands + broad strip).
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const f=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const mode=process.argv[2]||'blue',frozen=process.argv[3];
const layout=Function(f('sand-fox-mask.js')+'\n'+f('sand-woodland-masks.js')+'\n'+f('sand-stencils.js')+';return sandLayouts.flag')();
let sand=layout;
if(mode==='tiny'){
 // A long thin target-colored strip with small reachable islands along both sides.
 // Other-color bank is on only one side, not enclosing targets; no direct state mutations.
 const w=108,h=80,mask=Buffer.alloc(w*h,255);
 for(let y=31;y<37;y++)for(let x=14;x<86;x++)mask[y*w+x]=1;
 for(let y=37;y<43;y++)for(let x=16;x<84;x++)mask[y*w+x]=0;
 for(const [x,y,size] of [[17,47,2],[36,45,2],[60,47,3],[82,45,2]])for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++)mask[(y+dz)*w+x+dx]=0;
 sand={mask:{width:w,height:h,samples:mask.toString('base64')},colors:[{},{}]};
}
const worker=f('../sand-flag.html').match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const nav=Function(f('sand-planner.js')+'\n'+f('sand-egress.js')+'\n'+f('sand-navigation.js')+';return sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation')();
const raw=frozen?fs.readFileSync(frozen,'utf8'):f('sand-yard.js')+'\n'+f('sand-rig.js')+'\n'+nav+'\n'+worker;
const hash=crypto.createHash('sha256').update(raw).digest('hex').slice(0,12);
const mark='        const elapsed = tick - lastExposed[id];';
if(raw.split(mark).length!==2)throw Error('Production pickup instrumentation anchor changed');
const pickupMark='        vehicle.takeGrain();',flowMark='    pose.flow=suction?Math.min(1,pose.flow+4*timeStep):0;';
if(raw.split(pickupMark).length!==2||raw.split(flowMark).length!==2)throw Error('Pickup/working instrumentation anchor changed');
const source=raw.replace(mark,'        cleanupEncounter(vehicle,id,pressure);\n'+mark).replace(pickupMark,'        cleanupCapture(vehicle);\n'+pickupMark).replace(flowMark,'    cleanupWorking(controller,working||localHold>0);\n'+flowMark);
const self={},w=Function('sandLayout','performance','self','postMessage','setTimeout','clearTimeout',source+`
 const probes=new Map(),sample=9; // measurements at exactly 10 Hz; no physics mutation
 function probe(v){
   if(!probes.has(v.id))probes.set(v.id,{id:v.id,color:v.color,exposure:0,eligible:new Set(),seen:new Map(),tails:new Map(),events:[],emptySeconds:0,worstEmpty:0,streak:0,spin:0,suctionSeconds:0,airOnlySeconds:0,transitSeconds:0,emptyEvents:[],emptyStart:null,prev:null,wiggle:{elapsed:0,path:0,turns:0,sign:0},wiggleEvents:[],nozzleWiggle:{elapsed:0,path:0,turns:0,sign:0},nozzleWiggleEvents:[],captured:0,working:false,dryArm:{elapsed:0,path:0,reach:0},dryArmEvents:[]});
   return probes.get(v.id);
 }
 function cleanupEncounter(v,id,pressure){
   if(tick%sample!==0)return;
   const p=probe(v);p.exposure++;
   if(pressure>=.19)p.eligible.add(id);
 }
 function cleanupCapture(v){probe(v).captured++;}
 function cleanupWorking(v,working){probe(v).working=working;}
 const secs=()=>tick/90;
 function localCount(id,tone){
   let count=0,x=position[id*4],z=position[id*4+2];
   groundInCircle(x,z,.39,j=>{if(status[j]===0&&grain[j*3+1]===tone)count++;});return count;
 }
 function closeEmpty(p,v){
   if(p.streak>=.5)p.emptyEvents.push({start:p.emptyStart,end:+(p.emptyStart+p.streak).toFixed(2),seconds:+p.streak.toFixed(2),x:+v.pose.x.toFixed(2),z:+v.pose.z.toFixed(2)});
   p.streak=0;p.emptyStart=null;
 }
 function closeWiggle(p){
   const w=p.wiggle;
   if(w.elapsed>=.75&&w.path>.20&&w.turns>=2)p.wiggleEvents.push({start:w.start,end:+(w.start+w.elapsed).toFixed(2),seconds:+w.elapsed.toFixed(2),radians:+w.path.toFixed(3),reversals:w.turns});
   p.wiggle={elapsed:0,path:0,turns:0,sign:0};
 }
 function anyReachable(v){
   const r=v.pose,reach=rig.reachMax*stage.robotScale+.30;let yes=false;
   groundInCircle(r.x,r.z,reach,(id,p,d)=>{
     if(yes||status[id]!==0||grain[id*3+1]!==v.color||d<.73)return;
     const x=position[p],z=position[p+2],a=Math.atan2(x-r.x,z-r.z);
     if(Math.abs(angleDelta(r.yaw,a))<=1.28&&visible(r.x,r.z,x,z,v.color))yes=true;
   });
   return yes;
 }
 function closeNozzleWiggle(p){
   const w=p.nozzleWiggle;
   if(w.elapsed>=.65&&w.path>.15&&w.turns>=1)p.nozzleWiggleEvents.push({start:w.start,end:+(w.start+w.elapsed).toFixed(2),seconds:+w.elapsed.toFixed(2),radians:+w.path.toFixed(3),reversals:w.turns});
   p.nozzleWiggle={elapsed:0,path:0,turns:0,sign:0};
 }
 function anyNozzleGrain(v){
    const r=v.pose,s=Math.sin(r.mouthYaw),c=Math.cos(r.mouthYaw);let yes=false;
    groundInCircle(r.mouthX,r.mouthZ,1.35,(id,p)=>{
      if(yes||status[id]!==0||grain[id*3+1]!==v.color)return;
      const x=position[p],z=position[p+2],dx=x-r.mouthX,dz=z-r.mouthZ,across=dx*c-dz*s,depth=dx*s+dz*c;
      if(Math.abs(across)<.76&&depth>-.43&&depth<1.01&&visible(r.x,r.z,x,z,v.color)&&materialRay(r.mouthX,r.mouthZ,x,z,v.color))yes=true;
    });return yes;
 }
 function closeDryArm(p){
   const w=p.dryArm;
   // Work mode, no actual grain taken, no flight, no body movement, and
   // arm moving substantially. Count both pan and length travel, not route.
   if(w.elapsed>=.5&&(w.path>.12||w.reach>.06))p.dryArmEvents.push({start:w.start,end:+(w.start+w.elapsed).toFixed(2),seconds:+w.elapsed.toFixed(2),radians:+w.path.toFixed(3),reach:+w.reach.toFixed(3)});
   p.dryArm={elapsed:0,path:0,reach:0};
 }
 function observe(){
   if(settling||tick%sample!==0)return;
   for(const v of vehicles){
    if(!v.launched)continue;
    const p=probe(v),r=v.pose;
    if(r.flow>.6){
     p.suctionSeconds+=.1;p.spin+=.1;
     // Positive flow with no accessible in-field grain and no flight: true idle intake.
     // Exclude the initial 0.3s of suction/servo spin-up.
     if(p.exposure===0&&v.flights.length===0&&p.spin>.3){
      p.emptySeconds+=.1;p.streak+=.1;if(p.emptyStart===null)p.emptyStart=+secs().toFixed(2);
      p.worstEmpty=Math.max(p.worstEmpty,p.streak);
     }else {if(p.exposure===0&&v.flights.length)p.airOnlySeconds+=.1;closeEmpty(p,v);}
    }else{p.transitSeconds+=.1;p.spin=0;closeEmpty(p,v);}
    for(const id of p.eligible){
      if(status[id]!==0)continue;
      if(p.tails.has(id)){const t=p.tails.get(id);t.last=secs();t.exposedAgain=true;}
      else p.seen.set(id,secs());
    }
    for(const [id,last] of p.seen){
     if(status[id]!==0){p.seen.delete(id);continue;}
     if(secs()-last<.2)continue;
     p.seen.delete(id);
     const n=localCount(id,v.color);
     if(n>0&&n<=30)p.tails.set(id,{last,created:secs(),n,maxGap:0,left:null,returned:null,exposedAgain:false});
    }
    for(const [id,t] of p.tails){
     const x=position[id*4],z=position[id*4+2],d=Math.hypot(r.x-x,r.z-z);
     if(status[id]===0){
      if(d>2.45&&t.left===null)t.left=secs();
      if(t.left!==null)t.maxGap=Math.max(t.maxGap,d);
      if(t.left!==null&&t.returned===null&&p.eligible.has(id))t.returned=secs();
     }
     if(status[id]!==0){
      if(t.left!==null)p.events.push({id,n:t.n,left:+t.left.toFixed(2),elapsed:+(secs()-t.left).toFixed(2),gap:+t.maxGap.toFixed(2),reexposed:t.returned!==null,x:+x.toFixed(2),z:+z.toFixed(2)});
      p.tails.delete(id);
     }
    }
    // Visual head thrashing: not merely suction/no grains. Require a still chassis,
    // a non-trivial reversible head sweep, no flight, no actual accessible arm target.
    const prev=p.prev,da=prev?(r.headAngle-prev.headAngle):0;
    const still=prev&&Math.hypot(r.x-prev.x,r.z-prev.z)<.013&&Math.abs(angleDelta(prev.yaw,r.yaw))<.035;
    if(still&&v.flights.length===0&&p.exposure===0&&!anyReachable(v)){
      const w=p.wiggle;if(!w.elapsed)w.start=+secs().toFixed(2);w.elapsed+=.1;w.path+=Math.abs(da);
      if(Math.abs(da)>.012){const sign=Math.sign(da);if(w.sign&&sign!==w.sign)w.turns++;w.sign=sign;}
    }else closeWiggle(p);
    if(still&&v.flights.length===0&&p.exposure===0&&!anyNozzleGrain(v)){
      const w=p.nozzleWiggle;if(!w.elapsed)w.start=+secs().toFixed(2);w.elapsed+=.1;w.path+=Math.abs(da);
      if(Math.abs(da)>.012){const sign=Math.sign(da);if(w.sign&&sign!==w.sign)w.turns++;w.sign=sign;}
    }else closeNozzleWiggle(p);
    if(still&&p.working&&!r.waiting&&v.flights.length===0&&!p.captured){
      const w=p.dryArm;if(!w.elapsed)w.start=+secs().toFixed(2);w.elapsed+=.1;w.path+=Math.abs(da);w.reach+=Math.abs(r.headReach-prev.headReach);
    }else closeDryArm(p);
    p.captured=0;
    p.prev={x:r.x,z:r.z,yaw:r.yaw,headAngle:r.headAngle,headReach:r.headReach};
    p.exposure=0;p.eligible.clear();
   }
 }
 return {
  step(n){for(let i=0;i<n;i++){if(settling){step();settling=count!==total||activeCount!==0;}else{tick++;cleanStep();}observe();advanceYard();}},
  stock:()=>[...stock],settling:()=>settling,view:()=>yard.snapshot(),tick:()=>tick,
  dis:id=>{if(!yard.select(id))throw Error('illegal dispatch: '+id);},
  report:()=>[...probes.values()].map(p=>{
   const unresolved=[...p.tails.entries()].filter(([id,t])=>t.left!==null&&status[id]===0).map(([id,t])=>({id,n:t.n,maxGap:+t.maxGap.toFixed(2),elapsed:+(secs()-t.left).toFixed(2)}));
   closeWiggle(p);closeNozzleWiggle(p);closeDryArm(p);return {id:p.id,color:p.color,maxDryArmSeconds:+Math.max(0,...p.dryArmEvents.map(e=>e.seconds)).toFixed(2),dryArmSeconds:+p.dryArmEvents.reduce((n,e)=>n+e.seconds,0).toFixed(2),dryArmEvents:p.dryArmEvents.sort((a,b)=>b.seconds-a.seconds).slice(0,8),nozzleWiggleEvents:p.nozzleWiggleEvents.slice(0,12),nozzleWiggleSeconds:+p.nozzleWiggleEvents.reduce((s,e)=>s+e.seconds,0).toFixed(2),wiggleEvents:p.wiggleEvents.slice(0,12),wiggleSeconds:+p.wiggleEvents.reduce((s,e)=>s+e.seconds,0).toFixed(2),suction:+p.suctionSeconds.toFixed(2),emptySuctionSeconds:+p.emptySeconds.toFixed(2),longestEmptySuction:+p.worstEmpty.toFixed(2),longEmptyEvents:p.emptyEvents.sort((a,b)=>b.seconds-a.seconds).slice(0,8),airOnlySeconds:+p.airOnlySeconds.toFixed(2),nonSuctionSeconds:+p.transitSeconds.toFixed(2),abandonedSparseGrains:p.events.length,unresolvedSparseGrains:unresolved.length,maxReturnSeconds:+Math.max(0,...p.events.map(e=>e.elapsed)).toFixed(2),maxReturnGap:+Math.max(0,...p.events.map(e=>e.gap)).toFixed(2),tailExamples:p.events.sort((a,b)=>b.elapsed-a.elapsed).slice(0,12),unresolvedExamples:unresolved.slice(0,8)};
  })
 };`)(sand,{now:()=>0},self,()=>{},()=>1,()=>{});
while(w.settling())w.step(15);
const selected=mode==='blue'||mode==='tiny'?[0]:mode==='yellow'?[1]:mode==='duo'?[0,1]:mode==='duorev'?[1,0]:[0,1,2],initial=w.stock(),limit=Number(process.env.DUST_CLEAN_LIMIT||240);
let unchanged=0,previous=initial.join(','),t=0;
console.log('START',hash,mode,initial);
for(;t<limit;t++){
 if(t<selected.length*2&&t%2===0)w.dis(selected[t/2]);
 w.step(90);const stock=w.stock(),key=stock.join(',');
 unchanged=key===previous?unchanged+1:0;previous=key;
 if(t%30===0)console.log('PROGRESS',t,stock);
 if(selected.every(id=>!stock[id])&&!w.view().slots.some(Boolean)||unchanged>=40)break;
}
const row={hash,mode,initial,stock:w.stock(),seconds:t+1,probes:w.report()};
console.log('RESULT',JSON.stringify(row));if(process.env.DUST_CLEAN_OUTPUT)fs.writeFileSync(process.env.DUST_CLEAN_OUTPUT,JSON.stringify(row,null,2));

