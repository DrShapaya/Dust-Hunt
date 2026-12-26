'use strict';
// Pair a candidate against the same physical engine with only its supplemental
// competition guard disabled. No grain stock, body, route or quota is modified.
const fs=require('fs'),path=require('path'),M=require('module'),assert=require('assert/strict');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../godot/gameplay/SandKernel.js'));
const src=fs.readFileSync(file,'utf8');
const anchor="if(sandLayout.campaignCapacity && result==='ready' && used===yard.slots.length-1)";
assert.equal(src.split(anchor).length,2,'this probe requires the final-slot-only guard');
const raw=src.replace(anchor,'if(false)');
function ctor(s){const m=new M(file,module);m.filename=file;m.require=x=>{assert.equal(x,'godot');return {RefCounted:class{}};};m._compile(s,file);return m.exports.default;}
const A=ctor(raw),B=ctor(src);
const ids=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../godot/menu/menu_store.gd'),'utf8').match(/^const IDS = (\[.*\])/m)[1]);
let compares=0,taps=0,repeatCases=0;const covered=new Set();
for(const id of ids){
 const pre=new A(),post=new B();for(const k of [pre,post]){k.init_level(id);k.advance_steps(1000);}
 // Search an actual hand opening which repeats a colour when another front
 // colour exists. Test in both kernels on the same material/slot state.
 const active=[];
 for(let i=0;i<4;i++){
   const a=JSON.parse(pre.snapshot_json()),b=JSON.parse(post.snapshot_json());
   const front=s=>s.poses.filter(o=>o.phase==='queue'&&o.rank===0).sort((x,y)=>x.id-y.id);
   const h=front(a),hb=front(b);const vs=hh=>hh.map(o=>[o.id,o.color,o.dispatchStatus]);
   assert.deepEqual(vs(hb),vs(h),id+' valid choices changed before final slot');compares+=h.length;
   assert(a.slots.filter(Boolean).length<=3);
   const ready=h.filter(p=>p.dispatchStatus==='ready');
   const dup=ready.find(p=>active.includes(p.color));
   if(dup&&ready.some(p=>p.color!==dup.color)){repeatCases++;covered.add(id);}
   const j=dup||ready[0];if(!j)break;
   assert(pre.dispatch_robot(j.id));assert(post.dispatch_robot(j.id));active.push(j.color);taps++;
   pre.advance_steps(3);post.advance_steps(3);
 }
}
console.log(JSON.stringify({levels:ids.length,headChoicesCompared:compares,actualTaps:taps,repeatedColourWithAlternative:repeatCases,levelsWithAlternative:covered.size}));
