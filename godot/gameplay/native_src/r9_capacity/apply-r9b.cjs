const fs=require('fs');
function transform(s){
 const rep=(a,b)=>{if(!s.includes(a)||s.indexOf(a)!==s.lastIndexOf(a))throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);};
 rep('function createSandYard(colors,dockZ=5.15) {','function createSandYard(colors,dockZ=5.15,jobPlan=null) {');
 rep('const jobs = Array.from({length:9}, (_, id) => {',`const jobs = jobPlan?jobPlan.map((spec,id)=>{
    const col=spec.col??id%3,row=jobPlan.slice(0,id).filter((o,i)=>(o.col??i%3)===col).length;
    return {id,col,color:spec.color,quota:spec.quota,accepted:0,reservedIDs:new Set(),acceptedIDs:new Set(),phase:'queue',age:0,x:(col-1)*3.1,z:rackZ+row*2.15,rank:row,slot:-1,controller:null,yaw:Math.PI};
  }):Array.from({length:9}, (_, id) => {`);
 rep('const yard = createSandYard(bandCount,stage.dockZ);\n if(stencil && stencil.finishSets){',`const capacityPlan=sandLayout.capacityPlan??null;
 if(capacityPlan){
   if(!stencil?.finishSets||stencil.criticalGate!==undefined||capacityPlan.length>9||!capacityPlan.length)throw Error('R9 prototype needs explicit fixture chart; criticalGate unsupported');
   const quotas=Array(bandCount).fill(0);
   for(const [id,p] of capacityPlan.entries()){
      if(!Number.isInteger(p.color)||p.color<0||p.color>=bandCount||!Number.isInteger(p.quota)||p.quota<=0||!Number.isInteger(p.col??id%3)||(p.col??id%3)<0||(p.col??id%3)>2)throw Error('invalid capacity plan');
      quotas[p.color]+=p.quota;
   }
   if(!quotas.every((n,i)=>n===initialColorCounts[i]))throw Error('capacity sums mismatch');
 }
 const yard = createSandYard(bandCount,stage.dockZ,capacityPlan);
 if(capacityPlan){
   const select0=yard.select,snapshot0=yard.snapshot,all=(1<<yard.jobs.length)-1;
   const bits=x=>{let k=0;while(x){x&=x-1;k++;}return k;};
   function dispatchStatus(j){
      if(!j||j.phase!=='queue'||yard.jobs.find(o=>o.col===j.col&&o.phase==='queue')!==j)return 'queue';
      if(yard.slots.every(Boolean))return 'full';
      let started=0,done0=0;const outstanding=yard.jobs.map(o=>o.quota-o.accepted);
      const base=Array.from(initialColorCounts),memo=new Map();
      for(const o of yard.jobs){const b=1<<o.id;base[o.color]-=o.accepted;if(o.phase!=='queue')started|=b;if(!outstanding[o.id])done0|=b;}
      function route(on,done){
        if(done===all)return true;
        const key=on*(all+1)+done;if(memo.has(key))return memo.get(key);
        const rem=base.slice();for(const o of yard.jobs)if((done&~done0)&1<<o.id)rem[o.color]-=outstanding[o.id];
        let colors=0,runningColors=0;for(let c=0;c<rem.length;c++)if(!rem[c])colors|=1<<c;
        for(const o of yard.jobs)if((on&~done)&1<<o.id)runningColors|=1<<o.color;
        const finish=runningColors; // candidate color independently clearable, given completely removed colors only
        for(const o of yard.jobs){const b=1<<o.id;if((on&~done)&b&&(finish&1<<o.color)&&(stencil.finishSets[colors|1<<o.color]&1<<o.color)&&route(on,done|b)){memo.set(key,true);return true;}}
        if(bits(on&~done)<yard.slots.length)for(const o of yard.jobs){const b=1<<o.id;
          if(!(on&b)&&yard.jobs.every(p=>p.id>=o.id||p.col!==o.col||(on&1<<p.id))&&route(on|b,done)){memo.set(key,true);return true;}
        }
        memo.set(key,false);return false;
      }
      return route(started|1<<j.id,done0)?'ready':'enclosed';
   }
   yard.select=id=>dispatchStatus(yard.jobs[id])==='ready'&&select0(id);
   yard.snapshot=()=>{const v=snapshot0();for(const p of v.poses){const j=yard.jobs[p.id];p.quota=j.quota;p.filled=j.accepted;p.reserved=j.reservedIDs.size;if(p.phase==='queue'&&p.rank===0)p.dispatchStatus=dispatchStatus(j);}return v;};
 } else if(stencil && stencil.finishSets){`);
 rep('function makeVacuumController(color, id, x, z, yaw) {',`function makeVacuumController(color, id, x, z, yaw) {
  const capacityJob=capacityPlan?yard.jobs[id]:null;
  const capacityAvailable=()=>capacityJob?capacityJob.quota-capacityJob.accepted-capacityJob.reservedIDs.size:Infinity;`);
 rep('get remaining() { return stock[color]; },','get remaining() { return stock[color]; },\n    get capacityAvailable(){return capacityAvailable();},');
 rep('return stock[color] === 0 && flights.length === 0 && speed < 0.018','return (capacityJob?capacityJob.accepted===capacityJob.quota&&capacityJob.reservedIDs.size===0:stock[color]===0) && flights.length === 0 && speed < 0.018');
 rep('takeGrain() { alternateBudget=3;','takeGrain(grainId) { if(capacityJob){if(capacityAvailable()<=0||capacityJob.reservedIDs.has(grainId)||capacityJob.acceptedIDs.has(grainId))throw Error("bad reservation");capacityJob.reservedIDs.add(grainId);}alternateBudget=3;');
 rep('acceptGrain(x,z) {','acceptGrain(x,z,grainId) {\n      if(capacityJob){if(!capacityJob.reservedIDs.delete(grainId)||capacityJob.acceptedIDs.has(grainId))throw Error("bad acceptance");capacityJob.acceptedIDs.add(grainId);capacityJob.accepted++;if(capacityJob.accepted>capacityJob.quota)throw Error("over quota");}');
 rep('changeCount(delta,returnedId=-1) {','changeCount(delta,returnedId=-1) {\n      if(capacityJob&&delta>0){if(!capacityJob.reservedIDs.delete(returnedId))throw Error("bad reservation return");working=false;station=null;planIn=0;pose.waiting=false;}');
 rep('if (controller.finished) return;\n    if(clusterReady())',`if (controller.finished) return;
    if(capacityJob&&capacityAvailable()===0){
      working=false;station=null;terminal=null;refineJob=null;softPending=null;retreat=0;recovery.length=0;localHold=0;pose.waiting=false;delete pose.waitReason;pose.flow=0;
      drive(pose.yaw,0);
      if(!flights.length){goal.headAngle=0;goal.swivel=0;goal.headReach=1.25;goal.height=rig.mouthHeight+.05;}
      for(const [joint,k,d,max] of joints){servo[joint]=clamp(servo[joint]+(k*(goal[joint]-pose[joint])-d*servo[joint])*timeStep,-max,max);pose[joint]+=servo[joint]*timeStep;}
      updateMouth();return;
    }
    if(clusterReady())`);
 rep('if (status[id] !== 0 || grain[id * 3 + 1] !== color) continue;\n        const p = id * 4;\n        const relativeX','if(vehicle.capacityAvailable<=0)return;\n        if (status[id] !== 0 || grain[id * 3 + 1] !== color) continue;\n        const p = id * 4;\n        const relativeX');
 rep('vehicle.takeGrain();','vehicle.takeGrain(id);');
 rep('vehicle.acceptGrain(grainFlight.origin[0],grainFlight.origin[2]);','vehicle.acceptGrain(grainFlight.origin[0],grainFlight.origin[2],id);');
 rep('if (vehicle.remaining > 0 && vehicle.pose.flow > 0)','if (vehicle.remaining > 0 && vehicle.capacityAvailable>0 && vehicle.pose.flow > 0)');
 rep('&& status.every(s=>s===2))clearedLevel=true;','&& status.every(s=>s===2) && (!capacityPlan||yard.jobs.every(j=>j.accepted===j.quota&&!j.reservedIDs.size)))clearedLevel=true;');
 rep('if(vehicles.some(v=>vehicleOverlap(j.x,j.z,j.yaw,v.pose,0.01)))return null;','if(vehicles.some(v=>vehicleOverlap(j.x,j.z,j.yaw,v.pose,0.01))||(capacityPlan&&Array.from(leavingBodies).some(o=>vehicleOverlap(j.x,j.z,j.yaw,o,0.01))))return null;');
 rep('if(!v.finished||vehicles.some(other=>other.color===v.color&&other.flights.length))return false;','if(!v.finished||(!capacityPlan&&vehicles.some(other=>other.color===v.color&&other.flights.length)))return false;');
 rep('point(x,z,on,paint){if(!on)','point(x,z,on,paint){if(capacityPlan&&on)throw Error("isolated R9 fixture does not support manual color/count changes");if(!on)');
 rep('  select(id){return yard.select(id);},',`  select(id){return yard.select(id);},
  capacityLedger(){
    if(!capacityPlan)return null;
    const seen=new Set(),by=Array.from(initialColorCounts,()=>({ground:0,flight:0,accepted:0}));
    for(let i=0;i<total;i++)by[grain[i*3+1]][['ground','flight','accepted'][status[i]]]++;
    const jobs=yard.jobs.map(j=>{
      if(j.accepted!==j.acceptedIDs.size||j.accepted+j.reservedIDs.size>j.quota)throw Error('job capacity');
      for(const [ids,st] of [[j.reservedIDs,1],[j.acceptedIDs,2]])for(const id of ids){if(seen.has(id)||status[id]!==st||grain[id*3+1]!==j.color)throw Error('grain owner');seen.add(id);}
      if((j.controller?.flights.length??0)!==j.reservedIDs.size)throw Error('flight mismatch');
      return {id:j.id,color:j.color,quota:j.quota,accepted:j.accepted,reserved:j.reservedIDs.size,phase:j.phase,slot:j.slot,exitBlocked:j.exitBlocked||0};
    });
    if(by.some((x,c)=>x.ground!==stock[c]||x.ground+x.flight+x.accepted!==initialColorCounts[c]||x.flight!==jobs.filter(j=>j.color===c).reduce((n,j)=>n+j.reserved,0)||x.accepted!==jobs.filter(j=>j.color===c).reduce((n,j)=>n+j.accepted,0)))throw Error('conservation');
    return {tick,stock:[...stock],free:yard.slots.filter(s=>!s).length,jobs,by,absorbed};
  },`);
 return s;
}
module.exports=transform;
if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}