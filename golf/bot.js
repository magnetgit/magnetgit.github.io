/* 봇의 생각을 화면과 따로 계산하는 곳(워커) */
importScripts("course.js"+location.search,"phys.js"+location.search);
onmessage=function(e){
  var d=e.data,P=globalThis.GPHYS,r=null;
  try{var b=P.botStart(globalThis.GCOURSE.make(d.i,d.pin),{x:d.x,z:d.z},d.w,d.lv);while(!P.think(b,Math.random));r=b.in;}catch(x){}
  postMessage({id:d.id,in:r});
};
