// Run locally with Chrome installed: node vacuum-model/sand-mobile-smoke.mjs [flag|wolf|...]
// Uses the project's isolated Chrome launcher; no game source is modified.
import {launch} from './tooling/cdp.mjs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const id=process.argv[2]||'flag',url=pathToFileURL(fileURLToPath(new URL('../sand-flag.html',import.meta.url)));url.searchParams.set('stencil',id);
const {session:s,close}=await launch({width:390,height:844});try{
 const exceptions=[];s.on('Runtime.exceptionThrown',p=>exceptions.push(p.exceptionDetails.text));
 await s.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.Worker=class extends Worker{
 constructor(...args){super(...args);this.addEventListener('message',({data:d})=>{if(!d.vehicles)return;
 const v=d.vehicles[0];window.dustQa={v,paused:d.paused,tick:d.tick,slot:d.slots[0],speed:d.speed};
 if(v.phase==='working'&&!window.dustLaunchPoint)window.dustLaunchPoint=[v.x,v.z];
 });}};`});
 await s.navigate(url.href);
 await s.waitFor('window.dustQa?.v.phase==="queue"&&document.querySelector("#launchers button:not(:disabled)")',{timeout:90000});
 const level=await s.eval("return document.getElementById('level-tag').textContent;");
 await s.eval(`document.querySelector('#speed').click();document.querySelector('#launchers [data-id="0"]').click();`);
 await s.waitFor('window.dustLaunchPoint&&dustQa.v.phase==="working"&&Math.hypot(dustQa.v.x-dustLaunchPoint[0],dustQa.v.z-dustLaunchPoint[1])>1.3',{timeout:150000,interval:300});
 assert.equal(await s.eval("return document.querySelector('#launchers').dataset.free;"),'4');
 await s.eval("document.querySelector('#pause').click();");await s.waitFor('window.dustQa?.paused===true',{timeout:30000});
 const start=await s.eval('return dustQa.tick;');await new Promise(r=>setTimeout(r,300));
 assert.equal(await s.eval('return dustQa.tick;'),start,'actual physics must pause');
 await s.eval("document.querySelector('#restart').click();");
 await s.waitFor('document.querySelector("#launchers").dataset.free==="5"&&!document.querySelector("#prefs").open&&window.dustQa?.v.phase==="queue"',{timeout:90000});
 assert.equal(await s.eval("return document.getElementById('level-tag').textContent;"),level);
 assert.deepEqual(exceptions,[]);console.log('PASS actual Chrome mobile,',id,level,': dispatch, 3x, >1.3 world travel, pause freezes worker, restart resets dock.');
}finally{await close();}

