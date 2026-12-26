'use strict';
// A single bounded forward SE(2) fallback for a settled, repeatedly unrouteable exit.
// It is independent of robot-robot pass-through, except the feature is only used in that ruleset.
// No command to suction, queue selection, leases, or quotas occurs anywhere here.
module.exports=function applyExitForwardSearch(src){
 const one=(a,b)=>{if(src.split(a).length!==2)throw Error('R11 multi-exit anchor: '+a.slice(0,90));src=src.replace(a,b);};
 one("function leaveStage(j,dt){if(j.phase==='gone'){leavingBodies.delete(j);return;}",String.raw`
const exitSearchAngle=.28,exitSearchDist=.25,exitSearchLimit=1600,exitSearchAngles=22;
let exitSearchTick=-1,exitSearchBudget=0;
function exitSearchPoseKey(q){
 return Math.round(q.x/.16)+','+Math.round(q.z/.16)+','+((Math.round(q.y/exitSearchAngle)%exitSearchAngles+exitSearchAngles)%exitSearchAngles);
}
function exitSearchPush(s,q){
 const h=s.open;let i=h.length;h.push(q);
 while(i){const p=(i-1)>>1;if(h[p].f<=q.f)break;h[i]=h[p];i=p;}
 h[i]=q;
}
function exitSearchPop(s){
 const h=s.open,q=h[0],x=h.pop();if(!h.length)return q;
 let i=0;
 while(i*2+1<h.length){let k=i*2+1;if(k+1<h.length&&h[k+1].f<h[k].f)k++;if(h[k].f>=x.f)break;h[i]=h[k];i=k;}
 h[i]=x;return q;
}
function exitSearchPoseClear(j,x,z,y){
 return insideDriveArea(x,z)&&!groundBlocked(x,z,y,.018,false)&&!blocked(x,z,y,.018,j.color);
}
function searchForwardExit(j,zStop){
 // Collision margins above are strict in all circumstances; no pursuit of the path through sand.
 if(!j.deepExitSearch&&tick<(j.deepExitRetry||0))return null;
 // A stationary pose is allowed to be inside only the extra planning margin,
 // not inside actual material contact. Every motion sample has strict ground clearance.
 if(!insideDriveArea(j.x,j.z)||groundBlocked(j.x,j.z,j.yaw,0,false)){j.deepExitSearch=null;j.deepExitRetry=tick+320;return null;}
 let s=j.deepExitSearch;
 if(s&&(Math.hypot(s.x-j.x,s.z-j.z)>1e-6||Math.abs(angleDelta(s.y,j.yaw))>1e-6)){j.deepExitSearch=null;s=null;}
 if(!s){
   if(tick<(j.deepExitRetry||0))return null;
   const root={x:j.x,z:j.z,y:j.yaw,g:0,f:0,parent:null,points:null};
   s=j.deepExitSearch={x:j.x,z:j.z,y:j.yaw,open:[root],seen:new Map(),expanded:0};
 }
 // Max four expansion-equivalents per whole kernel tick across all exit robots.
 // A single expansion has at most 5*5 strict footprint probes; stale heap states
 // consume budget too. The Kettle case was found in 115 expansions offline.
 // Spread work over game ticks rather than freezing a render frame.
 if(exitSearchTick!==tick){exitSearchTick=tick;exitSearchBudget=4;}
 // Finishing verification uses the same bounded footprint budget, not one
 // full-path scan. Even after this scan each motion step remains strict.
 if(s.verify){
   while(exitSearchBudget>0&&s.verify.at<s.verify.points.length){
     exitSearchBudget--;let n=0;
     while(n++<25&&s.verify.at<s.verify.points.length){
       const p=s.verify.points[s.verify.at++];
       if(!exitSearchPoseClear(j,p[0],p[1],p[2])){j.deepExitSearch=null;j.deepExitRetry=tick+300;return null;}
     }
   }
   if(s.verify.at>=s.verify.points.length){
     j.deepExitSearch=null;j.deepExitRetry=tick+300;j.deepExitExpanded=s.expanded;return s.verify.points;
   }
   return null;
 }
 let local=2;
 while(local>0&&exitSearchBudget>0&&s.open.length&&s.expanded<exitSearchLimit){
   local--;exitSearchBudget--;s.expanded++;
   const a=exitSearchPop(s),key=exitSearchPoseKey(a);
   if((s.seen.get(key)??Infinity)<=a.g)continue;
   s.seen.set(key,a.g);
   if(a.z<=zStop-.008){
     const segments=[];for(let p=a;p&&p.points;p=p.parent)segments.push(p.points);
     const pp=segments.reverse().flat();
     if(!pp.length){j.deepExitSearch=null;j.deepExitRetry=tick+300;return null;}
     // The complete strict recheck is performed in bounded chunks next tick.
     s.verify={points:pp,at:0};
     return null;
   }
   for(const [g,c] of [[1,0],[1,1],[1,-1],[0,1],[0,-1]]){
     let x=a.x,z=a.z,y=a.y,ok=true;const points=[];
     for(let i=0;i<5;i++){
       const dy=c*exitSearchAngle/5,ds=g*exitSearchDist/5;
       let xx=x+Math.sin(y+dy/2)*ds,zz=z+Math.cos(y+dy/2)*ds,yy=y+dy;
       if(zz<zStop-.008){const t=(z-(zStop-.008))/Math.max(.0000001,z-zz);xx=x+(xx-x)*t;zz=zStop-.008;yy=y+dy*t;}
       if(!exitSearchPoseClear(j,xx,zz,yy)){ok=false;break;}
       x=xx;z=zz;y=yy;points.push([x,z,y]);if(z<=zStop-.008)break;
     }
     if(!ok||!points.length)continue;
     // Predict travel time plus a small curvature cost; in-place turn only when
     // it actually gives clearance. This prevents a straight route becoming a zigzag.
     const gg=a.g+(g?exitSearchDist/2.2:exitSearchAngle/2.35)+Math.abs(c)*.012+(g===0?.045:0);
     const u={x,z,y,g:gg,f:gg+Math.max(0,z-zStop)*.70,parent:a,points};
     if((s.seen.get(exitSearchPoseKey(u))??Infinity)>gg)exitSearchPush(s,u);
   }
 }
 if(!s.open.length||s.expanded>=exitSearchLimit){j.deepExitSearch=null;j.deepExitRetry=tick+360;}
 return null;
}
function leaveStage(j,dt){if(j.phase==='gone'){leavingBodies.delete(j);return;}`);
 const a="      if(j.fwdExitPlan&&advanceForwardExit(j,dt))return;";
 one(a,String.raw`
      // This rare multi-turn search follows the normal forward arc and short unpin
      // fallback. Actual movement resets/discards it; idle queue peers cannot trigger it.
      if(allowRobotPassThrough&&!j.unpinExit&&!j.fwdExitPlan&&(j.exitStill||0)>=1.7){
        const path=searchForwardExit(j,zStop);
        if(path){j.fwdExitPlan=path;j.fwdIndex=0;j.fwdSpeed=0;j.fwdStrictProof=true;j.deepExitProof=true;j.exitRoute=null;j.exitBlocked=0;}
      }else if(j.deepExitSearch)j.deepExitSearch=null;
`+a);
 // The old pose can legally be near the edge; do not make an extra .004
 // planning margin a physical obstacle during the first sub-step. Strict zero
 // margin still includes the existing physical grain-radius/.012 safety bound.
 one('j.fwdStrictProof&&groundBlocked(xx,zz,yy,.004,false)','j.fwdStrictProof&&groundBlocked(xx,zz,yy,j.deepExitProof?0:.004,false)');
 one('j.fwdStrictProof=false;j.fwdExitPlan=null;','j.fwdStrictProof=false;j.deepExitProof=false;j.fwdExitPlan=null;');
 one('j.fwdExitPlan=null;j.fwdStrictProof=false;}','j.fwdExitPlan=null;j.fwdStrictProof=false;j.deepExitProof=false;}');
 return src;
};
