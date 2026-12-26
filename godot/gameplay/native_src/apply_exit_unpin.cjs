'use strict';
// Post exit/transit. Only runs after a continuously observed on-board stall in the temporary
// pass-through mode. A retreat is accepted ONLY when followed by a proved forward route to the gate.
module.exports=function applyExitUnpin(src){
 const one=(a,b)=>{if(src.split(a).length!==2)throw Error('R11 exit-unpin anchor: '+a.slice(0,90));src=src.replace(a,b);};
 one("function leaveStage(j,dt){if(j.phase==='gone'){leavingBodies.delete(j);return;}",String.raw`
function findExitUnpin(j,zStop){
 // This recovery never relaxes material collision. It is not a way to move from penetrated sand.
 if(groundBlocked(j.x,j.z,j.yaw,.012,false))return null;
 const curves=[0,.48,-.48,.96,-.96],ds=.07,lanes=curves.map(c=>({x:j.x,z:j.z,y:j.yaw,c,points:[],live:true}));
 for(let n=1;n<=29;n++){
   for(const a of lanes){if(!a.live)continue;
     const dy=-a.c*ds,xx=a.x-ds*Math.sin(a.y+dy/2),zz=a.z-ds*Math.cos(a.y+dy/2),yy=a.y+dy;
     if(!insideDriveArea(xx,zz)||groundBlocked(xx,zz,yy,.018,false)||blocked(xx,zz,yy,.018,j.color)){a.live=false;continue;}
     a.x=xx;a.z=zz;a.y=yy;a.points.push([xx,zz,yy]);}
   if(!lanes.some(a=>a.live))break;
   // Prefer the least distance in reverse; do not back blindly to an unproved staging point.
   if(![3,6,9,13,18,23,29].includes(n))continue;
   let best=null,score=Infinity;
   for(const a of lanes){if(!a.live)continue;
     const q={x:a.x,z:a.z,yaw:a.y,color:j.color};
     const fp=traceForwardExit(q,zStop);if(!fp?.length||fp.some(p=>groundBlocked(p[0],p[1],p[2],.01,false)))continue;
     // Small opposite curves avoid a further in-place turn at an artificial waypoint.
     const cost=Math.abs(a.c)*.03+fp.length*.002+Math.abs(angleDelta(a.y,fp[0][2]))*.2;
     if(cost<score){score=cost;best={rev:a.points.slice(),forward:fp,at:0,per:0,v:0};}
   }
   if(best)return best;
 }
 return null;
}
function advanceExitUnpin(j,dt){
 const u=j.unpinExit,ds=.07;let budget=0;
 const remaining=Math.max(0,(u.rev.length-u.at)*ds-u.per);
 u.v=Math.max(.035,Math.min(1.05,u.v+2.7*dt,Math.sqrt(4.0*remaining)));budget=Math.min(remaining,u.v*dt);
 while(budget>1e-8&&u.at<u.rev.length){const p=u.rev[u.at],rem=ds-u.per,use=Math.min(rem,budget),t=Math.min(1,use/Math.max(1e-8,rem));
   const x=j.x+(p[0]-j.x)*t,z=j.z+(p[1]-j.z)*t,y=j.yaw+angleDelta(j.yaw,p[2])*t;
   if(groundBlocked(x,z,y,.004,false)||blocked(x,z,y,.004,j.color)){j.unpinExit=null;j.exitUnpinRetry=tick+110;j.fwdRetry=tick+1;return false;}
   j.roll-=Math.hypot(j.x-x,j.z-z)/.22;j.x=x;j.z=z;j.yaw=y;budget-=use;u.per+=use;
   if(u.per>=ds-.000001){u.at++;u.per=0;}
 }
 if(u.at>=u.rev.length){j.fwdExitPlan=u.forward;j.fwdIndex=0;j.fwdSpeed=0;j.fwdStrictProof=true;j.unpinExit=null;j.exitBlocked=0;}
 return true;
}
function leaveStage(j,dt){if(j.phase==='gone'){leavingBodies.delete(j);return;}`);
 const a="    if(j.z>=zStop&&!finishedCell(boardNode(j.x,j.z))&&!j.backoff?.length){";
 one(a,a+String.raw`
      if(allowRobotPassThrough){
        const prev=j.exitWatchedPose;
        if(prev&&Math.hypot(j.x-prev[0],j.z-prev[1])<.00003&&Math.abs(angleDelta(prev[2],j.yaw))<.00008)j.exitStill=(j.exitStill||0)+dt;
        else j.exitStill=0;
        j.exitWatchedPose=[j.x,j.z,j.yaw];
        if(j.unpinExit&&advanceExitUnpin(j,dt))return;
        if(!j.unpinExit&&!j.fwdExitPlan&&j.exitStill>=.85&&tick>=(j.exitUnpinRetry||0)){
          j.exitUnpinRetry=tick+160+(j.id%5)*7;
          const direct=traceForwardExit(j,zStop);
          if(direct){j.fwdExitPlan=direct;j.fwdIndex=0;j.fwdSpeed=0;j.fwdStrictProof=false;j.exitRoute=null;}
          else{const u=findExitUnpin(j,zStop);if(u){j.unpinExit=u;j.exitRoute=null;j.exitBlocked=0;
            if(advanceExitUnpin(j,dt))return;}}
        }
      }`);
 one('if(blocked(xx,zz,yy,0,j.color)){j.fwdExitPlan=null;', 'if((j.fwdStrictProof&&groundBlocked(xx,zz,yy,.004,false))||blocked(xx,zz,yy,0,j.color)){j.fwdStrictProof=false;j.fwdExitPlan=null;');
 one('if(j.fwdIndex>=pp.length)j.fwdExitPlan=null;','if(j.fwdIndex>=pp.length){j.fwdExitPlan=null;j.fwdStrictProof=false;}');
 return src;
};
