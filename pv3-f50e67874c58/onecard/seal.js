/* 손패 숨기기. 방 연결은 방 사람 모두가 같은 판(G)을 받으므로, 각자의 손패는 방장과 그 사람만 아는 열쇠로 가려서 넣습니다.
   열쇠: 기기마다 ECDH(P-256) 한 쌍을 만들고 공개 열쇠만 주고받아, 방장과 나 사이에서만 같은 비밀(32바이트)이 나옵니다.
   가리기: 비밀 + 판 번호로 만든 수열을 글자에 겹칩니다(동기 함수라 판을 보낼 때 바로 씀). 친구끼리 개발자 도구로 엿보는 것을 막는 정도입니다. */
(function(){
"use strict";
var S=window.crypto&&crypto.subtle,mine=null,pubB64="",cache={},waiting={};
function b64(u8){var s="";for(var i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);return btoa(s);}
function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
var ready=!S?Promise.resolve(false):S.generateKey({name:"ECDH",namedCurve:"P-256"},false,["deriveBits"]).then(function(k){
  mine=k;return S.exportKey("raw",k.publicKey);
}).then(function(raw){pubB64=b64(new Uint8Array(raw));return true;},function(){return false;});
/* 상대 공개 열쇠로 비밀을 만들어 둠. 다 되면 cb */
function derive(peer,cb){
  if(!peer||typeof peer!=="string"||peer.length>200) return;
  if(cache[peer]){if(cb)cb();return;}
  if(waiting[peer]){if(cb)waiting[peer].push(cb);return;}
  waiting[peer]=cb?[cb]:[];
  ready.then(function(ok){
    if(!ok) throw 0;
    return S.importKey("raw",unb64(peer),{name:"ECDH",namedCurve:"P-256"},false,[]);
  }).then(function(pk){return S.deriveBits({name:"ECDH",public:pk},mine.privateKey,256);})
    .then(function(bits){cache[peer]=new Uint32Array(bits);var l=waiting[peer];delete waiting[peer];l.forEach(function(f){f();});},
      function(){delete waiting[peer];});
}
function h32(s){var h=2166136261>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h;}
function stream(w,nonce){
  var n=h32(nonce),a=(w[0]^n)>>>0,b=(w[1]^Math.imul(n,2654435761))>>>0,c=(w[2]^w[4])>>>0,d=(w[3]^w[5]^w[6]^w[7])>>>0,i;
  function next(){a>>>=0;b>>>=0;c>>>=0;d>>>=0;var t=(a+b)|0;a=b^b>>>9;b=c+(c<<3)|0;c=(c<<21|c>>>11);d=d+1|0;t=t+d|0;c=c+t|0;return t>>>0;}
  for(i=0;i<24;i++)next();
  return next;
}
function seal(peer,nonce,text){
  var w=cache[peer];if(!w) return null;
  var nx=stream(w,nonce),s="ok:"+text,o="";
  for(var i=0;i<s.length;i++){var k=nx()&255,v=(s.charCodeAt(i)&255)^k;o+=(v<16?"0":"")+v.toString(16);}
  return o;
}
function open(peer,nonce,hex){
  var w=cache[peer];if(!w||typeof hex!=="string") return null;
  var nx=stream(w,nonce),s="";
  for(var i=0;i+1<hex.length;i+=2) s+=String.fromCharCode((parseInt(hex.substr(i,2),16)^(nx()&255))&255);
  return s.slice(0,3)==="ok:"?s.slice(3):null;
}
window.G3SEAL={ready:ready,pub:function(){return pubB64;},derive:derive,has:function(p){return !!cache[p];},seal:seal,open:open};
})();
