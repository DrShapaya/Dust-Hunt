'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const script=fs.readFileSync(path.resolve(__dirname,'../SandKernel.js'),'utf8');
const x=script.indexOf('function r11ProjectedIntake('),y=script.indexOf('\nfunction chooseStation(',x);
assert(x>0&&y>x);const raw=script.slice(x,y);
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const pos=new Float64Array(16),grain=new Float32Array(12),status=new Uint8Array(4),rig={reachMax:2.15,mouthHeight:.27,mouthPitch:Math.PI/3},stage={robotScale:1};
function set(i,x,z,color){pos.set([x,.035,z,0],4*i);grain[i*3+1]=color;}
set(0,0,1.42,0);set(1,0,1.42,1);set(2,0,3.8,0);set(3,0,-1.42,0);
function build(visible,ray,actual){return new Function('status','position','grain','rig','stage','angleDelta','clamp','visible','materialRay','r11CanIntake',raw+'\nreturn r11ProjectedIntake;')(status,pos,grain,rig,stage,angleDelta,clamp,visible,ray,actual);}
const free=()=>true,blocked=()=>false;
const good=build(free,free);assert(good(0,0,0,0,0));assert(!good(0,0,0,1,0),'wrong colour never target');assert(!good(0,0,0,2,0),'unreachable range');assert(!good(0,0,0,3,0),'behind body');assert(!build(blocked,free)(0,0,0,0,0),'closed arm path');assert(!build(free,blocked)(0,0,0,0,0),'closed lip');status[0]=1;assert(!good(0,0,0,0,0),'already lifted by peer');status[0]=0;
let p=null;const composite=build(blocked,blocked,(v,x,z,c,y)=>{p={...v,xTarget:x,zTarget:z,c,y};return true;});
assert(composite(0,0,0,0,0));assert(Math.abs(p.mouthZ-(1.42-(.262-.035)/Math.tan(Math.PI/3)))<1e-8);assert.equal(p.c,0);assert.equal(p.xTarget,0);assert.equal(p.zTarget,1.42);assert.equal(p.mouthYaw,0);assert(!build(free,free,()=>false)(0,0,0,0,0),'collector veto cannot be overruled by a clear centre line');
assert(script.includes('const suction=(working&&hasTarget)||localHold>0;'));
console.log('PASS: live colour, aperture geometry, forecast tip, intake predicate, retained local hold and no untargeted flow.');
