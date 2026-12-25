/* 팔(1)·무기(2) 점이 몸(3)·옷(4)·머리(5)·다리(6) 겉면 안으로 들어간 깊이. 구멍 난 겉면에도 되는 감김수로 안팎을 가림 */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V3;
static V3 sub(V3 a,V3 b){return (V3){a.x-b.x,a.y-b.y,a.z-b.z};}static float dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static V3 crs(V3 a,V3 b){return (V3){a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static float dtri(V3 p,V3 a,V3 b,V3 c){V3 ab=sub(b,a),ac=sub(c,a),ap=sub(p,a);float d1=dot(ab,ap),d2=dot(ac,ap);V3 q;float v,w;
 if(d1<=0&&d2<=0){q=a;goto e;}V3 bp=sub(p,b);float d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3){q=b;goto e;}
 float vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){v=d1/(d1-d3);q=(V3){a.x+v*ab.x,a.y+v*ab.y,a.z+v*ab.z};goto e;}
 V3 cp=sub(p,c);float d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6){q=c;goto e;}float vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){w=d2/(d2-d6);q=(V3){a.x+w*ac.x,a.y+w*ac.y,a.z+w*ac.z};goto e;}
 float va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){w=(d4-d3)/((d4-d3)+(d5-d6));q=(V3){b.x+w*(c.x-b.x),b.y+w*(c.y-b.y),b.z+w*(c.z-b.z)};goto e;}
 {float dn=1/(va+vb+vc);v=vb*dn;w=vc*dn;q=(V3){a.x+ab.x*v+ac.x*w,a.y+ab.y*v+ac.y*w,a.z+ab.z*v+ac.z*w};}
 e:q=sub(p,q);return sqrtf(dot(q,q));}
int main(int n,char**v){FILE*f=fopen(v[1],"rb");int h[3];fread(h,4,3,f);int N=h[0],F=h[1],K=h[2];int*b=malloc(4*N),*g=malloc(4*N),*t=malloc(12*F);fread(b,4,N,f);fread(g,4,N,f);fread(t,12,F,f);V3*p=malloc(12*N);
 int*bt=malloc(4*F),B=0,*ap=malloc(4*N),A=0;for(int i=0;i<F;i++){int*q=t+3*i,ok=1;for(int k=0;k<3;k++)if(g[q[k]]<3||g[q[k]]>6)ok=0;if(ok)bt[B++]=i;}for(int i=0;i<N;i++)if(g[i]==1||g[i]==2)ap[A++]=i;
 int*et=malloc(4*F),E=0;for(int i=0;i<F;i++){int*q=t+3*i;if((g[q[0]]==1||g[q[0]]==2)&&g[q[1]]==g[q[0]]&&g[q[2]]==g[q[0]])et[E++]=i;}
 float*X[9];for(int k=0;k<9;k++)X[k]=malloc(4*(B+16));
 for(int fr=0;fr<K;fr++){fread(p,12,N,f);V3 lo={9,9,9},hi={-9,-9,-9};for(int i=0;i<B;i++){int*q=t+3*bt[i];for(int k=0;k<3;k++){V3 a=p[q[k]];X[k*3][i]=a.x;X[k*3+1][i]=a.y;X[k*3+2][i]=a.z;lo.x=fminf(lo.x,a.x);lo.y=fminf(lo.y,a.y);lo.z=fminf(lo.z,a.z);hi.x=fmaxf(hi.x,a.x);hi.y=fmaxf(hi.y,a.y);hi.z=fmaxf(hi.z,a.z);}}
  for(int i=0;i<A;i++){V3 q=p[ap[i]];if(q.x<lo.x||q.y<lo.y||q.z<lo.z||q.x>hi.x||q.y>hi.y||q.z>hi.z)continue;float s=0,qx=q.x,qy=q.y,qz=q.z;
   #pragma GCC ivdep
   for(int k=0;k<B;k++){float ax=X[0][k]-qx,ay=X[1][k]-qy,az=X[2][k]-qz,bx=X[3][k]-qx,by=X[4][k]-qy,bz=X[5][k]-qz,cx=X[6][k]-qx,cy=X[7][k]-qy,cz=X[8][k]-qz;
    float la=sqrtf(ax*ax+ay*ay+az*az),lb=sqrtf(bx*bx+by*by+bz*bz),lc=sqrtf(cx*cx+cy*cy+cz*cz);
    float d=ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx),e=la*lb*lc+(ax*bx+ay*by+az*bz)*lc+(bx*cx+by*cy+bz*cz)*la+(cx*ax+cy*ay+cz*az)*lb;s+=atan2f(d,e);}
   s/=6.2831853f;if(s<.55f)continue;float m=9;int mt=0;for(int k=0;k<B;k++){int*z=t+3*bt[k];float d=dtri(q,p[z[0]],p[z[1]],p[z[2]]);if(d<m){m=d;mt=k;}}
   printf("I %d %d %d %.4f %.2f\n",fr,ap[i],t[3*bt[mt]],m,s);}
  /* 얇은 옷: 팔 삼각형의 변이 옷 삼각형을 가로지르면 양쪽으로 나온 길이 가운데 짧은 쪽 */
  for(int k=0;k<B;k++){int*z=t+3*bt[k];if(g[z[0]]!=4&&g[z[1]]!=4&&g[z[2]]!=4)continue;V3 a=p[z[0]],bb=p[z[1]],c=p[z[2]],nn=crs(sub(bb,a),sub(c,a));float l=sqrtf(dot(nn,nn));if(l<1e-9)continue;nn.x/=l;nn.y/=l;nn.z/=l;V3 lo2={fminf(a.x,fminf(bb.x,c.x)),fminf(a.y,fminf(bb.y,c.y)),fminf(a.z,fminf(bb.z,c.z))},hi2={fmaxf(a.x,fmaxf(bb.x,c.x)),fmaxf(a.y,fmaxf(bb.y,c.y)),fmaxf(a.z,fmaxf(bb.z,c.z))};int hit=-1;
   for(int i=0;i<E&&hit<0;i++){int*q=t+3*et[i];for(int m=0;m<3;m++){V3 u=p[q[m]],w=p[q[(m+1)%3]];if((u.x<lo2.x&&w.x<lo2.x)||(u.y<lo2.y&&w.y<lo2.y)||(u.z<lo2.z&&w.z<lo2.z)||(u.x>hi2.x&&w.x>hi2.x)||(u.y>hi2.y&&w.y>hi2.y)||(u.z>hi2.z&&w.z>hi2.z))continue;
     float du=dot(sub(u,a),nn),dw=dot(sub(w,a),nn);if(du*dw>=0)continue;float s=du/(du-dw);V3 x={u.x+s*(w.x-u.x),u.y+s*(w.y-u.y),u.z+s*(w.z-u.z)};V3 e0=crs(sub(bb,a),sub(x,a)),e1=crs(sub(c,bb),sub(x,bb)),e2=crs(sub(a,c),sub(x,c));if(dot(e0,nn)<0||dot(e1,nn)<0||dot(e2,nn)<0)continue;hit=q[m];break;}}
   if(hit<0)continue;float mx=0,mn=0;V3 ce={(a.x+bb.x+c.x)/3,(a.y+bb.y+c.y)/3,(a.z+bb.z+c.z)/3};for(int i=0;i<A;i++)if(b[ap[i]]==b[hit]){V3 q=sub(p[ap[i]],ce);float d=dot(q,nn);float la=dot(q,q)-d*d;if(la>.0036f)continue;if(d>mx)mx=d;if(d<mn)mn=d;}
   printf("C %d %d %d %.4f\n",fr,hit,z[0],fminf(mx,-mn));}
 }return 0;}
