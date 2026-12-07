/* 다트 배경음 "선술집 스윙". 직접 지은 가락입니다(음원 파일·AI 생성 없음).
   16마디, 116bpm, 스윙. 화음 진행: Dm7 G7 C A7 | Dm7 G7 C C */
(function(){
var ev=[],SW=2/3;
var bass=[[50,53,57,60],[55,59,62,61],[48,52,55,57],[57,55,52,49],[50,57,53,56],[55,53,52,50],[48,52,55,57],[48,57,50,55]];
var chord=[[53,57,60,64],[53,57,59,64],[52,55,59,62],[55,61,64],[53,57,60,64],[53,57,59,64],[52,55,59,62],[52,57,60]];
var lead=[
  [[0,69,1],[1+SW,72,.5],[2,74,1.5]],
  [[0,71,1.5],[2,67,1],[3+SW,65,.5]],
  [[0,64,1],[1,67,.5],[1+SW,71,1],[3,74,1]],
  [[0,73,2],[2+SW,69,.5],[3,67,1]],
  [[0,65,.6],[SW,69,.5],[1,72,1],[2,76,1.5]],
  [[0,74,1],[1+SW,71,.5],[2,67,1],[3,65,1]],
  [[0,64,1.5],[2,67,.6],[2+SW,69,.5],[3,71,1]],
  [[0,72,3]]
];
/* 둘째 바퀴: 가락을 쉬엄쉬엄 받아 치는 낮은 줄 소리 */
var answer=[
  [[2,62,.6],[2+SW,65,.5],[3,69,1]],
  [],
  [[1,67,.6],[1+SW,64,.5],[2,60,1.5]],
  [[3,61,.6],[3+SW,64,.4]],
  [[0,65,1],[2,62,.6],[2+SW,60,.5],[3,57,1]],
  [],
  [[0,60,.6],[SW,64,.5],[1,67,1],[2+SW,64,.5],[3,62,1]],
  [[0,60,2.5]]
];
for(var pass=0;pass<2;pass++)for(var b=0;b<8;b++){
  var o=(pass*8+b)*4,k;
  for(k=0;k<4;k++){
    ev.push([o+k,"bass",bass[b][k],1]);
    ev.push([o+k,"hat",(k%2)?1:0]);
    if(k%2) ev.push([o+k,"brush"]);
    ev.push([o+k+SW,"hat",0]);
  }
  ev.push([o,"kick"]);if(b%2===1) ev.push([o+2+SW,"kick"]);
  var hits=(b%2===0)?[1+SW,3]:[SW,2+SW];
  if(pass===1) hits.push(3+SW);
  hits.forEach(function(h){chord[b].forEach(function(n){ev.push([o+h,"stab",n,.5]);});});
  (pass===0?lead:answer)[b].forEach(function(n){ev.push([o+n[0],pass===0?"vibe":"pluck",n[1],n[2]]);});
}
window.G3SND.tracks.darts={bpm:116,len:64,vol:0.5,ev:ev};
})();
/* 니트로5에서 만든 음원(assets/darts, 출처.md 참고). 못 받으면 위의 가락과 코드 소리로 대신합니다 */
(function(){
var S=window.G3SND,A="../assets/darts/";
if(S.tracks.darts) S.tracks.darts.file=A+"bgm/pub.mp3";
["folk","late"].forEach(function(k){S.tracks["darts_"+k]=Object.assign({},S.tracks.darts,{file:A+"bgm/pub_"+k+".mp3"});});
S.loadSfx(A+"sfx/",["aim","bull","bust","click","fin","good","miss","over","stick","throw","wire"]);
})();
