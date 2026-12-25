'use strict';
module.exports=function gate(s){
 function one(a,b){if(s.split(a).length!==2)throw Error('R10 anchor mismatch: '+a.slice(0,55));s=s.replace(a,b);}
 one('for(const [id,p] of Object.entries(', 'const trialLayouts=Object.create(null);\nfor(const [id,p] of Object.entries(');
 one('{sandLayouts[id].capacityPlan=id===', '{const trial=trialLayouts[id]={...sandLayouts[id]};trial.capacityPlan=id===');
 one('sandLayouts[id].capacityDemo=true;if(id==="telescope")sandLayouts[id].reserveJobs=', 'trial.capacityDemo=true;if(id==="telescope")trial.reserveJobs=');
 one('const sandLayout=sandLayouts[id]||sandLayouts.fox;', 'const trial=typeof id==="string"&&id.startsWith("trial:");if(trial){id=id.slice(6);if(!Object.hasOwn(trialLayouts,id))throw Error("Unknown capacity trial");}\n const sandLayout=trial?trialLayouts[id]:(sandLayouts[id]||sandLayouts.fox);');
 return s;
};
