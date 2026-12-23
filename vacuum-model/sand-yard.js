// Shared world units for art, physics, the dock and the camera.
function sandStage(layout) {
  const scale=1.30, robotScale=.90, m=layout.mask;
  const originalWidth=m?(layout.fitToScene?Math.min(7.72,8.53*m.width/m.height*.88):7.72):11.6;
  const artWidth=originalWidth*scale, artDepth=m?artWidth*m.height/m.width/.88:6.6*scale;
  const side=Math.max(artWidth,artDepth)+.64, dockZ=side/2+1.50;
  return {scale,robotScale,artWidth,artDepth,side,dockZ,rackZ:dockZ+2.55};
}
// Queue, dock leases and presentation motion run on the same fixed clock as the grains.
// Shared, pure factory: the worker receives its source and has no DOM dependency.
function createSandYard(colors,dockZ=5.15) {
  const phaseTime = { transfer: 0.62, docked: 0.19, fade: 0.48 };
  const slotX = [-5.2, -2.6, 0, 2.6, 5.2], rackZ=dockZ+2.55;
  const slots = slotX.map(() => null);
  const ease = v => { const t=Math.max(0, Math.min(1,v)); return t*t*(3-2*t); };
  const jobs = Array.from({length:9}, (_, id) => {
    const col = id%3, row = Math.floor(id/3);
    return {id, col, color:(row*(colors === 3 ? 1 : 3)+col)%colors, phase:'queue', age:0,
      x:(col-1)*3.1, z:rackZ+row*2.15, rank:row, slot:-1, controller:null, yaw:Math.PI};
  });
  const queued = col => jobs.filter(j=>j.col === col && j.phase === 'queue');
  function select(id) {
    const j = jobs[id], s = slots.indexOf(null);
    if (!j || j.phase !== 'queue' || queued(j.col)[0] !== j || s < 0) return false;
    j.phase='transfer'; j.slot=s; slots[s]=j; j.age=0; j.fromX=j.x; j.fromZ=j.z;
    queued(j.col).forEach((item, rank) => { item.rank = rank; });
    return true;
  }
  function advance(dt, settled, start, done) {
    for (const j of jobs) {
      j.age += dt;
      if(j.phase==='queue') {
        const target=rackZ+j.rank*2.15;
        j.z += (target-j.z)*(1-Math.exp(-dt*12));
        if(Math.abs(target-j.z)<0.002) j.z=target;
      } else if(j.phase==='transfer') {
        const t=ease(j.age/phaseTime.transfer);
        j.x=j.fromX+(slotX[j.slot]-j.fromX)*t; j.z=j.fromZ+(dockZ-j.fromZ)*t;
        if(t===1){ j.phase='docked'; j.age=0; }
      } else if(j.phase==='docked' && settled && j.age>=phaseTime.docked) {
        const controller=start(j);
        if(controller){ j.controller=controller; j.phase='working'; j.age=0; }
      } else if(j.phase==='working' && done(j)) {
        const p=j.controller.pose;
        j.x=p.x; j.z=p.z; j.yaw=p.yaw; j.exitYaw=p.yaw; j.exitZ=p.z;
        j.roll=p.leftRoll; j.phase='exit'; j.age=0; j.controller=null;
      } else if(j.phase==='exit') {
        const t=ease(j.age/0.55), d=Math.atan2(Math.sin(Math.PI-j.exitYaw),Math.cos(Math.PI-j.exitYaw));
        j.yaw=j.exitYaw+d*t;
        j.z -= Math.min(8,j.age*6)*dt; j.roll=(j.roll||0)+Math.min(8,j.age*6)*dt/0.22;
        if(j.age>=phaseTime.fade && j.slot!==-1) { slots[j.slot]=null; j.slot=-1; }
        if(j.z < -55){ j.phase='gone'; }
      }
    }
  }
  function snapshot() {
    const poses=[],trays=[];
    for(const j of jobs) {
      if(j.phase==='gone') continue;
      const p=j.controller?.pose;
      const reach=j.phase==='queue'?0.88:1.25, height=0.32;
      const riding=['queue','transfer','docked'].includes(j.phase);
      const alpha=j.phase==='exit'?1-ease(j.age/phaseTime.fade):1;
      const tx=riding?j.x:slotX[j.slot], tz=riding?j.z:dockZ;
      const shift=j.phase==='transfer'?ease(j.age/phaseTime.transfer):0;
      const baseY=j.phase==='queue'?-.12:j.phase==='transfer'?-.12+.11*shift:-.01;
      if(riding||j.slot!==-1) trays.push({id:j.id,color:j.color,x:tx,z:tz,baseY,alpha});
      const lane=p?Math.max(Math.abs(p.x-tx)/1.02,Math.abs(p.z-tz)/1.04):0;
      const lift=riding?baseY+.105:p?(.095*(1-ease((lane-.30)/.95))):0;
      poses.push({lift,id:j.id,col:j.col,rank:j.rank,slot:j.slot,phase:j.phase,color:j.color,
        ...(p || {x:j.x,z:j.z,yaw:j.yaw,flow:0,headAngle:0,headReach:reach,swivel:0,height,pitch:Math.PI/3,
          mouthX:j.x+Math.sin(j.yaw)*reach*.90,mouthZ:j.z+Math.cos(j.yaw)*reach*.90,mouthY:height*.90,mouthYaw:j.yaw,
          leftRoll:j.roll||0,rightRoll:j.roll||0})});
    }
    return {poses,trays, slots: slots.map(j=>j && ({id:j.id,color:j.color,alpha:j.phase==='exit'?1-ease(j.age/phaseTime.fade):
        j.phase==='transfer'?ease(j.age/0.22):1}))};
  }
  return {jobs,slots,select,advance,snapshot,hasWork:()=>jobs.some(j=>(!['gone','queue'].includes(j.phase)&&!(j.phase==='working'&&j.controller?.pose?.waiting)) ||
    (j.phase==='queue' && Math.abs(j.z-(rackZ+j.rank*2.15))>0.001))};
}
