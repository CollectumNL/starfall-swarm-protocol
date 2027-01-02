'use strict';
const c=document.querySelector('#canvas'),W=c.width,H=c.height,$=s=>document.querySelector(s);
const PB=1,pc=document.createElement('canvas');pc.width=W/PB;pc.height=H/PB;
let ctx=pc.getContext('2d'),screen=c.getContext('2d');ctx.scale(1/PB,1/PB);ctx.imageSmoothingEnabled=false;screen.imageSmoothingEnabled=false;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),hyp=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),sstep=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const MAX_WAVE=10;
let state='menu',score=0,wave=1,hull=100,high=0,wins=0,clock=0,elapsed=0,spawnTimer=0,fireTimer=0,invul=0,transition=0,shake=0,sound=true,audio,pressed=false,pointer=null,hovPt=null,reinforce=0,subwave=0,armed=false,bobTimer=null,l4phase=0,bhT=0,sayQ=null,dsort=null,l4u=0,l4head=null,bhS=null,bhX=500,bhY=380,bhR=24,mmets=[],mmT=.8,sbIntro=null,sbMusicOn=false,introBelt=0;
const KARTON_ARMOR=15;
let mods={},orbs=[],shield=0,shieldMax=0,choices=[],kartonHp=0;
try{high=Number(localStorage.getItem('starfall-highscore'))||0;wins=Number(localStorage.getItem('starfall-wins'))||0;sound=localStorage.getItem('starfall-effects-v3')!=='off'}catch{}
let hasMission=false;
// Decode the embedded track in Web Audio after a real user gesture.
const soundtrack=$('#soundtrack'),musicButton=$('#music'),fadeScr=$('#fadescreen');
function fadeToRun(){if(fadeScr)fadeScr.style.opacity=1;setTimeout(()=>{startRun();setTimeout(()=>{if(fadeScr)fadeScr.style.opacity=0},140)},620)}
let musicEnabled=true;
try{musicEnabled=localStorage.getItem('starfall-music')!=='off'}catch{}
let musicContext=null,musicBuffer=null,musicDecode=null,musicSource=null,musicGain=null,musicOffset=0,musicStartedAt=0,musicRequest=0,musicPlaying=false,musicPending=false,musicFallback=false;
soundtrack.volume=.65;
function musicLabel(label,title=''){musicButton.textContent=label;musicButton.title=title;musicButton.setAttribute('aria-pressed',String(musicPlaying));}
const TRACKS={ambient:{url:'Driven%20Nights%201%20(Remastered).mp3',skip:13.8,buf:null,dec:null,off:0},boss:{url:'Driven%20Nights%201%20Boss%20Fight%20Sorteerboss.mp3',skip:0,buf:null,dec:null,off:0}};
let musicTrack='ambient';const TR=()=>TRACKS[musicTrack];
function wantedTrack(){return!TRACKS.boss.dead&&((sbMusicOn&&enemies.some(e=>e.sb))||dsort)?'boss':'ambient'}
function switchMusic(t){if(t===musicTrack)return;musicRequest++;musicPlaying=false;musicPending=false;const old=musicSource,oldT=TR();musicTrack=t;const start=()=>{if(musicTrack!=='none'&&musicEnabled&&(state==='play'||state==='upgrade'||state==='monsterintro'||state==='sbintro'||state==='raketunlock'))playMusic()};
 if(old&&musicContext&&musicGain){const now=musicContext.currentTime;musicGain.gain.cancelScheduledValues(now);musicGain.gain.setValueAtTime(musicGain.gain.value,now);musicGain.gain.linearRampToValueAtTime(.0001,now+1.1);if(oldT.buf)oldT.off=(oldT.off+Math.max(0,now-musicStartedAt))%oldT.buf.duration;setTimeout(()=>{try{old.stop();old.disconnect()}catch{}},1150);musicSource=null;setTimeout(start,1200)}
 else{stopMusic();start()}}
function stopMusic(){musicRequest++;musicPending=false;if(musicSource){let t=TR();if(t&&t.buf&&musicContext)t.off=(t.off+Math.max(0,musicContext.currentTime-musicStartedAt))%t.buf.duration;try{musicSource.stop();musicSource.disconnect()}catch{}musicSource=null}soundtrack.pause();musicPlaying=false;musicLabel(musicEnabled?'Muziek starten':'Muziek: uit')}
function playMusic(){
 if(!musicEnabled||musicPending||(musicPlaying&&(!musicContext||musicContext.state==='running'||musicFallback)))return;
 const request=++musicRequest;musicPending=true;musicLabel('Muziek: laden…');
 // Do this synchronously in the click event to unlock sound on mobile/embedded browsers.
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw Error('Web Audio ontbreekt');
  musicContext??=audio??new AC();audio??=musicContext;
  const resumed=musicContext.resume();
  const t=TR();
  if(!t.dec){t.dec=fetch(t.url).then(r=>{if(!r.ok)throw Error('Track ontbreekt');return r.arrayBuffer()}).then(ab=>musicContext.decodeAudioData(ab)).then(buffer=>(t.buf=buffer)).catch(err=>{t.dec=null;throw err})}
  Promise.all([resumed,t.dec]).then(()=>{
   if(request!==musicRequest||!musicEnabled)return;
   if(musicContext.state!=='running')throw Error('Audio geblokkeerd');
   if(musicSource){try{musicSource.stop();musicSource.disconnect()}catch{}}
   musicGain??=musicContext.createGain();musicGain.gain.value=.65;musicGain.connect(musicContext.destination);
   musicSource=musicContext.createBufferSource();musicSource.buffer=t.buf;musicSource.loop=true;musicSource.connect(musicGain);
   musicStartedAt=musicContext.currentTime;musicSource.start(0,(t.skip+t.off)%t.buf.duration);
   const n2=musicContext.currentTime;musicGain.gain.cancelScheduledValues(n2);musicGain.gain.setValueAtTime(Math.max(.0001,musicGain.gain.value),n2);musicGain.gain.linearRampToValueAtTime(.65,n2+1.4);
   musicPlaying=true;musicPending=false;musicFallback=false;musicLabel('Muziek: speelt');
  }).catch(()=>{if(request!==musicRequest)return;if(musicTrack==='boss'){TRACKS.boss.dead=1;musicTrack='ambient';playMusic();return}fallbackMusic(request)});
 }catch{fallbackMusic(request)}
 setTimeout(()=>{if(request===musicRequest&&musicPending){musicPending=false;musicLabel('Muziek: probeer opnieuw','Klik om audio opnieuw te activeren.')}},3000)
}
function fallbackMusic(request){
 if(request!==musicRequest||!musicEnabled)return;
 try{const t=TR();if(soundtrack.getAttribute('src')!==t.url){soundtrack.src=t.url;soundtrack.currentTime=t.skip+t.off}else soundtrack.currentTime=t.skip+t.off;soundtrack.muted=false;soundtrack.loop=true;const result=soundtrack.play();
 Promise.resolve(result).then(()=>{if(request!==musicRequest){soundtrack.pause();return}musicPlaying=true;musicPending=false;musicFallback=true;musicLabel('Muziek: speelt')}).catch(()=>{if(request===musicRequest){musicPending=false;musicPlaying=false;musicLabel('Muziek: probeer opnieuw','Afspelen geweigerd. Klik om opnieuw te proberen.')}})
 }catch{musicPending=false;musicPlaying=false;musicLabel('Muziek: probleem','Het audiobestand kon niet worden afgespeeld.')}
}
function syncMusic(){const w=wantedTrack();if(w!==musicTrack){switchMusic(w);return}if(!musicEnabled||state!=='play'&&state!=='upgrade'&&state!=='monsterintro'&&state!=='sbintro'&&state!=='raketunlock')stopMusic();else if(musicTrack!=='none')playMusic()}
musicButton.onclick=()=>{if(musicPlaying&&(musicFallback||!musicContext||musicContext.state==='running')){musicEnabled=false;stopMusic()}else{musicEnabled=true;playMusic()}try{localStorage.setItem('starfall-music',musicEnabled?'on':'off')}catch{}};
musicLabel(musicEnabled?'Muziek starten':'Muziek: uit');
const record=()=>$('#record').textContent='Highscore: '+high.toLocaleString('nl-NL')+(wins?' · Runs gewonnen: '+wins:'');record();
let p={x:500,y:625},shots=[],enemyShots=[],enemies=[],drops=[],particles=[],keys=new Set(),banner='';
const stars=Array.from({length:190},()=>({x:rand(0,W),y:rand(0,H),r:rand(.4,2),s:rand(15,85),a:rand(.2,.8)}));
const L4SPD=[18,49,116],L4S=Array.from({length:220},(_,i)=>({x:rand(0,W),y:rand(0,H),z:i<90?0:i<170?1:2,r:rand(.7,2),tw:Math.random()<.28?rand(2,6):0,ph:rand(0,6.28)}));
const L4AST=Array.from({length:12},(_,i)=>{let vs=[],n=6+Math.floor(rand(0,3));for(let k=0;k<n;k++)vs.push(rand(.6,1.3));return{x:i%2?rand(840,985):rand(15,160),y:rand(0,H),r:rand(6,15),rot:rand(0,6),rs:rand(.2,.7)*(i%3?1:-1),sp:rand(14,34),vs}});
const L4DUST=Array.from({length:7},()=>({x:rand(0,W),y:rand(-60,H),w:rand(60,150),h:rand(24,50),sp:rand(5,13)}));
const HAL_CV=(()=>{const cv=document.createElement('canvas');cv.width=148;cv.height=66;const g=cv.getContext('2d');
 g.fillStyle='#241812';g.fillRect(2,62,144,4);
 g.fillStyle='#5a3a20';g.fillRect(14,28,120,34);
 for(let x=14;x<134;x+=4){g.fillStyle=(x/4)%2?'#4a2e18':'#6a4124';g.fillRect(x,28,2,34)}
 g.fillStyle='#3a2413';g.fillRect(14,60,120,2);
 g.fillStyle='#33200f';g.fillRect(2,38,12,26);g.fillRect(134,38,12,26);
 g.fillStyle='#241812';g.fillRect(2,38,12,2);g.fillRect(134,38,12,2);
 g.fillStyle='#2F4F4F';for(let y=43;y<60;y+=5){g.fillRect(4,y,8,2);g.fillRect(136,y,8,2)}
 g.fillStyle='#452a14';g.beginPath();g.moveTo(74,6);g.lineTo(140,28);g.lineTo(8,28);g.closePath();g.fill();
 g.fillStyle='#33200f';g.beginPath();g.moveTo(74,6);g.lineTo(140,28);g.lineTo(74,24);g.closePath();g.fill();
 g.fillStyle='#FFD700';g.fillRect(6,25,136,3);g.fillStyle='#8a6a10';for(let x=10;x<140;x+=13)g.fillRect(x,26,2,1);
 g.fillStyle='#4a2e18';g.fillRect(38,14,16,12);g.fillStyle='#241812';g.fillRect(40,16,12,8);g.fillStyle='#5a6a75';for(let x=41;x<52;x+=3)g.fillRect(x,17,1,6);
 g.fillStyle='#4a4f55';g.fillRect(14,20,20,4);g.fillStyle='#2a2f35';g.fillRect(14,22,20,2);g.fillStyle='#4a4f55';g.fillRect(30,18,4,8);
 g.fillStyle='#2a2f35';g.fillRect(92,18,24,4);g.fillStyle='#4a4f55';g.fillRect(92,16,24,2);g.fillStyle='#4a4f55';g.fillRect(112,18,4,6);
 g.strokeStyle='#14100b';g.lineWidth=2;g.beginPath();g.moveTo(110,16);g.lineTo(121,2);g.stroke();g.fillStyle='#5a6a75';g.fillRect(108,15,5,3);g.fillStyle='#e04545';g.fillRect(119,0,4,4);g.fillStyle='#ffb0a8';g.fillRect(120,1,2,2);
 g.fillStyle='#33200f';g.fillRect(12,22,10,6);g.fillStyle='#e04545';g.beginPath();g.arc(17,22,4,Math.PI,0);g.fill();g.fillStyle='#ff9a8a';g.fillRect(15,19,2,2);
 g.fillStyle='#33200f';g.fillRect(126,22,10,6);g.fillStyle='#e04545';g.beginPath();g.arc(131,22,4,Math.PI,0);g.fill();g.fillStyle='#ff9a8a';g.fillRect(129,19,2,2);
 g.fillStyle='#10161c';g.fillRect(56,38,36,24);g.fillStyle='#1c2733';for(let y=40;y<62;y+=4)g.fillRect(56,y,36,2);
 g.fillStyle='#05080c';g.fillRect(56,58,36,4);
 for(let y=36;y<62;y+=7){g.fillStyle=(y/7)%2?'#14100b':'#e8ac1e';g.fillRect(52,y,4,7);g.fillRect(92,y,4,7)}
 for(let x=52;x<96;x+=8){g.fillStyle=(x/8)%2?'#14100b':'#e8ac1e';g.fillRect(x,32,8,4)}
 g.fillStyle='#14100b';g.fillRect(60,20,28,13);g.strokeStyle='#a8840f';g.lineWidth=1;g.strokeRect(60,20,28,13);g.fillStyle='#FFD700';g.font='bold 10px monospace';g.textAlign='center';g.fillText('05',74,30);
 for(let wx of[24,108]){g.fillStyle='#14100b';g.fillRect(wx,40,12,10);g.fillStyle='#9adfff';g.fillRect(wx+2,42,8,6);g.fillStyle='#0a0d10';g.fillRect(wx+4,43,2,4)}
 g.fillStyle='#3a2413';g.fillRect(24,52,12,8);g.fillRect(108,52,12,8);g.fillStyle='#e8ac1e';g.fillRect(26,54,8,2);g.fillRect(110,54,8,2);
 return cv})();
const FACE={cols:{B:'#1C0908',C:'#EC9A60',D:'#FBC478',E:'#CC6E46',F:'#A05232',G:'#642E1C',H:'#7C4025',I:'#FBDA98',J:'#AB4A30',K:'#FB966E',L:'#FCAF8A',M:'#E57150'},rows:'................................/..............BBCCB............./.........BB.BDEFFEFFFB........../.......BBGCBBFFDDDFEHF........../.......BGDCGBGGBBGEEFHEB......../......CCDCEFCEBEGBICFEFDDB....../.....BFECFFEFBEEBIICDFEDFFB...../.....BCIEHFGFBGBBBIIFCDEEHBB..../...BDDIEBBGFGFGGBBIDFDEIEFHC..../...EGEFFGGGBFFGGHBIFFEDECCFFE.../...BECFBBBJKLLLKMMFEFFFEGHHFHB../...EFCFGBEKLLKKKKCEEEFEHFFFFBH../...EGCHFMKKKLKKKMDICEGFFGGHEHB../...GFGFFKKKLKKMMKCECGFFGFFGBFB../...BFGGMKKKKLKKMLGEIFHFGFHGBBB../....ECEKKKKKKLLJLKCFFGGFGGBHB.../....BGFKJFHFMKKHKKDHCBGGBFFB..../.....BGKJJJBBBELJGGGBBEGMFF...../.....BFJMLKKEJKKKBBJCCMJGFG...../......HKHLKJJJKKEJJEKMMEEFH...../......HKLFBEJKLLKJEEHBHEEGB...../.....LGLKKMKKKLLMEEKMMMKCGKB..../....BHKKLKKKKKKKKMEKKKKKCGGM..../....BHMKKKLKMMMMJJGMKKMCEBMM..../....BLHKKKKMLEHJHBGEKKCEEGGB..../.....LJMLKMLLKJHJJJMMCCEEGHB..../.....BLKKCJKEEFJHEEMMCEEEGM...../.....BMKKMLKEEHJHJJGECMEGGM...../......BEKMKGLLLLKMMEMJLGGB....../.......BMKKLLLKEKKKMMHKGG......./........FKEKMEEJJJEEEKGEB......./........FMGCEJEJJMJJEFFF......../.........FGJCJJCMFGGFGGB......../.........BBGFFEEMGFGFGB........./...........BFFEFGGFHB.........../.............BBBBBB.............'.split('/')};
const faceCv=(()=>{const cv=document.createElement('canvas');cv.width=32;cv.height=36;const g=cv.getContext('2d');FACE.rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){if(r[x]!=='.'){g.fillStyle=FACE.cols[r[x]];g.fillRect(x,y,1,1)}}});return cv})();
{let mf=document.querySelector('#markface');if(mf){let g=mf.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(faceCv,0,0)}let bfc=document.querySelector('#badgeface');if(bfc){let g=bfc.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(faceCv,0,0)}}
const FACE_CURSOR=(()=>{let cv=document.createElement('canvas');cv.width=48;cv.height=54;let g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(faceCv,0,0,48,54);return 'url('+cv.toDataURL()+') 24 27, pointer'})();
function unlockEffects(){if(!sound)return;try{audio??=musicContext??new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume().catch(()=>{})}catch{}}
function effectsLabel(){$('#sound').textContent='Effecten: '+(sound?'aan':'uit');$('#sound').setAttribute('aria-pressed',String(sound))}
function beep(freq=440,dur=.08,type='sine',vol=.025){if(!sound)return;try{unlockEffects();if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.5),audio.currentTime+dur);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur)}catch{}}
// ---- Roguelike run structure: 10 dieptes, permadeath, upgrade-keuze na elke golf ----
let raketMax=2;try{raketMax=Math.min(4,Math.max(2,parseInt(localStorage.getItem('starfall-raketmax')||'2')||2))}catch{}
// Preserve existing saves, including wins before level 4 rockets were obtainable.
if(wins>0)raketMax=4;
let raketAtStart=raketMax;
function unlockRocket(level){
 if(level<=raketMax)return false;
 raketMax=level;
 try{localStorage.setItem('starfall-raketmax',String(level))}catch{}
 return true;
}
const UPGRADES=[
 {id:'raket2',tag:'SPLITS',name:'Dubbele Bezorging',desc:'Vuurt 2 raketten tegelijk af',max:1,rarity:'uncommon',raket:2},
{id:'raket3',tag:'SPLITS',name:'Drievoudige Bezorging',desc:'Vuurt 3 raketten tegelijk af',max:1,rarity:'rare',raket:3},
{id:'raket4',tag:'SPLITS',name:'Vierdubbele Bezorging',desc:'Vuurt 4 raketten tegelijk af',max:1,rarity:'epic',raket:4},
 {id:'rate',tag:'TEMPO',name:'Vuur overklokken',desc:'Per keer 0,048 s korter tussen salvo’s',max:3,rarity:'common'},
 {id:'damage',tag:'SCHADE',name:'Versterkte lading',desc:'+5 schade per raket',max:3,rarity:'common'},
 {id:'pierce',tag:'FASE',name:'Fasekogels',desc:'Schoten doorboren +1 vijand',max:2,rarity:'common'},
 {id:'speed',tag:'MOTOR',name:'Ion-drijfwerk',desc:'+12% bewegingssnelheid',max:3,rarity:'common'},
 {id:'hull',tag:'HP',name:'Bubbeltjesplastic',desc:'+25 max HP en herstel 25 HP',max:2,rarity:'uncommon'},
{id:'karton',tag:'KARTON',name:'Extra laag karton',desc:`Tijdelijk schild voor ${KARTON_ARMOR} schade`,max:1,rarity:'common'},
 {id:'shield',tag:'SCHILD',name:'Deflectorschild',desc:'Blokkeert 1 treffer per golf',max:2,rarity:'common'},
 {id:'orb',tag:'DRONE',name:'Orbitale drone',desc:'+1 drone die automatisch vuurt',max:3,rarity:'common'},
 {id:'magnet',tag:'MAGNEET',name:'Tractorveld',desc:'Pickups van grotere afstand aantrekken',max:2,rarity:'common'},
 {id:'score',tag:'DATA',name:'Zwermdata',desc:'+600 score direct',max:99,rarity:'common'},
];
const upById=id=>UPGRADES.find(u=>u.id===id);
const BOB_UPGRADE_SAY='Selecteer een upgrade, Johan. Probeer het dit keer goed te doen.'; // <-- B.O.B.-tekst aanpassen
function upIcon(cv,u){const g=cv.getContext('2d');g.imageSmoothingEnabled=false;const Y='#FFD700',E='#e8ac1e',R='#e04545',W='#fff2c8',G='#5a6a6a',S='#2F4F4F',D='#1e1208';
 const P=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},T=(pts,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();g.fill()};
 if(u.raket){let cv=LAUNCH_CV[u.raket-1]||LAUNCH1_CV,s=Math.min(44/cv.width,44/cv.height);g.drawImage(cv,(48-cv.width*s)/2,(48-cv.height*s)/2,cv.width*s,cv.height*s);return}
 if(u.id==='rate'){P(20,4,9,12,Y);P(14,14,22,7,E);P(18,21,14,8,Y);P(22,29,12,5,E);P(23,34,6,10,R);return}
 if(u.id==='damage'){P(6,22,10,4,Y);P(32,22,10,4,Y);P(22,6,4,10,Y);P(22,32,4,10,Y);P(11,11,6,6,E);P(31,11,6,6,E);P(11,31,6,6,E);P(31,31,6,6,E);P(17,17,14,14,R);P(21,21,6,6,W);return}
 if(u.id==='pierce'){P(4,20,16,8,Y);T([[18,14],[30,24],[18,34]],Y);P(33,10,7,28,G);P(26,22,7,4,W);return}
 if(u.id==='speed'){for(let i=0;i<3;i++){let x=6+i*12;T([[x,10],[x+10,24],[x,38],[x+6,24]],i===0?Y:i===1?E:'#b8860b')}return}
 if(u.id==='hull'){P(8,8,32,32,'#7a4a20');P(11,11,26,26,'#965c32');P(12,12,4,4,Y);P(32,12,4,4,Y);P(12,32,4,4,Y);P(32,32,4,4,Y);P(20,20,8,8,E);return}
 if(u.id==='karton'){if(KARTON_ICOON.complete&&KARTON_ICOON.naturalWidth>0)g.drawImage(KARTON_ICOON,0,0,48,48);return}
 if(u.id==='shield'){g.strokeStyle='#7fd8e8';g.lineWidth=4;g.beginPath();g.arc(24,24,16,0,7);g.stroke();g.strokeStyle='#3aa8c8';g.lineWidth=2;g.beginPath();g.arc(24,24,11,0,7);g.stroke();P(19,13,7,4,W);return}
 if(u.id==='orb'){g.strokeStyle=S;g.lineWidth=2;g.beginPath();g.arc(24,24,15,0,7);g.stroke();P(20,20,8,8,Y);P(33,10,7,7,E);P(35,12,3,3,W);return}
 if(u.id==='magnet'){P(12,10,10,24,R);P(26,10,10,24,R);P(12,30,24,8,Y);P(12,10,10,6,W);P(26,10,10,6,W);return}
 if(u.id==='score'){P(12,12,24,24,S);P(16,16,16,16,G);P(22,22,4,4,Y);for(let i=0;i<4;i++){P(14+i*6,6,3,6,Y);P(14+i*6,36,3,6,Y);P(6,14+i*6,6,3,Y);P(36,14+i*6,6,3,Y)}return}}
const streams=()=>Math.min(4,mods.raket||1),fireInterval=()=>Math.max(.08,.3*(1-.16*(mods.rate||0))),shotDamage=()=>10+(mods.damage||0)*5,moveSpeed=()=>410*(1+.12*(mods.speed||0)),maxHull=()=>100+25*(mods.hull||0),magnetRange=()=>mods.magnet?90+70*mods.magnet:0;
function rebuildOrbs(){orbs=Array.from({length:mods.orb||0},(_,i)=>({a:i*Math.PI*2/Math.max(1,mods.orb),fire:i*.5}))}
function hud(){
 $('#score').textContent=String(score).padStart(6,'0');
 $('#wave').textContent=String(wave).padStart(2,'0')+(subwave>0?' · '+subwave+'/2':'');
 $('#lives').textContent=Math.max(0,Math.ceil(hull))+'/'+maxHull()+(shield>0?' ◈':'');
 $('#hpfill').style.width=clamp(hull/maxHull()*100,0,100)+'%';
 $('#armor').hidden=kartonHp<=0;
 $('#armorvalue').textContent=Math.ceil(kartonHp)+'/'+KARTON_ARMOR;
 $('#armorfill').style.width=clamp(kartonHp/KARTON_ARMOR*100,0,100)+'%';
 $('#power').textContent=String(Object.keys(mods).length).padStart(2,'0')
}
function loadout(){let el=$('#loadout');let pi=$('#pinfo');if(pi)pi.innerHTML='<div class="row"><i>KANON</i><em>LV'+streams()+'</em></div><div class="row"><i>DMG</i><em>'+shotDamage()+' / schot</em></div><div class="row"><i>TEMPO</i><em>'+fireInterval().toFixed(2)+'s</em></div>';el.innerHTML='<span class="r-common"><canvas class="mini" data-id="wpn" width="48" height="48"></canvas>BEZORGING LV'+streams()+'</span>'+Object.entries(mods).filter(([id,n])=>n>0&&id!=='score'&&id!=='stream'&&id!=='raket').map(([id,n])=>'<span class="r-'+upById(id).rarity+'"><canvas class="mini" data-id="'+id+'" width="48" height="48"></canvas>'+upById(id).tag+(n>1?' ×'+n:'')+'</span>').join('');
 el.querySelectorAll('.mini').forEach(cv=>{let id=cv.dataset.id;if(id==='wpn'){let g=cv.getContext('2d');g.imageSmoothingEnabled=false;let src=LAUNCH_CV[streams()-1]||LAUNCH1_CV,sc=Math.min(48/src.width,48/src.height);g.drawImage(src,(48-src.width*sc)/2,(48-src.height*sc)/2,src.width*sc,src.height*sc)}else upIcon(cv,upById(id))})}
function showMenu(){
 state='menu';cine=null;sbIntro=null;keys.clear();pointer=null;pressed=false;
 $('#upgrade').classList.add('hidden');
 $('#overlay').classList.remove('hidden');
 $('#eyebrow').textContent='Een eigenwijze roguelike ruimteshooter';
 $('#heading').innerHTML='U.P.S.<em>UNPAID PLANET SAVER</em>';
 $('#desc').textContent='Johan wilde alleen even zijn cadeau uit de bus halen. Nu vliegt hij met Mach 9 door de ruimte in een experimentele pakketbus. Geen training. Geen vluchtplan. Geen overwerkvergoeding.';
 $('#start').textContent='Nieuw spel';
 $('#cont').hidden=!hasMission;$('#intro').hidden=false;$('#settings').hidden=false;
 $('#settings-row').hidden=true;syncSetLabels();
 $('#new-mission').hidden=true;
 $('#back-menu').hidden=true;
 $('#mission-info').hidden=!hasMission;
 $('#mission-info').textContent=hasMission?'Run opgeslagen in deze sessie · Diepte '+wave+'/10 · Score '+score.toLocaleString('nl-NL'):'';
 record();if(musicEnabled)playMusic();
}
function overlay(mode){state=mode;syncMusic();$('#overlay').classList.remove('hidden');
 $('#cont').hidden=true;$('#intro').hidden=true;$('#settings').hidden=true;$('#settings-row').hidden=true;
 $('#new-mission').hidden=true;$('#back-menu').hidden=false;$('#mission-info').hidden=true;
 if(mode==='pause'){$('#eyebrow').textContent='Run gepauzeerd';$('#heading').innerHTML='PAUZE';$('#desc').textContent='Je voortgang blijft behouden.';$('#start').textContent='Hervat run'}
 else if(mode==='over'){hasMission=false;$('#eyebrow').textContent='Signaal verloren';$('#heading').innerHTML='RUN<em>BEËINDIGD</em>';$('#desc').textContent='Score: '+score.toLocaleString('nl-NL')+' · Diepte '+wave+'/10 bereikt. De zwerm wacht op je volgende run.';$('#start').textContent='Nieuwe run'}
 else if(mode==='won'){hasMission=false;$('#eyebrow').textContent='De kliek is verslagen';$('#heading').innerHTML='RUN<em>VOLTOOID</em>';$('#desc').textContent='Alle 10 dieptes overwonnen · Score: '+score.toLocaleString('nl-NL');$('#start').textContent='Nieuwe run'}record()}
function resumeMission(){state=sbIntro?'sbintro':'play';$('#overlay').classList.add('hidden');unlockEffects();syncMusic()}
function newMission(){hasMission=true;score=0;wave=1;hull=100;mods={};raketAtStart=raketMax;introduced={};monsterIntro=null;reinforce=0;subwave=0;l4phase=0;bhT=0;sayQ=null;dsort=null;l4u=0;l4head=null;bhS=null;sbIntro=null;sbMusicOn=false;introBelt=0;armed=true;orbs=[];shield=0;shieldMax=0;kartonHp=0;p={x:500,y:620};shots=[];enemyShots=[];enemies=[];drops=[];particles=[];fireTimer=0;invul=0;elapsed=0;spawnTimer=1;transition=0;pointer=null;pressed=false;keys.clear();state='play';$('#overlay').classList.add('hidden');$('#upgrade').classList.add('hidden');unlockEffects();nextWave();hud();loadout();syncMusic()}
function start(){if(state==='pause')resumeMission();else fadeToRun()}
function pause(){if(state==='cine'&&cine){cine.paused=!cine.paused;return}if(state==='play'||state==='sbintro'){pressed=false;keys.clear();overlay('pause')}else if(state==='pause')resumeMission()}
$('#start').onclick=start;$('#pause').onclick=pause;$('#menu').onclick=showMenu;$('#back-menu').onclick=showMenu;$('#new-mission').onclick=newMission;
function devJump(n){newMission();enemies=[];wave=n;nextWave();hud()}
function devBH(){newMission();wave=4;enemies=[];enemyShots=[];l4phase=4;l4u=1;bhT=.01;bhS=null;state='play';$('#overlay').classList.add('hidden');hud()}
function devFoe(k){newMission();enemies=[];reinforce=0;subwave=0;l4phase=0;bhT=0;sayQ=null;dsort=null;monsterIntro=null;introduced={};state='play';wave=k==='overwachter'?10:k==='voorganger'?5:1;
 if(k==='voorganger')spawnSorteerbaas();
 else if(k==='overwachter')enemies.push({x:500,y:-100,bx:500,by:176,r:69,type:'boss',hp:55+wave*12,max:55+wave*12,phase:0,shoot:1.8,elite:1});
 else if(k==='express')spawnDrones(6,1,0);
 else if(k==='retour')spawnDrones(6,0,1);
 else for(let i=0;i<8;i++)mk(180+i*92,150+(i%2)*80,k);
 checkMonsterIntro();hud()}
if(new URLSearchParams(location.search).has('dev')){$('#devrow').hidden=false;$('#devrow2').hidden=false;let dl=$('#devlvls');for(let n=1;n<=10;n++){let b=document.createElement('button');b.textContent=String(n).padStart(2,'0')+(n>5?' 🚧':'');b.onclick=()=>devJump(n);dl.appendChild(b)}
 let df=$('#devfoes');[['drone','POSTDUIF'],['express','EXPRESS'],['retour','RETOUR'],['swift','FLINKER'],['guard','VOOGD'],['voorganger','SORTEERBAAS'],['overwachter','OVERWACHTER']].forEach(([k,l])=>{let b=document.createElement('button');b.textContent=l;b.onclick=()=>devFoe(k);df.appendChild(b)})}
$('#sound').onclick=()=>{sound=!sound;try{localStorage.setItem('starfall-effects-v3',sound?'on':'off')}catch{}effectsLabel();if(sound){unlockEffects();beep(680,.13,'triangle',.07)}};effectsLabel();
window.addEventListener('keydown',e=>{if($('#hatse-guide').open)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(e.code))e.preventDefault();if(state==='cine'&&cine){if(e.code==='Escape'){keys.add('Escape');return}if((e.code==='Space'||e.code==='Enter')&&!e.repeat){cineNext();return}if(e.code==='KeyP'&&!e.repeat)cine.paused=!cine.paused;return}if(state==='levelcard'&&e.code==='Space'&&!e.repeat){cardT=0;return}if(state==='monsterintro'&&(e.code==='Space'||e.code==='Enter')&&!e.repeat){dismissMonster();return}if(state==='sbintro'){if(e.code==='Escape'&&!e.repeat){sbIntroEnd();return}if((e.code==='Space'||e.code==='Enter')&&!e.repeat){sbiNext();return}if(e.code==='KeyP'&&!e.repeat){pause();return}return}if(state==='raketunlock'){if(!e.repeat&&(e.code==='Space'||e.code==='Enter'||e.code==='Escape')){offerUpgrades();return}return}if(e.code==='Escape'&&!e.repeat){showMenu();return}if(e.code==='KeyP'&&!e.repeat)pause();if(sayQ&&state==='play'&&(e.code==='Space'||e.code==='Enter')&&!e.repeat){advSay();return}if(state==='upgrade'&&['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(e.code)){chooseUpgrade(Number(e.code.slice(-1))-1);return}keys.add(e.code);pointer=null});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();pressed=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();pressed=false;if(state==='play'||state==='sbintro')pause();else if(state==='cine'&&cine)cine.paused=true;else stopMusic()}});
function movePointer(e){const r=c.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H),ox=(r.width-W*s)/2,oy=(r.height-H*s)/2;pointer={x:clamp((e.clientX-r.left-ox)/s,30,W-30),y:clamp((e.clientY-r.top-oy)/s,50,H-32)}}
c.addEventListener('pointermove',e=>{let r=c.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H),ox=(r.width-W*s)/2,oy=(r.height-H*s)/2;hovPt={x:(e.clientX-r.left-ox)/s,y:(e.clientY-r.top-oy)/s};c.style.cursor=state==='monsterintro'&&hovPt.x>=380&&hovPt.x<=620&&hovPt.y>=606&&hovPt.y<=654?FACE_CURSOR:'default';if(e.pointerType==='mouse'||pressed)movePointer(e)});c.addEventListener('pointerdown',e=>{if(state==='cine'){cineNext();return}if(state==='monsterintro'){let r=c.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H),ox=(r.width-W*s)/2,oy=(r.height-H*s)/2,mx=(e.clientX-r.left-ox)/s,my=(e.clientY-r.top-oy)/s;if(mx>=380&&mx<=620&&my>=606&&my<=654)dismissMonster();return}if(state==='levelcard'){cardT=0;return}if(state==='sbintro'){sbiNext();return}if(state==='raketunlock'){offerUpgrades();return}if(state!=='play')return;if(sayQ){advSay();return}pressed=true;movePointer(e);c.setPointerCapture(e.pointerId)});c.addEventListener('pointerup',()=>pressed=false);c.addEventListener('pointercancel',()=>pressed=false);
// ---- Golf-generatie: willekeurige formaties per diepte ----
function mk(x,y,type,delay=0){let hp=type==='guard'?3+Math.floor(wave/5):type==='swift'?1+Math.floor(wave/6):type==='drone'?3+Math.floor(wave/6):1+Math.floor(wave/4);enemies.push({x,y:-rand(60,240),bx:clamp(x,60,W-60),by:clamp(y,90,330),r:type==='guard'?22:19,type,hp,max:hp,phase:rand(0,6.28),shoot:rand(1.6,5),dive:0,delay})}
function spawnDrones(n,fast=0,retour=0){
 if(retour)return retourGroup(n);
 let wedge=[[0,0],[-70,-56],[70,-56],[-140,-112],[0,-112],[140,-112],[-240,-170],[-80,-170],[80,-170],[240,-170]],leads=n%2?1:2;for(let i=0;i<n;i++){let e=enemies[enemies.push({x:0,y:0,bx:0,by:0,r:19,type:'drone',hp:fast?80:30,max:fast?80:30,phase:rand(0,6.28),shoot:rand(1.6,5),dive:0,delay:i*.09,fast,retour})-1],k=i-leads;
 if(n===10&&wedge[i]){e.bx=500+wedge[i][0];e.by=300+wedge[i][1]}
 else if(k<0){e.bx=500+(leads===2?(i?45:-45):0);e.by=300}
 else{let arm=k%2?1:-1,step=Math.floor(k/2)+1;e.bx=clamp(500+arm*(45+step*80),60,W-60);e.by=clamp(300-step*52,90,330)}
 if(fast){e.delay=i*.16;let sx=i%2?W+80+i*30:-80-i*30,sy=-100-i*36,dur=.75;e.x=sx;e.y=sy;e.entry=dur;e.evx=(e.bx-sx)/dur;e.evy=(e.by-sy)/dur;e.ec=['#7fd4ff','#ff9adf','#a0ffb0','#ffd97f','#c8a0ff','#ffb07f'][i%6]}
 else{let ang=rand(Math.PI*1.08,Math.PI*1.92),d=rand(430,580),dur=rand(.8,1.15);e.delay=i*.07;e.x=e.bx+Math.cos(ang)*d;e.y=Math.min(e.by+Math.sin(ang)*d,H*.45);e.entry=dur;e.evx=(e.bx-e.x)/dur;e.evy=(e.by-e.y)/dur;e.ec=['#8a9a9a','#aab8b8','#c8d4d4','#9aa8a8'][i%4];e.wind=1}}}
const RETOUR_SPIN=5;
function retourGroup(n,side=0){
 const entry=1,ringStart=elapsed+entry,radius=n===1?132:side?168:188;
 for(let i=0;i<n;i++){
  const ca=i/n*Math.PI*2-Math.PI/2,bx=500+side*245,by=315;
  const x=bx+Math.cos(ca)*radius,y=-260+Math.sin(ca)*radius;
  enemies.push({x,y,bx,by,r:19,type:'drone',hp:50,max:50,phase:rand(0,6.28),
   shoot:side?.5+i*.5:.4+i*.3,dive:0,delay:0,retour:1,ca,side,radius,ringStart,sway:n===1?90:side?35:245,
   cdir:side===1?-1:1,immune:RETOUR_SPIN,atk:0,entry,evx:0,evy:(by+260)/entry,ec:'#8ab8d8'})
 }
}
function spawnL4Express(){let cfg=[[-90,290,370,190],[-90,380,455,250],[W+90,290,630,190],[W+90,380,545,250]];cfg.forEach((c,i)=>{let dur=1;enemies.push({x:c[0],y:c[1],bx:c[2],by:c[3],r:19,type:'drone',hp:80,max:80,phase:rand(0,6.28),shoot:rand(4,6.5),dive:0,delay:i*.15,fast:1,entry:dur,evx:(c[2]-c[0])/dur,evy:(c[3]-c[1])/dur,ec:'#ffd97f'})})}
function genWave(){let pattern=['grid','vee','ring','scatter'][Math.floor(rand(0,4))],types=['drone','swift','guard'];
 if(pattern==='grid'){let rows=Math.min(4,2+Math.floor(wave/3)),cols=Math.min(10,5+Math.floor(wave/2));for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)mk(500+(col-(cols-1)/2)*82,145+row*68,row===0&&wave>1?'guard':(col+row)%3===0?'swift':'drone',(col+row*cols)*.07)}
 else if(pattern==='vee'){let n=5+Math.floor(wave*1.2);for(let i=0;i<n;i++){let arm=i%2?1:-1,step=Math.ceil(i/2);mk(500+arm*step*72,130+step*62,types[Math.floor(rand(0,wave>3?3:2))],i*.07)}}
 else if(pattern==='ring'){let n=6+wave,cx=rand(320,680),cy=rand(170,260);for(let i=0;i<n;i++){let a=i/n*Math.PI*2;mk(cx+Math.cos(a)*rand(120,190),cy+Math.sin(a)*rand(70,110),types[Math.floor(rand(0,wave>2?3:2))],i*.06)}}
 else{let n=6+wave*2;for(let i=0;i<n;i++)mk(rand(90,W-90),rand(110,320),types[Math.floor(rand(0,Math.min(3,1+wave/3)))],i*.06)}}
function nextWave(){elapsed=0;spawnTimer=1.1;shield=shieldMax;enemyShots=[];subwave=0;const boss=wave%5===0;
 banner=wave===MAX_WAVE?'WAARSCHUWING · OVERWACHTER':wave===5?'WAARSCHUWING · DE SORTEERBAAS':boss?'WAARSCHUWING · VOORGANGER':'DIEPTE '+String(wave).padStart(2,'0')+' / 10'+(wave>=6?' · UNDER CONSTRUCTION':'');
 transition=2;
 if(wave===5)spawnSorteerbaas();
 else if(boss)enemies.push({x:500,y:-100,bx:500,by:176,r:69,type:'boss',hp:55+wave*12,max:55+wave*12,phase:0,shoot:1.8,elite:wave===MAX_WAVE});
 else if(wave<=3){spawnDrones(10);if(wave>=2){reinforce=1;subwave=1}}
 else if(wave===4){l4phase=1;retourGroup(5,-1);retourGroup(5,1)}
 else genWave();
 checkMonsterIntro();
 beep(250,.3,'triangle',.04)}
const REROLL_COST=750;
let rerolled=false;
function upgradePool(){
 // wave is the completed level. The first level-5 reward still uses the early pool.
 return UPGRADES.filter(u=>{
  if(u.raket && ((mods.raket||1)!==u.raket-1 || u.raket>raketMax))return false;
  if(!u.raket && (mods[u.id]||0)>=u.max)return false;
  return wave>5 || u.rarity==='common' || u.rarity==='uncommon'
   || (u.raket && u.raket<=raketAtStart);
 });
}
function rollCards(pool,previous=[]){
 const cards=[];
 // Keep three choices even when fewer than three unseen upgrades remain.
 for(const source of [pool,previous.slice()]){
  while(cards.length<3&&source.length)cards.push(source.splice(Math.floor(rand(0,source.length)),1)[0])
 }
 return cards
}
function freshUpgrades(){return upgradePool().filter(u=>!choices.includes(u))}
function rerollUpgrades(){
 if(state!=='upgrade'||rerolled||score<REROLL_COST)return;
 const fresh=freshUpgrades();
 if(!fresh.length)return;
 rerolled=true;
 choices=rollCards(fresh,choices);
 score-=REROLL_COST;
 hud();renderUpgradeCards();beep(640,.14,'triangle',.035)
}
$('#reroll').onclick=rerollUpgrades;
function offerUpgrades(){
 rerolled=false;choices=rollCards(upgradePool());
 if(!choices.length){wave++;nextWave();return}
 state='upgrade';pressed=false;keys.clear();
 $('#up-eyebrow').textContent='Diepte '+wave+' voltooid';
 let bf=$('#bobface');if(bf){let g=bf.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(portraits['Boordcomputer'],0,0,bf.width,bf.height)}
 let bs=$('#bob-say');clearInterval(bobTimer);bs.textContent='';let ci=0;bobTimer=setInterval(()=>{ci++;bs.textContent=BOB_UPGRADE_SAY.slice(0,ci);if(ci>=BOB_UPGRADE_SAY.length)clearInterval(bobTimer)},26);
 renderUpgradeCards();
 $('#upgrade').classList.remove('hidden');syncMusic()
}
function renderUpgradeCards(){
 const btn=$('#reroll'),available=freshUpgrades().length>0;
 btn.disabled=rerolled||!available||score<REROLL_COST;
 btn.textContent=rerolled?'Al opnieuw gerold':!available?'Geen andere upgrades':`Opnieuw rollen · ${REROLL_COST} punten`;
 $('#reroll-score').textContent=`Score: ${score}`;
 let box=$('#cards');box.innerHTML='';
 choices.forEach((u,i)=>{let b=document.createElement('button');b.className='card r-'+(u.rarity||'common');let lvl=mods[u.id]||0;b.innerHTML='<div class="idx">'+(i+1)+'</div><canvas class="upicon" width="48" height="48"></canvas><div class="tag2">'+u.tag+(lvl?' · LV '+lvl:'')+' · '+(u.rarity||'common').toUpperCase()+'</div><b>'+u.name+'</b><p>'+u.desc+'</p>';upIcon(b.querySelector('.upicon'),u);b.onclick=()=>chooseUpgrade(i);box.appendChild(b)});
}
function chooseUpgrade(i){let u=choices[i];if(!u)return;clearInterval(bobTimer);if(u.raket)mods.raket=u.raket;else mods[u.id]=(mods[u.id]||0)+1;
 if(u.id==='hull')hull=Math.min(maxHull(),hull+25);
 if(u.id==='karton')kartonHp=KARTON_ARMOR;
 if(u.id==='shield')shieldMax=mods.shield;
 if(u.id==='orb')rebuildOrbs();
 if(u.id==='score')score+=600;
 $('#upgrade').classList.add('hidden');state='play';wave++;beep(520,.14,'triangle',.06);beep(780,.18,'sine',.05);nextWave();hud();loadout();syncMusic()}
function burst(x,y,color,n=18){for(let i=0;i<n;i++){let a=rand(0,Math.PI*2),v=rand(30,220);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.18,.65),max:.65,color,size:rand(1,4)})}}
function retourBurst(x,y){
 burst(x,y,'#61fff1',7);
 particles.push({x,y:y+20,vx:0,vy:-40,life:.85,max:.85,vortex:true})
}
function drawRetourVortex(a){
 const t=1-a.life/a.max,spin=t*Math.PI*5,fade=Math.min(1,t*9,(1-t)*4);
 ctx.save();ctx.translate(a.x,a.y);ctx.globalAlpha=fade;
 ctx.imageSmoothingEnabled=false;ctx.lineCap='round';
 // Decorative parcels only: no collision or pickup logic.
 function parcels(front){
  if(!pkgRdy(PKG_IMG))return;
  for(let i=0;i<3;i++){
   const angle=spin+i*Math.PI*2/3,h=.15+i*.22+t*.4;
   if((Math.sin(angle)>0)!==front)continue;
   const size=front?16:12;
   ctx.save();ctx.translate(Math.cos(angle)*(6+26*h),-54*h+Math.sin(angle)*6);
   ctx.rotate(angle*1.5);ctx.drawImage(PKG_IMG,-size/2,-size/2,size,size);ctx.restore()
  }
 }
 parcels(false);
 for(let i=0;i<6;i++){
  const r=6+i*5,start=spin-i*1.25;
  ctx.strokeStyle=i%2?'#a7fff1':'#00c9cc';ctx.lineWidth=i%2?1.5:2.5;
  ctx.beginPath();ctx.ellipse(0,-i*10,r,r*.24,-.12,start,start+4.6);ctx.stroke()
 }
 parcels(true);ctx.restore()
}
const GUST_RANGE=130,GUST_FOLD=.24,GUST_DURATION=.3;
function expressBurst(e){
 const {x,y}=e;
 enemyShots.push({kind:'gust',x,y,ox:x,oy:y,angle:Math.atan2(p.y-y,p.x-x),t:-GUST_FOLD,r:16,dmg:5,bird:e})
}
function updateGust(b,dt){
 b.t+=dt;
 if(b.t<0)return;
 const distance=GUST_RANGE*Math.min(1,b.t/GUST_DURATION);
 b.x=b.ox+Math.cos(b.angle)*distance;b.y=b.oy+Math.sin(b.angle)*distance;
 // Only the released feather cluster hits, not the collapse or trailing air.
 const dx=Math.max(0,Math.abs(b.x-p.x)-24),dy=Math.max(0,Math.abs(b.y-p.y)-62);
 if(dx*dx+dy*dy<=b.r*b.r){
  b.dead=true;hitPlayer(b.dmg)
 }else if(b.t>=GUST_DURATION)b.dead=true;
 if(b.dead)burst(b.x,b.y,'#bceaff',6)
}
function drawGust(b){
 const fold=Math.min(1,1+b.t/GUST_FOLD),pull=fold*fold*(3-2*fold);
 const trail=clamp(b.t/.12,0,1);
 ctx.save();ctx.translate(b.x,b.y);
 if(fold<1){
  ctx.save();ctx.globalAlpha*=Math.min(1,(1-fold)*3);
  ctx.translate(0,6*Math.sin(fold*Math.PI));ctx.rotate(.28*pull);
  ctx.scale(1-.78*pull*pull,1-.92*pull);
  pigeon(b.bird,pull);ctx.restore()
 }
 ctx.lineCap='round';ctx.lineWidth=2;ctx.imageSmoothingEnabled=false;
 ctx.globalAlpha*=Math.min(1,fold*2);
 // Curl inward with the wings, then stretch out behind the feathers.
 ctx.save();ctx.rotate(b.angle);ctx.lineWidth=1.5;
 ctx.globalAlpha*=Math.min(1,(GUST_DURATION-b.t)/.08);
 for(let i=0;i<3;i++){
  const phase=i*Math.PI*2/3+b.t*18,r=31-19*pull+9*trail;
  const x=Math.cos(phase)*r,y=Math.sin(phase)*r;
  ctx.strokeStyle=i===1?'#f1fcffbd':'#8cdeff9c';
  ctx.beginPath();ctx.moveTo(x,y);
  ctx.bezierCurveTo(x+y*.8-18*trail,y-x*.8,x*.4+y-48*trail,y*.4-x,
   y-72*trail,-x*(1-trail)+y*.5*trail);
  ctx.stroke()
 }
 ctx.restore();
 for(let i=0;i<5;i++){
  const a=i*2*Math.PI/5+b.t*15,side=i%2?1:-1;
  const x=Math.cos(a)*(5+5*trail),y=Math.sin(a)*(7+8*trail);
  // Start at the wing hinges and converge into the moving gust.
  ctx.save();ctx.translate(side*22*(1-pull),(i*3-2)*(1-pull));
  ctx.rotate(b.angle*pull);
  if(trail>0){
   ctx.strokeStyle=i%2?'#bceaff':'#ffffffaa';
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-20*trail,y*1.4,x-(40+i*4)*trail,y*.6);ctx.stroke()
  }
  ctx.translate(x*pull,y*pull);ctx.rotate(a*.5*pull);
  ctx.drawImage(METAL_FEATHER,-8,-4,16,8);ctx.restore()
 }
 ctx.restore()
}
function pigeonBurst(x,y){
 burst(x,y,'#ffbf36',10);
 const start=rand(0,Math.PI*2);
 for(let i=0;i<6;i++){
  const angle=start+i*Math.PI/3+rand(-.22,.22),speed=rand(90,155),life=rand(.46,.72);
  particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-30,
   life,max:life,metal:true,angle,spin:rand(6,13)*(i%2?1:-1)})
 }
}
function shotSfx(){try{unlockEffects();if(!audio)return;let lv=streams(),t=audio.currentTime;
 let b1=audio.createBuffer(1,audio.sampleRate*.07,audio.sampleRate),d1=b1.getChannelData(0);for(let i=0;i<d1.length;i++)d1[i]=(Math.random()*2-1)*Math.pow(1-i/d1.length,2);
 let s1=audio.createBufferSource(),f1=audio.createBiquadFilter(),g1=audio.createGain();f1.type='lowpass';f1.frequency.value=1400;g1.gain.value=.11;s1.buffer=b1;s1.connect(f1);f1.connect(g1);g1.connect(audio.destination);s1.start();
 let len=.32+.05*lv,buf=audio.createBuffer(1,audio.sampleRate*len,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,1.3);
 let src=audio.createBufferSource(),f=audio.createBiquadFilter(),gn=audio.createGain();f.type='lowpass';f.frequency.setValueAtTime(2700,t+.02);f.frequency.exponentialRampToValueAtTime(450,t+len*.9);f.Q.value=.6;gn.gain.value=.11;src.buffer=buf;src.connect(f);f.connect(gn);gn.connect(audio.destination);src.start();
 beep(95,.13+.02*lv,'sine',.06);beep(190,.045,'triangle',.03);if(lv>1)beep(60,.16,'triangle',.05)}catch{}}
function playerFire(){let n=streams();for(let i=0;i<n;i++){let a=(i-(n-1)/2)*.16;shots.push({x:p.x+(i-(n-1)/2)*10,y:p.y-36,vx:Math.sin(a)*660,vy:-Math.cos(a)*660,dmg:shotDamage(),pierce:mods.pierce||0})}shotSfx();fireTimer=fireInterval()}
function enemyFire(e){
 if(e.type==='drone'&&!e.fast&&!e.retour)pigeonSound('mail');
 if(e.retour){e.atk=((e.atk||0)+1)%2;if(e.atk){e.spin=.7;e.satk=1;pigeonSound('heavy',1.2)}else{let a=Math.atan2(p.y-e.y,p.x-e.x);enemyShots.push({x:e.x,y:e.y+12,vx:Math.cos(a)*400,vy:Math.sin(a)*400,r:9,kind:'boom',dmg:15,t:0,ox:e.x,oy:e.y,rot:rand(0,6)});pigeonSound('mail',.8)}return}if(e.fast){e.burst=3;e.burstT=0;return}let a=Math.atan2(p.y-e.y,p.x-e.x),spd=155+wave*15+(e.fast?40:0)+(e.type==='drone'?80:0);for(let ang of e.type==='boss'?(e.elite?[-.75,-.45,-.15,.15,.45,.75]:[-.6,-.3,0,.3,.6]):[0]){enemyShots.push({x:e.x,y:e.y+12,vx:Math.cos(a+ang)*spd,vy:Math.sin(a+ang)*spd,r:e.type==='boss'?7:e.type==='drone'?8:5,kind:e.type==='drone'?'pkg':'orb',dmg:e.type==='drone'?20:12})}}
function sbShot(e,a,spd){enemyShots.push({x:e.x,y:e.y+44,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,r:8,kind:'sbpkg',dmg:SORT_CFG.pkgDmg,rot:rand(0,6)});beep(340,.07,'square',.025)}
function sbUpdate(e,dt){
 let f=e.hp/e.max;
 if(e.bstate==='enter'){e.x+=(500-e.x)*Math.min(1,dt*2);e.y+=(230-e.y)*Math.min(1,dt*2);e.wy+=24*dt;e.wrot+=dt*1.4;
  if(!e.introed){e.introed=1;sayQ=null;startSbIntro()}
  if(!sbIntro){e.bstate='fight';e.immune=0;e.reinfT=20;spawnDrones(2,1,0);checkMonsterIntro();try{if(musicGain)musicGain.gain.linearRampToValueAtTime(.65,musicContext.currentTime+1.5)}catch{}}
  e.face=0;return}
 if(f<=.7&&!e.ph2){e.ph2=1;e.bphase=2;say([['B.O.B.','Hij heeft versterking aangevraagd.','Blijkbaar kan dat hier wel.']]);checkMonsterIntro();for(let i=0;i<10;i++)particles.push({x:e.x+rand(-80,80),y:e.y+rand(-40,40),vx:rand(-30,30),vy:rand(-60,-20),life:rand(.6,1.4),max:1.4,color:'#8a8a8a',size:3});beep(90,.4,'sawtooth',.04)}
 if(f<=.3&&!e.ph3){e.ph3=1;e.bphase=3;e.shp=e.shmax=SORT_CFG.shp;say([['B.O.B.','Johan, zijn machine wordt momenteel bij elkaar','gehouden door één tie-wrap en een positieve instelling.'],['B.O.B.','En hij heeft een energieschild omgelegd.','Vijftig punten. Dat moet je er eerst afschieten.']]);for(let i=0;i<4;i++)particles.push({x:e.x+rand(-70,70),y:e.y+rand(-30,30),vx:rand(-110,110),vy:rand(-60,30),life:rand(1,2),max:2,color:'#e8e0d0',size:2,feather:1});beep(70,.5,'sawtooth',.05)}
 let mspd=.5*(e.bphase>=2?1.25:1),tx=500+Math.sin(elapsed*mspd)*330,ty=230+Math.sin(elapsed*1.6)*16;
 if(e.special==='dash'&&e.dash>0){e.dash-=dt;e.x=clamp(e.x+e.dvx*dt,80,W-80);e.dropT-=dt;if(e.dropT<=0){e.dropT=.14;enemyShots.push({x:e.x,y:e.y+50,vx:rand(-20,20),vy:200,r:12,kind:'sbheavy',dmg:SORT_CFG.heavyDmg,rot:rand(0,6)})}
  if(e.dash<=0){e.special=0;e.dashCd=rand(6,8);e.dash=0}}
 else{e.x+=(tx-e.x)*Math.min(1,dt*2.4);e.y+=(ty-e.y)*Math.min(1,dt*2.4);e.tilt=clamp((tx-e.x)*.0011,-.22,.22)}
 if(e.bphase>=2&&Math.random()<dt*(e.bphase===3?11:5))particles.push({x:e.x+rand(-90,90),y:e.y+rand(-50,30),vx:rand(-16,16),vy:rand(-50,-18),life:rand(.5,1.2),max:1.2,color:e.bphase===3&&Math.random()<.4?'#ffd97f':'#7a7a7a',size:2+Math.random()*2});
 e.painT=Math.max(0,(e.painT||0)-dt);e.painCd=Math.max(0,(e.painCd||0)-dt);e.belt=Math.max(0,(e.belt||0)-dt);e.warn=Math.max(0,(e.warn||0)-dt);
 if(e.special==='salvo'){if(e.windup>0){e.windup-=dt;e.belt=1;if(e.windup<=0){e.salvo=5;e.salvoT=0;e.salvoA=Math.atan2(p.y-e.y,p.x-e.x)}}else{e.salvoT-=dt;if(e.salvoT<=0){e.salvoT=.18;e.salvo--;enemyShots.push({x:e.x,y:e.y+46,vx:Math.cos(e.salvoA)*350,vy:Math.sin(e.salvoA)*350,r:8,kind:'sbpkg',dmg:SORT_CFG.pkgDmg,rot:rand(0,6)});beep(300,.08,'square',.03);if(e.salvo<=0){e.special=0;e.salvoCd=6;e.belt=0}}}}
 else if(e.special==='fan'){e.fanT-=dt;if(e.fanT<=0){for(let i=0;i<7;i++){let a=Math.PI/2+(i-3)*(Math.PI*2/3)/6+e.fanOff;enemyShots.push({x:e.x,y:e.y+46,vx:Math.cos(a)*235,vy:Math.sin(a)*235,r:8,kind:'sbpkg',dmg:SORT_CFG.pkgDmg,rot:rand(0,6)})}beep(240,.14,'square',.04);e.fanOff+=.17;e.fanN--;e.fanT=.9;if(e.fanN<=0){e.special=0;e.fanCd=5}}}
 else if(e.special==='dash'&&e.warn<=0&&!e.dash){e.dash=.42;e.dvx=(p.x>e.x?1:-1)*640;e.dropT=0;beep(160,.3,'sawtooth',.04)}
 e.atk1-=dt;if(e.atk1<=0){e.atk1=1.5;sbShot(e,Math.atan2(p.y-e.y,p.x-e.x),300);e.belt=.4}
 e.atk2-=dt;if(e.atk2<=0){e.atk2=5;let a=Math.atan2(p.y-e.y,p.x-e.x);for(let i=-1;i<=1;i++)sbShot(e,a+i*.436,265);e.belt=.5}
 e.reinfT-=dt;if(e.reinfT<=0){e.reinfT=20;let sp=(f,rt,bx)=>{spawnDrones(1,f?1:0,rt?1:0);let d=enemies[enemies.length-1];d.bx=bx;if(d.entry>0)d.evx=(bx-d.x)/d.entry};sp(0,0,380);sp(1,0,500);sp(0,1,620);checkMonsterIntro()}
 if(e.bphase>=2){e.salvoCd-=dt;if(e.salvoCd<=0&&!e.special){e.special='salvo';e.windup=.8;e.warn=.8;e.belt=.8;beep(120,.5,'sawtooth',.03)}}
 if(e.bphase>=3){e.fanCd-=dt;if(e.fanCd<=0&&!e.special){e.special='fan';e.fanN=2;e.fanT=0;e.fanOff=0}
  e.dashCd-=dt;if(e.dashCd<=0&&!e.special){e.special='dash';e.warn=.6;beep(500,.2,'triangle',.04)}}
 e.face=e.painT>0?2:f<.3?3:(e.warn>0||e.windup>0||e.atk1<.45||e.atk2<.45)?1:0}
function debris(x,y){let cols=['#a8622a','#8a5a30','#e8e0d0','#f5f0e6','#5a3418','#7a4520'];for(let i=0;i<22;i++)particles.push({x,y,vx:rand(-180,180),vy:rand(-200,70),life:rand(.4,.85),max:.85,color:cols[i%6],size:rand(2,5),streak:0});beep(70,.3,'square',.05)}
function hitPlayer(dmg=10){if(invul>0)return;if(shield>0){shield--;invul=1.2;shake=6;burst(p.x,p.y,'#FFD700',26);beep(300,.2,'square',.05);hud();return}if(kartonHp>0){let k=Math.min(kartonHp,dmg);kartonHp-=k;dmg-=k;if(kartonHp<=0){delete mods.karton;loadout();burst(p.x,p.y,'#c89669',20);beep(150,.25,'triangle',.04)}}hull-=dmg;invul=2.2;shake=9;burst(p.x,p.y,'#ff6e8a',35);beep(95,.25,'sawtooth',.045);hud();if(hull<=0){high=Math.max(high,score);try{localStorage.setItem('starfall-highscore',high)}catch{}overlay('over')}}
function update(dt){clock+=dt;const mt=wantedTrack();if(mt!==musicTrack)switchMusic(mt);for(let s of stars){s.y+=s.s*travelSpeed()*dt;if(s.y>H){s.y=0;s.x=rand(0,W)}}
 for(let a of particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt;if(a.feather)a.x+=Math.sin(a.life*7)*42*dt;
  if(a.metal){a.angle+=a.spin*dt;a.vy+=230*dt;a.vx*=1-1.6*dt}
 }particles=particles.filter(a=>a.life>0);
 if(state==='cine'){updateCine(dt);return}
 if(state==='levelcard'){cardT-=dt;if(cardT<=0)newMission();return}
 if(state==='monsterintro'){monsterIntro.t+=dt;return}
 if(state==='menu'){mmT-=dt;if(mmT<=0){mmT=rand(1,2.4);let kinds=['face','bus','boss','drone','drone','drone','p3000','retour','guard','swift'];for(let n=Math.random()<.3?2:1;n>0;n--)mmets.push({kind:kinds[Math.floor(rand(0,kinds.length))],x:rand(80,W-80),y:-70-n*90,vx:rand(-120,120),vy:rand(180,300),rot:rand(0,6),rs:rand(-1.4,1.4)})}
  for(let m of mmets){m.x+=m.vx*dt;m.y+=m.vy*dt;m.rot+=m.rs*dt}
  mmets=mmets.filter(m=>m.y<H+100&&m.x>-110&&m.x<W+110);return}
 if(state==='sbintro'){updateSbIntro(dt);return}
 if(state!=='play')return;elapsed+=dt;pigeonCooldown=Math.max(0,pigeonCooldown-dt);transition=Math.max(0,transition-dt);invul=Math.max(0,invul-dt);fireTimer-=dt;shake=Math.max(0,shake-dt*30);
 if(wave===4){
  for(let s of L4S){s.y+=L4SPD[s.z]*dt;if(s.y>H+2){s.y=-2;s.x=rand(0,W)}}
  for(let a of L4AST){a.y+=a.sp*dt;a.rot+=a.rs*dt;if(a.y>H+24)a.y=-24}
  for(let d of L4DUST){d.y+=d.sp*dt;if(d.y>H+60){d.y=-80;d.x=rand(0,W)}}
  l4u+=(clamp((l4phase-1)/3,0,1)-l4u)*Math.min(1,dt*.5);
  if(!l4head)l4head={mode:'wait',wait:rand(2,6)};
  if(l4head.mode==='wait'){l4head.wait-=dt;if(l4head.wait<=0){let L=Math.random()<.5,x0=L?rand(50,220):rand(780,950),dx=(L?1:-1)*rand(320,600),dur=rand(1.55,2.15),v=Math.hypot(dx/dur,868/dur);l4head={mode:'fly',t:0,dur,x0,dx,ux:dx/dur/v,uy:868/dur/v}}}
  else{l4head.t+=dt;if(l4head.t>=l4head.dur)l4head={mode:'wait',wait:rand(8,18)}}}
 if(bhT>0){bhT+=dt;if(!bhS)bhS={x:p.x,y:p.y};
  let mv=sstep(0,2.5,bhT);bhX=740+(500-740)*mv;bhY=184+(380-184)*mv;bhR=24+46*mv+(bhT>2.65?sstep(2.65,3.93,bhT)*640:0);
  enemyShots=[];shots=[];if(Math.random()<dt*46){let a=rand(0,6.28),d=rand(160,340)+bhR;particles.push({x:bhX+Math.cos(a)*d,y:bhY+Math.sin(a)*d,vx:-Math.cos(a)*d*1.7-Math.sin(a)*140,vy:-Math.sin(a)*d*1.7+Math.cos(a)*140,life:.55,max:.55,color:Math.random()<.7?'#ffe9c8':'#e8ac1e',size:2,streak:1,glow:1})}if(bhT>4.2){bhT=0;bhS=null;l4phase=0;offerUpgrades()}return}
 if(dsort){dsort.t+=dt;
  if(dsort.t<2.6){if(Math.random()<dt*18)particles.push({x:dsort.x+rand(-100,100),y:dsort.y+rand(-60,40),vx:rand(-20,20),vy:rand(-55,-15),life:rand(.5,1.1),max:1.1,color:Math.random()<.3?'#ffd97f':'#7a7a7a',size:2.5});
   if(dsort.t>.9&&!dsort.e1){dsort.e1=1;burst(dsort.x-80,dsort.y+30,'#ff9a4d',16);beep(70,.3,'sawtooth',.05)}
   if(dsort.t>1.7&&!dsort.e2){dsort.e2=1;burst(dsort.x+80,dsort.y+30,'#ff9a4d',16);beep(60,.3,'sawtooth',.05)}
   if(dsort.t>2.2&&!dsort.e3){dsort.e3=1;debris(dsort.x,dsort.y);dsort.drv={x:dsort.x,y:dsort.y-10,rot:0};for(let i=0;i<3;i++)particles.push({x:dsort.x+rand(-60,60),y:dsort.y,vx:rand(-120,120),vy:rand(-80,20),life:rand(1,2),max:2,color:'#e8e0d0',size:2,feather:1})}}
  if(dsort.drv){dsort.drv.y-=30*dt;dsort.drv.x+=22*dt;dsort.drv.rot+=dt*.5}
  if(dsort.t>3&&!dsort.said){dsort.said=1;say([['B.O.B.','Goed nieuws, Johan. De storing is verholpen.'],['B.O.B.','De oorzaak is inmiddels ook verdwenen.']])}
  if(dsort.said&&!sayQ){dsort.vt=(dsort.vt||0)+dt;if(dsort.vt>2.8){dsort=null;if(unlockRocket(3)){state='raketunlock';syncMusic()}else offerUpgrades()}}}
 if(sayQ){sayQ.t+=dt;if(sayQ.t>2.6){sayQ.t=0;sayQ.i++;if(sayQ.i>=sayQ.lines.length)sayQ=null}}
 let spd=moveSpeed(),dx=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0),dy=(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0),ox=p.x,oy=p.y;if(dx||dy){let mag=Math.hypot(dx,dy);p.x+=dx/mag*spd*dt;p.y+=dy/mag*spd*dt}else if(pointer){p.x+=(pointer.x-p.x)*Math.min(1,dt*13);p.y+=(pointer.y-p.y)*Math.min(1,dt*13)}p.x=clamp(p.x,28,W-28);p.y=clamp(p.y,50,H-32);
 let pvx=(p.x-ox)/dt,pvy=(p.y-oy)/dt,ps=Math.hypot(pvx,pvy);for(let s of stars){let d=(s.s/85);s.x-=pvx*dt*.05*d;s.y-=pvy*dt*.06*d;if(s.x<-4)s.x+=W+8;if(s.x>W+4)s.x-=W+8;if(s.y<-4)s.y+=H+8;if(s.y>H+4)s.y-=H+8}if(ps>60&&Math.random()<.55){let yel=Math.random()<.22;particles.push({x:p.x+rand(-18,18),y:p.y+rand(-70,45),vx:-pvx*1.05+rand(-25,25),vy:-pvy*1.05+rand(-25,25),life:yel?rand(.45,.9):rand(.15,.35),max:yel?.9:.35,color:yel?'#FFD700':'#5a7a7a',size:1,streak:1,glow:yel?1:0})}
 if((pressed||keys.has('Space'))&&fireTimer<=0&&!sayQ)playerFire();
 for(let o of orbs){o.a+=2.2*dt;o.x=p.x+Math.cos(o.a)*52;o.y=p.y+Math.sin(o.a)*38;o.fire-=dt;if(o.fire<=0){o.fire=1.1;shots.push({x:o.x,y:o.y,vx:0,vy:-560,dmg:1,pierce:0})}}
 for(let e of enemies){if(e.delay>0){e.delay-=dt;continue}if(e.entry>0){e.entry-=dt;e.x+=e.evx*dt;e.y+=e.evy*dt;for(let k=0;k<2;k++)particles.push({x:e.x+rand(-8,8),y:e.y+rand(-8,8),vx:-e.evx*.25+rand(-25,25),vy:-e.evy*.25+rand(-25,25),life:rand(.25,.5),max:.5,color:e.ec,size:e.wind?2:1,streak:1,glow:e.wind?0:1});if(e.sb){e.wy+=24*dt;e.wrot+=dt*1.4;e.eo=clamp((4.4-e.entry)/1.5,0,1);if(e.eo>=1)e.y+=(230-e.y)*Math.min(1,dt*1.5);if(!e.introed){e.introed=1;sayQ=null;startSbIntro()}}continue}if(e.sb){sbUpdate(e,dt);if(Math.abs(e.x-p.x)<e.r+26&&Math.abs(e.y-p.y)<e.r+44)hitPlayer(SORT_CFG.contact);continue}if(e.burst>0){e.burstT-=dt;if(e.burstT<=0){e.burst--;e.burstT=.34;pigeonSound('mail');let a=Math.atan2(p.y-e.y,p.x-e.x);enemyShots.push({x:e.x,y:e.y+12,vx:Math.cos(a)*470,vy:Math.sin(a)*470,r:7,kind:'bbp',dmg:5,rot:rand(0,6)})}}if(e.immune>0)e.immune-=dt;if(e.spin>0){e.spin-=dt;if(e.satk&&e.spin<.35){e.satk=0;let a=Math.atan2(p.y-e.y,p.x-e.x);for(let i=0;i<4;i++){let aa=a+i*Math.PI/2;enemyShots.push({x:e.x,y:e.y,vx:Math.cos(aa)*320,vy:Math.sin(aa)*320,r:8,kind:'sort',dmg:10,rot:rand(0,6)})}pigeonSound('mail',1.16)}}if(e.fast&&!e.retour&&!(e.coll>0)){if(e.dashT===undefined)e.dashT=rand(3,5);if(e.dcharge>0){e.dcharge-=dt;if(Math.random()<dt*24)particles.push({x:e.x+rand(-24,24),y:e.y+rand(-20,10),vx:rand(-12,12),vy:-rand(20,50),life:.35,max:.35,color:'#e8f4ff',size:2,streak:1,glow:1});if(e.dcharge<=0){e.dash=.36;let a=Math.atan2(p.y-e.y,p.x-e.x)+rand(-.25,.25);e.dvx=Math.cos(a)*680;e.dvy=Math.sin(a)*680;beep(520,.14,'sawtooth',.035)}}else if(e.dash>0)e.dash-=dt;else{e.dashT-=dt;if(e.dashT<=0){e.dashT=rand(5,8);e.dcharge=2;beep(240,.5,'sine',.03)}}}let charging=e.charge>0;
 if(e.type==='drone'&&!charging){
  const speed=wingSpeed(e);
  if(e.fast&&e.dash>0)e.wingBoost=(e.wingBoost||0)+dt*.75;
  const t=elapsed*speed+(e.wingBoost||0);
  const {left,right,thrust}=wingBeat(t,e.phase);
  if(sound&&!pigeonCooldown&&e.x>0&&e.x<W&&e.y>40&&e.y<H&&thrust>.35&&
     left>=0&&wingBeat(t-dt*speed,e.phase).left<0)pigeonSound(e.retour?'retourCoo':'coo',e.fast?.84:1);
  // Uneven downstrokes push the bird off course; formation steering pulls it back.
  if(!e.retour&&!(e.dash>0)){
   e.x+=dt*((left-right)*26+clamp(e.bx-e.x,-60,60)*.35*thrust);
   e.y-=dt*thrust*(e.fast?65:47);
  }
 }
 if(e.type==='drone'&&!e.fast&&!e.retour&&e.y>60){if(e.spc===undefined)e.spc=rand(6,10);
  if(charging){e.charge-=dt;if(Math.random()<dt*20)particles.push({x:e.x+rand(-26,26),y:e.y+rand(-22,2),vx:rand(-14,14),vy:-rand(30,60),life:.5,max:.5,color:'#8a8a8a',size:3,streak:0});
   if(e.charge<=0){let a=Math.atan2(p.y-e.y,p.x-e.x);enemyShots.push({x:e.x,y:e.y+14,vx:Math.cos(a)*175,vy:Math.sin(a)*175,r:20,kind:'heavy',dmg:30,rot:rand(0,6),boom:rand(0,1)<.33?rand(.7,1.2):-1});e.y-=46;e.spc=rand(11,17);pigeonSound('heavy');for(let i=0;i<6;i++)particles.push({x:e.x+rand(-22,22),y:e.y+rand(-8,12),vx:rand(-18,18),vy:rand(30,65),life:rand(2,3.5),max:3.5,color:'#FFD700',size:0,feather:1})}}
  else{e.spc-=dt;if(e.spc<=0){e.charge=2;beep(85,.5,'square',.03)}}}
 let targetX=e.bx+Math.sin(elapsed*.95+e.phase*.3)*(e.type==='boss'?190:e.type==='drone'?75:55)+(e.type==='drone'?Math.sin(elapsed*3.2+e.phase*2)*18:0),targetY=e.by+Math.sin(elapsed*(e.type==='drone'?2.4:1.6)+e.phase)*(e.type==='drone'?22:10);
 if(e.retour){
  // One clock drives rotation, shield and salvo, even for late reinforcements.
  const t=Math.max(0,elapsed-e.ringStart);
  e.immune=e.coll=t+1e-9>=RETOUR_SPIN?0:RETOUR_SPIN-t;
  e.angle=e.ca+e.cdir*(Math.min(t,RETOUR_SPIN)*4.2+Math.max(0,t-RETOUR_SPIN)*1.3);
  e.ccx=e.bx+e.sway*Math.sin(t*.82);
  e.ccy=e.by+(e.side?55:36)*Math.sin(t*1.15)*e.cdir;
  targetX=e.ccx+Math.cos(e.angle)*e.radius;
  targetY=e.ccy+Math.sin(e.angle)*e.radius
 }
 if(e.type!=='boss'&&elapsed>5&&!charging&&!e.immune){if(e.dive<=0&&Math.random()<dt*.017*(1+wave*.18)*(e.fast?1.6:1))e.dive=2.2;if(e.dive>0){e.dive-=dt;targetY+=Math.sin(Math.PI*e.dive/2.2)*280;targetX+=Math.sin(Math.PI*e.dive/2.2)*110;if(e.retour){targetX=clamp(targetX,45,W-45);targetY=Math.min(targetY,H-72)}}}
 if(!charging){let k=e.retour?5:1;if(e.dash>0){e.x=clamp(e.x+e.dvx*dt,40,W-40);e.y=clamp(e.y+e.dvy*dt,60,H-120);if(Math.random()<dt*26)particles.push({x:e.x+rand(-8,8),y:e.y+rand(-8,8),vx:-e.dvx*.12,vy:-e.dvy*.12,life:.3,max:.3,color:'#ffd97f',size:2,streak:1,glow:1})}else{e.x+=(targetX-e.x)*Math.min(1,dt*(e.fast?4.4:2.7)*k);e.y+=(targetY-e.y)*Math.min(1,dt*(e.retour?2.7:e.fast?3.4:2.1)*k)}e.shoot-=dt;if(e.coll>0){if(e.shoot<=0&&e.y>60){e.shoot=.75;pigeonSound('mail',1.16);let a=Math.atan2(e.y-(e.ccy||210),e.x-(e.ccx||500));enemyShots.push({x:e.x,y:e.y,vx:Math.cos(a)*260,vy:Math.sin(a)*260,r:8,kind:'sort',dmg:10,rot:rand(0,6)})}}else if(e.shoot<=0&&e.y>80){enemyFire(e);e.shoot=e.type==='boss'?(e.elite?rand(.55,.9):rand(.8,1.3)):e.fast?rand(6,9):e.retour?rand(3.2,5.2):rand(3.0,6.8)/Math.min(2,1+wave*.12)}}
 if(Math.abs(e.x-p.x)<e.r+24&&Math.abs(e.y-p.y)<e.r+62)hitPlayer(e.type==='boss'?35:e.type==='guard'?25:15)}
 for(let b of shots){b.x+=b.vx*dt;b.y+=b.vy*dt;for(let e of enemies){if(!b.dead&&e.hp>0&&hyp(b,e)<e.r+4){if(e.immune>0){b.dead=true;burst(b.x,b.y,'#bfe6ff',6)}else{if(e.sb&&e.shp>0){e.shp-=b.dmg||1;if(b.pierce>0)b.pierce--;else b.dead=true;burst(b.x,b.y,'#6ac2ff',9);if(e.shp<=0){e.shp=0;burst(e.x,e.y,'#6ac2ff',34);beep(180,.4,'sine',.05)}}
else{e.hp-=b.dmg||1;if(e.sb&&e.painCd<=0){e.painT=.2;e.painCd=1.15}if(b.pierce>0)b.pierce--;else b.dead=true;burst(b.x,b.y,'#e6dcff',4);if(e.hp<=0){score+=e.sb?SORT_CFG.score:e.type==='boss'?2500:e.type==='guard'?180:100;if(e.sb){enemyShots=[];dsort={t:0,x:e.x,y:e.y};shake=10;burst(e.x,e.y,'#ff9a4d',40);enemies.forEach(o=>{if(o!==e&&o.hp>0){o.hp=0;burst(o.x,o.y,'#ff9adf',14)}});beep(65,.3,'sawtooth',.05)}else{
 if(e.type==='drone'){
  if(e.retour)retourBurst(e.x,e.y);
  else if(e.fast)expressBurst(e);
  else pigeonBurst(e.x,e.y);
  pigeonSound('death')
 }
 else{burst(e.x,e.y,e.type==='guard'?'#8B0000':'#ff9adf',e.type==='boss'?70:24);beep(e.type==='boss'?65:180,.13,'triangle',.04)}
 if(e.type==='boss'){drops.push({x:e.x-24,y:e.y,kind:'repair'});drops.push({x:e.x+24,y:e.y,kind:'scrap'})}else if(Math.random()<.16)drops.push({x:e.x,y:e.y,kind:Math.random()<.4&&hull<maxHull()?'repair':'scrap'})}hud()}}}}}}
 shots=shots.filter(b=>!b.dead&&b.y>-20&&b.x>-20&&b.x<W+20);enemies=enemies.filter(e=>e.hp>0);
 for(let b of enemyShots){
  if(b.kind==='gust'){updateGust(b,dt);continue}
  b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.kind==='boom'){b.t+=dt;b.rot+=dt*9;if(b.t>1.05)b.ret=1;if(b.ret){let a=Math.atan2(b.oy-b.y,b.ox-b.x);b.vx+=Math.cos(a)*1250*dt;b.vy+=Math.sin(a)*1250*dt;let s=Math.hypot(b.vx,b.vy);if(s>430){b.vx*=430/s;b.vy*=430/s}}if(b.t>5)b.dead=true}if(b.kind==='heavy'&&b.boom>0){b.boom-=dt;if(b.boom<=0){b.dead=true;debris(b.x,b.y);for(let i=0;i<8;i++){let a=i/8*Math.PI*2;enemyShots.push({x:b.x,y:b.y,vx:Math.cos(a)*195,vy:Math.sin(a)*195,r:8,kind:'pkg',dmg:10,rot:rand(0,6),fx:1})}beep(90,.25,'square',.05)}}if(Math.abs(b.x-p.x)<b.r+24&&Math.abs(b.y-p.y)<b.r+62){b.dead=true;hitPlayer(b.dmg||10);if(b.kind==='heavy')debris(b.x,b.y)}}enemyShots=enemyShots.filter(b=>!b.dead&&b.x>-30&&b.x<W+30&&b.y<H+30&&b.y>-30);
 let mr=magnetRange();for(let d of drops){d.y+=100*dt;if(mr&&hyp(d,p)<mr){let a=Math.atan2(p.y-d.y,p.x-d.x);d.x+=Math.cos(a)*300*dt;d.y+=Math.sin(a)*300*dt}if(hyp(d,p)<30){d.dead=true;if(d.kind==='repair'){hull=Math.min(maxHull(),hull+(d.amt||20))}else{score+=150}burst(d.x,d.y,'#FFD700',20);beep(1200,.2,'sine',.04);hud()}}drops=drops.filter(d=>!d.dead&&d.y<H+20);
 if(wave===4&&l4phase){let dr=enemies.filter(e=>e.type==='drone');
  if(l4phase===1&&dr.filter(e=>e.retour).length<=2){l4phase=2;spawnL4Express();banner='EXPRESS DUIVEN';transition=1.8;beep(250,.3,'triangle',.04);checkMonsterIntro();hud()}
  else if(l4phase===2&&dr.filter(e=>e.fast).length<=2){l4phase=3;spawnDrones(4);beep(250,.3,'triangle',.04);spawnTimer=1.1;hud()}
  else if(l4phase===3&&!enemies.length){l4phase=4;bhT=.01;banner='⚠ ZWART GAT GEDETECTEERD';transition=2.6;shake=8;beep(55,.9,'sawtooth',.05)}}
 if(reinforce>0&&enemies.filter(e=>e.type==='drone').length===1){reinforce--;subwave=2;spawnDrones(6,wave===3?1:0,wave===3?0:1);banner=wave===3?'EXPRESS DUIVEN':'RETOUR DUIVEN';transition=1.8;beep(250,.3,'triangle',.04);spawnTimer=1.1;hud();checkMonsterIntro()}
 else if(!enemies.length&&!(wave===4&&l4phase)&&!dsort){spawnTimer-=dt;if(spawnTimer<=0){if(reinforce>0){reinforce--;subwave=2;spawnDrones(6,wave===3?1:0,wave===3?0:1);banner=wave===3?'EXPRESS DUIVEN':'RETOUR DUIVEN';transition=1.8;beep(250,.3,'triangle',.04);spawnTimer=1.1;hud();checkMonsterIntro()}else if(wave>=MAX_WAVE){high=Math.max(high,score);wins++;const newRocket=unlockRocket(4);try{localStorage.setItem('starfall-highscore',high);localStorage.setItem('starfall-wins',wins)}catch{}overlay('won');if(newRocket)$('#desc').textContent+=' · Vierdubbele Bezorging vrijgespeeld! Kies eerst raket 2 en 3 in je volgende run.'}else offerUpgrades()}}
}
function poly(points,fill,stroke,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function sprite(name){const img=new Image();img.src=name+'.png';return img}
const BUS1=sprite('bus1'),BUS2=sprite('bus2'),EXPRESS_IMG=sprite('expressduif');
const AIR_IMG=sprite('luchtpost'),AST_IMG=sprite('asteroidepakket');
function ship(x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale*1.8,scale*1.8);ctx.translate(-18,-40);
 const lv=state==='menu'?1:state==='cine'&&!armed?0:streams(),bus=lv===2?BUS2:BUS1;
 if(pkgRdy(bus)){
  ctx.imageSmoothingEnabled=false;ctx.drawImage(bus,0,0,36,80);
  // The supplied buses include their launcher. Cover its mount for other loadouts.
  if(!lv||lv>2){
   ctx.fillStyle='#24140c';ctx.fillRect(9,16,18,22);
   ctx.fillStyle='#69351b';ctx.fillRect(10,17,16,20);
   if(lv)ctx.drawImage(LAUNCH_CV[lv-1],8,16,20,22);
  }
  if(state!=='menu'&&mods.karton&&kartonHp>0&&pkgRdy(KARTON_IMG))ctx.drawImage(KARTON_IMG,0,0,36,80);
  ctx.restore();return
 }
 if(state!=='cine'){let g=ctx.createLinearGradient(0,80,0,106);g.addColorStop(0,'#ffe9f7');g.addColorStop(.35,'#B22222');g.addColorStop(1,'#B2222200');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(15,80);ctx.quadraticCurveTo(18,98+Math.sin(clock*18)*6,21,80);ctx.fill();
 poly([[14,72],[22,72],[21,80],[15,80]],'#2a1c12','#14100b',.8);ctx.fillStyle='#ff9a4d';ctx.fillRect(15.5,79,5,1.5)}
 ctx.fillStyle='#1a120b';ctx.fillRect(1,14,4,4);ctx.fillRect(31,14,4,4);
 poly([[6,11],[9,4],[27,4],[30,11],[30,72],[6,72]],'#4a2c15','#14100b',1);
 ctx.fillStyle='#FFD700';ctx.fillRect(8,5,4,3);ctx.fillRect(24,5,4,3);
 ctx.fillStyle='#ffb500';ctx.beginPath();ctx.arc(6,8,1.1,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(30,8,1.1,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#2a8a9a';ctx.fillRect(6,11,24,8);ctx.strokeStyle='#14100b';ctx.lineWidth=1;ctx.strokeRect(6,11,24,8);
 ctx.fillStyle='#14100b';ctx.fillRect(17,11,2,8);
 poly([[8,18],[14,11],[17,11],[11,18]],'#7ae0ea');
 ctx.fillStyle='#2e1c0d';ctx.fillRect(7,20,22,51);
 ctx.strokeStyle='#ffb500';ctx.lineWidth=.7;ctx.strokeRect(7,20,22,51);
 ctx.strokeStyle='#4a2c15';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(7,40);ctx.lineTo(29,40);ctx.moveTo(7,58);ctx.lineTo(29,58);ctx.moveTo(7,68);ctx.lineTo(29,68);ctx.stroke();
 if(mods.karton&&kartonHp>0&&KARTON_IMG.complete&&KARTON_IMG.naturalWidth>0){ctx.imageSmoothingEnabled=false;ctx.drawImage(KARTON_IMG,0,0,36,80);ctx.imageSmoothingEnabled=true}
 if(armed){let lv=streams(),cv=LAUNCH_CV[lv-1]||LAUNCH1_CV,w=[14,19,22,25][lv-1],h=w*cv.height/cv.width;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(cv,18-w/2,40-h,w,h);ctx.imageSmoothingEnabled=true}
 ctx.drawImage(faceCv,7.7,44.5,20.6,23.2);
 ctx.fillStyle='#ff4d4d';ctx.fillRect(8,70,4,2);ctx.fillRect(24,70,4,2);
 ctx.fillStyle='#14100b';ctx.fillRect(13,74,10,4);
 ctx.restore()}
const rasterCv=d=>{const cv=document.createElement('canvas');cv.width=d.rows[0].length;cv.height=d.rows.length;const g=cv.getContext('2d');d.rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){if(r[x]!=='.'){g.fillStyle=d.cols[r[x]];g.fillRect(x,y,1,1)}}});return cv};
const PIGEON_CV=rasterCv({cols:{K:'#241c14',Y:'#e8ac1e',B:'#5a3418',O:'#7a4520',D:'#33200f',Q:'#a8622a',G:'#FFD700',T:'#b07a4a',E:'#c89669',W:'#fff',R:'#B22222',P:'#e04545'},rows:'......................................................../.........................................KKKK.........../.........................................KYYYK........../.....................................KKKKKYYYK........../....................................KBBBBKKYK.........../...................................KBBKKK.KK............/..................................KBBKK................./...........................KKK....KBKK................../.........................KKBBBKK.KKBK.................../.......................KKBBBBBBBKKBBK.................../.....................KKBBQQBBBBBKBKKK.................../....................KBBBQQBBBBBBKBBBK.................../..................KKBBBBBBBBBBBBBBKKKK................../................KBBBQQBBBKDDDDDBBBBBBBBK................/................BBBQQBBKKKKKKKKKKKBBBOQDK.............../...............KBBOOBBKKKKYYYYYKKKKBBBBBK.............../..............KDBBBBDKKKKYYYYYWYKKKKKBBBBK............../..............KDBKKKKKKKYYYKKYYYYKKKKKKKBK............../.............KDDDKBKKKKKYYYKKKYYYKKKKKBKDDKK............/.............KDDDKBKKKKKYYYKKKYYYKKKKKBKDDKK............/.............KKKKKBKKKKKKYYYYYYYKKKKKKBKKKKK............/.............BBBBKKKKKKKKYYYYYYYKKKKKKKKBBBBK.........../.............BBBBBBKKKKKKKKDDDKKKKKKKKBBBBBBK.........../.............BBDBBBBKKKKKKGGGGGKKKKKKBBBBDBBK.........../.............DDDBBBBBBBBGGGGGGGGGBBBBBBBBDDK............/.............KDDDBBBBBKYGGGKKKKGGOBBBBBBDDDK............/.............KKKDDKBBBKGKKKKKRDGBBBBBBDDDDDK............/..............KKDDDDBBBKGYRRRKKGKBBBBDDDDKK............./...............KKDDDDBBKKGOKWKWBKBBDDDDDKK............../.......KKKKGGGYKYYKKDDDKKQGGGGYKKDDDKDKYYKYGGGKKKK....../....KKKGGGGGGGYKYYYYYKKKKQGGGGYKKKKQYYYYYKGGGGGGGGKKK.../..KKDDDYYYYYYBBKYYYYYYYYYQGGGGKYYYYYYYYYYKBBYYYYYYDDDKK./.KGGGKBBBKBBBBKKQQYYYYYYYYYKKYYYYYYYYYYYQKKBBBBKBBBKGGGK/.KGGGBBBBBKKKKBDKYQQYYYYQYYYYYYYQYYYYQQYKBBKKKKBBBBBGGGK/..KDKBBBBBKBKBBBKKBQQYYYYYQYYYYYYYYYQQOKKBBBKBKBBBBBKDK./....KBBBBBKBKBBKKBKKYYYYYYYYYYYYYYYYYDDBKKBBKBKBBBBBK..../....KGGGGGKBKBBKKBBBBKYYKKYYYYYKKQYKBBBBKKBBKBKGGGGGK.../....KDGGGOK.KKKKKBBBBBKKBBKYYYKBBKKBBBBBKKKKK.KOGGGOK.../.....KKKKK......KKBBBBBBBBBKKKBBBBBBBBBKK......KKKKK..../.....KKKKK......KKBBBBBBBBBBBBBBBBBBBBBKK......KKKKK..../.....KGGGK........KKBKKKKBBBBBBBKKKKBKKK.......KGGGK..../......KGG..........KKGGGGKBBBBBKGGGGKKK.........GGG...../......KGG...........GGGGGKKKKKKKGGGGG...........GGY...../......KGK...........YQGGKEEEGGEEKGGQY...........KGK...../.......K............KEKKEEEGGGEEEKKE.............K....../....................KEEEEEEGGEEEEEET..................../....................KEEEEEEGGEEEEEEE..................../....................KEEEEEEGGEEEEEEE..................../....................KEEEEEEYGEEEEEEE..................../....................KKEEEEEEEEEEEEEK....................../......................KKKKKKKKKKKKK.....................'.split('/')});
const PKG_CV=rasterCv({cols:{K:'#14100b',Y:'#e1a514',B:'#4a2c15',O:'#6a3a1a',D:'#281a12',Q:'#96541e',G:'#FFD700',T:'#b07a4a',E:'#c89669',W:'#fff',R:'#B22222',P:'#e04545'},rows:'....................../.........KKKKK......../........KOEEOOK......./.......KEEEOOBOK....../......KOEOBOOOOBK...../.....KOEOOOODKKDOK..../.....KOOOOOBDKKKOK..../....KEOOOOOBDKKDOOK.../....KODKKOOOBKKOOOK.../.KGGKODKKBOBOOOOBBKGGK/.KYGKBOKDOBOOOEBBDKGOK/..BGGKOOOBBBBBBBDKGGK./..KBGDKKKKKKKKKKKGGBK./...KBGGGGGGGGGGGGGBK../....KBOBOBGGGBOBOBK..../....KTTTTTGGGTTTTTK..../....KTTTTTGGGTTTTTK..../....KOTTTTGGGTTTTBK..../....KOTTTTGGGTTTTOK..../....KOTTTTGGGTTTTOK..../....KKOTTTYTGTTTOKK.../.....KKKKKKKKKKKKK....'.split('/')});
const LAUNCH_COLS={K:'#1e1208',B:'#6b3a1f',O:'#965c32',D:'#3a2010',Y:'#e8ac1e',G:'#FFD700',L:'#ffc94d',T:'#a86a10',S:'#c8a06e',W:'#fff0c8'};
const LAUNCH1_CV=rasterCv({cols:LAUNCH_COLS,rows:'.................KK................/.................T................./................GWG................/................WGY................/...............GWGYG.............../...............LWGGYB............../..............GWGGGYG............../..............GWGGGYY............../.............TGWGGGYYG............./.............TGWGGGYYG............./.............TTTKDKDTG............./..............BLOBBDD............../..............BSOBBDD............../..............BSOBBDD............../..............BSOBBDD............../..........DWW.BSOBBDD.WWW........../..........KBB.BSOBBDD.BBB........../..........KBB.BSYYYDD.BBD........../...........DD.GLGGGYY.DDD........../............B.GLGGGYY.DD.........../............B.YLOBBBY.DD.........../............B.BSOBBDD.DD.........../............B.BSOBBDD.DD.........../............B.BSOBBDD.DD.........../............B.BSOBBDD.DD.........../............B.BSOBBDD.DD.........../............B.BSOBBDD.DD.........../.........KS.B.BSOBBDD.DD.S........./.........OD.B.BSOBBDD.DD.O........./.........BD.B.BLOBBDD.DD.D........./.........BK.B.WOOBBDBDKD.B........./.......K.BD..WYOOBBDTYS..D.K......./......LL.BK.LGYOOBBDTGGS.D.GLD....../....GWYY..DLYYYBOBBDTGGYW..YYLL..../...GGY....YYYYYBOBBDTYYYY....YGG.../.K.WY.....YYYYYOOBBDTYYYY.....YLB../.KDGKD....YYY.YBOBBBT.YYY......GY../.KDGK.....YY..KDDDKK...TY......GY../.KDGK.....Y.D.BOOBBDD.D.Y......GY../.KDYKK.........................YY../.....DLSSSSSSSSSSSSSSSSSSSLSSS...../SSSSSBOBBKKKKGGGKKKKGGGDKKKGGBSSOOS/BBBBBBBBKKKKGGGKKKKGGGGKKKGGGDBBBBB/BDWDBBBKKKKGGGTKKKGGGGKKKGGGGBB.W.B/B.GYDBDKKKGGGGKKKGGGGKKKGGGGKDBYYDB/BD..BBDKKGGGGKKKGGGGKKKGGGGKKDB..DB/BBBBBBDKGGGGKKKGGGGKKKKGGGKKKDBBBBB/.DDDDDBBBBBDBBBBBDDDDDBBBDBBBDDDDD./.....DBBD.................KBDD.....'.split('/')});
const LAUNCH2_CV=rasterCv({cols:LAUNCH_COLS,rows:'...........L............W.........../..........TGT.........KTWG........../..........WGY..........WGY........./.........GWGYG........GWGGG........./.........GWGGYD.......GWGGYKD......../........GWGGGYG......TWWGGYG......../........GWGGGYY......GWWGGYY......../........GWGGGYY......GWWGGYY......../........GYTTTTY......GYTTTTY......../........DBOBBDD......BBSBBBD......../........KOOBBDB.......OSBBDD......../........KOOBBDB.......OSBBDD......../........KOOBBDB.......OSBBDB......../.....SSSKOOBBDBBSS.SS.OSBBDD.SS...../.....BBDKOOBBDDKBB.BB.OSBBDD.BB...../.....DDDKGGGGYYKDD.DD.GLGGYY.DD...../......DDDGGGGYYKB...D.GLGGYY.B....../......BDDGGGGYYKB...D.GLGGYY.B....../......BDKOOBBDDKB...D.OSBBBD.B....../......BDKOOBBDBKB...D.OSBBDD.B....../......BDKOOBBDBKB...D.OSBBDD.B....../......BDKOOBBDBKB...D.OSBBDD.B....../......BDKOOBBDBKB...D.OSBBDD.B....../....K.BDKOOBBDBKB...D.OSBBDD.B...../....K.BDKOOBBDBKB...D.OOBBDD.B.S..../....S.BDKOOBBDBKB...D.OSBBDD.B.B..../....D.BD.KOBBDKKD...D.DSBBDK.B.D.../.......B.WDOBBDL.D....WKSBBDYDD.D..../...W...WGDOBBDYL....WGDSBBDYG..DWG../..WY..WGGDOBBDYGW..WGGDSBBDYGYK.YGL./.GGB.TYGGDOBBDYYYY.GGGDSBBDYYYY..YGT/.LY..TYYYDOBBDYYYY.YGGDSBBDYYYY...YY/.GY..TYY.DOBBDYBYY.YY.DSBBDY.YY...YY/.GY..TY..SWSSOD.YY.Y..OWSSOD..Y...YY/.GY..T.DKBOBBDDK.Y.KD.BSBBDD.KB...YY/.TT.............................K.TY/.OOOBOSSSSSSSSSSSSSSSSSSSSSSSSBOOOO./SBBBBDBBBKKKGGGKKKGGGTKKKGGGKKDBBBDS/BB..BDBBKKKGGGKKKGGGGKKKGGGKKDBK.BB/B.WGBDBKKKGGGKKKYGGGKKKGGGKKKGDDLG.B/BKYTBDKKKGGGDKKKGGGKKKGGGTKKDGDDTYKB/BBDDBDKKGGGYKKKGGGKKKGGGGKKKGGDBDDBD/.DDDDBDBBBBBDBBBBBDBBBBBDBBBDBDDDDD./.....DBBD..................DBBB.....'.split('/')});
function mkLauncher(n,acc){const cv=document.createElement('canvas');cv.width=8+n*12;cv.height=44;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;for(let i=0;i<n;i++){let x=4+i*12;
 g.fillStyle='#1e1208';g.fillRect(x+2,0,6,2);g.fillStyle='#ffc94d';g.fillRect(x+3,1,4,3);g.fillStyle='#e8ac1e';g.fillRect(x+2,2,6,5);g.fillStyle='#fff0c8';g.fillRect(x+2,4,6,4);g.fillStyle='#e8ac1e';g.fillRect(x+2,4,2,4);
 g.fillStyle='#3a2010';g.fillRect(x,8,10,3);g.fillStyle='#6b3a1f';g.fillRect(x+1,11,8,20);g.fillStyle='#965c32';g.fillRect(x+1,11,3,20);g.fillStyle='#3a2010';g.fillRect(x+8,11,1,20);
 g.fillStyle=acc;g.fillRect(x+1,14,8,3);g.fillStyle='#2a8a9a';g.fillRect(x+3,20,4,4);g.fillStyle='#7ae0ea';g.fillRect(x+3,20,2,2);
 g.fillStyle='#1e1208';g.fillRect(x,31,10,5);g.fillStyle='#a86a10';g.fillRect(x+1,32,8,2)}
 g.fillStyle='#c8a06e';g.fillRect(0,36,cv.width,2);g.fillStyle='#6b3a1f';g.fillRect(0,38,cv.width,6);g.fillStyle='#FFD700';for(let x=3;x<cv.width;x+=8)g.fillRect(x,39,3,2);g.fillStyle='#3a2010';for(let x=4;x<cv.width;x+=8)g.fillRect(x,42,4,2);
 return cv}
const LAUNCH3_CV=mkLauncher(3,'#5aa0e8'),LAUNCH4_CV=mkLauncher(4,'#a06ae8'),LAUNCH_CV=[LAUNCH1_CV,LAUNCH2_CV,LAUNCH3_CV,LAUNCH4_CV];
['raket1','raket2'].forEach((name,i)=>{
 const img=sprite(name);img.onload=()=>{LAUNCH_CV[i]=img;if(streams()===i+1)loadout()}
});
const P3000_IMG=new Image();P3000_IMG.src='postduif3000.png';

const BBP_IMG=new Image();BBP_IMG.src='brievenbus.png';
const bbpReady=()=>BBP_IMG.complete&&BBP_IMG.naturalWidth>0;
const RETOUR_IMG=new Image();RETOUR_IMG.src='retourduif.png?v=2';
const retourReady=()=>RETOUR_IMG.complete&&RETOUR_IMG.naturalWidth>0;
const retourBody=document.createElement('canvas'),retourWings=document.createElement('canvas');
RETOUR_IMG.onload=()=>{
 retourBody.width=retourWings.width=140;retourBody.height=retourWings.height=129;
 const body=retourBody.getContext('2d'),wings=retourWings.getContext('2d');
 body.drawImage(RETOUR_IMG,0,0);
 // Keep the winding key, gold hinges and turquoise ring on the body.
 for(const [x,y,w,h] of [[16,54,22,12],[16,66,19,10],[99,54,24,11],[104,65,19,10]]){
  wings.drawImage(RETOUR_IMG,x,y,w,h,x,y,w,h);body.clearRect(x,y,w,h)
 }
};
function drawRetour(e){
 const t=state==='menu'||state==='monsterintro'?clock:elapsed;
 const {left,right}=wingBeat(t*wingSpeed(e),e.phase);
 ctx.save();
 ctx.imageSmoothingEnabled=false;
 ctx.rotate((e.spin>0?(.7-e.spin)*14:0)-Math.sin(e.angle||0)*(e.cdir||1)*.25+(left-right)*.055);
 ctx.scale(.5,.5);ctx.translate(-70,-64);
 for(const side of [-1,1]){
  const x=side<0?39:99,src=side<0?16:99;
  ctx.save();ctx.translate(x,71);ctx.rotate(side*((side<0?left:right)*.43-.13));
  ctx.drawImage(retourWings,src,54,24,22,src-x,-17,24,22);ctx.restore()
 }
 ctx.drawImage(retourBody,0,0);ctx.restore()
}
const BOOM_IMG=new Image();BOOM_IMG.src='boompkg.png';const SORT_IMG=new Image();SORT_IMG.src='sortpkg.png';
const pkgRdy=i=>i.complete&&i.naturalWidth>0;
const BOSS_IMG=new Image();BOSS_IMG.src='sortbaas.png';
const PKG_IMG=new Image();PKG_IMG.src='pkg.png';
const KARTON_IMG=new Image();KARTON_IMG.src='karton-bus.png';const KARTON_ICOON=new Image();KARTON_ICOON.src='armor.png';
const PKGH_IMG=new Image();PKGH_IMG.src='pkgheavy.png';
const HALL_IMG=new Image();HALL_IMG.src='sorteerhal.jpg';const hallRdy=()=>pkgRdy(HALL_IMG);
const bossReady=()=>BOSS_IMG.complete&&BOSS_IMG.naturalWidth>0;
const SORT_CFG={hp:350,contact:25,pkgDmg:10,heavyDmg:20,shp:50,score:2500};
const SB_INTRO=[['Johan','Waar de fuck ben ik nou weer?!'],['B.O.B.','Sorteerhal 05.','Afdeling interplanetaire distributie.'],['Johan','Interplanetaire WAT?!'],['DE SORTEERBAAS','JE BENT TE LAAT!'],['Johan','Te laat?! Ik ben hier op bedrijfsuitje!'],['B.O.B.','Je staat anders wel ingeroosterd.'],['DE SORTEERBAAS','AAN HET WERK!!!'],['SYSTEEM','De sorteerband begint te draaien.'],['Johan','Ik wilde alleen maar die opblaaspop pakken…','Die met dat permanent verbaasde gezicht.']];
function say(lines){sayQ={lines,i:0,t:0}}
function advSay(){if(sayQ){sayQ.i++;sayQ.t=0;if(sayQ.i>=sayQ.lines.length)sayQ=null}}
const JPORTRAIT=new Image();JPORTRAIT.src='portret0.png';const BPORTRAIT=new Image();BPORTRAIT.src='portret1.png';const BOBPORTRAIT=new Image();BOBPORTRAIT.src='bob.png';
BOBPORTRAIT.onload=()=>{portraits['Boordcomputer']=BOBPORTRAIT};
const pRdy=i=>i.complete&&i.naturalWidth>0;
const SBI_DUR=i=>i===SB_INTRO.length-1?4.8:2.3+SB_INTRO[i].slice(1).join('').length*.028;
const eoC=t=>1-Math.pow(1-Math.min(1,t),3);
function startSbIntro(){sbIntro={i:0,t:0,jSlide:0,bSlideT:-1,shake:0,beltOn:false,phase:'talk',vsT:0,jw:426,ja:.52,bw:426,ba:.52};sbMusicOn=true;syncMusic();state='sbintro'}
function sbiNext(){let s=sbIntro;if(!s||s.phase!=='talk')return;s.i++;s.t=0;if(s.i>=SB_INTRO.length){s.phase='vs';sbMusicOn=true;beep(140,.4,'sawtooth',.06);return}let L=SB_INTRO[s.i];if(L[0]==='DE SORTEERBAAS'&&s.bSlideT<0)s.bSlideT=0;if(L[1]==='AAN HET WERK!!!'){s.shake=.45;s.beltOn=true;beep(55,.5,'sawtooth',.06);beep(70,.4,'square',.04)}}
function sbIntroEnd(){if(!sbIntro)return;sbIntro=null;sbMusicOn=true;state='play';syncMusic()}
function updateSbIntro(dt){let s=sbIntro;if(!s)return;
 s.t+=dt;s.jSlide=Math.min(1,s.jSlide+dt/.31);if(s.bSlideT>=0)s.bSlideT=Math.min(1,s.bSlideT+dt/.31);
 if(s.beltOn)introBelt+=52*dt;s.shake=Math.max(0,s.shake-dt);
 let who=s.phase==='vs'?'':SB_INTRO[s.i][0],jt=s.phase==='vs'||who==='Johan',bt=s.phase==='vs'||who==='DE SORTEERBAAS';
 s.jw+=((jt?460:426)-s.jw)*Math.min(1,dt*8);s.bw+=((bt?460:426)-s.bw)*Math.min(1,dt*8);
 s.ja+=((jt?1:.52)-s.ja)*Math.min(1,dt*8);s.ba+=((bt?1:.52)-s.ba)*Math.min(1,dt*8);
 if(s.phase==='vs'){s.vsT+=dt;if(s.vsT>=2.2)sbIntroEnd()}
 else if(s.t>=SBI_DUR(s.i))sbiNext()}
function drawJPort(x,y,w){let h=w*.85;
 if(pRdy(JPORTRAIT)){ctx.drawImage(JPORTRAIT,x,y,w,w);return}
 ctx.fillStyle='#5a3418';ctx.fillRect(x+w*.08,y+h*.55,w*.84,h*.45);
 ctx.fillStyle='#33200f';ctx.fillRect(x+w*.32,y+h*.5,w*.36,h*.1);
 ctx.fillStyle='#e8ac1e';ctx.fillRect(x+w*.46,y+h*.6,w*.08,h*.4);
 ctx.fillStyle='#FFD700';ctx.fillRect(x+w*.16,y+h*.64,w*.15,h*.12);ctx.fillStyle='#14100b';ctx.font='bold '+(w*.09)+'px monospace';ctx.textAlign='center';ctx.fillText('U',x+w*.235,y+h*.64+w*.09);
 ctx.fillStyle='#8a4a20';ctx.fillRect(x+w*.62,y+h*.68,w*.2,h*.06);
 ctx.imageSmoothingEnabled=false;ctx.drawImage(faceCv,x+w*.27,y+h*.02,w*.46,w*.52);ctx.imageSmoothingEnabled=true}
function drawBPort(x,y,w){let h=pRdy(BPORTRAIT)?w:w*.8;ctx.imageSmoothingEnabled=false;
 if(pRdy(BPORTRAIT))ctx.drawImage(BPORTRAIT,x,y,w,h);
 else if(bossReady())ctx.drawImage(BOSS_IMG,50,4,96,116,x,y,w,h);
 else{ctx.fillStyle='#4a2c15';ctx.fillRect(x,y,w,h)}
 ctx.imageSmoothingEnabled=true}
function drawRaketUnlock(){
 ctx.fillStyle='rgba(0,0,0,.82)';ctx.fillRect(0,0,W,H);
 let px=250,py=140,pw=500,ph=430;
 ctx.fillStyle='#0a0e0e';ctx.fillRect(px,py,pw,ph);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=2;ctx.strokeRect(px,py,pw,ph);
 ctx.save();ctx.beginPath();ctx.rect(px,py,pw,10);ctx.clip();ctx.fillStyle='#FFD700';ctx.fillRect(px,py,pw,10);for(let i=-1;i<pw/16+2;i++)poly([[px+i*16-8,py+10],[px+i*16+8,py+10],[px+i*16+24,py],[px+i*16+8,py]],'#14100b');ctx.restore();
 ctx.textAlign='center';ctx.fillStyle='#FFD700';ctx.font='bold 16px monospace';ctx.fillText('NIEUWE BEZORGMETHODE VRIJGESPEELD',500,py+48);
 ctx.fillStyle='#0d1414';ctx.fillRect(444,py+70,112,104);ctx.strokeStyle='#FFD700';ctx.lineWidth=1.5;ctx.strokeRect(444,py+70,112,104);
 ctx.imageSmoothingEnabled=false;ctx.drawImage(LAUNCH3_CV,452,py+76,96,96);ctx.imageSmoothingEnabled=true;
 ctx.fillStyle='#fff2c8';ctx.font='900 24px monospace';ctx.fillText('RAKETLEVEL 3',500,py+202);
 ctx.fillStyle='#0d1a24';ctx.fillRect(460,py+216,80,20);ctx.strokeStyle='#4a9ae8';ctx.lineWidth=1.5;ctx.strokeRect(460,py+216,80,20);ctx.fillStyle='#6ab0ff';ctx.font='bold 12px monospace';ctx.fillText('RARE',500,py+230);
 ctx.fillStyle='#9aa8a8';ctx.font='13px monospace';ctx.fillText('Vanaf level 6 en in latere runs, na raket 2.',500,py+262);
 ctx.fillStyle='#5a7a7a';ctx.font='12px monospace';ctx.fillText('Vereiste: Dubbele Bezorging',500,py+284);
 ctx.fillStyle='#0d1414';ctx.fillRect(px+30,py+300,pw-60,90);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=1.5;ctx.strokeRect(px+30,py+300,pw-60,90);
 ctx.imageSmoothingEnabled=false;ctx.drawImage(portraits['Boordcomputer'],px+42,py+310,62,62);ctx.imageSmoothingEnabled=true;
 ctx.fillStyle='#FFD700';ctx.font='bold 11px monospace';ctx.textAlign='left';ctx.fillText('B.O.B.:',px+116,py+322);
 ctx.fillStyle='#ffe9a8';ctx.font='13px monospace';
 ctx.fillText('"Gefeliciteerd, Johan. Je mag voortaan drie',px+116,py+342);
 ctx.fillText('pakketten tegelijk bezorgen."',px+116,py+360);
 ctx.fillText('"Je salaris blijft overigens hetzelfde."',px+116,py+378);
 ctx.textAlign='center';ctx.fillStyle='#5a6a6a';ctx.font='11px monospace';ctx.fillText('SPATIE / KLIK: verder',500,py+ph-16)}
function drawSbIntro(){let s=sbIntro;if(!s)return;
 let jx=s.shake>0?rand(-1,1)*s.shake*26:0,jy=s.shake>0?rand(-1,1)*s.shake*18:0;
 ctx.save();ctx.translate(jx,jy);
 ctx.fillStyle='#070c0c';ctx.fillRect(-40,-40,W+80,H+80);
 if(hallRdy())ctx.drawImage(HALL_IMG,-20,-20,W+40,H+40);
 for(let f=0;f<2;f++){let bx=f?940:60,x0=f?900:20,x1=f?980:100;
  ctx.fillStyle='#0a1013';ctx.fillRect(x0,58,x1-x0,H-58);
  ctx.save();ctx.beginPath();ctx.rect(x0,58,x1-x0,H-58);ctx.clip();ctx.strokeStyle='rgba(200,222,232,.2)';ctx.lineWidth=3;let off=introBelt%14;for(let y=44;y<H+16;y+=14){ctx.beginPath();ctx.moveTo(x0+2,y-off);ctx.lineTo(x1-2,y-off);ctx.stroke()}
  for(let i=0;i<6;i++){let py=(H+60)-((i*152+introBelt)%(H+120));if(py<-40||py>H+40)continue;ctx.fillStyle='#4a3520';ctx.fillRect(bx-13,py-10,26,20);ctx.fillStyle='#e8ac1e';ctx.fillRect(bx-13,py-4,26,3);ctx.fillStyle='#241812';ctx.fillRect(bx-2,py-10,4,20)}
  ctx.restore()}
 ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(-40,-40,W+80,H+80);
 ctx.textAlign='center';ctx.fillStyle='#9aa8a8';ctx.font='bold 15px monospace';ctx.fillText('05  ·  AFDELING EXPEDITIE',500,118);ctx.fillStyle='#2F4F4F';ctx.fillRect(428,126,144,2);
 let jw=s.jw,jx2=(1-eoC(s.jSlide))*(jw+140)+30;
 ctx.save();ctx.globalAlpha=s.ja;drawJPort(jx2,128,jw);ctx.restore();
 if(s.bSlideT>=0){let bw=s.bw,bx2=W-84-bw+(1-eoC(s.bSlideT))*(bw+140),flip=!pRdy(BPORTRAIT);ctx.save();if(flip){ctx.translate(bx2+bw/2,0);ctx.scale(-1,1);ctx.translate(-(bx2+bw/2),0)}ctx.globalAlpha=s.ba;drawBPort(bx2,118,bw);ctx.restore()}
 let who=s.phase==='vs'?'':SB_INTRO[s.i][0];
 ctx.restore();
 if(s.phase==='vs'){ctx.fillStyle='rgba(3,6,6,.55)';ctx.fillRect(0,296,W,196);
  ctx.textAlign='center';ctx.font='900 96px monospace';ctx.strokeStyle='#14100b';ctx.lineWidth=8;ctx.strokeText('VS',500,398);ctx.fillStyle='#FFD700';ctx.fillText('VS',500,398);
  ctx.font='bold 24px monospace';ctx.fillStyle='#8ecfff';ctx.textAlign='left';ctx.fillText('JOHAN',70,432);ctx.fillStyle='#e04545';ctx.textAlign='right';ctx.fillText('DE SORTEERBAAS',930,432);
  ctx.textAlign='center';ctx.font='bold 16px monospace';ctx.fillStyle='#9aa8a8';ctx.fillText('PROTOTYPE 01  ·  SORTEERHAL 05',500,472);
  return}
 let L=SB_INTRO[s.i],col=who==='B.O.B.'?'#FFD700':who==='Johan'?'#8ecfff':who==='SYSTEEM'?'#9aa8a8':'#e04545';
 ctx.fillStyle='rgba(4,7,7,.97)';ctx.fillRect(0,527,W,H-527);ctx.fillStyle='#2F4F4F';ctx.fillRect(0,527,W,3);
 ctx.fillStyle='#0d1414';ctx.fillRect(40,507,who.length*11+24,22);ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.strokeRect(40,507,who.length*11+24,22);ctx.fillStyle=col;ctx.font='bold 13px monospace';ctx.textAlign='left';ctx.fillText(who,52,523);
 ctx.fillStyle='#f3e6c8';ctx.font='bold 17px monospace';
 for(let li=1;li<L.length;li++)ctx.fillText(L[li],52,575+(li-1)*30);
 if(who==='B.O.B.'){ctx.imageSmoothingEnabled=false;let bp=pRdy(BOBPORTRAIT)?BOBPORTRAIT:portraits['Boordcomputer'];if(bp){ctx.fillStyle='#0d1414';ctx.fillRect(836,542,121,140);ctx.strokeStyle='#FFD700';ctx.lineWidth=1.5;ctx.strokeRect(836,542,121,140);ctx.drawImage(bp,838,546,117,132)}ctx.imageSmoothingEnabled=true}
 ctx.fillStyle='#5a6a6a';ctx.font='11px monospace';ctx.textAlign='right';ctx.fillText('SPATIE / KLIK: verder  ·  ESC: overslaan',960,700);ctx.textAlign='center';
 let dp=.5+.5*Math.sin(clock*5);ctx.globalAlpha=.5+.5*dp;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(500,694);ctx.lineTo(492,684);ctx.lineTo(508,684);ctx.closePath();ctx.fill();ctx.globalAlpha=1}
function spawnSorteerbaas(){let e={x:500,y:70,bx:500,by:230,r:62,type:'boss',hp:SORT_CFG.hp,max:SORT_CFG.hp,phase:0,shoot:9,sb:1,immune:1,bstate:'enter',bphase:1,face:0,entry:4.4,evx:0,evy:0,ec:'#e8ac1e',atk1:2,atk2:4,salvoCd:5,heavyCd:7.5,fanCd:6,dashCd:9,reinfT:20,wx:rand(240,760),wy:-40,wrot:rand(0,6)};enemies.push(e);return e}
const PKG_ENEMY_CV=(()=>{const cv=document.createElement('canvas');cv.width=PKG_CV.width;cv.height=PKG_CV.height;const g=cv.getContext('2d');g.filter='hue-rotate(-48deg) saturate(1.15) brightness(.92)';g.drawImage(PKG_CV,0,0);return cv})();
let pigeonCooldown=0,nextPigeonShot=0;
function pigeonSound(kind,pitchScale=1){
 if(!sound)return;
 if(kind==='coo'||kind==='retourCoo')pigeonCooldown=rand(3.5,6);
 unlockEffects();
 if(!audio||audio.state!=='running')return;
 const now=audio.currentTime;
 if(kind==='mail'||kind==='heavy'){
  if(now<nextPigeonShot)return;
  nextPigeonShot=now+.24
 }
 const pitch=rand(.91,1.09)*pitchScale;
 function note(offset,duration,from,peak,to,volume,type){
  const t=now+offset,o=audio.createOscillator(),g=audio.createGain();
  o.type=type;
  o.frequency.setValueAtTime(from*pitch,t);
  o.frequency.exponentialRampToValueAtTime(peak*pitch,t+duration*.36);
  o.frequency.exponentialRampToValueAtTime(to*pitch,t+duration);
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(volume,t+duration*.12);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+duration)
 }
 if(kind==='mail'){
  note(0,.024,1180,840,420,.0072,'triangle');
  note(.009,.105,610,380,160,.0216,'sine');
  return
 }
 if(kind==='heavy'){
  note(0,.045,570,320,140,.0168,'triangle');
  note(.012,.18,195,115,58,.0384,'sine');
  return
 }
 if(kind==='retourCoo'){
  note(0,.15,490,365,260,.035,'triangle');
  note(.14,.24,260,450,540,.042,'sine');
  note(.16,.16,520,900,1080,.007,'triangle');
  note(.34,.13,480,390,310,.014,'sine');
  return
 }
 if(kind==='death'){
  note(0,.085,460,820,520,.067,'triangle');
  note(.063,.25,520,305,72,.088,'triangle');
  note(.205,.075,230,115,48,.022,'square');
  return
 }
 note(0,.028,1250,890,360,.009,'square');
 note(.016,.135,340,485,380,.036,'triangle');
 note(.16,.265,325,372,196,.045,'sine');
 note(.16,.19,650,744,392,.008,'triangle')
}
function expressWind(e){
 const dash=e.dash>0,t=elapsed*1.4+e.phase,alpha=ctx.globalAlpha;
 ctx.save();
 if(dash||e.entry>0)ctx.rotate(Math.atan2(dash?e.dvy:e.evy,dash?e.dvx:e.evx)-Math.PI/2);
 ctx.strokeStyle='#bceaff';ctx.lineWidth=1.4;ctx.lineCap='round';
 for(const side of [-1,1]){
  const u=(t+(side===1?.47:0))%1;
  if(u>.8)continue;
  const f=u/.8,y=32-58*f,x=side*(32+4*Math.sin(Math.PI*f));
  ctx.globalAlpha=alpha*(dash?.38:.25)*Math.sin(Math.PI*f);
  ctx.beginPath();ctx.moveTo(x,y);
  ctx.quadraticCurveTo(x+side*5,y-9,x+side*2,y-(dash?30:17));ctx.stroke()
 }
 ctx.restore()
}
const wingSpeed=e=>e.retour?1.25:e.fast?1.85:1;
function wingBeat(t,seed=0){
 const beat=t*(12+Math.sin(seed)*1.6)+seed;
 // The second motor lags and briefly stalls once every few strokes.
 const lag=beat*.86+1.45+.36*Math.sin(beat*.24+seed);
 const a=beat,b=lag-.95*Math.sin(lag+seed);
 const left=Math.sin(a),right=Math.sin(b);
 const thrust=(Math.cos(a)+Math.cos(b)*.86*(1-.95*Math.cos(lag+seed)))*.5;
 return Math.sin(seed)<0?{left:right,right:left,thrust}:{left,right,thrust}
}
const METAL_FEATHER=rasterCv({
 cols:{K:'#17151e',Y:'#ffbf36',W:'#fffaff',S:'#bbb7cb',D:'#6c687e'},
 rows:['..KKKKKKKKK.','.KWWWWWWWSWK','KKSSSSSSDSSK','KYKDDDDDDDK.','KKSSSSDSDK..','..KKKKKKK...']
});
function splitWings(img,express){
 const body=document.createElement('canvas'),wings=document.createElement('canvas');
 img.onload=()=>{
  body.width=wings.width=50;body.height=wings.height=46;
  const g=body.getContext('2d'),w=wings.getContext('2d');
  g.drawImage(img,0,0);
  // Follow the diagonal edge of the Express scarf above its left wing.
  const edge=[8,10,12,14,15];
  for(let y=20;y<=32;y++){
   const left=express?(y===20?0:edge[y-21]??14):15;
   const right=express&&y>=31?36:35;
   if(left){w.drawImage(img,0,y,left,1,0,y,left,1);g.clearRect(0,y,left,1)}
   w.drawImage(img,right,y,50-right,1,right,y,50-right,1);g.clearRect(right,y,50-right,1)
  }
 };
 return {body,wings,img}
}
const standardBird=splitWings(P3000_IMG,false),expressBird=splitWings(EXPRESS_IMG,true);
function pigeon(e,fold=0){
 ctx.imageSmoothingEnabled=false;
 const {body,wings,img}=e.fast?expressBird:standardBird;
 if(body.width!==50){ctx.drawImage(PIGEON_CV,-30,-27,60,54);return}
 const t=state==='menu'||state==='monsterintro'?clock:elapsed;
 const {left,right}=wingBeat(t*wingSpeed(e)+(e.wingBoost||0),e.phase);
 const scale=e.fast?1.36:1.2;
 ctx.save();ctx.rotate((left-right)*.085);ctx.scale(scale,scale);ctx.translate(-25,-23);
 ctx.drawImage(body,0,0);
 function wing(x,side,angle){
  ctx.save();ctx.translate(x,27);ctx.rotate(side*(angle*.68*(1-fold)+fold*1.65));
  ctx.drawImage(wings,side<0?0:35,20,15,13,side<0?-x:35-x,-7,15,13);
  ctx.restore();
  ctx.drawImage(img,x-2,25,4,4,x-2,25,4,4)
 }
 wing(e.fast?14:15,-1,left);wing(35,1,right);ctx.restore()
}
function sbDraw(e){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.tilt||0);let s=1.3;
 if(e.bphase>=2)ctx.translate(rand(-1,1)*(e.bphase===3?2:.9),rand(-1,1)*(e.bphase===3?2:.9)*.6);
 ctx.imageSmoothingEnabled=false;
 if(bossReady())ctx.drawImage(BOSS_IMG,(e.face||0)*192,0,192,144,-96*s,-72*s,192*s,144*s);
 else{ctx.fillStyle='#4a2c15';ctx.fillRect(-90,-60,180,120)}
 ctx.imageSmoothingEnabled=true;
 for(let f of[-1,1]){let fx=f*88,fy=58,fl=13+Math.sin(clock*31+f*3)*5+rand(0,4);ctx.save();ctx.shadowColor='#4ab8ff';ctx.shadowBlur=15;let gr=ctx.createLinearGradient(0,fy,0,fy+fl);gr.addColorStop(0,'#e8f6ff');gr.addColorStop(.35,'#4ab8ff');gr.addColorStop(1,'rgba(40,120,255,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(fx-6,fy);ctx.lineTo(fx+6,fy);ctx.lineTo(fx,fy+fl);ctx.closePath();ctx.fill();ctx.restore()}
 if(e.warn>0&&Math.floor(clock*10)%2){ctx.fillStyle='#FFD700';ctx.font='bold 26px monospace';ctx.textAlign='center';ctx.fillText('⚠',0,-110)}
 if(e.shp>0){let pa=.5+.28*Math.sin(clock*6);ctx.strokeStyle='rgba(110,190,255,'+pa+')';ctx.lineWidth=2.5;ctx.shadowColor='#4aa8ff';ctx.shadowBlur=22;ctx.beginPath();ctx.ellipse(0,6,134,104,0,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='rgba(80,160,255,.06)';ctx.beginPath();ctx.ellipse(0,6,134,104,0,0,Math.PI*2);ctx.fill();
 let oa=clock*2.2,ox2=Math.cos(oa)*134,oy2=6+Math.sin(oa)*104;ctx.save();ctx.translate(ox2,oy2);ctx.rotate(oa+Math.PI/2);ctx.shadowColor='#4aa8ff';ctx.shadowBlur=12;poly([[0,-9],[7,-4],[7,3],[0,10],[-7,3],[-7,-4]],'#0d2a4a','#6ac2ff',1.6);ctx.fillStyle='#cfe8ff';ctx.fillRect(-1.5,-4,3,8);ctx.shadowBlur=0;ctx.restore()}
 ctx.restore()}
function enemy(e){if(e.sb){sbDraw(e);return}ctx.save();ctx.translate(e.x,e.y);let boss=e.type==='boss',s=boss?3.2:1,guard=e.type==='guard',color=guard?'#8B0000':e.type==='swift'?'#FFD700':'#B22222';if(e.elite)color='#ff3030';ctx.scale(s,s);
 if(e.type==='drone'){
  if(e.fast&&!e.retour&&e.max>1)expressWind(e);
  ctx.shadowBlur=14;ctx.shadowColor=color;if(e.charge>0)ctx.translate(rand(-2.5,2.5),rand(-2.5,2.5));if(e.dcharge>0){ctx.translate(rand(-3,3),rand(-3,3));ctx.shadowColor='#ffffff';ctx.shadowBlur=20+Math.sin(clock*30)*10}
  if(e.retour&&retourReady())drawRetour(e);
  else pigeon(e);if(e.charge>0&&Math.floor(clock*9)%2){ctx.fillStyle='#ff2222';ctx.fillRect(-5,-11,15,11)}if(e.immune>0){ctx.strokeStyle='rgba(160,220,255,.85)';ctx.lineWidth=2;ctx.shadowColor='#9fd8ff';ctx.shadowBlur=14;ctx.beginPath();ctx.arc(0,0,33+Math.sin(clock*10)*3,0,Math.PI*2);ctx.stroke()}ctx.shadowBlur=0;ctx.restore();if(e.max>1){let w=34;ctx.fillStyle='#0a0a0a';ctx.fillRect(e.x-w/2,e.y+e.r+10,w,4);ctx.fillStyle=color;ctx.fillRect(e.x-w/2,e.y+e.r+10,w*e.hp/e.max,4)}return}ctx.shadowBlur=14;ctx.shadowColor=color;poly([[-25,-8],[-14,-17],[-6,-8],[0,-26],[6,-8],[14,-17],[25,-8],[17,11],[7,19],[0,13],[-7,19],[-17,11]],guard?'#2a0d0d':'#200a0a',color,1.1);ctx.shadowBlur=0;poly([[-21,-7],[-13,-14],[-7,-5],[-13,11]],'#4a2424',color,.5);poly([[21,-7],[13,-14],[7,-5],[13,11]],'#4a2424',color,.5);poly([[0,-22],[-8,-1],[0,15],[8,-1]],color,'#fff',.6);poly([[0,-13],[-4,-1],[0,8],[4,-1]],'#fff8f0');ctx.restore();if(boss||e.max>1){let w=boss?130:34;ctx.fillStyle='#0a0a0a';ctx.fillRect(e.x-w/2,e.y+e.r+10,w,4);ctx.fillStyle=color;ctx.fillRect(e.x-w/2,e.y+e.r+10,w*e.hp/e.max,4)}}
const hexRgba=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16),c.length>7?parseInt(c.slice(7,9),16)/255:1];
const BG_THEMES=[['#0f1616','#000000','#1a0808','#8B000055','#B2222238','#2F4F4F45'],['#161010','#040000','#200a04','#B2222266','#8B000040','#5a341855'],['#131022','#050214','#140a2a','#7a3a9a55','#B2222230','#3a2a5a50'],['#08141a','#000608','#062418','#2a6a5a55','#2F4F4F55','#1a5a4a50'],['#1a0606','#0a0000','#240606','#B2222288','#8B000050','#5a141455']].map(t=>t.map(hexRgba));
const travelSpeed=()=>1+Math.min(Math.max(wave-1,0),4)*.45;
const rgba=c=>'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+c[3].toFixed(3)+')';
let curBg=null,bgClock=0;
function bgTheme(){let th=BG_THEMES[Math.min(Math.max(wave,1),5)-1],td=Math.min(.25,Math.max(0,clock-bgClock));bgClock=clock;if(!curBg)curBg=th.map(c=>c.slice());let f=Math.min(1,td*1.3);for(let i=0;i<6;i++)for(let k=0;k<4;k++)curBg[i][k]+=(th[i][k]-curBg[i][k])*f;return curBg}
function spaceBg(){const th=bgTheme();const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,rgba(th[0]));bg.addColorStop(.55,rgba(th[1]));bg.addColorStop(1,rgba(th[2]));ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const neb=ctx.createRadialGradient(815,185,10,815,185,420);neb.addColorStop(0,rgba(th[3]));neb.addColorStop(.45,rgba(th[4]));neb.addColorStop(1,'#00000000');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);const neb2=ctx.createRadialGradient(100,610,0,100,610,440);neb2.addColorStop(0,rgba(th[5]));neb2.addColorStop(1,'#00000000');ctx.fillStyle=neb2;ctx.fillRect(0,0,W,H);
 let ts=travelSpeed();if(wave!==4)for(let s of stars){ctx.fillStyle='rgba(255,235,180,'+s.a+')';ctx.fillRect(s.x,s.y,s.r,s.r*(1.4+ts*.5))}
 if(ts>1.4){ctx.strokeStyle='rgba(255,235,180,'+(.05+ts*.03)+')';ctx.lineWidth=1.2;for(let i=0;i<6;i++){let x=(i*167+60)%W,y=((clock*(300+ts*80)+i*240)%(H+140))-70;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+26*ts);ctx.stroke()}}
 levelProp()}
function drawL4Hole(x,y,r){ctx.save();ctx.translate(x,y);
 ctx.save();ctx.rotate(-.16);for(let i=0;i<3;i++){ctx.strokeStyle='rgba(255,'+(200-i*45)+','+(110-i*25)+','+(.5-i*.12).toFixed(2)+')';ctx.lineWidth=5-i*1.4;ctx.setLineDash([10+i*4,7+i*3]);ctx.lineDashOffset=-clock*(18+i*9);ctx.beginPath();ctx.ellipse(0,0,r+8+i*9,(r+8+i*9)*.36,0,0,Math.PI*2);ctx.stroke()}ctx.restore();
 for(let i=0;i<2;i++){ctx.save();ctx.rotate(clock*(.7-i*.9));ctx.strokeStyle=i?'rgba(178,34,34,.85)':'rgba(255,215,0,.85)';ctx.lineWidth=2.5;ctx.setLineDash([6,5+i*3]);ctx.lineDashOffset=clock*(i?-14:10);ctx.beginPath();ctx.arc(0,0,r+3+i*5,0,Math.PI*2);ctx.stroke();ctx.restore()}
 ctx.setLineDash([]);ctx.fillStyle='#000';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='rgba(255,215,0,.9)';ctx.lineWidth=1.5;ctx.shadowColor='#FFD700';ctx.shadowBlur=10;ctx.beginPath();ctx.arc(0,0,r+1,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;
 ctx.restore()}
function faceMeteor(period,off){let t=((clock+off)%period)/period;if(t>.18)return;let x=-60+t*(W+320)/.18,y=50+t*400/.18;ctx.save();ctx.globalAlpha=.55;let g=ctx.createLinearGradient(x,y,x-110,y+70);g.addColorStop(0,'#ffe9c8cc');g.addColorStop(1,'#ffe9c800');ctx.strokeStyle=g;ctx.lineWidth=3;ctx.shadowColor='#FFD700';ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-110,y+70);ctx.stroke();ctx.imageSmoothingEnabled=false;ctx.drawImage(faceCv,x-14,y-16,28,32);ctx.restore()}
function meteor(period,off){let t=((clock+off)%period)/period;if(t>.22)return;let x=W+40-t*(W+300)/.22,y=60+t*380/.22;ctx.save();let g=ctx.createLinearGradient(x,y,x-90,y+56);g.addColorStop(0,'#ffe9c8');g.addColorStop(1,'#ffe9c800');ctx.strokeStyle=g;ctx.lineWidth=2;ctx.shadowColor='#FFD700';ctx.shadowBlur=10;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-90,y+56);ctx.stroke();ctx.fillStyle='#fff3cf';ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill();ctx.restore()}
function levelProp(){let wy=((clock*9*travelSpeed())%(H+320))-160,w=wave||1;ctx.save();ctx.globalAlpha=.8;
 if(w===1){ctx.save();ctx.translate(140,wy);let at=ctx.createRadialGradient(0,0,44,0,0,80);at.addColorStop(0,'#00000000');at.addColorStop(.75,'#4a9adf30');at.addColorStop(1,'#00000000');ctx.fillStyle=at;ctx.beginPath();ctx.arc(0,0,80,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1a5a9a';ctx.beginPath();ctx.arc(0,0,52,0,Math.PI*2);ctx.fill();ctx.fillStyle='#2a6b4a';ctx.fillRect(-40,-20,36,22);ctx.fillRect(4,8,30,18);ctx.fillStyle='#3a8a5a';ctx.fillRect(-12,-40,22,12);ctx.fillStyle='#e8f4ff';ctx.beginPath();ctx.arc(-12,-45,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,47,clock*.6,clock*.6+1.15);ctx.stroke();ctx.beginPath();ctx.arc(0,0,39,-clock*.45,-clock*.45+.85);ctx.stroke();ctx.restore();
  ctx.save();let sa=clock*.55;ctx.translate(140+Math.cos(sa)*118,wy+Math.sin(sa)*64);ctx.rotate(sa+Math.PI/2);ctx.fillStyle='#8a95a0';ctx.fillRect(-5,-4,10,8);ctx.fillStyle='#FFD700';ctx.fillRect(-18,-3,10,6);ctx.fillRect(8,-3,10,6);ctx.restore();
  ctx.strokeStyle='rgba(190,215,235,.45)';ctx.lineWidth=1.6;for(let i=0;i<3;i++){let bx=W+60-((clock*(26+i*8)+i*340)%(W+180)),by=150+i*85+Math.sin(clock*1.8+i*2.2)*16,f=Math.sin(clock*8+i*1.7)*3.5;ctx.beginPath();ctx.moveTo(bx-7,by);ctx.quadraticCurveTo(bx-3.5,by-5-f,bx,by);ctx.quadraticCurveTo(bx+3.5,by-5-f,bx+7,by);ctx.stroke()}
  meteor(9,0);meteor(14,6)}
 else if(w===2){ctx.save();ctx.translate(850,wy);ctx.fillStyle='#B22222';ctx.beginPath();ctx.arc(0,0,38,0,Math.PI*2);ctx.fill();ctx.fillStyle='#8B0000';ctx.fillRect(-26,-8,52,10);ctx.fillRect(-16,14,30,8);ctx.fillStyle='#6a0f0f';ctx.beginPath();ctx.arc(-10,-14,6,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(14,20,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,160,80,.35)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,45,-clock*.3-2.4,-clock*.3-1.2);ctx.stroke();ctx.restore();
  for(let i=0;i<2;i++){let ma=clock*(.95-i*.4)+i*2.4;ctx.save();ctx.globalAlpha=.7;ctx.translate(850+Math.cos(ma)*(72+i*48),wy+Math.sin(ma)*(42+i*26));ctx.fillStyle=i?'#8a8078':'#c8b8a0';ctx.beginPath();ctx.arc(0,0,5.5-i*2,0,Math.PI*2);ctx.fill();ctx.restore()}
  ctx.save();ctx.globalAlpha=.15;ctx.fillStyle='#d08050';for(let i=0;i<14;i++){ctx.fillRect((i*173+clock*(30+i*7))%(W+80)-40,(i*89)%(H*.55)+30+Math.sin(clock*.7+i)*24,2.5,2.5)}ctx.restore();
  meteor(11,3);faceMeteor(13,5)}
 else if(w===3){ctx.translate(500+Math.sin(clock*.7)*200,wy);ctx.rotate(clock*.5);poly([[0,-34],[26,-12],[20,20],[-8,32],[-28,6],[-18,-22]],'#4a3a2a','#2a1c12',2);poly([[-8,-8],[2,-14],[8,-4],[-2,2]],'#3a2c1e')}
 else if(w===4){
  for(let s of L4S){let a=.3+.22*s.z;if(s.tw)a*=.55+.45*Math.sin(clock*s.tw+s.ph);ctx.fillStyle='rgba(255,235,180,'+a.toFixed(2)+')';ctx.fillRect(s.x,s.y,s.r,s.r)}
  ctx.fillStyle='rgba(24,46,46,.15)';for(let d of L4DUST){ctx.fillRect(d.x,d.y,d.w,d.h);ctx.fillRect(d.x+d.w*.18,d.y-9,d.w*.55,10);ctx.fillRect(d.x+d.w*.3,d.y+d.h,d.w*.4,7)}
  for(let a of L4AST){ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.rot);ctx.fillStyle='#3a2c1e';ctx.beginPath();let n=a.vs.length;for(let k=0;k<n;k++){let an=k/n*Math.PI*2,r=a.r*a.vs[k];k?ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r):ctx.moveTo(Math.cos(an)*r,Math.sin(an)*r)}ctx.closePath();ctx.fill();ctx.strokeStyle='#241812';ctx.lineWidth=1.5;ctx.stroke();ctx.restore()}
  let sy=180+Math.sin(clock*.6)*8;ctx.save();ctx.translate(70,sy);ctx.rotate(Math.sin(clock*.4)*.12);
  ctx.fillStyle='#8a95a0';ctx.fillRect(-13,-17,26,34);ctx.fillStyle='#5a6a75';ctx.fillRect(-9,-12,18,8);ctx.fillStyle='#2F4F4F';ctx.fillRect(-8,3,16,6);
 if(bossReady()){ctx.fillStyle='#1c242c';ctx.beginPath();ctx.arc(0,-4,7.5,0,Math.PI*2);ctx.fill();ctx.save();ctx.beginPath();ctx.arc(0,-4,6,0,Math.PI*2);ctx.clip();ctx.globalAlpha=.55;ctx.imageSmoothingEnabled=false;ctx.drawImage(BOSS_IMG,66,18,68,90,-6.5,-12,13,15);ctx.imageSmoothingEnabled=true;ctx.globalAlpha=1;ctx.restore();ctx.strokeStyle='#45525d';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,-4,7.5,0,Math.PI*2);ctx.stroke()}
  ctx.fillStyle='#FFD700';ctx.fillRect(-46,-5,30,10);ctx.fillRect(16,-5,30,10);ctx.fillStyle='#14100b';ctx.fillRect(-44,-3,26,6);ctx.fillRect(18,-3,26,6);
  ctx.fillStyle=Math.floor(clock*2)%2?'#7a1410':'#ff3a2a';ctx.fillRect(-3,-22,6,6);ctx.fillStyle='#ffd0c8';ctx.fillRect(-2,-21,3,3);
  ctx.strokeStyle='#5a6a75';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,17);ctx.lineTo(10,27);ctx.stroke();ctx.restore();
  let pky=-40+((clock*9)%(H+80));ctx.save();ctx.translate(150+Math.sin(clock*.5)*30,pky);ctx.rotate(clock*1.3);ctx.imageSmoothingEnabled=false;ctx.drawImage(PKG_CV,-11,-12,22,24);ctx.imageSmoothingEnabled=true;ctx.restore();
  if(l4head&&l4head.mode==='fly'){let m=l4head,t=m.t/m.dur,mx=m.x0+m.dx*t,my=-54+868*t;
   for(let i=0;i<9;i++){let d=18+i*16,tx=mx-m.ux*d,ty=my-m.uy*d;ctx.globalAlpha=Math.max(0,.8-i*.085);ctx.fillStyle=i<3?'#ffe9a8':'#FFD700';let sz=4.5-i*.35;ctx.fillRect(tx-sz/2,ty-sz/2,sz,sz);if(i%2){ctx.fillStyle='#e04545';ctx.fillRect(tx-m.uy*Math.sin(i*2.7)*8-1,ty+m.ux*Math.sin(i*2.7)*8-1,2,2)}}
   ctx.globalAlpha=1;ctx.save();ctx.translate(mx,my);ctx.rotate(Math.sin(t*9)*.35);ctx.imageSmoothingEnabled=false;ctx.drawImage(faceCv,-20,-22.5,40,45);ctx.restore()}
  if(bhT<=0){let u=l4u,hx=830-90*u,hy=92+40*u,hw=132+82*u,hh=hw*.446;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(HAL_CV,hx-hw/2,hy-hh/2,hw,hh);ctx.imageSmoothingEnabled=true;
   let lpl=.5+.5*Math.sin(clock*3.5);for(let sx of[-1,1]){ctx.globalAlpha=.35+.65*lpl;ctx.fillStyle='#ff4a3a';ctx.shadowColor='#ff4a3a';ctx.shadowBlur=5+lpl*9;ctx.beginPath();ctx.arc(hx+sx*hw*.386,hy-hh*.167,1.6+hw*.008,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1}
   drawL4Hole(hx,hy+hh*.55,14+10*u)}}
 else if(w===5){ctx.globalAlpha=1;if(hallRdy())ctx.drawImage(HALL_IMG,0,0,W,H);else{ctx.fillStyle='#070c0c';ctx.fillRect(0,0,W,H)}
  let bos=enemies.find(e=>e.sb),ph=bos?bos.bphase:1,spd=ph===1?52:ph===2?105:190;
  let lc=ph===3?'#ff2a1a':ph===2?'#ff9a2a':'#e04545',pl=.5+.5*Math.sin(clock*(ph===3?14:ph===2?8:4.5));
  for(let f=0;f<2;f++){let bx=f?940:60,x0=f?900:20,x1=f?980:100;
   ctx.fillStyle='#0a1013';ctx.fillRect(x0,58,x1-x0,H-58);
   ctx.save();ctx.beginPath();ctx.rect(x0,58,x1-x0,H-58);ctx.clip();ctx.strokeStyle='rgba(200,222,232,.22)';ctx.lineWidth=3;let off=(clock*spd)%14;for(let y=44;y<H+16;y+=14){ctx.beginPath();ctx.moveTo(x0+2,y-off);ctx.lineTo(x1-2,y-off);ctx.stroke()}ctx.restore();
   ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(x0,58,3,H-58);ctx.fillRect(x1-3,58,3,H-58);
   for(let i=0;i<6;i++){let py=(H+60)-((i*152+clock*spd)%(H+120));if(py<-40||py>H+40)continue;let jit=ph===3?rand(-2,2):0;ctx.shadowColor='#e8ac1e';ctx.shadowBlur=7;ctx.fillStyle='#4a3520';ctx.fillRect(bx-13+jit,py-10,26,20);ctx.shadowBlur=0;ctx.fillStyle='#e8ac1e';ctx.fillRect(bx-13+jit,py-4,26,3);ctx.fillStyle='#241812';ctx.fillRect(bx-2+jit,py-10,4,20)}
   if(ph===3&&Math.random()<.1)particles.push({x:bx+rand(-14,14),y:rand(80,H-80),vx:rand(-40,40),vy:rand(-90,-30),life:.45,max:.45,color:'#ffd97f',size:2,streak:1,glow:1})
   let dw=x1-x0+18;
   ctx.fillStyle='#1a242d';ctx.fillRect(x0-9,0,dw,92);
   ctx.fillStyle='#2b3946';ctx.fillRect(x0-9,0,dw,5);ctx.fillRect(x0-9,0,3,92);
   ctx.fillStyle='#0a0f13';ctx.fillRect(x1+6,0,3,92);ctx.fillRect(x0-9,88,dw,4);
   ctx.fillStyle='#131b22';ctx.fillRect(bx-1,8,2,78);
   ctx.fillStyle='#0e151b';for(let vy=14;vy<80;vy+=11){ctx.fillRect(x0-4,vy,8,3);ctx.fillRect(x1-4,vy,8,3)}
   ctx.fillStyle='#45525d';for(let ry=10;ry<88;ry+=20){ctx.fillRect(x0-7,ry,3,3);ctx.fillRect(x1+4,ry,3,3)}
   ctx.fillStyle='#121a21';ctx.fillRect(x0-9,92,dw,8);ctx.fillRect(x0-6,100,dw-6,8);ctx.fillRect(x0-3,108,dw-9,8);
   ctx.fillStyle='#2b3946';ctx.fillRect(x0-9,92,dw,2);ctx.fillRect(x0-6,100,dw-6,2);ctx.fillRect(x0-3,108,dw-9,2);
   ctx.fillStyle='#020508';ctx.fillRect(x0-3,108,x1-x0+6,22);
   ctx.fillStyle=lc;ctx.shadowColor=lc;ctx.shadowBlur=8+pl*10;ctx.beginPath();ctx.arc(bx,102,3.5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
   for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#14100b':'#a8840f';ctx.fillRect(x0-9+i*dw/4,130,dw/4,7)}}
  if(bos){ctx.fillStyle=bos.bstate==='enter'?'#020409':'rgba(3,5,9,.6)';ctx.fillRect(310,0,320,152)}
  for(let lx of[360,640]){ctx.globalAlpha=.4+.6*pl;ctx.fillStyle=lc;ctx.beginPath();ctx.arc(lx,23,7,0,Math.PI*2);ctx.fill();ctx.shadowColor=lc;ctx.shadowBlur=18+pl*16;ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1}
  if(ph>=2)for(let lx of[11,114,886,989])for(let ly of[38,103,169,234,300,348,485,552,618,670,713]){ctx.globalAlpha=.45+.4*pl;ctx.fillStyle=lc;ctx.shadowColor=lc;ctx.shadowBlur=9+pl*9;ctx.beginPath();ctx.arc(lx,ly,3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1}
  if(ph>=2){ctx.fillStyle=(ph===3?'rgba(255,35,18,':'rgba(255,140,30,')+(ph===3?.09+.1*pl:.05+.06*pl).toFixed(3)+')';ctx.fillRect(0,0,W,H)}}
 else if(w===6){ctx.save();ctx.translate(240,wy);ctx.rotate(.5);let g2=ctx.createLinearGradient(0,-90,0,10);g2.addColorStop(0,'#FFD70000');g2.addColorStop(1,'#ffe9a8');ctx.fillStyle=g2;ctx.fillRect(-2,-90,4,100);ctx.fillStyle='#fff3cf';ctx.beginPath();ctx.arc(0,10,7,0,Math.PI*2);ctx.fill();ctx.restore()}
 else if(w===7){ctx.translate(200,wy);ctx.strokeStyle='#FFD700';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,44,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#2a2a2a';ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e04545';ctx.fillRect(-3,-52,6,6)}
 else if(w===8){for(let i=0;i<4;i++){ctx.save();ctx.translate(760+((i*97)%160)-80,wy+i*44);ctx.rotate(i*.8+clock*.3);poly([[0,-16],[8,0],[0,16],[-8,0]],'#3a2f00','#FFD700',1.5);ctx.restore()}}
 else if(w===9){ctx.translate(320,wy);ctx.rotate(clock*.2);poly([[0,-58],[44,-28],[36,34],[-20,52],[-52,10],[-34,-40]],'#33241a','#1a0e06',3);poly([[-14,-16],[2,-26],[16,-12],[0,-2]],'#241812');poly([[4,16],[20,8],[26,24],[10,30]],'#241812')}
 else{let n=ctx.createRadialGradient(500,wy,10,500,wy,300);n.addColorStop(0,'#B2222288');n.addColorStop(.6,'#8B000044');n.addColorStop(1,'#00000000');ctx.fillStyle=n;ctx.fillRect(0,wy-300,W,600);ctx.fillStyle='#3a0d0d';ctx.beginPath();ctx.arc(500,wy,60,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e04545aa';ctx.lineWidth=2;ctx.beginPath();ctx.arc(500,wy,63,0,Math.PI*2);ctx.stroke()}
 ctx.restore()}
function draw(){if(state==='cine'){drawCine();screen.drawImage(pc,0,0,W,H);return}
 spaceBg();
 ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
 if(state==='sbintro'){drawSbIntro()}else if(state==='menu'){for(let m of mmets){let ul=Math.hypot(m.vx,m.vy),ux=m.vx/ul,uy=m.vy/ul;
  for(let i=0;i<8;i++){let d=16+i*17,tx=m.x-ux*d,ty=m.y-uy*d;ctx.globalAlpha=Math.max(0,.72-i*.085);ctx.fillStyle=i<3?'#ffe9a8':'#FFD700';let sz=4.2-i*.35;ctx.fillRect(tx-sz/2,ty-sz/2,sz,sz);if(i%2){ctx.fillStyle='#e04545';ctx.fillRect(tx-uy*Math.sin(i*2.7)*7-1,ty+ux*Math.sin(i*2.7)*7-1,2,2)}}
  ctx.globalAlpha=.92;ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.rot*.3);ctx.imageSmoothingEnabled=false;
  if(m.kind==='face')ctx.drawImage(faceCv,-16,-18,32,36);
  else if(m.kind==='bus'){ctx.rotate(Math.atan2(m.vy,m.vx)+Math.PI/2);ship(0,0,.42)}
  else if(m.kind==='boss'){if(bossReady())ctx.drawImage(BOSS_IMG,0,0,192,144,-48,-36,96,72);else{ctx.fillStyle='#4a2c15';ctx.fillRect(-40,-30,80,60)}}
  else{ctx.rotate(Math.atan2(m.vy,m.vx)-Math.PI/2);enemy({x:0,y:0,r:19,type:m.kind==='p3000'||m.kind==='retour'?'drone':m.kind,fast:m.kind==='p3000'?1:0,retour:m.kind==='retour'?1:0,hp:1,max:1})}
  ctx.imageSmoothingEnabled=true;ctx.restore()}ctx.globalAlpha=1;ship(500,610,1.7)}else{
 let bos=enemies.find(e=>e.sb);
 if(bos&&bos.bstate==='enter'){ctx.fillStyle='rgba(0,0,0,.32)';ctx.fillRect(-60,-60,W+120,H+120);ctx.save();ctx.translate(bos.wx,bos.wy);ctx.rotate(bos.wrot);ctx.fillStyle='#e8e0d0';ctx.fillRect(-7,-2,14,4);ctx.fillRect(-7,-2,3,9);ctx.restore()}
 for(let d of drops){ctx.save();ctx.translate(d.x,d.y);ctx.rotate(clock*2);ctx.shadowColor='#FFD700';ctx.shadowBlur=20;poly([[0,-13],[13,0],[0,13],[-13,0]],d.kind==='repair'?'#2F4F4F':'#3a2f00',d.kind==='repair'?'#FFD700':'#FFD700',2);ctx.restore();ctx.font='bold 14px monospace';ctx.fillStyle=d.kind==='repair'?'#ffe0d0':'#fff3cf';ctx.textAlign='center';ctx.fillText(d.kind==='repair'?'+':'◆',d.x,d.y+5)}
 for(let e of enemies)enemy(e);
 if(bos&&bos.bstate==='enter'){let eo=bos.eo||0,shh=152*(1-eo);
  ctx.fillStyle='#0c1416';ctx.fillRect(288,0,22,160);ctx.fillRect(630,0,22,160);ctx.fillStyle='#080d10';ctx.fillRect(288,0,364,14);
  for(let i=0;i<7;i++){ctx.fillStyle=i%2?'#14100b':'#c8a018';ctx.fillRect(292,i*22,14,22);ctx.fillRect(634,i*22,14,22)}
  let ig=ctx.createLinearGradient(310,0,352,0);ig.addColorStop(0,'rgba(0,0,0,.65)');ig.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=ig;ctx.fillRect(310,0,42,160);
  let ig2=ctx.createLinearGradient(630,0,588,0);ig2.addColorStop(0,'rgba(0,0,0,.65)');ig2.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=ig2;ctx.fillRect(588,0,42,160);
  if(shh>3){ctx.fillStyle='#25303a';ctx.fillRect(310,0,320,shh);ctx.fillStyle='#161f28';for(let y=2;y<shh-2;y+=11)ctx.fillRect(310,y,320,3);ctx.fillStyle='#0d1418';ctx.fillRect(310,shh-3,320,4)}}
 if(bos&&bos.bstate==='fight'){let f=Math.max(0,bos.hp/bos.max),bx=210,bw=580;
  ctx.fillStyle='rgba(10,14,14,.85)';ctx.fillRect(bx,104,bw,18);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=1.5;ctx.strokeRect(bx,104,bw,18);
  ctx.fillStyle=f>.7?'#FFD700':f>.3?'#ff9a4d':'#e04545';ctx.fillRect(bx+2,106,(bw-4)*f,14);
  ctx.fillStyle='#fff';ctx.fillRect(bx+bw*.7-1,102,2,22);ctx.fillRect(bx+bw*.3-1,102,2,22);
  ctx.font='900 12px monospace';ctx.strokeStyle='#FFD700';ctx.lineWidth=3;ctx.strokeText('DE SORTEERBAAS',500,117);ctx.fillStyle='#0a0e0e';ctx.fillText('DE SORTEERBAAS',500,117);
  if(bos.shp>0){ctx.fillStyle='#0a2a44';ctx.fillRect(bx,125,bw,4);ctx.fillStyle='#4aa8ff';ctx.fillRect(bx,125,bw*bos.shp/bos.shmax,4)}}
 for(let b of shots){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);ctx.shadowBlur=8;ctx.shadowColor='#e8ac1e';poly([[0,-10],[3.2,-4],[3.2,6],[4.4,9],[-4.4,9],[-3.2,6],[-3.2,-4]],'#6b3a1f','#1e1208',1);poly([[0,-10],[3.2,-4],[-3.2,-4]],'#FFD700');ctx.fillStyle='#e8ac1e';ctx.fillRect(-3.2,0,6.4,2.4);ctx.fillStyle='#965c32';ctx.fillRect(-1.6,-4,3.2,10);ctx.fillStyle='#ff9a4d';ctx.fillRect(-1.4,9,2.8,3.4);ctx.restore()}ctx.shadowBlur=0;
 for(let b of enemyShots){
 if(b.kind==='gust'){drawGust(b);continue}
 if(b.kind==='heavy'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.rot+clock*1.4);ctx.imageSmoothingEnabled=false;ctx.drawImage(pkgRdy(AST_IMG)?AST_IMG:PKG_CV,-36,-36,72,72);ctx.imageSmoothingEnabled=true;ctx.restore();ctx.fillStyle='#14100b';ctx.fillRect(b.x-41,b.y+30,82,17);ctx.strokeStyle='#FFD700';ctx.lineWidth=1.5;ctx.strokeRect(b.x-41,b.y+30,82,17);ctx.fillStyle='#FFD700';ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.fillText('ZWAAR – 20 KG',b.x,b.y+42)}
 else if(b.kind==='bbp'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);ctx.shadowColor='#e8ac1e';ctx.shadowBlur=9;ctx.imageSmoothingEnabled=false;if(bbpReady())ctx.drawImage(BBP_IMG,-22,-8,44,16);else{ctx.fillStyle='#5B3823';ctx.fillRect(-11,-4,22,8)}ctx.restore()}
 else if(b.kind==='boom'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.rot);ctx.shadowColor='#7fd4e8';ctx.shadowBlur=12;ctx.imageSmoothingEnabled=false;if(pkgRdy(BOOM_IMG))ctx.drawImage(BOOM_IMG,-17,-17,34,34);else{ctx.fillStyle='#5B3823';ctx.fillRect(-9,-9,18,18)}ctx.restore()}
 else if(b.kind==='sort'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);ctx.shadowColor='#e8ac1e';ctx.shadowBlur=9;ctx.imageSmoothingEnabled=false;if(pkgRdy(SORT_IMG))ctx.drawImage(SORT_IMG,-18,-12,36,24);else{ctx.fillStyle='#8a6a3a';ctx.fillRect(-10,-7,20,14)}ctx.restore()}
 else if(b.kind==='sbpkg'||b.kind==='sbheavy'){let hv=b.kind==='sbheavy',img=hv?PKGH_IMG:PKG_IMG,w=hv?40:30,h=hv?34:25,gr=hv?40:30,pl=.5+.5*Math.sin(clock*8+b.rot);ctx.save();ctx.translate(b.x,b.y);let rg=ctx.createRadialGradient(0,0,3,0,0,gr);rg.addColorStop(0,hv?'rgba(255,64,42,.42)':'rgba(255,170,50,.34)');rg.addColorStop(1,'rgba(255,90,20,0)');ctx.fillStyle=rg;ctx.beginPath();ctx.arc(0,0,gr,0,Math.PI*2);ctx.fill();ctx.rotate(clock*2.5);ctx.shadowColor=hv?'#ff3a2a':'#ffb43c';ctx.shadowBlur=(hv?20:14)+pl*9;ctx.imageSmoothingEnabled=false;if(pkgRdy(img))ctx.drawImage(img,-w/2,-h/2,w,h);else{ctx.fillStyle='#8a6a3a';ctx.fillRect(-w/2,-h/2,w,h)}ctx.restore()}
 else if(b.kind==='pkg'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(clock*2.5);if(b.fx){ctx.shadowColor=Math.floor(clock*9)%2?'#e04545':'#FFD700';ctx.shadowBlur=18}ctx.imageSmoothingEnabled=false;ctx.drawImage(pkgRdy(AIR_IMG)?AIR_IMG:PKG_ENEMY_CV,-12,-12,24,24);ctx.restore()}else{ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.shadowColor='#8B0000';ctx.shadowBlur=13;ctx.fillStyle='#e04545';ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#ffe0d0';ctx.beginPath();ctx.arc(b.x,b.y,b.r*.42,0,Math.PI*2);ctx.fill()}}
 for(let o of orbs){if(o.x===undefined)continue;ctx.save();ctx.translate(o.x,o.y);ctx.rotate(clock*3);ctx.shadowColor='#FFD700';ctx.shadowBlur=14;poly([[0,-9],[9,0],[0,9],[-9,0]],'#2a2400','#FFD700',1.5);ctx.restore()}
 if(bhT<=0&&(invul<=0||Math.floor(invul*10)%2===0))ship(p.x,p.y);
 if(shield>0){ctx.save();ctx.globalAlpha=.5+.3*Math.sin(clock*6);ctx.strokeStyle='#FFD700';ctx.lineWidth=2;ctx.shadowColor='#FFD700';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(p.x,p.y-4,44,0,Math.PI*2);ctx.stroke();ctx.restore()}
 for(let a of particles){ctx.globalAlpha=Math.min(1,a.life/a.max*1.8);
  if(a.vortex)drawRetourVortex(a);
  else if(a.metal){
   ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);ctx.imageSmoothingEnabled=false;
   ctx.drawImage(METAL_FEATHER,-8,-4,16,8);ctx.restore()
  }else if(a.streak){ctx.globalAlpha*=a.glow?.85:.4;ctx.strokeStyle=a.color;ctx.lineWidth=a.glow?1.6:1.1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.x-a.vx*(a.glow?.045:.03),a.y-a.vy*(a.glow?.045:.03));ctx.stroke()}else if(a.feather){ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.sin(a.life*7)*.8);ctx.fillStyle=a.color;ctx.fillRect(-1.5,-5,3,10);ctx.restore()}else{ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,a.size,a.size)}}ctx.globalAlpha=1;
 if(dsort){ctx.save();let t=dsort.t;
  if(t<2.6){let jit=Math.min(3,t*1.2);ctx.save();ctx.translate(dsort.x+rand(-jit,jit)*2,dsort.y+rand(-jit,jit));ctx.rotate(Math.sin(t*9)*.14*(1+t*.3));ctx.globalAlpha=Math.max(.15,1-t/2.6);ctx.imageSmoothingEnabled=false;if(bossReady())ctx.drawImage(BOSS_IMG,3*192,0,192,144,-96,-72,192,144);ctx.imageSmoothingEnabled=true;ctx.restore()}
  if(dsort.drv){ctx.save();ctx.translate(dsort.drv.x,dsort.drv.y);ctx.rotate(dsort.drv.rot);ctx.globalAlpha=.95;ctx.imageSmoothingEnabled=false;if(bossReady())ctx.drawImage(BOSS_IMG,3*192,0,192,144,-48,-36,96,72);ctx.imageSmoothingEnabled=true;ctx.restore()}
  if(dsort.vt>0){ctx.globalAlpha=Math.min(1,dsort.vt*2);ctx.textAlign='center';ctx.fillStyle='#FFD700';ctx.font='900 34px monospace';ctx.fillText('SORTEERFOUT OPGELOST',500,320);ctx.font='bold 18px monospace';ctx.fillStyle='#ffe9a8';ctx.fillText('+'+SORT_CFG.score+' SCORE',500,356);ctx.fillStyle='#e04545';ctx.font='bold 15px monospace';ctx.fillText('OVERUREN: NIET GOEDGEKEURD',500,384);ctx.globalAlpha=1}
  ctx.restore()}
 if(sayQ){let L=sayQ.lines[sayQ.i];ctx.save();ctx.fillStyle='rgba(7,12,12,.92)';ctx.fillRect(160,636,680,64);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=1.5;ctx.strokeRect(160,636,680,64);ctx.fillStyle='#FFD700';ctx.fillRect(160,636,4,64);ctx.textAlign='left';ctx.fillStyle=L[0]==='B.O.B.'?'#FFD700':L[0]==='Johan'?'#8ecfff':L[0]==='SYSTEEM'?'#9aa8a8':'#e04545';ctx.font='bold 13px monospace';ctx.fillText(L[0]+' ▸',180,652);ctx.fillStyle='#ffe9c8';ctx.font='italic 13.5px monospace';for(let i=1;i<L.length;i++)ctx.fillText(L[i],180,668+(i-1)*16);ctx.restore()}
 if(bhT>0){let mv=sstep(0,2.5,bhT),ha=1-sstep(1.6,2.7,bhT);
  if(ha>0){let hw=214*(1+.68*mv),hh=hw*.446;ctx.save();ctx.globalAlpha=ha;ctx.imageSmoothingEnabled=false;ctx.drawImage(HAL_CV,bhX-hw/2,bhY-hh*.55-hh*.5,hw,hh);ctx.restore()}
  drawL4Hole(bhX,bhY,bhR);
  for(let i=0;i<3;i++){let ti=bhT-.45*i;if(ti<=0||ti>2.4)continue;let k=ti/2.4,ang=ti*4.2+i*2.1,rr=230*(1-k);ctx.save();ctx.translate(bhX+Math.cos(ang)*rr,bhY+Math.sin(ang)*rr);ctx.rotate(ti*3+i);ctx.globalAlpha=Math.min(1,ti*3);ctx.imageSmoothingEnabled=false;let ps=22*(.35+.65*(1-k));ctx.drawImage(PKG_CV,-ps/2,-ps/2,ps,ps);ctx.restore()}
  if(bhS){let f=sstep(.52,2.91,bhT);if(f<1){let bx=bhS.x+(bhX-bhS.x)*f,by=bhS.y+(bhY-bhS.y)*f+95*Math.sin(Math.PI*2*f)*(1-f);ctx.save();ctx.translate(bx,by);ctx.rotate(Math.PI*2*f*f);ship(0,0,1-f);ctx.restore()}}
  let fa=sstep(3.23,4.01,bhT);if(fa>0){ctx.fillStyle='rgba(0,0,0,'+fa.toFixed(3)+')';ctx.fillRect(-60,-60,W+120,H+120)}}
 if(transition>0){ctx.globalAlpha=Math.min(1,transition*2);ctx.textAlign='center';ctx.fillStyle='#FFD700';ctx.font='bold 24px monospace';ctx.fillText(banner,W/2,375);ctx.globalAlpha=1}
 if(state==='play'&&wave>=6){ctx.globalAlpha=.9;ctx.fillStyle='#0a0e0edd';ctx.fillRect(500-140,70,280,26);ctx.strokeStyle='#FFD700';ctx.lineWidth=1;ctx.strokeRect(500-140,70,280,26);ctx.fillStyle='#FFD700';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText('🚧 LEVEL UNDER CONSTRUCTION 🚧',500,87);ctx.globalAlpha=1}
 if(state==='levelcard'){let a=Math.max(0,Math.min(1,(3-cardT)/.4,cardT/.7));ctx.globalAlpha=a;ctx.textAlign='center';ctx.fillStyle='#FFD700';ctx.font='bold 22px monospace';ctx.fillText('LEVEL 1',500,296);ctx.fillStyle='#fff';ctx.font='900 46px monospace';ctx.fillText('BIOME UNO',500,346);ctx.font='14px monospace';ctx.fillStyle='#9aa8a8';ctx.fillText('Buiten de bezorgzone',500,372);ctx.font='15px monospace';ctx.fillStyle='#9aa8a8';ctx.fillText('📍 Locatie: Lage aardbaan',500,392);ctx.fillText('🏠 Afstand tot huis: 408 km',500,416);ctx.fillText('📦 Bestemming: Mars',500,440);ctx.fillStyle='#e04545';ctx.font='bold 15px monospace';ctx.fillText('🕒 Overuren: NIET GOEDGEKEURD',500,464);ctx.globalAlpha=1}
 if(state==='monsterintro'&&monsterIntro)monsterCard()}
 if(state==='raketunlock')drawRaketUnlock();
 ctx.restore();screen.drawImage(pc,0,0,W,H)}
let introduced={},monsterIntro=null;
const MONSTER_NAMES={drone:['POSTDUIF3000',['Ontwikkeld door Olaf Mask om pakketjes binnen 24 uur','te bezorgen. Samen met twee andere prototypes','847 dagen geleden gelanceerd. Sindsdien ontbreekt','ieder spoor van de ontvanger.'],'Agressief','Johan','Asteroïden',{sub:'Project F.L.A.P. — Prototype 01',lever:'24 uur',contact:'847 dagen geleden',bob:['B.O.B. ▸ "Johan, ik heb goed nieuws. We hebben de','vermiste postduiven gevonden. Het slechte nieuws','is dat ze ons ook hebben gevonden."']}],p3000:['POSTDUIF3000 — EXPRESS',['Na 847 dagen vertraging besloot Olaf Mask de','Postduif3000 te voorzien van extra aandrijving.','Sindsdien bezorgt hij binnen enkele seconden','op het verkeerde adres.'],'Opgevoerd','Johan','Brievenbuspakketjes',{sub:'Project F.L.A.P. — Prototype 02',lever:'Gisteren',bob:['B.O.B. ▸ "Johan, deze zijn speciaal ontwikkeld','voor spoedbezorgingen. De remmen worden','afzonderlijk geleverd."']}],retour:['POSTDUIF3000 — RETOUR',['Ontwikkeld door Olaf Mask om geweigerde pakketten','terug te bezorgen bij de afzender. Door een fout in','de navigatiesoftware is hij inmiddels al 847 dagen','bezig met het nemen van dezelfde rotonde.'],'Gedesoriënteerd','Afzender','Geweigerde pakketten',{sub:'Project F.L.A.P. — Prototype 03',lever:'Onbekend',contact:'847 dagen geleden',bob:['B.O.B. ▸ "Johan, deze pakketten komen vanzelf weer terug.','Dat is overigens de enige functie die tijdens de','testfase naar behoren werkte."']}],swift:['FLINKER',['Kristalscherp brokstuk uit de kliek.','Beweegt sneller dan het bezorgbeleid toelaat.'],'Snel','Johan','Scherpe randen'],guard:['VOOGD',['Zwaar gepantserde barrière van de zwerm.','Weigert elke retourzending.'],'Verdedigend','Johan','Pantser'],sorteerbaas:['DE SORTEERBAAS',['Een geïmproviseerde vliegende sorteerband','met een menselijke bestuurder, twee motoren,','losse bedrading en tie-wraps. Had volgens de','documentatie nooit aangesloten mogen worden.'],'Onvoldoende getest','Johan','Achterstallige bestellingen',{sub:'Prototype V0.1',lever:'Vandaag nog mee!',contact:'847 dagen offline',bob:['B.O.B. ▸ "Johan, ik detecteer een geautomatiseerd','sorteersysteem. Volgens de technische','documentatie had deze nog niet aangesloten','mogen worden."']}],overwachter:['OVERWACHTER',['De laatste controlepost tussen jou en thuis.','Niemand heeft hem ooit gepasseerd.'],'Eindbaas','Niemand komt voorbij','Alles']}
function checkMonsterIntro(){for(let e of enemies){let k=e.type==='boss'?(e.elite?'overwachter':e.sb?'sorteerbaas':'voorganger'):e.retour?'retour':e.fast?'p3000':e.type;if(!introduced[k]){introduced[k]=1;unlockBeast(k);monsterIntro={k,t:0};state='monsterintro';beep(140,.3,'sawtooth',.05);beep(70,.4,'square',.04);return}}}
function dismissMonster(){monsterIntro=null;state='play';syncMusic()}
function hazard(y){ctx.save();ctx.beginPath();ctx.rect(0,y,W,16);ctx.clip();ctx.fillStyle='#FFD700';ctx.fillRect(0,y,W,16);let off=(clock*55)%16;for(let i=-1;i<W/16+2;i++)poly([[i*16-8+off,y+16],[i*16+8+off,y+16],[i*16+24+off,y],[i*16+8+off,y]],'#14100b');ctx.restore()}
function monsterCard(){let k=monsterIntro.k,[nm,desc,st,best,inh,ex]=MONSTER_NAMES[k],tt=monsterIntro.t,ain=Math.min(1,tt*3);
 ctx.fillStyle='rgba(0,0,0,'+(.88*ain)+')';ctx.fillRect(0,0,W,H);
 ctx.globalAlpha=ain;
 let px=258,py=ex?84:110,pw=484,ph=ex?585:550;
 ctx.save();ctx.beginPath();ctx.roundRect(px,py,pw,ph,14);ctx.fillStyle='rgba(7,12,12,.96)';ctx.fill();ctx.strokeStyle='#2F4F4F';ctx.lineWidth=2;ctx.stroke();ctx.clip();
 if(ain>.5){hazard(py+8);hazard(py+ph-24)}
 ctx.restore();
 ctx.textAlign='center';
 ctx.fillStyle='#e04545';ctx.font='bold 15px monospace';ctx.fillText('⚠  ONGEWENSTE LEVERING',500,py+54);
 ctx.fillStyle='#FFD700';ctx.font='900 '+(ex?29:40)+'px monospace';ctx.shadowColor='#B22222';ctx.shadowBlur=24;ctx.fillText(nm,500,py+(ex?92:102));ctx.shadowBlur=0;
 if(ex&&ex.sub){ctx.fillStyle='#e8ac1e';ctx.font='bold 13px monospace';ctx.fillText(ex.sub,500,py+114)}
 let zs=(k==='sorteerbaas'?.85:k==='voorganger'||k==='overwachter'?1:k==='p3000'||k==='retour'?1.3:ex?1.55:2)*(.4+.6*Math.min(1,tt*4));
 ctx.save();ctx.translate(500,py+(ex?180:192));ctx.scale(zs,zs);if(k==='sorteerbaas'&&bossReady()){ctx.imageSmoothingEnabled=false;ctx.drawImage(BOSS_IMG,0,0,192,144,-96,-72,192,144);ctx.imageSmoothingEnabled=true}else enemy({x:0,y:0,r:46,type:k==='voorganger'||k==='overwachter'?'boss':k==='p3000'||k==='retour'?'drone':k,hp:1,max:1,elite:k==='overwachter'?1:0,fast:k==='p3000'?1:0,retour:k==='retour'?1:0,phase:0,shoot:9,dive:0});ctx.restore();
 let dy=py+(ex?262:318);
 ctx.fillStyle='#9aa8a8';ctx.font='italic '+(ex?12.5:14)+'px monospace';desc.forEach((l,i)=>ctx.fillText(l,500,dy+i*(ex?16:20)));
 let rows=[['📦 Status',st,'#e04545'],['📍 Bestemming',best,'#fff'],['⚠️ Inhoud',inh,'#fff']];if(ex&&ex.lever)rows.push(['🚀 Levertijd',ex.lever,'#fff']);if(ex&&ex.contact)rows.push(['📡 Laatste contact',ex.contact,'#fff']);
 let ry=py+(ex?340:390),rs=ex?21:25;
 ctx.font='14px monospace';
 rows.forEach((L,i)=>{let y=ry+i*rs;ctx.textAlign='right';ctx.fillStyle='#FFD700';ctx.fillText(L[0]+' ▸',468,y);ctx.textAlign='left';ctx.font='bold 14px monospace';ctx.fillStyle=L[2];ctx.fillText(L[1],486,y);ctx.font='14px monospace'});
 if(ex&&ex.bob){let qy=py+447;ctx.fillStyle='#0a0e0e';ctx.fillRect(295,qy,410,64);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=1.5;ctx.strokeRect(295,qy,410,64);ctx.fillStyle='#FFD700';ctx.fillRect(295,qy,4,64);
  ctx.textAlign='center';ctx.fillStyle='#ffe9a8';ctx.font='italic 12px monospace';ex.bob.forEach((l,i)=>ctx.fillText(l,500,qy+20+i*16))}
 let bx=380,by=606,bw=240,bh=48,pulse=1+Math.sin(clock*4)*.04;
 ctx.textAlign='center';ctx.save();ctx.translate(bx+bw/2,by+bh/2);ctx.scale(pulse,pulse);ctx.translate(-bw/2,-bh/2);
 ctx.fillStyle='#14100b';ctx.fillRect(0,0,bw,bh);ctx.strokeStyle='#FFD700';ctx.lineWidth=2.5;ctx.strokeRect(0,0,bw,bh);
 ctx.fillStyle='#FFD700';ctx.font='bold 18px monospace';ctx.fillText('ZAAK GELEZEN',bw/2,bh/2+7);ctx.restore();ctx.globalAlpha=1}
// ================= V0.7 · STORY & CINEMATICS =================
let cine=null,cardT=0,introSeen=false;
try{introSeen=localStorage.getItem('ups-intro')==='seen'}catch{}
function markIntroSeen(){introSeen=true;try{localStorage.setItem('ups-intro','seen')}catch{}}
const mkShot=(scene,who,txt,dur,sfx,extra)=>Object.assign({scene,who,txt,dur,sfx},extra||{});
const INTRO_SHOTS=[
 mkShot('hall','Verteller','Dit is Johan.'),
 mkShot('hall','Verteller','34 jaar. Pakketbezorger.'),
 mkShot('hall','Verteller','Drie jaar zonder salarisverhoging.'),
 mkShot('hall','Verteller','Vandaag heeft hij een bedrijfsuitje.'),
 mkShot('hall','Olaf Mask','Dames en heren, vandaag schrijven we geschiedenis.'),
 mkShot('hall','Olaf Mask','De eerste intergalactische pakketdienst ter wereld!'),
 mkShot('hall','Olaf Mask','Onze revolutionaire technologie maakt het mogelijk om pakketten door het hele universum te bezorgen.'),
 mkShot('hall',null,null,1.4),
 mkShot('hall','Olaf Mask','En hij heeft twee bekerhouders.',null,'cheer'),
 mkShot('hall','Johan','Kut.'),
 mkShot('hall','Johan','Dat cadeau ligt nog in de bus.'),
 mkShot('lot',null,null,3.0,null,{walk:1}),
 mkShot('lot',null,null,.8,'klik'),
 mkShot('dash','Boordcomputer','Piloot gedetecteerd.'),
 mkShot('dash','Boordcomputer','Lanceringsprocedure gestart.'),
 mkShot('dash','Johan','Wat?'),
 mkShot('dash','Boordcomputer','Drie...',null,'tick'),
 mkShot('dash','Johan','Nee, nee, nee.'),
 mkShot('dash','Boordcomputer','Twee...',null,'tick'),
 mkShot('dash','Johan','IK MOET MORGEN GEWOON WERKEN!'),
 mkShot('dash','Boordcomputer','Eén.',null,'tick'),
 mkShot('dash',null,null,.5),
 mkShot('launch',null,null,2.4,'launch'),
 mkShot('earth','Olaf Mask','Wie de fuck is dat?'),
 mkShot('earth','Teamleider','Johan.'),
 mkShot('earth','Olaf Mask','Is hij gekwalificeerd?'),
 mkShot('earth','Teamleider','Hij heeft zijn rijbewijs B.'),
 mkShot('earth',null,null,2),
];
const MACH_SHOTS=[
 mkShot('mach1',null,null,4,'mach'),
 mkShot('mach2','Johan','Godverdomme...'),
 mkShot('mach2','Johan','Hoe zet ik dit ding in zijn achteruit?'),
 mkShot('mach2','Boordcomputer','Bestemming vastgesteld.'),
 mkShot('mach2','Johan','Welke bestemming?!'),
 mkShot('mach2','Boordcomputer','Bezorgadres onbekend.'),
 mkShot('mach3','Boordcomputer','Onbekende levensvormen gedetecteerd.'),
 mkShot('mach3','Boordcomputer','Defensiesysteem geactiveerd.',null,null,{arm:1}),
 mkShot('mach3','Johan','Waarom zit er een raket op mijn dak?'),
 mkShot('mach3',null,null,1.2),
];
const LOGO_SHOT=mkShot('logo',null,null,4.2,'logo');
const START_SHOTS=[LOGO_SHOT,...MACH_SHOTS];
const STORY_SHOTS=[...INTRO_SHOTS,...MACH_SHOTS,LOGO_SHOT];
// ---- pixelart-helpers ----
function pixman(x,y,o={}){ctx.save();let s=o.s||1;ctx.translate(x,y+18*s);ctx.scale(s,s);x=0;y=-18;let k=o.walk?Math.sin(o.walk*10)*1.5:0;
 ctx.fillStyle=o.pants||'#241a10';ctx.fillRect(x-4,y+10+k,4,8);ctx.fillRect(x+1,y+10-k,4,8);
 ctx.fillStyle=o.shirt||'#4a2c15';ctx.fillRect(x-5,y-2,10,13);
 if(o.cheer){ctx.fillRect(x-9,y-10,3,8);ctx.fillRect(x+6,y-10,3,8);ctx.fillStyle=o.skin||'#EC9A60';ctx.fillRect(x-9,y-12,3,2);ctx.fillRect(x+6,y-12,3,2)}
 else ctx.fillRect(x-7,y-1,3,10),ctx.fillRect(x+4,y-1,3,10);
 ctx.fillStyle=o.skin||'#EC9A60';ctx.fillRect(x-4,y-10,8,8);
 if(o.hair){ctx.fillStyle=o.hair;ctx.fillRect(x-4,y-13,8,4)}
 if(o.cap){ctx.fillStyle=o.cap;ctx.fillRect(x-5,y-14,10,5);ctx.fillRect(x-5,y-10,2,2)}ctx.restore()}
function vanSide(x,y,proto,t){ctx.fillStyle='#000';ctx.fillRect(x-51,y-58,102,44);
 ctx.fillStyle='#4a2c15';ctx.fillRect(x-50,y-57,100,42);
 ctx.fillStyle='#ffb500';ctx.fillRect(x-50,y-22,100,3);
 ctx.fillStyle='#5a3418';ctx.fillRect(x+28,y-47,22,32);
 ctx.fillStyle='#7ae0ea';ctx.fillRect(x+33,y-44,12,11);ctx.strokeStyle='#14100b';ctx.strokeRect(x+33,y-44,12,11);
 ctx.strokeStyle='#14100b';ctx.strokeRect(x+16,y-47,12,32);
 ctx.fillStyle='#8a6a20';ctx.fillRect(x-16,y-42,14,16);ctx.fillStyle='#FFD700';ctx.fillRect(x-14,y-40,10,12);ctx.fillStyle='#4a2c15';ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillText('UPS',x-9,y-31);
 ctx.fillStyle='#0a0a0a';ctx.fillRect(x-40,y-16,17,17);ctx.fillRect(x+20,y-16,17,17);
 ctx.fillStyle='#5a6470';ctx.fillRect(x-35,y-11,7,7);ctx.fillRect(x+25,y-11,7,7);
 ctx.fillStyle='#FFD700';ctx.fillRect(x+48,y-32,3,5);ctx.fillStyle='#B22222';ctx.fillRect(x-52,y-32,3,5);
 if(proto){ctx.fillStyle='#8a95a0';ctx.fillRect(x-38,y-70,9,13);ctx.fillRect(x+2,y-70,9,13);
  ctx.fillStyle='#B22222';ctx.fillRect(x-38,y-74,9,5);ctx.fillRect(x+2,y-74,9,5);
  ctx.fillStyle='#5a6470';ctx.fillRect(x+30,y-66,3,10);ctx.fillStyle=Math.floor(t*4)%2?'#ff3030':'#400808';ctx.fillRect(x+29,y-71,5,5);
  ctx.fillStyle='#3a3a3a';ctx.fillRect(x-56,y-14,8,5)}}
const portraits={};
function mkPortrait(fn){let cv=document.createElement('canvas');cv.width=48;cv.height=48;let g=cv.getContext('2d');g.imageSmoothingEnabled=false;fn(g);return cv}
portraits['Johan']=faceCv;
portraits['Olaf Mask']=mkPortrait(g=>{g.fillStyle='#FBC478';g.fillRect(10,10,28,30);g.fillStyle='#FFD700';g.fillRect(10,4,28,8);g.fillRect(10,10,4,6);g.fillRect(34,10,4,6);g.fillStyle='#111';g.fillRect(12,22,10,6);g.fillRect(26,22,10,6);g.fillRect(22,24,4,2);g.fillStyle='#fff';g.fillRect(14,23,2,2);g.fillStyle='#AB4A30';g.fillRect(20,34,8,2);g.fillStyle='#2F4F4F';g.fillRect(6,40,36,8)});
portraits['Boordcomputer']=rasterCv({cols:{K:'#1a0e06',B:'#6b3a1f',O:'#8a5432',D:'#3a2010',Y:'#e8ac1e',G:'#FFD700',L:'#ffc94d',T:'#a86a10',R:'#c02828',V:'#30c838',C:'#e8d8b8',W:'#fff',P:'#b47850'},rows:'................................................/...........................KOPB................./.......................KKKKKOBBB................/.....................BBBBBBBBBKO................/................KKKPBBKGGGGK.BBKOBK............./...............KOPPBGGKKKKK.GBBBDOBBB.........../..............KPPBBBGKKKKKKKYBBBDOBBBB........../..............PPPBBKYGGGYKBDYBBBBKBBBB........../.............PPPBBBKKGGGKKGBYBBBBKOBBBBB......../.............OPBBBBKKGGGGKGKYBBBBBBBBBBB......../.............OBBBBBKGKKGKKKGDBBBBBBBBBBB......../........K.K.KKKBBBBBBGGKKKGKBBBBBBBBBPBBB......./.......PPPPOOOOOOO..BBKGGKBBBBBBBBBBBBBBB......./....PPOOOOOOOOOOOOOOOB.BBDDDDDDDDDBBBBBBD......./...P..KKD...OPPOOOOOOOODBDDDDD...DDDDDBBD......./..P.DDDDDDD..OOPOOOOBBBDOOBOOOOOOOOOOB..DD....../..DDDDDDDD..BBD.OOO...GGGGGGGGGGGGGGGGOOB......./...DDDDDD.BBYYYYTTTBBBBBBBBBBBBBBBBBBTGOOO....../....DDDD..BGDD.......................BGGOO......./.........BGB..KKKKKKKKKKKKKKKKKKKKKKKDBGOB......./........OOGB.KKKKKKKKKKKKKKKKKKKKKKKK.BGOB....../........OYGBKKKKKKKKKKKKKKKKKKKYYGGKK.BGOB....../.......OOGGBKKKKKKKKKKKKKKKKKGGGKKKGKKDGOBB...../.......OBGO.KKGGGGGGGGGGKK.KGKKKKKKKKKDGOBB...../.......OOGB.KKKKKKKKKKKKKKKKKKKKKKKKKKDGOBB...../.......OOGB.KGGGGGGGGGGGKKKGGGGGGGGGGKDGOBB...../.......OOGB.KKYYYYGGGKKKKKKYGGGGGGKGK.DGOOB...../.......BOGB.KKGGGGGGGKKK.KKGGGGGGGKGKKDGTOB...../.......BOGB.KKKGGGGGGGGKKKKKGGGGGGGGKKDGGOB...../.......BOGB.KKKOOOOOTKKKKKKKKOTTOOBKKKBGGOBB..../......BBOGBKKKKKKDDDKKKKKKKKKKKDDK.K.KBGGOBB..../......BBOGBKKKKKKKKKKKKK...KKKKKKKKKKKBGGOBB..../......BBOGB.KKKK..K.KKKKKKKKKKKKKKKKKKBGGBBB..../......BBOGB.KKKKKKKKKKKKKKKKKKKKKKKKK.BTGBBB..../......BBTGBB..KKKKKKKKKKKKKKKKKKKKK..BBGGBBB..../......DBOYGBBBBBBBBBBBBBBBBBBBBBBBBBBBTGOBBD..../......DBBOGGGGGGGGGGGGGGGGGGGGGGGGGGGGGOBBDD..../.......BBBOOOOOOOOOBBOOOBBOOOBBOOOOOOOOBBBD...../.......DBBO.PRR.O.PPPPPOPPPOPPPOOO.KKOOBBB....../.......DDBO.RRR.OBBBBBBBBBBBBBBBOOKVVOOBBD....../.......YDBO.RRR.OB..DCCCCCPP...BOO...OOBDY....../.......YYDOBKKKBOBBBDCWKDDCC.BBBOOOOOOODYY....../.......DBYGGGGGGGDKKDCCCCCCC.KKKGGGGGGGYYD....../........DDTTTTTTTTTTDD..D.DKBTTTTTTTOTOBD......./.........DB....OBBBBBBBBBBBBBBBPB....BBDK......./.........DO....BBBBBPBBBBBBBBBPBB....OOD......../...........O...BBBBBBBBBBBBBBBBBB....O........../................................................'.split('/')});
portraits['Teamleider']=mkPortrait(g=>{g.fillStyle='#EC9A60';g.fillRect(10,12,28,28);g.fillStyle='#4a2c15';g.fillRect(10,4,28,8);g.fillRect(6,10,36,4);g.fillStyle='#14100b';g.fillRect(14,22,6,3);g.fillRect(28,22,6,3);g.fillStyle='#642E1C';g.fillRect(16,32,16,4);g.fillStyle='#4a2c15';g.fillRect(8,40,32,8)});
portraits['Verteller']=mkPortrait(g=>{g.fillStyle='#0d1414';g.fillRect(8,8,32,32);g.strokeStyle='#FFD700';g.strokeRect(8,8,32,32);g.fillStyle='#FFD700';g.font='bold 22px monospace';g.textAlign='center';g.fillText('◆',24,32)});
// ---- scènes ----
function sceneHall(t,sh){ctx.save();ctx.translate(Math.sin(clock*.5)*4,Math.cos(clock*.4)*2);
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a1216');g.addColorStop(1,'#000');ctx.fillStyle=g;ctx.fillRect(-30,-30,W+60,H+60);
 ctx.fillStyle='#0a1010';ctx.fillRect(-30,470,W+60,H-440);
 ctx.strokeStyle='#14201f';for(let x=40;x<W;x+=96){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,470);ctx.stroke()}
 ctx.fillStyle='#0d1a1a';ctx.fillRect(310,60,380,180);ctx.strokeStyle='#FFD700';ctx.lineWidth=3;ctx.strokeRect(310,60,380,180);
 ctx.fillStyle='#FFD700';ctx.font='bold 34px monospace';ctx.textAlign='center';ctx.fillText('SPACEEXPRESS',500,128);
 ctx.fillStyle='#B22222';ctx.font='bold 15px monospace';ctx.fillText('INTERGALACTISCHE PAKKETBEZORGING',500,156);
 ctx.fillStyle='#c9d0d8';ctx.fillRect(490,180,20,30);poly([[490,180],[510,180],[500,168]],'#B22222');ctx.fillStyle='#FFD700';ctx.fillRect(494,210,12,7);
 ctx.fillStyle='#101a1a';ctx.fillRect(400,262,200,24);ctx.strokeStyle='#2F4F4F';ctx.strokeRect(400,262,200,24);
 ctx.globalAlpha=.12;poly([[470,262],[530,262],[560,470],[440,470]],'#FFD700');ctx.globalAlpha=1;
 pixman(500,234,{s:1.5,shirt:'#2F4F4F',pants:'#101010',hair:'#FFD700',skin:'#FBC478'});
 let cheer=sh.sfx==='cheer'||cine.cheer;
 for(let i=0;i<8;i++){if(i===4)continue;let x=175+i*90;pixman(x,548+Math.sin(i*1.7)*4,{s:1.25,shirt:'#5a3a1a',pants:'#1a120b',cap:'#3a2410',cheer,walk:cheer?t+i:0})}
 pixman(535,548,{s:1.25,shirt:'#7a5a30',pants:'#1a120b',cap:'#4a2c15'});
 if(sh.who==='Verteller'){let b=Math.sin(clock*4)*3;poly([[526,508+b],[544,508+b],[535,519+b]],'#FFD700')}
 ctx.restore()}
function sceneLot(t,sh){let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c1620');g.addColorStop(.6,'#06090d');g.addColorStop(1,'#000');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#101010';ctx.fillRect(0,430,W,H-430);
 ctx.strokeStyle='#2F4F4F';for(let i=0;i<9;i++)ctx.strokeRect(70+i*105,455,84,150);
 ctx.save();ctx.translate(320,565);ctx.scale(1.35,1.35);vanSide(0,0,false,t);
 ctx.save();ctx.beginPath();ctx.rect(33,-44,12,11);ctx.clip();ctx.fillStyle='#EC9A60';ctx.fillRect(33,-44,12,11);ctx.fillStyle='#fff';ctx.fillRect(36,-41,2,3);ctx.fillRect(40,-41,2,3);ctx.fillStyle='#000';ctx.fillRect(36,-40,2,1);ctx.fillRect(40,-40,2,1);ctx.strokeStyle='#000';ctx.beginPath();ctx.arc(39,-36,1.8,0,7);ctx.stroke();ctx.restore();ctx.restore();
 ctx.save();ctx.translate(680,565);ctx.scale(1.35,1.35);vanSide(0,0,true,t);ctx.restore();
 if(sh.walk){let wx=Math.min(100+t*240,620);if(wx<=620)pixman(wx,588,{s:1.4,shirt:'#7a5a30',pants:'#1a120b',cap:'#4a2c15',walk:t});
  if(t>2.1){ctx.fillStyle='#000';ctx.fillRect(698,502,20,44)}}}
function sceneDash(t,sh){ctx.fillStyle='#040808';ctx.fillRect(0,0,W,H);
 let warn=Math.floor(t*3)%2;
 ctx.fillStyle=warn?'#200a0a':'#140707';ctx.fillRect(140,60,720,320);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=4;ctx.strokeRect(140,60,720,320);
 ctx.fillStyle=warn?'#B22222':'#5a1010';ctx.font='bold 26px monospace';ctx.textAlign='center';ctx.fillText('WAARSCHUWING',500,110);
 ctx.fillStyle='#0d1414';ctx.fillRect(0,400,W,H-400);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,400);ctx.lineTo(W,400);ctx.stroke();
 for(let i=0;i<12;i++){ctx.fillStyle=Math.floor(t*6+i)%3===0?'#FFD700':'#2a2000';ctx.fillRect(170+i*55,430,20,12)}
 for(let i=0;i<8;i++){ctx.fillStyle=Math.floor(t*4+i)%4===0?'#B22222':'#3a0a0a';ctx.fillRect(230+i*65,455,16,10)}
 ctx.strokeStyle='#241a10';ctx.lineWidth=10;ctx.beginPath();ctx.arc(500,700,110,Math.PI*1.1,Math.PI*1.9);ctx.stroke();
 ctx.fillStyle='#000';ctx.fillRect(370,480,260,110);ctx.strokeStyle='#FFD700';ctx.lineWidth=2;ctx.strokeRect(370,480,260,110);
 let d=sh.txt==='Drie...'?'3':sh.txt==='Twee...'?'2':sh.txt==='Eén.'?'1':null;
 if(d){ctx.fillStyle='#B22222';ctx.font='bold 80px monospace';ctx.fillText(d,500,568)}
 else{ctx.fillStyle='#FFD700';ctx.font='bold 17px monospace';ctx.fillText('SPACEEXPRESS OS',500,512);ctx.fillStyle='#B22222';ctx.font='bold 15px monospace';ctx.fillText('LANCEERPROCEDURE ACTIEF',500,545)}}
function sceneLaunch(t){let g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#000');g.addColorStop(.7,'#200808');g.addColorStop(1,'#3a1010');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();let shk=Math.min(1,t*3)*9;ctx.translate(rand(-shk,shk),rand(-shk,shk));
 for(let s of stars){let yy=(s.y+t*900)%H;ctx.globalAlpha=.6;ctx.fillStyle='#ffebb4';ctx.fillRect(s.x,yy,2,7)}ctx.globalAlpha=1;
 let by=520-t*t*430;
 poly([[478,by+52],[522,by+52],[500+rand(-7,7),by+140+rand(0,40)]],'#B22222');
 poly([[486,by+52],[514,by+52],[500+rand(-4,4),by+112+rand(0,30)]],'#FFD700');
 ctx.translate(500,by);ctx.rotate(-Math.PI/2);vanSide(0,0,true,t);
 ctx.restore();
 if(t<.3){ctx.globalAlpha=Math.max(0,1-t*3.4);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}}
function sceneEarth(t){ctx.fillStyle='#020404';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#060c14';ctx.fillRect(240,80,520,340);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=5;ctx.strokeRect(240,80,520,340);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(500,80);ctx.lineTo(500,420);ctx.stroke();
 for(let i=0;i<40;i++){let sx=250+(i*97)%500,sy=95+(i*61)%310;ctx.globalAlpha=.3+.5*((i*7)%10)/10;ctx.fillStyle='#ffebb4';ctx.fillRect(sx,sy,2,2)}ctx.globalAlpha=1;
 let p0=Math.min(1,t/3);ctx.strokeStyle='#FFD700';ctx.lineWidth=2;ctx.globalAlpha=1-p0*.5;ctx.beginPath();ctx.moveTo(500+p0*120,400-p0*280);ctx.lineTo(508+p0*120,418-p0*280);ctx.stroke();ctx.globalAlpha=1;
 ctx.fillStyle='#000';ctx.fillRect(400,470,60,120);ctx.fillRect(412,436,36,40);ctx.fillRect(540,480,50,110);ctx.fillRect(550,452,30,36);
 ctx.fillStyle='#0d1414';ctx.fillRect(0,560,W,160)}
function sceneLogo(t){ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.textAlign='center';
 ctx.globalAlpha=Math.min(1,t/1.1);ctx.fillStyle='#FFD700';ctx.font='900 110px monospace';ctx.fillText('U.P.S.',500,330);ctx.font='bold 26px monospace';ctx.fillText('U N P A I D   P L A N E T   S A V E R',500,382);
 ctx.globalAlpha=Math.max(0,Math.min(1,(t-1.7)/1.1));ctx.fillStyle='#9aa8a8';ctx.font='italic 20px monospace';ctx.fillText('An unfortunate delivery.',500,442);ctx.globalAlpha=1}
const warp=Array.from({length:110},()=>({a:rand(0,6.283),o:rand(0,1)}));
function sceneMach1(t){ctx.fillStyle='#000208';ctx.fillRect(0,0,W,H);
 for(let s of stars){ctx.globalAlpha=s.a*Math.min(1,t/2.5);ctx.fillStyle='#ffebb4';ctx.fillRect(s.x,s.y,s.r,s.r)}ctx.globalAlpha=1;
 let er=Math.max(140,950-t*230),ey=H+er*.55+t*70;
 let eg=ctx.createRadialGradient(500,ey-er*.5,40,500,ey,er);eg.addColorStop(0,'#35555c');eg.addColorStop(.7,'#1c3038');eg.addColorStop(1,'#0a1414');
 ctx.fillStyle=eg;ctx.beginPath();ctx.arc(500,ey,er,0,7);ctx.fill();
 ctx.strokeStyle='rgba(120,200,255,'+Math.max(0,.6-t*.2)+')';ctx.lineWidth=5;ctx.beginPath();ctx.arc(500,ey,er,Math.PI*1.1,Math.PI*1.9);ctx.stroke();
 ctx.fillStyle='rgba(220,235,235,'+Math.max(0,.5-t*.15)+')';for(let i=0;i<9;i++)ctx.fillRect(120+i*105,ey-er+40+((i*53+t*90)%(er*.4)),70,9);
 ctx.save();ctx.translate(rand(-1.5,1.5)-t,rand(-2,2));
 let fl=70+t*30+rand(0,15);poly([[462,495],[538,495],[500+rand(-8,8),495+fl]],'#B22222');poly([[475,495],[525,495],[500+rand(-5,5),495+fl*.7]],'#FFD700');
 ship(500,420,1.1);ctx.restore()}
function sceneMach2(t,sh){ctx.fillStyle='#010208';ctx.fillRect(0,0,W,H);
 let sp=sh.fast?1:Math.min(1,t/2.5);
 ctx.save();ctx.translate(500,340);
 for(let s of warp){let d=((s.o+t*.9)%1)*640,l=40+d*.35*sp;ctx.globalAlpha=Math.min(1,d/300)*Math.min(1,sp+.3);ctx.strokeStyle=Math.random()<.12?'#FFD700':'#cfe8ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(Math.cos(s.a)*d,Math.sin(s.a)*d);ctx.lineTo(Math.cos(s.a)*(d+l),Math.sin(s.a)*(d+l));ctx.stroke()}
 ctx.restore();ctx.globalAlpha=1;
 if(!cine.rocks)cine.rocks=Array.from({length:7},()=>({x:rand(0,W),y:rand(-H,0),s:rand(12,30),v:rand(500,900),a:rand(0,6)}));
 for(let r of cine.rocks){r.y+=r.v/60;r.x+=Math.sin(r.a)*1.5;poly([[r.x-r.s,r.y],[r.x,r.y-r.s*.8],[r.x+r.s,r.y],[r.x+r.s*.6,r.y+r.s*.7],[r.x-r.s*.6,r.y+r.s*.7]],'#2a1a12','#4a2c15',2);if(r.y>H+60){r.y=-rand(40,400);r.x=rand(0,W)}}
 let shk=3+Math.sin(t*30)*2;ctx.save();ctx.translate(rand(-shk,shk),rand(-shk,shk));
 let fl=110+rand(0,25);poly([[455,500],[545,500],[500+rand(-10,10),500+fl]],'#B22222');poly([[470,500],[530,500],[500+rand(-6,6),500+fl*.75]],'#FFD700');
 ship(500,420,1.15);ctx.restore();
 let mach=sh.fast?9:Math.min(9,1+Math.floor(t*2.4));
 ctx.fillStyle='#FFD700';ctx.font='bold 34px monospace';ctx.textAlign='left';ctx.fillText('MACH '+mach,40,70);
 ctx.fillStyle='#B22222';ctx.font='bold 13px monospace';ctx.fillText('SNELHEID KRITIEK',40,92);
 ctx.fillStyle='#0d1414';ctx.fillRect(40,102,140,8);ctx.fillStyle='#B22222';ctx.fillRect(40,102,140*mach/9,8)}
function sceneMach3(t){spaceBg();
 ctx.globalAlpha=Math.max(0,1-t*1.3);ctx.strokeStyle='#cfe8ff';ctx.lineWidth=1.5;for(let s of warp){let d=((s.o+t*.9)%1)*640;ctx.beginPath();ctx.moveTo(500+Math.cos(s.a)*d,340+Math.sin(s.a)*d);ctx.lineTo(500+Math.cos(s.a)*(d+30),340+Math.sin(s.a)*(d+30));ctx.stroke()}ctx.globalAlpha=1;
 let k=Math.min(1,t/1.6),e=1-(1-k)*(1-k),sy=380+(620-380)*e;
 ctx.save();ctx.translate(rand(-2,2)*(1-e),rand(-2,2)*(1-e));
 let ty=sy+68,fl=(1-e)*90+50;poly([[468,ty],[532,ty],[500+rand(-6,6),ty+fl]],'#B22222');poly([[480,ty],[520,ty],[500+rand(-4,4),ty+fl*.7]],'#FFD700');
 ship(500,sy,1);ctx.restore()}
// ---- dialoog & engine ----
function wrapText(txt,x,y,mw,lh){let words=txt.split(' '),line='',yy=y;for(let w of words){let t2=line?line+' '+w:w;if(ctx.measureText(t2).width>mw){ctx.fillText(line,x,yy);line=w;yy+=lh}else line=t2}ctx.fillText(line,x,yy)}
function dlg(sh,t){let n=Math.min(sh.txt.length,Math.floor(t*55)),bx=70,by=H-140,bw=W-140,bh=110;
 ctx.fillStyle='rgba(13,20,20,.93)';ctx.fillRect(bx,by,bw,bh);ctx.strokeStyle='#FFD700';ctx.lineWidth=2;ctx.strokeRect(bx,by,bw,bh);ctx.strokeStyle='#2F4F4F';ctx.lineWidth=1;ctx.strokeRect(bx+4,by+4,bw-8,bh-8);
 let pr=portraits[sh.who];if(pr)ctx.drawImage(pr,bx+16,by+19,64,sh.who==='Johan'?72:64);
 ctx.fillStyle='#FFD700';ctx.font='bold 14px monospace';ctx.textAlign='left';ctx.fillText(sh.who.toUpperCase(),bx+96,by+26);
 ctx.fillStyle='#f0e8d0';ctx.font='17px monospace';wrapText(sh.txt.slice(0,n),bx+96,by+54,bw-130,22);
 if(n>=sh.txt.length){ctx.fillStyle=Math.floor(clock*2)%2?'#FFD700':'#8a7a00';ctx.fillText('▶',bx+bw-24,by+bh-16)}}
const CINE_SCENES={hall:sceneHall,lot:sceneLot,dash:sceneDash,launch:sceneLaunch,earth:sceneEarth,logo:sceneLogo,mach1:sceneMach1,mach2:sceneMach2,mach2f:sceneMach2,mach3:sceneMach3};
function drawCine(){let sh=cine.shots[cine.i];if(!sh)return;
 CINE_SCENES[sh.scene](cine.sceneT,sh.scene==='mach2f'?Object.assign({},sh,{fast:1}):sh);
 if(cine.fade>0){ctx.globalAlpha=Math.min(1,cine.fade*2.4);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
 if(sh.txt)dlg(sh,cine.t);
 ctx.fillStyle='#5a7070';ctx.font='12px monospace';ctx.textAlign='right';ctx.fillText('Spatie/klik = verder · ESC vasthouden = overslaan · P = pauze',W-20,26);
 if(cine.esc>0){ctx.strokeStyle='#FFD700';ctx.lineWidth=3;ctx.beginPath();ctx.arc(W-40,42,10,-Math.PI/2,-Math.PI/2+cine.esc/.7*6.283);ctx.stroke()}
 if(cine.paused){ctx.fillStyle='#000a';ctx.fillRect(0,0,W,H);ctx.fillStyle='#FFD700';ctx.font='bold 30px monospace';ctx.textAlign='center';ctx.fillText('PAUZE',500,360)}
 ctx.textAlign='left'}
function cineSfx(n){if(!sound)return;try{unlockEffects();if(!audio)return;
 if(n==='klik'){beep(160,.06,'square',.07);setTimeout(()=>beep(90,.08,'square',.05),70)}
 else if(n==='tick')beep(880,.09,'square',.05);
 else if(n==='cheer')for(let i=0;i<10;i++)setTimeout(()=>beep(rand(500,1400),.04,'square',.018),i*60);
 else if(n==='logo'){beep(220,.5,'triangle',.05);setTimeout(()=>beep(330,.5,'triangle',.05),200);setTimeout(()=>beep(440,.7,'triangle',.05),420)}
 else if(n==='launch'||n==='mach'){let len=1.6,buf=audio.createBuffer(1,audio.sampleRate*len,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.min(1,(d.length-i)/(d.length*.6));let src=audio.createBufferSource(),gn=audio.createGain(),f=audio.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(180,audio.currentTime);f.frequency.exponentialRampToValueAtTime(n==='mach'?1600:700,audio.currentTime+len*.8);gn.gain.value=.45;src.buffer=buf;src.connect(f);f.connect(gn);gn.connect(audio.destination);src.start()}
 }catch{}}
function startCine(shots,onDone){cine={shots:shots.map(s=>({...s})),i:0,t:0,sceneT:0,esc:0,paused:false,fade:.7,blip:0,rocks:null,cheer:0,onDone};state='cine';stopMusic();$('#overlay').classList.add('hidden');$('#upgrade').classList.add('hidden');keys.delete('Space');keys.delete('Enter');pressed=false;pointer=null;armed=false}
function cineEnd(){if(!cine)return;let f=cine.onDone;cine=null;f&&f()}
function cineStep(){cine.i++;cine.t=0;cine.fade=.35;cine.blip=0;if(cine.i>=cine.shots.length){cineEnd();return}if(cine.shots[cine.i].scene!==cine.shots[cine.i-1].scene)cine.sceneT=0}
function cineNext(){if(!cine||cine.paused)return;let sh=cine.shots[cine.i];if(sh.txt&&Math.floor(cine.t*55)<sh.txt.length){cine.t=sh.txt.length/55+.01;beep(900,.03,'square',.018);return}cineStep()}
function updateCine(dt){if(cine.paused)return;cine.t+=dt;cine.sceneT+=dt;cine.fade=Math.max(0,cine.fade-dt);
 if(keys.has('Escape')){cine.esc+=dt;if(cine.esc>=.7){cineEnd();return}}else cine.esc=0;
 let sh=cine.shots[cine.i];if(!sh)return;
 if(sh.sfx&&!sh.played){sh.played=1;cineSfx(sh.sfx);if(sh.sfx==='cheer')cine.cheer=1}if(sh.arm)armed=true;
 if(sh.txt){let n=sh.txt.length,shown=Math.floor(cine.t*55);cine.blip-=dt;if(shown>0&&shown<=n&&cine.blip<=0){cine.blip=.06;beep(sh.who==='Boordcomputer'?rand(320,380):rand(150,200),.02,'square',.011)}
  if(shown>=n&&cine.t>=(sh.dur||n/55+1.3))cineStep()}
 else if(cine.t>=(sh.dur||1))cineStep()}
function enterLevelCard(){score=0;wave=1;hull=100;mods={};raketAtStart=raketMax;orbs=[];shield=0;shieldMax=0;kartonHp=0;introduced={};monsterIntro=null;reinforce=0;subwave=0;p={x:500,y:620};shots=[];enemyShots=[];enemies=[];drops=[];particles=[];elapsed=0;invul=0;fireTimer=0;transition=0;banner='';cardT=3;state='levelcard';hud();loadout()}
function runIntro(){startCine(STORY_SHOTS,showMenu)}
function runStart(){startCine(START_SHOTS,()=>{markIntroSeen();enterLevelCard()});unlockEffects();playMusic()}
function runBrief(){runStart()}
function startRun(){runStart()}
function syncSetLabels(){let m=$('#set-music'),s=$('#set-sound');if(m)m.textContent='Muziek: '+(musicEnabled?'aan':'uit');if(s)s.textContent='Effecten: '+(sound?'aan':'uit')}
$('#cont').onclick=()=>{hasMission?resumeMission():runBrief()};
$('#intro').onclick=runIntro;
$('#settings').onclick=()=>{let r=$('#settings-row');r.hidden=!r.hidden;syncSetLabels()};
$('#set-music').onclick=()=>{musicButton.onclick();syncSetLabels()};
$('#set-sound').onclick=()=>{$('#sound').onclick();syncSetLabels()};
syncSetLabels();
const BESTIARY={drone:{n:'POSTDUIF3000',s:'Project F.L.A.P. — Prototype 01',d:'Ontwikkeld door Olaf Mask om pakketjes binnen 24 uur te bezorgen.',hp:30,con:15,atk:[['📦 Pakketworp','20 dmg'],['⚠ Zwaar — 20 kg','30 dmg + explosie 8×10']]},
 p3000:{n:'POSTDUIF3000 — EXPRESS',s:'Project F.L.A.P. — Prototype 02',d:'Bezorgt binnen enkele seconden op het verkeerde adres.',hp:80,con:15,atk:[['📮 Brievenbus-burst','3×5 dmg'],['💨 Dash','2s charge · 680 px/s'],['Verenvlaag bij vernietiging','5 dmg · 130 px']]},
 retour:{n:'POSTDUIF3000 — RETOUR',s:'Project F.L.A.P. — Prototype 03',d:'Neemt al 847 dagen dezelfde rotonde om geweigerde pakketten terug te brengen.',hp:50,con:15,atk:[['🔄 Collectieve aanval','spiraal · 5s immuun'],['📦 Retour afzender','15 dmg boemerang'],['🌀 Sorteerfout','4×10 dmg']]},
 swift:{n:'FLINKER',s:'Kristalscherp brokstuk',d:'Beweegt sneller dan het bezorgbeleid toelaat.',hp:1,con:15,atk:[['🔴 Energiebol','12 dmg'],['💨 Snelle duik','botsing 15']]},
 guard:{n:'VOOGD',s:'Gepantserde barrière',d:'Weigert elke retourzending.',hp:3,con:25,atk:[['🔴 Energiebol','12 dmg'],['🛡 Pantser','botsing 25']]},
 sorteerbaas:{n:'DE SORTEERBAAS',s:'Mini-boss · diepte 05',d:'Geïmproviseerde vliegende sorteerband met bestuurder.',hp:350,con:25,atk:[['📦 Bezorging','10 dmg'],['📦 Waaier','3×10 dmg'],['📦 Salvo','5×10 dmg'],['🌀 Sorteerstoring','7×10 ×2'],['💨 Mankement','dash + 3×10']]},
 overwachter:{n:'OVERWACHTER',s:'Eindbaas · diepte 10',d:'De laatste controlepost tussen jou en thuis.',hp:175,con:35,atk:[['🔴 Bol-spray','6×12 dmg'],['🛡 Pantser','botsing 35']]}};
let beastSeen={};try{(JSON.parse(localStorage.getItem('ups-bestiary')||'[]')).forEach(k=>beastSeen[k]=1)}catch{}
function unlockBeast(k){if(!beastSeen[k]){beastSeen[k]=1;try{localStorage.setItem('ups-bestiary',JSON.stringify(Object.keys(beastSeen)))}catch{}}}
function beastSprite(cv,k){let g=cv.getContext('2d');g.imageSmoothingEnabled=false;if(k==='sorteerbaas'){if(bossReady())g.drawImage(BOSS_IMG,0,0,192,144,2,10,60,45);return}let old=ctx;ctx=g;ctx.save();ctx.translate(32,34);let boss=k==='voorganger'||k==='overwachter';ctx.scale(boss?.3:1.05,boss?.3:1.05);try{enemy({x:0,y:0,r:46,type:boss?'boss':k==='p3000'||k==='retour'?'drone':k,hp:1,max:1,elite:k==='overwachter'?1:0,fast:k==='p3000'?1:0,retour:k==='retour'?1:0,phase:0,shoot:9,dive:0})}catch(e){}ctx.restore();ctx=old}
function openHatseGuide(){
 const list=$('#hatse-items');
 list.replaceChildren();
 for(const tier of ['common','uncommon','rare','epic']){
  for(const u of UPGRADES.filter(item=>item.rarity===tier)){
   const row=document.createElement('li');
   row.className='r-'+tier;
   const locked=u.raket && u.raket>raketMax;
   const limit=u.id==='karton'?'1 actief':u.max+'×';
   const info=locked?'Versla de baas van level '+(u.raket===3?5:10):
     u.raket>2?'Vrijgespeeld · vereist raket '+(u.raket-1):'Vanaf de start';
   row.innerHTML='<canvas width="48" height="48"></canvas><div><small>'+tier+' · '+limit+'</small><strong>'+u.name+'</strong><div>'+u.desc+'</div><small>'+info+'</small></div>';
   upIcon(row.firstChild,u);
   list.append(row);
  }
 }
 $('#hatse-guide').showModal();
 list.scrollTop=0;
}
$('#hatse-btn').onclick=openHatseGuide;
function openBestiary(){let box=$('#bestiary-list');box.innerHTML='';let n=0;for(let k in BESTIARY)if(beastSeen[k])n++;
 $('#bestiary-count').textContent=n+' / '+Object.keys(BESTIARY).length+' geregistreerd';
 let i=0;for(let k in BESTIARY){let b=BESTIARY[k],seen=beastSeen[k],div=document.createElement('div');div.className='beast'+(seen?'':' locked');div.style.animationDelay=(i++*.07)+'s';
  let cv=document.createElement('canvas');cv.width=64;cv.height=64;if(seen)beastSprite(cv,k);else{let g=cv.getContext('2d');g.fillStyle='#0d1414';g.fillRect(0,0,64,64);g.fillStyle='#2F4F4F';g.font='bold 28px monospace';g.textAlign='center';g.fillText('?',32,42)}
  let inf=document.createElement('div');inf.className='info';
  if(seen)inf.innerHTML='<div class="idx">AANTEKENING '+String(i).padStart(2,'0')+'</div><b>'+b.n+'</b><div class="sub">'+b.s+'</div><div class="desc">'+b.d+'</div><div class="stats"><span><i>HP</i><em>'+b.hp+'</em></span><span><i>CONTACT</i><em>'+b.con+' dmg</em></span>'+b.atk.map(a=>'<span><i>'+a[0]+'</i><em>'+a[1]+'</em></span>').join('')+'</div>';
  else inf.innerHTML='<div class="idx">AANTEKENING '+String(i).padStart(2,'0')+'</div><b>???</b><div class="sub">Nog niet aangetroffen</div><div class="desc">Onbekende zending. Overleef lang genoeg om hem te registreren.</div>';
  let stripe=document.createElement('div');stripe.className='stripe';let inner=document.createElement('div');inner.className='inner';inner.appendChild(cv);inner.appendChild(inf);div.appendChild(stripe);div.appendChild(inner);box.appendChild(div)}}
$('#bestiary-btn').onclick=()=>{openBestiary();document.querySelector('#overlay .panel').hidden=true;$('#bestiary-panel').hidden=false};
$('#bestiary-back').onclick=()=>{$('#bestiary-panel').hidden=true;document.querySelector('#overlay .panel').hidden=false};
let last=performance.now();function loop(now){let dt=Math.min(.04,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
