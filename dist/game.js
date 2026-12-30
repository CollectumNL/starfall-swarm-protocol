'use strict';
const c=document.querySelector('#canvas'),W=c.width,H=c.height,$=s=>document.querySelector(s);
const PB=1,pc=document.createElement('canvas');pc.width=W/PB;pc.height=H/PB;
const ctx=pc.getContext('2d'),screen=c.getContext('2d');ctx.scale(1/PB,1/PB);ctx.imageSmoothingEnabled=false;screen.imageSmoothingEnabled=false;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),hyp=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const MAX_WAVE=10;
let state='menu',score=0,wave=1,hull=3,high=0,wins=0,clock=0,elapsed=0,spawnTimer=0,fireTimer=0,invul=0,transition=0,shake=0,sound=true,audio,pressed=false,pointer=null;
let mods={},orbs=[],shield=0,shieldMax=0,choices=[];
try{high=Number(localStorage.getItem('starfall-highscore'))||0;wins=Number(localStorage.getItem('starfall-wins'))||0;sound=localStorage.getItem('starfall-effects-v3')!=='off'}catch{}
let hasMission=false;
// Decode the embedded track in Web Audio after a real user gesture.
const soundtrack=$('#soundtrack'),musicButton=$('#music');
let musicEnabled=true;
try{musicEnabled=localStorage.getItem('starfall-music')!=='off'}catch{}
let musicContext=null,musicBuffer=null,musicDecode=null,musicSource=null,musicGain=null,musicOffset=0,musicStartedAt=0,musicRequest=0,musicPlaying=false,musicPending=false,musicFallback=false;
soundtrack.volume=.65;
function musicLabel(label,title=''){musicButton.textContent=label;musicButton.title=title;musicButton.setAttribute('aria-pressed',String(musicPlaying));}
const TRACK_URL='Driven%20Nights%201%20(Remastered).mp3',TRACK_SKIP=13.8;
function bytesForTrack(){return fetch(TRACK_URL).then(r=>{if(!r.ok)throw Error('Soundtrack ontbreekt');return r.arrayBuffer()})}
function stopMusic(){musicRequest++;musicPending=false;if(musicSource){if(musicBuffer&&musicContext)musicOffset=(musicOffset+Math.max(0,musicContext.currentTime-musicStartedAt))%musicBuffer.duration;try{musicSource.stop();musicSource.disconnect()}catch{}musicSource=null}soundtrack.pause();musicPlaying=false;musicLabel(musicEnabled?'Muziek starten':'Muziek: uit')}
function playMusic(){
 if(!musicEnabled||musicPlaying&&(!musicContext||musicContext.state==='running'||musicFallback))return;
 const request=++musicRequest;musicPending=true;musicLabel('Muziek: ladenâ€¦');
 // Do this synchronously in the click event to unlock sound on mobile/embedded browsers.
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw Error('Web Audio ontbreekt');
  musicContext??=audio??new AC();audio??=musicContext;
  const resumed=musicContext.resume();
  if(!musicDecode){musicDecode=bytesForTrack().then(ab=>musicContext.decodeAudioData(ab)).then(buffer=>(musicBuffer=buffer)).catch(err=>{musicDecode=null;throw err})}
  Promise.all([resumed,musicDecode]).then(()=>{
   if(request!==musicRequest||!musicEnabled)return;
   if(musicContext.state!=='running')throw Error('Audio geblokkeerd');
   if(musicSource){try{musicSource.stop();musicSource.disconnect()}catch{}}
   musicGain??=musicContext.createGain();musicGain.gain.value=.65;musicGain.connect(musicContext.destination);
   musicSource=musicContext.createBufferSource();musicSource.buffer=musicBuffer;musicSource.loop=true;musicSource.connect(musicGain);
   musicStartedAt=musicContext.currentTime;musicSource.start(0,(TRACK_SKIP+musicOffset)%musicBuffer.duration);
   musicPlaying=true;musicPending=false;musicFallback=false;musicLabel('Muziek: speelt');
  }).catch(()=>fallbackMusic(request));
 }catch{fallbackMusic(request)}
 setTimeout(()=>{if(request===musicRequest&&musicPending){musicPending=false;musicLabel('Muziek: probeer opnieuw','Klik om audio opnieuw te activeren.')}},3000)
}
function fallbackMusic(request){
 if(request!==musicRequest||!musicEnabled)return;
 try{if(!soundtrack.getAttribute('src')){soundtrack.src=TRACK_URL}soundtrack.muted=false;soundtrack.loop=true;soundtrack.currentTime=TRACK_SKIP;const result=soundtrack.play();
 Promise.resolve(result).then(()=>{if(request!==musicRequest){soundtrack.pause();return}musicPlaying=true;musicPending=false;musicFallback=true;musicLabel('Muziek: speelt')}).catch(()=>{if(request===musicRequest){musicPending=false;musicPlaying=false;musicLabel('Muziek: probeer opnieuw','Afspelen geweigerd. Klik om opnieuw te proberen.')}})
 }catch{musicPending=false;musicPlaying=false;musicLabel('Muziek: probleem','Het audiobestand kon niet worden afgespeeld.')}
}
function syncMusic(){if(!musicEnabled||state!=='play'&&state!=='upgrade')stopMusic();else playMusic()}
musicButton.onclick=()=>{if(musicPlaying&&(musicFallback||!musicContext||musicContext.state==='running')){musicEnabled=false;stopMusic()}else{musicEnabled=true;playMusic()}try{localStorage.setItem('starfall-music',musicEnabled?'on':'off')}catch{}};
musicLabel(musicEnabled?'Muziek starten':'Muziek: uit');
const record=()=>$('#record').textContent='Highscore: '+high.toLocaleString('nl-NL')+(wins?' Â· Runs gewonnen: '+wins:'');record();
let p={x:500,y:625},shots=[],enemyShots=[],enemies=[],drops=[],particles=[],keys=new Set(),banner='';
const stars=Array.from({length:190},()=>({x:rand(0,W),y:rand(0,H),r:rand(.4,2),s:rand(7,50),a:rand(.2,.8)}));
const FACE={cols:{B:'#1C0908',C:'#EC9A60',D:'#FBC478',E:'#CC6E46',F:'#A05232',G:'#642E1C',H:'#7C4025',I:'#FBDA98',J:'#AB4A30',K:'#FB966E',L:'#FCAF8A',M:'#E57150'},rows:'................................/..............BBCCB............./.........BB.BDEFFEFFFB........../.......BBGCBBFFDDDFEHF........../.......BGDCGBGGBBGEEFHEB......../......CCDCEFCEBEGBICFEFDDB....../.....BFECFFEFBEEBIICDFEDFFB...../.....BCIEHFGFBGBBBIIFCDEEHBB..../...BDDIEBBGFGFGGBBIDFDEIEFHC..../...EGEFFGGGBFFGGHBIFFEDECCFFE.../...BECFBBBJKLLLKMMFEFFFEGHHFHB../...EFCFGBEKLLKKKKCEEEFEHFFFFBH../...EGCHFMKKKLKKKMDICEGFFGGHEHB../...GFGFFKKKLKKMMKCECGFFGFFGBFB../...BFGGMKKKKLKKMLGEIFHFGFHGBBB../....ECEKKKKKKLLJLKCFFGGFGGBHB.../....BGFKJFHFMKKHKKDHCBGGBFFB..../.....BGKJJJBBBELJGGGBBEGMFF...../.....BFJMLKKEJKKKBBJCCMJGFG...../......HKHLKJJJKKEJJEKMMEEFH...../......HKLFBEJKLLKJEEHBHEEGB...../.....LGLKKMKKKLLMEEKMMMKCGKB..../....BHKKLKKKKKKKKMEKKKKKCGGM..../....BHMKKKLKMMMMJJGMKKMCEBMM..../....BLHKKKKMLEHJHBGEKKCEEGGB..../.....LJMLKMLLKJHJJJMMCCEEGHB..../.....BLKKCJKEEFJHEEMMCEEEGM...../.....BMKKMLKEEHJHJJGECMEGGM...../......BEKMKGLLLLKMMEMJLGGB....../.......BMKKLLLKEKKKMMHKGG......./........FKEKMEEJJJEEEKGEB......./........FMGCEJEJJMJJEFFF......../.........FGJCJJCMFGGFGGB......../.........BBGFFEEMGFGFGB........./...........BFFEFGGFHB.........../.............BBBBBB.............'.split('/')};
const faceCv=(()=>{const cv=document.createElement('canvas');cv.width=32;cv.height=36;const g=cv.getContext('2d');FACE.rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){if(r[x]!=='.'){g.fillStyle=FACE.cols[r[x]];g.fillRect(x,y,1,1)}}});return cv})();
function unlockEffects(){if(!sound)return;try{audio??=musicContext??new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume().catch(()=>{})}catch{}}
function effectsLabel(){$('#sound').textContent='Effecten: '+(sound?'aan':'uit');$('#sound').setAttribute('aria-pressed',String(sound))}
function beep(freq=440,dur=.08,type='sine',vol=.025){if(!sound)return;try{unlockEffects();if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.5),audio.currentTime+dur);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur)}catch{}}
// ---- Roguelike run structure: 10 dieptes, permadeath, upgrade-keuze na elke golf ----
const UPGRADES=[
 {id:'stream',tag:'SPLITS',name:'Splitskanon',desc:'+1 projectiel per schot',max:3},
 {id:'rate',tag:'TEMPO',name:'Vuur overklokken',desc:'20% sneller vuren',max:3},
 {id:'damage',tag:'SCHADE',name:'Versterkte lading',desc:'+1 schade per treffer',max:3},
 {id:'pierce',tag:'FASE',name:'Fasekogels',desc:'Schoten doorboren +1 vijand',max:2},
 {id:'speed',tag:'MOTOR',name:'Ion-drijfwerk',desc:'+12% bewegingssnelheid',max:3},
 {id:'hull',tag:'ROMP',name:'Versterkte romp',desc:'+1 max romppunt en herstel 1',max:2},
 {id:'shield',tag:'SCHILD',name:'Deflectorschild',desc:'Blokkeert 1 treffer per golf',max:2},
 {id:'orb',tag:'DRONE',name:'Orbitale drone',desc:'+1 drone die automatisch vuurt',max:3},
 {id:'magnet',tag:'MAGNEET',name:'Tractorveld',desc:'Pickups van grotere afstand aantrekken',max:2},
 {id:'score',tag:'DATA',name:'Zwermdata',desc:'+600 score direct',max:99},
];
const upById=id=>UPGRADES.find(u=>u.id===id);
const streams=()=>Math.min(4,1+(mods.stream||0)),fireInterval=()=>Math.max(.07,.17*(1-.2*(mods.rate||0))),shotDamage=()=>1+(mods.damage||0),moveSpeed=()=>410*(1+.12*(mods.speed||0)),maxHull=()=>3+(mods.hull||0),magnetRange=()=>mods.magnet?90+70*mods.magnet:0;
function rebuildOrbs(){orbs=Array.from({length:mods.orb||0},(_,i)=>({a:i*Math.PI*2/Math.max(1,mods.orb),fire:i*.5}))}
function hud(){$('#score').textContent=String(score).padStart(6,'0');$('#wave').textContent=String(wave).padStart(2,'0');$('#lives').textContent='â—† '.repeat(hull).trim()||'â€”';if(shield>0)$('#lives').textContent+=' â—ˆ';$('#power').textContent=String(Object.keys(mods).length).padStart(2,'0')}
function loadout(){$('#loadout').innerHTML=Object.entries(mods).filter(([id,n])=>n>0&&id!=='score').map(([id,n])=>'<span>'+upById(id).tag+(n>1?' Ã—'+n:'')+'</span>').join('')}
function showMenu(){
 state='menu';keys.clear();pointer=null;pressed=false;
 $('#upgrade').classList.add('hidden');
 $('#overlay').classList.remove('hidden');
 $('#eyebrow').textContent='Een eigenwijze roguelike ruimteshooter';
 $('#heading').innerHTML='U.P.S.<em>UNPAID PLANET SAVER</em>';
 $('#desc').textContent='De laatste koerier van de melkweg bezorgt nog Ã©Ã©n pakketje â€” dwars door de Kristalkliek. Vlieg 10 dieptes diep, kies na elke golf een zegen en versla de Overwachter. Wie crasht, begint opnieuw.';
 $('#start').textContent=hasMission?'Run hervatten':'Start run';
 $('#new-mission').hidden=!hasMission;
 $('#back-menu').hidden=true;
 $('#mission-info').hidden=!hasMission;
 $('#mission-info').textContent=hasMission?'Run opgeslagen in deze sessie Â· Diepte '+wave+'/10 Â· Score '+score.toLocaleString('nl-NL'):'';
 record();if(musicEnabled)playMusic();
}
function overlay(mode){state=mode;syncMusic();$('#overlay').classList.remove('hidden');
 $('#new-mission').hidden=true;$('#back-menu').hidden=false;$('#mission-info').hidden=true;
 if(mode==='pause'){$('#eyebrow').textContent='Run gepauzeerd';$('#heading').innerHTML='PAUZE';$('#desc').textContent='Je voortgang blijft behouden.';$('#start').textContent='Hervat run'}
 else if(mode==='over'){hasMission=false;$('#eyebrow').textContent='Signaal verloren';$('#heading').innerHTML='RUN<em>BEÃ‹INDIGD</em>';$('#desc').textContent='Score: '+score.toLocaleString('nl-NL')+' Â· Diepte '+wave+'/10 bereikt. De zwerm wacht op je volgende run.';$('#start').textContent='Nieuwe run'}
 else if(mode==='won'){hasMission=false;$('#eyebrow').textContent='De kliek is verslagen';$('#heading').innerHTML='RUN<em>VOLTOOID</em>';$('#desc').textContent='Alle 10 dieptes overwonnen Â· Score: '+score.toLocaleString('nl-NL');$('#start').textContent='Nieuwe run'}record()}
function resumeMission(){state='play';$('#overlay').classList.add('hidden');unlockEffects();syncMusic()}
function newMission(){hasMission=true;score=0;wave=1;hull=3;mods={};orbs=[];shield=0;shieldMax=0;p={x:500,y:620};shots=[];enemyShots=[];enemies=[];drops=[];particles=[];fireTimer=0;invul=0;elapsed=0;spawnTimer=1;transition=0;pointer=null;pressed=false;keys.clear();state='play';$('#overlay').classList.add('hidden');$('#upgrade').classList.add('hidden');unlockEffects();nextWave();hud();loadout();syncMusic()}
function start(){if(state==='pause'||state==='menu'&&hasMission)resumeMission();else newMission()}
function pause(){if(state==='play'){pressed=false;keys.clear();overlay('pause')}else if(state==='pause')resumeMission()}
$('#start').onclick=start;$('#pause').onclick=pause;$('#menu').onclick=showMenu;$('#back-menu').onclick=showMenu;$('#new-mission').onclick=newMission;
$('#sound').onclick=()=>{sound=!sound;try{localStorage.setItem('starfall-effects-v3',sound?'on':'off')}catch{}effectsLabel();if(sound){unlockEffects();beep(680,.13,'triangle',.07)}};effectsLabel();
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&!e.repeat){showMenu();return}if(e.code==='KeyP'&&!e.repeat)pause();if(state==='upgrade'&&['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(e.code)){chooseUpgrade(Number(e.code.slice(-1))-1);return}keys.add(e.code);pointer=null});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();pressed=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();pressed=false;if(state==='play')pause();else stopMusic()}});
function movePointer(e){const r=c.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H),ox=(r.width-W*s)/2,oy=(r.height-H*s)/2;pointer={x:clamp((e.clientX-r.left-ox)/s,30,W-30),y:clamp((e.clientY-r.top-oy)/s,380,H-32)}}
c.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||pressed)movePointer(e)});c.addEventListener('pointerdown',e=>{if(state!=='play')return;pressed=true;movePointer(e);c.setPointerCapture(e.pointerId)});c.addEventListener('pointerup',()=>pressed=false);c.addEventListener('pointercancel',()=>pressed=false);
// ---- Golf-generatie: willekeurige formaties per diepte ----
function mk(x,y,type){let hp=type==='guard'?3+Math.floor(wave/5):type==='swift'?1+Math.floor(wave/6):1+Math.floor(wave/4);enemies.push({x,y:-rand(60,240),bx:clamp(x,60,W-60),by:clamp(y,90,330),r:type==='guard'?22:19,type,hp,max:hp,phase:rand(0,6.28),shoot:rand(1.6,5),dive:0})}
function genWave(){let pattern=['grid','vee','ring','scatter'][Math.floor(rand(0,4))],types=['drone','swift','guard'];
 if(pattern==='grid'){let rows=Math.min(4,2+Math.floor(wave/3)),cols=Math.min(10,5+Math.floor(wave/2));for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)mk(500+(col-(cols-1)/2)*82,145+row*68,row===0&&wave>1?'guard':(col+row)%3===0?'swift':'drone')}
 else if(pattern==='vee'){let n=5+Math.floor(wave*1.2);for(let i=0;i<n;i++){let arm=i%2?1:-1,step=Math.ceil(i/2);mk(500+arm*step*72,130+step*62,types[Math.floor(rand(0,wave>3?3:2))])}}
 else if(pattern==='ring'){let n=6+wave,cx=rand(320,680),cy=rand(170,260);for(let i=0;i<n;i++){let a=i/n*Math.PI*2;mk(cx+Math.cos(a)*rand(120,190),cy+Math.sin(a)*rand(70,110),types[Math.floor(rand(0,wave>2?3:2))])}}
 else{let n=6+wave*2;for(let i=0;i<n;i++)mk(rand(90,W-90),rand(110,320),types[Math.floor(rand(0,Math.min(3,1+wave/3)))])}}
function nextWave(){elapsed=0;spawnTimer=1.1;shield=shieldMax;enemyShots=[];const boss=wave%5===0;
 banner=wave===MAX_WAVE?'WAARSCHUWING Â· OVERWACHTER':boss?'WAARSCHUWING Â· VOORGANGER':'DIEPTE '+String(wave).padStart(2,'0')+' / 10';
 transition=2;
 if(boss)enemies.push({x:500,y:-100,bx:500,by:176,r:69,type:'boss',hp:55+wave*12,max:55+wave*12,phase:0,shoot:1.8,elite:wave===MAX_WAVE});
 else genWave();
 beep(250,.3,'triangle',.04)}
function offerUpgrades(){let pool=UPGRADES.filter(u=>(mods[u.id]||0)<u.max);choices=[];while(choices.length<3&&pool.length)choices.push(pool.splice(Math.floor(rand(0,pool.length)),1)[0]);
 if(!choices.length){wave++;nextWave();return}
 state='upgrade';pressed=false;keys.clear();
 $('#up-eyebrow').textContent='Diepte '+wave+' voltooid';
 let box=$('#cards');box.innerHTML='';
 choices.forEach((u,i)=>{let b=document.createElement('button');b.className='card';let lvl=mods[u.id]||0;b.innerHTML='<div class="idx">'+(i+1)+'</div><div class="tag2">'+u.tag+(lvl?' Â· LV '+lvl:'')+'</div><b>'+u.name+'</b><p>'+u.desc+'</p>';b.onclick=()=>chooseUpgrade(i);box.appendChild(b)});
 $('#upgrade').classList.remove('hidden');syncMusic()}
function chooseUpgrade(i){let u=choices[i];if(!u)return;mods[u.id]=(mods[u.id]||0)+1;
 if(u.id==='hull')hull=Math.min(maxHull(),hull+1);
 if(u.id==='shield')shieldMax=mods.shield;
 if(u.id==='orb')rebuildOrbs();
 if(u.id==='score')score+=600;
 $('#upgrade').classList.add('hidden');state='play';wave++;beep(520,.14,'triangle',.06);beep(780,.18,'sine',.05);nextWave();hud();loadout();syncMusic()}
function burst(x,y,color,n=18){for(let i=0;i<n;i++){let a=rand(0,Math.PI*2),v=rand(30,220);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.18,.65),max:.65,color,size:rand(1,4)})}}
function playerFire(){let n=streams();for(let i=0;i<n;i++){let a=(i-(n-1)/2)*.16;shots.push({x:p.x+(i-(n-1)/2)*10,y:p.y-36,vx:Math.sin(a)*660,vy:-Math.cos(a)*660,dmg:shotDamage(),pierce:mods.pierce||0})}beep(1100,.085,'triangle',.095);beep(1800,.035,'sine',.032);fireTimer=fireInterval()}
function enemyFire(e){let a=Math.atan2(p.y-e.y,p.x-e.x),spd=155+wave*15;for(let ang of e.type==='boss'?(e.elite?[-.75,-.45,-.15,.15,.45,.75]:[-.6,-.3,0,.3,.6]):[0]){enemyShots.push({x:e.x,y:e.y+12,vx:Math.cos(a+ang)*spd,vy:Math.sin(a+ang)*spd,r:e.type==='boss'?7:5})}}
function hitPlayer(){if(invul>0)return;if(shield>0){shield--;invul=1.2;shake=6;burst(p.x,p.y,'#4de8c2',26);beep(300,.2,'square',.05);hud();return}hull--;invul=2.2;shake=9;burst(p.x,p.y,'#ff6e8a',35);beep(95,.25,'sawtooth',.045);hud();if(hull<=0){high=Math.max(high,score);try{localStorage.setItem('starfall-highscore',high)}catch{}overlay('over')}}
function update(dt){clock+=dt;for(let s of stars){s.y+=s.s*dt;if(s.y>H){s.y=0;s.x=rand(0,W)}}
 for(let a of particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt}particles=particles.filter(a=>a.life>0);
 if(state!=='play')return;elapsed+=dt;transition=Math.max(0,transition-dt);invul=Math.max(0,invul-dt);fireTimer-=dt;shake=Math.max(0,shake-dt*30);
 let spd=moveSpeed(),dx=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0),dy=(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0),ox=p.x,oy=p.y;if(dx||dy){let mag=Math.hypot(dx,dy);p.x+=dx/mag*spd*dt;p.y+=dy/mag*spd*dt}else if(pointer){p.x+=(pointer.x-p.x)*Math.min(1,dt*13);p.y+=(pointer.y-p.y)*Math.min(1,dt*13)}p.x=clamp(p.x,28,W-28);p.y=clamp(p.y,390,H-32);
 let pvx=(p.x-ox)/dt,pvy=(p.y-oy)/dt,ps=Math.hypot(pvx,pvy);if(ps>60&&Math.random()<.55){let yel=Math.random()<.22;particles.push({x:p.x+rand(-18,18),y:p.y+rand(-70,45),vx:-pvx*1.05+rand(-25,25),vy:-pvy*1.05+rand(-25,25),life:yel?rand(.45,.9):rand(.15,.35),max:yel?.9:.35,color:yel?'#ffe84d':'#8fb4d8',size:1,streak:1,glow:yel?1:0})}
 if((pressed||keys.has('Space'))&&fireTimer<=0)playerFire();
 for(let o of orbs){o.a+=2.2*dt;o.x=p.x+Math.cos(o.a)*52;o.y=p.y+Math.sin(o.a)*38;o.fire-=dt;if(o.fire<=0){o.fire=1.1;shots.push({x:o.x,y:o.y,vx:0,vy:-560,dmg:1,pierce:0})}}
 for(let e of enemies){let targetX=e.bx+Math.sin(elapsed*.95+e.phase*.3)*(e.type==='boss'?190:55),targetY=e.by+Math.sin(elapsed*1.6+e.phase)*10;if(e.type!=='boss'&&elapsed>5){if(e.dive<=0&&Math.random()<dt*.017*(1+wave*.18))e.dive=2.2;if(e.dive>0){e.dive-=dt;targetY+=Math.sin(Math.PI*e.dive/2.2)*280;targetX+=Math.sin(Math.PI*e.dive/2.2)*110}}e.x+=(targetX-e.x)*Math.min(1,dt*2.7);e.y+=(targetY-e.y)*Math.min(1,dt*2.1);e.shoot-=dt;if(e.shoot<=0&&e.y>80){enemyFire(e);e.shoot=e.type==='boss'?(e.elite?rand(.55,.9):rand(.8,1.3)):rand(3.0,6.8)/Math.min(2,1+wave*.12)}if(hyp(e,p)<e.r+16)hitPlayer()}
 for(let b of shots){b.x+=b.vx*dt;b.y+=b.vy*dt;for(let e of enemies){if(!b.dead&&e.hp>0&&hyp(b,e)<e.r+4){e.hp-=b.dmg||1;if(b.pierce>0)b.pierce--;else b.dead=true;burst(b.x,b.y,'#e6dcff',4);if(e.hp<=0){score+=e.type==='boss'?2500:e.type==='guard'?180:100;burst(e.x,e.y,e.type==='guard'?'#ffb84d':'#ff9adf',e.type==='boss'?70:24);beep(e.type==='boss'?65:180,.13,'triangle',.04);if(e.type==='boss'){drops.push({x:e.x-24,y:e.y,kind:'repair'});drops.push({x:e.x+24,y:e.y,kind:'scrap'})}else if(Math.random()<.16)drops.push({x:e.x,y:e.y,kind:Math.random()<.4&&hull<maxHull()?'repair':'scrap'});hud()}}}}
 shots=shots.filter(b=>!b.dead&&b.y>-20&&b.x>-20&&b.x<W+20);enemies=enemies.filter(e=>e.hp>0);
 for(let b of enemyShots){b.x+=b.vx*dt;b.y+=b.vy*dt;if(hyp(b,p)<b.r+14){b.dead=true;hitPlayer()}}enemyShots=enemyShots.filter(b=>!b.dead&&b.x>-30&&b.x<W+30&&b.y<H+30&&b.y>-30);
 let mr=magnetRange();for(let d of drops){d.y+=100*dt;if(mr&&hyp(d,p)<mr){let a=Math.atan2(p.y-d.y,p.x-d.x);d.x+=Math.cos(a)*300*dt;d.y+=Math.sin(a)*300*dt}if(hyp(d,p)<30){d.dead=true;if(d.kind==='repair'){hull=Math.min(maxHull(),hull+1)}else{score+=150}burst(d.x,d.y,'#4de8c2',20);beep(1200,.2,'sine',.04);hud()}}drops=drops.filter(d=>!d.dead&&d.y<H+20);
 if(!enemies.length){spawnTimer-=dt;if(spawnTimer<=0){if(wave>=MAX_WAVE){high=Math.max(high,score);wins++;try{localStorage.setItem('starfall-highscore',high);localStorage.setItem('starfall-wins',wins)}catch{}overlay('won')}else offerUpgrades()}}
}
function poly(points,fill,stroke,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function ship(x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale*1.8,scale*1.8);ctx.translate(-18,-40);
 let g=ctx.createLinearGradient(0,80,0,106);g.addColorStop(0,'#ffe9f7');g.addColorStop(.35,'#ff6ec7');g.addColorStop(1,'#ff6ec700');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(15,80);ctx.quadraticCurveTo(18,98+Math.sin(clock*18)*6,21,80);ctx.fill();
 poly([[14,72],[22,72],[21,80],[15,80]],'#2a1c12','#14100b',.8);ctx.fillStyle='#ff9a4d';ctx.fillRect(15.5,79,5,1.5);
 ctx.fillStyle='#1a120b';ctx.fillRect(1,14,4,4);ctx.fillRect(31,14,4,4);
 poly([[6,11],[9,4],[27,4],[30,11],[30,72],[6,72]],'#4a2c15','#14100b',1);
 ctx.fillStyle='#ffd75e';ctx.fillRect(8,5,4,3);ctx.fillRect(24,5,4,3);
 ctx.fillStyle='#ffb500';ctx.beginPath();ctx.arc(6,8,1.1,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(30,8,1.1,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#2a8a9a';ctx.fillRect(6,11,24,8);ctx.strokeStyle='#14100b';ctx.lineWidth=1;ctx.strokeRect(6,11,24,8);
 ctx.fillStyle='#14100b';ctx.fillRect(17,11,2,8);
 poly([[8,18],[14,11],[17,11],[11,18]],'#7ae0ea');
 ctx.fillStyle='#2e1c0d';ctx.fillRect(7,20,22,51);
 ctx.strokeStyle='#ffb500';ctx.lineWidth=.7;ctx.strokeRect(7,20,22,51);
 ctx.strokeStyle='#4a2c15';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(7,40);ctx.lineTo(29,40);ctx.moveTo(7,58);ctx.lineTo(29,58);ctx.moveTo(7,68);ctx.lineTo(29,68);ctx.stroke();
 ctx.fillStyle='#241a10';ctx.fillRect(11.5,34,13,5.5);ctx.strokeStyle='#14100b';ctx.lineWidth=.6;ctx.strokeRect(11.5,34,13,5.5);
 ctx.fillStyle='#8a95a0';ctx.fillRect(12.8,35.2,1.2,1.2);ctx.fillRect(22,35.2,1.2,1.2);ctx.fillRect(12.8,37.6,1.2,1.2);ctx.fillRect(22,37.6,1.2,1.2);
 ctx.fillStyle='#ffb500';ctx.fillRect(11.5,39.5,13,1.2);ctx.fillStyle='#14100b';ctx.fillRect(11.5,39.5,2,1.2);ctx.fillRect(16.5,39.5,2,1.2);ctx.fillRect(21.5,39.5,2,1.2);
 ctx.fillStyle='#5a6470';ctx.fillRect(13.5,21,2.2,14);ctx.fillRect(20.3,21,2.2,14);
 ctx.fillStyle='#3a2a5c';ctx.fillRect(13.5,21,2.2,2.5);ctx.fillRect(20.3,21,2.2,2.5);
 let ry=fireTimer<=0?20:20+8*clamp(fireTimer/Math.max(.001,fireInterval()),0,1);
 ctx.fillStyle='#c9d0d8';ctx.fillRect(16.2,ry+6,3.6,9);poly([[16.2,ry+6],[19.8,ry+6],[18,ry]],'#ff4d4d');
 ctx.fillStyle='#8a95a0';ctx.fillRect(15.5,ry+13,5,2);
 ctx.fillStyle='#5a6470';ctx.fillRect(14,26.5,8,1.3);ctx.fillRect(14,31.5,8,1.3);
 ctx.drawImage(faceCv,7.7,44.5,20.6,23.2);
 ctx.fillStyle='#ff4d4d';ctx.fillRect(8,70,4,2);ctx.fillRect(24,70,4,2);
 ctx.fillStyle='#14100b';ctx.fillRect(13,74,10,4);
 ctx.restore()}
function enemy(e){ctx.save();ctx.translate(e.x,e.y);let boss=e.type==='boss',s=boss?3.2:1,guard=e.type==='guard',color=guard?'#ffb84d':e.type==='swift'?'#4de8c2':'#ff6ec7';if(e.elite)color='#ff4d6d';ctx.scale(s,s);ctx.shadowBlur=14;ctx.shadowColor=color;poly([[-25,-8],[-14,-17],[-6,-8],[0,-26],[6,-8],[14,-17],[25,-8],[17,11],[7,19],[0,13],[-7,19],[-17,11]],guard?'#3a2050':'#2a1650',color,1.1);ctx.shadowBlur=0;poly([[-21,-7],[-13,-14],[-7,-5],[-13,11]],'#5c4a8a',color,.5);poly([[21,-7],[13,-14],[7,-5],[13,11]],'#5c4a8a',color,.5);poly([[0,-22],[-8,-1],[0,15],[8,-1]],color,'#ffe6f7',.6);poly([[0,-13],[-4,-1],[0,8],[4,-1]],'#fff8f0');ctx.restore();if(boss||e.max>1){let w=boss?130:34;ctx.fillStyle='#1a1030';ctx.fillRect(e.x-w/2,e.y+e.r+10,w,4);ctx.fillStyle=color;ctx.fillRect(e.x-w/2,e.y+e.r+10,w*e.hp/e.max,4)}}
function draw(){const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#1d0f3d');bg.addColorStop(.55,'#0b0720');bg.addColorStop(1,'#2b1148');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const neb=ctx.createRadialGradient(815,185,10,815,185,420);neb.addColorStop(0,'#b03a8a55');neb.addColorStop(.45,'#5a2a8a38');neb.addColorStop(1,'#1a0f3800');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);const neb2=ctx.createRadialGradient(100,610,0,100,610,440);neb2.addColorStop(0,'#1f8a7a40');neb2.addColorStop(1,'#0d072200');ctx.fillStyle=neb2;ctx.fillRect(0,0,W,H);
 for(let s of stars){ctx.fillStyle='rgba(230,215,255,'+s.a+')';ctx.fillRect(s.x,s.y,s.r,s.r*1.8)}
 ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
 if(state==='menu'){for(let i=0;i<8;i++)enemy({x:215+i*82,y:165+Math.sin(i*.7+clock)*14,r:19,type:i%3===0?'guard':'drone',hp:1,max:1});ship(500,610,1.7)}else{
 for(let d of drops){ctx.save();ctx.translate(d.x,d.y);ctx.rotate(clock*2);ctx.shadowColor='#4de8c2';ctx.shadowBlur=20;poly([[0,-13],[13,0],[0,13],[-13,0]],d.kind==='repair'?'#1f6b4a':'#5c3a10',d.kind==='repair'?'#4de8c2':'#ffd75e',2);ctx.restore();ctx.font='bold 14px monospace';ctx.fillStyle=d.kind==='repair'?'#d0fff2':'#fff3cf';ctx.textAlign='center';ctx.fillText(d.kind==='repair'?'+':'â—†',d.x,d.y+5)}
 for(let e of enemies)enemy(e);
 for(let b of shots){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);ctx.shadowBlur=8;ctx.shadowColor='#ff9a4d';poly([[0,-9],[2.6,-4],[2.6,5],[4,8],[-4,8],[-2.6,5],[-2.6,-4]],'#c9d0d8','#4a5260',1);poly([[0,-9],[2.6,-4],[-2.6,-4]],'#ff4d4d');ctx.fillStyle='#8a95a0';ctx.fillRect(-1,8,2,3);ctx.restore()}ctx.shadowBlur=0;
 for(let b of enemyShots){ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.shadowColor='#ff4d8a';ctx.shadowBlur=13;ctx.fillStyle='#ff5f9a';ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#fff0f7';ctx.beginPath();ctx.arc(b.x,b.y,b.r*.42,0,Math.PI*2);ctx.fill()}
 for(let o of orbs){if(o.x===undefined)continue;ctx.save();ctx.translate(o.x,o.y);ctx.rotate(clock*3);ctx.shadowColor='#4de8c2';ctx.shadowBlur=14;poly([[0,-9],[9,0],[0,9],[-9,0]],'#1a4a42','#4de8c2',1.5);ctx.restore()}
 if(invul<=0||Math.floor(invul*10)%2===0)ship(p.x,p.y);
 if(shield>0){ctx.save();ctx.globalAlpha=.5+.3*Math.sin(clock*6);ctx.strokeStyle='#4de8c2';ctx.lineWidth=2;ctx.shadowColor='#4de8c2';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(p.x,p.y-4,44,0,Math.PI*2);ctx.stroke();ctx.restore()}
 for(let a of particles){ctx.globalAlpha=Math.min(1,a.life/a.max*1.8);if(a.streak){ctx.globalAlpha*=a.glow?.85:.4;ctx.strokeStyle=a.color;ctx.lineWidth=a.glow?1.6:1.1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.x-a.vx*(a.glow?.045:.03),a.y-a.vy*(a.glow?.045:.03));ctx.stroke()}else{ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,a.size,a.size)}}ctx.globalAlpha=1;
 if(transition>0){ctx.globalAlpha=Math.min(1,transition*2);ctx.textAlign='center';ctx.fillStyle='#ffe27a';ctx.font='bold 24px monospace';ctx.fillText(banner,W/2,375);ctx.globalAlpha=1}}
 ctx.restore();screen.drawImage(pc,0,0,W,H)}
let last=performance.now();function loop(now){let dt=Math.min(.04,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
