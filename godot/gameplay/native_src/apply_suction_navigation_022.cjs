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
