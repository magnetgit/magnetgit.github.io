/* 견습 마법사 소리: 고양이 대사 목소리 · 몹 소리 · 마법 효과음
   파일이 있으면 파일(assets/mage/sfx/<이름>.mp3, 목록은 같은 폴더 list.json), 없으면 아래 합성음.
   이름 규칙
     목소리  v-<고양이 0~7>-<표정 n h s d c a b z m f l>, 줄이면 v-<고양이>.  다른 인물: v-z1~v-z4(보스), v-P(교장), v-S(쪽지)
     몹      m-<몹 키>-die / -call / -atk   (몹 키: a b c d x h p g j j2 s w m f k e z1 z2 z3 z4)
     마법    s-<마법 키>  (없으면 s-<속성>-<종류>-<등급대 0~2> 합성음), 기본 마법탄 s-bolt-<속성>(낮고 짧은 소리, 0.9초에 한 번까지)
   소리 크기는 공통 효과음 막대(G3SND), 멈춤·소리 끔이면 나지 않음. 한꺼번에 몰리지 않게 이름마다·전체 간격을 둠. */
(function(){
var S=window.G3SND,K=window.SV;if(!S||!K)return;
var BASE="../assets/mage/sfx/",SFV="?v=1221-sfx3",HAVE={},NOF=/[?&]noassets/.test(location.search);
if(!NOF)fetch(BASE+"list.json"+SFV).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(a){if(!Array.isArray(a))return;a=a.filter(function(n){return /^[a-z0-9_-]{1,40}$/i.test(n);});a.forEach(function(n){HAVE[n]=1;});
  /* 몹·마법 소리는 바로 받고, 목소리는 그 고양이를 고를 때 받음(데이터 아끼기) */
  S.loadSfx(BASE,a.filter(function(n){return !/^v-\d/.test(n)&&!/^s-(?!base-)/.test(n);}));   /* 마법별 소리(s-<키>)는 처음 쓸 때 받음 */prepQ.forEach(prep);prepQ=[];}).catch(function(){});
var prepped={},prepQ=[],listOk=false;
function prep(hk){hk=+hk;if(prepped[hk])return;if(!Object.keys(HAVE).length){if(prepQ.indexOf(hk)<0)prepQ.push(hk);return;}prepped[hk]=1;S.loadSfx(BASE,Object.keys(HAVE).filter(function(n){return n==="v-"+hk||n.indexOf("v-"+hk+"-")===0;}));}
var R=function(a,b){return a+Math.random()*(b-a);};

/* ── 고양이 목소리: 고양이마다 음색·높이, 표정마다 높낮이 ── */
var CV=[{w:"square",f:560,g:1.25,v:.045},{w:"triangle",f:720,g:1.15,v:.08},{w:"sine",f:640,g:1.08,v:.08},{w:"triangle",f:600,g:.92,v:.08},
        {w:"sine",f:400,g:.9,v:.1},{w:"triangle",f:280,g:.95,v:.1},{w:"sine",f:700,g:1.06,v:.08},{w:"square",f:340,g:.85,v:.04}];
var EX={n:0,h:3,s:-3,d:-5,c:-4,a:2,b:4,z:-7,m:5,f:1,l:6};
var OTH={z1:{w:"sawtooth",f:150,g:.8,v:.05},z2:{w:"square",f:300,g:1.3,v:.04},z3:{w:"sine",f:200,g:.7,v:.1},z4:{w:"sawtooth",f:120,g:.85,v:.05},P:{w:"triangle",f:240,g:.95,v:.09},S:{w:"sine",f:900,g:1,v:.04}};
function vdef(name,c,semi){S.def(name,function(k){var f=c.f*Math.pow(2,(semi+R(-1.5,1.5))/12);k.tone(k.t,c.w,f,f*c.g,R(.05,.08),c.v,.008);});}
CV.forEach(function(c,i){Object.keys(EX).forEach(function(e){vdef("v-"+i+"-"+e,c,EX[e]);});});
Object.keys(OTH).forEach(function(k){vdef("v-"+k+"-n",OTH[k],0);});
var vt=[];
function hush(){vt.forEach(clearTimeout);vt=[];}
function voice(who,e,txt){
  hush();if(who==null||who==="N")return;
  var hk=typeof who==="number"||/^\d$/.test(who)?+who:who,ee=EX[e]!=null?e:"n";
  var full="v-"+hk+"-"+ee,short="v-"+hk;if(typeof hk==="number")prep(hk);
  if(HAVE[full]){S.sfx(full);return;}if(HAVE[short]){S.sfx(short);return;}
  var syn=typeof hk==="number"?full:"v-"+hk+"-n";
  var n=Math.max(2,Math.min(9,Math.round(String(txt||"").replace(/\s/g,"").length/3)));
  for(var i=0;i<n;i++)vt.push(setTimeout(function(){S.sfx(syn);},i*(hk===4||hk===5?95:72)));
}

/* ── 몹 소리: 종류별 무리 ── */
var MF={a:"pump",j:"jelly",j2:"jelly",p:"pump",k:"pot",b:"bat",f:"book",c:"straw",d:"bone",x:"bone",h:"witch",g:"ghost",e:"ghost",s:"spider",w:"broom",m:"mummy",z1:"boss",z2:"witch",z3:"boss",z4:"boss"};
var MS={
 pump:{die:function(k){k.tone(k.t,"sine",260,90,.12,.14);k.noise(k.t,"lowpass",900,200,.8,.08,.08);},call:function(k){[0,.09,.18].forEach(function(d,i){k.tone(k.t+d,"square",520+i*60,460,.05,.025);});},atk:function(k){k.noise(k.t,"lowpass",600,120,.7,.25,.25);k.tone(k.t,"sine",120,50,.3,.25);}},
 jelly:{die:function(k){k.tone(k.t,"sine",420,900,.09,.1);},call:function(k){k.tone(k.t,"sine",300,500,.12,.06);},atk:function(k){k.tone(k.t,"sine",200,120,.1,.08);}},
 pot:{die:function(k){k.noise(k.t,"bandpass",500,200,2,.3,.12);k.tone(k.t,"triangle",180,90,.3,.1);},call:function(k){[0,.12,.22].forEach(function(d){k.tone(k.t+d,"sine",R(180,260),R(260,340),.1,.06);});},atk:function(k){[0,.1].forEach(function(d){k.tone(k.t+d,"sine",220,330,.12,.07);});}},
 bat:{die:function(k){k.tone(k.t,"square",2200,1200,.05,.02);},call:function(k){k.tone(k.t,"triangle",3000,2600,.04,.03);k.tone(k.t+.07,"triangle",3200,2700,.04,.03);},atk:function(k){k.tone(k.t,"triangle",2600,1800,.05,.03);}},
 book:{die:function(k){k.noise(k.t,"highpass",3000,0,.7,.08,.08);},call:function(k){k.noise(k.t,"bandpass",2200,1400,1,.06,.05);k.noise(k.t+.08,"bandpass",2200,1400,1,.06,.05);},atk:function(k){k.noise(k.t,"bandpass",1800,900,1.2,.1,.08);}},
 straw:{die:function(k){k.noise(k.t,"bandpass",1500,600,.8,.25,.1);},call:function(k){k.noise(k.t,"bandpass",1200,800,1,.2,.05);},atk:function(k){k.noise(k.t,"bandpass",900,2200,1,.22,.14);}},
 bone:{die:function(k){[0,.05,.11].forEach(function(d){k.tone(k.t+d,"square",R(900,1300),600,.03,.03);});},call:function(k){k.tone(k.t,"square",1100,900,.025,.025);k.tone(k.t+.08,"square",1000,800,.025,.025);},atk:function(k){k.noise(k.t,"highpass",2500,0,.8,.06,.08);}},
 witch:{die:function(k){k.tone(k.t,"sawtooth",700,300,.25,.03);},call:function(k){[0,.1,.2,.3].forEach(function(d,i){k.tone(k.t+d,"square",880-i*40,820-i*40,.06,.02);});},atk:function(k){k.tone(k.t,"triangle",1200,600,.15,.05);}},
 ghost:{die:function(k){k.tone(k.t,"sine",500,180,.45,.08,.05);},call:function(k){k.tone(k.t,"sine",320,520,.5,.05,.15);},atk:function(k){k.tone(k.t,"sine",520,260,.25,.07,.03);}},
 spider:{die:function(k){k.tone(k.t,"square",1600,800,.04,.02);},call:function(k){[0,.04,.08].forEach(function(d){k.noise(k.t+d,"highpass",4000,0,.8,.015,.04);});},atk:function(k){k.noise(k.t,"bandpass",1200,600,1,.12,.06);}},
 broom:{die:function(k){k.noise(k.t,"bandpass",1000,400,1,.2,.08);},call:function(k){k.noise(k.t,"bandpass",700,1800,1.2,.3,.06);},atk:function(k){k.noise(k.t,"bandpass",600,2600,1.2,.25,.12);}},
 mummy:{die:function(k){k.tone(k.t,"sawtooth",140,80,.4,.04);},call:function(k){k.tone(k.t,"sawtooth",110,95,.6,.035,.1);},atk:function(k){k.tone(k.t,"sawtooth",130,70,.3,.05);}},
 boss:{die:function(k){[0,.2,.4].forEach(function(d,i){k.tone(k.t+d,"sawtooth",160-i*30,60,.5,.06);});},call:function(k){k.tone(k.t,"sawtooth",90,70,.8,.06,.2);},atk:function(k){k.tone(k.t,"sine",80,40,.4,.3);k.noise(k.t,"lowpass",400,80,.7,.3,.2);}}
};
Object.keys(MF).forEach(function(m){["die","call","atk"].forEach(function(a){S.def("m-"+m+"-"+a,MS[MF[m]][a]);});});

/* ── 마법: 속성(음색) × 종류(모양) × 등급대(겹음·낮은음) ── */
var ELT={fire:{w:"sawtooth",f:300,n:"lowpass"},ice:{w:"sine",f:1300,n:"highpass"},wind:{w:"triangle",f:700,n:"bandpass"},star:{w:"triangle",f:1000,n:"highpass"},leaf:{w:"triangle",f:460,n:"bandpass"}};
var TY={
 shot:function(k,e,v){k.tone(k.t,e.w,e.f*1.6,e.f*.8,.08,v);k.noise(k.t,e.n,e.f*3,e.f,.9,.05,v*.5);},
 homing:function(k,e,v){[0,.05,.1].forEach(function(d,i){k.tone(k.t+d,"sine",e.f*(1.2+i*.25),e.f*(1.4+i*.25),.06,v*.7);});},
 rain:function(k,e,v){k.tone(k.t,"sine",e.f*2,e.f*.6,.3,v*.7);},
 chain:function(k,e,v){[0,.03,.06,.09].forEach(function(d){k.tone(k.t+d,"square",R(e.f*1.5,e.f*2.5),e.f,.025,v*.4);});},
 nova:function(k,e,v){k.tone(k.t,"sine",e.f*.4,e.f*.2,.3,v*1.2);k.noise(k.t,e.n,e.f*2,e.f*.5,.8,.25,v*.6);},
 boomer:function(k,e,v){k.noise(k.t,"bandpass",e.f,e.f*2.5,1.4,.2,v*.8);},
 tornado:function(k,e,v){k.noise(k.t,"bandpass",e.f*.8,e.f*2,1.5,.35,v*.7);},
 roots:function(k,e,v){k.tone(k.t,"sawtooth",e.f*.3,e.f*.25,.25,v*.4);k.noise(k.t,"bandpass",500,300,2,.2,v*.5);}
};
var BANDV=[.06,.08,.1],BANDH=[0,7,12];
Object.keys(ELT).forEach(function(el){
  Object.keys(TY).forEach(function(ty){[0,1,2].forEach(function(b){S.def("s-"+el+"-"+ty+"-"+b,function(k){var e=ELT[el],v=BANDV[b];TY[ty](k,e,v);
    if(b){k.tone(k.t+.02,"sine",e.f*Math.pow(2,BANDH[b]/12),0,.25+b*.1,v*.35);k.tone(k.t,"sine",e.f*.25,0,.3,v*.6);}
    if(b===2)k.tone(k.t+.12,"triangle",e.f*1.5,0,.35,v*.25);});});});
  /* 기본 마법탄은 계속 나니 높은 "삐" 없이 낮고 부드럽게 */
  S.def("s-bolt-"+el,function(k){var e=ELT[el];k.noise(k.t,"lowpass",Math.min(900,e.f*1.2),300,.8,.12,.025);k.tone(k.t,"sine",e.f*.35,e.f*.25,.08,.015);});
});
/* 마법 소리 파일은 아래 작은 소리 장치로 틀어서 효과음 막대의 SPV 배로(기본 크기를 조금 낮춤). 받기 전엔 합성음 */
var SPV=.7;   /* 기본 마법탄(s-bolt)은 계속 나니 그 0.45배 */
function spName(k){var Sp=K.SP[k];if(!Sp)return null;var fn=Sp.base?"s-bolt-"+Sp.el[0]:"s-"+k;if(HAVE[fn]&&lbuf(fn))return "@"+fn;if(Sp.base)return "s-bolt-"+Sp.el[0];
  var ty=TY[Sp.t]?Sp.t:"nova",b=Sp.tier>=5?2:Sp.tier>=2?1:0;return "s-"+Sp.el[0]+"-"+ty+"-"+b;}

/* ── 몰림 막기 ── */
var last={},tot=[];
function play(name,gap){var now=performance.now();if(!name)return;if(now-(last[name]||0)<gap)return;tot=tot.filter(function(x){return now-x<1000;});if(tot.length>=14)return;last[name]=now;tot.push(now);if(name.charAt(0)==="@")pbuf(name.slice(1));else S.sfx(name);}
function pbuf(n){if(S.mode()>=2||S.vol("sfx")<=0||!lctx())return;var b=LB[n]&&LB[n].buf;if(!b)return;if(LA.state==="suspended")LA.resume();try{var s_=LA.createBufferSource(),g=LA.createGain();g.gain.value=S.vol("sfx")/100*.9*SPV*(/^s-bolt-/.test(n)?.45:1);s_.buffer=b;s_.connect(g);g.connect(LG);s_.start(LA.currentTime+.005);}catch(e){}}
var callT=0;
/* ── 이어지는 소리(광선·블랙홀·숨결 s-<키>-loop.mp3): 1.8초 파일의 0.1~1.7초를 되풀이, 커지고 작아짐은 0.3초에 걸쳐 부드럽게 ──
   공통 소리 부품은 한 번 소리만 틀어서, 이것만 작은 소리 장치를 따로 씀(효과음 크기·소리 끔 설정은 그대로 따름) */
var LA=null,LG=null,LB={},LP={};
function lctx(){if(LA)return LA;try{LA=new (window.AudioContext||window.webkitAudioContext)();LG=LA.createGain();LG.gain.value=1;LG.connect(LA.destination);}catch(e){LA=null;}return LA;}
function lbuf(k){var b=LB[k];if(b)return b.buf||null;if(!lctx())return null;b=LB[k]={buf:null};fetch(BASE+(/^s-/.test(k)?k:"s-"+k+"-loop")+".mp3"+SFV).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();}).then(function(ab){return new Promise(function(ok,no){lctx().decodeAudioData(ab,ok,no);});}).then(function(x){b.buf=x;},function(){b.bad=1;});return null;}
function loops(want){
  var off=S.mode()>=2||S.vol("sfx")<=0||NOF,lv=S.vol("sfx")/100*.42;if(off)want={};
  var ks=Object.keys(want).filter(function(k){return HAVE["s-"+k+"-loop"];});
  if(ks.length&&!lctx())return;
  if(LA&&LA.state==="suspended"&&ks.length)LA.resume();
  ks.forEach(function(k){var buf=lbuf(k);if(!buf)return;var p=LP[k],v=Math.max(0,Math.min(1,want[k]))*lv,t=LA.currentTime;
    if(!p){var s_=LA.createBufferSource(),g=LA.createGain();s_.buffer=buf;s_.loop=true;s_.loopStart=.1;s_.loopEnd=Math.min(1.7,buf.duration-.05);g.gain.setValueAtTime(0.0001,t);g.connect(LG);s_.connect(g);s_.start(t,.1);p=LP[k]={s:s_,g:g};}
    p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(Math.max(.0001,v),t,.1);p.end=0;});
  Object.keys(LP).forEach(function(k){if(want[k]&&HAVE["s-"+k+"-loop"])return;var p=LP[k],t=LA.currentTime;if(!p.end){p.end=1;p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(.0001,t,.12);try{p.s.stop(t+.6);}catch(e){}}delete LP[k];});
}
window.MSND={loops:loops,voice:voice,hush:hush,prep:prep,have:function(){return Object.keys(HAVE);},
  cast:function(k,mine){var Sp=K.SP[k];if(!Sp)return;play(spName(k),Sp.base?900:Sp.tier>=5?260:140);},
  mob:function(kind,act){if(!MF[kind])return;play("m-"+kind+"-"+act,act==="die"?90:act==="atk"?220:600);},
  /* 둘레 몹 하나가 가끔 소리(1.4~3초마다) */
  ambient:function(E,me){var now=performance.now();if(now<callT||!me||!E||!E.length)return;callT=now+R(1400,3000);
    var near=E.filter(function(e){return Math.abs(e.x-me.x)<11&&Math.abs(e.y-me.y)<9;});if(!near.length)return;var e=near[Math.floor(Math.random()*near.length)];this.mob(e.kk||e.k,"call");},
  keys:function(){return {voice:"v-<0~7>-<n h s d c a b z m f l> · v-<0~7> · v-z1~z4 · v-P · v-S",mob:Object.keys(MF).map(function(m){return "m-"+m+"-die/call/atk";}),spell:Object.keys(K.SP).map(function(k){return "s-"+k;})};}};
})();
