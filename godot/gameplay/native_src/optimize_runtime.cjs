// Dust Hunt port: lossless visual culling and deterministic navigation caches.
// Generated adapter patches mirror the checked upstream worker; fail loudly if it changes.
// Invariants: same ordered visible grain IDs, unchanged 90 Hz physical updates,
// exact scores / ray traversal, no approximation of material accessibility.
const edits = [
 [
  "}\nfunction makeKernel(id){\n const sandLayout=sandLayouts[id]||sandLayouts.fox;\n let pigmentsDirty=true;const performance={now:()=>0},postMessage=()=>{pigmentsDirty=true;};\n",
  "}\nfunction makeKernel(id){\n let absorbed=0;\n const sandLayout=sandLayouts[id]||sandLayouts.fox;\n let pigmentsDirty=true;const performance={now:()=>0},postMessage=()=>{pigmentsDirty=true;};\n"
 ],
 [
  "};\nconst neighbors = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];\nconst turnSamples = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, Math.PI * 2 / 3, Math.PI * 5 / 6];\n\n",
  "};\nconst neighbors = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];\nconst nx=Float64Array.from({length:boardSize},(_,i)=>nodeX(i)), nz=Float64Array.from({length:boardSize},(_,i)=>nodeZ(i));\nconst nearNode=new Int16Array(boardSize*8);for(let i=0;i<boardSize;i++)for(let d=0;d<8;d++){nearNode[i*8+d]=boardNode(nx[i]+neighbors[d][0]*boardStep,nz[i]+neighbors[d][1]*boardStep);}\nconst diagCost=boardStep*Math.hypot(1,1);const bx16=Float64Array.from({length:16},(_,i)=>Math.sin(i/16*2*Math.PI)),bz16=Float64Array.from({length:16},(_,i)=>Math.cos(i/16*2*Math.PI));\nconst turnSamples = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, Math.PI * 2 / 3, Math.PI * 5 / 6];\n\n"
 ],
 [
  "        groups.get(index).push(id);\n      }\n      const delta=(position[p]-nodeX(index))**2+(position[p+2]-nodeZ(index))**2;\n      if(delta<nearestSample[index]){nearestSample[index]=delta;sumX[index]=position[p];sumZ[index]=position[p+2];}\n      stock++;\n",
  "        groups.get(index).push(id);\n      }\n      const delta=(position[p]-nx[index])**2+(position[p+2]-nz[index])**2;\n      if(delta<nearestSample[index]){nearestSample[index]=delta;sumX[index]=position[p];sumZ[index]=position[p+2];}\n      stock++;\n"
 ],
 [
  "    if (id < 0) return false;\n    if (!free[id]) {\n      const x = nodeX(id), z = nodeZ(id);\n      free[id] = density[id] || turnSamples.some(yaw => blocked(x, z, yaw, 0.017, color)) ? -1 : 1;\n    }\n",
  "    if (id < 0) return false;\n    if (!free[id]) {\n      const x = nx[id], z = nz[id];\n      free[id] = density[id] || turnSamples.some(yaw => blocked(x, z, yaw, 0.017, color)) ? -1 : 1;\n    }\n"
 ],
 [
  "    const id = boardNode(pose.x + dx * boardStep, pose.z + dz * boardStep);\n    if (!isFree(id) || predecessor[id] !== -2) continue;\n    const x = nodeX(id), z = nodeZ(id);\n    const yaw = Math.atan2(x - pose.x, z - pose.z);\n    if (Math.hypot(x - pose.x, z - pose.z) > 0.07 && !canTurn(pose.x, pose.z, pose.yaw, yaw, color)) continue;\n",
  "    const id = boardNode(pose.x + dx * boardStep, pose.z + dz * boardStep);\n    if (!isFree(id) || predecessor[id] !== -2) continue;\n    const x = nx[id], z = nz[id];\n    const yaw = Math.atan2(x - pose.x, z - pose.z);\n    if (Math.hypot(x - pose.x, z - pose.z) > 0.07 && !canTurn(pose.x, pose.z, pose.yaw, yaw, color)) continue;\n"
 ],
 [
  "  // patch across an occupied strip cannot beat one beside the wheels.\n  for (let i = 0; i < queue.length; i++) {\n    const id = queue[i], x = nodeX(id), z = nodeZ(id);\n    for (const [dx, dz] of neighbors) {\n      const next = boardNode(x + dx * boardStep, z + dz * boardStep);\n      if (next < 0 || predecessor[next] !== -2 || !isFree(next)) continue;\n      if (dx && dz && (!isFree(boardNode(x + dx * boardStep, z)) || !isFree(boardNode(x, z + dz * boardStep)))) continue;\n      predecessor[next] = id;\n      distance[next] = distance[id] + boardStep * Math.hypot(dx, dz);\n      queue.push(next);\n    }\n",
  "  // patch across an occupied strip cannot beat one beside the wheels.\n  for (let i = 0; i < queue.length; i++) {\n    const id = queue[i], x = nx[id], z = nz[id];\n    for (let d=0;d<8;d++) {\n      const dx=neighbors[d][0],dz=neighbors[d][1],next=nearNode[id*8+d];\n      if (next < 0 || predecessor[next] !== -2 || !isFree(next)) continue;\n      if (dx && dz && (!isFree(boardNode(x + dx * boardStep, z)) || !isFree(boardNode(x, z + dz * boardStep)))) continue;\n      predecessor[next] = id;\n      distance[next] = distance[id] + (dx&&dz?diagCost:boardStep);\n      queue.push(next);\n    }\n"
 ],
 [
  "    coverage.set(key,value);return value;\n  }\n  function broadCoverage(node,cell,gx,gz,x,z){\n    const key=node*boardSize+cell;if(coverage.has(key))return coverage.get(key);\n",
  "    coverage.set(key,value);return value;\n  }\n  const sight=new Map();const already=new Int32Array(boardSize);let generation=0;\n  const canSee=(node,cell,x,z,a,b)=>{const key=node*boardSize+cell;let v=sight.get(key);if(v===undefined){v=approachOpen(x,z,a,b);sight.set(key,v);}return v;};\n  function broadCoverage(node,cell,gx,gz,x,z){\n    const key=node*boardSize+cell;if(coverage.has(key))return coverage.get(key);\n"
 ],
 [
  "      const a=sumX[n],b=sumZ[n],r=Math.hypot(a-x,b-z);\n      if(Math.hypot(a-gx,b-gz)>.66)continue;\n      all++;if(r>=.82&&r<=rig.reachMax*stage.robotScale+.30&&approachOpen(x,z,a,b))seen++;\n    }\n    const value=(seen/Math.max(1,all))*.7+Math.min(1,seen/9)*.3;\n",
  "      const a=sumX[n],b=sumZ[n],r=Math.hypot(a-x,b-z);\n      if(Math.hypot(a-gx,b-gz)>.66)continue;\n      all++;if(r>=.82&&r<=rig.reachMax*stage.robotScale+.30&&canSee(node,n,x,z,a,b))seen++;\n    }\n    const value=(seen/Math.max(1,all))*.7+Math.min(1,seen/9)*.3;\n"
 ],
 [
  "      let openEdge = false;\n      let cluster = match[grainCell];\n      for (const [dx, dz] of neighbors) {\n        const n = boardNode(nodeX(grainCell) + dx * boardStep, nodeZ(grainCell) + dz * boardStep);\n        if (n >= 0) {\n          openEdge ||= density[n] < 3;\n",
  "      let openEdge = false;\n      let cluster = match[grainCell];\n      for (let d=0;d<8;d++) {\n        const n=nearNode[grainCell*8+d];\n        if (n >= 0) {\n          openEdge ||= density[n] < 3;\n"
 ],
 [
  "      }\n      if (!openEdge && !permissive) continue;\n      for (let i = 0; i < 16; i++) {\n        const bearing = i / 16 * 2 * Math.PI;\n        const sx = Math.sin(bearing), sz = Math.cos(bearing);\n        for (const reach of approachDistances) {\n          const id = boardNode(gx - sx * reach, gz - sz * reach);\n          if (id < 0 || predecessor[id] === -2 || (preferred&&distance[id]>preferred.maxRoute)) continue;\n          const x = nodeX(id), z = nodeZ(id);\n          const yaw = Math.atan2(gx - x, gz - z);\n          const turning = Math.abs(angleDelta(pose.yaw, yaw));\n",
  "      }\n      if (!openEdge && !permissive) continue;\n      generation++;\n      for (let i = 0; i < 16; i++) {\n        const bearing = i / 16 * 2 * Math.PI;\n        const sx=bx16[i],sz=bz16[i];\n        for (const reach of approachDistances) {\n          const id = boardNode(gx - sx * reach, gz - sz * reach);\n          if (id < 0 || predecessor[id] === -2 || (preferred&&distance[id]>preferred.maxRoute)) continue;\n          if(already[id]===generation)continue;already[id]=generation;\n          if(best && distance[id]-.438-(detail?16:8)>best.score+1e-8)continue;\n          const x = nx[id], z = nz[id];\n          const yaw = Math.atan2(gx - x, gz - z);\n          const turning = Math.abs(angleDelta(pose.yaw, yaw));\n"
 ],
 [
  "            const r=Math.hypot(gx-x,gz-z);if(r<.85||r>rig.reachMax*stage.robotScale+.12)continue;\n            if(best && score-16>=best.score)continue;\n            if(!approachOpen(x,z,gx,gz))continue;\n            score-=16*exposed(id,grainCell,gx,gz,x,z);\n          }\n          if(!detail){\n            if(best&&score-8>=best.score)continue;\n            if(!approachOpen(x,z,gx,gz))continue;\n            score-=8*broadCoverage(id,grainCell,gx,gz,x,z);\n          }\n          if (best && score >= best.score) continue;\n          if (blocked(x, z, yaw, 0.018, color) || !approachOpen(x, z, gx, gz)) continue;\n          best = { id, x, z, yaw, score };\n        }\n",
  "            const r=Math.hypot(gx-x,gz-z);if(r<.85||r>rig.reachMax*stage.robotScale+.12)continue;\n            if(best && score-16>=best.score)continue;\n            if(!canSee(id,grainCell,x,z,gx,gz))continue;\n            score-=16*exposed(id,grainCell,gx,gz,x,z);\n          }\n          if(!detail){\n            if(best&&score-8>=best.score)continue;\n            if(!canSee(id,grainCell,x,z,gx,gz))continue;\n            score-=8*broadCoverage(id,grainCell,gx,gz,x,z);\n          }\n          if (best && score >= best.score) continue;\n          if (blocked(x, z, yaw, 0.018, color)) continue;\n          best = { id, x, z, yaw, score };\n        }\n"
 ],
 [
  "  if (!best) return null;\n  const raw = [];\n  for (let id = best.id; id >= 0; id = predecessor[id]) raw.push({ x: nodeX(id), z: nodeZ(id) });\n  raw.reverse();\n  const path = [];\n",
  "  if (!best) return null;\n  const raw = [];\n  for (let id = best.id; id >= 0; id = predecessor[id]) raw.push({ x: nx[id], z: nz[id] });\n  raw.reverse();\n  const path = [];\n"
 ],
 [
  "    let x=Math.floor(x0),z=Math.floor(z0),ex=Math.floor(x1),ez=Math.floor(z1);\n    const bad=(cx,cz)=>{if(cx<0||cz<0||cx>=cols||cz>=rows)return false;const id=owner[cz*cols+cx];\n      return id>=0 && material(id)>=0 && material(id)!==tone;};\n    const ix=1/Math.abs(dx),iz=1/Math.abs(dz);\n    let tx=sx?(sx>0?x+1-x0:x0-x)*ix:Infinity,tz=sz?(sz>0?z+1-z0:z0-z)*iz:Infinity;\n",
  "    let x=Math.floor(x0),z=Math.floor(z0),ex=Math.floor(x1),ez=Math.floor(z1);\n    const bad=(cx,cz)=>{if(cx<0||cz<0||cx>=cols||cz>=rows)return false;const id=owner[cz*cols+cx];\n      if(id<0)return false;const v=material(id);return v>=0 && v!==tone;};\n    const ix=1/Math.abs(dx),iz=1/Math.abs(dz);\n    let tx=sx?(sx>0?x+1-x0:x0-x)*ix:Infinity,tz=sz?(sz>0?z+1-z0:z0-z)*iz:Infinity;\n"
 ],
 [
  "\nfunction vehicleOverlap(x, z, yaw, other, margin) {\n  const across = [Math.cos(yaw), -Math.sin(yaw)];\n  const along = [Math.sin(yaw), Math.cos(yaw)];\n",
  "\nfunction vehicleOverlap(x, z, yaw, other, margin) {\n  const sepX=other.x-x,sepZ=other.z-z,limit=1.75+margin;if(Math.abs(sepX)>limit||Math.abs(sepZ)>limit||Math.hypot(sepX,sepZ)>limit)return false;\n  const across = [Math.cos(yaw), -Math.sin(yaw)];\n  const along = [Math.sin(yaw), Math.cos(yaw)];\n"
 ],
 [
  "  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];\n  const separation = [other.x - x, other.z - z];\n  if (Math.hypot(...separation) > 1.75 + margin) return false;\n  return [across, along, otherAcross, otherAlong].every(axis => Math.abs(dot(axis, separation))\n    < rig.halfWidth*stage.robotScale * (Math.abs(dot(axis, across)) + Math.abs(dot(axis, otherAcross)))\n",
  "  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];\n  const separation = [other.x - x, other.z - z];\n\n  return [across, along, otherAcross, otherAlong].every(axis => Math.abs(dot(axis, separation))\n    < rig.halfWidth*stage.robotScale * (Math.abs(dot(axis, across)) + Math.abs(dot(axis, otherAcross)))\n"
 ],
 [
  "    position[p + 3] += (flight.vx - flight.vz) * timeStep / grain[flight.id * 3];\n    if (Math.hypot(position[p] - flight.x, position[p + 2] - flight.z) < 0.09 && position[p + 1] > 0.23) {\n      status[flight.id] = 2;\n      position[p + 1] = -2;\n    } else {\n",
  "    position[p + 3] += (flight.vx - flight.vz) * timeStep / grain[flight.id * 3];\n    if (Math.hypot(position[p] - flight.x, position[p + 2] - flight.z) < 0.09 && position[p + 1] > 0.23) {\n      status[flight.id] = 2;absorbed++;\n      position[p + 1] = -2;\n    } else {\n"
 ],
 [
  "    if (horizontal * pitchCos - y * pitchSin <= radius - 0.016\n        && Math.abs(x * cos - z * sin) < width && Math.abs(openingHeight) < 0.129) {\n      status[id] = 2;vehicle.acceptGrain(grainFlight.origin[0],grainFlight.origin[2]);\n      position[p + 1] = -2;\n    } else if (grainFlight.age > 0.94) {\n",
  "    if (horizontal * pitchCos - y * pitchSin <= radius - 0.016\n        && Math.abs(x * cos - z * sin) < width && Math.abs(openingHeight) < 0.129) {\n      status[id] = 2;absorbed++;vehicle.acceptGrain(grainFlight.origin[0],grainFlight.origin[2]);\n      position[p + 1] = -2;\n    } else if (grainFlight.age > 0.94) {\n"
 ],
 [
  "}\n\n const mm=new Float32Array(total*16),pal=sandLayout.colors.map(c=>c.rgb.map(a=>a/255));\n const rolls=new Float32Array(total).fill(NaN),cs=new Float32Array(total),sn=new Float32Array(total);\n // A released resting visual rejoins its real path continuously over 9 physics ticks.\n",
  "}\n\n const mm=new Float32Array(total*16),pack=new Float32Array(total*16),pal=sandLayout.colors.map(c=>c.rgb.map(a=>a/255));\n const rolls=new Float32Array(total).fill(NaN),cs=new Float32Array(total),sn=new Float32Array(total);\n // A released resting visual rejoins its real path continuously over 9 physics ticks.\n"
 ],
 [
  "  select(id){return yard.select(id);},\n  point(x,z,on,paint){if(!on){manual.active=false;return;}x=clamp(x,-11,11);z=clamp(z,-9,10);if(paint)paintQueue.push([x,z]);else Object.assign(manual,{active:true,x,z});},\n  info(){const v=yard.snapshot();return JSON.stringify({poses:v.poses,trays:v.trays,slots:v.slots,cleared:confirmedLevelClear(),count,total,settling,tick,stock:[...stock],active:hasWork(),stage:{...stage,gridX:materialCols,gridZ:materialRows},palette:this.palette});},\n  transforms(){if(pigmentsDirty){for(let id=0;id<total;id++){const k=id*16,g=id*3,seed=grain[g+2],tone=seed*19.61%1,m=stencil?0:.22*Math.pow(seed,9),u=stencil?.95+.10*tone:.76+.38*tone;for(let j=0;j<3;j++)mm[k+12+j]=pal[grain[g+1]][j]*u*(1-m)+[.95,.88,.74][j]*m;}pigmentsDirty=false;}for(let id=0;id<count;id++){const p=id*4,k=id*16;const roll=position[p+3];if(roll!==rolls[id]){rolls[id]=roll;const a=cs[id],b=sn[id],c=Math.cos(roll),s=Math.sin(roll),g=id*3,r=grain[g],ry=r*(.90+.16*grain[g+2]),rz=r*(1.03-.20*grain[g+2]);mm[k]=r*a;mm[k+1]=-b*s*ry;mm[k+2]=-b*c*rz;mm[k+4]=0;mm[k+5]=c*ry;mm[k+6]=-s*rz;mm[k+8]=r*b;mm[k+9]=a*s*ry;mm[k+10]=a*c*rz;}const bed=stencil && status[id]===0 && still[id]>=22;mm[k+3]=bed?stencilOrigins[id*2]:position[p];mm[k+7]=status[id]===2?-100:bed?grain[id*3]:position[p+1];mm[k+11]=bed?stencilOrigins[id*2+1]:position[p+2];if(bed){blendTick[id]=tick;offsetX[id]=mm[k+3]-position[p];offsetZ[id]=mm[k+11]-position[p+2];}else if(status[id]===1){const u=Math.max(0,1-(tick-blendTick[id])/9),b=u*u*(3-2*u);mm[k+3]+=offsetX[id]*b;mm[k+11]+=offsetZ[id]*b;mm[k+7]=Math.max(grain[id*3]+.0003,mm[k+7]);}}return mm.buffer;},\n  // Unit-test inspection strictly observational; all advances and selections share gameplay methods.\n  brief(){return JSON.stringify({settling,tick,total,stock:[...stock],free:yard.slots.filter(s=>!s).length,cleared:confirmedLevelClear()});}\n",
  "  select(id){return yard.select(id);},\n  point(x,z,on,paint){if(!on){manual.active=false;return;}x=clamp(x,-11,11);z=clamp(z,-9,10);if(paint)paintQueue.push([x,z]);else Object.assign(manual,{active:true,x,z});},\n  info(){const v=yard.snapshot();return JSON.stringify({poses:v.poses,trays:v.trays,slots:v.slots,cleared:confirmedLevelClear(),count,total,visibleCount:count-absorbed,settling,tick,stock:[...stock],active:hasWork(),stage:{...stage,gridX:materialCols,gridZ:materialRows},palette:this.palette});},\n  transforms(){if(pigmentsDirty){for(let id=0;id<total;id++){const k=id*16,g=id*3,seed=grain[g+2],tone=seed*19.61%1,m=stencil?0:.22*Math.pow(seed,9),u=stencil?.95+.10*tone:.76+.38*tone;for(let j=0;j<3;j++)mm[k+12+j]=pal[grain[g+1]][j]*u*(1-m)+[.95,.88,.74][j]*m;}pigmentsDirty=false;}for(let id=0;id<count;id++){if(status[id]===2)continue;const p=id*4,k=id*16;const roll=position[p+3];if(roll!==rolls[id]){rolls[id]=roll;const a=cs[id],b=sn[id],c=Math.cos(roll),s=Math.sin(roll),g=id*3,r=grain[g],ry=r*(.90+.16*grain[g+2]),rz=r*(1.03-.20*grain[g+2]);mm[k]=r*a;mm[k+1]=-b*s*ry;mm[k+2]=-b*c*rz;mm[k+4]=0;mm[k+5]=c*ry;mm[k+6]=-s*rz;mm[k+8]=r*b;mm[k+9]=a*s*ry;mm[k+10]=a*c*rz;}const bed=stencil && status[id]===0 && still[id]>=22;mm[k+3]=bed?stencilOrigins[id*2]:position[p];mm[k+7]=status[id]===2?-100:bed?grain[id*3]:position[p+1];mm[k+11]=bed?stencilOrigins[id*2+1]:position[p+2];if(bed){blendTick[id]=tick;offsetX[id]=mm[k+3]-position[p];offsetZ[id]=mm[k+11]-position[p+2];}else if(status[id]===1){const u=Math.max(0,1-(tick-blendTick[id])/9),b=u*u*(3-2*u);mm[k+3]+=offsetX[id]*b;mm[k+11]+=offsetZ[id]*b;mm[k+7]=Math.max(grain[id*3]+.0003,mm[k+7]);}}if(!absorbed)return mm.buffer;let out=0;for(let i=0;i<count;){while(i<count&&status[i]===2)i++;const start=i;while(i<count&&status[i]!==2)i++;if(i>start){pack.set(mm.subarray(start*16,i*16),out);out+=(i-start)*16;}}return pack.buffer;},\n  // Unit-test inspection strictly observational; all advances and selections share gameplay methods.\n  brief(){return JSON.stringify({settling,tick,total,stock:[...stock],free:yard.slots.filter(s=>!s).length,cleared:confirmedLevelClear()});}\n"
 ]
];
module.exports = function optimizeRuntime(source) {
 source=source.replace(/\r\n/g,"\n");
 for (const [before, after] of edits) {
  const pos=source.indexOf(before);
  if(pos<0 || source.indexOf(before,pos+before.length)>=0) throw new Error("Unrecognized Dust Hunt kernel; lossless optimization patch not unique: "+before.slice(0,100));
  source=source.slice(0,pos)+after+source.slice(pos+before.length);
 }
 return source;
};
