// Real worker completion signal + the actual HUD persistence helper. No browser storage required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const f=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const embedded=f('../sand-flag.html').match(/<script id="sand-physics" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const nav=Function(f('sand-planner.js')+f('sand-egress.js')+f('sand-navigation.js')+';return sandVacuumPlanner+sandVacuumEgress+sandVacuumNavigation')();
const raw=f('sand-yard.js')+f('sand-rig.js')+nav+embedded;
const buf=Buffer.alloc(64*64,255);for(let y=44;y<48;y++)for(let x=28;x<34;x++)buf[y*64+x]=0;
const tiny={mask:{width:64,height:64,samples:buf.toString('base64')},colors:[{}]};
const self={},w=Function('sandLayout','performance','self','postMessage','setTimeout','clearTimeout',raw+`
 return {clear:()=>confirmedLevelClear(),total,settled:()=>!settling,slots:()=>yard.slots.some(Boolean),stock:()=>stock[0],flights:()=>vehicles.reduce((s,v)=>s+v.flights.length,0),
 step(){if(settling){step();settling=count!==total||activeCount!==0;}else{tick++;cleanStep();}advanceYard();}};`)(tiny,{now:()=>0},self,()=>{},()=>1,()=>{});
assert.equal(w.clear(),false,'empty dock at startup is not completion');while(!w.settled())w.step();assert.equal(w.clear(),false,'empty dock after settling is not completion');self.onmessage({data:{dispatch:0}});
let flightTest=false,dockTest=false;for(let i=0;i<27000&&!w.clear();i++){w.step();if(w.stock()===0&&w.flights()){flightTest=true;assert.equal(w.clear(),false);}if(w.stock()===0&&!w.flights()&&w.slots()){dockTest=true;assert.equal(w.clear(),false);}}
assert.ok(w.clear()&&flightTest&&dockTest,'final signal after last flight/dock');
const save=Function(f('sand-hud.js')+';return recordSandCompletion')(),L={wolf:{},fox:{}},db=new Map();
const rd=(k,fallback)=>db.get(k)??fallback,wr=(k,v)=>db.set(k,v);
assert.equal(save({},L,rd,wr),false);assert.equal(db.size,0);assert.ok(save(L.fox,L,rd,wr));assert.ok(save(L.fox,L,rd,wr));save(L.wolf,L,rd,wr);
assert.deepEqual(db.get('completedLevels'),['fox','wolf']);console.log('PASS no false completion at start/settle or last flight/held dock; complete only after actual absorption; known IDs deduplicated.');
