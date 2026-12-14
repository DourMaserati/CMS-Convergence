'use strict';
/* CMS Toons: Convergence: fighting engine.
   Plays like KOF / Fatal Fury / Street Fighter: 60 fps frame data, hit stop, chains and cancels,
   motion specials, supers on a 3-stock gauge, throws, rolls, runs, hops, high/low/overhead guard.
   Buttons: X = light punch, A = light kick, Y = heavy punch, B = heavy kick, R = special, L = guard.
   Globals used by console.js: $, start, phase, paused, keys, names, fighters, ROSTER. */
const $=id=>document.getElementById(id),c=$('c'),g=c.getContext('2d'),W=960,H=540,F=470,STAGE=1240,G=.85;
const names=['Lil Ron Ron','Big Ron','Granny','Duke','Mo','Kenny Quick','Milton Bevan','Raymes Bevan','Selma Bevan'],arenas=['City Fragments','Fractured Avenue','The Nexus'],files=['neighborhood','market','nexus'];
const keys=new Set(),map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'a',s:'b',z:'x',x:'y',Shift:'block',c:'chaos'};

/* Each fighter plays differently. walk = px per frame, orb = fireball speed, dmg = damage multiplier. */
const ROSTER=[
  {style:'Balanced',hp:100,walk:3.6,run:7.6,jump:17,dmg:1,orb:7.5,col:'#f1c857'},
  {style:'Power',hp:120,walk:2.7,run:6.2,jump:15.5,dmg:1.2,orb:5.5,col:'#ff7a3d'},
  {style:'Zoner',hp:92,walk:3.1,run:6.8,jump:16.5,dmg:.95,orb:10,col:'#8fe3ff'},
  {style:'Power',hp:110,walk:3,run:6.6,jump:16,dmg:1.1,orb:6,col:'#ffb347'},
  {style:'Rushdown',hp:96,walk:4.1,run:8.6,jump:17,dmg:1,orb:6.5,col:'#b7e35b'},
  {style:'Speed',hp:88,walk:4.7,run:9.4,jump:18,dmg:.92,orb:7.5,col:'#5ad1ff'},
  {style:'Zoner',hp:98,walk:3.3,run:7,jump:16.5,dmg:1,orb:9,col:'#c38bff'},
  {style:'Balanced',hp:100,walk:3.7,run:7.8,jump:17,dmg:1,orb:7.5,col:'#ff5f8a'},
  {style:'Rushdown',hp:94,walk:4.2,run:8.8,jump:17.5,dmg:1.02,orb:6.5,col:'#ffd96b'}
];

/* Frame data (60 fps). st startup, act active, rec recovery, hs hitstun, bs blockstun,
   h = mid | low (block crouching) | air (overhead: block standing), tier: 1 light, 2 heavy, 3 special, 4 super. */
const M={
  lp:{st:4,act:3,rec:7,dmg:5,hs:15,bs:11,push:12,reach:100,h:'mid',air:1,tier:1,y:112},
  lk:{st:5,act:3,rec:9,dmg:6,hs:15,bs:11,push:12,reach:114,h:'mid',air:1,tier:1,y:80},
  hp:{st:7,act:4,rec:17,dmg:11,hs:20,bs:15,push:20,reach:122,h:'mid',air:1,tier:2,y:112,stop:9,shake:3},
  hk:{st:9,act:4,rec:20,dmg:13,hs:21,bs:15,push:24,reach:148,h:'mid',air:1,tier:2,y:95,stop:9,shake:3},
  clp:{st:4,act:3,rec:7,dmg:4,hs:14,bs:10,push:10,reach:96,h:'mid',tier:1,crouch:1,y:70},
  clk:{st:5,act:3,rec:9,dmg:5,hs:14,bs:10,push:10,reach:120,h:'low',tier:1,crouch:1,y:18},
  chp:{st:6,act:6,rec:19,dmg:11,hs:20,bs:14,push:16,reach:104,h:'mid',air:1,aa:1,tier:2,crouch:1,y:120,stop:9,shake:3},
  chk:{st:8,act:4,rec:24,dmg:12,hs:0,bs:15,push:18,reach:154,h:'low',kd:1,tier:2,crouch:1,y:16,stop:9,shake:3},
  jl:{st:4,act:10,rec:0,dmg:6,hs:16,bs:10,push:10,reach:96,h:'air',air:1,tier:0,jump:1,y:60},
  jh:{st:6,act:7,rec:0,dmg:11,hs:20,bs:13,push:14,reach:112,h:'air',air:1,tier:0,jump:1,y:60,stop:8,shake:2},
  blow:{st:12,act:4,rec:22,dmg:12,hs:0,bs:16,push:40,reach:130,h:'mid',air:1,kd:1,tier:2,y:100,stop:12,shake:6,special:1},
  orb:{st:12,act:0,rec:26,dmg:10,hs:20,bs:14,chip:2,push:20,tier:3,special:1,proj:1,stop:8},
  rise:{st:3,act:12,rec:22,dmg:13,hs:0,bs:14,chip:2,push:10,reach:96,h:'mid',air:1,aa:1,kd:1,inv:8,tier:3,special:1,y:150,stop:10,shake:5},
  rush:{st:9,act:14,rec:16,dmg:12,hs:0,bs:14,chip:2,push:24,reach:84,h:'mid',air:1,kd:1,tier:3,special:1,dash:14,y:95,stop:10,shake:4},
  burst:{st:6,act:30,rec:24,dmg:7,hits:5,hs:0,bs:10,chip:2,push:4,reach:118,h:'mid',air:1,kd:1,inv:12,tier:4,special:1,dash:9,y:100,stop:7,shake:6,super:1},
  throw:{st:3,act:2,rec:22,dmg:13,reach:86,tier:9,throw:1},
  roll:{st:0,act:0,rec:22,tier:9,roll:1}
};
/* CPU difficulty. react = frames before it sees what you did. */
const levels=[
  {react:30,block:.12,lowRead:.25,aa:.03,combo:0,special:.15,throwP:0,punish:0,aggro:.7,super:.1,tech:0},
  {react:22,block:.3,lowRead:.45,aa:.15,combo:1,special:.35,throwP:.05,punish:.12,aggro:1,super:.35,tech:.1},
  {react:10,block:.7,lowRead:.85,aa:.6,combo:3,special:.6,throwP:.2,punish:.7,aggro:1.6,super:1,tech:.5}
];
let cpuLevel=levels[1];
let fighters=[],bg,phase='menu',round=1,time=99,delay=0,paused=false,training=false,particles=[],flash=0;
let tick=0,frame=0,hitstop=0,shake=0,freeze=0,freezeWho=null,slow=0,projectiles=[],sparks=[],labels=[],banner=null,demo=false,cam=STAGE/2-W/2,serial=0,prevKeys=new Set();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function img(src){const i=new Image();i.src=src;return i}
function options(id,list){list.forEach((n,i)=>$(id).add(new Option(n,i)))}
options('p1',names);options('p2',names);$('p2').value=1;options('arena',arenas);

/* ---------- sound (in the CMS console the console speaker plays it) ---------- */
const SYN={ctx:null,
  a(){if(!this.ctx){try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(this.ctx.state==='suspended')this.ctx.resume();return this.ctx},
  tone(f1,f2,d,v,type,delay){const c=this.a();if(!c)return;const t=c.currentTime+(delay||0),o=c.createOscillator(),n=c.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);n.gain.setValueAtTime(v,t);n.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(n);n.connect(c.destination);o.start(t);o.stop(t+d+.03)},
  noise(d,v,f,q){const c=this.a();if(!c)return;const len=Math.ceil(c.sampleRate*d),b=c.createBuffer(1,len,c.sampleRate),ch=b.getChannelData(0);for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*(1-i/len);const s=c.createBufferSource(),fl=c.createBiquadFilter(),n=c.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;n.gain.value=v;s.connect(fl);fl.connect(n);n.connect(c.destination);s.start()},
  play(k){const S=this,f={
    l(){S.noise(.07,.5,2200,.8);S.tone(180,70,.08,.3,'sine')},
    h(){S.noise(.15,.8,1000,.7);S.tone(140,40,.2,.55,'sine')},
    blk(){S.tone(1300,900,.05,.1,'square');S.noise(.04,.25,4000,2)},
    orb(){S.tone(220,880,.28,.1,'sawtooth');S.noise(.25,.15,1500,1)},
    super(){S.tone(110,880,.6,.16,'sawtooth');S.tone(220,1760,.6,.07,'square')},
    ko(){S.tone(500,50,1.1,.28,'sawtooth');S.noise(.6,.5,400,.5)},
    fight(){S.tone(523,523,.12,.14,'square');S.tone(784,784,.24,.14,'square',.13)},
    round(){S.tone(392,392,.16,.1,'square')},
    tech(){S.tone(900,1400,.1,.12,'triangle')},
    dash(){S.noise(.12,.25,700,.6)}}[k];if(f)f()}};
function sfx(k){
  if(document.documentElement.classList.contains('console')&&parent!==window){parent.postMessage({cms:'sfx',n:k},location.origin);return}
  SYN.play(k);
}

/* ---------- setup ---------- */
function fighter(id,x){const R=ROSTER[id];return{id,R,x,y:F,vx:0,vy:0,slide:0,dir:x<STAGE/2?1:-1,max:R.hp,hp:R.hp,hpLag:R.hp,lagT:0,meter:0,wins:0,
  st:'idle',t:0,mv:null,mt:0,hitN:0,connected:false,connT:0,chainN:0,hs:0,inv:0,air:false,airAtk:false,hop:false,inDir:5,blockBtn:false,
  combo:0,comboDmg:0,showCombo:0,hist:[],pressAt:{},buf:null,proj:null,serial:0,jumpSerial:0,snap:[],trail:[],
  ai:{think:0,dir:5,seen:null,guard:false,low:false,chain:0,aaSeen:null,aa:false,pun:null,doP:false},
  images:Array.from({length:7},(_,j)=>img('assets/'+id+'-'+j+'.png'))}}
function reset(){
  fighters.forEach((p,i)=>Object.assign(p,{x:STAGE/2+(i?150:-150),y:F,vx:0,vy:0,slide:0,dir:i?-1:1,hp:p.max,hpLag:p.max,st:'idle',t:0,mv:null,mt:0,hs:0,inv:0,air:false,airAtk:false,
    combo:0,comboDmg:0,showCombo:0,buf:null,proj:null,connected:false,hist:[],snap:[],trail:[]}));
  projectiles=[];sparks=[];labels=[];cam=STAGE/2-W/2;time=99;phase='ready';delay=110;slow=0;freeze=0;hitstop=0;
  banner={t:'ROUND '+round,until:tick+62};sfx('round');
}
function start(){
  fighters=[fighter(+$('p1').value,STAGE/2-150),fighter(+$('p2').value,STAGE/2+150)];
  bg=img('assets/'+files[+$('arena').value]+'.jpg');round=1;
  training=$('mode').selectedIndex===1;cpuLevel=levels[$('diff')?$('diff').selectedIndex:1];
  paused=false;particles=[];reset();
  if($('status'))$('status').textContent='Arrows move • Z X punch • A S kick • C special • Shift or back to guard • Shift+C super';
}
$('start').onclick=start;
$('pause').onclick=()=>{paused=!paused;keys.clear()};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.querySelector('main').requestFullscreen?.().catch(()=>{})};
const keyOf=e=>map[e.key]||(e.key&&e.key.length===1?map[e.key.toLowerCase()]:null);
addEventListener('keydown',e=>{const k=keyOf(e);if(k){e.preventDefault();keys.add(k)}});
addEventListener('keyup',e=>{const k=keyOf(e);if(k)keys.delete(k)});
addEventListener('blur',()=>{keys.clear();if(phase==='fight'&&!document.documentElement.classList.contains('console'))paused=true});
document.querySelectorAll('[data-k]').forEach(b=>{let k=b.dataset.k;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(k)});

/* ---------- input ---------- */
function readPlayer(p){
  const x=(keys.has('right')?1:0)-(keys.has('left')?1:0),fx=x*p.dir,y=keys.has('up')?3:keys.has('down')?-3:0,press=[];
  for(const [k,b] of [['x','x'],['y','y'],['a','a'],['b','b'],['chaos','r'],['block','l']])if(keys.has(k)&&!prevKeys.has(k))press.push(b);
  return{dir:5+fx+y,press,block:keys.has('block')};
}
const recent=(p,b,n)=>p.pressAt[b]!=null&&tick-p.pressAt[b]<=n;
/* find directions in order inside the last `win` frames; returns index of the last one or -1 */
function seq(h,groups,win){let i=Math.max(0,h.length-win),gi=0,last=-1;for(;i<h.length&&gi<groups.length;i++)if(groups[gi].includes(h[i])){last=i;gi++}return gi===groups.length?last:-1}
function resolve(p,q,I){
  const P=I.press;if(!P.length)return null;
  const has=b=>P.includes(b),punch=has('x')||has('y'),kick=has('a')||has('b'),d=I.dir;
  if(p.meter>=100){
    if((has('l')||has('r'))&&recent(p,'l',3)&&recent(p,'r',3))return 'burst';
    if((punch||kick)&&seq(p.hist,[[2],[3,6],[2],[3,6]],40)>=0)return 'burst';
  }
  if((has('x')||has('a'))&&recent(p,'x',3)&&recent(p,'a',3))return 'roll';
  if((has('y')||has('b'))&&recent(p,'y',3)&&recent(p,'b',3))return 'blow';
  if(punch){const dp=seq(p.hist,[[6],[2,1],[3]],18),qf=seq(p.hist,[[2],[3],[6]],16),qf2=qf<0?seq(p.hist,[[2],[6]],10):qf;
    if(dp>=0&&!(qf2>dp))return 'rise';if(qf2>=0)return 'orb'}
  if(kick&&seq(p.hist,[[2],[1],[4]],16)>=0)return 'rush';
  if(has('r'))return (d===6||d>=7)?'rise':d<=3?'rush':'orb';
  if((has('y')||has('b'))&&(d===4||d===6)&&!p.air&&Math.abs(q.x-p.x)<M.throw.reach&&!q.air)return 'throw';
  if(has('l')&&P.length===1)return null;
  if(p.st==='jump'||p.air)return (has('y')||has('b'))?'jh':(punch||kick)?'jl':null;
  const cr=d<=3;
  if(has('y'))return cr?'chp':'hp';if(has('b'))return cr?'chk':'hk';if(has('x'))return cr?'clp':'lp';if(has('a'))return cr?'clk':'lk';
  return null;
}
const actionable=p=>p.st==='idle'||p.st==='walk'||p.st==='crouch'||p.st==='run';
function cancelOK(p,m){
  if(p.st!=='atk'||!p.connected||frame-p.connT>16||m.jump||m.throw||m.roll)return false;
  const cur=M[p.mv].tier;
  if(cur===1)return m.tier===1?p.chainN<3:m.tier>=2&&m.tier<=4;
  if(cur===2)return m.tier>=3&&p.mv!=='blow'||(p.mv==='blow'&&m.tier===4);
  if(cur===3)return m.tier===4;
  return false;
}
const kara=(p,m)=>p.st==='atk'&&p.mt<=2&&!p.connected&&(m.tier>M[p.mv].tier||m.throw||m.roll||m===M.blow);
function tryMove(p,q,cmd){
  const m=M[cmd];if(!m)return false;
  if(m.super&&p.meter<100)return false;
  if(m.jump){if(!(p.st==='jump'&&!p.airAtk))return false}
  else if(p.air)return false;
  if(cmd==='orb'&&p.proj&&projectiles.includes(p.proj))return false;
  if(!m.jump&&!(actionable(p)||p.st==='land'&&p.t<=1||kara(p,m)||cancelOK(p,m)))return false;
  begin(p,cmd);return true;
}
function begin(p,cmd){
  const m=M[cmd],prev=p.st==='atk'?p.mv:null;
  p.chainN=m.tier===1?(prev&&M[prev].tier===1?p.chainN+1:1):0;
  p.st='atk';p.mv=cmd;p.mt=0;p.hitN=0;p.connected=false;p.serial=++serial;
  if(!m.jump)p.vx=0;else p.airAtk=true;
  if(m.inv)p.inv=m.inv;
  if(m.super){p.meter-=100;freeze=40;freezeWho=p;sfx('super')}
  if(m.roll){p.inv=16;p.vx=(p.inDir===4||p.inDir===1||p.inDir===7?-1:1)*p.dir*6.5}
}
function control(p,q,I){
  p.hist.push(I.dir);if(p.hist.length>48)p.hist.shift();
  for(const b of I.press)p.pressAt[b]=tick;
  p.inDir=I.dir;p.blockBtn=!!I.block;
  const cmd=I.cmd||resolve(p,q,I);
  if(cmd){if(tryMove(p,q,cmd))p.buf=null;else p.buf={cmd,until:frame+7}}
  else if(p.buf){if(frame>p.buf.until)p.buf=null;else if(tryMove(p,q,p.buf.cmd))p.buf=null}
  if(p.st==='prejump'){p.t--;if(I.dir<7)p.hop=true;if(p.t<=0)takeoff(p);return}
  if(!actionable(p))return;
  const d=I.dir,h=p.hist,prev=h[h.length-2];
  if(d>=7){p.st='prejump';p.t=4;p.hop=false;p.jdir=d===9?1:d===7?-1:0;return}
  if(d===6&&prev!==6&&seq(h.slice(0,-1),[[6],[5]],12)>=0&&p.st!=='run'){p.st='run';sfx('dash');return}
  if(d===4&&prev!==4&&seq(h.slice(0,-1),[[4],[5]],12)>=0){p.st='backstep';p.t=20;p.inv=7;p.vx=-p.dir*8;p.vy=-6;p.air=true;sfx('dash');return}
  if(p.st==='run'&&d===6){p.vx=p.dir*p.R.run;return}
  if(d<=3){p.st='crouch';p.vx=0;return}
  if(d===6){p.st='walk';p.vx=p.dir*p.R.walk;return}
  if(d===4&&!p.blockBtn&&!threatened(p,q)){p.st='walk';p.vx=-p.dir*p.R.walk*.8;return}
  p.st='idle';p.vx=0;
}
function takeoff(p){p.st='jump';p.air=true;p.airAtk=false;p.jumpSerial++;p.vy=-(p.hop?p.R.jump*.72:p.R.jump);p.vx=p.jdir*p.dir*(p.hop?4.8:4.2);sfx('dash')}
function threatened(p,q){
  if(q.st==='atk'&&M[q.mv].reach&&Math.abs(q.x-p.x)<M[q.mv].reach+110)return true;
  return projectiles.some(o=>o.owner===q&&(p.x-o.x)*Math.sign(o.vx)>0&&Math.abs(p.x-o.x)<300);
}

/* ---------- the CPU ---------- */
function ai(p,q){
  const L=p.level||cpuLevel,A=p.ai,I={dir:5,press:[],cmd:null,block:false},dist=Math.abs(q.x-p.x),R=Math.random;
  if(training&&!p.level)return I;
  const s=q.snap[Math.max(0,q.snap.length-1-L.react)]||{};
  if(p.st==='atk'&&p.connected&&A.chain>0&&frame-p.connT>=3){
    const cur=M[p.mv].tier,confirmed=q.st==='hit'||(q.st==='block'&&R()<.25);let next=null;
    if(confirmed){
      if(cur===1)next=A.chain>=2?(R()<.5?'hp':'hk'):(dist<120?'hp':'orb');
      else if(cur===2&&p.mv!=='blow')next=dist<110?(R()<.5?'rise':'rush'):'orb';
      else if(cur===3&&p.meter>=100&&R()<L.super)next='burst';
    }
    A.chain--;if(next)I.cmd=next;return I;
  }
  if(p.st==='jump'){if(!p.airAtk&&dist<130&&p.vy>-4&&R()<.3)I.cmd=R()<.5?'jh':'jl';return I}
  if(p.st==='block'){I.dir=A.low?1:4;return I}
  if(!actionable(p))return I;
  // throw escape
  if(q.st==='atk'&&q.mv==='throw'&&q.mt<=2&&R()<L.tech){I.press=['y'];I.dir=4;return I}
  // guard what it has seen
  const sm=s.mv&&M[s.mv],seenAtk=s.st==='atk'&&sm&&sm.reach&&Math.abs(s.x-p.x)<sm.reach+90&&s.mt<sm.st+sm.act&&!sm.throw;
  const seenOrb=projectiles.find(o=>o.owner===q&&o.t>=L.react&&(p.x-o.x)*Math.sign(o.vx)>0&&Math.abs(p.x-o.x)<280);
  if(seenAtk||seenOrb){
    const key=seenOrb?'o'+seenOrb.t0:s.serial;
    if(A.seen!==key){A.seen=key;A.guard=R()<L.block;const low=sm&&sm.h==='low',over=sm&&sm.h==='air';
      A.low=R()<L.lowRead?low:(over?true:!low&&R()<.5)}
    if(A.guard){I.dir=A.low?1:4;return I}
    if(seenOrb&&R()<L.special*.04&&dist<520){I.dir=9;return I}
  }
  // anti-air
  if(s.air&&s.st!=='backstep'&&dist<240&&(q.x-p.x)*p.dir>0){
    const key='j'+q.jumpSerial;if(A.aaSeen!==key){A.aaSeen=key;A.aa=R()<L.aa}
    if(A.aa&&dist<175){I.cmd=L.react<=10?'rise':'chp';A.chain=0;return I}
  }
  // punish recovery
  if((q.st==='atk'&&M[q.mv].tier!==0&&q.mt>=M[q.mv].st+M[q.mv].act||q.st==='land'&&q.t>6)&&dist<160){
    const key='p'+q.serial;if(A.pun!==key){A.pun=key;A.doP=R()<L.punish}
    if(A.doP){I.cmd=dist<105?'hp':'rush';A.chain=L.combo;return I}
  }
  if(--A.think>0){I.dir=A.dir;return I}
  A.think=Math.round((10+R()*26)/L.aggro);A.dir=5;
  const r=R();
  if(p.meter>=100&&dist<140&&R()<L.super*.3){I.cmd='burst';return I}
  if(dist>360){if(r<L.special*.45)I.cmd='orb';else if(r<.8)A.dir=6;else if(r<.9)A.dir=9;else A.dir=5}
  else if(dist>150){if(r<L.special*.22)I.cmd='orb';else if(r<L.special*.36)I.cmd='rush';else if(r<.16+L.special*.36)A.dir=9;else if(r<.9)A.dir=6;else A.dir=4}
  else{
    if(dist<80&&r<L.throwP){I.dir=6;I.press=['y']}
    else if(r<.55*Math.min(1,L.aggro)){I.cmd=['lp','lk','clk','clp','hp','hk','chk'][R()*7|0];A.chain=Math.max(0,L.combo-(R()*2|0))}
    else if(r<.68)A.dir=4;else if(r<.78)A.dir=1;else A.dir=5;
    A.think=Math.min(A.think,14);
  }
  I.dir=A.dir;return I;
}

/* ---------- each frame ---------- */
function stepFighter(p,q){
  if(p.inv>0)p.inv--;
  switch(p.st){
    case 'atk':{
      const m=M[p.mv];p.mt++;const a=p.mt-m.st;
      if(m.dash&&a>=0&&a<m.act)p.vx=p.dir*m.dash;else if(!m.jump&&p.mv!=='rise'&&!m.roll)p.vx*=.6;
      if(p.mv==='rise'&&a===0){p.vy=-15;p.vx=p.dir*2.6;p.air=true}
      if(m.proj&&p.mt===m.st)spawnOrb(p);
      if(m.throw&&p.mt===m.st)doThrow(p,q);
      if(m.roll){p.vx*=.93;if(p.mt>=16)p.vx*=.5}
      if(m.jump||p.mv==='rise')break;
      if(p.mt>=m.st+m.act+m.rec){p.st='idle';p.mv=null}
      break}
    case 'hit':case 'block':if(--p.hs<=0)p.st=p.hp<=0?'kd':'idle';break;
    case 'land':if(--p.t<=0)p.st='idle';break;
    case 'down':if(--p.t<=0){p.st=p.hp<=0?'out':'idle';p.inv=10}break;
    case 'backstep':if(--p.t<=0&&!p.air)p.st='idle';break;
    case 'run':if(p.inDir!==6){p.st='land';p.t=4;p.vx=p.dir*p.R.walk}break;
  }
}
function physics(p){
  if(p.air){p.x+=p.vx;p.y+=p.vy;p.vy+=G;
    if(p.y>=F){p.y=F;p.air=false;p.vy=0;
      if(p.st==='jump'||p.st==='atk'&&M[p.mv].jump){p.st='land';p.t=4;p.vx=0;p.mv=null;sparks.push({x:p.x,y:F,t:0,n:8,c:'#ffffff55',r:26,dust:1})}
      else if(p.st==='atk'&&p.mv==='rise'){p.st='land';p.t=M.rise.rec;p.vx=0;p.mv=null}
      else if(p.st==='kd'){p.st='down';p.t=p.hp<=0?999:34;p.vx=0;shake=Math.max(shake,3);sparks.push({x:p.x,y:F,t:0,n:12,c:'#ffffff66',r:40,dust:1})}
      else if(p.st==='fall'){p.st='land';p.t=8;p.inv=8;p.vx=0}
      else if(p.st==='backstep'){p.st='land';p.t=5;p.vx=0}
    }}
  else{p.x+=p.vx;if(p.st==='hit'||p.st==='block'||p.st==='down'||p.st==='land')p.vx*=.8}
  p.x+=p.slide;p.slide*=.8;if(Math.abs(p.slide)<.1)p.slide=0;
  p.x=clamp(p.x,40,STAGE-40);
}
function separate(p,q){
  const dx=q.x-p.x,min=58;
  if(Math.abs(dx)<min&&Math.abs(p.y-q.y)<110&&p.st!=='down'&&q.st!=='down'&&!(p.st==='atk'&&p.mv==='roll')&&!(q.st==='atk'&&q.mv==='roll')){
    const s=dx>=0?1:-1,o=(min-Math.abs(dx))/2;p.x-=s*o;q.x+=s*o;
    if(p.x<40){q.x+=40-p.x;p.x=40}if(q.x<40){p.x+=40-q.x;q.x=40}
    if(p.x>STAGE-40){q.x-=p.x-(STAGE-40);p.x=STAGE-40}if(q.x>STAGE-40){p.x-=q.x-(STAGE-40);q.x=STAGE-40}
  }
}
function face(p,q){if((actionable(p)||p.st==='land'||p.st==='prejump')&&Math.abs(q.x-p.x)>6)p.dir=q.x>p.x?1:-1}
function guards(b,m){
  if(b.air||!(actionable(b)||b.st==='block'||b.st==='land'&&b.t<=2))return false;
  const back=b.inDir===4||b.inDir===1||b.inDir===7;if(!back&&!b.blockBtn)return false;
  const low=b.inDir<=3;if(m.h==='low'&&!low)return false;if(m.h==='air'&&low)return false;return true;
}
function checkHit(a,b){
  if(a.st!=='atk')return;const m=M[a.mv];if(!m.reach)return;
  const af=a.mt-m.st;if(af<0||af>=m.act)return;const hits=m.hits||1;if(a.hitN>=hits)return;
  if(hits>1&&af<a.hitN*Math.floor(m.act/hits))return;
  if(b.inv>0||b.st==='kd'||b.st==='down'||b.st==='fall'||b.st==='out')return;
  const dx=(b.x-a.x)*a.dir;if(dx<-24||dx>m.reach+30)return;
  if(Math.abs(a.y-b.y)>(m.aa?190:130))return;
  if(b.air&&!m.air)return;
  a.hitN++;a.connected=true;a.connT=frame;
  if(guards(b,m))blocked(a,b,m,a.dir);else landHit(a,b,m,a.dir);
}
function landHit(a,b,m,dir){
  const bm=b.st==='atk'&&M[b.mv],counter=bm&&b.mt<bm.st+(bm.act||1),punish=bm&&!counter||b.st==='land';
  if(b.st==='hit'||b.st==='fall'||b.st==='kd')a.combo++;else{a.combo=1;a.comboDmg=0}
  const scale=Math.max(.45,1-Math.max(0,a.combo-2)*.1);
  const d=Math.max(1,Math.round(m.dmg*a.R.dmg*scale*(counter?1.2:1)));
  b.hp=Math.max(0,b.hp-d);b.lagT=frame+45;a.comboDmg+=d;a.showCombo=frame+80;
  if(!m.super)a.meter=Math.min(300,a.meter+d*1.6);b.meter=Math.min(300,b.meter+d*.9);
  if(b.proj&&b.st==='atk'&&b.mv==='orb'&&b.mt<M.orb.st)b.proj=null;
  b.mv=null;b.buf=null;
  if(m.kd||b.air||b.hp<=0){b.st=b.air&&!m.kd&&b.hp>0?'fall':'kd';b.air=true;b.vy=m.kd?-9.5:-6;b.vx=dir*(m.kd?(m===M.blow?9:5):3);if(b.y>=F)b.y=F-1}
  else{b.st='hit';b.hs=m.hs+(counter?4:0);b.slide=dir*m.push/5}
  if((dir>0&&b.x>STAGE-90)||(dir<0&&b.x<90))a.slide=-dir*m.push/5;
  hitstop=(m.stop||6)+(counter?3:0);shake=Math.max(shake,m.shake||0);
  const heavy=m.tier>=2||m.super;
  sparks.push({x:b.x-dir*14,y:b.y-(m.y||95),t:0,n:heavy?14:9,c:m.super?a.R.col:'#ffe08a',r:heavy?70:44});
  sfx(heavy?'h':'l');
  if(counter)say(a,'COUNTER','#ff6b6b');else if(punish&&m.tier>=2)say(a,'PUNISH','#8fe3ff');
}
function blocked(a,b,m,dir){
  b.st='block';b.hs=m.bs;b.slide=dir*m.push/5;b.mv=null;
  if(m.chip)b.hp=Math.max(m.super?0:1,b.hp-m.chip);
  b.meter=Math.min(300,b.meter+3);a.meter=Math.min(300,a.meter+m.dmg*.6);a.combo=0;
  if((dir>0&&b.x>STAGE-90)||(dir<0&&b.x<90))a.slide=-dir*m.push/5;
  hitstop=5;sparks.push({x:b.x-dir*30,y:b.y-(m.y||95),t:0,n:6,c:'#bfe9ff',r:34,ring:1});sfx('blk');
}
function spawnOrb(p){const o={owner:p,x:p.x+p.dir*62,y:p.y-100,vx:p.dir*p.R.orb,col:p.R.col,t:0,t0:frame};projectiles.push(o);p.proj=o;sfx('orb')}
function stepOrbs(){
  for(const o of projectiles){o.x+=o.vx;o.t++}
  for(const o of projectiles)for(const k of projectiles)if(o!==k&&o.owner!==k.owner&&!o.dead&&!k.dead&&Math.abs(o.x-k.x)<34){o.dead=k.dead=true;sparks.push({x:(o.x+k.x)/2,y:o.y,t:0,n:12,c:'#ffffff',r:60});sfx('blk')}
  for(const o of projectiles){if(o.dead)continue;const b=fighters.find(f=>f!==o.owner);
    if(b&&Math.abs(o.x-b.x)<40&&o.y>b.y-170&&o.y<b.y-10&&b.inv<=0&&!['kd','down','fall','out'].includes(b.st)){
      o.dead=true;const a=o.owner,dir=Math.sign(o.vx);if(guards(b,{h:'mid'}))blocked(a,b,M.orb,dir);else landHit(a,b,M.orb,dir)}
    if(o.x<-60||o.x>STAGE+60)o.dead=true}
  projectiles=projectiles.filter(o=>!o.dead);
}
function doThrow(p,q){
  if(Math.abs(q.x-p.x)>M.throw.reach||q.air||q.inv>0||['hit','block','kd','down','fall','out','backstep'].includes(q.st))return;
  p.connected=true;
  if(recent(q,'y',8)||recent(q,'b',8)){q.slide=p.dir*7;p.slide=-p.dir*7;hitstop=6;say(q,'ESCAPE','#8fe3ff');sfx('tech');p.mt=M.throw.st+M.throw.act;return}
  if(q.st==='atk'&&q.mv==='throw'){q.st='idle';q.mv=null}
  const back=p.inDir===4||p.inDir===1||p.inDir===7;if(back){const x=p.x;p.x=q.x;q.x=x;p.dir*=-1}
  landHit(p,q,{dmg:13,kd:1,stop:10,shake:5,tier:2,push:0,y:100},p.dir);say(p,'THROW','#ffd96b');
}
function say(p,t,col){labels.push({t,x:p.x,y:p.y-200,col,until:tick+55,side:fighters.indexOf(p)})}
function snap(p){p.snap.push({st:p.st,mv:p.mv,mt:p.mt,x:p.x,air:p.air,serial:p.serial});if(p.snap.length>40)p.snap.shift()}

function update(dt){
  if(paused||phase==='menu'||phase==='end')return;
  tick++;
  const [p,q]=fighters;
  if(phase==='ready'){if(--delay<=0){phase='fight';banner={t:'FIGHT!',until:tick+40};sfx('fight')}fx();return}
  const I0=demo?ai(p,q):readPlayer(p),I1=ai(q,p);prevKeys=new Set(keys);
  if(freeze>0){freeze--;p.hist.push(I0.dir);for(const b of I0.press)p.pressAt[b]=tick;fx();return}
  if(hitstop>0){hitstop--;for(const [f,I] of [[p,I0],[q,I1]]){f.hist.push(I.dir);if(f.hist.length>48)f.hist.shift();for(const b of I.press)f.pressAt[b]=tick;f.inDir=I.dir;f.blockBtn=!!I.block;
      const cmd=I.cmd||resolve(f,f===p?q:p,I);if(cmd)f.buf={cmd,until:frame+10}}fx();return}
  if(slow>0){slow--;if(slow%2){fx();return}}
  frame++;
  if(phase==='fight'&&!training)time-=1/60;
  if(phase==='fight'){control(p,q,I0);control(q,p,I1)}else{for(const f of fighters)f.inDir=5}
  stepFighter(p,q);stepFighter(q,p);
  physics(p);physics(q);separate(p,q);face(p,q);face(q,p);
  checkHit(p,q);checkHit(q,p);stepOrbs();
  snap(p);snap(q);
  for(const f of fighters){if(frame>f.lagT)f.hpLag=Math.max(f.hp,f.hpLag-.5);if(f.st!=='hit'&&f.st!=='kd'&&f.st!=='fall'&&frame>f.showCombo)f.combo=0}
  if(training){p.meter=300;if(q.st==='idle'&&q.hp<q.max&&frame>q.lagT+40)q.hp=q.hpLag=q.max}
  else if(phase==='fight'&&(p.hp<=0||q.hp<=0||time<=0)){
    const pr=p.hp/p.max,qr=q.hp/q.max;let w=null;
    if(p.hp<=0&&q.hp>0||time<=0&&qr>pr)w=q;else if(q.hp<=0&&p.hp>0||time<=0&&pr>qr)w=p;
    if(w)w.wins++;phase='ko';delay=190;slow=time>0?70:0;
    banner={t:time<=0?'TIME':'K.O.',until:tick+120};sfx('ko');
  }
  else if(phase==='ko'){
    for(const f of fighters)if(f.hp>0&&actionable(f)&&delay<120&&f.wins>=(fighters.find(o=>o!==f).wins)&&f.hp/f.max>=fighters.find(o=>o!==f).hp/fighters.find(o=>o!==f).max)f.st='win';
    if(--delay<=0){if(fighters.some(f=>f.wins>=2))phase='end';else{round++;reset()}}
  }
  fx();
}
function fx(){
  for(const s of sparks)s.t++;sparks=sparks.filter(s=>s.t<16);
  labels=labels.filter(l=>tick<l.until);
  if(shake>0)shake*=.86;if(shake<.4)shake=0;
  for(const f of fighters){const fast=f.st==='run'||f.st==='atk'&&(M[f.mv].dash||f.mv==='rise'||f.mv==='roll')||f.st==='backstep';
    if(fast&&tick%3===0)f.trail.push({x:f.x,y:f.y,dir:f.dir,pose:pose(f),t:0});for(const t of f.trail)t.t++;f.trail=f.trail.filter(t=>t.t<12)}
  if(fighters.length===2){const mid=(fighters[0].x+fighters[1].x)/2;cam+=(clamp(mid-W/2,0,STAGE-W)-cam)*.12}
}

/* ---------- drawing ---------- */
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
function text(s,x,y,size=22,align='center',color='#fff',font){g.font=(font||'900 '+size+'px Inter,system-ui,sans-serif');g.textAlign=align;g.lineJoin='round';g.strokeStyle='#0b0b0d';g.lineWidth=Math.max(4,size/6);g.strokeText(s,x,y);g.fillStyle=color;g.fillText(s,x,y)}
function big(s,x,y,size,color,align){text(s,x,y,size,align||'center',color,size+'px Anton,Impact,sans-serif')}
function pose(p){
  if(p.st==='win')return 6;
  if(['hit','kd','fall','down','out'].includes(p.st))return 5;
  if(p.st==='atk')return p.mv==='roll'?2:M[p.mv].tier>=3||p.mv==='throw'||p.mv==='blow'?4:3;
  if(p.air||p.st==='jump'||p.st==='prejump'||p.st==='backstep')return 2;
  if(p.st==='walk'||p.st==='run')return (frame>>3)%2?1:0;
  return 0;
}
function drawFighter(p,ghost){
  const im=p.images[ghost?ghost.pose:pose(p)];if(!im.complete||!im.naturalWidth){if(!ghost)rect(p.x-30,p.y-140,60,140,'#383336');return}
  const x=ghost?ghost.x:p.x,y=ghost?ghost.y:p.y,dir=ghost?ghost.dir:p.dir;
  let h=176,sx=1,sy=1,rot=0,ox=0;
  const crouch=p.st==='crouch'||p.st==='atk'&&M[p.mv].crouch||p.st==='block'&&p.inDir<=3;
  if(!ghost){
    if(crouch)sy=.72;
    if(p.st==='idle'||p.st==='crouch')sy*=1+Math.sin(frame/9)*.012;
    if(p.st==='land'&&p.t>2)sy*=.9,sx=1.06;
    if(p.st==='prejump')sy=.88,sx=1.05;
    if(p.st==='down'||p.st==='out')rot=-Math.PI/2;
    if(p.st==='kd'||p.st==='fall')rot=-Math.min(1,(F-p.y)/80+.4)*Math.PI/2*.9;
    if(p.st==='atk'){const m=M[p.mv],a=p.mt-m.st;if(a>=0&&a<(m.act||2))ox=m.tier>=2?12:7}
    if(p.st==='atk'&&p.mv==='roll')rot=(p.mt/16)*Math.PI*2;
    if((p.st==='hit')&&hitstop>0)ox=(tick%2?3:-3);
  }
  const w=h*im.width/im.height;
  g.save();g.translate(x+dir*ox,y);g.scale(dir,1);
  if(rot){g.translate(0,-h*.25);g.rotate(rot);g.translate(0,h*.25)}
  g.scale(sx,sy);
  if(ghost){g.globalAlpha=.32*(1-ghost.t/12);g.filter='brightness(1.6) saturate(0.4)'}
  else{if(p.inv>0&&p.st!=='atk'&&tick%4<2)g.globalAlpha=.55;if(hitstop>0&&p.st==='hit')g.filter='brightness(2.4)';if(freeze>0&&freezeWho===p)g.filter='brightness(1.4) drop-shadow(0 0 14px '+p.R.col+')'}
  g.imageSmoothingEnabled=false;g.drawImage(im,-w/2,-h,w,h);
  g.restore();
}
function drawSwoosh(p){
  if(p.st!=='atk')return;const m=M[p.mv];if(!m.reach||m.throw)return;const a=p.mt-m.st;if(a<0||a>=Math.min(m.act,6)&&!m.dash)return;
  const yy=p.y-(m.y||95),k=(a+1)/Math.min(m.act,6);
  g.save();g.strokeStyle=m.super?p.R.col:m.tier>=2?'#ffe08a':'#fff6d6';g.globalAlpha=.85*(1-k*.6);g.lineWidth=m.tier>=2?10:6;g.lineCap='round';
  g.beginPath();g.arc(p.x+p.dir*(m.reach*.45),yy,m.reach*.42,p.dir>0?-1.1:Math.PI-1.1+0,p.dir>0?1.1:Math.PI+1.1);g.stroke();g.restore();
}
function drawOrb(o){
  const r=32+Math.sin(o.t/2)*4;g.save();g.strokeStyle=o.col;g.globalAlpha=.6;g.lineWidth=3;g.beginPath();g.arc(o.x,o.y,r*1.15+(o.t%8),0,7);g.stroke();g.restore();
  for(let i=1;i<6;i++){g.globalAlpha=.12*(6-i)/5;g.fillStyle=o.col;g.beginPath();g.arc(o.x-o.vx*i*1.6,o.y,r*(1-i*.1),0,7);g.fill()}
  g.globalAlpha=1;const gr=g.createRadialGradient(o.x,o.y,2,o.x,o.y,r*1.5);gr.addColorStop(0,'#fff');gr.addColorStop(.35,o.col);gr.addColorStop(1,'transparent');
  g.fillStyle=gr;g.beginPath();g.arc(o.x,o.y,r*1.5,0,7);g.fill();
}
function drawSpark(s){
  const k=s.t/16;g.save();g.globalAlpha=1-k;g.strokeStyle=s.c;g.lineCap='round';
  if(s.dust){g.fillStyle=s.c;for(let i=0;i<s.n;i++){const a=i/s.n*Math.PI,r=s.r*k;g.beginPath();g.arc(s.x+Math.cos(a)*r*(i%2?1:-1),s.y-Math.sin(a)*r*.3,6*(1-k),0,7);g.fill()}g.restore();return}
  if(s.ring){g.lineWidth=5;g.beginPath();g.arc(s.x,s.y,s.r*(.4+k),0,7);g.stroke();g.restore();return}
  g.lineWidth=7*(1-k)+1;for(let i=0;i<s.n;i++){const a=i/s.n*Math.PI*2+s.n,r1=s.r*k*.35,r2=s.r*(.35+k*.85)*(i%2?.6:1);g.beginPath();g.moveTo(s.x+Math.cos(a)*r1,s.y+Math.sin(a)*r1);g.lineTo(s.x+Math.cos(a)*r2,s.y+Math.sin(a)*r2);g.stroke()}
  if(s.t<4){g.fillStyle='#fff';g.globalAlpha=.9;g.beginPath();g.arc(s.x,s.y,s.r*.35*(1-s.t/4),0,7);g.fill()}
  g.restore();
}
function drawHUD(){
  fighters.forEach((p,i)=>{
    const x=i?548:32,w=380,fill=(v)=>w*clamp(v/p.max,0,1);
    g.fillStyle='#0b0b0dcc';g.fillRect(x-4,34,w+8,30);
    rect(x,38,w,22,'#2a1414');
    rect(i?x+w-fill(p.hpLag):x,38,fill(p.hpLag),22,'#ff4d5e');
    const hpCol=p.hp/p.max<.25?'#ff6b6b':'#f1c857';
    rect(i?x+w-fill(p.hp):x,38,fill(p.hp),22,hpCol);rect(i?x+w-fill(p.hp):x,38,fill(p.hp),6,'#ffffff40');
    text(names[p.id].toUpperCase(),i?x+w:x,28,18,i?'right':'left');
    for(let k=0;k<2;k++){g.fillStyle=k<p.wins?'#f1c857':'#ffffff22';g.beginPath();g.arc(i?x+w-10-k*24:x+10+k*24,78,7,0,7);g.fill()}
    // power gauge, 3 stocks, bottom corners like KOF
    const gx=i?W-32-300:32,gy=500;g.fillStyle='#0b0b0dcc';g.fillRect(gx-4,gy-4,308,22);
    for(let k=0;k<3;k++){const v=clamp((p.meter-k*100)/100,0,1),sx=gx+k*101;rect(sx,gy,98,14,'#1a191c');
      const full=v>=1;rect(i?sx+98-98*v:sx,gy,98*v,14,full?(tick%20<10?'#ffd96b':'#f1c857'):'#b8902e')}
    const stocks=Math.floor(p.meter/100);big(String(stocks),i?gx-22:gx+322,gy+16,30,stocks?'#ffd96b':'#5f585c');
    if(stocks)text('L+R  SUPER',i?gx+300:gx,gy-8,13,i?'right':'left','#ffd96b');
    if(p.combo>1&&frame<p.showCombo){big(p.combo+' HITS',i?W-40:40,200,44,'#ffd96b',i?'right':'left');
      if(training)text(p.comboDmg+' DAMAGE',i?W-40:40,228,16,i?'right':'left')}
  });
  g.fillStyle='#0b0b0dcc';g.fillRect(W/2-38,30,76,56);big(training?'∞':String(Math.ceil(Math.max(0,time))),W/2,76,46,'#fff');
  for(const l of labels){const age=1-(l.until-tick)/55;g.globalAlpha=clamp(1-Math.max(0,age-.6)*2.5,0,1);big(l.t,l.side?W-40:40,258,28,l.col,l.side?'right':'left');g.globalAlpha=1}
}
function draw(){
  g.setTransform(1,0,0,1,0,0);rect(0,0,W,H,'#0b0b0d');
  if(!fighters.length){
    if(bg&&bg.complete&&bg.naturalWidth)g.drawImage(bg,0,0,W,H);
    big('CMS TOONS: CONVERGENCE',480,220,52,'#fff');big('THE WORLD OF CHAOS',480,282,40,'#f1c857');text('SELECT FIGHTERS • PRESS FIGHT',480,340,22);return}
  const sx=shake?(Math.random()-.5)*shake*2:0,sy=shake?(Math.random()-.5)*shake*2:0;
  g.setTransform(1,0,0,1,sx,sy);
  // stage: background scrolls slower than the floor (parallax)
  if(bg&&bg.complete&&bg.naturalWidth){const bw=W*1.16,bh=H*1.08,par=cam/(STAGE-W)*(bw-W);g.drawImage(bg,-par,H-bh,bw,bh)}
  rect(0,F,W,H-F,'#141316');const gr=g.createLinearGradient(0,F-60,0,F);gr.addColorStop(0,'transparent');gr.addColorStop(1,'#0b0b0d88');g.fillStyle=gr;g.fillRect(0,F-60,W,60);
  for(let i=-1;i<16;i++){const x=i*90-(cam%90);rect(x,F+10,64,3,'#f1c85799')}
  g.translate(-cam,0);
  if(freeze>0){g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#000000aa';g.fillRect(0,0,W,H);g.restore()}
  for(const p of fighters){g.fillStyle='#00000088';g.beginPath();g.ellipse(p.x,F+2,46*(1-(F-p.y)/400),9,0,0,7);g.fill()}
  for(const p of fighters)for(const t of p.trail)drawFighter(p,t);
  const order=[...fighters].sort((a,b)=>(a.st==='atk')-(b.st==='atk'));
  for(const p of order){drawFighter(p);drawSwoosh(p);
    if(p.st==='block'){g.save();g.strokeStyle='#bfe9ff';g.globalAlpha=.6;g.lineWidth=4;g.beginPath();g.arc(p.x+p.dir*34,p.y-(p.inDir<=3?60:100),46,-1.2,1.2);g.stroke();g.restore()}}
  for(const o of projectiles)drawOrb(o);g.globalAlpha=1;
  for(const s of sparks)drawSpark(s);
  g.setTransform(1,0,0,1,0,0);
  drawHUD();
  if(freeze>0&&freezeWho){big('CHAOS BURST',W/2,H/2-20,72,freezeWho.R.col)}
  if(banner&&tick<banner.until){const k=(banner.until-tick);g.globalAlpha=Math.min(1,k/12);big(banner.t,W/2,H/2-10,banner.t.length>6?86:110,'#ffd96b');g.globalAlpha=1}
  if(phase==='end'){const w=fighters[0].wins>=2?fighters[0]:fighters[1];big(names[w.id].toUpperCase()+' WINS',W/2,H/2+70,56,'#fff')}
  if(paused)big('PAUSED',W/2,H/2,80,'#ffd96b');
  if(training&&phase==='fight')text('TRAINING · DUMMY REFILLS · FULL GAUGE',W/2,104,12,'center','#c3bdba');
}
let last=0,acc=0;
function loop(t){acc+=Math.min(.1,(t-last)/1000||0);last=t;while(acc>=1/60){update(1/60);acc-=1/60}draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
