// The planner samples actual free space. A strip, an island and a recolored
// patch are all approached through their nearest reachable edge.
const sandVacuumPlanner = String.raw`
const boardStep = 0.30;
const boardMinX = -10.2;
const boardMinZ = -8.1;
const boardCols = 69;
// Seven parked vacuums occupy most of the front. The fox needs a clear
// travel lane behind the parked row as well as the one beside the sand.
const boardRows = 63;
const boardSize = boardCols * boardRows;
const driveHalfWidth = () => Math.max(6.5,stage.artWidth/2+2.06);
const driveTop = () => -Math.max(6,stage.artDepth/2+2.2);
const driveBottom = () => Math.min(10.55,Math.max(8,stage.dockZ+1.25));
const insideDriveArea = (x,z) => Math.abs(x)<=driveHalfWidth() && z>=driveTop() && z<=driveBottom();
const nodeX = id => boardMinX + (id % boardCols + 0.5) * boardStep;
const nodeZ = id => boardMinZ + (Math.floor(id / boardCols) + 0.5) * boardStep;
const boardNode = (x, z) => {
  const col = Math.floor((x - boardMinX) / boardStep);
  const row = Math.floor((z - boardMinZ) / boardStep);
  return col < 0 || col >= boardCols || row < 0 || row >= boardRows ? -1 : row * boardCols + col;
};
const neighbors = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const turnSamples = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, Math.PI * 2 / 3, Math.PI * 5 / 6];

function canTurn(x, z, from, to, color, margin = 0.008) {
  const sweep = angleDelta(from, to);
  const steps = Math.max(1, Math.ceil(Math.abs(sweep) / 0.16));
  for (let step = 1; step <= steps; step++) {
    if (blocked(x, z, from + sweep * step / steps, margin, color)) return false;
  }
  return true;
}

function chooseStation(pose, color, avoided, preferred=null) {
  const density = new Uint16Array(boardSize);
  const match = new Uint16Array(boardSize);
  const sumX = new Float32Array(boardSize);
  const sumZ = new Float32Array(boardSize);
  const nearestSample=new Float32Array(boardSize).fill(Infinity);
  // Keep the actual sample points for small color details. The nearest path to
  // a coarse mixed cell may see only one grain at a grazing angle.
  const groups=new Map();
  let stock = 0;
  for (let id = 0; id < count; id++) {
    if (status[id] !== 0) continue;
    const p = id * 4;
    const index = boardNode(position[p], position[p + 2]);
    if (index < 0) continue;
    density[index]++;
    if (grain[id * 3 + 1] === color) {
      match[index]++;
      if(stock<512){
        if(!groups.has(index))groups.set(index,[]);
        groups.get(index).push(id);
      }
      const delta=(position[p]-nodeX(index))**2+(position[p+2]-nodeZ(index))**2;
      if(delta<nearestSample[index]){nearestSample[index]=delta;sumX[index]=position[p];sumZ[index]=position[p+2];}
      stock++;
    }
  }
  const free = new Int8Array(boardSize);
  function isFree(id) {
    if (id < 0) return false;
    if (!free[id]) {
      const x = nodeX(id), z = nodeZ(id);
      free[id] = density[id] || turnSamples.some(yaw => blocked(x, z, yaw, 0.017, color)) ? -1 : 1;
    }
    return free[id] === 1;
  }
  const clear = (ax, az, bx, bz) => {
    const span = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(bx - ax, bz - az);
    const samples = Math.ceil(span / 0.13);
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      if (blocked(ax + (bx - ax) * t, az + (bz - az) * t, yaw, 0.012, color)) return false;
    }
    return true;
  };
  const predecessor = new Int32Array(boardSize).fill(-2);
  const distance = new Float32Array(boardSize).fill(Infinity);
  const queue = [];
  const origin = boardNode(pose.x, pose.z);
  if (origin < 0) return null;
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const id = boardNode(pose.x + dx * boardStep, pose.z + dz * boardStep);
    if (!isFree(id) || predecessor[id] !== -2) continue;
    const x = nodeX(id), z = nodeZ(id);
    const yaw = Math.atan2(x - pose.x, z - pose.z);
    if (Math.hypot(x - pose.x, z - pose.z) > 0.07 && !canTurn(pose.x, pose.z, pose.yaw, yaw, color)) continue;
    if (!clear(pose.x, pose.z, x, z)) continue;
    distance[id] = Math.hypot(x - pose.x, z - pose.z);
    predecessor[id] = -1;
    queue.push(id);
  }
  queue.sort((a, b) => distance[a] - distance[b]);
  if(!queue.length)return { trapped:true };
  // Eight-connected flood. Distance is tracked along the routed path, so a
  // patch across an occupied strip cannot beat one beside the wheels.
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i], x = nodeX(id), z = nodeZ(id);
    for (const [dx, dz] of neighbors) {
      const next = boardNode(x + dx * boardStep, z + dz * boardStep);
      if (next < 0 || predecessor[next] !== -2 || !isFree(next)) continue;
      if (dx && dz && (!isFree(boardNode(x + dx * boardStep, z)) || !isFree(boardNode(x, z + dz * boardStep)))) continue;
      predecessor[next] = id;
      distance[next] = distance[id] + boardStep * Math.hypot(dx, dz);
      queue.push(next);
    }
  }
  // Test exact source material cells, never assume a sparse/coarse mixed cell is passable.
  const approachOpen=(ax,az,bx,bz)=>visible(ax,az,bx,bz,color);
  let best = null;
  const detail=stock<=512, coverage=new Map();
  function exposed(node,cell,gx,gz,x,z){
    const key=node*boardSize+cell;if(coverage.has(key))return coverage.get(key);
    let all=0,seen=0;
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
      const group=groups.get(cell+dz*boardCols+dx);if(!group)continue;
      for(const i of group){const a=position[i*4],b=position[i*4+2];
        if((a-gx)**2+(b-gz)**2>.72**2)continue;
        all++;const r=Math.hypot(a-x,b-z);
        if(r>=.82 && r<=rig.reachMax*stage.robotScale+.12 && approachOpen(x,z,a,b))seen++;
      }
    }
    const value=seen/Math.max(1,all);
    coverage.set(key,value);return value;
  }
  function broadCoverage(node,cell,gx,gz,x,z){
    const key=node*boardSize+cell;if(coverage.has(key))return coverage.get(key);
    let all=0,seen=0;
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
      const n=cell+dz*boardCols+dx;if(n<0||n>=boardSize||!match[n])continue;
      const a=sumX[n],b=sumZ[n],r=Math.hypot(a-x,b-z);
      if(Math.hypot(a-gx,b-gz)>.66)continue;
      all++;if(r>=.82&&r<=rig.reachMax*stage.robotScale+.30&&approachOpen(x,z,a,b))seen++;
    }
    const value=(seen/Math.max(1,all))*.7+Math.min(1,seen/9)*.3;
    coverage.set(key,value);return value;
  }
  const approachDistances = [1.18, 1.48, 1.81, 2.13];
  for (const permissive of [false, true]) {
    for (let grainCell = 0; grainCell < boardSize; grainCell++) {
      if (!match[grainCell]) continue;
      const gx = sumX[grainCell];
      const gz = sumZ[grainCell];
      if(preferred&&Math.hypot(gx-preferred.x,gz-preferred.z)>preferred.radius+.18)continue;
      let openEdge = false;
      let cluster = match[grainCell];
      for (const [dx, dz] of neighbors) {
        const n = boardNode(nodeX(grainCell) + dx * boardStep, nodeZ(grainCell) + dz * boardStep);
        if (n >= 0) {
          openEdge ||= density[n] < 3;
          cluster += match[n];
        }
      }
      if (!openEdge && !permissive) continue;
      for (let i = 0; i < 16; i++) {
        const bearing = i / 16 * 2 * Math.PI;
        const sx = Math.sin(bearing), sz = Math.cos(bearing);
        for (const reach of approachDistances) {
          const id = boardNode(gx - sx * reach, gz - sz * reach);
          if (id < 0 || predecessor[id] === -2 || (preferred&&distance[id]>preferred.maxRoute)) continue;
          const x = nodeX(id), z = nodeZ(id);
          const yaw = Math.atan2(gx - x, gz - z);
          const turning = Math.abs(angleDelta(pose.yaw, yaw));
          const repeated = avoided.reduce((penalty, spot) => penalty + (
            Math.hypot(x - spot.x, z - spot.z) < 0.49 && Math.abs(angleDelta(spot.yaw, yaw)) < 0.92 ? 1 : 0), 0);
          // A station that could not aim at any grain is not an efficient
          // front merely because its coarse representative is nearby.
          const emptyPenalty=avoided.reduce((sum,spot)=>sum+(spot.empty&&Math.hypot(x-spot.x,z-spot.z)<.60&&Math.abs(angleDelta(spot.yaw,yaw))<1.10?1:0),0);
          const isolated = stock > 60 && cluster < 10 ? (10 - cluster) * 0.09 : 0;
          let score = distance[id] + turning * 0.32 + Math.min(7.5, 2.9 * repeated) + Math.min(20,emptyPenalty*9)
            + Math.abs(Math.hypot(gx - x, gz - z) - 1.30) * 0.29 - Math.min(115, cluster) * 0.0038 + isolated;
          // Never prefer a grazing line over a station with a face-on view of an
          // exposed detail. Score only physically attainable nozzle distances.
          if(detail){
            const r=Math.hypot(gx-x,gz-z);if(r<.85||r>rig.reachMax*stage.robotScale+.12)continue;
            if(best && score-16>=best.score)continue;
            if(!approachOpen(x,z,gx,gz))continue;
            score-=16*exposed(id,grainCell,gx,gz,x,z);
          }
          if(!detail){
            if(best&&score-8>=best.score)continue;
            if(!approachOpen(x,z,gx,gz))continue;
            score-=8*broadCoverage(id,grainCell,gx,gz,x,z);
          }
          if (best && score >= best.score) continue;
          if (blocked(x, z, yaw, 0.018, color) || !approachOpen(x, z, gx, gz)) continue;
          best = { id, x, z, yaw, score };
        }
      }
    }
    if (best) break;
  }
  if (!best) return null;
  const raw = [];
  for (let id = best.id; id >= 0; id = predecessor[id]) raw.push({ x: nodeX(id), z: nodeZ(id) });
  raw.reverse();
  const path = [];
  let start = pose;
  for (let i = 0; i < raw.length;) {
    let end = raw.length - 1;
    while (end > i && !clear(start.x, start.z, raw[end].x, raw[end].z)) end--;
    path.push(raw[end]);
    start = raw[end];
    i = end + 1;
  }
  return { path, yaw: best.yaw, detail };
}
`;
