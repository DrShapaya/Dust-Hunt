const fs=require('fs');const base=require('./apply-r9-authored-final.cjs');
function transform(s){
s=base(s);
function one(a,b){if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);}
one('const jobs = jobPlan?jobPlan.map((spec,id)=>{\n    const col=spec.col??id%3,row=jobPlan.slice(0,id).filter((o,i)=>(o.col??i%3)===col).length;', 'const initialRanks=[0,0,0];\n  const jobs = jobPlan?jobPlan.map((spec,id)=>{\n    const col=spec.col??id%3,row=initialRanks[col]++;');
one('capacityPlan.length>9||!capacityPlan.length','!capacityPlan.length||capacityPlan.length%3!==0||capacityPlan.length>total');
one('const quotas=Array(bandCount).fill(0);\n   for(const [id,p] of capacityPlan.entries())','const quotas=Array(bandCount).fill(0),columnSizes=[0,0,0];\n   for(const [id,p] of capacityPlan.entries())');
one("if(capacityPlan.filter((q,i)=>(q.col??i%3)===(p.col??id%3)).length>3)throw Error('capacity rack column exceeds three');","columnSizes[p.col??id%3]++;");
one("if(!quotas.every((n,i)=>n===initialColorCounts[i]))throw Error('capacity sums mismatch');","if(!quotas.every((n,i)=>n===initialColorCounts[i]))throw Error('capacity sums mismatch');\n   if(columnSizes.some(n=>n!==capacityPlan.length/3))throw Error('capacity rack needs equal three columns');");
one('[{color:0,quota:4253},{color:1,quota:3949},{color:2,quota:431},{color:3,quota:2799},{color:4,quota:1638},{color:5,quota:1155},{color:6,quota:850},{color:6,quota:751}]','[{color:0,quota:4253},{color:1,quota:3949},{color:2,quota:431},{color:3,quota:2799},{color:4,quota:1638},{color:5,quota:1155},{color:6,quota:550},{color:6,quota:550},{color:6,quota:501}]');
const a=s.indexOf('   const select0=yard.select,snapshot0=yard.snapshot,all=(1<<yard.jobs.length)-1;');
const b=s.indexOf("   yard.select=id=>dispatchStatus(yard.jobs[id])==='ready'&&select0(id);",a);
if(a<0||b<a)throw Error('capacity guard anchor');
const guard=`   const select0=yard.select,snapshot0=yard.snapshot;
   // Three FIFO prefixes plus at most five occupied job IDs; no bit mask over jobs.
   // Color mask is only the existing small palette. Explicit stack bounds CPU and
   // avoids native recursion limits even for many hidden queue rows.
   const cols=[0,1,2].map(c=>yard.jobs.filter(j=>j.col===c));
   const colIndex=new Map(cols.flatMap(c=>c.map((j,i)=>[j.id,i])));
   const required=sandLayout.reserveJobs||[];
   if(required.some(id=>!yard.jobs[id]))throw Error('invalid required lease ID');
   let guardKey='',guardMemo=new Map();
   const guardStats={searches:0,visited:0,maxVisited:0,budgetExhaustions:0,uncertainReady:0,uncertainDenied:0};
   function dispatchStatus(j){
      if(!j||j.phase!=='queue'||cols[j.col].find(o=>o.phase==='queue')!==j)return 'queue';
      const used=yard.slots.filter(Boolean).length;if(used===yard.slots.length)return 'full';
      const key=materialRevision+':'+yard.jobs.map(o=>[o.phase,o.slot,o.accepted,o.reservedIDs.size].join('/')).join(',');
      if(key!==guardKey){guardKey=key;guardMemo.clear();}
      if(guardMemo.has(j.id))return guardMemo.get(j.id);
      const needed=yard.jobs.map(o=>o.quota-o.accepted-o.reservedIDs.size);
      const prefix=cols.map(c=>c.filter(o=>o.phase!=='queue').length);
      const active=yard.jobs.filter(o=>o.phase!=='queue'&&o.accepted<o.quota).map(o=>o.id);
      if(active.length>yard.slots.length)throw Error('too many real active capacity jobs');
      const base=Array(bandCount).fill(0);
      for(const [i,n] of capGraph.nodes.entries())if(n.color<bandCount)base[n.color]+=capGraph.counts[i];
      const sums=cols.map(c=>{const out=[Array(bandCount).fill(0)];for(const o of c){const row=out.at(-1).slice();row[o.color]+=needed[o.id];out.push(row);}return out;});
      function reserveAllows(pref,id,occupied){
        const pending=required.filter(i=>pref[yard.jobs[i].col]<=colIndex.get(i));
        return !(pending.length&&occupied+pending.length>=yard.slots.length&&!pending.includes(id));
      }
      if(!reserveAllows(prefix,j.id,used)){guardMemo.set(j.id,'enclosed');return 'enclosed';}
      const searchMemo=new Map(),memoReach=new Map(),budget=2048;let visited=0;
      function reachable(mask){
        if(memoReach.has(mask))return memoReach.get(mask);
        const ns=capGraph.nodes,counts=capGraph.counts,seen=new Uint8Array(ns.length),q=[],mass=Array(bandCount).fill(0);
        const open=i=>counts[i]===0||ns[i].color>=bandCount||(mask&1<<ns[i].color);
        for(let i=0;i<ns.length;i++)if(ns[i].edge&&open(i)){q.push(i);seen[i]=1;}
        for(let k=0;k<q.length;k++){const i=q[k],c=ns[i].color;if(c<bandCount)mass[c]+=counts[i];for(const v of ns[i].adj)if(!seen[v]&&open(v)){q.push(v);seen[v]=1;}}
        memoReach.set(mask,mass);return mass;
      }
      function start(pref,act,id){const c=yard.jobs[id].col,pp=pref.slice();pp[c]++;return {pref:pp,act:[...act,id].sort((a,b)=>a-b)};}
      function stateMass(pref,act){
        let ac=0,opening=0;const removed=base.map((_,c)=>sums[0][pref[0]][c]+sums[1][pref[1]][c]+sums[2][pref[2]][c]);
        for(const id of act){const o=yard.jobs[id];ac|=1<<o.color;removed[o.color]-=needed[id];}
        for(let c=0;c<removed.length;c++)if(removed[c]>0)opening|=1<<c;
        const rem=base.map((n,c)=>n-removed[c]),mass=reachable(ac|opening);
        return {rem,mass,ac};
      }
      const stateKey=(pref,act)=>pref.join(',')+':'+act.join(',');
      function route(initial){
        if(visited>=budget)return null;
        const stack=[{...initial,children:null,next:0}];
        while(stack.length){
          const f=stack.at(-1),key=stateKey(f.pref,f.act);
          if(f.children===null){
            const cached=searchMemo.get(key);
            if(cached!==undefined){if(cached){for(const x of stack)searchMemo.set(stateKey(x.pref,x.act),true);return true;}stack.pop();continue;}
            if(visited>=budget)return null;visited++;
            if(!f.act.length&&f.pref.every((n,c)=>n===cols[c].length)){for(const x of stack)searchMemo.set(stateKey(x.pref,x.act),true);return true;}
            const {mass,rem}=stateMass(f.pref,f.act),children=[];
            // Same deterministic finish-order and column-head order as the small
            // reference planner; no per-level magic, no material or robot change.
            for(const id of f.act){const o=yard.jobs[id];if(needed[id]<=Math.min(rem[o.color],mass[o.color]))children.push({pref:f.pref,act:f.act.filter(i=>i!==id)});}
            if(f.act.length<yard.slots.length){
              const heads=cols.map((c,i)=>c[f.pref[i]]).filter(Boolean).sort((a,b)=>a.id-b.id);
              for(const o of heads)if(reserveAllows(f.pref,o.id,f.act.length))children.push(start(f.pref,f.act,o.id));
            }
            f.children=children;
          }
          if(f.next>=f.children.length){searchMemo.set(key,false);stack.pop();}
          else stack.push({...f.children[f.next++],children:null,next:0});
        }
        return false;
      }
      const proposedState=start(prefix,active,j.id),proof=route(proposedState);
      // A budget timeout is NOT evidence of an enclosed queue. If all leases
      // would be occupied, reject only the explicit no-releasable upper bound.
      // Otherwise retain manual choice; record uncertainty for authoring QA.
      let result=proof===false?'enclosed':'ready';
      if(proof===null){
        guardStats.budgetExhaustions++;
        const {rem,mass}=stateMass(proposedState.pref,proposedState.act);
        if(used===yard.slots.length-1&&!proposedState.act.some(id=>needed[id]<=Math.min(rem[yard.jobs[id].color],mass[yard.jobs[id].color]))){result='enclosed';guardStats.uncertainDenied++;}
        else guardStats.uncertainReady++;
      }
      if(result==='ready'&&used===yard.slots.length-1){
        const robust=(state)=>{
          let cMask=0;const groups=Array.from(base,()=>[]);
          for(const id of state.act){const o=yard.jobs[id];cMask|=1<<o.color;groups[o.color].push(needed[id]);}
          const mass=reachable(cMask),competition=groups.some(g=>g.length>1&&g.every(n=>n>0));
          const release=groups.some((g,c)=>g.length&&(g.some(n=>n===0)||mass[c]>=g.reduce((a,b)=>a+b,0)-g.length+1));
          return {mass,cMask,competition,release};
        };
        const proposed=robust(proposedState);
        if(proposed.competition&&!proposed.release){
          for(const o of cols.map((c,i)=>c[prefix[i]]).filter(Boolean).sort((a,b)=>a.id-b.id)){
            if(o===j||o.color===j.color||!reserveAllows(prefix,o.id,used))continue;
            const candidateState=start(prefix,active,o.id),candidate=robust(candidateState);
            if(candidate.release&&candidate.mass.some((n,c)=>n>proposed.mass[c])&&route(candidateState)===true){result='capacityReserve';break;}
          }
        }
      }
      guardStats.searches++;guardStats.visited+=visited;guardStats.maxVisited=Math.max(guardStats.maxVisited,visited);
      guardMemo.set(j.id,result);return result;
   }
   yard.capacityGuardStats=()=>({...guardStats});
`;
s=s.slice(0,a)+guard+s.slice(b);
one("return {tick,stock:[...stock],free:yard.slots.filter(s=>!s).length,jobs,by,absorbed};","return {tick,stock:[...stock],free:yard.slots.filter(s=>!s).length,jobs,by,absorbed,admission:yard.capacityGuardStats?.()};");
return s;
}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
