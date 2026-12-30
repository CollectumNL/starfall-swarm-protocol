'use strict';
const c=document.querySelector('#canvas'),ctx=c.getContext('2d'),W=c.width,H=c.height,$=s=>document.querySelector(s);
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),hyp=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let state='menu',score=0,wave=1,lives=3,power=1,high=0,clock=0,elapsed=0,spawnTimer=0,fireTimer=0,invul=0,transition=0,shake=0,sound=true,audio,pressed=false,pointer=null;
try{high=Number(localStorage.getItem('starfall-highscore'))||0;sound=localStorage.getItem('starfall-effects-v3')!=='off'}catch{}
let hasMission=false;
// Decode the embedded track in Web Audio after a real user gesture.
const soundtrack=$('#soundtrack'),musicButton=$('#music');
let musicEnabled=true;
try{musicEnabled=localStorage.getItem('starfall-music')!=='off'}catch{}
let musicContext=null,musicBuffer=null,musicDecode=null,musicSource=null,musicGain=null,musicOffset=0,musicStartedAt=0,musicRequest=0,musicPlaying=false,musicPending=false,musicFallback=false;
soundtrack.volume=.65;
function musicLabel(label,title=''){musicButton.textContent=label;musicButton.title=title;musicButton.setAttribute('aria-pressed',String(musicPlaying));}
function bytesForTrack(){const raw=atob(window.STARFALL_SOUNDTRACK||'');if(!raw.length)throw Error('Soundtrack ontbreekt');const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes}
function stopMusic(){musicRequest++;musicPending=false;if(musicSource){if(musicBuffer&&musicContext)musicOffset=(musicOffset+Math.max(0,musicContext.currentTime-musicStartedAt))%musicBuffer.duration;try{musicSource.stop();musicSource.disconnect()}catch{}musicSource=null}soundtrack.pause();musicPlaying=false;musicLabel(musicEnabled?'Muziek starten':'Muziek: uit')}
function playMusic(){
 if(!musicEnabled||musicPlaying&&(!musicContext||musicContext.state==='running'||musicFallback))return;
 const request=++musicRequest;musicPending=true;musicLabel('Muziek: laden…');
 // Do this synchronously in the click event to unlock sound on mobile/embedded browsers.
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw Error('Web Audio ontbreekt');
  musicContext??=audio??new AC();audio??=musicContext;
  const resumed=musicContext.resume();
  if(!musicDecode){musicDecode=musicContext.decodeAudioData(bytesForTrack().buffer).then(buffer=>(musicBuffer=buffer)).catch(err=>{musicDecode=null;throw err})}
  Promise.all([resumed,musicDecode]).then(()=>{
   if(request!==musicRequest||!musicEnabled)return;
   if(musicContext.state!=='running')throw Error('Audio geblokkeerd');
   if(musicSource){try{musicSource.stop();musicSource.disconnect()}catch{}}
   musicGain??=musicContext.createGain();musicGain.gain.value=.65;musicGain.connect(musicContext.destination);
   musicSource=musicContext.createBufferSource();musicSource.buffer=musicBuffer;musicSource.loop=true;musicSource.connect(musicGain);
   musicStartedAt=musicContext.currentTime;musicSource.start(0,musicOffset%musicBuffer.duration);
   musicPlaying=true;musicPending=false;musicFallback=false;musicLabel('Muziek: speelt');
  }).catch(()=>fallbackMusic(request));
 }catch{fallbackMusic(request)}
 setTimeout(()=>{if(request===musicRequest&&musicPending){musicPending=false;musicLabel('Muziek: probeer opnieuw','Klik om audio opnieuw te activeren.')}},3000)
}
function fallbackMusic(request){
 if(request!==musicRequest||!musicEnabled)return;
 try{if(!soundtrack.getAttribute('src')){soundtrack.src=URL.createObjectURL(new Blob([bytesForTrack()],{type:'audio/mpeg'}))}soundtrack.muted=false;soundtrack.loop=true;const result=soundtrack.play();
 Promise.resolve(result).then(()=>{if(request!==musicRequest){soundtrack.pause();return}musicPlaying=true;musicPending=false;musicFallback=true;musicLabel('Muziek: speelt')}).catch(()=>{if(request===musicRequest){musicPending=false;musicPlaying=false;musicLabel('Muziek: probeer opnieuw','Afspelen geweigerd. Klik om opnieuw te proberen.')}})
 }catch{musicPending=false;musicPlaying=false;musicLabel('Muziek: probleem','Het audiobestand kon niet worden afgespeeld.')}
}
function syncMusic(){if(!musicEnabled||state!=='play')stopMusic();else playMusic()}
musicButton.onclick=()=>{if(musicPlaying&&(musicFallback||!musicContext||musicContext.state==='running')){musicEnabled=false;stopMusic()}else{musicEnabled=true;playMusic()}try{localStorage.setItem('starfall-music',musicEnabled?'on':'off')}catch{}};
musicLabel(musicEnabled?'Muziek starten':'Muziek: uit');
const record=()=>$('#record').textContent='Highscore: '+high.toLocaleString('nl-NL');record();
let p={x:500,y:625},shots=[],enemyShots=[],enemies=[],drops=[],particles=[],keys=new Set(),banner='';
const stars=Array.from({length:190},()=>({x:rand(0,W),y:rand(0,H),r:rand(.4,2),s:rand(7,50),a:rand(.2,.8)}));
function unlockEffects(){if(!sound)return;try{audio??=musicContext??new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume().catch(()=>{})}catch{}}
function effectsLabel(){$('#sound').textContent='Effecten: '+(sound?'aan':'uit');$('#sound').setAttribute('aria-pressed',String(sound))}
function beep(freq=440,dur=.08,type='sine',vol=.025){if(!sound)return;try{unlockEffects();if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.5),audio.currentTime+dur);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur)}catch{}}
function hud(){$('#score').textContent=String(score).padStart(6,'0');$('#wave').textContent=String(wave).padStart(2,'0');$('#lives').textContent='◆ '.repeat(lives).trim()||'—';$('#power').textContent='LV '+power}
function showMenu(){
 state='menu';keys.clear();pointer=null;pressed=false;
 $('#overlay').classList.remove('hidden');
 $('#eyebrow').textContent='Een originele arcade shooter';
 $('#heading').innerHTML='STARFALL<em>SWARM PROTOCOL</em>';
 $('#desc').textContent='Een zwerm levende kristallen dreigt de buitenpost te vernietigen. Ontwijk hun vuur, verzamel upgrades en overleef elke golf.';
 $('#start').textContent=hasMission?'Missie hervatten':'Start missie';
 $('#new-mission').hidden=!hasMission;
 $('#back-menu').hidden=true;
 $('#mission-info').hidden=!hasMission;
 $('#mission-info').textContent=hasMission?'Missie opgeslagen in deze sessie · Golf '+wave+' · Score '+score.toLocaleString('nl-NL'):'';
 record();if(musicEnabled)playMusic();
}
function overlay(mode){state=mode;syncMusic();$('#overlay').classList.remove('hidden');
 $('#new-mission').hidden=true;$('#back-menu').hidden=false;$('#mission-info').hidden=true;
 if(mode==='pause'){$('#eyebrow').textContent='Missie gepauzeerd';$('#heading').innerHTML='PAUZE';$('#desc').textContent='Je voortgang blijft behouden.';$('#start').textContent='Hervat missie'}
 else if(mode==='over'){hasMission=false;$('#eyebrow').textContent='Signaal verloren';$('#heading').innerHTML='MISSIE<em>AFGEBROKEN</em>';$('#desc').textContent='Score: '+score.toLocaleString('nl-NL')+' · Golf '+wave;$('#start').textContent='Opnieuw proberen'}record()}
function resumeMission(){state='play';$('#overlay').classList.add('hidden');unlockEffects();syncMusic()}
function newMission(){hasMission=true;score=0;wave=1;lives=3;power=1;p={x:500,y:620};shots=[];enemyShots=[];enemies=[];drops=[];particles=[];fireTimer=0;invul=0;elapsed=0;spawnTimer=1;transition=0;pointer=null;pressed=false;keys.clear();state='play';$('#overlay').classList.add('hidden');unlockEffects();nextWave();hud();syncMusic()}
function start(){if(state==='pause'||state==='menu'&&hasMission)resumeMission();else newMission()}
function pause(){if(state==='play'){pressed=false;keys.clear();overlay('pause')}else if(state==='pause')resumeMission()}
$('#start').onclick=start;$('#pause').onclick=pause;$('#menu').onclick=showMenu;$('#back-menu').onclick=showMenu;$('#new-mission').onclick=newMission;
$('#sound').onclick=()=>{sound=!sound;try{localStorage.setItem('starfall-effects-v3',sound?'on':'off')}catch{}effectsLabel();if(sound){unlockEffects();beep(680,.13,'triangle',.07)}};effectsLabel();
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&!e.repeat){showMenu();return}if(e.code==='KeyP'&&!e.repeat)pause();keys.add(e.code);pointer=null});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();pressed=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();pressed=false;if(state==='play')pause();else stopMusic()}});
function movePointer(e){const r=c.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H),ox=(r.width-W*s)/2,oy=(r.height-H*s)/2;pointer={x:clamp((e.clientX-r.left-ox)/s,30,W-30),y:clamp((e.clientY-r.top-oy)/s,380,H-32)}}
c.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||pressed)movePointer(e)});c.addEventListener('pointerdown',e=>{if(state!=='play')return;pressed=true;movePointer(e);c.setPointerCapture(e.pointerId)});c.addEventListener('pointerup',()=>pressed=false);c.addEventListener('pointercancel',()=>pressed=false);
function nextWave(){elapsed=0;spawnTimer=1.1;banner=wave%4===0?'WAARSCHUWING · SENTINEL':'GOLF '+String(wave).padStart(2,'0');transition=2;enemyShots=[];const boss=wave%4===0;
 if(boss){enemies.push({x:500,y:-100,bx:500,by:176,r:69,type:'boss',hp:50+wave*8,max:50+wave*8,phase:0,shoot:1.8})}
 else{let rows=Math.min(4,2+Math.floor(wave/3)),cols=Math.min(10,6+Math.floor(wave/2));for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){let x=500+(col-(cols-1)/2)*82,y=145+row*68;let type=row===0&&wave>1?'guard':(col+row)%3===0?'swift':'drone',hp=type==='guard'?3:1+Math.floor(wave/7);enemies.push({x,y:-80-row*68,bx:x,by:y,r:type==='guard'?22:19,type,hp,max:hp,phase:col*.21+row*.65,shoot:rand(1.8,5.3),dive:0})}}
 beep(250,.3,'triangle',.04)}
function burst(x,y,color,n=18){for(let i=0;i<n;i++){let a=rand(0,Math.PI*2),v=rand(30,220);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.18,.65),max:.65,color,size:rand(1,4)})}}
function playerFire(){const angles=power===1?[0]:power===2?[-.08,.08]:power===3?[-.17,0,.17]:[-.25,-.08,.08,.25];angles.forEach((a,i)=>shots.push({x:p.x+(i-(angles.length-1)/2)*10,y:p.y-20,vx:Math.sin(a)*660,vy:-Math.cos(a)*660}));beep(1100,.085,'triangle',.095);beep(1800,.035,'sine',.032);fireTimer=.17}
function enemyFire(e){let a=Math.atan2(p.y-e.y,p.x-e.x),spd=155+wave*15;for(let ang of e.type==='boss'?[-.6,-.3,0,.3,.6]:[0]){enemyShots.push({x:e.x,y:e.y+12,vx:Math.cos(a+ang)*spd,vy:Math.sin(a+ang)*spd,r:e.type==='boss'?7:5})}}
function hitPlayer(){if(invul>0)return;lives--;power=Math.max(1,power-1);invul=2.2;shake=9;burst(p.x,p.y,'#ff7789',35);beep(95,.25,'sawtooth',.045);hud();if(lives===0){high=Math.max(high,score);try{localStorage.setItem('starfall-highscore',high)}catch{}overlay('over')}}
function update(dt){clock+=dt;for(let s of stars){s.y+=s.s*dt;if(s.y>H){s.y=0;s.x=rand(0,W)}}if(state!=='play')return;elapsed+=dt;transition=Math.max(0,transition-dt);invul=Math.max(0,invul-dt);fireTimer-=dt;shake=Math.max(0,shake-dt*30);
 let dx=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0),dy=(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0);if(dx||dy){let mag=Math.hypot(dx,dy);p.x+=dx/mag*410*dt;p.y+=dy/mag*410*dt}else if(pointer){p.x+=(pointer.x-p.x)*Math.min(1,dt*13);p.y+=(pointer.y-p.y)*Math.min(1,dt*13)}p.x=clamp(p.x,28,W-28);p.y=clamp(p.y,390,H-32);if((pressed||keys.has('Space'))&&fireTimer<=0)playerFire();
 for(let e of enemies){let targetX=e.bx+Math.sin(elapsed*.95+e.phase*.3)*(e.type==='boss'?190:55),targetY=e.by+Math.sin(elapsed*1.6+e.phase)*10;if(e.type!=='boss'&&elapsed>5){if(e.dive<=0&&Math.random()<dt*.017*(1+wave*.18))e.dive=2.2;if(e.dive>0){e.dive-=dt;targetY+=Math.sin(Math.PI*e.dive/2.2)*280;targetX+=Math.sin(Math.PI*e.dive/2.2)*110}}e.x+=(targetX-e.x)*Math.min(1,dt*2.7);e.y+=(targetY-e.y)*Math.min(1,dt*2.1);e.shoot-=dt;if(e.shoot<=0&&e.y>80){enemyFire(e);e.shoot=e.type==='boss'?rand(.8,1.3):rand(3.0,6.8)/Math.min(2,1+wave*.12)}if(hyp(e,p)<e.r+16)hitPlayer()}
 for(let b of shots){b.x+=b.vx*dt;b.y+=b.vy*dt;for(let e of enemies){if(!b.dead&&e.hp>0&&hyp(b,e)<e.r+4){b.dead=true;e.hp--;burst(b.x,b.y,'#b4fcff',4);if(e.hp<=0){score+=e.type==='boss'?2500:e.type==='guard'?180:100;burst(e.x,e.y,e.type==='guard'?'#ffba73':'#cf84ff',e.type==='boss'?70:24);beep(e.type==='boss'?65:180,.13,'triangle',.04);if(e.type==='boss'||Math.random()<.13)drops.push({x:e.x,y:e.y,kind:Math.random()<.15&&lives<3?'life':'power'});hud()}}}}
 shots=shots.filter(b=>!b.dead&&b.y>-20&&b.x>-20&&b.x<W+20);enemies=enemies.filter(e=>e.hp>0);
 for(let b of enemyShots){b.x+=b.vx*dt;b.y+=b.vy*dt;if(hyp(b,p)<b.r+14){b.dead=true;hitPlayer()}}enemyShots=enemyShots.filter(b=>!b.dead&&b.x>-30&&b.x<W+30&&b.y<H+30&&b.y>-30);
 for(let d of drops){d.y+=100*dt;if(hyp(d,p)<30){d.dead=true;if(d.kind==='life')lives=Math.min(3,lives+1);else power=Math.min(4,power+1);score+=50;burst(d.x,d.y,'#67f9c8',20);beep(1200,.2,'sine',.04);hud()}}drops=drops.filter(d=>!d.dead&&d.y<H+20);
 for(let a of particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt}particles=particles.filter(a=>a.life>0);
 if(!enemies.length){spawnTimer-=dt;if(spawnTimer<=0){wave++;nextWave();hud()}}
}
function poly(points,fill,stroke,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function ship(x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);let g=ctx.createLinearGradient(0,18,0,50);g.addColorStop(0,'#e1fcff');g.addColorStop(.4,'#56e7ff');g.addColorStop(1,'#52aaff00');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-9,17);ctx.lineTo(0,34+Math.sin(clock*20)*8);ctx.lineTo(9,17);ctx.fill();poly([[-32,17],[-18,-9],[-8,-7],[0,-39],[8,-7],[18,-9],[32,17],[12,11],[8,22],[-8,22],[-12,11]],'#a8c8dd','#6de9f2',1.5);poly([[-29,15],[-18,-9],[-12,10]],'#294d73');poly([[29,15],[18,-9],[12,10]],'#294d73');poly([[0,-28],[-7,-1],[0,9],[7,-1]],'#153e61','#aaffff');poly([[-15,12],[-9,15],[-8,22],[-14,20]],'#42c9f3');poly([[15,12],[9,15],[8,22],[14,20]],'#42c9f3');ctx.restore()}
function enemy(e){ctx.save();ctx.translate(e.x,e.y);let boss=e.type==='boss',s=boss?3.2:1,guard=e.type==='guard',color=guard?'#ffac72':e.type==='swift'?'#70edc8':'#d091ff';ctx.scale(s,s);ctx.shadowBlur=14;ctx.shadowColor=color;poly([[-25,-8],[-14,-17],[-6,-8],[0,-26],[6,-8],[14,-17],[25,-8],[17,11],[7,19],[0,13],[-7,19],[-17,11]],guard?'#392138':'#34244e',color,1.1);ctx.shadowBlur=0;poly([[-21,-7],[-13,-14],[-7,-5],[-13,11]],'#5a527c',color,.5);poly([[21,-7],[13,-14],[7,-5],[13,11]],'#5a527c',color,.5);poly([[0,-22],[-8,-1],[0,15],[8,-1]],color,'#f3d9ff',.6);poly([[0,-13],[-4,-1],[0,8],[4,-1]],'#fcf1ff');ctx.restore();if(boss||e.max>1){let w=boss?130:34;ctx.fillStyle='#192137';ctx.fillRect(e.x-w/2,e.y+e.r+10,w,4);ctx.fillStyle=color;ctx.fillRect(e.x-w/2,e.y+e.r+10,w*e.hp/e.max,4)}}
function draw(){const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#0c182b');bg.addColorStop(.55,'#080c1b');bg.addColorStop(1,'#19152e');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const neb=ctx.createRadialGradient(815,185,10,815,185,420);neb.addColorStop(0,'#60398155');neb.addColorStop(.45,'#2d376438');neb.addColorStop(1,'#111a3100');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);const neb2=ctx.createRadialGradient(100,610,0,100,610,440);neb2.addColorStop(0,'#135d7838');neb2.addColorStop(1,'#10223200');ctx.fillStyle=neb2;ctx.fillRect(0,0,W,H);
 for(let s of stars){ctx.fillStyle='rgba(200,225,250,'+s.a+')';ctx.fillRect(s.x,s.y,s.r,s.r*1.8)}
 ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
 if(state==='menu'){for(let i=0;i<8;i++)enemy({x:215+i*82,y:165+Math.sin(i*.7+clock)*14,r:19,type:i%3===0?'guard':'drone',hp:1,max:1});ship(500,610,1.7)}else{
 for(let d of drops){ctx.save();ctx.translate(d.x,d.y);ctx.rotate(clock*2);ctx.shadowColor='#69ffcf';ctx.shadowBlur=20;poly([[0,-13],[13,0],[0,13],[-13,0]],'#1c6b65','#75ffda',2);ctx.restore();ctx.font='bold 14px monospace';ctx.fillStyle='#e2fff7';ctx.textAlign='center';ctx.fillText(d.kind==='life'?'+':'P',d.x,d.y+5)}
 for(let e of enemies)enemy(e);
 for(let b of shots){ctx.shadowBlur=10;ctx.shadowColor='#5be9ff';ctx.fillStyle='#c2fbff';ctx.fillRect(b.x-2,b.y-10,4,19)}ctx.shadowBlur=0;
 for(let b of enemyShots){ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.shadowColor='#ff668b';ctx.shadowBlur=13;ctx.fillStyle='#ff8ba5';ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#fff1fa';ctx.beginPath();ctx.arc(b.x,b.y,b.r*.42,0,Math.PI*2);ctx.fill()}
 if(invul<=0||Math.floor(invul*10)%2===0)ship(p.x,p.y);
 for(let a of particles){ctx.globalAlpha=Math.min(1,a.life/a.max*1.8);ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,a.size,a.size)}ctx.globalAlpha=1;
 if(transition>0){ctx.globalAlpha=Math.min(1,transition*2);ctx.textAlign='center';ctx.fillStyle='#b8f5fb';ctx.font='bold 24px monospace';ctx.fillText(banner,W/2,375);ctx.globalAlpha=1}}
 ctx.restore()}
let last=performance.now();function loop(now){let dt=Math.min(.04,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
