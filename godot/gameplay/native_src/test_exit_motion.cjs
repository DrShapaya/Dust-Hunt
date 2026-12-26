'use strict';
// Reproducible, deterministic open, blocked, and two-robot test board. Runs the exact byte
// slices of the packaged terminal controller. Physical assertions below are independent.
const assert=require('node:assert/strict'),fs=require('fs'),p=require('path');
const packed=p.join(__dirname,'..','SandKernel.js'),src=fs.readFileSync(packed,'utf8');
const lo=src.indexOf('/* Begin exit-only path planner:');assert.ok(lo>0);const hi=src.indexOf('function advanceYard(){',lo);assert.ok(hi>lo);
const ctl=src.slice(lo,hi),end=src.indexOf('function leaveStage(j,dt){',lo);
const root=process.argv[2];const prev=root&&fs.readFileSync(root,'utf8');
const base=prev&&prev.slice(prev.indexOf('function leaveStage(j,dt){'),prev.indexOf('function advanceYard(){'));
const {run}=require('./exit-fixture-board.cjs');
const cases=[
 ['open_aligned',[[.23,3.8,Math.PI]]],
 ['open_diagonal',[[.23,3.8,Math.PI-.55]]],
 ['open_away',[[.23,3.8,.18]]],
 ['blocked_direct',[[0,4,Math.PI]],[{x:0,z:0,yaw:0,w:1.55,l:1.8}]],
 ['two_crossing',[[-1.85,4,Math.PI-.7],[1.85,3.5,Math.PI+.7]]],
 ['blocked_wall_and_peers',[[-2.15,4,Math.PI-.65],[1.85,4,Math.PI+.65]],[{x:0,z:.1,yaw:0,w:1.1,l:1.4}]],
];
let summary={};
for(const [id,poses,walls] of cases){const before=base?run(base,poses,walls):null,after=run(ctl,poses,walls);for(const r of after){assert.ok(r.done>0,id+' did not exit');assert.equal(r.collisions,0,id+' contact');if(id.startsWith('open'))assert.ok(r.rev<.0001,id+' reversed');}summary[id]={before,after};}
console.log(JSON.stringify(summary,null,2));
