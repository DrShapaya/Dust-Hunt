const fs=require('fs');let s=fs.readFileSync('raster-base.cjs','utf8');
function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);}
r('const emptyFailure=cleanupLocal&&emptyTime>.24&&!hasTarget;', 'const emptyFailure=emptyTime>.24&&!hasTarget;');
r("if (dry > 0.8 || stalled > 0.45 || emptyFailure)","if (dry > 0.8 || stalled > 0.45 || emptyFailure || (working && dry > .3 && !hasTarget))");
fs.writeFileSync('raster-empty.cjs',s);
