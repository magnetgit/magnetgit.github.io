/* 오목: 순수 규칙과 봇. 화면·방은 모릅니다.
   판 15×15, 칸 번호 i = y*15 + x. 돌 색 0 = 흑(먼저 둠), 1 = 백. 빈칸 -1.
   룰 세 가지(대기실에서 고름)
   - free  자유룰: 다섯 개 이상 이으면 이김. 금지 수 없음.
   - std   일반룰(기본): 흑·백 모두 딱 다섯 개만 이김(여섯 개 이상은 이긴 게 아님). 흑·백 모두 쌍삼(열린 삼 두 개를 한 번에) 금지.
   - renju 렌주룰: 흑만 쌍삼·쌍사·장목(여섯 개 이상) 금지, 흑은 딱 다섯 개만 이김. 백은 금지 없이 다섯 개 이상이면 이김.
   다섯을 만드는 수는 금지 모양이 같이 생겨도 둘 수 있습니다(장목 제외). 열린 삼은 "한 수 더 두면 양쪽이 열린 사(막을 수 없는 사)가 되는 삼"으로 봅니다. */
(function(){
"use strict";
var N=15,NN=N*N,C0=7*N+7,DIRS=[[1,0],[0,1],[1,1],[1,-1]];
var RULES={free:"자유룰",std:"일반룰",renju:"렌주룰"};
function at(x,y){return x<0||y<0||x>=N||y>=N?-1:y*N+x;}
function exact(rule,c){return rule==="std"||(rule==="renju"&&c===0);}
/* i 를 지나 d 방향으로 c 색이 몇 개 이어졌나(i 자리는 c 로 친다) */
function run(b,i,c,d){
  var x=i%N,y=(i/N)|0,n=1,k,j;
  for(k=1;;k++){j=at(x+d[0]*k,y+d[1]*k);if(j<0||b[j]!==c)break;n++;}
  for(k=1;;k++){j=at(x-d[0]*k,y-d[1]*k);if(j<0||b[j]!==c)break;n++;}
  return n;
}
function okFive(r,rule,c){return r===5||(r>5&&!exact(rule,c));}
/* i 에 c 를 두면 다섯(이기는 줄)인가. b[i] 는 비어 있거나 c */
function five(b,i,c,rule){
  var o=b[i];b[i]=c;var y=false;
  for(var k=0;k<4&&!y;k++)y=okFive(run(b,i,c,DIRS[k]),rule,c);
  b[i]=o;return y;
}
function line5(b,i,c){
  var best=null;
  DIRS.forEach(function(d){
    var x=i%N,y=(i/N)|0,a=[i],k,j;
    for(k=1;;k++){j=at(x+d[0]*k,y+d[1]*k);if(j<0||b[j]!==c)break;a.push(j);}
    for(k=1;;k++){j=at(x-d[0]*k,y-d[1]*k);if(j<0||b[j]!==c)break;a.unshift(j);}
    if(a.length>=5&&(!best||a.length>best.length))best=a;
  });
  return best;
}
/* b[i]=c 가 놓인 상태에서 d 방향 줄의 "이기는 빈칸"(두면 i 를 포함한 다섯이 되는 칸) */
function winCells(b,i,c,d,rule){
  var x=i%N,y=(i/N)|0,out=[],k,j,m,ok;
  for(k=-4;k<=4;k++){
    if(!k) continue;
    j=at(x+d[0]*k,y+d[1]*k);if(j<0||b[j]!==-1) continue;
    ok=true;for(m=1;m<Math.abs(k);m++){var q=at(x+d[0]*m*Math.sign(k),y+d[1]*m*Math.sign(k));if(b[q]!==c){ok=false;break;}}
    if(!ok) continue;
    b[j]=c;if(okFive(run(b,i,c,d),rule,c))out.push(j);b[j]=-1;
  }
  return out;
}
/* 이기는 빈칸 두 개가 막힌 데 없는 곧은 넷(_XXXX_)의 양 끝인지 */
function straight(w,d){if(w.length!==2)return false;var s=Math.abs(w[0]-w[1]),st=d[1]===0?1:d[0]===0?N:d[0]===d[1]?N+1:N-1;return s===st*5;}
/* b[i]=c 가 놓인 상태에서 d 방향이 열린 삼인가(사가 아닌 경우만) */
function open3(b,i,c,d,rule){
  var x=i%N,y=(i/N)|0,k,j,w;
  for(k=-4;k<=4;k++){
    if(!k) continue;
    j=at(x+d[0]*k,y+d[1]*k);if(j<0||b[j]!==-1) continue;
    b[j]=c;
    if(!five(b,j,c,rule)){w=winCells(b,i,c,d,rule);if(w.length>=2&&straight(w,d)){b[j]=-1;return true;}}
    b[j]=-1;
  }
  return false;
}
/* i 에 c 를 둘 때 생기는 모양: {five, over, fours(사 개수), op4(열린 사), threes(열린 삼 개수)} */
function shape(b,i,c,rule){
  var o=b[i];b[i]=c;
  var r={five:false,over:false,fours:0,op4:false,threes:0},k,d,n,w;
  for(k=0;k<4;k++){
    d=DIRS[k];n=run(b,i,c,d);
    if(okFive(n,rule,c))r.five=true;
    if(n>5)r.over=true;
  }
  if(!r.five)for(k=0;k<4;k++){
    d=DIRS[k];w=winCells(b,i,c,d,rule);
    if(w.length){if(w.length>=2&&straight(w,d)){r.fours++;r.op4=true;}else r.fours+=w.length>=2?2:1;}
    else if(open3(b,i,c,d,rule))r.threes++;
  }
  b[i]=o;return r;
}
/* 금지 수인가 */
function banned(b,i,c,rule){
  if(rule==="free"||(rule==="renju"&&c===1)||b[i]!==-1) return false;
  var s=shape(b,i,c,rule);
  if(s.five) return false;
  if(rule==="renju"){if(s.over||s.fours>=2||s.threes>=2)return true;return false;}
  return s.threes>=2;
}
function why(b,i,c,rule){
  if(!banned(b,i,c,rule)) return "";
  var s=shape(b,i,c,rule);
  return s.over?"장목(여섯 개 이상)":s.fours>=2?"쌍사":"쌍삼";
}

/* ───── 판 ───── */
function newGame(P,o){
  o=o||{};
  var bl=o.black===1?1:0,g={v:1,rule:RULES[o.rule]?o.rule:"std",tl:o.tl||30,mode:"",b:[],mv:[],P:[],turn:bl,seq:0,over:false,win:-1,line:null,end:"",ev:[],en:0,st:[{auto:0,und:0},{auto:0,und:0}]};
  g.mode=g.rule;
  for(var i=0;i<NN;i++)g.b.push(-1);
  for(var s=0;s<2;s++)g.P.push({id:P[s].id,name:P[s].name,bot:P[s].bot||0,c:s===bl?0:1});
  return g;
}
function colorOf(g,s){return g.P[s].c;}
function legal(g,i){return !g.over&&i>=0&&i<NN&&g.b[i]===-1&&!banned(g.b,i,colorOf(g,g.turn),g.rule);}
function push(g,e){e.i=++g.en;g.ev.push(e);if(g.ev.length>8)g.ev.shift();}
function put(g,s,i,auto){
  if(g.over||s!==g.turn||!legal(g,i)) return false;
  var c=colorOf(g,s);g.b[i]=c;g.mv.push(i);g.seq++;
  if(auto)g.st[s].auto++;
  push(g,{t:"put",s:s,p:i,c:c,auto:!!auto});
  if(five(g.b,i,c,g.rule)){g.over=true;g.win=s;g.end="five";g.line=line5(g.b,i,c);push(g,{t:"win",s:s});}
  else if(g.mv.length>=NN){g.over=true;g.win=-1;g.end="draw";push(g,{t:"draw"});}
  else g.turn=1-s;
  return true;
}
function resign(g,s,why){
  if(g.over||s<0||s>1) return false;
  g.over=true;g.win=1-s;g.end=why==="time"?"time":"resign";g.seq++;push(g,{t:"resign",s:s});return true;
}
/* 무르기(혼자 하기만): 내 차례가 다시 오도록 n 수 거두기 */
function undo(g,n){
  if(g.over&&g.end!=="five") return false;
  var k=0;while(k<n&&g.mv.length){var i=g.mv.pop();g.b[i]=-1;k++;}
  if(!k) return false;
  g.over=false;g.win=-1;g.line=null;g.end="";
  var bs=g.P[0].c===0?0:1;g.turn=g.mv.length%2===0?bs:1-bs;
  g.seq++;push(g,{t:"undo",n:k});return true;
}
function ranking(g){
  if(g.win<0) return [{s:0,rank:1},{s:1,rank:1}];
  return [{s:g.win,rank:1},{s:1-g.win,rank:2}];
}
function stones(g,s){var c=colorOf(g,s),n=0;g.mv.forEach(function(i,k){if(k%2===(c===0?0:1))n++;});return n;}
/* 서버에 알릴 수순: 한 수에 두 글자(가로 a~o, 세로 a~o) */
function mvStr(g){return g.mv.map(function(i){return String.fromCharCode(97+i%N)+String.fromCharCode(97+((i/N)|0));}).join("");}
function name(i){return "ABCDEFGHJKLMNOP"[i%N]+(N-((i/N)|0));}

/* ───── 봇 ─────
   1 쉬움: 큰 위협만 보고 꽤 흔들림. 2 보통: 공격·수비 점수로 고름. 3 어려움: 사로 몰아 이기기(VCF) 찾기 + 상대 다음 수까지 봄. */
var WIN=[0,1,6,40,200,0];
function near(b){
  var out=[],seen={},i,x,y,dx,dy,j,any=false;
  for(i=0;i<NN;i++){if(b[i]===-1)continue;any=true;x=i%N;y=(i/N)|0;
    for(dy=-2;dy<=2;dy++)for(dx=-2;dx<=2;dx++){j=at(x+dx,y+dy);if(j>=0&&b[j]===-1&&!seen[j]){seen[j]=1;out.push(j);}}}
  if(!any) out.push(C0);
  return out;
}
/* 다섯 칸 창으로 본 모양 점수(위협 판단과 별개의 부드러운 점수) */
function win5(b,i,c){
  var x=i%N,y=(i/N)|0,sc=0,k,s,m,j,own,bad;
  for(k=0;k<4;k++){var d=DIRS[k];
    for(s=-4;s<=0;s++){own=0;bad=false;
      for(m=s;m<s+5;m++){j=at(x+d[0]*m,y+d[1]*m);if(j<0){bad=true;break;}if(m===0)continue;if(b[j]===c)own++;else if(b[j]!==-1){bad=true;break;}}
      if(!bad)sc+=WIN[Math.min(4,own+1)];
    }
  }
  return sc;
}
function threat(b,i,c,rule){
  if(banned(b,i,c,rule)) return -1;
  var s=shape(b,i,c,rule);
  if(s.five) return 1e7;
  var v=0;
  if(s.op4||s.fours>=2) v=1e6; else if(s.fours&&s.threes) v=4e5; else if(s.threes>=2) v=1e5;
  else if(s.fours) v=3000; else if(s.threes) v=2500;
  return v+win5(b,i,c)*10;
}
function dval(d){return d>=1e7?9.5e6:d>=1e6?9e5:d>=4e5?3e5:d>=1e5?8e4:d*0.6;}
function scored(g,me,noise){
  var b=g.b,op=1-me,rule=g.rule,list=near(b),out=[];
  list.forEach(function(i){
    var a=threat(b,i,me,rule);if(a<0)return;
    var d=threat(b,i,op,rule);if(d<0)d=0;
    var v=a+dval(d)+(noise?Math.random()*noise:0);
    out.push({i:i,v:v,a:a,d:d});
  });
  out.sort(function(p,q){return q.v-p.v;});
  return out;
}
/* 사로만 몰아서 이기는 길(VCF). 있으면 첫 수 */
function vcf(b,c,rule,depth,budget){
  if(depth<=0||budget.n<=0) return -1;
  var list=near(b),i,k;
  for(k=0;k<list.length;k++){i=list[k];if(five(b,i,c,rule)&&!banned(b,i,c,rule))return i;}
  for(k=0;k<list.length;k++){
    i=list[k];if(--budget.n<=0)return -1;
    if(banned(b,i,c,rule)) continue;
    b[i]=c;
    var w=[],dd;for(dd=0;dd<4;dd++)w=w.concat(winCells(b,i,c,DIRS[dd],rule));
    w=w.filter(function(x,p){return w.indexOf(x)===p;});
    var ok=-1;
    if(w.length>=2) ok=i;
    else if(w.length===1){
      var blk=w[0],op=1-c;
      if(banned(b,blk,op,rule)) ok=i;                     /* 상대가 막을 수 없는 자리(금지 수) */
      else if(!five(b,blk,op,rule)){
        b[blk]=op;
        /* 막는 수로 상대가 사를 만들면 그걸 먼저 막아야 하니 여기서는 더 안 봄 */
        var sh=false;for(dd=0;dd<4&&!sh;dd++)sh=winCells(b,blk,op,DIRS[dd],rule).length>0;
        if(!sh&&vcf(b,c,rule,depth-1,budget)>=0) ok=i;
        b[blk]=-1;
      }
    }
    b[i]=-1;
    if(ok>=0) return ok;
  }
  return -1;
}
function bot(g,lv){
  var me=colorOf(g,g.turn),op=1-me,b=g.b.slice(),rule=g.rule,i,k;
  if(!g.mv.length){var c=[C0,C0-1,C0+1,C0-N,C0+N];return lv===1?c[(Math.random()*5)|0]:C0;}
  var L=scored({b:b,rule:rule},me,lv===1?2600:lv===2?400:40);
  if(!L.length){for(i=0;i<NN;i++)if(legal(g,i))return i;return -1;}
  /* 이기는 수 */
  for(k=0;k<L.length;k++)if(L[k].a>=1e7)return L[k].i;
  /* 막아야 하는 수 */
  var must=L.filter(function(x){return x.d>=1e7;});
  if(must.length&&(lv>1||Math.random()<.8)) return must[0].i;
  if(lv===1){
    /* 쉬움: 큰 위협(열린 사·사삼)만 보고, 나머지는 흔들린 점수에서 고름 */
    var big=L.filter(function(x){return x.a>=4e5;});if(big.length&&Math.random()<.7)return big[0].i;
    var top=L.slice(0,6);return top[(Math.random()*Math.min(top.length,Math.random()<.5?2:6))|0].i;
  }
  if(lv===3){
    var v=vcf(b,me,rule,10,{n:2500});if(v>=0)return v;
    if(L[0].a>=4e5) return L[0].i;
    /* 후보마다 한 수 놓아 보고, 상대가 얻는 가장 센 수와 내가 이어 둘 수를 견줌 */
    var opV=vcf(b,op,rule,8,{n:1200})>=0,best=null,bv=-1e18,cand=L.slice(0,10);
    for(k=0;k<cand.length;k++){
      var m=cand[k].i;b[m]=me;
      var R=scored({b:b,rule:rule},op,0),ob=R.length?R[0].a:0,hurt=0;
      if(ob>=1e7)hurt=5e7;else if(ob>=1e5)hurt=ob*1.5;
      if(hurt<1e6&&(opV||ob>=3000)&&vcf(b,op,rule,8,{n:900})>=0)hurt+=4e6;
      var M=scored({b:b,rule:rule},me,0),mine=0;
      for(var q=0;q<M.length&&q<3;q++)mine+=M[q].a*(q?0.25:0.5);
      var val=cand[k].v+Math.min(mine,6e5)-hurt;
      if(val>bv){bv=val;best=m;}
      b[m]=-1;
    }
    return best;
  }
  return L[0].i;
}

window.OMOK={N:N,NN:NN,RULES:RULES,newGame:newGame,legal:legal,put:put,resign:resign,undo:undo,ranking:ranking,stones:stones,mvStr:mvStr,name:name,
  banned:function(g,i){return g.b[i]===-1&&banned(g.b,i,colorOf(g,g.turn),g.rule);},why:function(g,i){return why(g.b,i,colorOf(g,g.turn),g.rule);},
  colorOf:colorOf,bot:bot,_:{five:five,shape:shape,banned:banned,run:run,vcf:vcf}};
})();
