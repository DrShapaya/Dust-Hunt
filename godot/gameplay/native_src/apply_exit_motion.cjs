'use strict';
// Post-pack, after the 0.2.3 release recipe. Only the terminal exit controller is altered.
module.exports = function applyExit(src) {
  function one(a,b){if(src.split(a).length!==2)throw Error('R11 exit: anchor mismatch '+a.slice(0,80)); src=src.replace(a,b);}
  const entry='function leaveStage(j,dt){if(j.phase===\'gone\'){leavingBodies.delete(j);return;}';
  one(entry, String.raw`
/* Begin exit-only path planner: all candidates are forward trajectories for the real
 * chassis, not directions drawn from a navigation-cell centre. Per-tick re-validation
 * is required because a peer may move across a proven route after it was selected. */
function traceForwardExit(j,zStop) {
  const x0=j.x,z0=j.z,y0=j.yaw,goal=zStop-.015,turnRadius=.98;
  if(z0<=zStop)return null;
  let best=null,tries=0;
  // A direct line in the body's present orientation costs no initial turn.
  const headings=[Math.PI, Math.PI+.38,Math.PI-.38, Math.PI+.75,Math.PI-.75];
  if(Math.cos(y0)<-.40)headings.unshift(y0);
  for(const hd of headings){
    const dh=angleDelta(y0,hd);
    const turns=Math.abs(dh)>2.70?[dh,dh-Math.sign(dh)*Math.PI*2]:[dh];
    for(const delta of turns){
      // Try a rolling arc, then a short verified in-place turn for tight aisles.
      for(const radius of (Math.abs(delta)<.01?[turnRadius]:[turnRadius,0])){
        const nd=Math.max(1,Math.ceil(Math.abs(delta)/.12));
        let x=x0,z=z0,y=y0,travel=0,turn=0;const path=[];
        const take=(xx,zz,yy)=>{
          if(blocked(xx,zz,yy,.012,j.color))return false;
          travel+=Math.hypot(xx-x,zz-z);turn+=Math.abs(angleDelta(y,yy));
          x=xx;z=zz;y=yy;path.push([x,z,y]);return true;
        };
        let ok=true;const sign=Math.sign(delta);
        for(let i=1;i<=nd&&ok&&z>goal&&Math.abs(delta)>1e-5;i++){
          const yy=y0+delta*i/nd;
          let xx=x0+radius*sign*(Math.cos(y0)-Math.cos(yy)),
              zz=z0+radius*sign*(Math.sin(yy)-Math.sin(y0));
          // Never let an arc jump past the drive area checks at the gate.
          if(zz<goal){const u=(z-goal)/(z-zz);xx=x+(xx-x)*u;zz=goal;ok=take(xx,zz,y+angleDelta(y,yy)*u);}
          else ok=take(xx,zz,yy);
        }
        if(!ok)continue;
        if(z>goal){const cos=Math.cos(y),len=(z-goal)/-cos;
          if(cos>=-.38||!Number.isFinite(len)||len>40)continue;
          const n=Math.max(1,Math.ceil(len/.14)),ox=x,oz=z,ss=Math.sin(y);
          for(let k=1;k<=n;k++){if(!take(ox+ss*len*k/n,oz+cos*len*k/n,y)){ok=false;break;}}
        }
        if(ok&&path.length){const score=travel/2.2+turn*.25+(radius===0?turn*.42:0)+Math.abs(angleDelta(y,Math.PI))*.34;
          if(!best||score<best.score-.02)best={score,path};
          // With a straight heading to the gate this is already the lower bound.
          if(Math.abs(delta)<1e-5&&Math.abs(angleDelta(hd,Math.PI))<.035)return best.path;
        }
      }
    }
  }
  return best?.path||null;
}
function advanceForwardExit(j,dt){
  const pp=j.fwdExitPlan;
  let distBudget=Math.min(2.2,(j.fwdSpeed||0)+3.6*dt)*dt, turnBudget=2.35*dt;
  const oldX=j.x,oldZ=j.z;
  for(let n=0;n<6&&j.fwdIndex<pp.length;n++){
    const [ex,ez,ey]=pp[j.fwdIndex],dx=ex-j.x,dz=ez-j.z,d=Math.hypot(dx,dz),da=angleDelta(j.yaw,ey);
    const u=Math.min(1,d>1e-9?distBudget/d:1,Math.abs(da)>1e-9?turnBudget/Math.abs(da):1);
    if(u<=1e-8)break;
    const xx=j.x+dx*u,zz=j.z+dz*u,yy=j.yaw+da*u;
    if(blocked(xx,zz,yy,0,j.color)){j.fwdExitPlan=null;j.fwdSpeed=0;j.fwdRetry=tick+24;j.exitRoute=null;return false;}
    j.x=xx;j.z=zz;j.yaw=yy;j.roll+=d*u/.22;
    distBudget=Math.max(0,distBudget-d*u);turnBudget=Math.max(0,turnBudget-Math.abs(da)*u);
    if(u<1)break;
    j.fwdIndex++;
  }
  j.fwdSpeed=Math.min(2.2,(j.fwdSpeed||0)+3.6*dt);
  if(j.fwdIndex>=pp.length)j.fwdExitPlan=null;
  return true;
}
`+entry);
  const a="    if(j.backoff?.length){const p=j.backoff[0], dx=p.x-j.x,dz=p.z-j.z,dist=Math.hypot(dx,dz),a=angleDelta(j.yaw,p.yaw);";
  one(a, String.raw`    // Do not change the goal mid-turn at the gate, or interrupt a physical yield.
    if(j.z>=zStop&&!finishedCell(boardNode(j.x,j.z))&&!j.backoff?.length){
      if(!j.fwdExitPlan&&tick>=(j.fwdRetry||0)){
        j.fwdRetry=tick+90+(j.id%3)*3;const path=traceForwardExit(j,zStop);
        if(path){j.fwdExitPlan=path;j.fwdIndex=0;j.fwdSpeed=0;j.exitRoute=null;j.exitBlocked=0;}
      }
      if(j.fwdExitPlan&&advanceForwardExit(j,dt))return;
    }
`+a);
  return src;
};