'use strict';
const fs=require('fs'),P=require('path'),M=require('module'),assert=require('node:assert/strict');
const path=P.join(__dirname,'..','SandKernel.js');let s=fs.readFileSync(path,'utf8');
const one=(a,b)=>{if(s.split(a).length!==2)throw Error('QA anchor '+a);s=s.replace(a,b);};
one('select(id){return yard.select(id);},',String.raw`testTransit(){
  const y=Math.PI,margin=.01;let water=null,dense=null;
  for(let n=0;n<boardSize;n++){const x=nodeX(n),z=nodeZ(n);if(!insideDriveArea(x,z))continue;
    if(!water&&!groundBlocked(x,z,y,margin,false))water={x,z,yaw:y};
    if(!dense&&groundBlocked(x,z,y,margin,true))dense={x,z,yaw:y};if(water&&dense)break;}
  if(!water||!dense)throw Error('expected both free and dense ground after settle');
  const o={pose:water},j={...water,color:0};vehicles.push(o);
  const a=blocked(water.x,water.z,y,margin,0),b=blocked(dense.x,dense.z,y,margin,0),outside=blocked(100,100,y,0,0);
  vehicles.pop();leavingBodies.add(j);const e=blocked(water.x,water.z,y,margin,0);leavingBodies.delete(j);
  return {flag:allowRobotPassThrough,activeRobotBlocks:a,retiringRobotBlocks:e,denseBlocks:b,offboardBlocks:outside,overlapExists:vehicleOverlap(water.x,water.z,y,water,0)};
},select(id){return yard.select(id);},`);
one('init_level(id){this.sim=makeKernel(id);}', 'init_level(id,options){this.sim=makeKernel(id,options);}');
const m=new M(path,module);m.filename=path;m.require=()=>({RefCounted:class{}});m._compile(s,path);
for(const [mode,opts,want] of [['default',undefined,true],['off',{robotPassThrough:false},false]]){
 const k=new m.exports.default();k.init_level('fox',opts);for(let n=0;n<450&&JSON.parse(k.summary_json()).settling;n++)k.advance_steps(15);
 const v=k.sim.testTransit();assert.deepEqual(v,{flag:want,activeRobotBlocks:!want,retiringRobotBlocks:!want,denseBlocks:true,offboardBlocks:true,overlapExists:true});console.log(mode,v);
}
