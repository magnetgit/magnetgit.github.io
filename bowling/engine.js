/* 볼링 규칙 두뇌. 화면·물리·시간·통신을 모릅니다. 브라우저와 node 양쪽에서 돕니다.
   "점수판(card)" 하나가 레인 하나입니다. 개인전: 사람마다 점수판 하나(모두 동시에).
   팀전: 팀마다 점수판 하나, 팀원이 프레임마다 돌아가며 칩니다(이어 치기). 팀끼리는 동시에.
   핀 번호 0~9 = 1번~10번 핀. mask 의 비트가 1 이면 서 있는 핀. 끝나는 조건은 settle() 한 곳에만 있습니다. */
(function(root){
"use strict";
var ALL=1023;
function bits(m){var c=0;while(m){c+=m&1;m>>=1;}return c;}
/* players: [{id,name,bot,team}], opts: {team:bool} */
function newGame(players,opts){
  var team=!!(opts&&opts.team),cards=[],i;
  if(team){
    var by={};
    for(i=0;i<players.length;i++){var t=players[i].team|0;(by[t]=by[t]||[]).push(i);}
    Object.keys(by).sort().forEach(function(t){cards.push(card("팀 "+"ABCD".charAt(+t),by[t],+t));});
  }else for(i=0;i<players.length;i++) cards.push(card(players[i].name,[i],-1));
  return {team:team,P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0,team:p.team|0};}),cards:cards,over:false,last:{n:0}};
}
function card(name,members,team){return {name:name,team:team,members:members,rolls:[],masks:[],by:[],done:false};}
/* 지금 상태: {f:프레임 0~9, ball:몇 번째 공 0~2, up:서 있는 핀 mask, done} */
function state(c){
  var r=c.rolls,i=0,f=0,n=r.length;
  while(f<9){
    if(i>=n) return {f:f,ball:0,up:ALL,done:false};
    if(r[i]===10){i++;f++;continue;}
    if(i+1>=n) return {f:f,ball:1,up:c.masks[i],done:false};
    i+=2;f++;
  }
  var k=n-i;
  if(k===0) return {f:9,ball:0,up:ALL,done:false};
  if(k===1) return {f:9,ball:1,up:r[i]===10?ALL:c.masks[i],done:false};
  if(k===2){
    if(r[i]===10) return {f:9,ball:2,up:r[i+1]===10?ALL:c.masks[i+1],done:false};
    if(r[i]+r[i+1]===10) return {f:9,ball:2,up:ALL,done:false};
  }
  return {f:9,ball:3,up:0,done:true};
}
/* 지금 칠 사람(players 번호). 끝났으면 -1 */
function who(c){var s=state(c);return s.done?-1:c.members[s.f%c.members.length];}
function cardOf(g,pi){for(var i=0;i<g.cards.length;i++)if(g.cards[i].members.indexOf(pi)>=0)return i;return -1;}
function settle(g,c){
  if(state(c).done) c.done=true;
  for(var i=0;i<g.cards.length;i++) if(!g.cards[i].done) return;
  g.over=true;
}
/* 공 하나의 결과. up: 치고 난 뒤 서 있는 핀 mask (치기 전에 서 있던 핀 안에서만). 성공하면 true */
function roll(g,ci,up){
  var c=g.cards[ci]; if(!c||c.done) return false;
  var s=state(c); up=up|0;
  if(up<0||up>ALL||(up&~s.up)!==0) return false;          /* 쓰러진 핀이 다시 설 수는 없습니다 */
  var k=bits(s.up)-bits(up),pi=c.members[s.f%c.members.length];
  c.rolls.push(k);c.masks.push(up);c.by.push(pi);
  var strike=s.up===ALL&&up===0&&(s.ball===0||s.f===9), spare=!strike&&up===0&&k>0;
  g.last={n:g.last.n+1,ci:ci,pi:pi,k:k,f:s.f,ball:s.ball,strike:strike,spare:spare,gutter:k===0,split:s.ball===0&&isSplit(up)};
  settle(g,c);
  return true;
}
/* 시간 초과·자리 비움: 이번 프레임의 남은 공을 0핀으로 넘깁니다 */
function skip(g,ci){
  var c=g.cards[ci]; if(!c||c.done) return false;
  var f=state(c).f,s;
  do{s=state(c);roll(g,ci,s.up);g.last.skip=true;}while(!c.done&&state(c).f===f&&state(c).ball>0);
  return true;
}
/* 스플릿: 첫 공에 1번 핀이 쓰러지고, 남은 핀들이 서로 떨어져 있을 때 (간단한 판정: 이웃 핀끼리 이어지지 않은 두 덩어리 이상) */
var ADJ=[[1,2],[0,2,3,4],[0,1,4,5],[1,4,6,7],[1,2,3,5,7,8],[2,4,8,9],[3,7],[3,4,6,8],[4,5,7,9],[5,8]];
function isSplit(up){
  if(up&1||bits(up)<2) return false;
  var seen=0,start=-1,i;for(i=0;i<10;i++)if(up>>i&1){start=i;break;}
  var st=[start];seen|=1<<start;
  while(st.length){var a=st.pop();for(i=0;i<ADJ[a].length;i++){var b=ADJ[a][i];if((up>>b&1)&&!(seen>>b&1)){seen|=1<<b;st.push(b);}}}
  return seen!==up;
}
/* 점수판 10칸: [{r:[표시 글자…], cum:누적 점수 또는 null(아직 못 정함)}] */
function frames(c){
  var r=c.rolls,n=r.length,out=[],i=0,f,cum=0,open=true;
  function lab(v,prev){return v===10&&prev==null?"X":(prev!=null&&prev+v===10)?"/":v===0?"-":String(v);}
  for(f=0;f<9;f++){
    var o={r:[],cum:null};
    if(i<n){
      if(r[i]===10){o.r=["X"];if(i+2<n&&open){cum+=10+r[i+1]+r[i+2];o.cum=cum;}else open=false;i++;}
      else{
        o.r=[lab(r[i],null)];
        if(i+1<n){o.r.push(lab(r[i+1],r[i]));
          if(r[i]+r[i+1]===10){if(i+2<n&&open){cum+=10+r[i+2];o.cum=cum;}else open=false;}
          else if(open){cum+=r[i]+r[i+1];o.cum=cum;}
        }else open=false;
        i+=2;
      }
    }else open=false;
    out.push(o);
  }
  var t=r.slice(i),o10={r:[],cum:null};
  if(t.length>0)o10.r.push(lab(t[0],null));
  if(t.length>1)o10.r.push(t[0]===10?lab(t[1],null):lab(t[1],t[0]));
  if(t.length>2)o10.r.push((t[0]===10&&t[1]!==10)?lab(t[2],t[1]):lab(t[2],null));
  if(c.done&&open){cum+=t[0]+t[1]+(t[2]||0);o10.cum=cum;}
  out.push(o10);
  return out;
}
/* 지금까지의 점수 (아직 안 친 보너스 공은 0 으로 셉니다. 다 끝나면 정확한 최종 점수) */
function score(c){
  var r=c.rolls,n=r.length,i=0,s=0,f;
  function v(k){return k<n?r[k]:0;}
  for(f=0;f<9&&i<n;f++){
    if(r[i]===10){s+=10+v(i+1)+v(i+2);i++;}
    else if(v(i)+v(i+1)===10&&i+1<n){s+=10+v(i+2);i+=2;}
    else{s+=v(i)+v(i+1);i+=2;}
  }
  if(f===9) for(;i<n;i++) s+=r[i];
  return s;
}
function strikes(c){var k=0,s=replay(c);for(var i=0;i<s.length;i++)if(s[i].strike)k++;return k;}
function spares(c){var k=0,s=replay(c);for(var i=0;i<s.length;i++)if(s[i].spare)k++;return k;}
/* 공마다 {f,ball,k,strike,spare,pi} */
function replay(c){
  var t=card(c.name,c.members,c.team),g={cards:[t],over:false,last:{n:0}},out=[];
  for(var i=0;i<c.rolls.length;i++){roll(g,0,c.masks[i]);out.push({f:g.last.f,ball:g.last.ball,k:g.last.k,strike:g.last.strike,spare:g.last.spare,pi:c.by[i]});}
  return out;
}
/* 순위: 점수 높은 순, 같으면 같은 등수 */
function ranking(g){
  var a=g.cards.map(function(c,ci){return {ci:ci,score:score(c),strikes:strikes(c),spares:spares(c)};});
  a.sort(function(p,q){return q.score-p.score||p.ci-q.ci;});
  for(var i=0;i<a.length;i++) a[i].rank=(i>0&&a[i].score===a[i-1].score)?a[i-1].rank:i+1;
  return a;
}
/* 상태가 규칙에 맞는지 (검사용) */
function audit(g){
  var bad=[],all=true;
  g.cards.forEach(function(c,ci){
    if(!c.done) all=false;
    if(c.rolls.length>21) bad.push("공 수 넘음 "+ci);
    var t=card(c.name,c.members,c.team),h={cards:[t],over:false,last:{n:0}};
    for(var i=0;i<c.rolls.length;i++){if(!roll(h,0,c.masks[i])){bad.push("다시 놓기 실패 "+ci+":"+i);break;}if(t.rolls[i]!==c.rolls[i])bad.push("핀 수 불일치 "+ci+":"+i);if(h.last.pi!==c.by[i])bad.push("친 사람 불일치 "+ci+":"+i);}
    if(t.done!==c.done) bad.push("끝 표시 불일치 "+ci);
    var s=score(c); if(s<0||s>300) bad.push("점수 범위 "+ci);
    var fr=frames(c); if(c.done&&fr[9].cum!==s) bad.push("누적 점수 불일치 "+ci+" "+fr[9].cum+"/"+s);
    for(var k=1;k<10;k++) if(fr[k].cum!=null&&fr[k-1].cum==null) bad.push("누적 순서 "+ci);
  });
  if(g.over!==all) bad.push("판 끝 표시 불일치");
  return bad;
}
var API={ALL:ALL,bits:bits,newGame:newGame,state:state,who:who,cardOf:cardOf,roll:roll,skip:skip,isSplit:isSplit,frames:frames,score:score,strikes:strikes,spares:spares,replay:replay,ranking:ranking,audit:audit};
if(typeof module!=="undefined"&&module.exports) module.exports=API;
root.BOWL=API;
})(typeof window!=="undefined"?window:globalThis);
