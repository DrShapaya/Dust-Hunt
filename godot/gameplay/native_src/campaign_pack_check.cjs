// Read-only game CPU replay via the same generated engine; no debug removals / teleports.
const fs=require("fs"),Module=require("module"),path=require("path");
const id=process.argv[2], script=process.argv[3]||path.join(__dirname,"../SandKernel.js");
const m=new Module(script,module);m.filename=script;m.require=(r)=>{if(r==="godot")return {RefCounted:class{}};throw Error(r)};
m._compile(fs.readFileSync(script,"utf8"),script);const k=new m.exports.default();k.init_level(id);
const state=()=>JSON.parse(k.summary_json()),start=state(),before=Date.now();let s=start;
const titles=["fox","wolf","squirrel","deer","raccoon","hedgehog","flag"];
if(!titles.includes(id)){
  const pack=JSON.parse(fs.readFileSync(process.argv[4]||path.join(__dirname,"compiled_artwork.json"),"utf8"));
  if(!pack[id])throw Error("Unregistered id "+id);
  const a=Buffer.from(pack[id].samples,"base64"),counts=[0,0,0,0,0];
  for(const v of a)if(v!==255)counts[v]++;
  if(String(counts)!==String(s.stock))throw Error("Wrong level/palette "+id+" "+s.stock+" expected "+counts);
}
while(s.settling&&s.tick<9000){k.advance_steps(15);s=state()}if(s.settling)throw Error("Did not settle");
const reverse=process.argv.includes("--reverse");const ids=id==="flag"?(reverse?[2,1,0]:[0,1,2]):(reverse?[2,1,0,4,3]:[0,1,2,3,4]);let next=0,noProgress=0,prev=s.stock.reduce((x,y)=>x+y);
for(let steps=0;steps<=900*90;steps+=15){
 if(next<ids.length&&steps>=next*180){if(!k.dispatch_robot(ids[next]))throw Error("queue blocked");next++}
 k.advance_steps(15); s=state();const stock=s.stock.reduce((x,y)=>x+y);
 if(stock===prev)noProgress+=15;else{noProgress=0;prev=stock}
 if(steps%10800===0)console.log("RUN",id,(steps/90).toFixed(0),s.stock);
 if(s.cleared){if(stock!==0||s.free!==5)throw Error("Premature victory");console.log("PASS",JSON.stringify({id,reverse,grains:start.total,tick:s.tick,afterSettleSeconds:(steps+15)/90,wallSeconds:(Date.now()-before)/1000,stock:s.stock,free:s.free}));return;}
 if(noProgress>=90*115){console.log("STALLED",JSON.stringify({id,stock:s.stock,tick:s.tick,poses:JSON.parse(k.snapshot_json()).poses.map(({id,color,x,z,phase})=>({id,color,x,z,phase}))}));process.exit(3);}
}console.log("TIMEOUT",id,s);process.exit(4);
