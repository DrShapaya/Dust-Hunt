'use strict';
// Post-pack transform: R11 target *selection* only, not the capture or exit model.
module.exports=function r11Target(s){
  function one(a,b){if(s.split(a).length!==2)throw Error('R11 target anchor '+a.slice(0,90));s=s.replace(a,()=>b);}
  one('function chooseStation(pose, color, avoided, preferred=null) {', `// Predict a reachable nozzle at a hypothetical station using the same physical aperture
// as the collector. No teleportation, sand mutation, ownership or change to pickup thresholds.
function r11ProjectedIntake(x,z,yaw,id,color,headAngle=null,headReach=null,swivel=0,height=rig.mouthHeight-.008){
 if(id<0||status[id]!==0||grain[id*3+1]!==color)return false;
 const p=id*4,gx=position[p],gz=position[p+2],gy=position[p+1],dx=gx-x,dz=gz-z,r=Math.hypot(dx,dz),ss=stage.robotScale;
 const mouthY=height*ss,lift=Math.max(0,(mouthY-gy)/Math.tan(rig.mouthPitch));
 if(headAngle===null)headAngle=angleDelta(yaw,Math.atan2(dx,dz));
 if(Math.abs(headAngle)>1.17+1e-6)return false;
 if(headReach===null)headReach=clamp((r-lift)/ss,.81,rig.reachMax);
 const h=yaw+headAngle,mouthX=x+Math.sin(h)*headReach*ss,mouthZ=z+Math.cos(h)*headReach*ss,mouthYaw=h+swivel;
 const rx=gx-mouthX,rz=gz-mouthZ,sn=Math.sin(mouthYaw),cs=Math.cos(mouthYaw),ac=rx*cs-rz*sn,dp=rx*sn+rz*cs;
 if(Math.hypot(ac/.58,(dp-lift)/.54)>.80)return false;
 const v={x,z,yaw,headAngle,headReach,mouthX,mouthZ,mouthY,mouthYaw,pitch:rig.mouthPitch};
 if(typeof r11CanIntake==='function')return r11CanIntake(v,gx,gz,color,gy);
 // Standalone 0.2.3 integration: this arm and the short mouth-to-grain leg must both be clear.
 // The combined R11 build above defers to the collector's actual intake-route predicate.
 return visible(x,z,mouthX,mouthZ,color)&&materialRay(mouthX,mouthZ,gx,gz,color);
}
function chooseStation(pose, color, avoided, preferred=null) {`);
  one('const nearestSample=new Float32Array(boardSize).fill(Infinity);','const stationWitness=new Int32Array(boardSize).fill(-1);\n  const nearestSample=new Float32Array(boardSize).fill(Infinity);');
  one('if(delta<nearestSample[index]){nearestSample[index]=delta;', 'if(delta<nearestSample[index]){stationWitness[index]=id;nearestSample[index]=delta;');
  one('const canSee=(node,cell,x,z,a,b)=>{const key=node*boardSize+cell;let v=sight.get(key);if(v===undefined){v=approachOpen(x,z,a,b);', 'const canSee=(node,cell,x,z,a,b)=>{const key=node*boardSize+cell;let v=sight.get(key);if(v===undefined){v=approachOpen(x,z,a,b)||(narrowAccess&&typeof r11CanIntake===\'function\'&&r11ProjectedIntake(x,z,Math.atan2(a-x,b-z),stationWitness[cell],color));');
  one('best = { id, x, z, yaw, score };',`const witness=stationWitness[grainCell];
          if(!r11ProjectedIntake(x,z,yaw,witness,color))continue;
          best = { id, x, z, yaw, score, witness };`);
  one('return { path, yaw: best.yaw, detail };','return { path, yaw: best.yaw, detail, witness:best.witness, wx:best.x, wz:best.z, gx:position[best.witness*4],gz:position[best.witness*4+2] };');
  one('    while (station.path.length && Math.hypot(station.path[0].x - pose.x, station.path[0].z - pose.z)',`    // Another same-colour robot may already have taken this patch during transit.
    // Stay on the existing route if ANY neighbouring live grain is still collectable
    // from the chosen station; otherwise release the stale route without reversing.
    if(station.witness!=null && (status[station.witness]!==0||Math.hypot(position[station.witness*4]-station.gx,position[station.witness*4+2]-station.gz)>.58)){
      let next=-1;
      groundInCircle(station.gx,station.gz,.58,id=>{
        if(next<0&&r11ProjectedIntake(station.wx,station.wz,station.yaw,id,color))next=id;
      });
      if(next<0){station=null;waypoint=null;noProgress=0;planIn=0;pose.flow=0;drive(pose.yaw,0);return;}
      station.witness=next; station.gx=position[next*4];station.gz=position[next*4+2];
    }
    while (station.path.length && Math.hypot(station.path[0].x - pose.x, station.path[0].z - pose.z)`);
  // Preserve the established lane sweep and its cadence. The new witness is the actual
  // exposed grain closest to the previously averaged lane target, not a fictional
  // midpoint at a seam. Compare the *clamped* future pose before committing.
  one('samples.push([lane, across, forward]);','samples.push([lane, across, forward,id]);');
  one('    lanes.length = 0;\n    nearest = Infinity;',`    const reps=new Int32Array(laneCount).fill(-1),rc=new Float32Array(laneCount).fill(Infinity);
    for(const [lane,a,f,id] of samples){
      if(f-edge[lane]>.32||!density[lane])continue;
      const da=a-lateral[lane]/density[lane],df=f-(edge[lane]*.82+depth[lane]/density[lane]*.18),cost=da*da+df*df;
      if(cost<rc[lane]){rc[lane]=cost;reps[lane]=id;}
    }
    lanes.length = 0;
    nearest = Infinity;`);
  one('lanes.push({ lane, across, forward, mass: density[lane] });','lanes.push({ lane, across, forward, mass: density[lane], witness:reps[lane] });');
  one('      const candidate = { ...target, reach, angle, priority };',`      const plannedHead=clamp(angle,-1.17,1.17),plannedReach=clamp(reach/stage.robotScale,.81,rig.reachMax),plannedSwivel=clamp(angleDelta(pose.yaw+plannedHead,workYaw)*.82,-.61,.61);
      let candidate;
      if(r11ProjectedIntake(pose.x,pose.z,pose.yaw,target.witness,color,plannedHead,plannedReach,plannedSwivel,rig.mouthHeight+(Math.abs(target.across)>.78?-.012:.013)+clamp(speed,0,.8)*.026)){
        candidate={ ...target, reach, angle, priority };
      }else{
        // A cell average behind the lip, in a different colour or beyond a joint
        // is not a valid focus. Solve for the physical witness; otherwise skip.
        if(!r11ProjectedIntake(pose.x,pose.z,pose.yaw,target.witness,color))continue;
        const p=target.witness*4,dx=position[p]-pose.x,dz=position[p+2]-pose.z,lh=(rig.mouthHeight-.008)*stage.robotScale;
        candidate={...target,reach:clamp(Math.hypot(dx,dz)-Math.max(0,lh-position[p+1])/Math.tan(rig.mouthPitch),.81*stage.robotScale,rig.reachMax*stage.robotScale),angle:angleDelta(pose.yaw,Math.atan2(dx,dz)),priority,preciseWitness:true};
      }`);
  one('    return true;\n  }\n\n  function aimAtNearbyGrain(', '    if(best.preciseWitness){goal.swivel=0;goal.height=rig.mouthHeight-.008;}\n    return true;\n  }\n\n  function aimAtNearbyGrain(');
  one('      if(!(visible(pose.x,pose.z,position[p],position[p+2],color)||((tick<accessRecoveryUntil||tick<recoveryUntil)&&nozzleAccess(pose,position[p],position[p+2],color))))continue;', '      // Validate the FUTURE tip after solving the joints below, not the current tip.');
  one('      if(cleanupLocal&&!materialRay(pose.x+Math.sin(a)*reach,pose.z+Math.cos(a)*reach,position[p],position[p+2],color))continue;', '      if(!r11ProjectedIntake(pose.x,pose.z,pose.yaw,id,color,bearing,wanted,0,rig.mouthHeight-.008))continue;');
  one('const suction=(working&&(cleanupLocal?hasTarget:Number.isFinite(nearest)))||localHold>0;', 'const suction=(working&&hasTarget)||localHold>0;');
  return s;
};
