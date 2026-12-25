const fs=require('fs');const base=require('./apply-r9-authored.cjs');
function transform(s){
s=base(s);
const a=JSON.stringify([{color:0,quota:1486},{color:1,quota:2600},{color:2,quota:1400},{color:3,quota:3022},{color:4,quota:2264},{color:5,quota:1071},{color:1,quota:2508},{color:2,quota:1367}]);
const b=JSON.stringify([{color:0,quota:1486},{color:1,quota:1800},{color:2,quota:1400},{color:3,quota:1550},{color:4,quota:2264},{color:5,quota:1071},{color:1,quota:3308},{color:2,quota:1367},{color:3,quota:1472}]);
if(s.split(a).length!==2)throw Error('plan');return s.replace(a,b);}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
