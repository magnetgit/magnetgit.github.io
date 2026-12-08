/* 라운지 요트 다이스의 배경 음악(브라우저가 그 자리에서 연주하는 곡들)을 3D 요트에서 쓰기.
   곡 코드는 라운지 번들에서 그대로 가져왔습니다(라운지에서 산·받은 배경 음악이 똑같이 들리도록).
   G3SND 곡 목록에 "lg_<이름>" 으로 더해지고, 소리 설정(켬/효과음만/끔)을 그대로 따릅니다. */
(function(){
"use strict";
var S={ctx:null},OUT=null;
const BG={vol:1,key:"",tr:null,timer:0,next:0,step:0,out:null,dly:null,seed:1,mel:60};
const BG_TR={
  jazz:{n:"라운지 재즈",bpm:116,sw:.64,spb:8,ch:[[50,"m7"],[55,"7"],[48,"M7"],[57,"7"],[50,"m7"],[55,"7"],[52,"m7"],[57,"7"]],style:"swing",lead:"vibe",scale:[0,2,4,5,7,9,11],root:48},
  casino:{n:"카지노 스윙",bpm:138,sw:.66,spb:8,ch:[[48,"m6"],[48,"m6"],[53,"m7"],[55,"7"],[48,"m6"],[56,"M7"],[50,"m7b5"],[55,"7"]],style:"swing",lead:"vibe",busy:1,scale:[0,2,3,5,7,8,10],root:48},
  bossa:{n:"해변의 보사노바",bpm:126,sw:.5,spb:8,ch:[[50,"M7"],[50,"M7"],[52,"m7"],[57,"7"],[54,"m7"],[59,"7"],[52,"m7"],[57,"7"]],style:"bossa",lead:"marimba",scale:[0,2,4,6,7,9,11],root:50},
  spring:{n:"봄날 오르골",bpm:96,sw:.5,spb:8,ch:[[48,"M"],[55,"M"],[57,"m"],[53,"M"]],style:"arp",lead:"bell",scale:[0,2,4,7,9],root:60},
  autumn:{n:"가을 기타",bpm:82,sw:.5,spb:8,ch:[[57,"m"],[53,"M"],[48,"M"],[55,"M"]],style:"pluck",lead:"pluck",scale:[0,2,3,5,7,8,10],root:57},
  winter:{n:"겨울 종소리",bpm:92,sw:.5,spb:8,ch:[[50,"M"],[59,"m"],[55,"M"],[57,"M"]],style:"arp",lead:"bell",sleigh:1,scale:[0,2,4,7,9],root:62},
  spooky:{n:"으스스한 왈츠",bpm:118,sw:.5,spb:6,ch:[[50,"m"],[50,"m"],[55,"m"],[57,"7"],[50,"m"],[58,"M"],[55,"m"],[57,"7"]],style:"waltz",lead:"ther",scale:[0,2,3,5,7,8,11],root:62},
  ocean:{n:"잔잔한 바다",bpm:62,sw:.5,spb:8,ch:[[53,"M7"],[57,"m7"],[50,"m7"],[48,"M7"]],style:"pad",lead:"bell",waves:1,scale:[0,2,4,7,9],root:60},
  cave:{n:"동굴의 울림",bpm:52,sw:.5,spb:8,ch:[[45,"m"],[45,"m"],[41,"M"],[43,"M"]],style:"drone",lead:"pluck",echo:1,scale:[0,3,5,7,10],root:57},
  sakura:{n:"벚꽃 가락",bpm:78,sw:.5,spb:8,ch:[[50,"5"],[50,"5"],[57,"5"],[50,"5"]],style:"koto",lead:"koto",scale:[0,2,4,7,9],root:62},
  starsong:{n:"별의 노래",bpm:72,sw:.5,spb:8,ch:[[57,"m7"],[53,"M7"],[48,"M7"],[55,"M"]],style:"arp",lead:"bell",sleigh:0,scale:[0,2,4,7,9],root:64},
  steam:{n:"태엽 소리",bpm:60,sw:.5,spb:8,ch:[[50,"m"],[58,"M"],[53,"M"],[57,"7"]],style:"clock",lead:"bell",scale:[0,2,3,5,7,8,10],root:62}};
const CHT={M:[0,4,7],m:[0,3,7],"7":[0,4,7,10],M7:[0,4,7,11],m7:[0,3,7,10],m6:[0,3,7,9],m7b5:[0,3,6,10],"5":[0,7,12]};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function bgRand(){BG.seed=(BG.seed*1664525+1013904223)>>>0;return BG.seed/4294967296}
function bgTone(t,m,dur,type,vol,o){
  const c=S.ctx,os=c.createOscillator(),g=c.createGain();o=o||{};
  os.type=type;os.frequency.setValueAtTime(mtof(m),t);if(o.bend)os.frequency.exponentialRampToValueAtTime(mtof(m+o.bend),t+dur);
  if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.5;lg.gain.value=mtof(m)*.012;l.connect(lg);lg.connect(os.frequency);l.start(t);l.stop(t+dur+.1)}
  const a=o.a||.005;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);
  if(o.hold)g.gain.setValueAtTime(vol,t+dur-.05),g.gain.exponentialRampToValueAtTime(.0001,t+dur);else g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  let n=os;if(o.lp){const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=o.lp;os.connect(f);n=f}
  n.connect(g);g.connect(o.dry?BG.out:BG.send||BG.out);if(!o.dry&&BG.send)g.connect(BG.out);
  os.start(t);os.stop(t+dur+.05);
}
function bgNoise(t,dur,vol,hp,lp){
  const c=S.ctx;if(!BG.nb){BG.nb=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=BG.nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=c.createBufferSource();s.buffer=BG.nb;s.loop=true;const g=c.createGain();let n=s;
  if(hp){const f=c.createBiquadFilter();f.type="highpass";f.frequency.value=hp;n.connect(f);n=f}
  if(lp){const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=lp;n.connect(f);n=f}
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.01,dur*.3)+(dur>1?dur*.4:0));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  n.connect(g);g.connect(BG.out);s.start(t,bgRand()*.5);s.stop(t+dur+.05);
}
// voices
const BGV={
  vibe:(t,m,d,v)=>{bgTone(t,m,d*1.6,"sine",v);bgTone(t,m+12,d*.5,"sine",v*.25)},
  marimba:(t,m,d,v)=>{bgTone(t,m,.28,"sine",v*1.1);bgTone(t,m+24,.07,"sine",v*.35)},
  bell:(t,m,d,v)=>{bgTone(t,m,1.2,"sine",v);bgTone(t,m+19,.5,"sine",v*.22);bgTone(t,m+12,.9,"triangle",v*.18)},
  pluck:(t,m,d,v)=>{bgTone(t,m,.7,"triangle",v*1.1,{lp:2200});bgTone(t,m+12,.18,"sawtooth",v*.12,{lp:3000})},
  koto:(t,m,d,v)=>{bgTone(t,m+.4,.9,"triangle",v*1.2,{bend:-.4,lp:2600});bgTone(t,m+12,.12,"square",v*.1,{lp:4000})},
  ther:(t,m,d,v)=>{bgTone(t,m,d*1.8,"sine",v*.9,{vib:1,a:.08,hold:1})},
  rhodes:(t,m,d,v)=>{bgTone(t,m,d,"sine",v);bgTone(t,m,d*.6,"triangle",v*.35,{lp:1800})},
  bass:(t,m,d,v)=>{bgTone(t,m,d,"triangle",v*1.5,{lp:500,dry:1});bgTone(t,m,d*.4,"sine",v*.8,{dry:1})},
  pad:(t,m,d,v)=>{bgTone(t,m-.07,d,"sawtooth",v*.5,{lp:700,a:d*.3,hold:1});bgTone(t,m+.07,d,"sawtooth",v*.5,{lp:700,a:d*.3,hold:1})}};
// one step of the current track
function bgStep(tr,i,t,sd){
  const spb=tr.spb,bar=Math.floor(i/spb),b=i%spb,[root,q]=tr.ch[bar%tr.ch.length],tones=CHT[q].map(x=>root+x),nx=tr.ch[(bar+1)%tr.ch.length][0];
  const lead=BGV[tr.lead],beat=sd*2;
  if(b===0&&bar%tr.ch.length===0)BG.seed=7919+bar;   // phrases repeat with small changes
  if(tr.style==="swing"){
    if(b%2===0){const k=b/2,walk=[tones[0],tones[1],tones[2],k===3?nx-1:tones[tones.length-1]-12+12][k]||tones[0];BGV.bass(t,walk-12,beat*.9,.11);
      bgNoise(t,.09,.035,6000);if(k===1||k===3)bgNoise(t,.05,.05,8000)}
    else if(b===3||b===7)bgNoise(t,.06,.022,6000);
    if((b===3||b===6||(tr.busy&&b===1))&&bgRand()<.7)for(const m of tones.slice(1))BGV.rhodes(t,m+12,beat*.8,.035);
    if(bgRand()<(tr.busy?.55:.38))bgMel(tr,lead,t,beat*.9,tones,.06);
  }else if(tr.style==="bossa"){
    if(b===0||b===3)BGV.bass(t,root-12,beat*.7,.1);if(b===4||b===7)BGV.bass(t,root-5,beat*.7,.09);
    if([0,3,6].includes(b)||(bar%2&&[2,5].includes(b)))for(const m of tones.slice(1))BGV.pluck(t,m+12,beat,.028);
    bgNoise(t,.04,b%2?.018:.03,7000);if(b===2||b===6)bgNoise(t,.03,.03,2500,5000);
    if(bgRand()<.42)bgMel(tr,lead,t,beat,tones,.065);
  }else if(tr.style==="arp"){
    const seq=[0,1,2,1,3,2,1,2],m=(tones[seq[b]%tones.length]||tones[0])+12+(seq[b]>=tones.length?12:0);lead(t,m+12,beat,.05);
    if(b===0){BGV.bass(t,root-12,beat*3.5,.06);BGV.pad(t,root+12,sd*spb,.02)}
    if(tr.sleigh&&b%2===0)bgNoise(t,.05,.02,9000);
    if(b===4&&bgRand()<.5)bgMel(tr,lead,t,beat*2,tones,.05,12);
  }else if(tr.style==="pluck"){
    const seq=[0,2,1,2,0,2,1,2],m=tones[seq[b]%tones.length]+(b%4===3?12:0);BGV.pluck(t,m,beat*1.5,.06);
    if(b===0)BGV.bass(t,root-12,beat*3.6,.07);
    if((b===2||b===6)&&bgRand()<.45)bgMel(tr,BGV.bell,t,beat*2,tones,.035,12);
  }else if(tr.style==="waltz"){
    if(b===0)BGV.bass(t,root-12,beat*.9,.11);
    if(b===2||b===4)for(const m of tones)bgTone(t,m,beat*.5,"square",.014,{lp:900});
    if(b%2===0&&bgRand()<.6)bgMel(tr,lead,t,beat*1.6,tones,.05,12);
  }else if(tr.style==="pad"){
    if(b===0){for(const m of tones)BGV.pad(t,m,sd*spb*1.02,.022);BGV.bass(t,root-12,sd*spb*.9,.05)}
    if(bgRand()<.3)bgMel(tr,lead,t,beat*3,tones,.04,12);
    if(tr.waves&&b===0&&bar%2===0)bgNoise(t,sd*spb*1.8,.05,300,1400);
  }else if(tr.style==="drone"){
    if(b===0){bgTone(t,root-12,sd*spb*1.05,"sine",.07,{a:1,hold:1,dry:1});bgTone(t,root-5,sd*spb*1.05,"sine",.03,{a:1.5,hold:1,dry:1})}
    if(bgRand()<.22)bgMel(tr,lead,t,beat*2,tones,.06,0);
    if(bgRand()<.1)bgTone(t,84+Math.floor(bgRand()*12),.12,"sine",.05,{bend:-5});   // a drip
  }else if(tr.style==="koto"){
    if(b===0)bgTone(t,root-12,sd*spb,"sine",.05,{a:.3,hold:1,dry:1});
    const pat=[1,0,1,1,0,1,0,1][b];if(pat&&bgRand()<.8)bgMel(tr,lead,t,beat*1.5,tones,.07,0);
    if(b===6&&bgRand()<.3){lead(t+sd*.33,BG.mel+2,beat,.04);lead(t+sd*.66,BG.mel,beat,.045)}
  }else if(tr.style==="clock"){
    // a clock: tick on the second, tock between; gears catching now and then; a low hum of the works; a music box over it
    if(b%2===0){bgNoise(t,.02,.1,3500,9000);bgTone(t,98,.03,"square",.03,{dry:1})}else{bgNoise(t,.022,.06,1800,5000);bgTone(t,91,.03,"square",.02,{dry:1})}
    if((b===3||b===7)&&bgRand()<.6)for(let k=0;k<6;k++)bgNoise(t+.06+k*.045,.012,.032,5000);
    if(b===5&&bgRand()<.3){bgNoise(t,1.5,.03,2600,9000);bgNoise(t+.05,.5,.02,6000)}   // a valve lets off steam now and then
    if(b===0){bgTone(t,root-24,sd*spb*1.02,"sawtooth",.028,{lp:180,a:.6,hold:1,dry:1});bgNoise(t,sd*spb,.011,200,700);if(bar%8===0)bgTone(t,root+12,2.6,"sine",.055)}
    if(b%4===0)BGV.pluck(t,tones[(b/4+bar)%tones.length],beat*2,.03);
    if(bgRand()<.45)bgMel(tr,lead,t,beat*2,tones,.045,12);
  }else if(typeof RW_BG!=="undefined"&&RW_BG[tr.style])RW_BG[tr.style](tr,{spb,bar,b,root,tones,nx,beat,t,sd});   // tracks added by rw-src/snd.js
}
// the melody wanders by steps along the track's scale, pulled back toward the middle and the chord
function bgMel(tr,voice,t,d,tones,v,up){
  const sc=tr.scale,base=tr.root+(up||12);let deg=BG.deg==null?sc.length:BG.deg;
  deg+=[-2,-1,-1,1,1,2,0][Math.floor(bgRand()*7)];if(deg<0)deg+=2;if(deg>sc.length*2)deg-=3;BG.deg=deg;
  let m=base+12*Math.floor(deg/sc.length)+sc[((deg%sc.length)+sc.length)%sc.length];
  if(bgRand()<.4){const pc=tones.map(x=>x%12);let best=m,bd=99;for(let k=-3;k<=3;k++)if(pc.includes(((m+k)%12+12)%12)&&Math.abs(k)<bd){bd=Math.abs(k);best=m+k}m=best}
  BG.mel=m;voice(t,m,d,v);
}
function bgTick(){
  const c=S.ctx;if(!c||!BG.tr)return;const tr=BG.tr,sd=60/tr.bpm/2;
  if(BG.next<c.currentTime)BG.next=c.currentTime+.05;
  while(BG.next<c.currentTime+.35){
    try{bgStep(tr,BG.step,BG.next,sd)}catch(e){}
    const odd=BG.step%2;BG.next+=tr.sw===.5?sd:(odd?2*sd*(1-tr.sw):2*sd*tr.sw);BG.step++;
  }
}
function bgStop(){clearInterval(BG.timer);BG.timer=0;if(BG.out&&S.ctx){try{BG.out.gain.cancelScheduledValues(S.ctx.currentTime);BG.out.gain.setTargetAtTime(.0001,S.ctx.currentTime,.15)}catch(e){}}}
function bgStart(key){
  const tr=BG_TR[key];if(!tr||!S.ctx||S.ctx.state!=="running")return;
  if(!BG.out){const c=S.ctx;BG.out=c.createGain();BG.out.gain.value=.0001;BG.bus=c.createGain();BG.bus.gain.value=BG.vol;BG.bus.connect(OUT);BG.out.connect(BG.bus);
    BG.send=c.createGain();BG.send.gain.value=.35;const d=c.createDelay(1);d.delayTime.value=.33;const fb=c.createGain();fb.gain.value=.38;const lp=c.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2200;
    BG.send.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(BG.out);BG.fb=fb}
  BG.fb.gain.value=tr.echo?.6:.32;
  BG.key=key;BG.tr=tr;BG.step=0;BG.deg=null;BG.next=S.ctx.currentTime+.12;
  BG.out.gain.cancelScheduledValues(S.ctx.currentTime);BG.out.gain.setTargetAtTime(.9,S.ctx.currentTime,.4);
  clearInterval(BG.timer);BG.timer=setInterval(bgTick,110);bgTick();
}
/*RW-SND-BEGIN*/
/* ---------- 달성 보상 테마의 배경 음악 4곡 (rw-src/snd.js, 붙이기: python rw-src/paste.py) ----------
   다른 곡처럼 브라우저가 그 자리에서 연주한다(녹음·샘플 없음). 가락은 전부 여기서 새로 지은 것.
   효과음(파도, 갈매기, 선종, 비, 천둥, 울림, 터지는 소리)은 곡 안에 섞여 나온다.
   bgStep 이 모르는 style 을 만나면 RW_BG[style] 을 부른다. x = {spb,bar,b,root,tones,nx,beat,t,sd}. */
Object.assign(BGV,{
  // a fiddle-like voice for the shanty: a filtered saw with a little vibrato
  fiddle:(t,m,d,v)=>{bgTone(t,m,d*1.1,"sawtooth",v*.55,{lp:2400,vib:1,a:.03,hold:1});bgTone(t,m+12,d*.5,"triangle",v*.12)},
  // an organ for the black hole: stacked sines that swell slowly
  organ:(t,m,d,v)=>{bgTone(t,m,d,"sine",v,{a:d*.35,hold:1});bgTone(t,m+12,d,"sine",v*.4,{a:d*.45,hold:1});bgTone(t,m+19,d,"sine",v*.16,{a:d*.5,hold:1})}});
Object.assign(BG_TR,{
  voyage:{n:"순풍의 뱃노래",bpm:108,sw:.5,spb:6,ch:[[50,"m"],[48,"M"],[50,"m"],[57,"m"],[53,"M"],[48,"M"],[50,"m"],[50,"m"]],style:"shanty",lead:"fiddle",scale:[0,2,3,5,7,9,10],root:62},
  blackflag:{n:"검은 깃발",bpm:96,sw:.5,spb:6,ch:[[45,"m"],[45,"m"],[41,"M"],[43,"M"],[45,"m"],[50,"m"],[52,"7"],[45,"m"]],style:"storm",lead:"ther",scale:[0,2,3,5,7,8,11],root:57},
  horizon:{n:"사건의 지평선",bpm:50,sw:.5,spb:8,ch:[[45,"m"],[41,"M"],[48,"M"],[43,"M"]],style:"void",lead:"bell",echo:1,scale:[0,3,5,7,10],root:57},
  genesis:{n:"빅뱅",bpm:124,sw:.5,spb:8,ch:[[48,"M7"],[55,"M"],[57,"m7"],[53,"M7"]],style:"burst",lead:"bell",scale:[0,2,4,7,9],root:60}});
const RW_BG={
  // 대항해 범선: 6박 뱃노래. 낮은 음이 쿵-짝, 손풍금 같은 화음, 바이올린 가락. 파도, 갈매기, 여덟 마디마다 선종.
  shanty(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    if(b===0)BGV.bass(t,root-12,beat*1.3,.1);if(b===3)BGV.bass(t,root-5,beat*1.1,.085);
    if(b===2||b===5||(bar%2&&b===4))for(const m of tones)bgTone(t,m+12,beat*.42,"square",.011,{lp:1500});
    if(b===0||b===3)bgNoise(t,.05,.03,1500,5000);if(b===2||b===5)bgNoise(t,.03,.016,6000);
    if(bgRand()<(b%3===0?.75:.5))bgMel(tr,BGV.fiddle,t,beat*(b%3===0?1.4:.8),tones,.05,12);
    if(b===0&&bar%2===0)bgNoise(t,sd*spb*1.9,.04,300,1300);                                       // a wave
    if(b===0&&bar%8===0){bgTone(t,86,1.6,"sine",.04);bgTone(t+.42,86,1.8,"sine",.035)}           // the ship's bell: ding-ding
    if(b===4&&bgRand()<.07){bgTone(t,91,.16,"sine",.022,{bend:-4});bgTone(t+.2,90,.2,"sine",.02,{bend:-5})}   // a gull
    if(b===1&&bgRand()<.06)bgTone(t,38,.5,"sawtooth",.02,{bend:3,lp:400,dry:1});                 // the hull creaks
  },
  // 검은 해적선: 무거운 북, 낮은 현의 되풀이, 으스스한 가락. 비는 계속 오고, 가끔 천둥이 길게 구른다.
  storm(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    if(b===0){bgTone(t,36,.5,"sine",.16,{bend:-12,dry:1});bgNoise(t,.22,.07,40,220)}             // the big drum
    if(b===3||(bar%4===3&&b===5)){bgTone(t,41,.3,"sine",.09,{bend:-9,dry:1});bgNoise(t,.12,.04,60,300)}
    bgTone(t,(b%2?tones[0]+7:tones[0])-12,beat*.42,"sawtooth",.03,{lp:620,dry:1});               // low strings, short strokes
    if(b===0)for(const m of tones)bgTone(t,m,sd*spb*.98,"sawtooth",.009,{lp:520,a:.5,hold:1});
    if((b===0||b===3)&&bgRand()<.55)bgMel(tr,BGV.ther,t,beat*1.6,tones,.04,12);
    if(b===0){bgNoise(t,sd*spb*1.05,.016,4500);if(bar%2===0)bgNoise(t,sd*spb*1.9,.045,250,1100)}  // rain, and a heavy sea
    if(b===0&&bar%2===1&&bgRand()<.34){bgNoise(t,.12,.08,1800,7000);bgNoise(t+.05,3.4,.11,30,170);bgTone(t+.1,30,2.6,"sine",.09,{bend:-7,a:.2,dry:1})}   // thunder: a crack, then a long roll
  },
  // 블랙홀: 느리게 부푸는 오르간, 아주 낮은 울림, 멀리서 드문드문 울리는 종. 가끔 소리가 아래로 끌려 내려간다.
  void(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    if(b===0){for(const m of tones)BGV.organ(t,m,sd*spb*1.04,.014);
      bgTone(t,root-24,sd*spb*1.05,"sine",.055,{a:1.2,hold:1,dry:1});bgTone(t,root-12+.12,sd*spb*1.05,"sine",.03,{a:1.6,hold:1,dry:1});
      bgNoise(t,sd*spb*1.05,.009,120,480)}
    if(b===0||b===5){bgTone(t,33,.34,"sine",.08,{bend:-10,dry:1})}                                // a slow, deep pulse
    if(b%2===0&&bgRand()<.3)bgMel(tr,BGV.bell,t,beat*3,tones,.036,12);
    if(b===4&&bar%4===2)bgTone(t,root+24,sd*spb*.9,"sine",.02,{bend:-17,a:.4});                   // light bending as it falls in
    if(b===2&&bgRand()<.1)bgTone(t,96+Math.floor(bgRand()*7),.5,"sine",.018,{bend:-2});
  },
  // 빅뱅: 위로 퍼져 올라가는 밝은 가락, 넓은 화음, 가벼운 박. 네 마디마다 차오르다가 한 번 터진다.
  burst(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    const up=[0,1,2,3,1,2,3,4][b],m=tones[up%tones.length]+12*Math.floor(up/tones.length)+12;
    BGV.marimba(t,m+12,beat,.05);if(b%2===1)BGV.marimba(t+sd*.5,m+19,beat,.026);
    if(b===0){BGV.bass(t,root-12,beat*1.8,.085);for(const q of tones)BGV.pad(t,q+12,sd*spb*1.02,.016)}
    if(b===4)BGV.bass(t,root-5,beat*1.2,.06);
    if(b===0||b===4)bgTone(t,43,.2,"sine",.09,{bend:-14,dry:1});if(b===2||b===6)bgNoise(t,.04,.022,7000);
    if((b===2||b===6)&&bgRand()<.5)bgMel(tr,BGV.bell,t,beat*2,tones,.042,12);
    if(b===0&&bar%4===3)bgNoise(t,sd*spb*.98,.035,2500,9000);                                     // the swell before
    if(b===0&&bar%4===0){bgTone(t,48,1.1,"sine",.12,{bend:-24,dry:1});bgNoise(t,.5,.05,300,6000);for(const k of[0,7,12,16,19,24])BGV.bell(t+k*.012,root+24+k,1.2,.022)}   // the bang
  }};
/* ---------- /달성 보상 음악 ---------- */
/*RW-SND-END*/
try{
  BGV.brass=(t,m,d,v)=>{bgTone(t,m,d,"sawtooth",v*.5,{lp:1700,a:.04,hold:1});bgTone(t,m-12,d,"square",v*.12,{lp:900,a:.05})};
  Object.assign(BG_TR,{rdmarch:{n:"원정대 행진곡",bpm:112,sw:.5,spb:8,ch:[[50,"m"],[50,"m"],[46,"M"],[48,"M"],[50,"m"],[53,"M"],[48,"M"],[45,"7"]],style:"march",lead:"brass",scale:[0,2,3,5,7,8,10],root:62}});
  RW_BG.march=function(tr,x){const{b,bar,root,tones,beat,t,sd}=x;
    if(b===0||b===4){bgTone(t,38,.32,"sine",.15,{bend:-10,dry:1});bgNoise(t,.1,.04,50,260)}          // the big drum: left, right
    if(b===2||b===6)bgNoise(t,.09,.045,1400,6500);                                                     // the snare
    if(bar%4===3&&b>=6){bgNoise(t,.04,.03,1800,7000);bgNoise(t+sd*.5,.04,.035,1800,7000)}             // a roll into the next phrase
    if(b===0)BGV.bass(t,root-12,beat*1.6,.1);if(b===4)BGV.bass(t,root-5,beat*1.4,.085);
    if(b===3||b===7)for(const m of tones)bgTone(t,m+12,beat*.35,"square",.01,{lp:1400});
    if(b%2===0&&bgRand()<(b===0?.9:.6))bgMel(tr,BGV.brass,t,beat*(b===0?1.8:1),tones,.05,12);
    if(b===0&&bar%8===0){bgTone(t,root+12,1.4,"sawtooth",.03,{lp:1200,a:.08,hold:1});bgTone(t,root+19,1.4,"sawtooth",.025,{lp:1200,a:.08,hold:1})}   // a horn call
  };
}catch(e){}
function start(ac,out,key){S.ctx=ac;if(OUT!==out){OUT=out;if(BG.bus){try{BG.bus.disconnect();}catch(e){}BG.bus.connect(OUT);}}bgStart(key);}
var SND=window.G3SND;
if(SND&&SND.tracks)Object.keys(BG_TR).forEach(function(k){SND.tracks["lg_"+k]={gen:{start:function(ac,out){start(ac,out,k);},stop:function(){bgStop();}},vol:.9};});
window.YBGM={has:function(k){return !!BG_TR[k];},name:function(k){return BG_TR[k]?BG_TR[k].n:"";},keys:function(){return Object.keys(BG_TR);}};
})();
