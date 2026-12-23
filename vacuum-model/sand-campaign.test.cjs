// Run from the project root: node vacuum-model/sand-campaign.test.cjs flag
// Drives the production worker at fixed tick and sends only legal top-of-column taps.
const fs=require('node:fs'),path=require('node:path');
const f=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const layouts=Function(f('sand-fox-mask.js')+'\n'+f('sand-woodland-masks.js')+'\n'+f('sand-stencils.js')+'\nreturn sandLayouts')();
const worker=f('../sand-flag.html').match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const nav=Function(f('sand-planner.js')+'\n'+f('sand-egress.js')+'\n'+f('sand-navigation.js')+';return sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation')();
const source=f('sand-yard.js')+'\n'+f('sand-rig.js')+'\n'+nav+'\n'+worker;
const sourceId=require('node:crypto').createHash('sha256').update(source).digest('hex').slice(0,12);
const name=process.argv[2]||'flag',order=process.argv[3]||'normal',runId=process.argv[4]||'adhoc';
const a=layouts[name];if(!a)throw Error('unknown layout');
const self={},w=Function('sandLayout','performance','self','postMessage','setTimeout','clearTimeout',source+`
 return {step(n){for(let i=0;i<n;i++){if(settling){step();settling=count!==total||activeCount!==0;}else{tick++;cleanStep();}advanceYard();}},
 stock:()=>[...stock],settling:()=>settling,view:()=>yard.snapshot(),tick:()=>tick,
 inspect:()=>vehicles.map(v=>({id:v.id,c:v.color,x:+v.pose.x.toFixed(2),z:+v.pose.z.toFixed(2),yaw:+v.pose.yaw.toFixed(2),flow:+v.pose.flow.toFixed(1),wait:!!v.pose.waiting,reason:v.pose.waitReason||'',flight:v.flights.length})),
 dis:id=>{if(!yard.select(id))throw Error('illegal dispatch: '+id);},
 routeDiag:()=>vehicles.filter(v=>stock[v.color]>0).map(v=>{
    driving=v;const p=v.pose,startBlocked=blocked(p.x,p.z,p.yaw,0,v.color);const st=chooseStation(p,v.color,[]),here=!!st&&!st.trapped,trapped=!!st?.trapped;
    const check=(x,z)=>{const pp={x,z,yaw:Math.PI};if(blocked(x,z,pp.yaw,0,v.color))return false;const candidate=chooseStation(pp,v.color,[]);return !!candidate&&!candidate.trapped;};
    const gates=here?[]:[[-stage.artWidth/2-1.6,0],[stage.artWidth/2+1.6,0],[0,-stage.artDepth/2-1.6],[0,stage.artDepth/2+1.6]].map(([x,z])=>check(x,z));
    driving=null;return {id:v.id,color:v.color,here,trapped,startBlocked,gates};}),
 remaining:()=>{let edge=Array.from(stock,()=>[0,0,0,0,0]);
 for(let i=0;i<total;i++)if(status[i]===0){const t=grain[i*3+1],x=position[i*4]/stage.artWidth,z=position[i*4+2]/stage.artDepth;
 edge[t][x<-.30?0:x>.30?1:z<-.28?2:z>.28?3:4]++;}return edge;}
};`)(a,{now:()=>0},self,()=>{},()=>1,()=>{});
while(w.settling())w.step(15);const initial=w.stock(),limit=Number(process.env.DUST_LIMIT||600),dryLimit=Number(process.env.DUST_DRY||45);
const sum=s=>s.reduce((a,b)=>a+b,0);let last=sum(initial),lastChange=0,secs=0;const maxDispatched=order==='five'?5:a.colors.length;
const ids=order==='reverse'?[2,1,0,4,3]:order==='blue'?[0]:order==='leftyellow'?[1]:order==='red'?[2]:[0,1,2,3,4];
const selected=ids.slice(0,maxDispatched);let minx=Infinity,maxx=-Infinity,minz=Infinity,maxz=-Infinity;
console.log('START',name,order,runId,initial);
for(;secs<limit;secs++){
 if(secs<selected.length*2&&secs%2===0)w.dis(selected[secs/2]);
 w.step(90);const stock=w.stock(),n=sum(stock),poses=w.inspect();if(n!==last){last=n;lastChange=secs;}
 for(const p of poses){minx=Math.min(minx,p.x);maxx=Math.max(maxx,p.x);minz=Math.min(minz,p.z);maxz=Math.max(maxz,p.z);}
 if(secs%30===0)console.log('PROGRESS',name,secs,JSON.stringify(stock),JSON.stringify(poses));
 if((!n&&!w.view().slots.some(Boolean))||secs-lastChange>=dryLimit)break;
}
const row={name,order,runId,sourceId,complete:sum(w.stock())===0&&!w.view().slots.some(Boolean),initial,stock:w.stock(),removed:sum(initial)-sum(w.stock()),seconds:secs+1,sincePickup:secs-lastChange,status:w.inspect(),diag:process.env.DUST_DIAG==='1'?w.routeDiag():[],edges:w.remaining(),bounds:[minx,maxx,minz,maxz]};
console.log('RESULT',JSON.stringify(row));if(runId!=='adhoc')fs.writeFileSync(path.join(require('node:os').tmpdir(),'dust-campaign-'+runId+'-'+name+'-'+order+'.json'),JSON.stringify(row,null,2));


// A short diagnostic run may produce a report, but never silently passes.
const single={blue:0,leftyellow:1,red:2}[order];
const passed=single===undefined?row.complete:row.stock.every((n,i)=>n===(i===single?0:initial[i]))&&!w.view().slots.some(Boolean);
if(!passed){console.error('FAIL: objective incomplete or dock still occupied');process.exitCode=1;}
