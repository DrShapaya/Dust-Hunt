'use strict';
const fs=require('fs'),p=require('path'),assert=require('node:assert/strict'),{run}=require('./exit-fixture-board.cjs');
const source=fs.readFileSync(process.argv[2]||p.join(__dirname,'..','SandKernel.js'),'utf8'),mod=require('./apply_exit_unpin.cjs');
const parts=s=>s.slice(s.indexOf('/* Begin exit-only path planner:'),s.indexOf('function advanceYard(){',s.indexOf('/* Begin exit-only path planner:')));
const already=source.includes('function findExitUnpin(j,zStop){'),base=already?null:parts(source),after=parts(already?source:mod(source));
const walls=[{x:-.56,z:.76,yaw:0,w:.14,l:1.04},{x:.56,z:.76,yaw:0,w:.14,l:1.04},{x:0,z:1.84,yaw:0,w:.70,l:.16}];
const sealed=[...walls,{x:0,z:-.40,yaw:0,w:.70,l:.16}];
const cases=[['straight_open',[[0,4,Math.PI]],[],true],['clear_turn',[[0,2,0]],[],true],['culdesac_needs_retreat',[[0,.54,0]],walls,true],['locked_material',[[0,.64,0]],sealed,false]];
for(const [id,poses,w,canExit] of cases){
 const a=base?run(base,poses,w,true)[0]:null,b=run(after,poses,w,true)[0];
 console.log(id,JSON.stringify({before:a,after:b}));
 assert.equal(b.collisions,0,id+' wall');assert.equal(b.maxStep<=2.2/90+.00001,true,id+' teleport');
 if(canExit)assert.ok(b.done,id+' no exit');else {assert.ok(!b.done);assert.equal(b.recoveries,0,id+' blindly backed');}
 if(id==='culdesac_needs_retreat'){assert.ok(b.recoveries>0,id+' no recovery');assert.ok(b.firstRecovery>.8,id+' premature');assert.ok(b.distDuringRecovery<=2.04,id+' excessive reverse');assert.ok(b.recoveryMaxStep<=1.05/90+.00001,id+' reverse speed');}
 if(id==='straight_open'||id==='clear_turn'){assert.equal(b.rev,0);assert.equal(b.recoveries,0);if(a){assert.equal(b.path,a.path);assert.equal(b.done,a.done);}}
}
