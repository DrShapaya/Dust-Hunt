const fs=require('fs');const base=require('./apply-r9-real-demo.cjs').transform;
function transform(s){
s=base(s);
function rep(a,b){if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);}
rep('if(capacityPlan&&on)throw Error("isolated R9 fixture does not support manual color/count changes");','if(capacityPlan){manual.active=false;paintQueue.length=0;return;}');
rep('if (vehicles.every(({ pose }) => !overlapsBody(pose.x, pose.z, Math.sin(pose.yaw), Math.cos(pose.yaw),\n        x0, z0, radius + 0.016))) {','if (vehicles.every(({ pose }) => !overlapsBody(pose.x, pose.z, Math.sin(pose.yaw), Math.cos(pose.yaw),\n        x0, z0, radius + 0.016))&&(!capacityPlan||Array.from(leavingBodies).every(p=>!overlapsBody(p.x,p.z,Math.sin(p.yaw),Math.cos(p.yaw),x0,z0,radius+.016)))) {');
rep('sandLayouts[id].capacityPlan=p;sandLayouts[id].capacityDemo=true;','if(id!=="telescope"){sandLayouts[id].capacityPlan=p;sandLayouts[id].capacityDemo=true;}');
return s;
}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
