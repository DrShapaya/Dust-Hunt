'use strict';
// Stencil opening is presentation. Keep the original fixed-step scatter, dormant
// spatial index, RNG and collision order; never use the illustration to collect sand.
module.exports=function applyIntro(s){
 function replace(a,b){if(s.split(a).length!==2)throw Error('R11 intro anchor: '+a.slice(0,90));s=s.replace(a,b);}
 const at=' const mm=new Float32Array(total*16)';
 replace(at,`
 // Split the display clock from the cold solver. It is also used for tray motion.
 let shownTicks=0, shownCount=0, lastTouchdown=0, bedReady=false, peakActive=0, drawnRestPrefix=0;
 const intro=stencil?{born:new Uint16Array(total),duration:new Uint8Array(total),
   height:new Float32Array(total),restRoll:new Float32Array(total)}:null;
 if(intro){
   let first=0,last=stencil.width-1;
   while(first<last&&emissionEnds[first+1]===0)first++;
   while(last>first&&emissionEnds[last]===total)last--;
   for(let c=first;c<=last;c++)for(let id=emissionEnds[c];id<emissionEnds[c+1];id++){
     const g=id*3,p=id*4;
     const born=1+Math.round(373*(c-first)/Math.max(1,last-first));
     const duration=48+Math.round(23*(position[p+1]-.36)/.88);
     intro.born[id]=born;intro.duration[id]=duration;
     intro.height[id]=position[p+1]-grain[g];
     intro.restRoll[id]=position[p+3];
     lastTouchdown=Math.max(lastTouchdown,born+duration);
   }
 }
 // Budget in active grain-iterations, not "skip to tick N". Contact constraints
 // run at their original 90 Hz, in precisely the same order, including native B2.
 // At most one heavy tick at high occupancy; cheaply complete small residual sets.
 function advanceOpening(){
   shownTicks++;
   let budget=550+Math.max(total*.28,peakActive*.85);
   for(let pass=0;!bedReady&&pass<10;pass++){
     const work=550+activeCount;
     if(pass&&work>budget)break;
     peakActive=Math.max(peakActive,activeCount);step();budget-=work;
     bedReady=count===total&&activeCount===0;
   }
   while(shownCount<count&&intro.born[shownCount]<=shownTicks)shownCount++;
   if(bedReady&&shownTicks>=lastTouchdown&&shownCount===total){
     // Release with the same final visual orientation, not a jump when suction begins.
     for(let id=0;id<total;id++){
       intro.restRoll[id]-=position[id*4+3];
       blendTick[id]=tick;offsetX[id]=stencilOrigins[id*2]-position[id*4];
       offsetZ[id]=stencilOrigins[id*2+1]-position[id*4+2];
     }
     settling=false;
   }
 }
`+at);
 replace('if(settling){step();settling=count!==total||activeCount!==0;}else{tick++;cleanStep();}',
         'if(settling&&intro){advanceOpening();}else if(settling){step();settling=count!==total||activeCount!==0;}else{shownTicks++;tick++;cleanStep();}');
 replace('visibleCount:count-absorbed,settling,tick,stock:','visibleCount:(intro&&settling?shownCount:count)-absorbed,settling,tick,renderTick:intro?shownTicks:tick,stock:');
 replace('const roll=position[p+3];if(roll!==rolls[id])',
 `const opening=!!intro&&settling;
 // Each visible seed lands exactly once. Draw authored rest centers as the
 // existing renderer already does. Mutable physical positions stay private.
 const age=opening?Math.max(0,Math.min(1,(shownTicks-intro.born[id])/intro.duration[id])):1;
 const smooth=age*age*(3-2*age),lift=1-smooth;
 const roll=intro?Math.fround(opening?intro.restRoll[id]+(grain[id*3+2]-.5)*.8*lift:
              position[p+3]+intro.restRoll[id]):position[p+3];
 if(roll!==rolls[id])`);
 replace('const bed=stencil && status[id]===0 && still[id]>=22;',
 `if(opening){
   mm[k+3]=stencilOrigins[id*2]; mm[k+11]=stencilOrigins[id*2+1];
   mm[k+7]=grain[id*3]+intro.height[id]*lift;
   if(age===1&&id===drawnRestPrefix)drawnRestPrefix++;
   continue;
 }const bed=stencil && status[id]===0 && still[id]>=22;`);
 // Limit transform bandwidth to the emitted prefix. Never hide a displayed grain.
 replace('pigmentsDirty=false;}for(let id=0;id<count;id++){if(status[id]===2)continue;',
 'pigmentsDirty=false;}const drawCount=intro&&settling?shownCount:count;for(let id=intro&&settling?drawnRestPrefix:0;id<drawCount;id++){if(status[id]===2)continue;');
 return s;
};
