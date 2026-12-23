const fs=require('fs');let s=fs.readFileSync('egress.cjs','utf8');function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);}
r('let exitingSelf=null;', `let exitingSelf=null;const leavingBodies=new Set();`);
r("for(const j of yard.jobs)if(j!==exitingSelf&&j.phase==='exit'&&vehicleOverlap", "if(leavingBodies.size)for(const j of leavingBodies)if(j!==exitingSelf&&vehicleOverlap");
r("vehicles.splice(vehicles.indexOf(v),1);return true;", "vehicles.splice(vehicles.indexOf(v),1);leavingBodies.add(j);return true;");
r("if(j.z < -55){ j.phase='gone'; }","if(j.z < -55){ j.phase='gone'; leave(j,0); }");
r("function leaveStage(j,dt){","function leaveStage(j,dt){if(j.phase==='gone'){leavingBodies.delete(j);return;}");
r("if(turn(hd))move(hd,Math.min(2.2,d/dt));",`const rev=Math.abs(angleDelta(j.yaw,hd))>1.74;if(turn(rev?hd+Math.PI:hd)){const v=Math.min(2.2,d/dt);if(move(hd,v)&&rev)j.roll-=2*v*dt/.22;}`);
r("    if(!j.exitRoute||j.exitBlocked>.42){",`    if(j.backoff?.length){const p=j.backoff[0], dx=p.x-j.x,dz=p.z-j.z,dist=Math.hypot(dx,dz),a=angleDelta(j.yaw,p.yaw);
      const u=Math.min(1,1.05*dt/Math.max(.000001,dist),1.85*dt/Math.max(.000001,Math.abs(a))),x=j.x+dx*u,z=j.z+dz*u,yaw=j.yaw+a*u;
      if(blocked(x,z,yaw,0,j.color)){j.backoff=null;j.exitRoute=null;return;}j.x=x;j.z=z;j.yaw=yaw;j.roll+=(Math.sin(yaw)*dx+Math.cos(yaw)*dz)*u/.22;if(u>=1)j.backoff.shift();return;}
    if(j.exitBlocked>.42&&tick>=(j.unlockAt||0)){
      j.unlockAt=tick+135+(j.id%3)*15;const other=[...vehicles.map(v=>v.pose),...Array.from(leavingBodies).filter(p=>p!==j)];
      const sep=(x,z)=>Math.min(6,...other.map(p=>Math.hypot(p.x-x,p.z-z)));let best=null;
      for(const gear of [-1,1])for(const curve of [0,.5,-.5,1.05,-1.05]){let x=j.x,z=j.z,y=j.yaw;const pts=[];
      for(let n=0;n<16;n++){const a=gear*curve*.07;x+=Math.sin(y+a/2)*gear*.07;z+=Math.cos(y+a/2)*gear*.07;y+=a;
      if(blocked(x,z,y,.005,j.color))break;pts.push({x,z,yaw:y});if(n<5)continue;const gain=sep(x,z)-sep(j.x,j.z);if(gain<.18)continue;const score=gain+(j.z-z)*.2-Math.abs(curve)*.04;
      if(!best||score>best.score)best={score,pts:pts.slice()};}}
      if(best){j.backoff=best.pts;j.exitRoute=null;j.exitBlocked=0;return;}
    }
    if(!j.exitRoute||j.exitBlocked>.42){`);fs.writeFileSync('egress2.cjs',s);
