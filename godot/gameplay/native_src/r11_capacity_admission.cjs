'use strict';
// Reject a redundant dispatch only if an actual, currently selectable colour
// with accessible material would otherwise lose its last opportunity to work.
module.exports=function campaignAdmission(src) {
 const anchor='      guardStats.searches++;guardStats.visited+=visited;';
 if(src.split(anchor).length!==2)throw Error('campaign admission anchor missing');
 const rule=`
      if(sandLayout.campaignCapacity && result==='ready' && used===yard.slots.length-1){
        const others=active.filter(id=>needed[id]>0),same=others.filter(id=>yard.jobs[id].color===j.color);
        if(same.length){
          const solo=reachable(1<<j.color)[j.color], demand=needed[j.id]+same.reduce((n,id)=>n+needed[id],0);
          // If every competing tank is still short by one, none has to release.
          // At demand - (jobs - 1) accessible grains, at least one must fill.
          const overcommit=(solo < demand-same.length);
          if(overcommit){
            const held=new Set(others.map(id=>yard.jobs[id].color));
            for(const other of cols.map((co,i)=>co[prefix[i]]).filter(Boolean)){
              if(other.id===j.id||held.has(other.color)||!needed[other.id]||reachable(1<<other.color)[other.color]<=0)continue;
              if(!reserveAllows(prefix,other.id,used))continue;
              if(dispatchStatus(other)!=='ready')continue;
              result='capacityReserve';break;
            }
          }
        }
      }
`;
 return src.replace(anchor,rule+anchor);
};