// Unit tests for a real pose-space search in narrow geometries.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const f=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const src=Function(f('sand-planner.js')+f('sand-egress.js')+';return sandVacuumPlanner+sandVacuumEgress')();
const solve=Function('blocked','angleDelta','stage',src+'; return findKinematicEgress');
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const stage={artWidth:8,artDepth:8,dockZ:7};
// OBB against each axis-aligned wall; half-width=.432 and half-length=.594
// match standalone's scaled chassis. Add margin to wall overlap.
function collision(walls){
  return (x,z,yaw,margin=.0)=>{
    if(Math.abs(x)>6||Math.abs(z)>6)return true;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const across=[c,-s],along=[s,c],w=.432+margin,l=.594+margin;
    for(const [cx,cz,a,b] of walls){
      if([[1,0],[0,1],across,along].every(([ax,az])=>{
        const robot=Math.abs(ax*c-az*s)*w+Math.abs(ax*s+az*c)*l;
        return Math.abs((cx-x)*ax+(cz-z)*az)<robot+Math.abs(ax)*a+Math.abs(az)*b;
      }))return true;
    }
    return false;
  };
}
const bay=[[-1.60,.9,.99,1.4],[1.60,.9,.99,1.4],[0,2.4,2.6,.25]];
const open=collision(bay),initial={x:0,z:.6,yaw:0};
const route=solve(open,delta,stage)(initial,0);assert.ok(route?.length,'must reverse out of bay without pivot');
assert.ok(route.at(-1).z<-.5,'must move back through passage');
for(let i=0;i<route.length;i++) {
 const p=route[i],before=i?route[i-1]:initial;
 assert.equal(open(p.x,p.z,p.yaw,.008),false,'route must not penetrate obstacles');
 assert.ok(Math.hypot(p.x-before.x,p.z-before.z)<=.066);
 assert.ok(Math.abs(delta(before.yaw,p.yaw))<=.10);
}
const sealed=collision([...bay,[0,-.8,2.6,.25]]);
const impossible=solve(sealed,delta,stage)(initial,0);
assert.equal(impossible,null,'completely enclosed chassis must not loop');
console.log('PASS narrow bay rear egress ('+route.length+' samples), collisions, smooth arcs, and closed bay returns null.');

