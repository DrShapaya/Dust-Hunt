const fs=require('fs');const base=require('./apply-r9-quantity-risk.cjs');
function transform(s){
s=base(s);
function one(a,b){if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);}
const satOld=JSON.stringify([{color:0,quota:1486},{color:1,quota:1800},{color:2,quota:1400},{color:3,quota:1550},{color:4,quota:2264},{color:5,quota:1071},{color:1,quota:1700},{color:2,quota:1367},{color:3,quota:1472},{color:1,quota:1608}]);
const satNew=JSON.stringify([{color:0,quota:1486},{color:1,quota:2600},{color:2,quota:1400},{color:3,quota:3022},{color:4,quota:2264},{color:5,quota:1071},{color:1,quota:2508},{color:2,quota:1367}]);
one(satOld,satNew);
one("capacityPlan.length>15||!capacityPlan.length","capacityPlan.length>9||!capacityPlan.length");
one("quotas[p.color]+=p.quota;","quotas[p.color]+=p.quota;\n      if(capacityPlan.filter((q,i)=>(q.col??i%3)===(p.col??id%3)).length>3)throw Error('capacity rack column exceeds three');");
one("return {tick,stock:[...stock],free:yard.slots.filter(s=>!s).length,jobs,by,absorbed};","if(by.reduce((n,x)=>n+x.accepted,0)!==absorbed)throw Error('absorption counter mismatch');\n    return {tick,stock:[...stock],free:yard.slots.filter(s=>!s).length,jobs,by,absorbed};");
return s;
}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
