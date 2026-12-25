// 무기의 움직이는 부품(w_…)도 쉬는 자세 첫 장면대로 굳혀 w_root(없으면 그 위 뼈)와 함께 움직이게 함. 탄·갈고리는 사라지는 것(크기)만 남김
// 손가락 뼈가 있는 손을 가벼운 판(_lo, _xs)에서는 쥔 모양 그대로 굳혀 손목 뼈 하나로 움직이게 함. 손가락 뼈가 없으면 아무 일도 안 함
import * as T from 'three';
const KEEP=/^(wpn|prop|mace|sock|w_root)/,PART=/^w_(?!root)/,AMMO=/^w_(ammo|ball|bolt|shard|round|harpoon|hook)/;
export function foldFingers(doc){
  const R=doc.getRoot(),par=new Map();for(const n of R.listNodes())for(const c of n.listChildren())par.set(c,n);
  const hand=n=>{if(PART.test(n.getName())){let q=par.get(n);while(q&&(PART.test(q.getName())||!KEEP.test(q.getName())&&hand(q)))q=par.get(q);return q||null;}if(KEEP.test(n.getName()))return null;for(let q=par.get(n);q;q=par.get(q)){if(KEEP.test(q.getName()))return null;if(/^hand[._]?[LR]?/.test(q.getName()))return q;}return null;};
  const F=new Map();for(const n of R.listNodes()){const h=hand(n);if(h)F.set(n,h);}if(!F.size)return 0;
  const idle=R.listAnimations().find(a=>a.getName()==='idle'),ch=new Map();
  if(idle)for(const c of idle.listChannels())if(F.has(c.getTargetNode())&&c.getTargetPath()!=='weights')ch.set(c.getTargetNode().getName()+c.getTargetPath(),c.getSampler().getOutput().getElement(0,[]));
  const loc=n=>{const g=k=>ch.get(n.getName()+k),t=g('translation')||n.getTranslation(),r=g('rotation')||n.getRotation(),s=g('scale')||n.getScale();return new T.Matrix4().compose(new T.Vector3(...t),new T.Quaternion(...r).normalize(),new T.Vector3(...s));};
  const rel=n=>{const m=new T.Matrix4();for(let q=n;q!==F.get(n);q=par.get(q))m.premultiply(loc(q));return m;};
  const done=new Set();let cnt=0;
  for(const nd of R.listNodes()){const sk=nd.getSkin(),ms=nd.getMesh();if(!sk||!ms)continue;const J=sk.listJoints(),ib=J.map((_,i)=>new T.Matrix4().fromArray(sk.getInverseBindMatrices().getElement(i,[])));
    const to=J.map((j,i)=>{const h=F.get(j);if(!h||AMMO.test(j.getName()))return null;const k=J.indexOf(h);return k<0?null:{k,m:ib[k].clone().invert().multiply(rel(j)).multiply(ib[i])};});if(!to.some(Boolean))continue;
    for(const p of ms.listPrimitives()){if(done.has(p))continue;done.add(p);const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),A=p.getAttribute('JOINTS_0'),W=p.getAttribute('WEIGHTS_0'),n=P.getCount();
      const pa=new Float32Array(n*3),na=N&&new Float32Array(n*3),ja=new Uint16Array(n*4),wa=new Float32Array(n*4);
      for(let i=0;i<n;i++){const e=P.getElement(i,[]),j=A.getElement(i,[]),w=W.getElement(i,[]),v=new T.Vector3(...e),q=new T.Vector3(),o=N&&new T.Vector3(...N.getElement(i,[])),r=new T.Vector3(),sum=w.reduce((a,b)=>a+b,0)||1,mj=new Map();
        for(let k=0;k<4;k++){if(!w[k])continue;const t=to[j[k]],x=v.clone(),u=w[k]/sum;if(t){x.applyMatrix4(t.m);cnt++;}q.addScaledVector(x,u);if(o)r.addScaledVector(t?o.clone().transformDirection(t.m):o,u);const b=t?t.k:j[k];mj.set(b,(mj.get(b)||0)+u);}
        q.toArray(pa,i*3);if(na)r.normalize().toArray(na,i*3);[...mj].forEach(([b,u],k)=>{ja[i*4+k]=b;wa[i*4+k]=u;});}
      const mk=(type,a)=>doc.createAccessor().setType(type).setBuffer(R.listBuffers()[0]).setArray(a);
      p.setAttribute('POSITION',mk('VEC3',pa));if(na)p.setAttribute('NORMAL',mk('VEC3',na));p.setAttribute('JOINTS_0',mk('VEC4',ja));p.setAttribute('WEIGHTS_0',mk('VEC4',wa));}}
  /* 부품 뼈에 매달린 것(총구 자리 등)이 제자리에 있게 뼈도 쉬는 자세로 */
  const st=[...F.keys()].filter(n=>PART.test(n.getName())).map(n=>[n,['translation','rotation','scale'].map(k=>ch.get(n.getName()+k))]);for(const [n,[t,r,s]] of st){if(t)n.setTranslation(t);if(r)n.setRotation(r);if(s)n.setScale(s);}
  for(const a of R.listAnimations())for(const c of a.listChannels())if(F.has(c.getTargetNode())&&!(AMMO.test(c.getTargetNode().getName())&&c.getTargetPath()==='scale'))c.dispose();
  return cnt;
}
