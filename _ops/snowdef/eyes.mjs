// 타워 동물의 눈 색 되살리기: 받은 파일은 눈의 흰자·홍채·눈동자·빛점 네 겹이 색판의 같은 검은 칸을 가리켜 까만 타원으로 보인다(2026-12-25 점검).
// 네 겹이 정말 한 칸으로 합쳐진 파일만 고친다. PC 에서 색을 살려 보낸 파일은 그대로 둔다. import.mjs 가 쓴다.
import sharp from 'sharp';
/* 홍채 색(임시: 색을 살려 구운 파일이 오면 쓰이지 않음). 알파카·다람쥐·순록·수달은 시안의 눈 색, 시안에 색이 없는(흰 눈에 검은 눈동자) 비버·너구리·바다코끼리·펭귄은 잘 보이는 색 */
const IRIS={alp:[212,82,44],squ:[158,82,42],deer:[222,168,46],ott:[178,112,54],beav:[214,140,56],racc:[232,190,64],wal:[96,150,200],peng:[84,170,226]};
/* 눈이 허공이나 색안경 위에 붙어 있어, 얼굴 그림의 눈만 남기고 붙인 눈을 숨길 모델 */
const HIDE={tw_peng_a:1,tw_alp_a:1};
export async function eyeColors(doc,n){
  const nd=doc.getRoot().listNodes().find(q=>q.getName()==='face'&&q.getMesh()&&q.getSkin());if(!/^tw_/.test(n)||!nd)return '';
  const p=nd.getMesh().listPrimitives()[0],P=p.getAttribute('POSITION'),J=p.getAttribute('JOINTS_0'),I=p.getIndices(),m=p.getMaterial(),tx=m&&m.getBaseColorTexture(),U=tx&&p.getAttribute('TEXCOORD_'+m.getBaseColorTextureInfo().getTexCoord());if(!U||!tx||!I)return '';
  const jn=nd.getSkin().listJoints().map(j=>j.getName()),N=P.getCount(),par=Array.from({length:N},(_,i)=>i),fd=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x;},key=new Map(),e=[];
  for(let i=0;i<N;i++){const k=P.getElement(i,e).map(x=>x.toFixed(5)).join();if(key.has(k))par[fd(i)]=fd(key.get(k));else key.set(k,i);}
  for(let i=0;i<I.getCount();i+=3){const a=fd(I.getScalar(i));par[fd(I.getScalar(i+1))]=a;par[fd(I.getScalar(i+2))]=a;}
  const G=new Map();for(let i=0;i<N;i++){if(jn[J.getElement(i,e)[0]]!=='head')continue;const q=fd(i);if(!G.has(q))G.set(q,[]);G.get(q).push(i);}
  const g=[...G.values()];   /* 한쪽 눈 = 흰자, 홍채, 눈동자, 빛점, 눈꺼풀, 속눈썹 둘, 눈썹 */
  if(g.length<16||[0,1,2,3,8,9,10,11].some(k=>g[k].length!==41))return '눈 조각 차례가 달라 색을 못 살림';
  const uv=k=>U.getElement(g[k][0],[]).map(x=>x.toFixed(3)).join();if(new Set([0,1,2,3].map(uv)).size>1)return '';
  const base=n.replace(/_lo$/,'');
  if(HIDE[base]){for(let s=0;s<16;s++)for(const i of g[s]){P.setElement(i,P.getElement(g[s][0],[]));for(const t of p.listTargets()){const a=t.getAttribute('POSITION');if(a)a.setElement(i,[0,0,0]);}}return '붙인 눈 숨김';}
  const im=await sharp(Buffer.from(tx.getImage())).ensureAlpha().raw().toBuffer({resolveWithObject:true}),{width:w,height:h}=im.info,B=8,used=new Set();
  /* 면이 걸치는 칸까지 모두 쓰는 칸으로 봄(가장자리 칸은 그림이 되풀이되며 번지므로 쓰지 않음) */
  for(let i=0;i<I.getCount();i+=3){const t=[0,1,2].map(q=>U.getElement(I.getScalar(i+q),[])),r=(q,z)=>{const a=t.map(u=>Math.floor(u[q]*z/B-1e-6));return [Math.min(...a),Math.max(...a)];},[x0,x1]=r(0,w),[y0,y1]=r(1,h);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)used.add(x+','+y);}
  const free=[];for(let y=1;y<h/B-1;y++)for(let x=1;x<w/B-1;x++)if(!used.has(x+','+y))free.push([x,y]);if(free.length<4)return '색판에 빈 칸이 없어 눈 색을 못 살림';
  const C=[[245,242,235],IRIS[base.split('_')[1]]||[120,160,200],[18,14,16],[255,255,255]];
  C.forEach((c,k)=>{const [x,y]=free[k];for(let a=0;a<B;a++)for(let b=0;b<B;b++)im.data.set([...c,255],((y*B+a)*w+x*B+b)*4);for(const s of [0,8])for(const i of g[s+k])U.setElement(i,[(x+.5)*B/w,(y+.5)*B/h]);});
  tx.setImage(await sharp(im.data,{raw:{width:w,height:h,channels:4}}).png().toBuffer()).setMimeType('image/png');return '눈 색 되살림';
}
