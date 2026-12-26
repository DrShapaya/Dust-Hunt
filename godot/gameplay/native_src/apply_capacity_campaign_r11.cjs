'use strict';
const balanceLanes=require('./r11_balance_lanes.cjs');
const withAdmission=require('./r11_capacity_admission.cjs');
// Author capacity racks during the pack step, from the same material cells the
// runtime actually spawns (including the mobile Fox stencil). No work at frame time.
// Each layer is a boundary-exposed set of monochrome connected components. Their
// quantities are hints for rack order, never region assignments for the vacuum.
function layerMasses(samples,w,h,bands){
  const n=samples.length,open=Uint8Array.from(samples,c=>c>=bands),seen=new Uint8Array(n),q=new Int32Array(n);
  const waves=[];
  let left=0; for(const c of samples)if(c<bands)left++;
  while(left){
    seen.fill(0);let head=0,tail=0;
    const exposed=new Uint8Array(n);
    const enter=i=>{if(i<0||i>=n||seen[i])return;if(!open[i]){exposed[i]=1;return;}seen[i]=1;q[tail++]=i;};
    for(let x=0;x<w;x++){enter(x);enter((h-1)*w+x);}
    for(let y=0;y<h;y++){enter(y*w);enter(y*w+w-1);}
    const each=(i,f)=>{if(i%w)f(i-1);if(i%w<w-1)f(i+1);if(i>=w)f(i-w);if(i<n-w)f(i+w);};
    while(head<tail)each(q[head++],enter);
    const mass=Array(bands).fill(0);
    for(let i=0;i<n;i++)if(exposed[i]&&!open[i]){
      const color=samples[i];head=tail=0;open[i]=1;q[tail++]=i;
      const absorb=j=>{if(!open[j]&&samples[j]===color){open[j]=1;q[tail++]=j;}};
      while(head<tail){each(q[head++],absorb);mass[color]++;left--;}
    }
    if(!mass.some(Boolean))throw Error('No exterior material frontier');
    waves.push(mass);
  }
  return waves;
}
function author(samples,w,h,bands){
 const waves=layerMasses(samples,w,h,bands),groups=waves.map((wave,d)=>wave.flatMap((n,color)=>n?[{wave:d,color,mass:n,parts:1}]:[]));
 // Merge small fringe remnants into a meaningful same-colour tank. Keep a
 // truly tiny colour if that is its entire physical stock. Never round the sum.
 for(let c=0;c<bands;c++){
   const chain=groups.flat().filter(g=>g.color===c);
   while(chain.length>1){
     let i=-1;for(let j=0;j<chain.length;j++)if(chain[j].mass<100&&(i<0||chain[j].mass<chain[i].mass))i=j;
     if(i<0)break;
     const tiny=chain[i],neighbour=chain[i>0?i-1:i+1];
     neighbour.mass+=tiny.mass;const wave=groups[tiny.wave];wave.splice(wave.indexOf(tiny),1);chain.splice(i,1);
   }
 }
 const entries=groups.flat(),total=entries.reduce((s,x)=>s+x.mass,0);
 const desired=3*Math.ceil(Math.max(18,entries.length,total/1250)/3);
 for(let i=entries.length;i<desired;i++){
   const eligible=entries.filter(x=>x.parts<x.mass);
   eligible.sort((a,b)=>(b.mass/b.parts-a.mass/a.parts)||a.wave-b.wave||a.color-b.color);
   if(!eligible.length)throw Error('Too few grains for balanced rack');eligible[0].parts++;
 }
 const plan=[];
 for(const wave of groups){
   // Distribute multiple simultaneous colours across the row. Interleave
   // sub-jobs proportionally; never hide an outside opener behind inner jobs.
   const jobs=wave.flatMap(g=>Array.from({length:g.parts},(_,i)=>({
     color:g.color,quota:Math.floor((i+1)*g.mass/g.parts)-Math.floor(i*g.mass/g.parts),
     progress:i/g.parts,parts:g.parts
   }))).sort((a,b)=>a.progress-b.progress||b.parts-a.parts||a.color-b.color);
   for(const {color,quota} of jobs)plan.push({color,quota});
 }
 return balanceLanes(plan);
}
function transform(src){
 const fs=require('fs'),path=require('path'),vm=require('vm');
 const ids=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../menu/menu_store.gd'),'utf8').match(/^const IDS = (\[.*\])/m)[1]);
 const before=src.slice(0,src.indexOf('const trialLayouts=Object.create(null);'));
 if(!before||!before.includes('function mobileFoxMask'))throw Error('capacity pack inputs changed');
 const layouts=vm.runInNewContext(before+'\n;({sandLayouts,mobileFoxMask})',{atob});
 const plans={};
 for(const id of ids){
   const l=layouts.sandLayouts[id],s=l.mask,arr=id==='fox'?layouts.mobileFoxMask(s):Buffer.from(s.samples,'base64');
   if(arr.length!==s.width*s.height)throw Error('Invalid stencil '+id);
   plans[id]=author(arr,s.width,s.height,l.colors.length);
 }
 const anchor='function makeKernel(id){';
 const validator='if(!sandLayout.capacityDemo&&(!stencil?.finishSets';
 if(src.split(anchor).length!==2||src.split(validator).length!==2)throw Error('capacity campaign pack anchor missing');
 // Trial layouts were cloned before this point. A plain ID now gets the new
 // primary campaign rack; legacy trial: IDs remain separately recognizable.
 return withAdmission(src.replace(anchor,'for(const [name,plan] of Object.entries('+JSON.stringify(plans)+')){sandLayouts[name].campaignCapacity=true;sandLayouts[name].capacityPlan=plan;}\n'+anchor)
 .replace(validator,'if(!sandLayout.campaignCapacity&&!sandLayout.capacityDemo&&(!stencil?.finishSets'));
}
module.exports={author,layerMasses,transform};
