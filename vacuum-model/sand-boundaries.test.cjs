// Actual standalone worker; virtual time only. Run: node vacuum-model/sand-boundaries.test.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const layouts=Function(read('sand-fox-mask.js')+'\n'+read('sand-woodland-masks.js')+'\n'+read('sand-stencils.js')+';return sandLayouts')();
const worker=read('../sand-flag.html').match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const nav=Function(read('sand-planner.js')+'\n'+read('sand-egress.js')+'\n'+read('sand-navigation.js')+';return sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation')();
const source=read('sand-yard.js')+'\n'+read('sand-rig.js')+'\n'+nav+'\n'+worker;
function start(layout){
 let now=0,timer=null,frame;const self={},Clock={now:()=>now},onframe=d=>{if(d.vehicles)frame=d;};
 const q=Function('sandLayout','performance','self','postMessage','setTimeout','clearTimeout',source+`
 return {get tick(){return tick;},get settling(){return settling;},
 audit(){let bad=0,screen=0,center=0;let smallest=Infinity;
   // Independently enumerate cell rectangles intersecting conservatively sized discs.
   function fits(cx,cz,rad,tone){const cw=stencilWidth/stencil.width,ch=stencilDepth/stencil.height;
    const px=cx/cw+stencil.width/2,pz=cz/ch+stencil.height/2;
    for(let y=Math.floor(pz-rad/ch);y<=Math.floor(pz+rad/ch);y++)
    for(let x=Math.floor(px-rad/cw);x<=Math.floor(px+rad/cw);x++){
     if(x>=0&&y>=0&&x<stencil.width&&y<stencil.height&&samples[y*stencil.width+x]===tone)continue;
     const dx=Math.max(0,x-px,px-x-1)*cw,dz=Math.max(0,y-pz,pz-y-1)*ch;
     if(dx*dx+dz*dz<rad*rad-1e-10)return false;}return true;}
   for(let id=0;id<total;id++){const p=id*4,g=id*3,r=grain[g],x=position[p],y=position[p+1],z=position[p+2],tone=grain[g+1];
    if(stencilAt(x,z)!==tone)center++;if(!fits(x,z,r*1.16,tone))bad++;
    if(!fits(x,z-y*9.3/13,r*1.16*Math.hypot(1,9.3/13),tone))screen++;
    smallest=Math.min(smallest,r);}
   return {total,bad,center,screen,smallest};},
 counterFor:(tone,x0,x1,y0,y1)=>{const ids=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const id=ownerCell[y*stencil.width+x];if(id>=0&&grain[id*3+1]===tone)ids.push(id);
 }return ()=>ids.reduce((n,id)=>n+(status[id]===0),0);},
 stock:()=>[...stock],view:()=>yard.snapshot(),pt:(col,row)=>[(col+.5-stencil.width/2)*stencilWidth/stencil.width,(row+.5-stencil.height/2)*stencilDepth/stencil.height],
 testRay:(x,z,tx,tz,c)=>visible(x,z,tx,tz,c)};`)(layout,Clock,self,onframe,fn=>(timer=fn,1),()=>{timer=null});
 const pump=(n)=>{for(let i=0;i<n;i++){now+=1000/30;const f=timer;timer=null;if(f)f();}};
 return {q,cmd:d=>self.onmessage({data:d}),pump,frame:()=>frame};
}
const mode=process.argv[2]||'all';
if(mode==='all'||mode==='ring'){
 const w=64,h=64,pix=Buffer.alloc(w*h,255);
 for(let y=23;y<=39;y++)for(let x=23;x<=39;x++)if(x<=24||x>=38||y<=24||y>=38)pix[y*w+x]=1;
 for(let y=30;y<=32;y++)for(let x=30;x<=32;x++)pix[y*w+x]=0;
 const r=start({mask:{width:w,height:h,samples:pix.toString('base64')},colors:[{},{}]});
 r.pump(500);r.cmd({dispatch:0});r.pump(1200);
 const v=r.q.view().poses.find(p=>p.id===0);assert.ok(v.waiting,'sealed target must park');assert.equal(v.flow,0);assert.equal(r.q.stock()[0],9);
 let tick=r.q.tick;r.pump(180);assert.equal(r.q.tick,tick,'worker sleeps, no retreat loop');
 assert.ok(r.q.view().slots.some(s=>s?.id===0));const [tx,tz]=r.q.pt(31,31);assert.equal(r.q.testRay(v.x,v.z,tx,tz,0),false);
 // Make an actual aperture with the simulation's manual suction, not by overriding the route.
 for(const row of [39,38])for(const col of [27,29,31,33,35]){
   const [x,z]=r.q.pt(col,row);r.cmd({suction:true,x,z});r.pump(70);
 }
 r.cmd({suction:false});assert.ok(r.q.testRay(...r.q.pt(31,42),tx,tz,0),'now an open path');
 for(let i=0;i<200&&r.q.stock()[0]===9;i++)r.pump(15);
 assert.ok(r.q.stock()[0]<9,'parked controller must wake and collect through the opened passage');
 console.log('PASS sealed pocket: no pickup, no reversing or slot release; manual opening wakes same vacuum and it collects.',r.q.stock());
}
if(mode==='strip'||mode==='all'){
 const w=196,h=188,raw=Buffer.alloc(w*h,255);
 for(let y=149;y<157;y++)for(let x=28;x<117;x++)raw[y*w+x]=1;
 for(let x=28;x<117;x++)raw[157*w+x]=0;
 for(const [x,y] of [[22,157],[118,156],[122,154],[125,154]])raw[y*w+x]=0;
 const r=start({mask:{width:w,height:h,samples:raw.toString('base64')},colors:[{},{}]});
 r.pump(300);r.cmd({dispatch:0});let stock=0;
 for(let t=0;t<500;t++){r.pump(15);stock=r.q.stock()[0];if(!r.q.view().slots.some(v=>v?.id===0))break;
   if(t%100===0)console.log('strip',t,stock,r.q.view().poses.find(p=>p.id===0)?.waiting);}
 console.log('strip remainder',stock,JSON.stringify(r.q.view().poses.find(v=>v.id===0)));
 assert.equal(stock,0,'reachable, one-cell strip and its sparse tail must all enter the nozzle');
 assert.ok(!r.q.view().slots.some(v=>v?.id===0),'all flights must finish, not just leave the ground');
}
if(mode==='all'||mode==='nose'){
 const r=start(layouts.wolf);r.pump(650);
 // The source mask, not a crop-specific replacement board. These are the only black regions.
 const nose=r.q.counterFor(0,0,11,60,70),eye=r.q.counterFor(0,40,55,53,70);
 assert.equal(nose(),105);assert.equal(eye(),201);r.cmd({dispatch:0});
 let first=0,clear=0,turn=0,prev;
 for(let frame=1;frame<=30*20;frame++){
   r.pump(1);const p=r.q.view().poses.find(p=>p.id===0),n=nose();
   if(n<105&&!first)first=frame;if(!n&&!clear)clear=frame;
   if(first&&!clear&&prev!=null)turn+=Math.abs(Math.atan2(Math.sin(p.yaw-prev),Math.cos(p.yaw-prev)));
   prev=p.yaw;
   assert.equal(eye(),201,'closed eye must not be collected through other material');
   if(clear&&p.waiting)break;
 }
 assert.ok(first&&clear,'must remove the whole open nose');
 assert.ok((clear-first)/30<6,'no slow grain-by-grain circling');
 assert.ok(turn<2*Math.PI,'no full circle after first pickup');
 assert.ok(r.q.view().poses[0].waiting&&r.q.view().slots.some(v=>v?.id===0),'keep slot and wait for eye access');
 console.log('PASS wolf: all 105 nose grains in',((clear-first)/30).toFixed(2),'s after first pickup (',
   (clear/30).toFixed(2),'s from dispatch); accumulated turn',(turn*180/Math.PI).toFixed(0),'deg; eye 201/201 intact.');
}
if(!['ring','strip','nose'].includes(mode))for(const [id,l] of Object.entries(layouts)){
 if(!l.mask||mode!=='all'&&mode!==id)continue;
 const r=start(l);r.pump(650);assert.ok(!r.q.settling,id+' did not settle');const a=r.q.audit();console.log(id,JSON.stringify(a));
 assert.equal(a.center,0);assert.equal(a.bad,0);assert.equal(a.screen,0);assert.ok(a.smallest>0);
}
