/* 사람 신고하기. 라운지·예전 2D 화면과 같은 서버 자리(report_user → user_reports)에 보내고, 관리자가 신고 목록에서 봅니다.
   G3REP.open({uid, cid, name, ctx}) : uid 는 로그인한 사람이면 계정 번호, cid 는 기기 번호, ctx 는 증거(방 코드·최근 채팅 등) 글.
   로그인하지 않았으면 서버 규칙(로그인 필요)에 맞춰 익명 계정으로 보냅니다(예전 2D 화면과 같음). */
(function(){
"use strict";
if(window.G3REP) return;
var N=window.G3NET,NODB=N.Q.has("nodb"),box=null,cur=null,busy=false;
var WHY=[["abuse","욕설·비매너"],["cheat","부정행위·버그 악용"],["spam","광고·스팸"],["nickname","부적절한 닉네임"],["other","기타"]];
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uuid(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/i.test(u)?u:null;}
function note(t){var m=$("g3rMsg");if(m)m.textContent=t||"";}
function build(){
  var st=document.createElement("style");
  st.textContent="#g3rep{position:fixed;inset:0;z-index:2147482600;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(6,9,13,.62);pointer-events:auto}#g3rep[hidden]{display:none}"+
    "#g3rep .g3rP{width:min(400px,100%);max-height:92vh;overflow:auto;background:#1e1813;color:#f3efe6;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:9px;font:14px/1.5 'IBM Plex Sans KR',system-ui,sans-serif;box-shadow:0 10px 30px #000a}"+
    "#g3rep h2{margin:0;font-size:18px}#g3rep .g3rD{color:#cbbfae;font-size:12px;margin:0}#g3rep .g3rW{display:flex;flex-wrap:wrap;gap:6px}"+
    "#g3rep .g3rW label{display:flex;align-items:center;gap:5px;padding:6px 10px;border:1px solid rgba(255,255,255,.18);border-radius:999px;cursor:pointer;font-size:13px}#g3rep .g3rW input{accent-color:#f2b63c;margin:0}"+
    "#g3rep textarea{width:100%;box-sizing:border-box;min-height:70px;resize:vertical;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#120e0b;color:inherit;font:inherit;padding:8px}"+
    "#g3rep .g3rB{display:flex;gap:6px;justify-content:flex-end}#g3rep button{font:inherit;font-weight:700;border-radius:10px;padding:9px 14px;cursor:pointer;border:1px solid rgba(255,255,255,.2);background:none;color:inherit}"+
    "#g3rep #g3rSend{background:#c8553d;border-color:transparent;color:#fff}#g3rep #g3rSend:disabled{opacity:.6}#g3rMsg{min-height:1em;color:#ffcf8a;font-size:13px;margin:0}";
  document.head.appendChild(st);
  box=document.createElement("div");box.id="g3rep";box.hidden=true;box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");
  box.innerHTML='<div class="g3rP"><h2>신고하기</h2><p id="g3rWho"></p><div class="g3rW" id="g3rWhy">'+
    WHY.map(function(w,i){return '<label><input type="radio" name="g3rwhy" value="'+w[0]+'"'+(i?"":" checked")+'><span>'+w[1]+'</span></label>';}).join("")+
    '</div><textarea id="g3rDetail" maxlength="300" placeholder="무슨 일이 있었는지 적어 주세요 (선택, 300자까지)"></textarea>'+
    '<p class="g3rD">신고 내용은 관리자만 봐요. 누가 신고했는지는 상대에게 알리지 않아요. 방 코드와 그 사람의 최근 채팅이 증거로 함께 가요.</p>'+
    '<p id="g3rMsg"></p><div class="g3rB"><button type="button" id="g3rX">취소</button><button type="button" id="g3rSend">신고 보내기</button></div></div>';
  document.body.appendChild(box);
  box.addEventListener("click",function(e){if(e.target===box)close();});
  box.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Escape")close();});
  $("g3rX").onclick=close;$("g3rSend").onclick=send;
}
function close(){if(box)box.hidden=true;cur=null;}
function open(t){
  if(!t||(!uuid(t.uid)&&!t.cid)) return;
  if(!box) build();
  cur=t;busy=false;$("g3rSend").disabled=false;
  $("g3rWho").innerHTML='신고할 사람: <b>'+esc(String(t.name||"?").slice(0,20))+'</b>';
  $("g3rDetail").value="";note(NODB?"시험 주소라서 신고를 보낼 수 없어요.":"");
  var r=box.querySelector('input[name=g3rwhy]');if(r)r.checked=true;
  box.hidden=false;
}
/* 로그인 안 한 사람은 익명 계정을 만들어 보냄(서버가 로그인을 요구함) */
function session(c){
  return c.auth.getSession().then(function(r){
    if(r&&r.data&&r.data.session) return c;
    return c.auth.signInAnonymously().then(function(x){if(x.error)throw x.error;return c;});
  });
}
function send(){
  if(busy||!cur) return;
  if(NODB){note("시험 주소라서 신고를 보낼 수 없어요.");return;}
  var t=cur,why=(box.querySelector('input[name=g3rwhy]:checked')||{}).value||"other",detail=$("g3rDetail").value.trim().slice(0,300);
  var ctx="";try{ctx=String((typeof t.ctx==="function"?t.ctx():t.ctx)||"").slice(0,1500);}catch(e){}
  busy=true;$("g3rSend").disabled=true;note("보내는 중…");
  N.sb().then(session).then(function(c){
    return c.rpc("report_user",{p_cid:N.cid(),t_uid:uuid(t.uid),t_cid:t.cid?String(t.cid).slice(0,64):null,t_name:String(t.name||"").slice(0,40),t_post:null,p_reason:why,p_detail:detail||null,p_context:ctx||null});
  }).then(function(r){
    if(r&&r.error) throw r.error;
    close();if(window.G3REP.say)window.G3REP.say("신고를 보냈어요. 관리자가 확인할게요.");
  },function(e){
    var m=String(e&&e.message||"");busy=false;$("g3rSend").disabled=false;
    note(/too many/.test(m)?"신고는 10분에 5번까지 할 수 있어요.":/banned/.test(m)?"이용이 제한된 상태라 신고할 수 없어요.":/anonymous|signup|login required/i.test(m)?"로그인해야 신고할 수 있어요.":"보내지 못했어요. 잠시 후 다시 해 주세요.");
  });
}
window.G3REP={open:open,close:close,say:null};
})();
