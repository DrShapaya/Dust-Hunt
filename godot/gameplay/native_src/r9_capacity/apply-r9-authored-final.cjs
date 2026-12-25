const fs=require('fs');const base=require('./apply-r9-authored9.cjs');
function transform(s){
s=base(s);
function one(a,b){if(s.split(a).length!==2)throw Error('anchor: '+a.slice(0,100));s=s.replace(a,b);}
one('const searchMemo=new Set(),memoReach=new Map();','const searchMemo=new Map(),memoReach=new Map();');
one('if(searchMemo.has(memo))return false;\n        searchMemo.add(memo);','if(searchMemo.has(memo))return searchMemo.get(memo);\n        searchMemo.set(memo,false);');
one('&&route(on,done|b))return true;}','&&route(on,done|b)){searchMemo.set(memo,true);return true;}}');
one('&&route(on|b,done))return true;}','&&route(on|b,done)){searchMemo.set(memo,true);return true;}}');
one("if(by.reduce((n,x)=>n+x.accepted,0)!==absorbed)throw Error('absorption counter mismatch');","if(by.reduce((n,x)=>n+x.accepted,0)!==absorbed)throw Error('absorption counter mismatch');\n    const graphCount=Array(bandCount).fill(0);for(const [i,p] of capGraph.nodes.entries())if(p.color<bandCount)graphCount[p.color]+=capGraph.counts[i];\n    if(graphCount.some((n,c)=>n!==stock[c]))throw Error('ground component count mismatch');");
return s;
}
module.exports=transform;if(require.main===module)for(let i=2;i<process.argv.length;i+=2){const [from,to]=process.argv.slice(i,i+2);fs.writeFileSync(to,transform(fs.readFileSync(from,'utf8').replace(/\r\n/g,'\n')));}
