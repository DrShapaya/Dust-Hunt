'use strict';
// Exact production-prefix regression for the mirrored Kettle case.
// No dispatch state/stock/leases altered. Stop on bounded simulation time, with the
// rest of level intentionally not claimed as completed; integration matrix owns that.
const fs=require('fs'),p=require('path'),M=require('module'),crypto=require('crypto'),assert=require('node:assert/strict');
const src=p.resolve(process.argv[3]),ks=process.env.DUST_TEST_KERNEL=p.resolve(process.argv[2]);
let s=fs.readFileSync(src,'utf8');
const ins=`const obsDeep={maxMs:0,ms:0,calls:0,by:{},proofs:[],exit:{id:1,back:0,maxDry:0,dry:0,roadS:0,done:null,strictContact:0,strictFirst:null,advanceMax:0,positions:[]}};
function searchForwardExit(j,zStop){const t=process.hrtime.bigint(),q=realSearchForwardExit(j,zStop),ms=Number(process.hrtime.bigint()-t)*1e-6;obsDeep.calls++;obsDeep.ms+=ms;obsDeep.maxMs=Math.max(obsDeep.maxMs,ms);const row=obsDeep.by[j.id]??={calls:0,maxExpanded:0,solved:0};row.calls++;row.maxExpanded=Math.max(row.maxExpanded,j.deepExitSearch?.expanded||0,j.deepExitExpanded||0);if(q){row.solved++;obsDeep.proofs.push({tick,id:j.id,expanded:j.deepExitExpanded,path:q.length,from:[j.x,j.z,j.yaw],end:q.at(-1)});}return q;}function realSearchForwardExit(j,zStop){`;
const exitIns=`function leaveStage(j,dt){if(j.id!==1)return realLeaveDeep(j,dt);
 const a={x:j.x,z:j.z,y:j.yaw},v=obsDeep.exit;realLeaveDeep(j,dt);
 if(j.phase==='gone'){v.done=tick;return;}
 if(a.z<driveTop()+.33)return;
 const dx=j.x-a.x,dz=j.z-a.z,dy=angleDelta(a.y,j.yaw),d=Math.hypot(dx,dz),dot=dx*Math.sin(a.y+dy/2)+dz*Math.cos(a.y+dy/2);
 v.roadS+=dt;v.advanceMax=Math.max(v.advanceMax,d);if(d>1e-6&&dot<-1e-9)v.back+=d;
 if(d<1e-6&&Math.abs(dy)<1e-7){v.dry++;v.maxDry=Math.max(v.maxDry,v.dry);}else v.dry=0;
 if(j.z>=driveTop()+.33&&groundBlocked(j.x,j.z,j.yaw,0,false)){v.strictContact++;v.strictFirst??=tick;}
 if(tick%45===0)v.positions.push([tick,j.x,j.z,j.yaw]);
}function realLeaveDeep(j,dt){`;
const anchor='function searchForwardExit(j,zStop){',exitAnchor="function leaveStage(j,dt){if(j.phase==='gone'){leavingBodies.delete(j);return;}";
const raw=fs.readFileSync(ks,'utf8'),deep=raw.includes(anchor);
const store=ins.split('function searchForwardExit')[0];
let testKernel=deep?raw.replace(anchor,ins):raw.replace(exitAnchor,store+exitAnchor);
testKernel=testKernel.replace(exitAnchor,exitIns+exitAnchor.slice('function leaveStage(j,dt){'.length));
testKernel=testKernel.replace('capacityLedger(){','deepExitTest(){return obsDeep;},capacityLedger(){');
globalThis.r11FixtureSource=testKernel;
s=s.replace("ss=fs.readFileSync(script,'utf8')","ss=globalThis.r11FixtureSource");
s=s.replace('if(s.cleared)break;',"if((s.tick-settled)>90*58){const v=k.sim.deepExitTest(),p=snap().poses.find(x=>x.id===1);console.log('EXIT-PREFIX',JSON.stringify({digest:KERNEL_DIGEST,tick:s.tick,stock:s.stock,free:s.free,pose:p??null,diag:v,stats:k.sim.exitStats()}));process.exitCode=0;return {id,policy,ok:true,partial:true};} if(s.cleared)break;");
const sha=crypto.createHash('sha256').update(fs.readFileSync(ks)).digest('hex');
s="const KERNEL_DIGEST="+JSON.stringify(sha)+";\n"+s;
const m=new M(src,module);m.filename=src;m.paths=M._nodeModulePaths(p.dirname(src));process.argv=[process.execPath,src,'kettle','left'];m._compile(s,src);
