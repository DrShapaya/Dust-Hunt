/* Standalone home UI. The room renderer is loaded only on this page. */
(()=>{
 const params=new URLSearchParams(location.search),ids=Object.keys(sandLayouts),has=id=>Object.hasOwn(sandLayouts,id);
 function read(k,f){try{return JSON.parse(localStorage.getItem('dusthunt.sand.'+k)??JSON.stringify(f));}catch{return f;}}
 function write(k,v){try{localStorage.setItem('dusthunt.sand.'+k,JSON.stringify(v));}catch{}}
 function stageURL(id,menu=false){const u=new URL(location.href);u.search='';u.hash='';if(menu){u.searchParams.set('menu','1');u.searchParams.set('level',id);}else{u.searchParams.set('stencil',id);}return u.href}
 window.sandHomeURL=id=>stageURL(id,true);
 const play=has(params.get('stencil'))&&!params.has('menu');
 document.documentElement.dataset.page=play?'game':'home';
 document.documentElement.dataset.theme=read('dark',false)?'dark':'light';
 let selected=[params.get('stencil'),params.get('level'),read('lastLevel','fox'),'fox'].find(has);
 if(play){write('lastLevel',selected);return;}
 const paths={
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="5" cy="8" rx="2.5" ry="3.3" transform="rotate(-20 5 8)"/><ellipse cx="10" cy="5.6" rx="2.45" ry="3.3"/><ellipse cx="15.6" cy="5.7" rx="2.4" ry="3.15"/><ellipse cx="20" cy="9.4" rx="2.25" ry="3.1" transform="rotate(19 20 9.4)"/><path d="M5.2 17c0-2 2.6-3.1 3.8-5.3 1.5-2.7 5.2-2.7 6.7.1 1.4 2.2 3.5 3.2 3.5 5.1 0 2.8-2.6 4.7-5.1 4-1.6-.6-2.6-.7-4.1-.1-2.5.8-4.8-.9-4.8-3.8Z"/></g>',
 gear:'<path d="m9.5 3 .7-1h3.6l.8 2.5 1.7.8 2.3-.9 2 2.3-1.1 2.3.6 1.7 2 .9-.3 3-2.2.8-1 1.6.4 2.4-2.7 1.5-1.9-1.5-1.9.4-1.4 1.9-2.9-.9-.5-2.4-1.6-1.1-2.4.3-1.5-2.7 1.6-1.8-.1-1.8-1.7-1.7 1.1-2.9 2.5-.3 1.5-1.3.1-2.3z"/><circle cx="12" cy="12" r="3.35"/>',
 album:'<path d="M12 5Q8 2 2 4v15q5-1.4 10 1.5 5-2.9 10-1.5V4Q16 2 12 5Zm0 0v15"/><path d="m5 11 2.1-2.2L9 10.7m6.2.6 1.9-2 1.9 2"/>',home:'<path d="m2 11 10-8.5L22 11m-2.8-1v11H5V10"/><path d="M10 21v-7h4v7"/>',wrench:'<path d="M21.2 3.2a6.1 6.1 0 0 1-7.5 7.6L6.5 20a2.45 2.45 0 1 1-3.5-3.4l9.1-7.5a6.3 6.3 0 0 1 7.3-7.6l-3.5 3.9 2.2 2.1 3.1-4.3Z" fill="currentColor" stroke="none"/>',check:'<path d="m5 12 4.5 4.4L19.3 6"/>', play:'<path fill="currentColor" stroke="none" d="M5 2v20l16-10Z"/>'};
 const crispIcons={
 // Eight identical rounded lobes, one axle: use rotational symmetry rather than an uneven freehand outline.
 gear:(()=>{const point=(deg,r)=>{const a=deg*Math.PI/180;return (12+r*Math.sin(a)).toFixed(2)+' '+(12-r*Math.cos(a)).toFixed(2)};let d='M'+point(-22.5,7.2);for(let i=0;i<8;i++){const a=i*45;for(const [ang,r] of [[-13,7.2],[-9,9.3],[9,9.3],[13,7.2],[22.5,7.2]])d+='L'+point(a+ang,r);}return '<path d="'+d+'Z" stroke-width="1.75"/><circle cx="12" cy="12" r="2.9" stroke-width="1.75"/>';})(),
 album:'<g stroke-width="1.65"><path d="M12 5.9C9.35 3.93 5.55 3.55 2.35 4.6v14.05c3.18-1.02 6.93-.68 9.65 1.18 2.72-1.86 6.47-2.2 9.65-1.18V4.6C18.45 3.55 14.65 3.93 12 5.9Z"/><path d="M12 5.9v13.93M5.4 8.15q1.95-.25 3.68.55m5.84 0q1.73-.8 3.68-.55"/></g>',
 wrench:'<g stroke-width="1.8"><path d="M20.94 3.18a5.65 5.65 0 0 1-7.03 7.1L6.6 18.95a2.42 2.42 0 1 1-3.52-3.31l8.51-7.56a5.65 5.65 0 0 1 7.07-6.95l-3.59 3.61.46 2.11 2.11.46 3.3-3.13Z" transform="translate(.35 .85) scale(.96)"/><circle cx="5.05" cy="17.95" r=".67" fill="currentColor" stroke="none"/></g>'};
 const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(crispIcons[n]||paths[n])+'</svg>';
 const home=document.getElementById('sand-home'),$=s=>home.querySelector(s),album=$('#sand-album');document.title='Dust Hunt · Главное меню';
 $('.home-shell').innerHTML=`<div class="room"><canvas class="workshop-canvas" aria-label="Объёмная мастерская. Проведи по сцене, чтобы осмотреть её."></canvas><div class="room-fallback" hidden><img alt=""><small>Предпросмотр рисунка · 3D недоступно</small></div></div>
 <div class="home-top"><button class="home-avatar" type="button" aria-label="Профиль: выбрать аватар" aria-haspopup="dialog"><i><img alt=""></i></button><button type="button" class="home-pill" aria-haspopup="dialog"><span>${icon('paw')}</span><b id="home-number"></b></button><button type="button" class="settings" aria-label="Настройки" aria-haspopup="dialog" aria-controls="prefs">${icon('gear')}</button></div>
 <header class="home-title"><small>Мастерская чистоты</small><h1>Dust<span>Hunt</span></h1></header>
 <div class="home-modes" role="group" aria-label="Режимы игры"><button class="home-mode sand" type="button" aria-haspopup="dialog"><i><canvas id="home-art" role="img" aria-label="Лиса из цветного песка на подносе, совок и горки песка"></canvas><b class="tick">${icon('check')}</b></i><span><strong>Песок</strong><small id="home-sand-status"></small></span></button><button class="home-mode carpet" disabled type="button"><i><canvas id="home-carpet-cover" role="img" aria-label="Тканый ковёр с лисой и катушки пряжи"></canvas></i><span><strong>Ковры</strong><small>В разработке</small></span></button></div>
 <button id="home-play" type="button">${icon('play')} Играть</button>
 <nav class="home-nav" aria-label="Разделы"><button type="button" id="home-gallery" aria-haspopup="dialog">${icon('album')}Альбом</button><span aria-current="page">${icon('home')}Главная</span><button type="button" disabled title="В разработке" aria-label="Мастерская, в разработке">${icon('wrench')}Мастерская</button></nav>`;
 const previews=new Map();
 function art(id){if(previews.has(id))return previews.get(id);
 const layout=sandLayouts[id],m=layout.mask,ow=m?.width??144,oh=m?.height??96,w=520,h=520;
 const c=document.createElement('canvas');c.width=w;c.height=h;const cx=c.getContext('2d'),img=cx.createImageData(w,h),src=m?Uint8Array.from(atob(m.samples),a=>a.charCodeAt(0)):null;
 // Exact palette/mask, aspect-preserving placement; the beige tray is not a painted fox from another version.
 const fit=Math.min(w*.93/ow,h*.93/oh),x0=(w-fit*ow)/2,y0=(h-fit*oh)/2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=Math.floor((x-x0)/fit),v=Math.floor((y-y0)/fit);
 const inMask=u>=0&&u<ow&&v>=0&&v<oh,t=inMask?(src?src[v*ow+u]:Math.min(2,Math.floor(v/(oh/3)))):255;
 const sandy=t<layout.colors.length,base=sandy?layout.colors[t].rgb:[228,212,185],n=(Math.imul(x+48,374761393)+Math.imul(y+109,668265263))|0,j=Math.imul(n^(n>>>13),1274126177)>>>0,g=sandy?.87+(j%811)/4400:.985+(j%205)/7500,i=(y*w+x)*4;
 img.data[i]=base[0]*g;img.data[i+1]=base[1]*g;img.data[i+2]=base[2]*g;img.data[i+3]=255;}
 cx.putImageData(img,0,0);const r={canvas:c,url:c.toDataURL('image/webp',.9)};previews.set(id,r);return r;}
 let scene;const pending=()=>{try{scene=createWorkshop3D($('.workshop-canvas'));scene.select(art(selected).canvas);}catch(err){console.warn('Dust Hunt: 3D workshop unavailable',err);$('.room-fallback').hidden=false;$('.room-fallback img').src=art(selected).url;}};
 const roomScript=document.createElement('script');roomScript.src=new URL('sand-home-scene.js',document.currentScript.src);roomScript.onload=pending;roomScript.onerror=()=>{$('.room-fallback').hidden=false;$('.room-fallback img').src=art(selected).url;};document.head.append(roomScript);
 function completed(){const arr=read('completedLevels',[]);return new Set(Array.isArray(arr)?arr.filter(has):[]);}
 function updateProgress(){const done=completed();$('#home-number').textContent=done.size+' / '+ids.length;$('.home-pill').setAttribute('aria-label','Прогресс: пройдено '+done.size+' из '+ids.length);}
 // Permanent mode covers, independent of the chosen stage. Both are painted in the same tabletop perspective.
 function makeModeCovers(){
 const W=480,H=246;
 function base(sel,from,to){const c=$(sel);c.width=W;c.height=H;const g=c.getContext('2d');const fade=g.createLinearGradient(0,0,W,H);fade.addColorStop(0,from);fade.addColorStop(1,to);g.fillStyle=fade;g.fillRect(0,0,W,H);return g;}
 const rnd=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function rr(g,x,y,w,h,r,fill){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();}
 function stroke(g,pts,col,w){g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke();}
 function ellipse(g,x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();}
 function noise(g,n,palette,seed){const r=rnd(seed);for(let i=0;i<n;i++){g.fillStyle=palette[(r()*palette.length)|0];let x=r()*W,y=r()*H;g.fillRect(x,y,.8+r()*1.25,1.1);}}
 function shaded(g,draw){g.save();g.shadowColor='#43271465';g.shadowBlur=11;g.shadowOffsetY=6;draw();g.restore();}
 const sg=base('#home-art','#efc991','#b87d50');noise(sg,2800,['#ffe3b54a','#a46d432f'],72);
 for(let y=17;y<H;y+=74){stroke(sg,[[0,y],[W,y+2]],'#97654146',1.8);stroke(sg,[[2,y+2],[W,y+4]],'#ffe0b764',1);}
 // An actual sand stencil in a rounded ashwood tray, with tools and little heaps of its real palette.
 sg.save();sg.translate(171,121);sg.rotate(-.07);shaded(sg,()=>rr(sg,-143,-121,286,242,14,'#825334'));rr(sg,-143,-124,286,240,14,'#deb67e');rr(sg,-136,-118,272,228,10,'#a67a52');rr(sg,-132,-114,264,220,8,'#e6d3b1');sg.save();sg.beginPath();sg.roundRect(-130,-112,260,216,7);sg.clip();const fox=art('fox').canvas;sg.drawImage(fox,0,0,fox.width,fox.height,-117,-124,234,234);sg.restore();stroke(sg,[[-136,100],[-136,-111],[-130,-116],[127,-116]],'#ffe1af',2.4);sg.restore();
 const r=rnd(927);for(const [x,y,t,hi] of [[343,201,'#9b512d','#e38d45'],[399,202,'#cc9f69','#ffe4aa'],[456,181,'#474244','#888381']]){
 shaded(sg,()=>ellipse(sg,x,y,24,8,'#704f3680'));sg.fillStyle=t;sg.beginPath();sg.moveTo(x-25,y);sg.quadraticCurveTo(x-11,y-7,x-3,y-17);sg.quadraticCurveTo(x+2,y-22,x+9,y-12);sg.lineTo(x+24,y+1);sg.quadraticCurveTo(x,y+9,x-25,y);sg.fill();for(let i=0;i<94;i++){const a=r()*6.28,rad=Math.sqrt(r());sg.fillStyle=i%3?t:hi;sg.fillRect(x+Math.cos(a)*rad*26,y+Math.sin(a)*rad*7,1.55,1.35);}}
 // Little wooden scoop laid diagonally, with rim, cup and tactile grip.
 sg.save();sg.translate(393,112);sg.rotate(.56);shaded(sg,()=>{rr(sg,-6,-91,12,99,5,'#936140');ellipse(sg,0,14,24,29,'#97714e')});rr(sg,-6,-90,12,95,5,'#d7ad79');rr(sg,-3,-86,3,78,2,'#eed0a3');ellipse(sg,0,16,24,29,'#dfba84');ellipse(sg,0,14,18,22,'#946d49');ellipse(sg,0,18,15,16,'#cc9d65');for(let i=0;i<80;i++){let an=r()*6.28,rad=Math.sqrt(r());sg.fillStyle=i%2?'#eabd76':'#ad783e';sg.fillRect(Math.cos(an)*14*rad,18+Math.sin(an)*rad*12,1.5,1.2);}sg.restore();$('#home-art').dataset.painted='sand-fox';$('#home-art').dataset.cover='sand-fox';
 const cg=base('#home-carpet-cover','#9cb0a0','#5b8172');noise(cg,2800,['#f2dfbc38','#355b4f35'],183);
 function carpet(pic){cg.save();cg.translate(194,124);cg.rotate(-.055);shaded(cg,()=>rr(cg,-165,-111,330,221,6,'#584838'));for(const x of [-168,167])for(let i=-105;i<107;i+=4){stroke(cg,[[x,i],[x+Math.sign(x)*(7+Math.abs(Math.sin(i)))*1.3,i+1.6]],i%3?'#e6cca2':'#cfac80',2.5);}
 rr(cg,-166,-112,332,222,6,'#92664b');rr(cg,-162,-108,324,214,5,'#d4ab77');rr(cg,-157,-103,314,204,4,'#805d49');cg.save();cg.beginPath();cg.roundRect(-151,-98,302,194,3);cg.clip();if(pic)cg.drawImage(pic,0,pic.height*.16,pic.width,pic.height*.68,-151,-98,302,194);
 cg.fillStyle='#775e4c34';cg.fillRect(-155,-102,310,204);for(let y=-101;y<101;y+=3.8){stroke(cg,[[-156,y],[157,y+1.6]],'#fbe5be48',.9);}for(let x=-290;x<250;x+=4.4){stroke(cg,[[x,-101],[x+108,101]],'#59422940',1.0);}cg.restore();
 for(let x=-147;x<151;x+=13){stroke(cg,[[x,-106],[x+4,-102],[x+8,-106]],'#f1d8ac',.95);stroke(cg,[[x,103],[x+4,99],[x+8,103]],'#f1d8ac',.95);}cg.restore();
 // Two spools and a curved strand show this is the woven mode, not a second sand card.
 cg.save();cg.strokeStyle='#e6c399';cg.lineWidth=3.0;cg.beginPath();cg.moveTo(395,158);cg.bezierCurveTo(458,172,450,223,400,208);cg.bezierCurveTo(360,197,404,178,415,197);cg.stroke();cg.restore();
 function spool(x,y,rot,s,color,light){cg.save();cg.translate(x,y);cg.rotate(rot);cg.scale(s,s);shaded(cg,()=>rr(cg,-19,-36,38,72,8,'#866b4d'));rr(cg,-16,-31,32,62,7,color);for(let yy=-26;yy<27;yy+=3){stroke(cg,[[-15,yy],[15,yy+1.8]],light,1.25);}ellipse(cg,0,30,22,6,'#c79862');ellipse(cg,0,-31,22,7,'#e1ba86');ellipse(cg,0,-31,7,2.7,'#907357');cg.restore();}
 spool(407,93,.25,.96,'#ae6a4e','#d09472');spool(430,149,-.33,.75,'#bf9c68','#e6c698');$('#home-carpet-cover').dataset.painted=pic?'woven-fox':'woven';}
 const pic=new Image();pic.onload=()=>carpet(pic);pic.onerror=()=>carpet(null);pic.src='vacuum-model/menu-fox.png';
 }
 makeModeCovers();
 function choose(id){selected=id;write('lastLevel',id);const no=ids.indexOf(id)+1,n=sandLayouts[id].label,a=art(id);$('#home-sand-status').textContent='Уровень '+no;$('.home-mode.sand').setAttribute('aria-label','Песок. Уровень '+no+': '+n+'. Выбрать уровень');$('#home-play').setAttribute('aria-label','Играть: '+no+' уровень, '+n);$('.room-fallback img').src=a.url;$('.workshop-canvas').dataset.stencil=id;scene?.select(a.canvas);}
 function sheet(id,eyebrow,title,body){const d=document.createElement('dialog');d.className='sand-sheet';d.id=id;d.setAttribute('aria-labelledby',id+'-title');d.innerHTML='<header><div><small>'+eyebrow+'</small><h2 id="'+id+'-title">'+title+'</h2></div><button type="button" class="x" aria-label="Закрыть">×</button></header>'+body;home.append(d);d.querySelector('.x').onclick=()=>d.close();return d;}
 // Six centered, head-only enamel badges: no crop of the full-body stage paintings.
 const avatarURLs=new Map();
 function avatarArt(id){
 if(avatarURLs.has(id))return avatarURLs.get(id);
 const styles={fox:['#fac671','#dd7534','#b85827','#ffefd2','#fff0bb'],wolf:['#d4e4dc','#849699','#536c72','#e9ede2','#b9cecc'],squirrel:['#f5c69b','#c97441','#9b4e2f','#ffe4bd','#ffe3bb'],deer:['#ebc6a9','#c18a56','#95653d','#ffe8cb','#f3d9b8'],raccoon:['#cddee0','#8c9b9e','#546469','#f0eadc','#bfcecf'],hedgehog:['#e4c5a5','#a77451','#6e4939','#f3d3a7','#e7c7a2']};
 const [back,coat,edge,cream,glow]=styles[id]||styles.fox;
 const path=(d,fill,stroke='none',wide=1.5)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+wide+'" stroke-linecap="round" stroke-linejoin="round"/>';
 const circ=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
 let bits='',face='M23 45Q24 31 37 29Q48 23 59 29Q72 31 73 45Q80 52 72 61L58 71Q48 79 38 71L24 61Q17 52 23 45Z',eyesY=48;
 if(id==='deer'){
 bits+=path('M35 32Q28 24 31 13M31 24Q22 23 21 17M31 19Q36 17 36 13M61 32Q68 24 65 13M65 24Q74 23 75 17M65 19Q60 17 60 13','none','#725038',3.65);
 bits+=path('M34 38Q21 39 15 28Q24 24 34 31ZM62 38Q75 39 81 28Q72 24 62 31Z',coat,edge);
 face='M28 42Q28 27 48 27Q68 27 68 42Q70 55 60 66L54 74Q48 78 42 74L36 66Q26 55 28 42Z';
 }else if(id==='hedgehog'){
 bits+=path('M17 53 13 44 19 43 16 34 24 35 23 26 31 29 32 19 39 23 44 16 48 21 54 15 58 23 65 20 65 28 74 26 73 34 79 33 77 41 83 43 78 52 80 57 70 65 26 65Z','#875c45','#654636',1.8);
 face='M23 49Q22 37 31 33Q41 29 48 38Q55 29 65 33Q74 36 73 49L69 60Q59 69 51 74Q48 77 45 74Q31 67 26 59Z';
 }else{
 const ear=id==='squirrel'?'M24 42Q17 31 19 15L25 20 27 12 33 24 38 31ZM72 42Q79 31 77 15L71 20 69 12 63 24 58 31Z':id==='raccoon'?'M23 41Q14 28 23 22Q32 17 38 33ZM73 41Q82 28 73 22Q64 17 58 33Z':'M22 44Q18 32 20 18Q22 14 25 17L39 30ZM74 44Q78 32 76 18Q74 14 71 17L57 30Z';
 bits+=path(ear,coat,edge,2);bits+=path('M24 25 33 32 25 37ZM72 25 63 32 71 37Z',id==='wolf'||id==='raccoon'?'#6a7472':'#a76242');
 }
 bits+=path(face,id==='hedgehog'?cream:'url(#coat)',edge,1.9);
 if(id==='raccoon'){bits+=path('M21 45Q29 36 42 42L47 47 44 55Q33 60 24 53ZM75 45Q67 36 54 42L49 47 52 55Q63 60 72 53Z','#465456');bits+=path('M42 43Q47 38 48 36Q49 38 54 43L50 57H46Z','#d4d7c6');}
 if(id==='deer'){for(const [x,y,r] of [[38,37,2],[43,34,1.6],[58,37,2],[53,34,1.6]])bits+=circ(x,y,r,'#f8e6c6');}
 if(id==='wolf'||id==='fox')bits+=path('M20 50Q27 46 36 51L48 60 60 51Q69 46 76 50Q68 61 55 69L48 73 41 69Q28 61 20 50Z',cream);
 else if(id==='squirrel')bits+=path('M23 52Q28 47 37 53L48 60 59 53Q68 47 73 52Q72 65 58 67Q48 76 38 67Q24 65 23 52Z',cream);
 else if(id!=='hedgehog')bits+=path('M34 58Q38 52 48 57Q58 52 62 58Q62 65 52 71Q48 73 44 71Q34 66 34 58Z',cream);
 for(const x of [36,60]){bits+=circ(x,eyesY,2.7,'#3b302b')+circ(x-.7,eyesY-.9,.7,'#fff6dc');}
 bits+=path('M42.5 58.2Q43 55.8 48 56Q53 55.8 53.5 58.2Q53.3 60.7 49.6 62.5Q48 63.6 46.4 62.5Q42.7 60.7 42.5 58.2Z','#45342b');
 bits+=path('M48 62.9v2.2q-1.6 2.4-4.1 1.8m4.1-1.8q1.6 2.4 4.1 1.8','none','#725240',1.35);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><defs><radialGradient id="bg" cx=".35" cy=".2" r=".92"><stop stop-color="'+glow+'"/><stop offset="1" stop-color="'+back+'"/></radialGradient><linearGradient id="coat" x2=".25" y2="1"><stop stop-color="'+coat+'"/><stop offset="1" stop-color="'+edge+'"/></linearGradient></defs>'+circ(48,48,46,'url(#bg)')+'<circle cx="48" cy="48" r="43" fill="none" stroke="#fff9dd" stroke-width="1.5" opacity=".8"/><g transform="translate(0 1.6)">'+bits+'</g></svg>';
 const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);avatarURLs.set(id,url);return url;}
 function avatar(id){if(!ids.includes(id)||id==='flag')id='fox';const b=$('.home-avatar');b.querySelector('img').src=avatarArt(id);b.dataset.avatar=id;b.setAttribute('aria-label','Профиль: '+sandLayouts[id].label+'. Выбрать аватар');}
 const profile=sheet('home-profile','ЛИЧНАЯ МАСТЕРСКАЯ','Мой профиль','<p>Выбери зверя для своей аватарки.</p><div class="avatar-choices"></div>');
 for(const id of ids.filter(v=>v!=='flag')){const b=document.createElement('button');b.type='button';b.dataset.avatar=id;b.innerHTML='<img alt=""><span></span>';b.querySelector('span').textContent=sandLayouts[id].label;b.querySelector('img').src=avatarArt(id);b.onclick=()=>{avatar(id);write('avatar',id);profile.close()};profile.querySelector('.avatar-choices').append(b);}
 $('.home-avatar').onclick=()=>{for(const b of profile.querySelectorAll('[data-avatar]'))b.setAttribute('aria-pressed',String(b.dataset.avatar===$('.home-avatar').dataset.avatar));profile.showModal();};
 const progress=sheet('home-progress','ПЕСОЧНЫЕ УРОВНИ','Мой прогресс','<div class="progress-num"></div><progress></progress><ol class="marks"></ol>');
 $('.home-pill').onclick=()=>{const done=completed();updateProgress();progress.querySelector('.progress-num').textContent='Завершено: '+done.size+' из '+ids.length;const meter=progress.querySelector('progress');meter.max=ids.length;meter.value=done.size;progress.querySelector('ol').innerHTML=ids.map((id,i)=>'<li><span>'+(i+1)+'. '+sandLayouts[id].label+'</span><b '+(done.has(id)?'class="done"':'')+'>'+(done.has(id)?'Пройден':'Не пройден')+'</b></li>').join('');progress.showModal();};
 const gallery=sheet('home-collection','КОЛЛЕКЦИЯ ТРАФАРЕТОВ','Альбом','<figure><img alt=""><figcaption></figcaption></figure><div class="folio-controls"><button type="button" aria-label="Предыдущий рисунок">‹</button><b></b><button type="button" aria-label="Следующий рисунок">›</button></div>');let folio=0;
 function page(i){folio=(i+ids.length)%ids.length;const id=ids[folio],im=gallery.querySelector('img');im.src=art(id).url;im.alt=sandLayouts[id].label;im.dataset.stencil=id;gallery.querySelector('figcaption').textContent=sandLayouts[id].name;gallery.querySelector('.folio-controls b').textContent=(folio+1)+' / '+ids.length;}
 const arrows=gallery.querySelectorAll('.folio-controls button');arrows[0].onclick=()=>page(folio-1);arrows[1].onclick=()=>page(folio+1);gallery.onkeydown=e=>{if(e.key==='ArrowRight')page(folio+1);if(e.key==='ArrowLeft')page(folio-1);};$('#home-gallery').onclick=()=>{page(ids.indexOf(selected));gallery.showModal();};
 album.querySelector('header small').textContent='РЕЖИМ «ПЕСОК»';$('#album-title').textContent='Выбор уровня';
 for(const [i,id] of ids.entries()){const b=document.createElement('button');b.type='button';b.dataset.level=id;b.setAttribute('aria-label',(i+1)+' уровень: '+sandLayouts[id].label);const im=new Image();im.src=art(id).url;im.alt='';const span=document.createElement('span');span.textContent=(i+1)+'. '+sandLayouts[id].label;b.append(im,span);b.onclick=()=>{choose(id);album.close();$('#home-play').focus()};$('#album-grid').append(b);}
 $('.home-mode.sand').onclick=()=>{for(const b of album.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(b.dataset.level===selected));album.showModal();album.querySelector('[aria-pressed=true]')?.focus();};$('#album-done').onclick=()=>album.close();$('#home-play').onclick=()=>location.assign(stageURL(selected));
 const el=id=>document.getElementById(id),prefs=el('prefs'),close=el('prefs-close');el('pause-title').textContent='Настройки';prefs.querySelector('.pause-caption').textContent='Звук и оформление мастерской.';
 for(const [id,key,fallback] of [['sound','sfxVolume',read('sound',true)?65:0],['music','musicVolume',24]]){const input=el(id),out=el(id+'-level');input.value=read(key,fallback);out.value=input.value+'%';input.oninput=()=>{write(key,+input.value);out.value=input.value+'%';};}
 for(const [id,key,fallback] of [['haptic','vibration',true],['dark','dark',false]]){const input=el(id);input.checked=read(key,fallback);input.onchange=()=>{write(key,input.checked);if(key==='dark'){document.documentElement.dataset.theme=input.checked?'dark':'light';scene?.paint();}};}
 $('.settings').onclick=()=>prefs.showModal();close.textContent='Готово';close.onclick=()=>prefs.close();prefs.addEventListener('close',()=>$('.settings').focus());window.addEventListener('pageshow',updateProgress);window.addEventListener('storage',e=>{if(e.key==='dusthunt.sand.completedLevels')updateProgress()});avatar(read('avatar','fox'));updateProgress();choose(selected);
})();