/* 게임 라운지 서비스 워커(홈 화면 설치용 + 다시 열 때 빨리 뜨게).
   지키는 것: 새 버전이 늦게 보이는 일이 없게, ?v 꼬리표 방식과 그대로 맞물리게.
   - 페이지(html)는 언제나 네트워크 먼저. 인터넷이 끊겼을 때만 저장해 둔 페이지(없으면 안내 화면).
     → 새 버전을 올리면 다음에 열 때 바로 새 페이지를 받고, 그 페이지가 새 ?v 로 새 파일을 부름.
   - ?v= 가 붙은 파일(js·css·json·그림·소리)과 이름에 해시가 든 파일(app.3f9a….js)은 저장본을 바로 쓰고, 뒤에서 한 번 새로 받아 둠.
     ?v 를 깜빡 안 올린 파일도 다음번 열 때는 새것이 됨. 같은 파일의 옛 ?v 저장본은 지움.
   - 바뀌지 않는 바깥 파일(구글 글꼴 조각, jsdelivr 의 @버전 고정 파일)은 저장본 먼저.
   - 그 밖(꼬리표 없는 파일, 서버(supabase), 캐시 끔(no-store) 요청, 소리 일부 받기(range), 다른 저장소의 페이지)은 손대지 않음.
   - 문제가 생기면: 주소 끝에 ?nosw 를 붙여 열면 이 기기에서 해제(g3kit/pwa.js). 모두에게서 끄려면 _handoff/pwa.md 의 '끄는 법'.
   이 파일은 루트(/sw.js)와 미리보기(/pv3-…/sw.js)가 같은 내용이고, 자기 자리(범위)만 맡습니다. */
"use strict";
var SWV="1218-pwa1";                       /* 이 파일의 규칙을 바꾸면 올림(옛 저장소를 지움) */
var C_PAGE="g3-page-"+SWV, C_FILE="g3-file-"+SWV, C_CDN="g3-cdn-1";
var KEEP=[C_PAGE,C_FILE,C_CDN];
var MAX_FILE=500;                          /* 파일 저장본이 이보다 많으면 오래된 것부터 지움 */
/* 이 저장소의 폴더만 맡음(같은 주소를 쓰는 다른 저장소, 예: /yacht-dice/ 는 그대로 둠) */
var DIRS=["g3kit","assets","tablekit","raid","lounge","home",
  "alkkagi","archery","baseball","blackjack","board","bowling","carom","crossword","curling","darts","freecell","golf","hockey","hills","holdem","klondike","ludo","mage","mines","omok","onecard","pinball","plane","pool","quiz","snowdef","spider","tabletennis","yacht","yut"];
var EXT=/\.(js|mjs|css|json|png|jpg|jpeg|webp|gif|svg|ico|glb|gltf|bin|ktx2|woff2?|mp3|ogg|m4a|wav|txt)$/i;
var BASE=new URL(self.registration.scope).pathname;   /* "/" 또는 "/pv3-…/" */

self.addEventListener("install",function(){self.skipWaiting();});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return /^g3-/.test(k)&&KEEP.indexOf(k)<0;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

function mine(u){
  if(u.origin!==location.origin||u.pathname.indexOf(BASE)!==0)return false;
  var rel=u.pathname.slice(BASE.length);
  if(rel.indexOf("/")<0)return rel!=="sw.js";            /* 첫 화면과 그 옆 파일(lounge.css 등) */
  return DIRS.indexOf(rel.split("/")[0])>=0;
}
function versioned(u){
  if(!EXT.test(u.pathname))return false;
  if(/\.[0-9a-f]{8,}\.(js|mjs|css)$/i.test(u.pathname)&&!u.search)return true;   /* 해시 이름 */
  var ps=Array.from(u.searchParams.keys());
  if(ps.length!==1||ps[0]!=="v")return false;
  var v=u.searchParams.get("v");
  return !!v&&!/^\d{9,}$/.test(v);                        /* ?v=Date.now() 같은 매번 다른 값은 제외 */
}
function cdn(u){
  if(u.hostname==="fonts.gstatic.com")return true;
  if(u.hostname==="cdn.jsdelivr.net"&&/^\/npm\/(@[^/]+\/)?[^/@]+@\d+\.\d+\.\d+\//.test(u.pathname))return true;
  return false;
}
function good(r){return r&&r.ok&&(r.type==="basic"||r.type==="cors")&&r.status===200;}

self.addEventListener("fetch",function(e){
  var q=e.request;
  if(q.method!=="GET"||q.headers.has("range"))return;
  if(q.cache==="no-store"||q.cache==="reload"||q.cache==="no-cache")return;
  var u;try{u=new URL(q.url);}catch(x){return;}
  if(u.origin!==location.origin){if(cdn(u))e.respondWith(cacheFirst(q,C_CDN,e));return;}
  if(!mine(u))return;
  if(q.mode==="navigate"){e.respondWith(page(q,u,e));return;}
  if(versioned(u)){e.respondWith(swr(q,u,e));return;}
});

/* 페이지: 네트워크 먼저, 끊기면 저장본(주소의 ?…는 빼고 경로로 찾음) */
function page(q,u,e){
  var key=u.origin+u.pathname;
  return fetch(q).then(function(r){
    if(good(r)){var c=r.clone();e.waitUntil(caches.open(C_PAGE).then(function(ca){return ca.put(key,c);}));}
    return r;
  },function(err){
    return caches.open(C_PAGE).then(function(ca){return ca.match(key);}).then(function(m){return m||offline();});
  });
}
/* ?v 파일: 저장본 바로 + 뒤에서 새로 받아 둠 */
function swr(q,u,e){
  return caches.open(C_FILE).then(function(ca){
    return ca.match(q).then(function(hit){
      var net=fetch(q).then(function(r){
        if(good(r)){var c=r.clone();e.waitUntil(ca.put(q,c).then(function(){return tidy(ca,u);}));}
        return r;
      });
      if(hit){e.waitUntil(net.catch(function(){}));return hit;}
      return net;
    });
  });
}
function cacheFirst(q,name,e){
  return caches.open(name).then(function(ca){
    return ca.match(q).then(function(hit){
      if(hit)return hit;
      return fetch(q).then(function(r){
        if(good(r)){var c=r.clone();e.waitUntil(ca.put(q,c));}
        return r;
      });
    });
  });
}
/* 같은 경로의 옛 ?v 저장본을 지우고, 너무 많으면 오래된 것부터 */
function tidy(ca,u){
  return ca.keys().then(function(ks){
    var del=[];
    ks.forEach(function(k){var x=new URL(k.url);if(x.pathname===u.pathname&&x.search!==u.search)del.push(k);});
    var rest=ks.length-del.length;
    for(var i=0;rest>MAX_FILE&&i<ks.length;i++){if(del.indexOf(ks[i])<0){del.push(ks[i]);rest--;}}
    return Promise.all(del.map(function(k){return ca.delete(k);}));
  });
}
function offline(){
  var h='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>게임 라운지</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#efebe2;color:#1c2420;'+
    'font:16px/1.6 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;text-align:center;padding:24px;box-sizing:border-box}'+
    '@media (prefers-color-scheme:dark){body{background:#0c1311;color:#ecefe9}}b{display:block;font-size:20px;margin-bottom:6px}'+
    'button{margin-top:16px;font:inherit;font-weight:700;border:0;border-radius:14px;padding:11px 20px;background:#c6442f;color:#fff}</style></head>'+
    '<body><div><b>인터넷에 연결되어 있지 않아요</b>연결되면 다시 열어 주세요. 게임은 친구와 실시간으로 이어져 있어서 인터넷이 필요해요.'+
    '<br><button onclick="location.reload()">다시 열기</button></div></body></html>';
  return new Response(h,{status:200,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
}
