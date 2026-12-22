/* 족보 연출: 요트·라지/스몰 스트레이트·포카인드·풀하우스·보너스가 나오면 판 위에 큰 글씨를 띄우고 음성으로 읽습니다.
   옛 요트 다이스(라운지)의 연출을 3D 판으로 옮긴 것입니다. 번쩍이는 효과는 없습니다(글씨 튀어나오기, 요트만 색종이).
   - 언제: 그 칸이 비어 있을 때 굴려서 새로 만들어졌을 때마다. 같은 차례에 이미 만든 것을 그대로 두고 다시 굴리면 또 띄우지 않음.
   - 글씨체: 쓰고 있는 테마를 따름(FONTS). 필요한 글자만 구글 글꼴에서 받아 몇 KB 이고, 못 받으면 기기 글꼴로 나옴.
   - 음성: 마이페이지의 목소리(yd-ttsv)를 따름. 소리 끔이거나 효과음 음량이 0 이면 읽지 않음. */
(function(){
"use strict";
var Y=window.YACHT;
var COMBOS={
  yacht:{cat:11,text:"요트!",color:"#ffd54a",edge:"#7a1d10",size:.26,confetti:true},
  large:{cat:10,text:"라지 스트레이트!",color:"#6ec6ff",edge:"#0d3a5c",size:.1},
  small:{cat:9,text:"스몰 스트레이트!",color:"#8be3b0",edge:"#0f4a2b",size:.1},
  four:{cat:7,text:"포카인드!",color:"#ff8fd8",edge:"#5c1048",size:.17},
  full:{cat:8,text:"풀하우스!",color:"#ffb36b",edge:"#5c2c08",size:.17},
  bonus:{text:"보너스!",sub:"+35점",say:"보너스! 35점",color:"#ffe08a",edge:"#6b4a00",size:.17}
};
var ORDER=["yacht","large","small","four","full"],SHOW_MS=2400;
/* d: 굴린 눈, sc: 점수판 칸, prev: 같은 차례에 다시 굴리기 전 눈(없으면 null) */
function find(d,sc,prev){
  for(var i=0;i<ORDER.length;i++){var c=COMBOS[ORDER[i]].cat;if(sc[c]===null&&Y.calc(d,c)&&!(prev&&Y.calc(prev,c))) return ORDER[i];}
  return null;
}

/* ───── 테마별 글씨체 ───── */
var FONTS={"":"Black Han Sans",
  lavender:"Gowun Dodum",mint:"Jua",coral:"Bagel Fat One",midnight:"Orbit",mocha:"Gowun Batang",
  spring:"Gaegu:wght@700",summer:"Jua",autumn:"Song Myung",winter:"Hi Melody",halloween:"Kirang Haerang",
  ocean:"Do Hyeon",cave:"Gugi",casino:"Gasoek One",deep:"Sunflower:wght@700",sakura:"Yeon Sung",resort:"Bagel Fat One",
  steam:"Stylish",starobs:"Orbit",nova:"Gugi",noir:"Black And White Picture",galleon:"Song Myung",pirate:"Black And White Picture",
  blackhole:"Orbit",bigbang:"Gugi",volcano:"Black Han Sans",
  g3pub:"East Sea Dokdo",g3alley:"Bagel Fat One",g3hill:"Gamja Flower",g3pool:"Diphylleia",g3room:"Poor Story",g3rink:"Gugi",g3gym:"Do Hyeon"};
var CHARS=Object.keys(COMBOS).map(function(k){return COMBOS[k].text+(COMBOS[k].sub||"");}).join("").split("").filter(function(c,i,a){return a.indexOf(c)===i;}).join("");
var LOCAL='"Black Han Sans","Malgun Gothic","Apple SD Gothic Neo",sans-serif',loaded={},font="",family=LOCAL;
function theme(key){
  key=String(key||"");if(!FONTS[key]) key=key.replace(/_/g,"");   /* 보상 테마 id 는 g3_pub 처럼 밑줄이 있음 */
  font=FONTS[key]||FONTS[""];
  var f=font,name="YCombo "+f.split(":")[0];family='"'+name+'",'+LOCAL;
  if(loaded[f]||!window.FontFace||!window.fetch) return;
  loaded[f]=true;
  fetch("https://fonts.googleapis.com/css2?family="+encodeURIComponent(f).replace(/%20/g,"+").replace(/%3A/g,":").replace(/%40/g,"@")+"&text="+encodeURIComponent(CHARS))
    .then(function(r){if(!r.ok) throw new Error("font");return r.text();})
    .then(function(css){var m=/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/.exec(css);if(!m) throw new Error("font");return new FontFace(name,"url("+m[1]+")").load();})
    .then(function(ff){document.fonts.add(ff);})
    .catch(function(){loaded[f]=false;});
}

/* ───── 음성 ───── */
var VOICES={basic:{p:1.18,r:1.12},low:{p:.6,r:.95,g:"m"},high:{p:1.45,r:1.05,g:"f"},fast:{p:1.05,r:1.45},slow:{p:.95,r:.78},anchor:{p:1,r:1.12,g:"f"},kid:{p:1.9,r:1.15,g:"f"},grandpa:{p:.45,r:.8,g:"m"},robot:{p:.1,r:1.05}};
var MALE=/injoon|hyunsu|minjun|bongjin|gookmin|jimin|male|남성|남자/i,canSay="speechSynthesis" in window,speaking=null;
function ls(k){try{return localStorage.getItem(k);}catch(e){return null;}}
/* 기기에 있는 한국어 목소리 가운데 가장 자연스러운 것 */
function nice(v){var n=v.name;return (/natural|neural/i.test(n)?8:0)+(/premium|enhanced|향상|고품질/i.test(n)?6:0)+(/online/i.test(n)?3:0)+(/google|siri/i.test(n)?2:0);}
function pick(g){
  var vs=speechSynthesis.getVoices().filter(function(v){return /^ko/i.test(v.lang);});
  var pool=g?vs.filter(function(v){return /female|여성|여자/i.test(v.name)?g==="f":MALE.test(v.name)===(g==="m");}):vs;
  return (pool.length?pool:vs).sort(function(a,b){return nice(b)-nice(a);})[0]||null;
}
function speak(text,vol){
  var S=window.G3SND;
  if(!canSay||(S&&S.mode()>=2)) return;
  vol*=S?S.vol("sfx")/100:1;if(!(vol>0)) return;
  try{
    var st=VOICES[ls("yd-ttsv")]||VOICES.basic,u=new SpeechSynthesisUtterance(text),v=pick(st.g);
    u.lang="ko-KR";u.pitch=st.p;u.rate=st.r;u.volume=Math.min(1,vol);if(v)u.voice=v;
    speaking=u;   /* 일부 브라우저는 붙들어 두지 않으면 읽다가 끊김 */
    if(speechSynthesis.speaking||speechSynthesis.pending) speechSynthesis.cancel();
    if(speechSynthesis.paused) speechSynthesis.resume();
    speechSynthesis.speak(u);
  }catch(e){}
}
/* 휴대폰(특히 아이폰)은 손가락이 닿았을 때 한 번 말해 두어야 나중에 스스로 말할 수 있음: 첫 누름에 소리 없는 한 줄 */
function warm(){
  ["touchend","click","keydown"].forEach(function(ev){document.removeEventListener(ev,warm,true);});
  if(canSay) try{var u=new SpeechSynthesisUtterance(" ");u.volume=0;u.lang="ko-KR";speechSynthesis.speak(u);}catch(e){}
}
["touchend","click","keydown"].forEach(function(ev){document.addEventListener(ev,warm,true);});

/* ───── 글씨 ───── */
var cur=null,timer=0;
var calm=window.matchMedia?matchMedia("(prefers-reduced-motion: reduce)"):{matches:false};
function hide(){clearTimeout(timer);if(cur){cur.remove();cur=null;}}
/* 점수판과 이름표를 뺀, 주사위 판이 보이는 자리 */
function area(){
  var hud=document.getElementById("hud").getBoundingClientRect(),ft=document.getElementById("foot").getBoundingClientRect();
  var side=ft.left>innerWidth*.3,t=hud.bottom,r=side?ft.left:innerWidth,b=side?innerHeight:ft.top;
  return {l:0,t:t,w:r,h:Math.max(90,b-t)};
}
/* id: COMBOS 의 이름. who: 남의 판이면 그 사람 별명(내 판이면 빈 글자) */
function show(id,who){
  var cb=COMBOS[id];if(!cb) return;
  hide();
  var a=area(),el=document.createElement("div"),t=document.createElement("div");
  el.id="combo";el.setAttribute("role","status");
  el.style.cssText="left:"+a.l+"px;top:"+a.t+"px;width:"+a.w+"px;height:"+a.h+"px";
  if(who){var w=document.createElement("div");w.className="who";w.textContent=who;el.appendChild(w);}
  t.className="txt";t.textContent=cb.text;
  if(cb.sub){var s=document.createElement("span");s.textContent=cb.sub;t.appendChild(s);}
  t.style.fontFamily=family;t.style.color=cb.color;t.style.setProperty("--edge",cb.edge);
  var px=Math.max(cb.confetti?34:22,Math.min(130,a.w*cb.size,a.h*(cb.sub?.26:.4)));
  t.style.fontSize=px+"px";
  el.appendChild(t);document.getElementById("play").appendChild(el);cur=el;
  /* 글씨체마다 폭이 달라서 넘치면 줄임 */
  var k=t.offsetWidth?a.w*.92/t.offsetWidth:1;
  t.style.fontSize=Math.round(px*Math.min(k,1))+"px";
  if(cb.confetti&&!calm.matches) confetti(el,a.w,a.h);
  speak(cb.say||cb.text,who?.6:1);
  timer=setTimeout(hide,SHOW_MS);
}
/* 요트: 색종이가 부드럽게 솟았다 떨어짐(빛 번쩍임 없음) */
function confetti(el,W,H){
  var cv=document.createElement("canvas"),dpr=Math.min(2,window.devicePixelRatio||1),c=cv.getContext("2d"),i,P=[];
  cv.width=W*dpr;cv.height=H*dpr;el.insertBefore(cv,el.firstChild);c.scale(dpr,dpr);
  var col=["#e8b93e","#d9705c","#5bb386","#6aaede","#d987bd"],k=Math.max(.6,Math.min(1.5,Math.min(W,H)/420));
  for(i=0;i<70;i++){var an=-Math.PI*(.15+Math.random()*.7),v=(160+Math.random()*260)*k;
    P.push({x:W*(.3+Math.random()*.4),y:H*.55,vx:Math.cos(an)*v,vy:Math.sin(an)*v,r:Math.random()*6,w:(1.5+Math.random()*3)*(Math.random()<.5?-1:1),s:(4+Math.random()*4)*k,c:col[i%col.length]});}
  var t0=performance.now(),last=t0;
  (function frame(now){
    if(!el.isConnected) return;
    var dt=Math.max(0,Math.min(.05,(now-last)/1000)),age=(now-t0)/1000;last=now;
    c.clearRect(0,0,W,H);c.globalAlpha=Math.max(0,Math.min(1,age/.25,(SHOW_MS/1000-age)/.7));
    P.forEach(function(p){p.vy+=300*k*dt;p.vx*=1-.8*dt;p.vy*=1-.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;
      c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66);c.restore();});
    requestAnimationFrame(frame);
  })(t0);
}
theme("");
window.YCOMBO={find:find,show:show,hide:hide,theme:theme,on:function(){return !!cur;},ids:Object.keys(COMBOS),themes:Object.keys(FONTS),state:function(){return {font:font,ready:document.fonts.check('20px "YCombo '+font.split(":")[0]+'"')};}};
})();
