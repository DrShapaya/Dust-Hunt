const fs=require('fs');const base=require('./apply-r9-scalable.cjs');
function transform(s){
s=base(s);
function one(a,b){if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);}
one('[{color:0,quota:4253},{color:1,quota:3949},{color:2,quota:431},{color:3,quota:2799},{color:4,quota:1638},{color:5,quota:1155},{color:6,quota:550},{color:6,quota:550},{color:6,quota:501}]','[{color:1,quota:3949},{color:3,quota:2799},{color:0,quota:4253},{color:4,quota:1638},{color:5,quota:1155},{color:2,quota:431},{color:6,quota:550},{color:6,quota:550},{color:6,quota:501}]');
one('sandLayouts[id].reserveJobs=[2,5];','sandLayouts[id].reserveJobs=[1,2,4,5];');
one("if((!sandLayout.capacityDemo&&(!stencil?.finishSets||stencil.criticalGate!==undefined))||!capacityPlan.length||capacityPlan.length%3!==0||capacityPlan.length>total)throw Error('R9 prototype needs explicit fixture chart; criticalGate unsupported');","if(!sandLayout.capacityDemo&&(!stencil?.finishSets||stencil.criticalGate!==undefined))throw Error('R9 prototype needs explicit fixture chart; criticalGate unsupported');\n   if(!capacityPlan.length||capacityPlan.length%3!==0)throw Error('capacity rack count must be a positive multiple of three');\n   if(capacityPlan.length>total)throw Error('capacity rack cannot exceed grain count');");
const a=JSON.stringify([{color:0,quota:2813},{color:1,quota:3400},{color:2,quota:4100},{color:3,quota:2749},{color:1,quota:3272},{color:2,quota:4000},{color:4,quota:24},{color:2,quota:4000},{color:2,quota:3649}]);
const b=JSON.stringify([{color:0,quota:2813},{color:1,quota:3400},{color:2,quota:2300},{color:3,quota:2749},{color:1,quota:3272},{color:2,quota:2300},{color:4,quota:24},{color:2,quota:2300},{color:2,quota:2300},{color:2,quota:2300},{color:2,quota:2300},{color:2,quota:1949}]);
one(a,b);return s;
}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
