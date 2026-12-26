'use strict';
// Rebuild production patch on the independent 0.2.3 observer and add read-only measurements.
// Usage: node exit-qa-observer.cjs <R9 independent JS> <out.js> [baseline]
const fs=require('fs'),p=require('path');
const [ref,out,variant]=process.argv.slice(2);
let s=require('./r9_capacity/apply-r10-trial.cjs')(fs.readFileSync(ref,'utf8'));
if(variant!=='baseline')s=require('./apply_exit_motion.cjs')(s);
if(variant==='through'||variant==='strict'){
 s=require('./apply_robot_transit.cjs')(s);
 if(variant==='strict')s=s.replace('const DEFAULT_ROBOT_PASS_THROUGH=true','const DEFAULT_ROBOT_PASS_THROUGH=false');
 // In the pass-through ruleset count true SAT intersections explicitly, but don't classify
 // them as forbidden contacts. Independent material/contact validation remains unchanged.
 if(variant==='through')s=s.replace('exitStats(){return {activeHits,firstActive,pair:pairT,','exitStats(){return {intentionalActiveOverlaps:activeHits,intentionalExitOverlaps:pairT,activeHits:0,firstActive,pair:0,');
}
const a='function leaveStage(j,dt){if(j.phase===\'gone\'){leavingBodies.delete(j);return;}';
if(s.split(a).length!==2)throw Error('observer entry');
s=s.replace(a,String.raw`const exitObservation={};
function leaveStage(j,dt){
  const was=[j.x,j.z,j.yaw],v=exitObservation[j.id]||=( {id:j.id,start:tick,distance:0,back:0,roadS:0,idleS:0,turnS:0,headingRotation:0,flips:0,lastGear:0,lastSpin:0,spinReversals:0} );
  doExitStep(j,dt);
  // Only count motion until the visible lane boundary (not ~45 units already offscreen).
  if(dt>0&&was[1]>driveTop()+.33){
    const dx=j.x-was[0],dz=j.z-was[1],d=Math.hypot(dx,dz),da=angleDelta(was[2],j.yaw);
    v.roadS+=dt;v.distance+=d;v.headingRotation+=Math.abs(da);
    if(d>.00001){const t=was[2]+da/2,dot=dx*Math.sin(t)+dz*Math.cos(t),g=dot<0?-1:1;
      if(g<0)v.back+=d;if(v.lastGear&&v.lastGear!==g)v.flips++;v.lastGear=g;
    }else if(Math.abs(da)>1e-5)v.turnS+=dt;else v.idleS+=dt;
    if(Math.abs(da)>.0001){const s=Math.sign(da);if(v.lastSpin&&v.lastSpin!==s)v.spinReversals++;v.lastSpin=s;}
  }
  if(j.phase==='gone')v.done=tick;
}
function doExitStep(j,dt){if(j.phase==='gone'){leavingBodies.delete(j);return;}`);
s+='\n';s=s.replace('const exitObservation={};','const exitObservation={};process.on("exit",()=>console.log("EXIT_METRICS",JSON.stringify(Object.values(exitObservation))));');
fs.writeFileSync(out,s);
