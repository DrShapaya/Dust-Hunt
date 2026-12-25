const fs=require('fs');const base=require('./apply-r9-playable.cjs');
function transform(s){
s=base(s);
function rep(a,b){if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);}
rep('if(id!=="telescope"){sandLayouts[id].capacityPlan=p;sandLayouts[id].capacityDemo=true;}','sandLayouts[id].capacityPlan=id==="telescope"?[{color:0,quota:4253},{color:1,quota:3949},{color:2,quota:431},{color:3,quota:2799},{color:4,quota:1638},{color:5,quota:1155},{color:6,quota:850},{color:6,quota:751}]:p;sandLayouts[id].capacityDemo=true;if(id==="telescope")sandLayouts[id].reserveJobs=[2,5];');
rep('const yard = createSandYard(bandCount,stage.dockZ,capacityPlan);',`// Grain components and current grounded mass (updated only at genuine lift/return).
 const capGraph=capacityPlan?(()=>{
   const labels=new Int32Array(samples.length).fill(-1),nodes=[],grainNode=new Int32Array(total);
   for(let i=0;i<samples.length;i++){
     if(labels[i]>=0)continue;const color=samples[i],id=nodes.length,queue=[i],node={color,n:0,edge:false,adj:new Set()};
     nodes.push(node);labels[i]=id;
     for(let q=0;q<queue.length;q++){
       const j=queue[q],x=j%stencil.width,z=(j/stencil.width)|0;
       if(x===0||z===0||x===stencil.width-1||z===stencil.height-1)node.edge=true;
       if(color<bandCount){node.n++;grainNode[ownerCell[j]]=id;}
       for(const k of [x>0?j-1:-1,x<stencil.width-1?j+1:-1,z>0?j-stencil.width:-1,z<stencil.height-1?j+stencil.width:-1]){
         if(k<0)continue;
         if(labels[k]>=0){if(labels[k]!==id){node.adj.add(labels[k]);nodes[labels[k]].adj.add(id);}continue;}
         if(samples[k]===color){labels[k]=id;queue.push(k);}
       }
     }
   }
   for(const node of nodes)node.adj=Array.from(node.adj);
   const counts=Int32Array.from(nodes,p=>p.n);
   return {nodes,counts,grainNode,adjust(id,delta){counts[grainNode[id]]+=delta;if(counts[grainNode[id]]<0)throw Error('component negative');}};
 })():null;
 const yard = createSandYard(bandCount,stage.dockZ,capacityPlan);`);
rep('capacityJob.reservedIDs.add(grainId);}','capacityJob.reservedIDs.add(grainId);capGraph.adjust(grainId,-1);}');
rep('if(!capacityJob.reservedIDs.delete(returnedId))throw Error("bad reservation return");','if(!capacityJob.reservedIDs.delete(returnedId))throw Error("bad reservation return");capGraph.adjust(returnedId,1);');
const oldStart=s.indexOf('   function dispatchStatus(j){');
const oldEnd=s.indexOf('   yard.select=id=>',oldStart);
if(oldStart<0||oldEnd<oldStart)throw Error('capacity guard anchor');
const guard=`   let guardKey='',guardMemo=new Map();
   function dispatchStatus(j){
      if(!j||j.phase!=='queue'||yard.jobs.find(o=>o.col===j.col&&o.phase==='queue')!==j)return 'queue';
      const used=yard.slots.filter(Boolean).length;if(used===yard.slots.length)return 'full';
      const key=materialRevision+':'+yard.jobs.map(o=>[o.phase,o.slot,o.accepted,o.reservedIDs.size].join('/')).join(',');
      if(key!==guardKey){guardKey=key;guardMemo.clear();}
      if(guardMemo.has(j.id))return guardMemo.get(j.id);
      const required=sandLayout.reserveJobs||[];
      let started=0,done0=0;const needed=yard.jobs.map(o=>o.quota-o.accepted-o.reservedIDs.size);
      const actuallyOutstanding=yard.jobs.map(o=>o.quota-o.accepted);
      const base=Array(bandCount).fill(0);
      for(const [i,n] of capGraph.nodes.entries())if(n.color<bandCount)base[n.color]+=capGraph.counts[i];
      for(const o of yard.jobs){const b=1<<o.id;if(o.phase!=='queue')started|=b;if(!actuallyOutstanding[o.id])done0|=b;}
      function reserveAllows(on,done,id,occupied){
        const pending=required.filter(i=>!(on&1<<i));
        return !(pending.length&&occupied+pending.length>=yard.slots.length&&!pending.includes(id));
      }
      if(!reserveAllows(started,done0,j.id,used)){guardMemo.set(j.id,'enclosed');return 'enclosed';}
      const searchMemo=new Set(),memoReach=new Map();
      // Optimistic, quantity-aware upper bound. Partial color work can help open a
      // passage but NEVER eliminates that color's remaining mass or counts extra units.
      function reachable(mask){
        if(memoReach.has(mask))return memoReach.get(mask);
        const ns=capGraph.nodes,counts=capGraph.counts,seen=new Uint8Array(ns.length),q=[],mass=Array(bandCount).fill(0);
        const open=i=>counts[i]===0||ns[i].color>=bandCount||(mask&1<<ns[i].color);
        for(let i=0;i<ns.length;i++)if(ns[i].edge&&open(i)){q.push(i);seen[i]=1;}
        for(let k=0;k<q.length;k++){const i=q[k],c=ns[i].color;if(c<bandCount)mass[c]+=counts[i];for(const v of ns[i].adj)if(!seen[v]&&open(v)){q.push(v);seen[v]=1;}}
        memoReach.set(mask,mass);return mass;
      }
      function route(on,done){
        if(done===all)return true;
        const memo=on*(all+1)+done;if(searchMemo.has(memo))return false;
        searchMemo.add(memo);
        let active=0,opening=0;const rem=base.slice();
        for(const o of yard.jobs){const b=1<<o.id;if((on&~done)&b)active|=1<<o.color;if((done&~done0)&b){rem[o.color]-=needed[o.id];if(needed[o.id]>0)opening|=1<<o.color;}}
        const mass=reachable(active|opening);
        // A job needs real grounded grain units after its own in-flight reserve.
        // Never allow two simulated quotas to consume more than the real residual.
        for(const o of yard.jobs){const b=1<<o.id;if((on&~done)&b&&needed[o.id]<=Math.min(rem[o.color],mass[o.color])&&route(on,done|b))return true;}
        if(bits(on&~done)<yard.slots.length)for(const o of yard.jobs){const b=1<<o.id;
          if(!(on&b)&&yard.jobs.every(p=>p.id>=o.id||p.col!==o.col||(on&1<<p.id))&&reserveAllows(on,done,o.id,bits(on&~done))&&route(on|b,done))return true;}
        return false;
      }
      const result=route(started|1<<j.id,done0)?'ready':'enclosed';
      guardMemo.set(j.id,result);return result;
   }
`;
s=s.slice(0,oldStart)+guard+s.slice(oldEnd);
return s;
}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
