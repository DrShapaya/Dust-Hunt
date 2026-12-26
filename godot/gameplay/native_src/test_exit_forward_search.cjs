'use strict';
const fs=require('fs'),p=require('path'),assert=require('node:assert/strict'),{run}=require('./exit-fixture-board.cjs');
const source=fs.readFileSync(process.argv[2],'utf8'),mod=require('./apply_exit_forward_search.cjs');
const parts=s=>s.slice(s.indexOf('/* Begin exit-only path planner:'),s.indexOf('function advanceYard(){',s.indexOf('/* Begin exit-only path planner:')));
const base=parts(source),after=parts(mod(source));
const walls=[{x:-.56,z:.76,yaw:0,w:.14,l:1.04},{x:.56,z:.76,yaw:0,w:.14,l:1.04},{x:0,z:1.84,yaw:0,w:.70,l:.16}],sealed=[...walls,{x:0,z:-.40,yaw:0,w:.70,l:.16}];
const cases=[['straight_open',[[0,4,Math.PI]],[],true],['clear_turn',[[0,2,0]],[],true],['culdesac_needs_retreat',[[0,.54,0]],walls,true],['locked_material',[[0,.64,0]],sealed,false],['zigzag_two_walls',[[0,5.4,Math.PI]],[{x:-1.6,z:2.2,yaw:0,w:4.75,l:.22},{x:1.6,z:-1.6,yaw:0,w:4.75,l:.22}],true]];
for(const [id,poses,w,canExit] of cases){
 const a=run(base,poses,w,true)[0],b=run(after,poses,w,true)[0];
 console.log(id,JSON.stringify({before:a,after:b}));
 assert.equal(b.collisions,0,id+' wall');assert.equal(b.maxStep<=2.2/90+.00001,true,id+' teleport');
 if(canExit)assert.ok(b.done,id+' no exit');else {assert.ok(!b.done);assert.equal(b.recoveries,0,id+' blindly backed');}
 if(id==='straight_open'||id==='clear_turn'||id==='culdesac_needs_retreat'||id==='locked_material'){assert.deepEqual(a,b,id+' changed successful prior rule');}
 if(id==='zigzag_two_walls'&&a.done)assert.ok(b.done<=a.done+.0001,'unexpected slowdown');
}
