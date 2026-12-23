const fs=require('fs');const [src,out]=process.argv.slice(2);let s=fs.readFileSync(src,'utf8');function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);}
r('const zStop=driveTop()+.33, h=Math.PI;', 'const zStop=driveTop()+.33, h=Math.PI;const finishedCell=n=>n>=0&&nodeZ(n)<zStop;');
r('if(j.z<zStop){', 'if(j.z<zStop||finishedCell(boardNode(j.x,j.z))){');
r('if(nodeZ(n)<zStop){finish=n;break;}', 'if(finishedCell(n)){finish=n;break;}');
fs.writeFileSync(out,s,{flag:'wx'});
