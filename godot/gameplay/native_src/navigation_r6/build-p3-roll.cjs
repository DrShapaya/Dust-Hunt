const fs=require('fs');const [src,out]=process.argv.slice(2);let s=fs.readFileSync(src,'utf8');function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);}
r('function pickUp(vehicle) {',`
// Ground grains move continuously toward another intake. Do not let that motion put one
// inside a leaving chassis. Clip the entire ground-roll segment against its expanded OBB;
// conservative corner bound, with untouched ordinary suction when the chassis is clear.
function rolledIntoDeparting(ax,az,bx,bz,r){
 if(!leavingBodies.size)return false;
 const hx=rig.halfWidth*stage.robotScale+r+.012,hz=rig.halfLength*stage.robotScale+r+.012;
 for(const j of leavingBodies){
   const mx=(ax+bx)*.5-j.x,mz=(az+bz)*.5-j.z;if(Math.abs(mx)>hx+hz+Math.abs(bx-ax)*.5||Math.abs(mz)>hx+hz+Math.abs(bz-az)*.5)continue;
   const co=Math.cos(j.yaw),si=Math.sin(j.yaw),x=(ax-j.x)*co-(az-j.z)*si,z=(ax-j.x)*si+(az-j.z)*co;
   const dx=(bx-ax)*co-(bz-az)*si,dz=(bx-ax)*si+(bz-az)*co;let lo=0,hi=1;
   if(Math.abs(dx)<1e-12){if(Math.abs(x)>hx)continue;}else{const t=(-hx-x)/dx,u=(hx-x)/dx;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>hi)continue;}
   if(Math.abs(dz)<1e-12){if(Math.abs(z)>hz)continue;}else{const t=(-hz-z)/dz,u=(hz-z)/dz;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>hi)continue;}
   return true;
 }return false;
}
function pickUp(vehicle) {`);
r('        const canRoll = !overlapsBody',`        if(leavingBodies.size&&rolledIntoDeparting(position[p],position[p+2],position[p]+dx,position[p+2]+dz,grain[id*3])){liftCharge[id]=charge;continue;}
        const canRoll = !overlapsBody`);fs.writeFileSync(out,s,{flag:'wx'});

