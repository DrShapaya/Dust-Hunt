'use strict';
// Independent rectangular board/OBB fixture. No material/robot collision is sourced from the solver under test.
const make=(code,jobs,walls,through)=>{const span=7,cell=.60,boardCols=24,rows=24,boardSize=boardCols*rows;
 const nodeX=n=>-span+(n%boardCols+.5)*cell,nodeZ=n=>-span+(Math.floor(n/boardCols)+.5)*cell;
 const boardNode=(x,z)=>Math.max(0,Math.min(rows-1,Math.floor((z+span)/cell)))*boardCols+Math.max(0,Math.min(boardCols-1,Math.floor((x+span)/cell)));
 const overlap=(x,z,yaw,o,m)=>{const u=[[Math.cos(yaw),-Math.sin(yaw)],[Math.sin(yaw),Math.cos(yaw)]],v=[[Math.cos(o.yaw),-Math.sin(o.yaw)],[Math.sin(o.yaw),Math.cos(o.yaw)]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sep=[o.x-x,o.z-z];
 return [...u,...v].every(ax=>Math.abs(dot(sep,ax))<(.35*Math.abs(dot(ax,u[0]))+.55*Math.abs(dot(ax,u[1]))+(o.w||.35)*Math.abs(dot(ax,v[0]))+(o.l||.55)*Math.abs(dot(ax,v[1]))+m));};
 const ext={allowRobotPassThrough:through,nodeX,nodeZ,boardNode,boardCols,boardSize,driveTop:()=>-span,insideDriveArea:(x,z)=>Math.abs(x)<=span&&Math.abs(z)<=span,turnSamples:[0,Math.PI*.25,Math.PI*.5,Math.PI*.75],angleDelta:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),clamp:(a,b,c)=>Math.min(c,Math.max(a,b)),vehicles:[],yard:{jobs},leavingBodies:new Set(jobs),lastAcceptedGlobal:0,absorbed:0,total:1,vehicleOverlap:overlap};
 const body="let exitingSelf=null,tick=0;const groundBlocked=(x,z,a,m=0)=>_walls.some(o=>vehicleOverlap(x,z,a,o,m));const blocked=(x,z,a,m=0)=>!insideDriveArea(x,z)||groundBlocked(x,z,a,m)||(!allowRobotPassThrough&&yard.jobs.some(o=>o!==exitingSelf&&o.phase==='exit'&&vehicleOverlap(x,z,a,o,m)));"+code+";return (j,dt,t)=>{tick=t;leaveStage(j,dt);};";
 const step=Function(...Object.keys(ext),'_walls',body)(...Object.values(ext),walls);
 return {step,overlap};
};
function run(code,poses,walls=[],through=false){const jobs=poses.map(([x,z,yaw],id)=>({x,z,yaw,id,phase:'exit',color:0,roll:0,age:0})),{step,overlap}=make(code,jobs,walls,through);
 let ms=jobs.map(()=>({rev:0,path:0,turn:0,stop:0,collisions:0,recoveries:0,maxStep:0,firstRecovery:null,recoveryMaxStep:0,distDuringRecovery:0}));const dt=1/90;
 for(let t=0;t<4000;t++){for(const j of jobs){if(j.phase!=='exit')continue;const a={...j},m=ms[j.id];step(j,dt,t);if(!a.unpinExit&&j.unpinExit){m.recoveries++;m.firstRecovery??=t*dt;}
 if(a.z>=-6.67){const dx=j.x-a.x,dz=j.z-a.z,d=Math.hypot(dx,dz),da=Math.atan2(Math.sin(j.yaw-a.yaw),Math.cos(j.yaw-a.yaw));m.maxStep=Math.max(m.maxStep,d);if(j.unpinExit||a.unpinExit){m.recoveryMaxStep=Math.max(m.recoveryMaxStep,d);m.distDuringRecovery+=d;}m.path+=d;m.turn+=Math.abs(da);if(d<1e-8)m.stop+=dt;
 if(dx*Math.sin(a.yaw+da/2)+dz*Math.cos(a.yaw+da/2)<-1e-6)m.rev+=d;}
 if(walls.some(o=>overlap(j.x,j.z,j.yaw,o,0))||jobs.some(o=>o!==j&&o.phase==='exit'&&overlap(j.x,j.z,j.yaw,o,0)))m.collisions++;
 if(j.z < -8){m.done=t*dt;j.phase='gone';step(j,0,t);}}
 if(jobs.every(j=>j.phase==='gone'))break;}return ms;}
module.exports={run};
