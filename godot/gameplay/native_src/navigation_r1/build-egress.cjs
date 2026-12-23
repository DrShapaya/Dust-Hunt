const fs=require('fs');let s=fs.readFileSync('baseline.cjs','utf8');function sub(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);}
sub('function advance(dt, settled, start, done)', 'function advance(dt, settled, start, done, leave)');
let i=s.indexOf('const t=ease(j.age/0.55)'),j=s.indexOf('if(j.age>=phaseTime.fade',i);if(i<0||j<0)throw Error('yard');s=s.slice(0,i)+'leave(j,dt);\n        '+s.slice(j);
sub('function advanceYard(){',`
// Exit robots still occupy physical space; avoid allowing pickup, pushing, or remote cleanup.
let exitingSelf=null;
function leaveStage(j,dt){
  const turn=(h)=>{const a=angleDelta(j.yaw,h);const b=j.yaw+clamp(a,-2.35*dt,2.35*dt);if(Math.abs(a)<.03)return true;if(!blocked(j.x,j.z,b,0,j.color))j.yaw=b;else j.exitBlocked=(j.exitBlocked||0)+dt;return false;};
  const move=(h,v)=>{const dx=Math.sin(h)*v*dt,dz=Math.cos(h)*v*dt;if(blocked(j.x+dx,j.z+dz,j.yaw,0,j.color)){j.exitBlocked=(j.exitBlocked||0)+dt;return false;}j.x+=dx;j.z+=dz;j.roll+=v*dt/.22;return true;};
  const zStop=driveTop()+.33, h=Math.PI;
  exitingSelf=j;
  try {
    if(j.z<zStop){
      const a=angleDelta(j.yaw,h);j.yaw+=clamp(a,-2.35*dt,2.35*dt);
      if(Math.abs(a)>.08)return;
      const nz=j.z-Math.min(6,(j.ev||0)+3*dt)*dt;
      if(vehicles.some(v=>vehicleOverlap(j.x,nz,j.yaw,v.pose,0))||yard.jobs.some(o=>o!==j&&o.phase==='exit'&&vehicleOverlap(j.x,nz,j.yaw,o,0)))return;
      j.ev=Math.min(6,(j.ev||0)+3*dt);j.roll+=(j.z-nz)/.22;j.z=nz;return;
    }
    if(!j.exitRoute||j.exitBlocked>.42){
      if(tick<(j.exitRetry||0))return;j.exitRetry=tick+55;j.exitBlocked=0;
      const root=boardNode(j.x,j.z), q=[root],parent=new Int16Array(boardSize).fill(-2),pass=new Int8Array(boardSize);parent[root]=-1;
      const safe=(n)=>{if(!pass[n]){const x=nodeX(n),z=nodeZ(n);pass[n]=insideDriveArea(x,z)&&turnSamples.every(a=>!blocked(x,z,a,.045,j.color))?1:-1;}return pass[n]===1;};
      let finish=-1;
      for(let f=0;f<q.length&&finish<0;f++){const n=q[f];if(nodeZ(n)<zStop){finish=n;break;}for(const [a,b] of [[0,-1],[-1,0],[1,0],[0,1]]){const m=n+a+b*boardCols;if(m<0||m>=boardSize||Math.abs(n%boardCols-m%boardCols)>1||parent[m]!==-2||!safe(m))continue;parent[m]=n;q.push(m);}}
      if(finish<0){j.exitRoute=null;return;}
      const path=[];for(let n=finish;n!==root;n=parent[n])path.push([nodeX(n),nodeZ(n)]);path.reverse();
      const p=[];for(const pt of path){if(p.length>=2){const [a,b]=p.slice(-2);if((Math.abs(a[0]-b[0])<.001&&Math.abs(pt[0]-b[0])<.001)||(Math.abs(a[1]-b[1])<.001&&Math.abs(pt[1]-b[1])<.001))p.pop();}p.push(pt);}j.exitRoute=p;
    }
    const p=j.exitRoute[0];if(!p){j.exitRoute=null;return;}const dx=p[0]-j.x,dz=p[1]-j.z,d=Math.hypot(dx,dz);if(d<.045){j.exitRoute.shift();return;}const h=Math.atan2(dx,dz);
    if(turn(h))move(h,Math.min(2.2,d/dt));
  } finally {exitingSelf=null;}
}
function advanceYard(){`);
sub('if (!insideDriveArea(x, z)) return true;', "if (!insideDriveArea(x, z)) return true;for(const j of yard.jobs)if(j!==exitingSelf&&j.phase==='exit'&&vehicleOverlap(x,z,yaw,j,margin))return true;");
sub('vehicles.splice(vehicles.indexOf(v),1);return true;\n  });','vehicles.splice(vehicles.indexOf(v),1);return true;\n  },leaveStage);');
s=s.replace('const h=Math.atan2(dx,dz);\n    if(turn(h))move(h,','const hd=Math.atan2(dx,dz);\n    if(turn(hd))move(hd,');fs.writeFileSync('egress.cjs',s);
