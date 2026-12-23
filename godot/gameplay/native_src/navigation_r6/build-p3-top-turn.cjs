const fs=require('fs');const [src,out]=process.argv.slice(2);let s=fs.readFileSync(src,'utf8');const r=(a,b)=>{if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);};
r(`    if(j.z<zStop||finishedCell(boardNode(j.x,j.z))){
      const a=angleDelta(j.yaw,h);j.yaw+=clamp(a,-2.35*dt,2.35*dt);
      if(Math.abs(a)>.08)return;
      const nz=j.z-Math.min(6,(j.ev||0)+3*dt)*dt;
      if(vehicles.some(v=>vehicleOverlap(j.x,nz,j.yaw,v.pose,0))||yard.jobs.some(o=>o!==j&&o.phase==='exit'&&vehicleOverlap(j.x,nz,j.yaw,o,0)))return;
      j.ev=Math.min(6,(j.ev||0)+3*dt);j.roll+=(j.z-nz)/.22;j.z=nz;return;
    }`,`    if(j.z<zStop||finishedCell(boardNode(j.x,j.z))){
      const peerBlocked=(x,z,a)=>vehicles.some(v=>vehicleOverlap(x,z,a,v.pose,0))||yard.jobs.some(o=>o!==j&&o.phase==='exit'&&vehicleOverlap(x,z,a,o,0));
      const a=angleDelta(j.yaw,h),yaw=j.yaw+clamp(a,-2.35*dt,2.35*dt);
      if(!peerBlocked(j.x,j.z,yaw)){
        j.yaw=yaw;if(Math.abs(a)>.08)return;
        const nz=j.z-Math.min(6,(j.ev||0)+3*dt)*dt;
        if(!peerBlocked(j.x,nz,j.yaw)){
          j.ev=Math.min(6,(j.ev||0)+3*dt);j.roll+=(j.z-nz)/.22;j.z=nz;return;
        }
      }
      // A peer can block the final turning footprint. Re-use the regular checked
      // yield / backoff path instead of rotating through it or teleporting.
      j.exitBlocked=(j.exitBlocked||0)+dt;
    }`);
fs.writeFileSync(out,s,{flag:'wx'});
