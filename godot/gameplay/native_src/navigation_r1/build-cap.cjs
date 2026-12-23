const fs=require('fs');let s=fs.readFileSync('raster-empty.cjs','utf8');function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);}
r('function materialRay(ax,az,bx,bz,color){',`
// Fix a stale endpoint only, never an intervening wall. The unchanged authored supercover
// must see the prefix. Across the final tiny cap use the CURRENT positions and true foreign
// grain radii; both sides of the nozzle narrow to the actual exposed grain surface.
function displacedEndpoint(ax,az,bx,bz,color,wide){
  if(!stencil||stock[color]>192||access.ray(bx,bz,bx,bz,color))return false;
  let id=-1;groundInCircle(bx,bz,1e-5,n=>{if(grain[n*3+1]===color)id=n;});if(id<0)return false;
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.02)return false;
  const radius=grain[id*3],shift=Math.hypot(stencilOrigins[id*2]-bx,stencilOrigins[id*2+1]-bz);
  if(shift>.19)return false;
  const ux=dx/len,uz=dz/len,cap=Math.min(len,.20,Math.max(.055,shift+radius+.018)),ox=wide?uz*Math.min(.09,.1*len):0,oz=wide?-ux*Math.min(.09,.1*len):0;
  const px=bx-cap*ux,pz=bz-cap*uz,ex=bx-radius*.85*ux,ez=bz-radius*.85*uz;
  for(let k=wide?-1:0;k<=(wide?1:0);k++){const sx=ax+k*ox,sz=az+k*oz,qx=px+k*ox,qz=pz+k*oz;
    if(!access.ray(sx,sz,qx,qz,color)||!flagRay(sx,sz,qx,qz,color)||!flagRay(qx,qz,ex,ez,color))return false;}
  return true;
}
function materialRay(ax,az,bx,bz,color){`);
r('access.ray(ax,az,bx,bz,color)||tailPhysicalRay(ax,az,bx,bz,color)', 'access.ray(ax,az,bx,bz,color)||tailPhysicalRay(ax,az,bx,bz,color)||displacedEndpoint(ax,az,bx,bz,color,false)');
r('if(access.clear(ax,az,bx,bz,color))return true;', 'if(access.clear(ax,az,bx,bz,color)||displacedEndpoint(ax,az,bx,bz,color,true))return true;');
fs.writeFileSync('raster-cap.cjs',s);
