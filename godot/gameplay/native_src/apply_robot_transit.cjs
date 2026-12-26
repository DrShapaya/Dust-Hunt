'use strict';
// Reversible game rule. Applies ONLY to one robot blocking another robot in transit.
// Unlike a global collision-disable, all board, material, quota/ownership and lease checks remain live.
module.exports=function applyRobotTransit(src){
 const one=(a,b)=>{if(src.split(a).length!==2)throw Error('R11 transit anchor: '+a.slice(0,95));src=src.replace(a,b);};
 // One default, optional per-simulation override for strict-collision regression tests.
 one('function makeKernel(id){','const DEFAULT_ROBOT_PASS_THROUGH=true;\nfunction makeKernel(id){\n const allowRobotPassThrough=arguments[1]?.robotPassThrough ?? DEFAULT_ROBOT_PASS_THROUGH;');
 one('function clearTurnBodies(x,z){','function clearTurnBodies(x,z){if(allowRobotPassThrough)return true;');
 one('function requestClearPassage() {','function requestClearPassage() {\n    if(allowRobotPassThrough)return false;');
 one('yieldTo(approaching) {','yieldTo(approaching) {\n      if(allowRobotPassThrough)return false;');
 one("if (!insideDriveArea(x, z)) return true;if(leavingBodies.size)", "if (!insideDriveArea(x, z)) return true;if(allowRobotPassThrough)return groundBlocked(x,z,yaw,margin,exitingSelf?!!exitingSelf.softExit:!!driving?.softClear);if(leavingBodies.size)");
 one("const peerBlocked=(x,z,a)=>vehicles.some(v=>vehicleOverlap(x,z,a,v.pose,0))||yard.jobs.some(o=>o!==j&&o.phase==='exit'&&vehicleOverlap(x,z,a,o,0));","const peerBlocked=(x,z,a)=>!allowRobotPassThrough&&(vehicles.some(v=>vehicleOverlap(x,z,a,v.pose,0))||yard.jobs.some(o=>o!==j&&o.phase==='exit'&&vehicleOverlap(x,z,a,o,0)));");
 one("if(j.exitBlocked>.42&&tick>=(j.unlockAt||0)){","if(!allowRobotPassThrough&&j.exitBlocked>.42&&tick>=(j.unlockAt||0)){");
 one("if(vehicles.some(v=>vehicleOverlap(j.x,j.z,j.yaw,v.pose,0.01))||(capacityPlan&&Array.from(leavingBodies).some(o=>vehicleOverlap(j.x,j.z,j.yaw,o,0.01))))return null;","if(!allowRobotPassThrough&&(vehicles.some(v=>vehicleOverlap(j.x,j.z,j.yaw,v.pose,0.01))||(capacityPlan&&Array.from(leavingBodies).some(o=>vehicleOverlap(j.x,j.z,j.yaw,o,0.01)))))return null;");
 // A passing peer is no longer a traffic change that invalidates a long narrow-nozzle search.
 // Keep material revision and the recovery cycle; never alter the job's target colour or ownership.
 one("function trafficKey(me){return materialRevision+':'+vehicles.filter", "function trafficKey(me){if(allowRobotPassThrough)return materialRevision+':recovery:'+recoverySerial;return materialRevision+':'+vehicles.filter");
 one("peers:vehicles.filter(v=>v!==controller).map(v=>capture(v.pose)),exits:[...leavingBodies].map(capture)", "peers:allowRobotPassThrough?[]:vehicles.filter(v=>v!==controller).map(v=>capture(v.pose)),exits:allowRobotPassThrough?[]:[...leavingBodies].map(capture)");
 one("peers:vehicles.filter(v=>v!==controller&&near(v.pose)).map(v=>capture(v.pose)),exits:[...leavingBodies].filter(near).map(capture)", "peers:allowRobotPassThrough?[]:vehicles.filter(v=>v!==controller&&near(v.pose)).map(v=>capture(v.pose)),exits:allowRobotPassThrough?[]:[...leavingBodies].filter(near).map(capture)");
 return src;
};