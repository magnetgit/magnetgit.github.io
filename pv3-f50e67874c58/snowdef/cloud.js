/* 눈고개 수비대: 하던 판을 계정에 올리고 다른 기기에서 이어 하기(_sql/snowdef/g3-49).
   - 기기의 저장(sd-run 들)이 먼저이고, 여기서는 그것을 서버와 맞추기만 함. 로그인하지 않았거나 서버가 없으면 아무 일도 하지 않음.
   - sd-sync = {u:계정, s:{칸:{r:마지막으로 맞춘 번호, h:그때 내용의 지문}}}. 지문이 다르면 이 기기에서 더 진행한 것.
   - 서버도 바뀌고 이 기기도 더 진행했으면 고르게 함. 고르기 전에는 어느 쪽도 지우거나 덮어쓰지 않음.
   - 한 기기에서 계정을 바꾸면 앞 계정의 판은 sd-keep-<계정> 에 옮겨 두었다가 그 계정으로 돌아오면 되돌림. */
(function(){
"use strict";
var KEY={run:"sd-run",h:"sd-run-h",ch:"sd-run-ch"},GRP=[["run","h"],["ch"]],GAP=40000;
var o=null,Y=null,busy=null,off=false,want=false,last=0,mark={},pick=null,bad={};
function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function set(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}}
function parse(t){try{return JSON.parse(t);}catch(e){return null;}}
function hash(t){if(!t)return "";var h=5381,i=t.length,n=i;while(i--)h=(h*33^t.charCodeAt(i))|0;return n+"."+(h>>>0).toString(36);}
function local(s){return get(KEY[s])||"";}
function at(s){return Y.s[s]||(Y.s[s]={r:0,h:""});}
function dirty(s){return hash(local(s))!==at(s).h;}
function keep(){set("sd-sync",JSON.stringify(Y));}
function dev(){var d=get("sd-dev");if(!d){d=Math.random().toString(36).slice(2,12)+Date.now().toString(36);set("sd-dev",d);}return d;}
function kind(){var t=navigator.maxTouchPoints>0&&matchMedia("(pointer:coarse)").matches;return !t?"pc":Math.min(screen.width,screen.height)>=600?"tablet":"phone";}

function owner(u){
  Y=parse(get("sd-sync"));if(Y&&Y.u===u&&Y.s)return;
  if(Y&&Y.u){var old={y:Y,d:{}};Object.keys(KEY).forEach(function(s){old.d[s]=get(KEY[s]);set(KEY[s],null);});set("sd-keep-"+Y.u,JSON.stringify(old));}
  var k=parse(get("sd-keep-"+u));Y={u:u,s:{}};
  if(k&&k.y&&k.y.s){Y=k.y;Object.keys(KEY).forEach(function(s){if(k.d[s])set(KEY[s],k.d[s]);});set("sd-keep-"+u,null);}
  keep();
}
/* 서버의 판을 이 기기로. 두 기기에서 각각 알아낸 조합과 산 무기는 합침 */
function adopt(s,r){
  var t=r.d||"";at(s).r=r.rev;at(s).h=hash(t);
  if(t){var S=parse(t),a=parse(get("sd-arms"))||{};
    ["own","cb","rc","tc"].forEach(function(k){var L=(Array.isArray(S[k])?S[k]:[]),n=L.length;(Array.isArray(a[k])?a[k]:[]).forEach(function(x){if(L.indexOf(x)<0)L.push(x);});if(L.length>n)S[k]=L;a[k]=L;});
    set("sd-arms",JSON.stringify(a));t=JSON.stringify(S);if(t.length===r.d.length)t=r.d;}
  set(KEY[s],t||null);keep();
}
function push(s){
  var t=local(s),h=hash(t),S=t?parse(t):null;
  return o.rpc("g3_save_put",{p_game:"snowdef",p_slot:s,p_rev:at(s).r,p_d:t||null,p_w:S&&S.w||0,p_dev:dev(),p_kind:kind()}).then(function(a){
    if(!a||!a.ok)return false;at(s).r=a.rev;at(s).h=h;keep();return true;});
}
function group(g){for(var i=0;i<GRP.length;i++)if(GRP[i].indexOf(g)>=0)return GRP[i];}
/* 서버에서 받아 맞춤. 돌려주는 값: 이 기기의 판이 바뀌었는지 */
function pull(){
  var have={};Object.keys(KEY).forEach(function(s){have[s]=at(s).r;});
  return o.rpc("g3_save_get",{p_game:"snowdef",p_have:have}).then(function(rows){
    var R={},ch=false,up=[];pick=null;bad={};(rows||[]).forEach(function(r){if(KEY[r.slot])R[r.slot]=r;});
    GRP.forEach(function(G){
      var take=[],send=[],ask=false,no=false;
      G.forEach(function(s){
        var r=R[s],y=at(s),L=local(s);
        if(!r){y.r=0;y.h="";if(L)send.push(s);return;}
        if(r.same){if(dirty(s))send.push(s);return;}
        if(hash(r.d||"")===hash(L)){y.r=r.rev;y.h=hash(L);return;}
        if(r.dev===dev()&&(L||y.r)){y.r=r.rev;y.h=hash(r.d||"");send.push(s);return;}      /* 내가 올린 것인데 답을 못 받았던 때 */
        if(r.d&&!o.ok(r.d)){no=true;return;}                                      /* 이 판본이 읽지 못하는 판은 건드리지 않음 */
        if(!L||!dirty(s))take.push(s);
        else if(!r.d){y.r=r.rev;y.h="";send.push(s);}                             /* 저쪽 판은 끝났고 여기는 더 진행함: 여기 판을 남김 */
        else{ask=true;take.push(s);}
      });
      if(no){G.forEach(function(s){bad[s]=1;});return;}
      if(!take.length){up=up.concat(send);return;}
      if(o.playing()&&G.indexOf(o.playing())>=0){o.leave(ask);if(take.some(function(s){return local(s)&&dirty(s);}))ask=true;}   /* 하던 중이면 저장하고 첫 화면으로 */
      if(ask){var a=o.best(G.map(local)),b=o.best(G.map(function(s){return R[s]?R[s].same?local(s):R[s].d||"":"";}));
        G.forEach(function(s){bad[s]=1;});if(a&&b&&!pick)pick={G:G,R:R,take:take,a:a,b:b,k:R[take[0]].kind,at:R[take[0]].at};return;}
      take.forEach(function(s){adopt(s,R[s]);if(dirty(s))send.push(s);});ch=true;up=up.concat(send);
    });
    keep();
    return up.reduce(function(p,s){return p.then(function(){return push(s);});},Promise.resolve()).then(function(){return ch;});
  });
}
function run(f){
  if(!Y||off)return Promise.resolve();if(busy){return busy.then(function(){return run(f);});}
  busy=f().then(function(ch){busy=null;o.changed(ch,pick);},function(e){busy=null;want=true;
    if(/PGRST202|42883|Could not find the function/.test(String(e&&(e.code+" "+e.message))))off=true;});   /* 서버에 기능이 아직 없으면 조용히 끔 */
  return busy;
}
function flush(){
  if(!Y||off||busy)return;var L=Object.keys(KEY).filter(function(s){return !bad[s]&&dirty(s);});want=false;last=Date.now();if(!L.length)return;
  run(function(){return L.reduce(function(p,s){return p.then(function(ok){return ok&&push(s);});},Promise.resolve(true)).then(function(ok){return ok?false:pull();});});
}
function choose(mine){
  var p=pick;if(!p)return;pick=null;p.G.forEach(function(s){delete bad[s];});
  if(mine)p.take.forEach(function(s){at(s).r=p.R[s].rev;at(s).h="?";});else p.take.forEach(function(s){adopt(s,p.R[s]);});
  keep();o.changed(!mine,null);run(pull);
}
window.SDCLOUD={
  init:function(q){o=q;owner(q.uid);run(pull);
    setInterval(function(){if(want&&Date.now()-last>GAP)flush();},4000);
    document.addEventListener("visibilitychange",function(){if(document.hidden)flush();else run(pull);});},
  /* 저장할 때마다 부름. 웨이브나 단계가 바뀌면 바로, 아니면 40초마다 올림 */
  touch:function(s,m){if(!Y)return;want=true;if(mark.s!==s||mark.m!==m){mark={s:s,m:m};last=Math.min(last,Date.now()-GAP+3000);}},
  flush:flush,choose:choose,pick:function(){return pick;},
  wait:function(ms){return busy?Promise.race([busy,new Promise(function(r){setTimeout(r,ms);})]):Promise.resolve();},
  _:{hash:hash,pull:function(){return run(pull);},off:function(){return off;}}
};
})();
