const fs=require('fs');const base=require('./apply-r9-quantity.cjs');
function transform(s){
s=base(s);
const a="      const result=route(started|1<<j.id,done0)?'ready':'enclosed';\n      guardMemo.set(j.id,result);return result;";
const b=`      let result=route(started|1<<j.id,done0)?'ready':'enclosed';
      // Reserve the final slot for an available opener only when the proposed
      // same-color job could divide limited accessible mass among all workers
      // without filling any, and another actual choice opens more mass.
      if(result==='ready'&&used===yard.slots.length-1){
        const robust=(mask)=>{
          let cMask=0;const groups=Array.from(base,()=>[]);
          for(const o of yard.jobs)if((mask&~done0)&1<<o.id){cMask|=1<<o.color;groups[o.color].push(needed[o.id]);}
          const mass=reachable(cMask),competition=groups.some(g=>g.length>1&&g.every(n=>n>0));
          const release=groups.some((g,c)=>g.length&&(g.some(n=>n===0)||mass[c]>=g.reduce((a,b)=>a+b,0)-g.length+1));
          return {mass,cMask,competition,release};
        };
        const proposed=robust(started|1<<j.id);
        if(proposed.competition&&!proposed.release){
          for(const o of yard.jobs){
            if(o===j||o.color===j.color||o.phase!=='queue'||yard.jobs.find(p=>p.col===o.col&&p.phase==='queue')!==o||!reserveAllows(started,done0,o.id,used))continue;
            const candidate=robust(started|1<<o.id);
            if(candidate.release&&candidate.mass.some((n,c)=>n>proposed.mass[c])&&route(started|1<<o.id,done0)){result='capacityReserve';break;}
          }
        }
      }
      guardMemo.set(j.id,result);return result;`;
if(s.split(a).length!==2)throw Error('reserve anchor');s=s.replace(a,b);
return s;
}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
