'use strict';
// Run from the repository root. Read-only instrumentation of the exact old and
// current production kernels: call their public advance/transforms as the app does.
const fs=require('node:fs'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const path='godot/gameplay/SandKernel.js',base='c53097633f1ff88ff978a49849fe49c00033eb24',anchor='total,stage,palette:sandLayout';
const legacy=process.env.R11_INTRO_BASELINE?fs.readFileSync(process.env.R11_INTRO_BASELINE,'utf8'):execFileSync('git',['show',base+':'+path],{maxBuffer:24e6,encoding:'utf8'}),candidate=fs.readFileSync(path,'utf8');
function factory(src,newer){
 assert.equal(src.split(anchor).length,2);
 const hook='probe(){return {count,total,tick,settling,activeCount,absorbed,randomState,stock,position,previous,status,still,grain,stencilOrigins,restingHeads,restCellByID,next'+(newer?',lastTouchdown,shownTicks,shownCount,bedReady':'')+'};},'+anchor;
 return Function('exports','require',src.replace(anchor,hook)+';return exports.default;')({},()=>({RefCounted:class{}}));
}
function hash(d){const h=crypto.createHash('sha256');for(const k of ['position','previous','status','still','grain','stencilOrigins','restingHeads','restCellByID','next'])h.update(Buffer.from(d[k].buffer));return h.update(JSON.stringify([d.count,d.total,d.activeCount,d.absorbed,d.tick,d.randomState,Array.from(d.stock)])).digest('hex');}
const old=factory(legacy,false),fresh=factory(candidate,true);
const args=process.argv.slice(2),ids=args.filter(k=>!k.startsWith('--')),fps=Number(args.find(k=>k.startsWith('--fps='))?.slice(6)||60);
assert.ok([30,60,90].includes(fps));
function run(K,newer,level){
 const k=new K();k.init_level(level);const sim=k.sim;let d=sim.probe(),frames=0,ticks=0,credit=0,lastCount=0,emittedAt=0,frameTimes=[],lastMotion=0;const totalStart=performance.now();let previousY=new Float32Array(d.total).fill(Infinity);
 const sample=args.includes('--all-grains')?1:23;let visibleAt=0;
 while(d.settling&&ticks<1000){
   credit+=90/fps;const n=Math.floor(credit);credit-=n;
   // Stop exactly on the true gate inside a render frame; no gameplay ticks in comparison.
   let start=performance.now();
   for(let i=0;i<n&&d.settling;i++){sim.advance(1);ticks++;d=sim.probe();}
   const nDraw=newer?d.shownCount:d.count, M=new Float32Array(sim.transforms());frames++;
   frameTimes.push(performance.now()-start);
   assert.ok(nDraw>=lastCount&&nDraw<=d.count,'visible prefix');if(nDraw&&!visibleAt)visibleAt=ticks;if(nDraw===d.total&&!emittedAt)emittedAt=ticks;
   for(let j=0;j<nDraw;j+=sample){const y=M[j*16+7];assert.ok(Number.isFinite(y)&&y>-.01,'no buried grain');if(newer){
     assert.ok(y<=previousY[j]+.000001,'upward bounce');assert.ok(Math.abs(M[j*16+3]-d.stencilOrigins[j*2])<.000001&&Math.abs(M[j*16+11]-d.stencilOrigins[j*2+1])<.000001,'authored xz');
   }
   if(previousY[j]!==Infinity&&Math.abs(y-previousY[j])>1e-5)lastMotion=ticks;previousY[j]=y;}
   lastCount=nDraw;
 }
 assert.equal(d.settling,false);assert.equal(d.count,d.total);assert.equal(d.activeCount,0);assert.equal(d.absorbed,0);assert.equal(lastCount,d.total);
 if(newer){assert.equal(d.bedReady,true);assert.ok(ticks>=d.lastTouchdown);assert.ok(ticks-d.lastTouchdown<=18,'finished art locked >200 ms: '+level+' '+(ticks-d.lastTouchdown));}
 const M=new Float32Array(sim.transforms());for(let j=0;j<d.total;j++)assert.ok(Math.abs(M[j*16+7]-d.grain[j*3])<1e-6&&Math.abs(M[j*16+3]-d.stencilOrigins[j*2])<1e-6&&Math.abs(M[j*16+11]-d.stencilOrigins[j*2+1])<1e-6,'settled picture');
 const bedHash=hash(d);
 const ss=JSON.parse(sim.info()); const first=ss.poses.find(p=>p.phase==='queue'&&p.rank===0);
 assert.ok(first&&sim.select(first.id),'first real queued robot should launch on readiness');sim.advance(60);const afterHash=hash(sim.probe());
 frameTimes.sort((a,b)=>a-b);
 return {total:d.total,gate:ticks,legacyTick:d.tick,birth:visibleAt,emittedAt,lastMotion,touchdown:newer?d.lastTouchdown:null,quietGap:newer?ticks-d.lastTouchdown:null,bedHash,afterHash,wallMs:+(performance.now()-totalStart).toFixed(0),frameP95ms:+frameTimes[Math.floor(frameTimes.length*.95)].toFixed(2),fps};
}
for(const id of (ids.length?ids:['fox','mug','satellite','deer'])){const a=run(old,false,id),b=run(fresh,true,id);assert.equal(a.bedHash,b.bedHash,'authoritative bed');assert.equal(a.afterHash,b.afterHash,'first dispatch+60 exact simulation ticks');console.log(JSON.stringify({id,old:a,now:b}));}
