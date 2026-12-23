// Bounded pose-space recovery for the narrow bays where the conservative
// omnidirectional flood cannot even start. Coordinates are physical world units.
const sandVacuumEgress = String.raw`
function findKinematicEgress(pose,color,avoided=[]){
  const origin={x:pose.x,z:pose.z,yaw:pose.yaw,parent:null,trail:[],cost:0};
  const positive=a=>((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  const key=p=>Math.round(p.x/.14)+':'+Math.round(p.z/.14)+':'+Math.round(positive(p.yaw)/.18)%35;
  const seen=new Set([key(origin)]),queue=[origin],seedFree=new Int8Array(boardSize);
  // Each transition is integrated along its physical arc, not teleported from
  // one coarse pose to another. Reverse is legal even where a pivot is not.
  const drives=[];
  for(const gear of [-1,1])for(const turn of [0,-.8,.8,-1.45,1.45])drives.push({gear,turn});
  drives.push({gear:0,turn:-1},{gear:0,turn:1});
  const fits=(x,z,yaw,margin=.008)=>boardNode(x,z)>=0&&!blocked(x,z,yaw,margin,color);
  function seed(p){
    // Use the same all-orientation grid requirement as chooseStation.
    // Probe close nodes only, to avoid choosing a station just out of reach.
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
      const n=boardNode(p.x+dx*boardStep,p.z+dz*boardStep);if(n<0)continue;
      const x=nodeX(n),z=nodeZ(n);
      const yaw=Math.atan2(x-p.x,z-p.z),len=Math.hypot(x-p.x,z-p.z);
      if(avoided.some(q=>Math.hypot(q.x-x,q.z-z)<.26))continue;
      if(!seedFree[n])seedFree[n]=turnSamples.some(y=>!fits(x,z,y,.017))?-1:1;
      if(seedFree[n]<0)continue;
      if(len>.07&&!canTurn(p.x,p.z,p.yaw,yaw,color))continue;
      const steps=Math.max(1,Math.ceil(len/.08));
      let clear=true;for(let i=1;i<=steps;i++){
        if(!fits(p.x+(x-p.x)*i/steps,p.z+(z-p.z)*i/steps,yaw,.012)){clear=false;break;}
      }
      if(clear)return true;
    }
    return false;
  }
  // Breadth-first exploration: bounded work, shortest discrete maneuver.
  // Never run this when merely unable to see a remaining color from an
  // already-accessible grid; the controller owns the one-attempt budget.
  for(let i=0;i<queue.length && i<1800;i++){
    const p=queue[i];
    if(p!==origin&&Math.hypot(p.x-origin.x,p.z-origin.z)>.30&&seed(p)){
      const segments=[];
      for(let q=p;q.parent;q=q.parent)segments.unshift(q.trail);
      return segments.flat();
    }
    if(p.cost>=22||Math.hypot(p.x-origin.x,p.z-origin.z)>3.2)continue;
    for(const d of drives){
      let {x,z,yaw}=p;
      const trail=[];
      for(let j=0;j<5;j++){
        const change=d.gear?d.gear*d.turn*.065:d.turn*.088;
        x+=Math.sin(yaw+change*.5)*d.gear*.065;
        z+=Math.cos(yaw+change*.5)*d.gear*.065;
        yaw+=change;
        if(!fits(x,z,yaw)){trail.length=0;break;}
        trail.push({x,z,yaw});
      }
      if(!trail.length)continue;
      const next={x,z,yaw,parent:p,trail,cost:p.cost+1},k=key(next);
      if(seen.has(k))continue;
      seen.add(k);queue.push(next);
    }
  }
  return null;
}
`;

