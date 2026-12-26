'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||path.resolve(__dirname,'../SandKernel.js'),'utf8');
const clip=(a,b)=>{const x=src.indexOf(a),y=src.indexOf(b,x+a.length);assert(x>0&&y>x);return src.slice(x,y);};
const gate=clip('function r11ArcPending(){','function startR11Arc(){');
const evalGate=new Function('v',String.raw`
const allowRobotPassThrough=v.pass,refineJob=v.refining,stencil=true,stock=[v.stock],color=0,flights=[],pose={waiting:v.waiting,waitReason:v.reason},
yard={slots:v.slots},tick=v.tick,lastAcceptedGlobal=v.last,controller={needsWake:false},
allParkedForCluster=()=>v.allParked,manual={active:false,flights:[]},paintQueue=[],
trafficKey=()=>v.key,refineKey=v.refineKey,r11ArcKey=v.arcKey,clusterReady=()=>v.clusterReady;
`+gate+'\nreturn [r11ArcPending(),r11ArcReady()];');
const v={pass:true,refining:false,stock:3,waiting:true,reason:'no-accessible-station',slots:[1,null,null,null,null],tick:400,last:0,allParked:true,key:'a',refineKey:null,arcKey:null,clusterReady:false};
assert.deepEqual(evalGate(v),[true,true],'one parked robot, four spare slots: eligible');
assert.deepEqual(evalGate({...v,tick:120}),[true,false],'clock remains alive without premature route');
assert.deepEqual(evalGate({...v,allParked:false}),[false,false],'productive peers never interrupted');
assert.deepEqual(evalGate({...v,waiting:false}),[false,false],'ordinary free forward drive unaffected');
assert.deepEqual(evalGate({...v,reason:'route-collision'}),[false,false],'other route recovery remains unchanged');
assert.deepEqual(evalGate({...v,stock:17}),[false,false],'no generalized planner expansion');
assert.deepEqual(evalGate({...v,arcKey:'a'}),[false,false],'no repeated search with identical material');
assert.deepEqual(evalGate({...v,pass:false}),[false,false],'strict old mode unaffected');
const full={...v,slots:[1,2,3,4,5]};
assert.deepEqual(evalGate(full),[false,false],'old direct proof first');
assert.deepEqual(evalGate({...full,refineKey:'a',clusterReady:true}),[false,false],'old cluster proof first');
assert.deepEqual(evalGate({...full,refineKey:'a'}),[true,true],'old search exhausted');
const arc=clip('function* r11ArcSteps(job){','function allParkedForCluster(){');
const negative=new Function('originBlocked',String.raw`
let terminal=null;
const pose={x:0,z:0,yaw:0},insideDriveArea=()=>true,groundBlocked=(x,z,a)=>originBlocked||Math.abs(x)+Math.abs(z)+Math.abs(a)>1e-10,count=1,status=[0],grain=[.03,0,0],color=0,stock=[1],position=[0,0,1.3,0],r11ArcAim=()=>null;
`+arc+'\nconst it=r11ArcSteps({});let n=0,s;do{s=it.next();n++;if(n>100000)throw Error("unbounded search");}while(!s.done);return {result:s.value,n,terminal};');
assert.deepEqual(negative(true),{result:false,n:1,terminal:null},'physically penetrated origin: absolutely no recovery movement');
const enclosed=negative(false);assert(enclosed.result===false&&enclosed.terminal===null&&enclosed.n<100,'free origin surrounded by blocked swept poses: no path/no pickup');
assert(arc.includes('i<1200')&&arc.includes('queue.length>=2400'),'bounded states');
assert(arc.includes('yield;const a=r11ArcAim')&&arc.includes('for(const d of drives){yield'),'bounded work per yielded test');
assert(src.includes('let r7QuotaTick')||src.includes('r7QuotaTick'), 'shared per-tick budget exists');
assert(src.includes('r7Quota=48'),'48 bounded generator work units per physics tick');
console.log('PASS R11 arc gate, bounded search and physically blocked-origin/blocked-neighbourhood contracts; exact Mug integration checks real path/contacts separately.');
