/* 동물별 승리(w1 w2)·아쉬움(l) 동작: pose() 다음에 부름. PS=poses.json, w="w1"|"w2"|"l", t=시작한 뒤 초. 끝 자세에서 숨 쉬듯 멈춤 */
var WQ=null;
function winPose(R,PS,w,t){var m=PS[R.ch]&&PS[R.ch][w];if(!m)return "";if(!WQ)WQ=[new THREE.Quaternion(),new THREE.Quaternion()];
  var T=[0,.55,1.5],D=.38,i=t<T[1]?0:t<T[2]?1:2,k=t-T[i],a=m.k[Math.max(0,i-1)],b=m.k[i],e=Math.min(1,k/D);e=e*e*(3-2*e);if(!i)e=1;
  var up=b.up?b.up*Math.max(0,4*(k/.8)*(1-k/.8)):0;if(b.up&&k<.8)e=Math.min(1,k/.2);   /* 뛰는 컷은 포물선 */
  for(var n in R.b){if(n.indexOf("w_")===0)continue;var A=a.b[n],B=b.b[n];WQ[0].fromArray(A||[0,0,0,1]);WQ[1].fromArray(B||[0,0,0,1]);R.b[n].quaternion.copy(WQ[0]).slerp(WQ[1],e);}
  var y=a.y+(b.y-a.y)*e,br=Math.sin(t*2.2);R.b.hips.position.set(R.r.hips.x,y+up,R.r.hips.z);R.b.chest.rotateX(.012*br);R.b.head.rotateX(-.01*br);
  R.turn.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),-(a.yaw+(b.yaw-a.yaw)*e)*Math.PI/180);   /* yaw: 정면 카메라에서 몸이 돌아선 각도 */
  R.turn.position.set(0,0,0);return b.e;}
