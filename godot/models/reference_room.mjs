// Isolated original-vs-Godot visual QA. No imported game/runtime files are modified.
import {launch,sleep} from '../../vacuum-model/tooling/cdp.mjs';
import {writeFileSync} from 'node:fs';import os from 'node:os';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';
const dir=path.join(os.tmpdir(),'DustHuntModelQA');const {session:s,close}=await launch({width:390,height:450});
try{await s.setViewport(390,450,1);await s.navigate(new URL('../../sand-flag.html',import.meta.url).href);await s.waitFor("document.querySelector('.workshop-canvas')?.dataset.render==='webgl2'",{timeout:45000});
await s.eval("const c=document.querySelector('.workshop-canvas');document.body.append(c);c.style.cssText='position:fixed;inset:0;width:390px;height:450px;z-index:2147483647;display:block';document.documentElement.style.minWidth='0';document.body.style.minWidth='0';");await sleep(300);
await s.screenshot(path.join(dir,'reference_day.png'));
await s.eval("document.documentElement.dataset.theme='dark';window.dispatchEvent(new Event('resize'));const c=document.querySelector('.workshop-canvas');c.style.width='389px';");await sleep(200);await s.eval("document.querySelector('.workshop-canvas').style.width='390px'");await sleep(200);await s.screenshot(path.join(dir,'reference_night.png'));
}finally{await close();}