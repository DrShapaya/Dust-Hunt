// Dust Hunt 0.2.2 tested guarded material and navigation transforms.
// apply-suction.cjs SHA256 18b73d7d333b904a06806ff603a1c022c6eca4c021e5ac0c29cdb2810c49b596
function applySuction(s){const mode="C";
function r(a,b){if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,120));s=s.replace(a,b);}
if(mode==='B'||mode==='C'){
// In-take visibility is a two-segment route (body-to-mouth, mouth-to-grain),
// not the wide body-to-grain chord. Maintain a material-clear hose path and
// strict actual material ray to grain; never tunnel through foreign walls.
r('const pickLocalX=new Float64Array(total),pickLocalZ=new Float64Array(total);',`function nozzleAccess(vacuum,bx,bz,color){
  if(!materialRay(vacuum.mouthX,vacuum.mouthZ,bx,bz,color))return false;
  if(visible(vacuum.x,vacuum.z,bx,bz,color))return true;
  return materialRay(vacuum.x,vacuum.z,vacuum.mouthX,vacuum.mouthZ,color);
}
const pickLocalX=new Float64Array(total),pickLocalZ=new Float64Array(total);`);
r('if (pressure <= 0 || !visible(vacuum.x,vacuum.z,position[p],position[p+2],color)\n          || !materialRay(mouthX,mouthZ,position[p],position[p+2],color)) continue;', 'if (pressure <= 0 || !nozzleAccess(vacuum,position[p],position[p+2],color)) continue;');
// Working sense still uses original wide ray by default. If that ray fails,
// an actual current hose bend with a clear material corridor can reveal the target.
r('if (dx * dx + dz * dz > 9.0 || !visible(pose.x,pose.z,position[p],position[p+2],color)) continue;', 'if (dx * dx + dz * dz > 9.0 || !(visible(pose.x,pose.z,position[p],position[p+2],color)||nozzleAccess(pose,position[p],position[p+2],color))) continue;');
r('if(!visible(pose.x,pose.z,position[p],position[p+2],color))continue;', 'if(!(visible(pose.x,pose.z,position[p],position[p+2],color)||nozzleAccess(pose,position[p],position[p+2],color)))continue;');
// Keep the original edge shield when it is correct. If the mouth has already
// reached the exposed front, the body-relative line/nearer own grain must not
// suppress the intake core: use local nozzle-facing flow for actual mouth reach.
r('const shielding = smooth(1 - (edgeByColumn[column] - pickLocalZ[id] - 0.045) / 0.23);', `const bodyShield = smooth(1 - (edgeByColumn[column] - pickLocalZ[id] - 0.045) / 0.23);
        const floorLead = Math.max(0, vacuum.mouthY - position[p+1]) / pitchTan;
        // Bounded front lip of nozzle: the closest layer is lifted, not the
        // whole field behind it. Far layers still get the normal attenuation.
        const localFront=smooth(1-Math.abs(depth-floorLead)/.23)*smooth(1-Math.abs(across)/.38);
        const shielding=Math.max(bodyShield,localFront);`);
}
if(mode==='C'){
// candidate station is not a permanent line from eye: exact material can reach
// a directly reachable hose segment without requiring broad side sight from chassis.
r('const approachOpen=(ax,az,bx,bz)=>visible(ax,az,bx,bz,color);','const approachOpen=(ax,az,bx,bz)=>visible(ax,az,bx,bz,color)||materialRay(ax,az,bx,bz,color);');
}
return s;
}
// apply-delayed-station.cjs SHA256 fcbc63cac6791082118ed573ebefd0ccdbc0db090141e735f0ff27934c1efb0c
function delayStation(s){
function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b)}r('const approachOpen=(ax,az,bx,bz)=>visible(ax,az,bx,bz,color)||materialRay(ax,az,bx,bz,color);','let narrowAccess=false;\n  const approachOpen=(ax,az,bx,bz)=>visible(ax,az,bx,bz,color)||(narrowAccess&&materialRay(ax,az,bx,bz,color));');r('for (const permissive of [false, true]) {','for (let accessPass=0;accessPass<4;accessPass++) {\n    const permissive=(accessPass%2)===1;\n    if(accessPass===2){narrowAccess=true;sight.clear();coverage.clear();}');
return s;
}
// apply-adaptive-suction.cjs SHA256 c40e014b60fe0f181a57eb5f55cfed28eb873f59f82d489062b9c887211dbcdd
function adaptiveSuction(s){
function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b)}
// Keep familiar high-throughput fronts unchanged. Engage the new exact local
// hose path only after a short interval of working without a real absorption.
r('  let dry = 0;','  let dry = 0;\n  let localCaptureTick=0, accessRecoveryUntil=0;');
r('    get launched() { return launched; },','    get launched() { return launched; },\n    get accessRecovery(){return tick<accessRecoveryUntil;},');
r('    acceptGrain(x,z) {','    acceptGrain(x,z) {\n      localCaptureTick=tick;');
r('    workingTime += timeStep;\n    dry += timeStep;','    workingTime += timeStep;\n    dry += timeStep;\n    if(workingTime>.45&&tick-localCaptureTick>=54)accessRecoveryUntil=tick+135;');
r('||nozzleAccess(pose,position[p],position[p+2],color))) continue;','||(tick<accessRecoveryUntil&&nozzleAccess(pose,position[p],position[p+2],color)))) continue;');
r('||nozzleAccess(pose,position[p],position[p+2],color)))continue;','||(tick<accessRecoveryUntil&&nozzleAccess(pose,position[p],position[p+2],color))))continue;');
r('const shielding=Math.max(bodyShield,localFront);','const shielding=vehicle.accessRecovery?Math.max(bodyShield,localFront):bodyShield;');
r('if (pressure <= 0 || !nozzleAccess(vacuum,position[p],position[p+2],color)) continue;','if (pressure <= 0 || (vehicle.accessRecovery? !nozzleAccess(vacuum,position[p],position[p+2],color):(!visible(vacuum.x,vacuum.z,position[p],position[p+2],color)||!materialRay(mouthX,mouthZ,position[p],position[p+2],color)))) continue;');
return s;
}
// candidate-tail.cjs SHA256 4a2991b0d7fd4f0fc1dd8a9426a67cc8a3a5b5837905988d779e6f6e5fd2c5a0
function tailClear(s){
const r=(a,b)=>{if(s.split(a).length!==2)throw Error('guard: '+a);s=s.replace(a,b)};
// Soft clearance is only enabled on one controller after a failed strict route or a small residual. Egress remains strict.
r('  const cleanupLocal=!stencil||total<2000;','  let cleanupLocal=!stencil||total<2000;\n  let softClear=false, idleRetry=2, idleRevision=-1, softAtStock=-1;');
r('    get launched() { return launched; },','    get launched() { return launched; },\n    get softClear() { return softClear; },');
r('free[id] = density[id] || turnSamples.some','free[id] = density[id] > (driving?.softClear?4:0) || turnSamples.some');
r('  const sin = Math.sin(yaw);\n  const cos = Math.cos(yaw);\n  const width =','  const sin = Math.sin(yaw);\n  const cos = Math.cos(yaw);\n  const soft=!!driving?.softClear&&!exitingSelf;let contact=0,deep=0;\n  const width =');
r('        if (overlapsBody(x, z, sin, cos, position[p], position[p + 2], radius)) return true;',`        if (overlapsBody(x, z, sin, cos, position[p], position[p + 2], radius)) {
          if(!soft||++contact>8)return true;
          const across=Math.abs((position[p]-x)*cos-(position[p+2]-z)*sin), forward=Math.abs((position[p]-x)*sin+(position[p+2]-z)*cos);
          // Deep wheel footprint is restricted to up to four grains; shallower contacts may graze a boundary.
          if(across<rig.halfWidth*stage.robotScale-.03&&forward<rig.halfLength*stage.robotScale-.03&&++deep>3)return true;
        }`);
r("        park('route-collision');return;","        if(!softClear&&stock[color]<=128){softClear=true;softAtStock=stock[color];escapeBudget=2;alternateBudget=2;return;}\n        park('route-collision');return;");
r("          requestClearPassage();park('no-route-from-current-pose');return;","          if(!softClear&&stock[color]<=128){softClear=true;softAtStock=stock[color];escapeBudget=2;alternateBudget=2;return;}\n          requestClearPassage();park('no-route-from-current-pose');return;");
r('        else if(!station){requestClearPassage();park();return;}','        else if(!station){if(!softClear&&stock[color]<=128){softClear=true;softAtStock=stock[color];planIn=0;return;}requestClearPassage();park();return;}');

r('  function replan(escape = false) {','  function replan(escape = false) {\n    if(softClear&&stock[color]<softAtStock){softClear=false;if(blocked(pose.x,pose.z,pose.yaw,0,color))softClear=true;else softAtStock=-1;}');
return s;
}
// egress-soft.cjs SHA256 6b7a0a69c07ee39d1f3af20c5606cc6249228951bda56aa3c6c49b50ee6c62a5
function egressSoft(s){
const r=(a,b)=>{if(s.split(a).length!==2)throw Error('guard: '+a);s=s.replace(a,b)};
r('const soft=!!driving?.softClear&&!exitingSelf;let contact=0,deep=0;','const soft=exitingSelf?!!exitingSelf.softExit:!!driving?.softClear;let contact=0,deep=0;');
r('      if(finish<0){j.exitRoute=null;return;}','      if(finish<0){j.exitRoute=null;j.failedExitRoutes=(j.failedExitRoutes||0)+1;if(j.failedExitRoutes>=3)j.softExit=true;return;}\n      j.failedExitRoutes=0;');
return s;
}
// delayed-soft-adaptive.cjs SHA256 4e4a875a6ebfb4eed5df208ef5c36b766f49cd7eaa5cd7df4fb917a130a44b5a
function delaySoft(s){
const r=(a,b)=>{if(s.split(a).length!==2)throw Error('guard: '+a);s=s.replace(a,b)};
// A real capture, not a reversible lift, is the global progress clock.
r('const rig = sandVacuumRig;','let lastAcceptedGlobal=0;const rig = sandVacuumRig;');
r('    launch() { launched = true; },','    launch() { launched = true;lastAcceptedGlobal=tick; },');
r('    acceptGrain(x,z) {\n      localCaptureTick=tick;\n      if(!cleanupLocal)return;','    acceptGrain(x,z) {\n      localCaptureTick=tick;lastAcceptedGlobal=tick;\n      if(!cleanupLocal)return;');
r('let softClear=false, idleRetry=2, idleRevision=-1, softAtStock=-1;','let softClear=false, idleRetry=2, idleRevision=-1, softAtStock=-1;let softPending=null,softAttempt=null;');
r('get needsWake(){return pose.waiting && (stock[color]===0||trafficKey(controller)!==waitKey);}','get needsWake(){return pose.waiting && (stock[color]===0||trafficKey(controller)!==waitKey||softPending!==null); }');
r('  function park(reason=\'no-accessible-station\'){','  function scheduleSoft(){\n    if(softClear||stock[color]>128||stock[color]===0)return;const key=trafficKey(controller);\n    if(softAttempt!==key)softPending={key,due:tick+135};\n  }\n  function park(reason=\'no-accessible-station\'){');
r('if(!softClear&&stock[color]<=128){softClear=true;softAtStock=stock[color];escapeBudget=2;alternateBudget=2;return;}\n        park(\'route-collision\');return;',"scheduleSoft();\n        park('route-collision');return;");
r('if(!softClear&&stock[color]<=128){softClear=true;softAtStock=stock[color];escapeBudget=2;alternateBudget=2;return;}\n          requestClearPassage();park(\'no-route-from-current-pose\');return;',"scheduleSoft();\n          requestClearPassage();park('no-route-from-current-pose');return;");
r('else if(!station){if(!softClear&&stock[color]<=128){softClear=true;softAtStock=stock[color];planIn=0;return;}requestClearPassage();park();return;}','else if(!station){scheduleSoft();requestClearPassage();park();return;}');
r('      if(!controller.needsWake||tick<wakeAt)return;\n      pose.waiting=false;delete pose.waitReason;planIn=0;escapeBudget=3;localBudget=2;',`      if(!controller.needsWake||tick<wakeAt)return;
      if(softPending!==null){const key=trafficKey(controller);
        if(key!==softPending.key||stock[color]===0){softPending=null;}
        else if(tick<softPending.due||tick-lastAcceptedGlobal<225){return;}
        else{softAttempt=key;softClear=true;softAtStock=stock[color];softPending=null;}
      }
      pose.waiting=false;delete pose.waitReason;planIn=0;escapeBudget=3;localBudget=2;`);
// Egress may spend time waiting safely while others collect; only if the global capture clock is stale can it take the bounded escape.
r('if(j.failedExitRoutes>=3)j.softExit=true;','if(j.failedExitRoutes>=3&&tick-lastAcceptedGlobal>=225)j.softExit=true;');
return s;
}
// apply-stalemate-recovery.cjs SHA256 81013d089bab88cb40b9ae6026a00723fccf0e5d0a4ce0ca6867bbb3e5100251
function stalemateRecovery(s){
function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b)}
// A different physical planning policy is tried ONLY during a fully leased,
// no-absorption stalemate. At most two bounded retries per unchanged absorption
// count; never reset positions, stock or queue. Normal adaptive behavior remains.
r('let absorbed=0;','let absorbed=0;\n let recoverySerial=0,recoveryAbsorbed=-1,recoveryCount=0,recoveryUntil=-1;');
r('let narrowAccess=false;','let narrowAccess=tick<recoveryUntil;');
r('for (let accessPass=0;accessPass<4;accessPass++) {','for (let accessPass=(narrowAccess?2:0);accessPass<4;accessPass++) {');
r('get accessRecovery(){return tick<accessRecoveryUntil;}','get accessRecovery(){return tick<accessRecoveryUntil||tick<recoveryUntil;}');
r('tick<accessRecoveryUntil&&nozzleAccess(pose,position[p],position[p+2],color)))) continue;','(tick<accessRecoveryUntil||tick<recoveryUntil)&&nozzleAccess(pose,position[p],position[p+2],color)))) continue;');
r('tick<accessRecoveryUntil&&nozzleAccess(pose,position[p],position[p+2],color))))continue;','(tick<accessRecoveryUntil||tick<recoveryUntil)&&nozzleAccess(pose,position[p],position[p+2],color))))continue;');
r(".map(v=>[v.id,Math.round(v.pose.x*3),Math.round(v.pose.z*3),Math.round(v.pose.yaw*2)].join('/')).join(',');}",".map(v=>[v.id,Math.round(v.pose.x*3),Math.round(v.pose.z*3),Math.round(v.pose.yaw*2)].join('/')).join(',')+':recovery:'+recoverySerial;}");
r('function cleanStep() {','function cleanStep() {\n  if(recoveryAbsorbed!==absorbed){recoveryAbsorbed=absorbed;recoveryCount=0;}\n  if(yard.slots.every(Boolean)&&recoveryCount<2&&tick>=recoveryUntil&&tick-lastAcceptedGlobal>=270){recoveryCount++;recoverySerial++;recoveryUntil=tick+1080;}');
r('const hasWork=()=>settling||yard.hasWork()||','const hasWork=()=>settling||yard.hasWork()||(yard.slots.every(Boolean)&&(recoveryCount<2||tick<recoveryUntil))||');
return s;
}
// apply-overlap-tail.cjs SHA256 51be440f74277c53d30730f8fff147a6e64f4e9195b84091126b064bbbd8efd3
function overlapTail(s){
function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b)}
// A pair of physically overlapping tail grains can mask their centers despite
// an exposed outer surface. Permit the existing physical cap only on a proven
// overlap, and only on a nearly empty board. Never ignore an intervening disk.
r('if(!stencil||stock.reduce((n,v)=>n+v,0)>8||access.ray(bx,bz,bx,bz,color))return false;\n  let radius=0;\n  groundInCircle(bx,bz,1e-5,(id)=>{if(grain[id*3+1]===color)radius=grain[id*3];});\n  if(radius<=0)return false;','if(!stencil||stock.reduce((n,v)=>n+v,0)>8)return false;\n  const stale=!access.ray(bx,bz,bx,bz,color);let radius=0,overlap=false;\n  groundInCircle(bx,bz,1e-5,(id)=>{if(grain[id*3+1]===color)radius=grain[id*3];});\n  if(radius<=0)return false;\n  groundInCircle(bx,bz,radius+.08,(id)=>{if(grain[id*3+1]===color)return;const p=id*4;if(Math.hypot(position[p]-bx,position[p+2]-bz)<(radius+grain[id*3])*.5)overlap=true;});\n  if(!stale&&!overlap)return false;');
r('const k=Math.max(0,1-radius*.85/len);bx=ax+dx*k;bz=az+dz*k;','const k=Math.max(0,1-radius*(overlap?1.02:.85)/len);bx=ax+dx*k;bz=az+dz*k;');
return s;
}
// exit-rearm.cjs SHA256 279f8af49158f5bebbb3730c61d9c2d1c78e1a8764a1bef24d8dc586919bed52
function rearmExit(s){
const a='if(j.failedExitRoutes>=3&&tick-lastAcceptedGlobal>=225)j.softExit=true;return;}';if(s.split(a).length!==2)throw Error('guard');s=s.replace(a,'if(j.failedExitRoutes>=3&&tick-lastAcceptedGlobal>=225)j.softExit=true;if(absorbed===total&&j.failedExitRoutes>=3)j.exitBlocked=.43;return;}');
return s;
}
module.exports=s=>rearmExit(overlapTail(stalemateRecovery(delaySoft(egressSoft(tailClear(adaptiveSuction(delayStation(applySuction(s)))))))));

// BASE-OPT: exact optimization only; isolated 90+10 paired QA confirmed.
const previousApply022=module.exports;
function applyBaseOpt(s){
 // FINAL4 only. No coordinator or other behavioral changes.
 const a='  const free = new Int8Array(boardSize);\n  function isFree(id) {';
 const b=`  const free = new Int8Array(boardSize);
  // Exact empty-space proof for all yaw samples. The circumscribed
  // AABB contains every original blocked() search rectangle; if every
  // spatial bucket is empty and no body passes its existing broad
  // overlap cutoff, all turn samples necessarily return false.
  const turnMargin=.017,turnExtent=Math.hypot(rig.halfWidth*stage.robotScale,rig.halfLength*stage.robotScale)+groundPadding+turnMargin+1e-8;
  function emptyTurnSpace(x,z){
    if(!insideDriveArea(x,z))return false;
    const limit=1.75+turnMargin;
    for(const j of leavingBodies)if(j!==exitingSelf&&Math.hypot(j.x-x,j.z-z)<=limit)return false;
    for(const other of vehicles)if(other!==driving){const p=other.pose;if(Math.hypot(p.x-x,p.z-z)<=limit)return false;}
    const r=Math.min(cellCountX-1,cellX(x+turnExtent)),bottom=Math.min(cellCountZ-1,cellZ(z+turnExtent)),left=Math.max(0,cellX(x-turnExtent));
    for(let row=Math.max(0,cellZ(z-turnExtent));row<=bottom;row++)for(let col=left;col<=r;col++)
      if(restingHeads[row*cellCountX+col]!==-1)return false;
    return true;
  }
  function isFree(id) {`;
 if(s.split(a).length!==2)throw Error('isFree anchor');s=s.replace(a,b);
 const c='density[id] > (driving?.softClear?4:0) || turnSamples.some(yaw => blocked(x, z, yaw, 0.017, color)) ? -1 : 1;';
 if(s.split(c).length!==2)throw Error('turn anchor');
 s=s.replace(c,'density[id] > (driving?.softClear?4:0) || (!emptyTurnSpace(x,z)&&turnSamples.some(yaw => blocked(x,z,yaw,turnMargin,color))) ? -1 : 1;');
 return s;
};
module.exports=s=>applyBaseOpt(previousApply022(s));

// R6D: same existing reserve gate for recursive lookahead and actual dispatch.
const previousBaseOpt=module.exports;
function applyGateConsistency(s){
 const r=(a,b)=>{if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,120));s=s.replace(a,b);};
 // Generic consistency correction: symbolic future dispatch must respect
 // the exact SAME pre-existing per-art reserve constraint as actual taps.
 // No level data, masks, rack ordering or physics changes.
 r('   function hasRoute(started,done){',`   function reserveAllows(running,done,next,used=bits(running)){
     if(stencil.criticalGate===undefined)return true;
     let needed=0;
     for(const gate of [].concat(stencil.criticalGate))for(let c=gate;c>=0;c-=3){const bit=1<<c;if(!((running|done)&bit))needed|=bit;}
     return !(needed&&used+bits(needed)>=yard.slots.length&&!(needed&next));
   }
   function hasRoute(started,done){`);
 r('if(!((started|done)&bit)&&(c<3||((started|done)&(1<<(c-3))))&&hasRoute(started|bit,done))','if(!((started|done)&bit)&&(c<3||((started|done)&(1<<(c-3))))&&reserveAllows(started&~done,done,bit)&&hasRoute(started|bit,done))');
 r(`     if(stencil.criticalGate!==undefined){
       let needed=0;
       for(const gate of [].concat(stencil.criticalGate))for(let c=gate;c>=0;c-=3){const bit=1<<c;if(!((running|finished)&bit))needed|=bit;}
       if(needed && used+bits(needed)>=yard.slots.length && !(needed&next))return "enclosed";
     }`,`     if(!reserveAllows(running,finished,next,used))return "enclosed";`);
 return s;
};
module.exports=s=>applyGateConsistency(previousBaseOpt(s));

// R7: strict subcell/cluster plus exact per-tick ground memo.
const previousApplyR6D=module.exports;
function applyR7B(s){const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('refine anchor '+a);s=s.replace(a,b);};rep('let lastAcceptedGlobal=0;', 'let r7QuotaTick=-1,r7Quota=0;let lastAcceptedGlobal=0;');rep('let station = null;', 'let station = null;let terminal=null,refineKey=null,refineJob=null;');rep("  function park(reason='no-accessible-station'){", "function startPassiveTerminal(reason){\n if(refineJob||!stencil||stock[color]<1||stock[color]>16||flights.length||!yard.slots.every(Boolean)||tick-lastAcceptedGlobal<270)return;\n const key=trafficKey(controller);if(key===refineKey)return;refineKey=key;\n const capture=p=>[p,p.x,p.z,p.yaw],near=(p)=>Math.hypot(p.x-pose.x,p.z-pose.z)<4.8;\n const job={key,reason,origin:capture(pose),peers:vehicles.filter(v=>v!==controller&&near(v.pose)).map(v=>capture(v.pose)),exits:[...leavingBodies].filter(near).map(capture)};\n job.gen=refineSteps(job);refineJob=job;\n}\nfunction advanceRefine(){\n if(!refineJob)return false;const j=refineJob;\n const moved=([p,x,z,yaw])=>Math.hypot(p.x-x,p.z-z)>.002||Math.abs(angleDelta(p.yaw,yaw))>.003;\n const key=trafficKey(controller),wake=controller.needsWake&&tick>=wakeAt&&(!softPending||key!==softPending.key||stock[color]===0||(tick>=softPending.due&&tick-lastAcceptedGlobal>=225));\n if(!pose.waiting||wake||key!==j.key||tick-lastAcceptedGlobal<270||stock[color]===0||!yard.slots.every(Boolean)||moved(j.origin)||j.peers.some(moved)||j.exits.some(moved)||j.sand?.some(([g,x,z])=>status[g/4]!==0||Math.hypot(position[g]-x,position[g+2]-z)>.001)){\n  refineJob=null;return false;}\n if(r7QuotaTick!==tick){r7QuotaTick=tick;r7Quota=48;}const old=softClear;softClear=false;\n while(r7Quota>0){r7Quota--;const st=j.gen.next();if(!st.done)continue;refineJob=null;if(!st.value)softClear=old;return true;}softClear=old;return true;\n}\nfunction* refineSteps(job){\n \n const ps=[];let cx=0,cz=0;for(let i=0;i<count;i++)if(status[i]===0&&grain[i*3+1]===color){const p=i*4;ps.push(p);cx+=position[p];cz+=position[p+2];}\n if(ps.length!==stock[color]||!ps.length){return false;}job.sand=ps.map(g=>[g,position[g],position[g+2]]);cx/=ps.length;cz/=ps.length;\n if(ps.some(p=>Math.hypot(position[p]-cx,position[p+2]-cz)>.34)||blocked(pose.x,pose.z,pose.yaw,.008,color)){return false;}\n const samples=[], ss=stage.robotScale,hy=(rig.mouthHeight-.008)*ss;\n const tor=function*(x,z,a,b){const d=angleDelta(a,b),n=Math.max(1,Math.ceil(Math.abs(d)/.045));for(let j=1;j<=n;j++){if(!(j%4))yield;if(blocked(x,z,a+d*j/n,.008,color))return false;}return true;};\n for(let a=0;a<64;a++){if(!(a%4))yield;const dir=a*Math.PI/32,si=Math.sin(dir),co=Math.cos(dir);\n for(const rad of [.9,1,1.10,1.2,1.32,1.44,1.56,1.7]){const x=cx-rad*si,z=cz-rad*co,dx=x-pose.x,dz=z-pose.z,d=Math.hypot(dx,dz);if(d>2.65)continue;\n const heading=d>.005?Math.atan2(dx,dz):pose.yaw;const rota=Math.abs(angleDelta(pose.yaw,heading));\n for(const yawOff of [0,.16,-.16,.32,-.32]){const yaw=dir+yawOff;\n const routeCost=d+.24*(rota+Math.abs(angleDelta(heading,yaw)));\n \n samples.push({x,z,dir,si,co,rad,yaw,d,heading,routeCost});}}}\n samples.sort((a,b)=>a.routeCost-b.routeCost);\n let best=null,legal=0;const rout=new Map();\n for(const p of samples){const{x,z,dir,si,co,rad,yaw,d,heading,routeCost}=p;\n if(best&&routeCost>=best.cost)break;yield;if(blocked(x,z,yaw,.013,color))continue;\n const rk=x+':'+z;let clear=rout.get(rk);if(clear===undefined){clear=yield* tor(pose.x,pose.z,pose.yaw,heading);\n const n=Math.max(1,Math.ceil(d/.035));if(clear){\n for(let j=1;j<=n;j++){if(!(j%4))yield;if(blocked(pose.x+(x-pose.x)*j/n,pose.z+(z-pose.z)*j/n,heading,.012,color)){clear=false;break;}}}rout.set(rk,clear);}if(!clear||!(yield* tor(x,z,heading,yaw)))continue;\n legal++;\n for(const off of [0,.12,-.12,.24,-.24,.34,-.34])for(const forward of [-.24,-.12,0,.12,.24]){\n yield;const mx=cx+si*forward+co*off,mz=cz+co*forward-si*off,arm=Math.atan2(mx-x,mz-z),headAngle=angleDelta(yaw,arm),headReach=Math.hypot(mx-x,mz-z)/ss;\n if(Math.abs(headAngle)>1.17||headReach<.81||headReach>rig.reachMax)continue;\n if(!visible(x,z,mx,mz,color)||!ps.every(g=>materialRay(mx,mz,position[g],position[g+2],color)))continue;\n for(const swivel of [0,.28,-.28,.54,-.54]){const ha=arm+swivel,hs=Math.sin(ha),hc=Math.cos(ha);let min=Infinity;\n for(const g of ps){const xx=position[g]-mx,zz=position[g+2]-mz,l=(hy-position[g+1])/Math.tan(rig.mouthPitch),ac=xx*hc-zz*hs,dep=xx*hs+zz*hc;\n const power=1.18*smooth(1-Math.hypot(ac/.58,(dep-l)/.54));min=Math.min(min,power);}\n if(min<.48)continue;const cost=routeCost+.22*(1.18-min)+.025*Math.abs(swivel);if(!best||cost<best.cost)best={x,z,yaw,heading,headAngle,headReach,swivel,cost,min};\n }}}\n if(!best)return false;\n const b=best;\n const len=Math.hypot(b.x-pose.x,b.z-pose.z),n=Math.max(1,Math.ceil(len/.035));if(!(yield* tor(pose.x,pose.z,pose.yaw,b.heading))||!(yield* tor(b.x,b.z,b.heading,b.yaw)))return false;\n for(let j=0;j<=n;j++){if(!(j%4))yield;if(blocked(pose.x+(b.x-pose.x)*j/n,pose.z+(b.z-pose.z)*j/n,b.heading,.012,color))return false;}\n const aa=b.yaw+b.headAngle,mx=b.x+Math.sin(aa)*b.headReach*ss,mz=b.z+Math.cos(aa)*b.headReach*ss;if(blocked(b.x,b.z,b.yaw,.013,color)||!visible(b.x,b.z,mx,mz,color)||!ps.every(g=>status[g/4]===0&&materialRay(mx,mz,position[g],position[g+2],color)))return false;\n terminal={...b,birth:tick,age:0,n:stock[color]};pose.waiting=false;delete pose.waitReason;working=false;station=null;retreat=0;speed=steer=0;recoverySpeed=0;recovery.splice(0,recovery.length,{x:pose.x,z:pose.z,yaw:b.heading},{x:b.x,z:b.z,yaw:b.heading},{x:b.x,z:b.z,yaw:b.yaw});pose.flow=0;return true;\n}\nfunction tickTerminal(){\n if(!terminal)return false;\n if(!stock[color]){terminal=null;return false;}\n if(recovery.length){retrace();pose.flow=0;updateMouth();return true;}\n const b=terminal;\n if(Math.hypot(pose.x-b.x,pose.z-b.z)>.02||Math.abs(angleDelta(pose.yaw,b.yaw))>.03||b.age++>220){terminal=null;working=false;station=null;planIn=0;pose.flow=0;return false;}\n goal.headAngle=b.headAngle;goal.headReach=b.headReach;goal.swivel=b.swivel;goal.height=rig.mouthHeight-.008;\n for(const [joint,stiffness,damping,maximum] of joints){servo[joint]=clamp(servo[joint]+(stiffness*(goal[joint]-pose[joint])-damping*servo[joint])*timeStep,-maximum,maximum);pose[joint]+=servo[joint]*timeStep;}\n updateMouth();if(tick-localCaptureTick>=54)accessRecoveryUntil=tick+135;\n pose.flow=Math.min(1,pose.flow+4*timeStep);pickupCredit=Math.min(8,pickupCredit+710*timeStep);return true;\n}"+"\n  function park(reason='no-accessible-station'){parkRaw(reason);startPassiveTerminal(reason);}\n  function parkRaw(reason){");rep('if(pose.waiting){\n      if(!controller.needsWake', 'if(advanceRefine())return;\n    if(pose.waiting){\n      if(!controller.needsWake');rep('get needsWake(){','get pendingTerminalSearch(){return !!refineJob;},get needsWake(){');rep('vehicles.some(v=>v.flights.length||v.needsWake)','vehicles.some(v=>v.flights.length||v.needsWake||v.pendingTerminalSearch)');rep('const suction=(working&&','if(tickTerminal())return;const suction=(working&&');return s;};

function applyR7C(s){
 const r=(a,b)=>{if(s.split(a).length!==2)throw Error('C anchor '+a.slice(0,120));s=s.replace(a,b);};
 // Same original failed flood; never rerun chooseStation to populate a
 // different graph. Retain the immutable snapshot only on failure.
 r('if(!queue.length)return { trapped:true };','if(!queue.length){driving?.saveRefineGrid?.(pose,queue,predecessor,distance);return { trapped:true };}');
 r('if (!best) return null;\n  const raw = [];','if (!best){driving?.saveRefineGrid?.(pose,queue,predecessor,distance);return null;}\n  const raw = [];');
 r('let station = null;let terminal=null,refineKey=null,refineJob=null;','let station = null;let terminal=null,refineKey=null,refineJob=null,clusterKey=null,failedGrid=null;');
 r('get pendingTerminalSearch(){return !!refineJob;},','saveRefineGrid(origin,queue,predecessor,distance){if(stencil&&stock[color]>0&&stock[color]<=256&&yard.slots.every(Boolean))failedGrid={key:trafficKey(controller),x:origin.x,z:origin.z,yaw:origin.yaw,queue,predecessor,distance};},\n    get pendingTerminalSearch(){return !!refineJob||clusterReady();},');
 r('function startPassiveTerminal(reason){','function allParkedForCluster(){return vehicles.filter(v=>v.launched&&!v.finished).every(v=>v.pose.waiting&&!v.flights.length);}\nfunction clusterReady(){\n if(refineJob||!stencil||stock[color]<1||stock[color]>256||flights.length||!yard.slots.every(Boolean)||tick-lastAcceptedGlobal<270||!pose.waiting||!allParkedForCluster()||manual.active||manual.flights.length||paintQueue.length)return false;\n const key=trafficKey(controller),g=failedGrid;if(stock[color]<=16&&refineKey!==key)return false;if(key===clusterKey||!g||g.key!==key||Math.hypot(g.x-pose.x,g.z-pose.z)>.002||Math.abs(angleDelta(g.yaw,pose.yaw))>.003)return false;\n return true;\n}\nfunction startClusterTerminal(reason){if(!clusterReady())return false;const key=trafficKey(controller),g=failedGrid;\n clusterKey=key;const capture=p=>[p,p.x,p.z,p.yaw];const job={key,reason,origin:capture(pose),peers:vehicles.filter(v=>v!==controller).map(v=>capture(v.pose)),exits:[...leavingBodies].map(capture),cluster:true,grid:g};job.gen=clusterSteps(job);refineJob=job;return true;\n}\nfunction startPassiveTerminal(reason){');
 r('if(!st.done)continue;refineJob=null;if(!st.value)softClear=old;return true;','if(!st.done)continue;refineJob=null;if(!st.value){softClear=old;if(!j.cluster)startClusterTerminal(j.reason);}return true;');
 r('if(advanceRefine())return;\n    if(pose.waiting){','if(clusterReady())startClusterTerminal(pose.waitReason);\n    if(advanceRefine())return;\n    if(pose.waiting){');
 const cluster=`
function* clusterSteps(job){
 // Work only with actual present grains and already computed reachable grid.
 // Candidate grains are grouped by fine material cells; every committed
 // head position must witness a multi-grain group under existing rays/power.
 const ps=[],centers=new Map(),ss=stage.robotScale,hy=(rig.mouthHeight-.008)*ss;
 for(let id=0;id<count;id++){if(!(id%256))yield;if(status[id]!==0||grain[id*3+1]!==color)continue;
  const g=id*4,x=position[g],z=position[g+2];ps.push(g);const key=Math.round(x/.14)+':'+Math.round(z/.14);
  if(!centers.has(key))centers.set(key,{g,x,z});
 }
 if(ps.length!==stock[color]||!ps.length||ps.length>256)return false;
 job.sand=ps.map(g=>[g,position[g],position[g+2]]);
 const {predecessor:pred,distance:dist}=job.grid;
 const inReach=(x,z)=>{const a=[];for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const n=boardNode(x+dx*boardStep,z+dz*boardStep);if(n>=0&&pred[n]!==-2&&!a.includes(n)&&Math.hypot(nx[n]-x,nz[n]-z)<.75)a.push(n);}a.sort((u,v)=>dist[u]+Math.hypot(nx[u]-x,nz[u]-z)-dist[v]-Math.hypot(nx[v]-x,nz[v]-z));return a;};
 const tor=function*(x,z,a,b){const d=angleDelta(a,b),n=Math.max(1,Math.ceil(Math.abs(d)/.045));for(let j=1;j<=n;j++){if(!(j%4))yield;if(blocked(x,z,a+d*j/n,.008,color))return false;}return true;};
 const seg=function*(ax,az,bx,bz){const d=Math.hypot(ax-bx,az-bz),h=Math.atan2(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.035));for(let j=1;j<=n;j++){if(!(j%4))yield;if(blocked(ax+(bx-ax)*j/n,az+(bz-az)*j/n,h,.008,color))return null;}return h;};
 // Cheap component-local upper bounds before expensive orientation/ray
 // tests. Retain distinct actual reachable positions, rather than a full
 // board census or duplicated flood. Fine samples include non-grid centers.
 const candidates=new Map();
 for(const target of centers.values()){
  let density=0;for(const g of ps)if(Math.hypot(position[g]-target.x,position[g+2]-target.z)<.55)density++;
  for(let k=0;k<32;k++){
   yield;const a=k*Math.PI/16,si=Math.sin(a),co=Math.cos(a);
   for(const radius of [.9,1.05,1.2,1.35,1.5,1.65,1.8,1.95]){
    const x=target.x-si*radius,z=target.z-co*radius,near=inReach(x,z),direct=Math.hypot(x-pose.x,z-pose.z)<=2.65;
    if(!near.length&&!direct)continue;
    const journey=Math.min(direct?Math.hypot(x-pose.x,z-pose.z):Infinity,near.length?dist[near[0]]+Math.hypot(nx[near[0]]-x,nz[near[0]]-z):Infinity);
    if(journey>19)continue;
    const estimate=density/(1+.14*journey),key=Math.round(x/.09)+':'+Math.round(z/.09)+':'+Math.round(a/.28);
    const old=candidates.get(key);if(!old||estimate>old.estimate)candidates.set(key,{x,z,a,si,co,target,near,direct,journey,estimate});
   }
  }
 }
 yield;const sorted=[...candidates.values()].sort((a,b)=>b.estimate-a.estimate||a.journey-b.journey),shortlist=[];
 // Bound long idle work. Examine only distinct body/approach neighborhoods;
 // directly verify group rays and route for each promising terminal.
 let scanned=0;for(const c of sorted){if(!(scanned++%16))yield;if(shortlist.every(a=>Math.hypot(a.x-c.x,a.z-c.z)>.16||Math.abs(angleDelta(a.a,c.a))>.40))shortlist.push(c);if(shortlist.length>=120)break;}
 let best=null,considered=0;
 function* checkedMoves(c,yaw){
  const anchors=c.direct?[-1,...c.near]:c.near;
  for(const n of anchors.slice(0,6)){
   const raw=[];for(let i=n;i>=0;i=pred[i])raw.push({x:nx[i],z:nz[i]});raw.reverse();raw.push({x:c.x,z:c.z});let x=pose.x,z=pose.z,a=pose.yaw,len=0,ok=true;const moves=[];
   for(let i=0;i<raw.length;){let found=false;for(let e=raw.length-1;e>=i;e--){const q=raw[e],h=yield* seg(x,z,q.x,q.z);if(h===null||!(yield* tor(x,z,a,h)))continue;if(e===raw.length-1&&!(yield* tor(q.x,q.z,h,yaw)))continue;
    moves.push({x,z,yaw:h},{x:q.x,z:q.z,yaw:h});len+=Math.hypot(q.x-x,q.z-z);x=q.x;z=q.z;a=h;i=e+1;found=true;break;}
    if(!found){ok=false;break;}}
   if(ok&&moves.length){moves.push({x:c.x,z:c.z,yaw});return {moves,len};}
  }return null;
 }
 for(const c of shortlist){
  if(considered++>=120)break;
  // Try fixed mouth configurations at material representatives in the
  // same local component. Favor exact full group over mere path distance.
  const{target,x,z,a,si,co}=c;let aim=null;
  for(const lateral of [0,.12,-.12,.24,-.24])for(const forward of [-.24,-.12,0,.12]){
   yield;const mx=target.x+si*forward+co*lateral,mz=target.z+co*forward-si*lateral,arm=Math.atan2(mx-x,mz-z),headReach=Math.hypot(mx-x,mz-z)/ss;
   if(headReach<.81||headReach>rig.reachMax||!visible(x,z,mx,mz,color))continue;
   const rays=[];let n=0;
   for(const g of ps){if(Math.hypot(position[g]-mx,position[g+2]-mz)>.8)continue;if(!(n++%4))yield;if(materialRay(mx,mz,position[g],position[g+2],color))rays.push(g);}
   if(!rays.length)continue;
   for(const swivel of [0,.28,-.28,.54,-.54]){
    yield;const h=arm+swivel,hs=Math.sin(h),hc=Math.cos(h),group=[];let power=0;
    for(const g of rays){const xx=position[g]-mx,zz=position[g+2]-mz,l=(hy-position[g+1])/Math.tan(rig.mouthPitch),ac=xx*hc-zz*hs,dep=xx*hs+zz*hc;
     const pp=1.18*smooth(1-Math.hypot(ac/.58,(dep-l)/.54));if(pp>=.48){group.push(g);power+=pp;}}
    if(group.length&&(!aim||group.length>aim.group.length||group.length===aim.group.length&&power>aim.power))aim={mx,mz,arm,headReach,swivel,group,power};
   }
  }
  if(!aim)continue;
  const estimate=aim.group.length/(1+.14*c.journey);
  if(best&&estimate<best.rank*.88)continue;
  for(const off of [0,.32,-.32,.64,-.64]){
   yield;const yaw=a+off,headAngle=angleDelta(yaw,aim.arm);if(Math.abs(headAngle)>1.17||blocked(x,z,yaw,.013,color))continue;
   const route=yield* checkedMoves(c,yaw);if(!route)continue;
   const rank=aim.group.length/(1+.14*route.len+.08*Math.abs(angleDelta(pose.yaw,yaw)));
   if(!best||rank>best.rank)best={x,z,yaw,headAngle,headReach:aim.headReach,swivel:aim.swivel,group:aim.group,mx:aim.mx,mz:aim.mz,rank,...route};
  }
  if(best&&considered>=32&&best.group.length>=Math.min(32,ps.length))break;
 }
 if(!best)return false;
 // Revalidate complete physical route and fixed group against current state.
 const b=best;let x=pose.x,z=pose.z,yaw=pose.yaw;
 for(const q of b.moves){
  if(Math.hypot(q.x-x,q.z-z)>.001){if((yield* seg(x,z,q.x,q.z))===null)return false;}else if(!(yield* tor(x,z,yaw,q.yaw)))return false;
  x=q.x;z=q.z;yaw=q.yaw;
 }
 if(blocked(b.x,b.z,b.yaw,.013,color)||!visible(b.x,b.z,b.mx,b.mz,color))return false;
 for(const g of b.group){yield;if(status[g/4]!==0||!materialRay(b.mx,b.mz,position[g],position[g+2],color))return false;}
 terminal={...b,birth:tick,age:0,n:stock[color]};pose.waiting=false;delete pose.waitReason;working=false;station=null;retreat=0;speed=steer=0;recoverySpeed=0;recovery.splice(0,recovery.length,...b.moves);pose.flow=0;
 return true;
}
`;
 r('if(!pose.waiting||wake||key!==j.key','if(j.cluster&&(!allParkedForCluster()||manual.active||manual.flights.length||paintQueue.length)||!pose.waiting||wake||key!==j.key');
 r('function tickTerminal(){',cluster+'\nfunction tickTerminal(){');
 return s;
}


function applyR7COpt(s){
 const r=(a,b)=>{if(s.split(a).length!==2)throw Error('memo anchor '+a.slice(0,120));s=s.replace(a,b);};
 // The existing blocked() ground footprint is independent of robot/color.
 // Only soft/hard rule differs. Factor the exact same ground loop so that
 // the OR over the existing six turn samples can be memoized by exact node,
 // soft flag, and a conservatively invalidated physical-world epoch.
 r('  const sin = Math.sin(yaw);\n  const cos = Math.cos(yaw);\n  const soft=exitingSelf?!!exitingSelf.softExit:!!driving?.softClear;let contact=0,deep=0;',
 `  return groundBlocked(x,z,yaw,margin,exitingSelf?!!exitingSelf.softExit:!!driving?.softClear);
}
function groundBlocked(x,z,yaw,margin,soft){
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  let contact=0,deep=0;`);
 r('const turnSamples = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, Math.PI * 2 / 3, Math.PI * 5 / 6];',`const turnSamples = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, Math.PI * 2 / 3, Math.PI * 5 / 6];
 const hardTurnGround=new Int8Array(boardSize),softTurnGround=new Int8Array(boardSize);
 let turnEpoch=0,turnMemoEpoch=-1,turnMemoRev=-1,turnOccupancy=null,turnOccupancyValid=false;
 // Occupancy prefix is ONLY the old circumscribed empty-bucket proof:
 // it counts every nonempty restingHeads cell including conservative stale
 // entries. Actual material footprint still uses the original exact loop.
 function turnGroundFree(id,x,z,soft,margin,extent){
   if(turnMemoEpoch!==turnEpoch||turnMemoRev!==materialRevision){
     turnMemoEpoch=turnEpoch;turnMemoRev=materialRevision;
     hardTurnGround.fill(0);softTurnGround.fill(0);turnOccupancyValid=false;
   }
   const memo=soft?softTurnGround:hardTurnGround;
   if(memo[id])return memo[id]===1;
   // Hard-free means no contact at any sample, hence soft-free;
   // soft-blocked necessarily means hard-blocked. Never the converse.
   if(soft&&hardTurnGround[id]===1){memo[id]=1;return true;}
   if(!soft&&softTurnGround[id]===-1){memo[id]=-1;return false;}
   if(!turnOccupancyValid){
     const stride=cellCountX+1;if(!turnOccupancy)turnOccupancy=new Uint32Array(stride*(cellCountZ+1));turnOccupancyValid=true;
     for(let row=0;row<cellCountZ;row++){let n=0;for(let col=0;col<cellCountX;col++){
       n+=restingHeads[row*cellCountX+col]!==-1?1:0;
       turnOccupancy[(row+1)*stride+col+1]=turnOccupancy[row*stride+col+1]+n;
     }}
   }
   const stride=cellCountX+1,left=Math.max(0,cellX(x-extent)),top=Math.max(0,cellZ(z-extent)),right=Math.min(cellCountX-1,cellX(x+extent)),bottom=Math.min(cellCountZ-1,cellZ(z+extent));
   const empty=right<left||bottom<top||turnOccupancy[(bottom+1)*stride+right+1]-turnOccupancy[top*stride+right+1]-turnOccupancy[(bottom+1)*stride+left]+turnOccupancy[top*stride+left]===0;
   const good=empty||!turnSamples.some(yaw=>groundBlocked(x,z,yaw,margin,soft));
   memo[id]=good?1:-1;return good;
 }`);
 const a=`  function emptyTurnSpace(x,z){
    if(!insideDriveArea(x,z))return false;
    const limit=1.75+turnMargin;
    for(const j of leavingBodies)if(j!==exitingSelf&&Math.hypot(j.x-x,j.z-z)<=limit)return false;
    for(const other of vehicles)if(other!==driving){const p=other.pose;if(Math.hypot(p.x-x,p.z-z)<=limit)return false;}
    const r=Math.min(cellCountX-1,cellX(x+turnExtent)),bottom=Math.min(cellCountZ-1,cellZ(z+turnExtent)),left=Math.max(0,cellX(x-turnExtent));
    for(let row=Math.max(0,cellZ(z-turnExtent));row<=bottom;row++)for(let col=left;col<=r;col++)
      if(restingHeads[row*cellCountX+col]!==-1)return false;
    return true;
  }
  function isFree(id) {
    if (id < 0) return false;
    if (!free[id]) {
      const x = nx[id], z = nz[id];
      free[id] = density[id] > (driving?.softClear?4:0) || (!emptyTurnSpace(x,z)&&turnSamples.some(yaw => blocked(x,z,yaw,turnMargin,color))) ? -1 : 1;
    }
    return free[id] === 1;
  }`;
 const b=`  function clearTurnBodies(x,z){
    // Identical broad cutoff and SAT checks from blocked(). The chassis
    // exclusion is current controller-specific, never shared or memoized.
    const limit=1.75+turnMargin;
    for(const j of leavingBodies)if(j!==exitingSelf&&Math.hypot(j.x-x,j.z-z)<=limit&&turnSamples.some(yaw=>vehicleOverlap(x,z,yaw,j,turnMargin)))return false;
    for(const other of vehicles)if(other!==driving){const p=other.pose;if(Math.hypot(p.x-x,p.z-z)<=limit&&turnSamples.some(yaw=>vehicleOverlap(x,z,yaw,p,turnMargin)))return false;}
    return true;
  }
  function isFree(id) {
    if (id < 0) return false;
    if (!free[id]) {
      const x = nx[id], z = nz[id],soft=exitingSelf?!!exitingSelf.softExit:!!driving?.softClear;
      free[id] = density[id] > (driving?.softClear?4:0) || !insideDriveArea(x,z) || !turnGroundFree(id,x,z,soft,turnMargin,turnExtent) || !clearTurnBodies(x,z) ? -1 : 1;
    }
    return free[id] === 1;
  }`;
 r(a,b);
 // No reuse across a physical tick, manual cursor/paint phase, any active
 // pickup invocation (even if it turns out not to move a grain), or a
 // materialRevision change on lift/relanding. Flying status!=0 is excluded
 // by original exact ground loop. All body queries always use live poses.
 r('function cleanStep() {','function cleanStep() {\n  turnEpoch++;');
 r('    if (vehicle.remaining > 0 && vehicle.pose.flow > 0) pickUp(vehicle);','    if (vehicle.remaining > 0 && vehicle.pose.flow > 0) {turnEpoch++;pickUp(vehicle);}');
 return s;
}


module.exports=s=>applyR7COpt(applyR7C(applyR7B(previousApplyR6D(s))));

// R9 isolated opt-in capacity maps ONLY.
const previousCopt=module.exports;
const capacityDemo=require("./r9_capacity/apply-r9-scalable-final.cjs");
const gateTrial=require("./r9_capacity/apply-r10-trial.cjs");
const r11Campaign=require("./apply_capacity_campaign_r11.cjs");
// R11 integration: author campaign; install shared nozzle truth before targeting.
const r11Suction=require("./r11_suction_access.cjs"),r11Target=require("./r11_target.cjs");
module.exports=s=>r11Target(r11Suction(r11Campaign.transform(gateTrial(capacityDemo(previousCopt(s))))));
