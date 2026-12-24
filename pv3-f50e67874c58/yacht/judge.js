/* 요트 다이스: 서버가 굴리는 내 점수판. 서버 함수는 _sql/security/g3-38-yacht-onecard-judge.sql
   - 기록이 남는 판에서는 내 주사위를 서버가 굴리고 점수도 서버가 계산합니다. 화면은 받은 눈을 보여 주기만 합니다.
   - 답이 늦으면 한 번 더 부릅니다. 같은 굴림을 다시 불러도 서버는 같은 눈을 돌려줍니다.
   - 3.5초 안에 못 받거나 서버 점수판과 화면이 어긋나면 live=false: 판은 이 기기의 주사위로 이어지고 기록만 남지 않습니다. */
(function(root){
"use strict";
function make(o){   /* o: {rpc, key, cid} */
  var J={live:true,k:0,r:0,d:null},sec=null,q;
  function off(){J.live=false;return null;}
  function call(fn,a,ms){
    return new Promise(function(res){
      var end=false;function go(){o.rpc(fn,a).then(function(x){if(!end&&x){end=true;res(x);}},function(){});}
      go();setTimeout(function(){if(!end)go();},ms*.5);setTimeout(function(){if(!end){end=true;res(null);}},ms);
    });
  }
  function next(f){q=q.then(function(){return J.live?f():null;}).catch(off);return q;}
  q=call("yd_open",{p_key:o.key,p_cid:o.cid},6000).then(function(x){
    if(!x||x.err||!x.secret) return off();
    sec=x.secret;J.k=x.k;J.r=x.rolls;J.d=x.rolls?x.dice:null;
  });
  function arg(a){a.p_key=o.key;a.p_cid=o.cid;a.p_secret=sec;return a;}
  /* 굴리기: k = 채운 칸 수, r = 이번 차례에 이미 굴린 수 → {d:눈 5개, h:붙잡은 것 0/1} 또는 null */
  J.roll=function(k,r,held){
    var done=false,slow=new Promise(function(res){setTimeout(function(){if(!done)res(off());},3500);});
    return Promise.race([slow,next(function(){
      if(k!==J.k||(r!==J.r&&r+1!==J.r)) return off();   /* r+1 = 앞서 굴린 답이 방에 닿지 못한 것: 같은 눈을 다시 받음 */
      return call("yd_roll",arg({p_k:k,p_r:r,p_held:held.map(Boolean)}),3400).then(function(x){
        if(!x||x.err||!Array.isArray(x.dice)) return off();
        J.r=x.rolls;J.d=x.dice;return {d:x.dice,h:x.held.map(function(v){return v?1:0;})};
      });
    }).then(function(x){done=true;return x;})]);
  };
  /* 칸 고르기: d = 화면의 눈. 서버 눈과 다르면 이 판은 기록하지 않음 */
  J.pick=function(k,c,d){
    return next(function(){
      if(k===J.k-1&&c===J.c) return true;   /* 같은 칸을 빠르게 두 번 누른 것 */
      if(k!==J.k||!J.d||J.d.join()!==d.join()) return off();
      return call("yd_pick",arg({p_k:k,p_cat:c}),8000).then(function(x){if(!x||x.err)return off();J.k++;J.c=c;J.r=0;J.d=null;return x;});
    });
  };
  /* 끝: 다른 사람이 아직 두는 중이면(wait) 조금 뒤 다시 물음 → "ok" | "few" | "fast" | "fail" */
  J.end=function(info){
    return next(function(){
      if(J.k!==12) return off();
      var waits=[3,6,10,15,20,25,30,30],n=0;
      function go(){
        return call("yd_end",arg(info),10000).then(function(x){
          if(!x) return "fail";
          if(x.wait) return n<waits.length?new Promise(function(r){setTimeout(r,waits[n++]*1000);}).then(go):"fail";
          return x.ok?"ok":x.why==="few"?"few":x.err==="fast"?"fast":"fail";
        });
      }
      return go();
    }).then(function(x){return x||"off";});
  };
  return J;
}
root.YJUDGE={make:make};
})(window);
