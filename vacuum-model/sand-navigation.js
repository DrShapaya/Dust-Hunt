// Navigation, chassis and nozzle share the worker clock with the sand.
const sandVacuumNavigation = String.raw`
const rig = sandVacuumRig;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function makeVacuumController(color, id, x, z, yaw) {
  const pose = {
    x, z, yaw, color, flow: 0, leftRoll: 0, rightRoll: 0,
    headAngle: 0, headReach: 1.25, swivel: 0, pitch: rig.mouthPitch, height: rig.mouthHeight + 0.05,
  };
  const mouthVelocity = { x: 0, y: 0, z: 0 };
  const flights = [];
  const laneWidth = 0.20;
  const laneCount = 14;
  const edge = new Float32Array(laneCount);
  const density = new Uint16Array(laneCount);
  const lateral = new Float32Array(laneCount);
  const depth = new Float32Array(laneCount);
  const lanes = [];
  const servo = { headAngle: 0, headReach: 0, swivel: 0, height: 0 };
  const goal = {
    headAngle: 0, headReach: 1.25, swivel: 0, height: rig.mouthHeight + 0.05,
  };
  const joints = [
    ['headAngle', 47, 13.5, 1.90], ['headReach', 49, 14, 1.15], ['swivel', 52, 14.5, 1.85],
    ['height', 48, 15, 0.33],
  ];
  // Same-color jobs share the real amount of sand left, not a fictional capacity.
  let launched = false;
  let pickupCredit = 0;
  let station = null;
  let working = false;
  let workYaw = yaw;
  let speed = 0;
  let steer = 0;
  let senseIn = 0;
  let planIn = 0;
  let dry = 0;
  let emptyTime = 0;
  let stalled = 0;
  let retreat = 0;
  let waitKey=null, wakeAt=0, escapeBudget=3, egressKey=null;
  let workingTime = 0;
  let nearest = Infinity;
  let scan = 0;
  let direction = 1;
  let aimLane = -1;
  const avoid = [];
  const trail = [{ x, z, yaw }];
  const recovery = [];
  let recoverySpeed = 0;
  const tightSpots = [];
  let waypoint = null;
  let bestDistance = Infinity;
  let noProgress = 0;
  let localHold = 0;
  let localRetry = 0;
  let localBudget=2, focusId=-1, focusStarted=0, lastActualPickup=0;
  let visibleNear=0, hasTarget=false;
  // Preserve the established dense-stencil sweep. Sparse local-tail repair
  // is enabled for freely traversable stripes and small open-pattern boards;
  // large masks use the existing exact-residual strategy.
  const cleanupLocal=!stencil||total<2000;
  const focusSkip=new Map();
  const exposure=new Map(), tailCooldown=new Map(), recentRemoved=new Map();
  let tailFocus=null, localRetargetIn=0;
  const tailCell=(x,z)=>Math.round(x/.36)+':'+Math.round(z/.36);
  let lastFocus = -1;
  let trafficRetry = 0;
  let yieldAgainAt = 0;
  const localX = (x, z) => Math.cos(workYaw) * x - Math.sin(workYaw) * z;
  const localZ = (x, z) => -Math.sin(workYaw) * x - Math.cos(workYaw) * z;

  const controller = {
    id, color, pose, mouthVelocity, flights, localX, localZ,
    get launched() { return launched; },
    get needsWake(){return pose.waiting && (stock[color]===0||trafficKey(controller)!==waitKey);},
    get remaining() { return stock[color]; },
    get finished() { return stock[color] === 0 && flights.length === 0 && speed < 0.018
      && !retreat && recovery.length === 0 && Math.abs(steer) < 0.018
      && Object.values(servo).every(value => Math.abs(value) < 0.018); },
    get pickupCredit() { return pickupCredit; },
    launch() { launched = true; },
    takeGrain() { stock[color]--; pickupCredit--; dry = 0;if(!cleanupLocal)escapeBudget=3; },
    acceptGrain(x,z) {
      if(!cleanupLocal)return;
      dry=0;escapeBudget=3;localBudget=2;lastActualPickup=tick;
      if(Number.isFinite(x)&&Number.isFinite(z)){
        for(let i=avoid.length-1;i>=0;i--)if(avoid[i].empty&&Math.hypot(avoid[i].x-pose.x,avoid[i].z-pose.z)<1.9)avoid.splice(i,1);
        recentRemoved.set(tailCell(x,z),{x,z,at:tick});
        if(tailFocus&&Math.hypot(x-tailFocus.x,z-tailFocus.z)<=tailFocus.radius+.1)tailFocus.expires=tick+720;
      }
    },
    noteExposed(id,pressure) {
      // Only a grain actually inside the active field and both unobstructed
      // material rays is a previously worked residual.
      if(cleanupLocal&&pressure>=.19)exposure.set(id,tick);
    },
    changeCount(delta,returnedId=-1) {
      if(cleanupLocal&&returnedId>=0)exposure.set(returnedId,tick-18);
      if (stock[color] === 0 && delta > 0) {
        working = false;
        station = null;
        planIn = 0;
      }
      stock[color] += delta;
      senseIn = 0;
    },
    frontWeight(x, z) {
      if (!working || !Number.isFinite(nearest)) return 0.86;
      const lane = laneAt(localX(x, z) - localX(pose.x, pose.z));
      const forward = localZ(pose.x, pose.z) - localZ(x, z);
      const margin = 0.64 - (forward - Math.min(edge[lane], nearest + 0.30));
      return 0.38 + 0.62 * smooth(margin / 0.26);
    },
    update,
    yieldTo(approaching) {
      if ((!pose.waiting && !controller.finished) || !launched || tick < yieldAgainAt) return false;
      const moved = findExitArc(approaching);
      if (moved) {yieldAgainAt=tick+360;pose.waiting=false;delete pose.waitReason;planIn=0;}
      return moved;
    },
  };

  function laneAt(across) {
    return clamp(Math.floor(across / laneWidth + laneCount / 2), 0, laneCount - 1);
  }

  function updateMouth() {
    const heading = pose.yaw + pose.headAngle;
    const x = pose.x + Math.sin(heading) * pose.headReach * stage.robotScale;
    const z = pose.z + Math.cos(heading) * pose.headReach * stage.robotScale;
    if (pose.mouthX !== undefined) {
      mouthVelocity.x = (x - pose.mouthX) / timeStep;
      mouthVelocity.y = (pose.height * stage.robotScale - pose.mouthY) / timeStep;
      mouthVelocity.z = (z - pose.mouthZ) / timeStep;
    }
    pose.mouthX = x;
    pose.mouthY = pose.height * stage.robotScale;
    pose.mouthZ = z;
    pose.mouthYaw = heading + pose.swivel;
  }
  updateMouth();

  function sense(preferred=null) {
    edge.fill(Infinity);
    density.fill(0);
    lateral.fill(0);
    depth.fill(0);
    const originX = localX(pose.x, pose.z);
    const originZ = localZ(pose.x, pose.z);
    // Samples along the full useful width of the intake, from the leading
    // face. No fixed row or fixed direction is associated with a color.
    const samples = [];visibleNear=0;
    for (let id = 0; id < count; id++) {
      if (status[id] !== 0 || grain[id * 3 + 1] !== color) continue;
      const p = id * 4;
      const dx = position[p] - pose.x;
      const dz = position[p + 2] - pose.z;
      if(preferred&&Math.hypot(position[p]-preferred.x,position[p+2]-preferred.z)>preferred.radius)continue;
      if (dx * dx + dz * dz > 9.0 || !visible(pose.x,pose.z,position[p],position[p+2],color)) continue;
      const across = localX(position[p], position[p + 2]) - originX;
      const forward = originZ - localZ(position[p], position[p + 2]);
      if (forward < (Math.abs(across) > 0.62 ? 0.26 : 0.39) || forward > 2.85 || Math.abs(across) > 1.32) continue;
      const lane = laneAt(across);
      edge[lane] = Math.min(edge[lane], forward);
      samples.push([lane, across, forward]);if(forward<=2.1)visibleNear++;
    }
    for (const [lane, across, forward] of samples) {
      if (forward - edge[lane] > 0.32) continue;
      density[lane]++;
      lateral[lane] += across;
      depth[lane] += forward;
    }
    lanes.length = 0;
    nearest = Infinity;
    for (let lane = 0; lane < laneCount; lane++) {
      if (!density[lane]) continue;
      const across = lateral[lane] / density[lane];
      const forward = edge[lane] * 0.82 + depth[lane] / density[lane] * 0.18;
      nearest = Math.min(nearest, forward);
      lanes.push({ lane, across, forward, mass: density[lane] });
    }
  }

  function aim() {
    let best;
    let first;
    const directionYaw = angleDelta(pose.yaw, workYaw);
    for (const target of lanes) {
      if (target.forward > nearest + 0.62) continue;
      const depth = Math.max(0.33, target.forward - goal.height / Math.tan(rig.mouthPitch));
      const angle = directionYaw + Math.atan2(target.across, depth);
      const reach = Math.hypot(target.across, depth);
      if (Math.abs(angle) > 1.31 || reach > rig.reachMax + 0.37) continue;
      const parallel = direction * (target.across - scan);
      const priority = (target.forward - nearest) * 1.85 - Math.min(20, target.mass) * 0.013;
      const candidate = { ...target, reach, angle, priority };
      if (!first || priority < first.priority) first = candidate;
      if (parallel < -0.13) continue;
      const cost = priority + Math.abs(parallel - 0.16) * 0.84 - (target.lane === aimLane && dry < 0.47 ? 0.13 : 0);
      if (!best || cost < best.cost) best = { ...candidate, cost };
    }
    if (!best && first) {
      direction *= -1;
      best = first;
    }
    if (dry > 0.60 && first) best = first;
    if (!best) return false;
    aimLane = best.lane;
    const nozzleAcross = localX(pose.mouthX, pose.mouthZ) - localX(pose.x, pose.z);
    scan += clamp(nozzleAcross - scan, -0.29, 0.29) * 0.67;
    goal.headAngle = clamp(best.angle, -1.17, 1.17);
    goal.headReach = clamp(best.reach/stage.robotScale, 0.81, rig.reachMax);
    goal.swivel = clamp(angleDelta(pose.yaw + goal.headAngle, workYaw) * 0.82, -0.61, 0.61);
    goal.height = rig.mouthHeight + (Math.abs(best.across) > 0.78 ? -0.012 : 0.013)
      + clamp(speed, 0, 0.8) * 0.026;
    return true;
  }

  function aimAtNearbyGrain(smallOnly=false,preferred=null) {
    // At a fork in the stencil a few grains can be beside the nominal
    // working lanes. Clear those with the hose before moving the wheels.
    let best, candidates=0;
    if(cleanupLocal)for(const [id,until] of focusSkip)if(until<=tick)focusSkip.delete(id);
    if(cleanupLocal&&focusId>=0&&status[focusId]===0&&tick-focusStarted>108){
      focusSkip.set(focusId,tick+135);focusId=-1;
    }
    for (let id = 0; id < count; id++) {
      if (status[id] !== 0 || grain[id * 3 + 1] !== color) continue;
      const p = id * 4;
      const dx = position[p] - pose.x;
      const dz = position[p + 2] - pose.z;
      if(preferred&&Math.hypot(position[p]-preferred.x,position[p+2]-preferred.z)>preferred.radius)continue;
      const distance2 = dx * dx + dz * dz;
      if (distance2 < 0.53 || distance2 > (rig.reachMax + 0.36) ** 2) continue;
      if(!visible(pose.x,pose.z,position[p],position[p+2],color))continue;
      const bearing = angleDelta(pose.yaw, Math.atan2(dx, dz));
      if (Math.abs(bearing) > (cleanupLocal?1.17:1.24)) continue;
      const distance = Math.sqrt(distance2);
      const liftLead = (stage.robotScale*(rig.mouthHeight-.008) - position[p + 1]) / Math.tan(rig.mouthPitch);
      const wanted = clamp((distance - Math.max(0.035, liftLead))/stage.robotScale, 0.81, rig.reachMax);
      const error = Math.abs(distance - wanted*stage.robotScale - liftLead);
      if (error > 0.29) continue;
      const a=pose.yaw+bearing,reach=wanted*stage.robotScale;
      // The exact future mouth, not merely the robot center, must see this grain.
      if(cleanupLocal&&!materialRay(pose.x+Math.sin(a)*reach,pose.z+Math.cos(a)*reach,position[p],position[p+2],color))continue;
      candidates++;
      if(smallOnly&&candidates>96)return false;
      if(cleanupLocal&&focusSkip.has(id))continue;
      const cost = Math.abs(bearing - pose.headAngle) * 0.37 + Math.abs(wanted - pose.headReach) * 0.21
        + error * 0.85 - (cleanupLocal&&id===focusId ? 1.3:0) + (id === lastFocus && dry > 0.85 ? (cleanupLocal?.16:.32) : 0);
      if (!best || cost < best.cost) best = { id, bearing, wanted, cost };
    }
    if (!best) return false;
    if(cleanupLocal&&focusId!==best.id){focusId=best.id;focusStarted=tick;}
    lastFocus = best.id;
    goal.headAngle = best.bearing;
    goal.headReach = best.wanted;
    goal.swivel = 0;
    goal.height = rig.mouthHeight - 0.008;
    return true;
  }

  function countTail(patch,radius=patch.radius){
    let n=0;
    groundInCircle(patch.x,patch.z,radius,id=>{if(grain[id*3+1]===color)n++;});
    return n;
  }
  function finishTail(failed=false){
    if(!tailFocus)return;
    const patch=tailFocus;
    if(failed){
      for(const [id] of exposure){
        if(status[id]!==0)continue;
        if(Math.hypot(position[id*4]-patch.x,position[id*4+2]-patch.z)<=patch.radius+.18)tailCooldown.set(id,tick+450);
      }
    }
    tailFocus=null;localHold=0;hasTarget=false;
  }
  function validateTail(){
    if(!tailFocus)return false;
    const n=countTail(tailFocus);
    if(!n){
      const inFlight=flights.some(f=>Math.hypot(f.origin[0]-tailFocus.x,f.origin[2]-tailFocus.z)<=tailFocus.radius);
      // Ground is already clear. Allow the physics to finish the flight
      // while navigation proceeds; a returned grain is remembered below.
      if(inFlight&&tick<tailFocus.expires){finishTail(false);replan();return true;}
      finishTail(inFlight);replan();return true;
    }
    if(tick>tailFocus.expires){finishTail(true);replan();return true;}
    return false;
  }
  function findTail(force=false){
    let best;
    // Previously exposed particles are retained for a short working patch,
    // supplemented by close neighbors of genuine successful captures.
    for(const [key,p] of recentRemoved){
      if(tick-p.at>360||Math.hypot(p.x-pose.x,p.z-pose.z)>2.6){recentRemoved.delete(key);continue;}
      if(tick-p.at<18)continue;
      groundInCircle(p.x,p.z,.39,id=>{
        if(grain[id*3+1]===color&&!exposure.has(id))exposure.set(id,p.at);
      });
    }
    for(const [id,last] of exposure){
      if(status[id]!==0||tick-last>540){exposure.delete(id);tailCooldown.delete(id);continue;}
      if(tick-last<18||((tailCooldown.get(id)??0)>tick))continue;
      const x=position[id*4],z=position[id*4+2],d=Math.hypot(x-pose.x,z-pose.z);
      if(d>2.70||d<.62)continue;
      const mouthGap=Math.hypot(x-pose.mouthX,z-pose.mouthZ);
      if(!force&&(d<1.90||mouthGap<.76))continue;
      const patch={id,x,z,radius:.52,maxRoute:4.2,expires:tick+810};
      const n=countTail(patch,.39);
      if(!n||n>30)continue;
      const score=d*.70+mouthGap*.30+n*.018;
      if(!best||score<best.score)best={...patch,score};
    }
    return best||null;
  }
  function drive(desiredHeading, desiredSpeed) {
    const error = angleDelta(pose.yaw, desiredHeading);
    const targetSteer = clamp(error * 4.1, -2.35, 2.35);
    steer += clamp(targetSteer - steer, -8.4 * timeStep, 8.4 * timeStep);
    const wanted = desiredSpeed * smooth((1.17 - Math.abs(error)) / 0.93);
    speed += clamp(wanted - speed, -3.2 * timeStep, 2.25 * timeStep);
    const nextYaw = pose.yaw + steer * timeStep;
    const travel = speed * timeStep;
    const x = pose.x + Math.sin(nextYaw) * travel;
    const z = pose.z + Math.cos(nextYaw) * travel;
    if (!blocked(x, z, nextYaw, 0, color)) {
      const steeringTravel = steer * timeStep * rig.wheelTrackHalf;
      pose.leftRoll += (travel + steeringTravel) / rig.wheelRadius;
      pose.rightRoll += (travel - steeringTravel) / rig.wheelRadius;
      pose.x = x;
      pose.z = z;
      pose.yaw = nextYaw;
      const previous = trail.at(-1);
      if (Math.hypot(pose.x - previous.x, pose.z - previous.z) > 0.10
          || Math.abs(angleDelta(previous.yaw, pose.yaw)) > 0.17) {
        trail.push({ x, z, yaw: nextYaw });
        if (trail.length > 30) trail.shift();
      }
      stalled = Math.max(0, stalled - timeStep * 2);
      return;
    }
    speed = Math.max(0, speed - 4.1 * timeStep);
    if (!blocked(pose.x, pose.z, nextYaw, 0, color)) {
      const steeringTravel = steer * timeStep * rig.wheelTrackHalf;
      pose.leftRoll += steeringTravel / rig.wheelRadius;
      pose.rightRoll -= steeringTravel / rig.wheelRadius;
      pose.yaw = nextYaw;
    }
    stalled += timeStep;
  }

  function planRetreat() {
    // The intake can clear a bay too narrow for a pivot. Back into the
    // already-cleared approach until the chassis can change heading.
    const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw);
    let distance = 0;
    for (let behind = 0.12; behind <= 0.96; behind += 0.12) {
      if (blocked(pose.x - sin * behind, pose.z - cos * behind, pose.yaw, 0.015, color)) break;
      distance = behind;
    }
    if (distance >= 0.34) {
      retreat = distance;
      return;
    }
    // When the nose is wedged at an angle, retrace the actual cleared curve
    // rather than repeatedly asking the wheels to pivot on the same spot.
    let length = 0;
    let previous = pose;
    for (let i = trail.length - 1; i >= 0 && length < 0.90; i--) {
      const point = trail[i];
      if (blocked(point.x, point.z, point.yaw, 0.008, color)) break;
      const step = Math.hypot(point.x - previous.x, point.z - previous.z);
      if (step < 0.008 && Math.abs(angleDelta(previous.yaw, point.yaw)) < 0.04) continue;
      recovery.push(point);
      length += step;
      previous = point;
    }
    if (length < 0.19) {
      recovery.length = 0;
      findExitArc();
    }
  }

  function findExitArc(awayFrom = null) {
    // At a shallow corner the center can be between grid cells while the
    // wheels still have room to roll. Test short drivable arcs at that pose.
    let best;
    const startDistance = awayFrom ? Math.hypot(pose.x - awayFrom.x, pose.z - awayFrom.z) : 0;
    for (const gear of [1, -1]) for (const curvature of [0, -0.35, 0.35, -0.67, 0.67]) {
      const points = [];
      let x = pose.x, z = pose.z, yaw = pose.yaw;
      for (let step = 1; step <= 20; step++) {
        const change = gear * curvature * 0.070;
        x += Math.sin(yaw + change / 2) * gear * 0.070;
        z += Math.cos(yaw + change / 2) * gear * 0.070;
        yaw += change;
        if (boardNode(x, z) < 0 || blocked(x, z, yaw, 0, color)) break;
        points.push({ x, z, yaw });
        if (step < 5 || step % 3 !== 2) continue;
        const clearance = awayFrom ? Math.hypot(x - awayFrom.x, z - awayFrom.z) - startDistance : 0;
        if (awayFrom && clearance < 0.29) continue;
        let freedom = 0;
        for (const angle of [-0.95, -0.58, -0.27, 0.27, 0.58, 0.95]) {
          if (canTurn(x, z, yaw, yaw + angle, color)) freedom++;
        }
        const visits = tightSpots.reduce((sum, spot) => sum + (Math.hypot(x - spot.x, z - spot.z) < 0.42 ? 1 : 0), 0);
        const score = freedom * 0.49 + step * 0.064 + (gear === 1 ? 0.22 : 0)
          - Math.abs(curvature) * 0.18 - visits * 0.82 + clearance * 2.45;
        if (!best || score > best.score) best = { points: points.slice(), score };
      }
    }
    if (best) {
      tightSpots.push({ x: pose.x, z: pose.z });
      if (tightSpots.length > 10) tightSpots.shift();
      recovery.push(...best.points);
      recoverySpeed = 0;
    }
    return Boolean(best);
  }

  function requestClearPassage() {
    if (trafficRetry > 0) return false;
    trafficRetry = 1.15;
    const parked = vehicles.filter(vehicle => vehicle !== controller && (vehicle.pose.waiting || vehicle.finished)
      && Math.hypot(pose.x - vehicle.pose.x, pose.z - vehicle.pose.z) < 2.42);
    parked.sort((a, b) => Math.hypot(pose.x - a.pose.x, pose.z - a.pose.z)
      - Math.hypot(pose.x - b.pose.x, pose.z - b.pose.z));
    for (const vehicle of parked) {
      const previousDriving=driving;driving=vehicle;
      const yielded=vehicle.yieldTo(pose);driving=previousDriving;
      if(yielded)return true;
    }
    return false;
  }

  function backOut() {
    const wanted = -Math.min(0.65, Math.sqrt(3.2 * retreat));
    speed += clamp(wanted - speed, -2.35 * timeStep, 2.35 * timeStep);
    steer *= 0.8;
    const travel = -Math.min(retreat, -Math.min(0, speed) * timeStep);
    const x = pose.x + Math.sin(pose.yaw) * travel;
    const z = pose.z + Math.cos(pose.yaw) * travel;
    if (blocked(x, z, pose.yaw, 0, color)) {
      retreat = 0;
      speed = 0;
      return;
    }
    pose.x = x;
    pose.z = z;
    pose.leftRoll += travel / rig.wheelRadius;
    pose.rightRoll += travel / rig.wheelRadius;
    retreat += travel;
    if (retreat < 0.0001) {
      retreat = 0;
      speed = 0;
    }
  }

  function retrace() {
    const point = recovery[0];
    const dx = point.x - pose.x;
    const dz = point.z - pose.z;
    const length = Math.hypot(dx, dz);
    const turn = angleDelta(pose.yaw, point.yaw);
    // A final recovery waypoint may be a pure in-place turn. Its angular
    // travel must participate in the braking distance, like translation.
    const segmentTravel = Math.max(length, Math.abs(turn) * 0.30);
    if(segmentTravel<1e-8){
      recovery.shift();
      if(!recovery.length){
        recoverySpeed=0;speed=0;steer=0;
        trail.splice(0,trail.length,{x:pose.x,z:pose.z,yaw:pose.yaw});
      }
      return;
    }
    const remainingPath = recovery.length > 3 ? 0.4 : segmentTravel + (recovery.length - 1) * 0.07;
    const wanted = Math.min(0.61, Math.sqrt(3.0 * remainingPath));
    recoverySpeed += clamp(wanted - recoverySpeed, -2.35 * timeStep, 1.8 * timeStep);
    const travel = recoverySpeed * timeStep;
    const progress = travel / Math.max(segmentTravel, travel);
    const nextYaw = pose.yaw + turn * progress;
    const x = pose.x + dx * progress;
    const z = pose.z + dz * progress;
    if (blocked(x, z, nextYaw, 0, color)) {
      recovery.length = 0;
      recoverySpeed = 0;
      return;
    }
    const distance = (dx * Math.sin(pose.yaw) + dz * Math.cos(pose.yaw)) * progress;
    pose.leftRoll += (distance + turn * progress * rig.wheelTrackHalf) / rig.wheelRadius;
    pose.rightRoll += (distance - turn * progress * rig.wheelTrackHalf) / rig.wheelRadius;
    Object.assign(pose, { x, z, yaw: nextYaw });
    speed = 0;
    steer = 0;
    if (progress === 1) recovery.shift();
    if (!recovery.length) {
      recoverySpeed = 0;
      trail.splice(0, trail.length, { x, z, yaw: nextYaw });
    }
  }

  function park(reason='no-accessible-station'){
    pose.waiting=true;pose.waitReason=reason;waitKey=trafficKey(controller);wakeAt=tick+90;pose.flow=0;speed=steer=retreat=0;
    working=false;hasTarget=false;station=null;recovery.length=0;waypoint=null;stalled=noProgress=0;
    localHold=0;planIn=.38;for(const key of Object.keys(servo))servo[key]=0;
  }
  function replan(escape = false) {
    const emptyFailure=cleanupLocal&&emptyTime>.24&&!hasTarget;
    if (dry > 0.8 || stalled > 0.45 || emptyFailure) {
      const end = escape && station?.path.at(-1);
      avoid.push(end ? { ...end, yaw: station.yaw,empty:emptyFailure } : { x: pose.x, z: pose.z, yaw: workYaw,empty:emptyFailure });
      if (avoid.length > 10) avoid.shift();
    }
    station = null;
    working = false;hasTarget=false;
    emptyTime = 0;
    stalled = 0;
    waypoint = null;
    noProgress = 0;
    localHold = 0;
    planIn = 0;
    if (escape) {
      if(escapeBudget<=0){park('route-collision');return;}escapeBudget--;
      planRetreat();
      if (!retreat && !recovery.length) requestClearPassage();
    }
  }

  function moveToStation() {
    if(tailFocus&&validateTail())return;
    if (!station && localHold > 0) {
      localRetargetIn-=timeStep;
      if(cleanupLocal&&localRetargetIn<=0){
        localRetargetIn=.12;
        if(!aimAtNearbyGrain(false,tailFocus)){
          localHold=0;pose.flow=0;
        }
      }
      drive(pose.yaw, 0);
      if(localHold>0)return;
    }
    if (!station) {
      planIn -= timeStep;
      if (planIn <= 0) {
        // Finish a reachable local remnant before letting the global coverage
        // score choose another side of the picture. The budget limits retries
        // when a seemingly open grain repeatedly fails to enter the nozzle.
        if(cleanupLocal&&!tailFocus)tailFocus=findTail(true);
        if(tailFocus&&localRetry<=0&&localBudget>0&&aimAtNearbyGrain(false,tailFocus)){
          localBudget--;localHold=.77;localRetry=.72;localRetargetIn=.12;drive(pose.yaw,0);return;
        }
        station = chooseStation(pose, color, avoid,tailFocus);
        if(!station&&tailFocus){finishTail(true);station=chooseStation(pose,color,avoid);}
        if(station?.trapped){
          station=null;
          // A route flood cannot start while a chassis is in a bay where rotation
          // is impossible. Exit along its actual path using bounded recovery.
          const key=trafficKey(controller);
          if(egressKey!==key && typeof findKinematicEgress==='function'){
            egressKey=key; const path=findKinematicEgress(pose,color,avoid);
            if(path?.length){recovery.push(...path);recoverySpeed=0;return;}
          }
          if(escapeBudget>0){escapeBudget--;planRetreat();
            if(retreat||recovery.length)return;
          }
          requestClearPassage();park('no-route-from-current-pose');return;
        }
        planIn = station ? 0 : 0.48;
        if (!station && localRetry <= 0 && (!cleanupLocal||localBudget>0) && aimAtNearbyGrain()) {
          if(cleanupLocal){localBudget--;localHold=.77;localRetry=.72;localRetargetIn=.12;}
          else {localHold=.69;localRetry=1.6;}
        }
        else if(!station){requestClearPassage();park();return;}
      }
      if (!station) {
        drive(pose.yaw, 0);
        return;
      }
    }
    while (station.path.length && Math.hypot(station.path[0].x - pose.x, station.path[0].z - pose.z)
      < (station.path.length > 1 ? 0.10 : station.detail ? 0.035 : 0.08)) station.path.shift();
    if (!station.path.length) {
      const aligned = Math.abs(angleDelta(pose.yaw, station.yaw)) < 0.12;
      drive(station.yaw, 0);
      if (aligned && speed < 0.08) {
        workYaw = station.yaw;
        working = true;hasTarget=false;
        workingTime = 0;
        dry = 0;
        senseIn = 0;
        scan = 0;
        aimLane = -1;
        station = null;
      }
    } else {
      const next = station.path[0];
      const distance = Math.hypot(next.x - pose.x, next.z - pose.z);
      const heading = Math.atan2(next.x - pose.x, next.z - pose.z);
      if (next !== waypoint || distance < bestDistance - 0.06) {
        waypoint = next;
        bestDistance = distance;
        noProgress = 0;
      } else {
        noProgress += timeStep;
      }
      const wanted = Math.min(1.83,Math.max(.07,Math.min(distance*2.8,Math.sqrt(4*distance))));
      drive(heading, wanted);
    }
    if (stalled > 0.46 || noProgress > 2.0) replan(true);
  }

  function sweep() {
    if(tailFocus&&validateTail())return;
    workingTime += timeStep;
    dry += timeStep;
    senseIn -= timeStep;
    if (senseIn <= 0) {
      if(cleanupLocal&&!tailFocus&&workingTime>.28){
        const tail=findTail(false);
        if(tail){tailFocus=tail;replan();drive(pose.yaw,0);return;}
      }
      sense(tailFocus);
      const precise = (tailFocus || stock[color]<=512 || dry>.35) && aimAtNearbyGrain(false,tailFocus);
      if(precise)localHold=.16;
      hasTarget=precise||aim();
      if(cleanupLocal&&!hasTarget){pose.flow=0;localHold=0;}
      emptyTime = hasTarget ? 0 : emptyTime + 0.10;
      senseIn = 0.10;
    }
    const free = Number.isFinite(nearest) ? nearest - (stock[color]>512?1.12:.99) : 0;
    const fx = Math.sin(workYaw), fz = Math.cos(workYaw);
    const stopped = blocked(pose.x + fx * 0.18, pose.z + fz * 0.18, workYaw, 0.018, color);
    drive(workYaw, (tailFocus || stopped || localHold>0) ? 0 : clamp(free * 2.12, 0, 0.93));
    // Genuine flight completion is distinct from lifting: do not wave
    // forever at a repeatedly returning grain, but allow a valid flight.
    const unproductive=cleanupLocal&&workingTime>2.6&&tick-lastActualPickup>234&&!flights.length&&dry>.46;
    if (emptyTime > 0.34 || (workingTime > 1.1 && dry > 1.32) || unproductive || stalled > 0.55) replan();
  }

  function update() {
    if (!launched) return;
    trafficRetry -= timeStep;
    if (controller.finished) return;
    if(pose.waiting){
      if(!controller.needsWake||tick<wakeAt)return;
      pose.waiting=false;delete pose.waitReason;planIn=0;escapeBudget=3;localBudget=2;
    }
    const suction=(working&&(cleanupLocal?hasTarget:Number.isFinite(nearest)))||localHold>0;
    pose.flow=suction?Math.min(1,pose.flow+4*timeStep):0;
    pickupCredit = Math.min(8, pickupCredit + 710 * timeStep);
    localHold -= timeStep;
    localRetry -= timeStep;
    if (retreat > 0) backOut();
    else if (recovery.length) retrace();
    else if (!stock[color]) drive(pose.yaw, 0);
    else if (working) sweep();
    else moveToStation();
    if (!working && localHold <= 0) {
      goal.headAngle *= 0.975;
      goal.swivel *= 0.96;
      goal.headReach += (1.25 - goal.headReach) * 0.021;
      goal.height += (rig.mouthHeight + 0.038 - goal.height) * 0.027;
    }
    for (const [joint, stiffness, damping, maximum] of joints) {
      servo[joint] = clamp(servo[joint] + (stiffness * (goal[joint] - pose[joint]) - damping * servo[joint]) * timeStep,
        -maximum, maximum);
      pose[joint] += servo[joint] * timeStep;
    }
    updateMouth();
  }
  return controller;
}
`;
