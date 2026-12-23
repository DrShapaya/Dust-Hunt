const fs=require('fs');const [src,out]=process.argv.slice(2);let s=fs.readFileSync(src,'utf8');
const a="if(alternateBudget>0){alternateBudget--;const plan=chooseStation(pose,color,avoid);if(plan?.path?.length){station=plan;return;}}";
if(s.split(a).length!==2)throw Error(a);
s=s.replace(a,a.replace('if(plan?.path?.length){station=plan;return;}','if(plan?.path?.length){let x=pose.x,z=pose.z,length=0;for(const p of plan.path){length+=Math.hypot(p.x-x,p.z-z);x=p.x;z=p.z;}if(length<=2.4){station=plan;return;}}'));
fs.writeFileSync(out,s,{flag:'wx'});
