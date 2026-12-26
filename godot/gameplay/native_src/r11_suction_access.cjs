'use strict';
// R11: pickup only. Path proof uses the real nozzle, NOT a sight line from
// chassis to grain. A capped 4-connected stencil field proves local detours.
// Each retained polyline segment is independently supercover-tested. There
// is no global flood, path through a diagonal pinch, or arbitrary long reach.
module.exports=function applyR11Suction(s){
 const one=(a,b)=>{if(s.split(a).length!==2)throw Error('R11 anchor '+a.slice(0,90));s=s.replace(a,b);};
 one('  return {clear,ray,cellW,cellD,sync};','  return {clear,ray,cellW,cellD,sync,openCell:(x,z,c)=>x<0||z<0||x>=cols||z>=rows||vals[z*cols+x]<0||vals[z*cols+x]===c};');
 one('const pickLocalX=new Float64Array(total),pickLocalZ=new Float64Array(total);',`
const r11Straight=Object.freeze([]);let r11Ctx=null;
// A field is valid only for this (exact) mouth/pose and this intake pass.
// While a vehicle lifts matching grains, its own-color occupancy remains
// transparent: the BFS is still valid. No sharing across pickup/controllers.
function r11Context(p,c){
 if(!r11Ctx||r11Ctx.x!==p.x||r11Ctx.z!==p.z||r11Ctx.mx!==p.mouthX||r11Ctx.mz!==p.mouthZ||r11Ctx.a!==p.mouthYaw||r11Ctx.c!==c||r11Ctx.t!==tick){
  r11Ctx={x:p.x,z:p.z,mx:p.mouthX,mz:p.mouthZ,a:p.mouthYaw,c,t:tick,field:null,arm:undefined};
 }
 return r11Ctx;
}
function r11Field(ax,az,color,radius){
 const sx=stencil?access.cellW:.10,sz=stencil?access.cellD:.10;
 const wx=stage.artWidth*.5,wz=stage.artDepth*.5;
 const ix=x=>Math.floor((x+wx)/sx),iz=z=>Math.floor((z+wz)/sz);
 const x0=ix(ax-radius)-1,z0=iz(az-radius)-1;
 const nx=ix(ax+radius)-x0+2,nz=iz(az+radius)-z0+2,area=nx*nz;
 if(area>20500||!Number.isFinite(area)||area<1)return null;
 const par=new Int32Array(area),queue=new Int32Array(area);
 const index=(x,z)=>(z-z0)*nx+(x-x0);
 const xx=i=>(x0+i%nx+.5)*sx-wx,zz=i=>(z0+((i/nx)|0)+.5)*sz-wz;
 const seed=index(ix(ax),iz(az));let tail=0,head=0;
 const line=(x,z,u,v)=>stencil?access.ray(x,z,u,v,color):flagRay(x,z,u,v,color);
 if(!line(ax,az,xx(seed),zz(seed)))return null;
 par[seed]=seed+1;queue[tail++]=seed;
 const reach=(bx,bz,budget)=>{
  const gx=ix(bx),gz=iz(bz);
  if(gx<x0||gz<z0||gx>=x0+nx||gz>=z0+nz)return null;
  if(stencil&&!access.openCell(gx,gz,color))return null;
  const goal=index(gx,gz);
  if(!line(xx(goal),zz(goal),bx,bz))return null;
  while(!par[goal]&&head<tail){
   const i=queue[head++],x=i%nx,z=(i/nx)|0;
   for(let j=0;j<4;j++){const u=x+(j===0?1:j===1?-1:0),v=z+(j===2?1:j===3?-1:0);
    if(u<0||v<0||u>=nx||v>=nz)continue;const n=v*nx+u;if(par[n])continue;
    if(stencil?!access.openCell(x0+u,z0+v,color):!line(xx(i),zz(i),xx(n),zz(n)))continue;
    if((xx(n)-ax)**2+(zz(n)-az)**2>radius*radius)continue;
    par[n]=i+1;queue[tail++]=n;
   }
  }
  if(!par[goal])return null;
  let p=goal;const rev=[[bx,bz]];
  while(p!==seed){rev.push([xx(p),zz(p)]);p=par[p]-1;}
  rev.push([xx(seed),zz(seed)],[ax,az]);rev.reverse();
  const result=[];let len=0,k=0;
  while(k<rev.length-1){
   let j=rev.length-1;while(j>k+1&&!line(...rev[k],...rev[j]))j--;
   if(!line(...rev[k],...rev[j]))return null;
   len+=Math.hypot(rev[j][0]-rev[k][0],rev[j][1]-rev[k][1]);if(len>budget)return null;
   if(j<rev.length-1)result.push(rev[j]);k=j;
  }
  return result;
 };return reach;
}
// A displaced, smaller grain can be wholly covered by a different material.
// Test the actual disks, not their authored cells; still allow a partial
// overlap with exposed rim. Cheap mask rejects most single-colour buckets.
function r11CoveredID(id,color){
 const g=id*3,p=id*4,r=grain[g],x=position[p],z=position[p+2],rad=.08+maxCreep;
 const x0=Math.max(0,cellX(x-rad)),x1=Math.min(cellCountX-1,cellX(x+rad)),z0=Math.max(0,cellZ(z-rad)),z1=Math.min(cellCountZ-1,cellZ(z+rad));
 for(let row=z0;row<=z1;row++)for(let col=x0;col<=x1;col++){const b=row*cellCountX+col;if(!(restCellTones[b]&~(1<<color)))continue;
  for(let n=restingHeads[b];n!==-1;n=next[n]){if(status[n]!==0||grain[n*3+1]===color)continue;
   const dr=grain[n*3]-r-1e-7;if(dr<=0)continue;
   if((position[n*4]-x)**2+(position[n*4+2]-z)**2<dr*dr)return true;
  }
 }return false;
}
function r11CoveredAt(x,z,color){
 let found=false,open=false;groundInCircle(x,z,1e-5,id=>{if(grain[id*3+1]===color){found=true;if(!r11CoveredID(id,color))open=true;}});
 return found&&!open;
}
function r11IntakeRoute(p,bx,bz,color,id=-1){
 if(id<0?r11CoveredAt(bx,bz,color):r11CoveredID(id,color))return null;
 const c=r11Context(p,color), mx=p.mouthX,mz=p.mouthZ;
 const d=Math.hypot(mx-bx,mz-bz);if(d>1.18)return null;
 const straight=materialRay(mx,mz,bx,bz,color);
 // Existing direct, physically continuous mouth/hose route; old direct
 // approach to the target is also valid if mouth->target is actually clear.
 if(c.arm===undefined)c.arm=materialRay(p.x,p.z,mx,mz,color)?1:0;
 if(straight&&(c.arm===1||visible(p.x,p.z,bx,bz,color)))return r11Straight;
 if(c.arm===0){
   const arm=Math.hypot(p.x-mx,p.z-mz),budget=Math.min(arm+.36,rig.reachMax*stage.robotScale+.12);
   const af=r11Field(p.x,p.z,color,budget+.08);c.arm=af&&af(mx,mz,budget)?1:-1;
 }
 if(c.arm<0)return null;if(straight)return r11Straight;
 // Curved aspiration is a local lip action, never a path to the far side
 // of a region. A detour may add at most .30 world units, within real field.
 if(d>.63)return null;
 if(c.field===null)c.field=r11Field(mx,mz,color,.92)||false;
 return c.field?c.field(bx,bz,Math.min(.88,d+.30)):null;
}
function r11CanIntake(p,bx,bz,color,grainY=0){
 if(!Number.isFinite(p.mouthX+p.mouthY+p.mouthZ+p.mouthYaw))return false;
 const dx=bx-p.mouthX,dz=bz-p.mouthZ,si=Math.sin(p.mouthYaw),co=Math.cos(p.mouthYaw);
 const ac=dx*co-dz*si,dep=dx*si+dz*co,inter=Math.max(0,p.mouthY-grainY)/Math.tan(p.pitch||rig.mouthPitch);
 const core=1.18*smooth(1-Math.hypot(ac/.58,(dep-inter)/.54));
 return core>.20&&r11IntakeRoute(p,bx,bz,color)!==null;
}
const pickLocalX=new Float64Array(total),pickLocalZ=new Float64Array(total);`);
 one('  const { pose: vacuum, color, flights } = vehicle;', '  r11Ctx=null;const { pose: vacuum, color, flights } = vehicle;');
 one('const shielding=vehicle.accessRecovery?Math.max(bodyShield,localFront):bodyShield;', 'const shielding=Math.max(bodyShield,localFront);');
 const old='if (pressure <= 0 || (vehicle.accessRecovery? !nozzleAccess(vacuum,position[p],position[p+2],color):(!visible(vacuum.x,vacuum.z,position[p],position[p+2],color)||!materialRay(mouthX,mouthZ,position[p],position[p+2],color)))) continue;';
 one(old,`if(pressure<=0)continue;
        // Outside the local lip preserve established sweep behavior. Within
        // physical lift range use connected material access from the start.
        const nearLip=core>.15||localFront>.22;
        let r11Via=r11Straight;
        if(nearLip){r11Via=r11IntakeRoute(vacuum,position[p],position[p+2],color,id);if(r11Via===null)continue;}
        else if(r11CoveredID(id,color)||(vehicle.accessRecovery?!nozzleAccess(vacuum,position[p],position[p+2],color):(!visible(vacuum.x,vacuum.z,position[p],position[p+2],color)||!materialRay(mouthX,mouthZ,position[p],position[p+2],color))))continue;`);
 one('const roll = Math.min(Math.max(0, maxCreep - creep[id]), rollSpeed * timeStep);','const roll = r11Via.length?0:Math.min(Math.max(0, maxCreep - creep[id]), rollSpeed * timeStep);');
 // A completed robot may be paused on a sparse inherited contact. Even in
 // robot-pass-through mode the ground-roll segment must not push sand into
 // its footprint. That does NOT forbid a genuine vertical lift at the lip
 // for a grain already underneath it. Preserve collision-on behavior.
 one('if(leavingBodies.size&&rolledIntoDeparting(position[p],position[p+2],position[p]+dx,position[p+2]+dz,grain[id*3])){liftCharge[id]=charge;continue;}',
 `const r11BlockedRoll=leavingBodies.size&&rolledIntoDeparting(position[p],position[p+2],position[p]+dx,position[p+2]+dz,grain[id*3]);
        if(r11BlockedRoll&&!(typeof allowRobotPassThrough!=='undefined'&&allowRobotPassThrough&&core>.20
          &&rolledIntoDeparting(position[p],position[p+2],position[p],position[p+2],grain[id*3]))){liftCharge[id]=charge;continue;}`);
 // A peer may share or cross a robot's footprint, but ground sand must
 // not be rolled beneath that peer. The real body pose remains authoritative.
 // Check endpoints against exactly the same footprint and deep thresholds
 // used by groundBlocked; inherited contact may persist or clear, never
 // gain an extra contact/deep grain through another robot's suction roll.
 const peerHelper=`// Exact open rectangle crossing by the proposed ground-roll segment.
function r11RollSlab(ax,az,bx,bz,hw,hl){
 let lo=0,hi=1,dx=bx-ax,dz=bz-az;
 if(Math.abs(dx)<1e-12){if(Math.abs(ax)>=hw)return false;}else{const t=(-hw-ax)/dx,u=(hw-ax)/dx;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>=hi)return false;}
 if(Math.abs(dz)<1e-12){if(Math.abs(az)>=hl)return false;}else{const t=(-hl-az)/dz,u=(hl-az)/dz;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>=hi)return false;}
 return true;
}
function r11RollRounded(ax,az,bx,bz,hw,hl,r){
 if(r11RollSlab(ax,az,bx,bz,hw+r,hl)||r11RollSlab(ax,az,bx,bz,hw,hl+r))return true;
 const dx=bx-ax,dz=bz-az,d2=dx*dx+dz*dz;
 for(const x of [-hw,hw])for(const z of [-hl,hl]){
  const t=d2?clamp(((x-ax)*dx+(z-az)*dz)/d2,0,1):0;
  if((x-ax-t*dx)**2+(z-az-t*dz)**2<r*r)return true;
 }
 return false;
}
function r11PeerRollClear(peers,ax,az,bx,bz,r){
 if(ax===bx&&az===bz)return true;
 const hu=rig.halfWidth*stage.robotScale,hv=rig.halfLength*stage.robotScale,bound=hu+hv+r;
 for(const p of peers){
  if(Math.min(ax,bx)>p.x+bound||Math.max(ax,bx)<p.x-bound||Math.min(az,bz)>p.z+bound||Math.max(az,bz)<p.z-bound)continue;
  const dx=bx-p.x,dz=bz-p.z,ux=dx*p.co-dz*p.si,vz=dx*p.si+dz*p.co;
  const ox=ax-p.x,oz=az-p.z,ou=ox*p.co-oz*p.si,ov=ox*p.si+oz*p.co;
  // Do not turn a near miss into a new wheel contact or a shallow
  // inherited contact into a deep grain. Swept test also handles corners.
  const before=Math.max(0,Math.abs(ou)-hu)**2+Math.max(0,Math.abs(ov)-hv)**2<r*r;
  const after=Math.max(0,Math.abs(ux)-hu)**2+Math.max(0,Math.abs(vz)-hv)**2<r*r;
  if(!before){if(after||r11RollRounded(ou,ov,ux,vz,hu,hv,r))return false;}
  else if(!(Math.abs(ou)<hu-.03&&Math.abs(ov)<hv-.03)&&r11RollSlab(ou,ov,ux,vz,hu-.03,hv-.03))return false;
 }
 return true;
}
`;
 one('function pickUp(vehicle) {',peerHelper+'function pickUp(vehicle) {');
 one('  r11Ctx=null;const { pose: vacuum, color, flights } = vehicle;',`  r11Ctx=null;const { pose: vacuum, color, flights } = vehicle;
  const r11Peers=vehicles.filter(v=>v!==vehicle).map(v=>({x:v.pose.x,z:v.pose.z,co:Math.cos(v.pose.yaw),si:Math.sin(v.pose.yaw)}));`);
 one('const canRoll = !overlapsBody(vacuum.x, vacuum.z, bodySin, bodyCos, position[p] + dx,',
      'const canRoll = !r11BlockedRoll && r11PeerRollClear(r11Peers,position[p],position[p+2],position[p]+dx,position[p+2]+dz,grain[id*3]+.012) && !overlapsBody(vacuum.x, vacuum.z, bodySin, bodyCos, position[p] + dx,');
 one('age: 0, channel, detaching: seam > 0.25 || core > 0.42, detour: 0,','age: 0, channel, r11Bent:r11Via.length>0, r11Via:r11Via.length?r11Via.slice():null, detaching: seam > 0.25 || core > 0.42, detour: 0,');
 one('const dx = cos * channel - inward * pitchCos * sin - relativeX;\n    const dz = -sin * channel - inward * pitchCos * cos - relativeZ;',`let dx=cos*channel-inward*pitchCos*sin-relativeX,dz=-sin*channel-inward*pitchCos*cos-relativeZ;
    if(grainFlight.r11Via){
      const path=grainFlight.r11Via;while(path.length){const q=path[path.length-1];if(Math.hypot(q[0]-position[p],q[1]-position[p+2])>.027)break;path.pop();}
      if(!path.length||materialRay(position[p],position[p+2],vacuum.mouthX,vacuum.mouthZ,vehicle.color))grainFlight.r11Via=null;
      else {const q=path[path.length-1];dx=q[0]-position[p];dz=q[1]-position[p+2];}
    }`);
 // A bent particle's actual swept sphere, not an infinite vertical column.
 // The controller already proved a connected material route before lift.
 // Treating an authored cell as opaque even well *above* the settled bed
 // can otherwise trap a grain against the lip of a moving vacuum.
 one('function flyToNozzle(vehicle) {', `function r11SweepFree(x,y,z,u,v,w,r,color){
  if(Math.min(y,v)>.25)return true;
  const dx=u-x,dy=v-y,dz=w-z,d2=dx*dx+dy*dy+dz*dz;if(d2<1e-15)return true;
  const pad=maxCreep+.08+r;
  const x0=Math.max(0,cellX(Math.min(x,u)-pad)),x1=Math.min(cellCountX-1,cellX(Math.max(x,u)+pad));
  const z0=Math.max(0,cellZ(Math.min(z,w)-pad)),z1=Math.min(cellCountZ-1,cellZ(Math.max(z,w)+pad));
  for(let row=z0;row<=z1;row++)for(let col=x0;col<=x1;col++){const b=row*cellCountX+col;if(!(restCellTones[b]&~(1<<color)))continue;
    for(let n=restingHeads[b];n!==-1;n=next[n]){if(status[n]!==0||grain[n*3+1]===color)continue;
     const q=n*4,rx=position[q]-x,ry=position[q+1]-y,rz=position[q+2]-z,t=Math.min(1,(rx*dx+ry*dy+rz*dz)/d2);
     if(t<=0)continue; // existing contact moving outward is allowed
     const sep=r*.78+grain[n*3]-.0002;
     if((rx-dx*t)**2+(ry-dy*t)**2+(rz-dz*t)**2<sep*sep)return false;
    }
  }return true;
}
function flyToNozzle(vehicle) {`);
 one('    const relativeX = position[p] - vacuum.mouthX;', '    const r11Y0=position[p+1];const relativeX = position[p] - vacuum.mouthX;');
 one('    contactWithBed(grainFlight, -sin, -cos);',`    contactWithBed(grainFlight, -sin, -cos);
    if(grainFlight.r11Bent){
      const ox=vacuum.mouthX+relativeX,oz=vacuum.mouthZ+relativeZ;
      if(!r11SweepFree(ox,r11Y0,oz,position[p],position[p+1],position[p+2],radius,vehicle.color)){
        position[p]=ox;position[p+2]=oz;grainFlight.vx=grainFlight.vz=0;
        if(!r11SweepFree(ox,r11Y0,oz,ox,position[p+1],oz,radius,vehicle.color)){position[p+1]=r11Y0;grainFlight.vy=0;}
      }
    }`);
 return s;
};
