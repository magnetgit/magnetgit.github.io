/* 퀘스트 '모두 받기' (주사위 원정대·요트 로그라이크, 12-18).
   번들은 그대로 두고, 퀘스트 상자(#questBox)에 받을 보상이 2개 이상이면 맨 위에 한 줄을 더합니다.
   누르면 다 채운 퀘스트를 기존 quest_claim 으로 하나씩 차례로 받습니다(서버가 한 번만 주므로 두 번 눌러도 안전). */
(function(){
"use strict";
var busy=false;
function Y(){return window.__yd||null;}
function can(){var y=Y(),d=y&&y.quest&&y.quest.data,a=y&&y.acc;if(!d||!Array.isArray(d.list)||!a||!a.uid)return [];
  return d.list.filter(function(q){return !q.claimed&&(+q.cur||0)>=q.goal;});}
function toast(t){var a=document.getElementById("toast");if(!a)return;a.textContent=t;a.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(function(){a.classList.remove("show");},Math.max(2400,90*t.length));}
function paint(){
  var box=document.getElementById("questBox");if(!box||box.hidden)return;
  var L=can(),row=box.querySelector(".qallrow");
  if(L.length<2||busy){if(row&&!busy)row.remove();return;}
  var pts=L.reduce(function(s,q){return s+(+q.pts||0);},0),txt='받을 보상 <b>'+L.length+'개</b> · +'+pts+'P';
  if(row){var s=row.querySelector("span");if(s.innerHTML!==txt)s.innerHTML=txt;return;}
  row=document.createElement("div");row.className="qallrow";
  row.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 2px;padding:8px 10px;border:1px solid var(--accent);border-radius:12px;background:var(--panel2);font-size:13px";
  row.innerHTML='<span style="min-width:0">'+txt+'</span><button class="btn small" type="button" data-qall style="flex:none">모두 받기</button>';
  var h=box.querySelector(".card-h");if(h)h.after(row);else box.prepend(row);
}
function claimAll(){
  var y=Y(),a=y&&y.acc,L=can();if(busy||!a||!a.sb||!L.length)return;
  busy=true;var box=document.getElementById("questBox");if(box)box.querySelectorAll("[data-qc],[data-qall]").forEach(function(x){x.disabled=true;});
  var got=0,pts=0,bad=0,i=0;
  (function next(){
    if(i>=L.length){busy=false;
      toast(got?(bad?"퀘스트 "+got+"개를 받았어요! +"+pts+"P · "+bad+"개는 잠시 뒤에 다시 받아 주세요.":"퀘스트 "+got+"개 완료! +"+pts+"P"):bad?"아직 받을 수 없어요. 잠시 뒤에 다시 눌러 주세요.":"이미 받은 퀘스트예요.");
      if(y.quest&&y.quest.load)y.quest.load(true);return;}
    Promise.resolve(a.sb.rpc("quest_claim",{p_id:L[i++].id})).then(function(r){var d=r&&!r.error&&r.data;if(d&&d.ok){if(!d.dup){got++;pts+=+d.pts||0;}}else bad++;next();},function(){bad++;next();});
  })();
}
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("#questBox [data-qall]")){e.preventDefault();claimAll();}});
var mo=new MutationObserver(function(){paint();});
function hook(){var b=document.getElementById("questBox");if(b&&!b._qall){b._qall=1;mo.observe(b,{childList:true,attributes:true,attributeFilter:["hidden"]});paint();}}
setInterval(hook,1000);hook();
})();
