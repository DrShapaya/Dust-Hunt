'use strict';
// A display row does not encode a special left-side monopoly. Keep wave timing
// and quotas intact; choose among the six permutations of each three-job row.
module.exports=function balanceLanes(plan){
 const nColors=Math.max(...plan.map(j=>j.color))+1;
 const counts=Array.from({length:3},()=>Array(nColors).fill(0));
 const last=Array.from({length:3},()=>Array(nColors).fill(-100));
 const perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
 const out=[];for(let i=0;i<plan.length;i+=3){
  let win=perms[0],best=Infinity;const row=i/3;
  for(const p of perms){let score=0;for(let c=0;c<3;c++){
    const color=plan[i+p[c]].color;
    score+=8*counts[c][color]+Math.max(0,4-(row-last[c][color]));
   }
   if(score<best){best=score;win=p;}
  }
  for(let c=0;c<3;c++){const j=plan[i+win[c]];counts[c][j.color]++;last[c][j.color]=row;out.push(j);}
 }
 return out;
};