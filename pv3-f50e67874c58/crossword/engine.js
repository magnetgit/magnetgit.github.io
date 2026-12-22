/* 십자말풀이 규칙과 퍼즐 만들기(화면 없음, node 로도 돌릴 수 있음).
   - 낱말은 한 칸에 한 글자. 글자가 같은 칸에서만 가로·세로가 만나고, 나란히 붙어 엉뚱한 낱말이 생기지 않게 놓습니다.
   - 낱말을 맞히면 그 칸들이 채워집니다. 그래서 만나는 낱말이 저절로 다 채워지면, 마지막 칸을 채운 사람이 그 낱말도 얻습니다.
   - 멀티: 낱말 하나에 10점. 점수가 같으면 맞힌 글자 수, 그것도 같으면 그 점수에 먼저 닿은 사람이 앞.
   - 판에는 낱말 번호·자리만 담습니다: W[k]=[낱말 번호,x,y,방향(0 가로,1 세로)], own[k]=-1 남음 · 0~7 맞힌 자리 · -2 저절로 열림. */
(function(root){
"use strict";
var B=root.CWB,W=B.W;
var SIZES={s:{n:9,w:12,t:"작은 판"},m:{n:11,w:18,t:"보통 판"},l:{n:13,w:26,t:"큰 판"},b:{n:15,w:40,t:"크게"},h:{n:19,w:60,t:"아주 크게"}};
var PT=10,LOCK=3000,OPEN_MS=40000,OPEN_FAST=20000,HINT_MS=20000;
/* 난이도마다 섞는 낱말: [쉬운 낱말, 상식 낱말, 어려운 상식 낱말]의 무게 */
var MIX={1:[1,0,0],2:[1,1.1,0],3:[.35,1.2,1.5]};
function rng(s){s=s>>>0||1;return function(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function pickSeed(){var a=new Uint32Array(1);if(root.crypto&&root.crypto.getRandomValues)root.crypto.getRandomValues(a);else a[0]=Math.random()*4294967296;return a[0]%2147483646+1;}
/* 한 판에 쓸 후보 낱말: 최근에 나온 것(avoid)은 뒤로 */
function pool(r,df,cnt,avoid){
  var m=MIX[df]||MIX[1],a=[],i,w;
  for(i=0;i<W.length;i++){w=m[W[i][2]-1];if(!w)continue;a.push([Math.pow(r(),1/w)-(avoid&&avoid[W[i][0]]?2:0),i]);}
  a.sort(function(x,y){return y[0]-x[0]||x[1]-y[1];});
  return a.slice(0,cnt).map(function(x){return x[1];});
}
/* 같은 말이 겹치는 낱말(김치·김치전)이나 뜻풀이가 다른 답을 알려 주는 낱말은 한 판에 같이 넣지 않음 */
function clash(a,b){var x=W[a],y=W[b];return x[0].indexOf(y[0])>=0||y[0].indexOf(x[0])>=0||x[1].indexOf(y[0])>=0||y[1].indexOf(x[0])>=0;}
function tryGen(r,n,want,P){
  var N=n*n,ch=new Array(N).fill(""),use=new Uint8Array(N),by={},out=[],used={},i,j;
  P.forEach(function(wi){var s=W[wi][0];for(j=0;j<s.length;j++)(by[s[j]]=by[s[j]]||[]).push([wi,j]);});
  function put(wi,x,y,d){var s=W[wi][0];for(var q=0;q<s.length;q++){var c=(y+(d?q:0))*n+x+(d?0:q);ch[c]=s[q];use[c]|=d?2:1;}out.push([wi,x,y,d]);used[wi]=1;}
  function fit(s,x,y,d){
    var L=s.length,dx=d?0:1,dy=d?1:0,ex=x+dx*(L-1),ey=y+dy*(L-1),cr=0;
    if(x<0||y<0||ex>=n||ey>=n) return 0;
    if(d?y>0&&ch[(y-1)*n+x]:x>0&&ch[y*n+x-1]) return 0;
    if(d?ey<n-1&&ch[(ey+1)*n+x]:ex<n-1&&ch[y*n+ex+1]) return 0;
    for(var q=0;q<L;q++){
      var cx=x+dx*q,cy=y+dy*q,c=cy*n+cx;
      if(ch[c]){if(ch[c]!==s[q]||use[c]&(d?2:1))return 0;cr++;}
      else if(d?(cx>0&&ch[c-1])||(cx<n-1&&ch[c+1]):(cy>0&&ch[c-n])||(cy<n-1&&ch[c+n])) return 0;
    }
    return cr===L?0:cr;
  }
  var first=P.filter(function(wi){var L=W[wi][0].length;return L>=3&&L<=n;})[0];
  if(first==null) return out;
  i=W[first][0].length;put(first,(n-i)>>1,n>>1,0);
  var mid=(n-1)/2;
  while(out.length<want){
    var best=[],lim=-1e9;
    for(var c=0;c<N;c++){
      if(!ch[c]||use[c]===3) continue;
      var d=use[c]===1?1:0,cx=c%n,cy=(c-cx)/n,L=by[ch[c]];if(!L) continue;
      for(i=0;i<L.length;i++){
        var wi=L[i][0];if(used[wi]) continue;
        j=L[i][1];var s=W[wi][0],x=cx-(d?0:j),y=cy-(d?j:0),cr=fit(s,x,y,d);if(!cr) continue;
        var far=Math.max(Math.abs(cx-mid),Math.abs(cy-mid))/n,v=(cr-1)*9+r()*2.2+Math.min(4,s.length)*.25+(far<.35?.6:0);
        if(best.length<12||v>lim){best.push([v,wi,x,y,d]);best.sort(function(a,b){return b[0]-a[0];});if(best.length>12)best.pop();lim=best[best.length-1][0];}
      }
    }
    var ok=false;
    for(i=0;i<best.length&&!ok;i++){var b=best[i],bad=false;for(j=0;j<out.length&&!bad;j++)bad=clash(out[j][0],b[1]);
      if(bad)used[b[1]]=1;else{put(b[1],b[2],b[3],b[4]);ok=true;}}
    if(!best.length) break;
  }
  return out;
}
/* 퍼즐 하나. 여러 번 만들어 보고 낱말 수가 차고 만나는 칸이 많은 것을 고름. 돌려주는 값 {w,h,W} 는 빈 가장자리를 잘라 낸 것 */
function gen(seed,sz,df,avoid){
  var S=SIZES[sz]||SIZES.m,r=rng(seed),best=null,bv=-1;
  var T0=Date.now();
  for(var t=0;t<40;t++){
    var a=tryGen(r,S.n,S.w,pool(r,df,S.w*16+300,avoid)),cells={},cn=0,sum=0;
    a.forEach(function(p){var L=W[p[0]][0].length;sum+=L;for(var q=0;q<L;q++){var c=(p[2]+(p[3]?q:0))*100+p[1]+(p[3]?0:q);if(!cells[c]){cells[c]=1;cn++;}}});
    var v=Math.min(a.length,S.w)*10+(sum-cn)*3;
    if(v>bv){bv=v;best=a;}
    if(best.length>=S.w?t>=9&&Date.now()-T0>120:Date.now()-T0>900) break;
  }
  var x0=99,y0=99,x1=0,y1=0;
  best.forEach(function(p){var L=W[p[0]][0].length-1;x0=Math.min(x0,p[1]);y0=Math.min(y0,p[2]);x1=Math.max(x1,p[1]+(p[3]?0:L));y1=Math.max(y1,p[2]+(p[3]?L:0));});
  best=best.map(function(p){return [p[0],p[1]-x0,p[2]-y0,p[3]];}).sort(function(a,b){return a[3]-b[3]||a[2]-b[2]||a[1]-b[1];});
  return {w:x1-x0+1,h:y1-y0+1,W:best};
}
/* 판 정보 풀기(화면·규칙 공용): 칸 목록, 낱말마다 칸, 칸마다 가로/세로 낱말, 번호 */
function lay(g){
  var C={},K=[],num=[],byC={},n=0;
  g.W.forEach(function(p,k){
    var s=W[p[0]][0],a=[];
    for(var q=0;q<s.length;q++){var c=(p[2]+(p[3]?q:0))*g.w+p[1]+(p[3]?0:q);a.push(c);if(!C[c])C[c]={c:c,x:c%g.w,y:Math.floor(c/g.w),ch:s[q],a:-1,d:-1,n:0};C[c][p[3]?"d":"a"]=k;}
    K.push(a);(byC[a[0]]=byC[a[0]]||[]).push(k);
  });
  Object.keys(byC).map(Number).sort(function(a,b){return a-b;}).forEach(function(c){n++;C[c].n=n;byC[c].forEach(function(k){num[k]=n;});});
  return {C:C,K:K,num:num};
}
function word(g,k){return W[g.W[k][0]][0];}
function clue(g,k){return W[g.W[k][0]][1];}
/* 지금 보이는 칸 */
function filled(g,L){var f={};g.own.forEach(function(o,k){if(o!==-1)L.K[k].forEach(function(c){f[c]=1;});});(g.op||[]).forEach(function(c){f[c]=1;});return f;}
function norm(t){t=String(t||"");if(t.normalize)t=t.normalize("NFC");return t.replace(/[^가-힣]/g,"");}
/* 넣은 글자를 칸에 맞춤: 전체를 다 쓴 것으로 볼지, 빈칸만 채운 것으로 볼지. 돌려주는 값은 칸마다 글자("" = 아직) */
function align(g,L,k,t,f){
  var K=L.K[k],n=K.length,bl=[],i,full=false;
  for(i=0;i<n;i++)if(!f[K[i]])bl.push(i);
  if(t.length>bl.length||bl.length===n) full=true;
  else{var hit=0,ok=true;for(i=0;i<t.length;i++)if(f[K[i]]){if(L.C[K[i]].ch===t[i])hit++;else ok=false;}full=ok&&hit>0&&!(t.length===bl.length&&bl.every(function(b,j){return L.C[K[b]].ch===t[j];}));}
  var out=new Array(n).fill("");
  if(full)for(i=0;i<n;i++)out[i]=t[i]||"";else for(i=0;i<t.length;i++)out[bl[i]]=t[i];
  return out;
}
function check(g,L,k,t){
  t=norm(t);var s=word(g,k);if(!t) return false;if(t===s) return true;
  var f=filled(g,L),bl="";L.K[k].forEach(function(c,i){if(!f[c])bl+=s[i];});
  return bl.length>0&&t===bl;
}
/* 다 채워진 낱말을 주인에게(만나는 낱말까지 이어서). 돌려주는 값은 새로 얻은 낱말들 */
function settle(g,L,seat){
  var got=[],f=filled(g,L);
  L.K.forEach(function(a,k){if(g.own[k]===-1&&a.every(function(c){return f[c];})){g.own[k]=seat;got.push(k);}});
  return got;
}
function award(g,L,seat,k,now){
  if(g.own[k]!==-1) return [];
  g.own[k]=seat;var got=[k].concat(settle(g,L,seat)),p=g.P[seat];
  got.forEach(function(q){p.n++;p.sc+=PT;p.ch+=L.K[q].length;});p.at=now;g.last=now;return got;
}
/* 멀티에서 틀린 답: 그 낱말의 글자 수만큼 깎음(0점 아래로는 안 내려감). 돌려주는 값은 깎인 점수 */
function miss(g,L,seat,k,now){
  var p=g.P[seat],d=Math.min(p.sc,L.K[k].length);p.bad++;if(d){p.sc-=d;p.at=now;}return d;
}
function left(g){var n=0;g.own.forEach(function(o){if(o===-1)n++;});return n;}
/* 한 글자 열기. k 를 주면 그 낱말에서, 안 주면 남은 낱말 가운데 빈칸이 많은 것부터(그 칸으로 낱말이 끝나 버리지 않는 칸을 먼저) */
function openCell(g,L,r,k,want){
  var f=filled(g,L),c=[],hard=[];
  L.K.forEach(function(a,q){
    if(g.own[q]!==-1||(k!=null&&q!==k)) return;
    a.forEach(function(x){if(f[x])return;var C=L.C[x],end=[C.a,C.d].some(function(w){return w>=0&&g.own[w]===-1&&L.K[w].filter(function(z){return !f[z];}).length===1;});(end?hard:c).push(x);});
  });
  var P=k!=null?c.concat(hard):c.length?c:hard;if(!P.length) return -1;
  var x=want!=null&&P.indexOf(want)>=0?want:P[Math.floor(r()*P.length)];
  g.op.push(x);return x;
}
/* 등수: 점수 → 글자 수 → 그 점수에 먼저 닿은 사람. 0점끼리는 같은 등수 */
function ranks(P){
  function cmp(a,b){return b.sc-a.sc||b.ch-a.ch||(a.sc?a.at-b.at:0);}
  return P.map(function(p){var r=1;P.forEach(function(q){if(cmp(q,p)<0)r++;});return r;});
}
/* 솔로 기록: 걸린 시간 + 힌트 하나에 20초 */
function soloMs(ms,h){return Math.round(ms+h*HINT_MS);}
root.CW={W:W,SIZES:SIZES,PT:PT,LOCK:LOCK,OPEN_MS:OPEN_MS,OPEN_FAST:OPEN_FAST,HINT_MS:HINT_MS,rng:rng,pickSeed:pickSeed,gen:gen,lay:lay,word:word,clue:clue,filled:filled,norm:norm,align:align,check:check,settle:settle,award:award,miss:miss,left:left,openCell:openCell,ranks:ranks,soloMs:soloMs};
})(typeof window!=="undefined"?window:globalThis);
