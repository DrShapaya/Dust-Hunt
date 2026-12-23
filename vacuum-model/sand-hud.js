// Standalone UI; feedback is opt-in/out and only starts after a user gesture.
function createSandHUD(worker,layout,onPause,onTheme) {
  const $=id=>document.getElementById(id);
  const pause=$('pause'), speed=$('speed'), prefs=$('prefs');
  const sound=$('sound'), music=$('music'), haptic=$('haptic'), dark=$('dark'), status=$('yard-status'), launchers=$('launchers');
  const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('dusthunt.sand.'+key)??JSON.stringify(d));}catch{return d;}};
  const save=(key,v)=>{try{localStorage.setItem('dusthunt.sand.'+key,JSON.stringify(v));}catch{}};
  sound.value=read('sfxVolume',read('sound',true)?65:0);music.value=read('musicVolume',24);
  haptic.checked=read('vibration',true);dark.checked=read('dark',false);
  let audio,sfxBus,musicBus,unlocked=false,fast=false,overlay=false,slots=[],poses=[],ready=false,finished=0;
  let previousExits=new Set(),beatTimer=null,beat=0,opener=pause;
  const buttons=new Map(),pending=new Set();
  function theme(){document.documentElement.dataset.theme=dark.checked?'dark':'light';onTheme();}
  function levels(){
    $('sound-level').value=sound.value+'%';$('music-level').value=music.value+'%';
    if(audio){sfxBus.gain.setTargetAtTime((+sound.value/100)**2,audio.currentTime,.018);
      musicBus.gain.setTargetAtTime((+music.value/100)**2,audio.currentTime,.018);}
  }
  function unlock(){unlocked=true;try{
    if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
      audio=new A();sfxBus=audio.createGain();musicBus=audio.createGain();sfxBus.connect(audio.destination);musicBus.connect(audio.destination);
      sfxBus.gain.value=(+sound.value/100)**2;musicBus.gain.value=(+music.value/100)**2;}
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}}
  function tone(bus,hz,length,peak,finish=hz,type='sine'){
    if(!audio||!bus)return;
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
    osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(finish,t+length*.68);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(peak,t+Math.min(.03,length*.18));
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(gain);gain.connect(bus);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+length+.01);
  }
  const melody=[60,64,67,71,69,67,64,62,57,60,64,67,65,64,62,55];
  function musicNote(){if(!audio||+music.value===0)return;const m=melody[beat%melody.length];beat++;
    tone(musicBus,440*2**((m-69)/12),.52,.11);
    if(beat%4===1)tone(musicBus,440*2**((m-81)/12),1.0,.07);}
  function musicClock(){if(beatTimer!==null){clearInterval(beatTimer);beatTimer=null;}
    if(unlocked&&audio&&!overlay&&!document.hidden&&+music.value>0){musicNote();beatTimer=setInterval(musicNote,660);}}
  function feedback(kind='tap'){if(!unlocked)return;
    if(haptic.checked&&typeof navigator.vibrate==='function'){try{navigator.vibrate(kind==='done'?[22,28,30]:14);}catch{}}
    if(+sound.value>0)tone(sfxBus,kind==='done'?523:330,.12,.085,kind==='done'?784:440);}
  function controls(){pause.setAttribute('aria-expanded',String(overlay));
    speed.setAttribute('aria-pressed',String(fast));worker.postMessage({controls:true,paused:overlay,speed:fast?3:1});if(overlay)onPause();
    sync();}
  function openMenu(source){unlock();opener=source;if(!prefs.open)prefs.showModal();overlay=true;controls();musicClock();feedback();}
  function closeMenu(){if(!prefs.open)return;prefs.close();overlay=false;controls();musicClock();feedback();opener.focus();}
  theme();levels();
  let recordedClear=false;
  function recordClear(){
    if(!recordedClear)recordedClear=recordSandCompletion(layout,sandLayouts,read,save);
  }
  function sync(){
    const free=ready?slots.filter(s=>!s).length:5;
    const label=recordedClear?'Уборка завершена':free?'Свободно мест: '+free+' из 5':'Все пять мест заняты';
    if(status.textContent!==label) status.textContent=label;
    launchers.dataset.free=free; launchers.dataset.remaining=poses.filter(p=>p.phase==='queue').length;
    for(const [id,b] of buttons){const p=poses.find(v=>v.id===id);
      b.hidden=!p||p.phase!=='queue'; b.disabled=b.hidden||p.rank!==0||pending.has(id)||!free||overlay;
      b.tabIndex=b.disabled?-1:0; b.firstChild.textContent=!b.disabled?'▲':'';
    }
  }
  pause.onclick=()=>openMenu(pause);
  speed.onclick=()=>{unlock();fast=!fast;controls();musicClock();feedback();};
  $('prefs-close').onclick=closeMenu;
  prefs.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
  sound.oninput=()=>{unlock();save('sfxVolume',+sound.value);levels();};
  sound.onchange=()=>feedback();
  music.oninput=()=>{unlock();save('musicVolume',+music.value);levels();};
  music.onchange=()=>{if(overlay)musicNote();else musicClock();};
  haptic.onchange=()=>{unlock();save('vibration',haptic.checked);feedback();};
  dark.onchange=()=>{save('dark',dark.checked);theme();feedback();};
  $('leave').onclick=()=>{feedback();const id=Object.keys(sandLayouts).find(k=>sandLayouts[k]===layout);location.assign(window.sandHomeURL(id));};
  $('restart').onclick=()=>{feedback();location.reload();};
  document.addEventListener('visibilitychange',musicClock);
  document.addEventListener('pointerdown',()=>{unlock();musicClock();},{once:true});
  function update(data){
    ready=true;poses=data.vehicles;slots=data.slots;
    if(data.levelCleared===true)recordClear();
    for(const id of data.acks||[])pending.delete(id);
    const exiting=poses.filter(p=>p.phase==='exit').map(p=>p.id);
    for(const id of exiting)if(!previousExits.has(id)){finished++;feedback('done');}
    previousExits=new Set(exiting);
    for(const p of poses){
      if(buttons.has(p.id))continue;
      const b=document.createElement('button');b.type='button';b.dataset.id=p.id;b.dataset.column=p.col;
      b.setAttribute('aria-label','Столбец '+(p.col+1)+': '+layout.colors[p.color].name.toLowerCase()+' пылесос');
      b.append(document.createElement('span'));launchers.append(b);buttons.set(p.id,b);
      b.onclick=()=>{if(b.disabled)return;unlock();pending.add(p.id);sync();feedback();
        worker.postMessage({dispatch:p.id});};
    }
    sync();
  }
  function place(camera,scale,canvas){
    for(const p of poses){
      if(p.phase!=='queue')continue;
      const b=buttons.get(p.id);if(!b)continue;
      const x=(1+camera[0]*p.x+camera[8]*p.z+camera[12])*canvas.clientWidth/2;
      const y=(1-camera[1]*p.x-camera[5]*.18-camera[9]*p.z-camera[13])*canvas.clientHeight/2;
      b.style.left=x+'px';b.style.top=y+'px';
      b.style.width=Math.max(44,scale*1.96)+'px';b.style.height=Math.max(44,scale*1.68)+'px';
    }
  }
  return {update,place,get paused(){return overlay;}};
}

// The only persistence entry point; never infer completion from an empty rack.
function recordSandCompletion(layout,layouts,read,save){
  const id=Object.keys(layouts).find(k=>layouts[k]===layout);if(!id)return false;
  const prev=read('completedLevels',[]),known=Array.isArray(prev)?prev.filter(k=>typeof k==='string'&&Object.hasOwn(layouts,k)):[];
  save('completedLevels',[...new Set([...known,id])]);return true;
}
