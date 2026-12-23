const fs=require('fs');const [src,out]=process.argv.slice(2);let s=fs.readFileSync(src,'utf8');function r(a,b){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,b);}
r('let waitKey=null, wakeAt=0, escapeBudget=3, egressKey=null;', 'let waitKey=null, wakeAt=0, escapeBudget=3, egressKey=null;let alternateBudget=3;');
r('takeGrain() { stock[color]--;','takeGrain() { alternateBudget=3;stock[color]--;');
r('avoid.push(end ? { ...end, yaw: station.yaw,empty:emptyFailure } : { x: pose.x, z: pose.z, yaw: workYaw,empty:emptyFailure });',`const failedTurn=!!(escape&&station&&!station.path.length);
        const failedXY=end||pose, failedYaw=escape&&station?station.yaw:workYaw;
        avoid.push({x:failedXY.x,z:failedXY.z,yaw:failedYaw,empty:emptyFailure,turn:failedTurn,rev:materialRevision});`);
// Do not spend another drive cycle on the same proven failed aim/turn. Narrow exclusion by pose, heading and changed front.
r('          if (best && score >= best.score) continue;',`          if (best && score >= best.score) continue;
          let misses=0;for(const q of avoided){if((q.empty||q.turn)&&q.rev===materialRevision&&Math.hypot(x-q.x,z-q.z)<.43&&Math.abs(angleDelta(q.yaw,yaw))<.70)misses++;}
          if(misses>=2)continue;`);
r("if(escapeBudget<=0){park('route-collision');return;}escapeBudget--;",`if(escapeBudget<=0){
        if(alternateBudget>0){alternateBudget--;const plan=chooseStation(pose,color,avoid);if(plan?.path?.length){station=plan;return;}}
        park('route-collision');return;
      }escapeBudget--;`);
fs.writeFileSync(out,s,{flag:'wx'});

