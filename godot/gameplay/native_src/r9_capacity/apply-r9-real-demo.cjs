const fs=require('fs');const base=require('./apply-r9b.cjs');
const plans={
 fox:[{color:0,quota:2813},{color:1,quota:3400},{color:2,quota:4100},{color:3,quota:2749},{color:1,quota:3272},{color:2,quota:4000},{color:4,quota:24},{color:2,quota:4000},{color:2,quota:3649}],
 satellite:[{color:0,quota:1486},{color:1,quota:1800},{color:2,quota:1400},{color:3,quota:1550},{color:4,quota:2264},{color:5,quota:1071},{color:1,quota:1700},{color:2,quota:1367},{color:3,quota:1472},{color:1,quota:1608}],
 telescope:[{color:0,quota:2200},{color:1,quota:3949},{color:2,quota:431},{color:3,quota:1500},{color:4,quota:1638},{color:5,quota:1155},{color:6,quota:1601},{color:0,quota:2053},{color:3,quota:1299}]
};
function transform(s){
s=base(s);
const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);};
rep('function makeKernel(id){',`for(const [id,p] of Object.entries(${JSON.stringify(plans)})){sandLayouts[id].capacityPlan=p;sandLayouts[id].capacityDemo=true;}\nfunction makeKernel(id){`);
rep("if(!stencil?.finishSets||stencil.criticalGate!==undefined||capacityPlan.length>9||!capacityPlan.length)","if((!sandLayout.capacityDemo&&(!stencil?.finishSets||stencil.criticalGate!==undefined))||capacityPlan.length>15||!capacityPlan.length)");
rep("const finish=runningColors; // candidate color independently clearable, given completely removed colors only","const finish=sandLayout.capacityDemo?(stencil?.finishSets?.[colors|runningColors]??runningColors):runningColors; // demo chart optimistic, not quantity certificate");
rep("(stencil.finishSets[colors|1<<o.color]&1<<o.color)&&route(on,done|b)","(sandLayout.capacityDemo||(stencil.finishSets[colors|1<<o.color]&1<<o.color))&&route(on,done|b)");
rep("return route(started|1<<j.id,done0)?'ready':'enclosed';","return route(started|1<<j.id,done0)?'ready':'enclosed';");
rep("stage:{...stage,gridX:materialCols,gridZ:materialRows}","stage:{...stage,gridX:materialCols,gridZ:materialRows,capacityMode:!!capacityPlan}");
return s;}
module.exports={transform,plans};if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
