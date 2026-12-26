'use strict';
// A physically small, bounded terminal recovery only AFTER ordinary planning,
// direct terminal search and the old cluster refinement are exhausted. The real
// controller and collector execute it; there is no remote pickup or teleport.
module.exports=function applyR11TargetArcTail(s){
 const one=(a,b)=>{if(s.split(a).length!==2)throw Error('R11 arc target anchor '+a.slice(0,100));s=s.replace(a,()=>b);};
 one('let station = null;let terminal=null,refineKey=null,refineJob=null,clusterKey=null,failedGrid=null;',
     'let station = null;let terminal=null,refineKey=null,refineJob=null,clusterKey=null,failedGrid=null,r11ArcKey=null;');
 one('function allParkedForCluster(){',String.raw`
function r11ArcAim(p,id){
 if(id<0||status[id]!==0||grain[id*3+1]!==color||!r11ProjectedIntake(p.x,p.z,p.yaw,id,color))return null;
 const q=id*4,dx=position[q]-p.x,dz=position[q+2]-p.z,ss=stage.robotScale,hy=(rig.mouthHeight-.008)*ss;
 const lift=Math.max(0,(hy-position[q+1])/Math.tan(rig.mouthPitch));
 return {headAngle:angleDelta(p.yaw,Math.atan2(dx,dz)),headReach:clamp((Math.hypot(dx,dz)-lift)/ss,.81,rig.reachMax),swivel:0,r11Witness:id};
}
function r11ArcPending(){
 if(!allowRobotPassThrough||refineJob||!stencil||stock[color]<1||stock[color]>16||flights.length||
    !pose.waiting||pose.waitReason!=='no-accessible-station'||controller.needsWake||
    !allParkedForCluster()||manual.active||manual.flights.length||paintQueue.length)return false;
 const k=trafficKey(controller);
 // Spare-slot sessions must keep the clock awake until the short idle delay,
 // but never interrupt a still productive robot. Full slots retain old fallbacks first.
 return k!==r11ArcKey&&(!yard.slots.every(Boolean)||(refineKey===k&&!clusterReady()));
}
function r11ArcReady(){return r11ArcPending()&&tick-lastAcceptedGlobal>=270;}
function startR11Arc(){
 if(!r11ArcReady())return false;
 const key=trafficKey(controller);r11ArcKey=key;
 const j={key,reason:'local-arc-target',origin:[pose,pose.x,pose.z,pose.yaw],peers:[],exits:[],arc:true};
 j.gen=r11ArcSteps(j);refineJob=j;return true;
}
function* r11ArcSteps(job){
 const origin={x:pose.x,z:pose.z,yaw:pose.yaw,parent:null,trail:[],cost:0};
 const fit=p=>insideDriveArea(p.x,p.z)&&!groundBlocked(p.x,p.z,p.yaw,.006,false);
 if(!fit(origin))return false;
 const ids=[];let near=false;
 for(let id=0;id<count;id++){if(!(id%256))yield;if(status[id]!==0||grain[id*3+1]!==color)continue;
  ids.push(id);if(Math.hypot(position[id*4]-origin.x,position[id*4+2]-origin.z)<3.15)near=true;}
 if(ids.length!==stock[color]||!near)return false;
 job.sand=ids.map(id=>[id*4,position[id*4],position[id*4+2]]);
 const drives=[];for(const gear of [-1,1])for(const turn of [-1.8,-1,0,1,1.8])drives.push({gear,turn});
 drives.push({gear:0,turn:-1},{gear:0,turn:1});
 const key=p=>Math.round(p.x/.065)+':'+Math.round(p.z/.065)+':'+Math.round(((p.yaw%(Math.PI*2))+Math.PI*2)%(Math.PI*2)/.085);
 const queue=[origin],seen=new Set([key(origin)]);
 for(let i=0;i<queue.length&&i<1200;i++){
  const p=queue[i];yield;
  let aim=null;
  for(const id of ids){yield;const a=r11ArcAim(p,id);if(a){aim=a;break;}}
  if(aim){
   if(!fit(p))continue;
   const path=[];for(let q=p;q.parent;q=q.parent)path.unshift(q.trail);
   terminal={x:p.x,z:p.z,yaw:p.yaw,...aim,birth:tick,age:0,n:stock[color]};
   pose.waiting=false;delete pose.waitReason;working=false;hasTarget=false;station=null;retreat=0;
   speed=steer=0;recoverySpeed=0;recovery.splice(0,recovery.length,...path.flat());pose.flow=0;
   return true;
  }
  if(p.cost>=12||Math.hypot(p.x-origin.x,p.z-origin.z)>1.4)continue;
  for(const d of drives){yield;let {x,z,yaw}=p;const trail=[];
   for(let j=0;j<4;j++){const da=d.gear?d.gear*d.turn*.04:d.turn*.035;
    x+=Math.sin(yaw+da/2)*d.gear*.04;z+=Math.cos(yaw+da/2)*d.gear*.04;yaw+=da;
    const q={x,z,yaw};if(!fit(q)){trail.length=0;break;}trail.push(q);}
   if(!trail.length)continue;
   const q={x,z,yaw,parent:p,trail,cost:p.cost+1},k=key(q);if(seen.has(k)||queue.length>=2400)continue;seen.add(k);queue.push(q);
  }
 }
 return false;
}
function allParkedForCluster(){`);
 one('get pendingTerminalSearch(){return !!refineJob||clusterReady();}', 'get pendingTerminalSearch(){return !!refineJob||clusterReady()||r11ArcPending();}');
 one('if(j.cluster&&(!allParkedForCluster()||manual.active||manual.flights.length||paintQueue.length)||','if((j.cluster||j.arc)&&(!allParkedForCluster()||manual.active||manual.flights.length||paintQueue.length)||');
 one('||stock[color]===0||!yard.slots.every(Boolean)||moved(j.origin)||','||stock[color]===0||(!j.arc&&!yard.slots.every(Boolean))||moved(j.origin)||');
 one('    if(clusterReady())startClusterTerminal(pose.waitReason);\n    if(advanceRefine())return;',
     '    if(clusterReady())startClusterTerminal(pose.waitReason);\n    if(r11ArcReady())startR11Arc();\n    if(advanceRefine())return;');
 one(' goal.headAngle=b.headAngle;goal.headReach=b.headReach;goal.swivel=b.swivel;goal.height=rig.mouthHeight-.008;',String.raw`
 if(b.r11Witness!=null&&!r11ArcAim(pose,b.r11Witness)){
  let fresh=null;groundInCircle(pose.x,pose.z,rig.reachMax*stage.robotScale+.35,id=>{if(!fresh)fresh=r11ArcAim(pose,id);});
  if(!fresh){terminal=null;working=false;station=null;planIn=0;pose.flow=0;return false;}
  Object.assign(b,fresh);b.age=0;
 }
 goal.headAngle=b.headAngle;goal.headReach=b.headReach;goal.swivel=b.swivel;goal.height=rig.mouthHeight-.008;`);
 return s;
};
