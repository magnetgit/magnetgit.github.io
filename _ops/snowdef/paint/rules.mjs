// 캐릭터마다 고치는 규칙. col = 그림의 한 점마다, 나머지 = 꼭짓점 모양. 쓰는 법은 art.mjs
import {hsv,L,mix,hex,tint,gain,sat,st,puff,isles,big} from './artlib.mjs';
const H=(o,a,b)=>a<=b?o.h>=a&&o.h<=b:o.h>=a||o.h<=b,box=(o,x0,x1,y0,y1,z0=-9,z1=9)=>o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1&&o.z>z0&&o.z<z1;
/* 몹의 수정: 어두운 청록 → 맑은 하늘빛. 면의 방향으로 밝고 어두운 면을 나눔 */
const ice=(o,deep='#1f8fe0',lite='#d8fbff',k=.8)=>{const q=Math.min(1,Math.max(0,.45+.55*(o.nx*.45+o.ny*.65+o.nz*.5))),f=Math.round(q*4)/4*.7+q*.3,a=hex(deep),b=hex(lite),d=L(o)-.45;mix(o,a.map((v,i)=>Math.min(1,v+(b[i]-v)*f*f+d*.35)),k);};
/* 눈: 눈동자 없이 고르게 빛나는 청록 원반 (그림의 왼쪽 아래 반칸) */
const disc=o=>{if(o.tu>.5||o.tv<.5)return;const x=(o.tu-.25)*4,y=(o.tv-.75)*4,r=Math.hypot(x,y),c=hex('#35f2ee');if(r<.98)mix(o,hex(r<.6?'#5ffaf4':'#22dfe6'),1);if(r>.45&&r<.75){const t=st(.45,.75,r);o.r=.373-.24*t;o.g=.98-.106*t;o.b=.957-.055*t;}if(r>.86&&r<.98)mix(o,hex('#0f86b8'),st(.86,.98,r));};
const discE=o=>{disc(o);if(o.tu<=.5&&o.tv>=.5)gain(o,.8);};
const teal=o=>o.s>.4&&o.h>150&&o.h<205;
const owl={col:{'^eye_':disc,Material_0(o){if(teal(o))ice(o);else if(H(o,206,235)&&o.s>.45&&o.v>.35)sat(o,.88);}},emi:{'^eye_':discE},
 geo(all,ch){for(const g of all){if(!/^eye_/.test(g.mat))continue;for(const v of g.V){const s=Math.sign(v.x),c=[s*.095,.812,.21];v.x=c[0]+(v.x-c[0])*1.22;v.y=c[1]+(v.y-c[1])*1.2;v.z+=.004;}ch.add(g);}
  puff(all,ch,v=>v.bone==='chest'||v.bone==='hips'?.045*st(.40,.52,v.y)*(1-st(.60,.70,v.y))*st(-.05,.1,v.z)*(1-st(.14,.2,Math.abs(v.x))):0);}};
const ram={col:{'^eye_':disc,Material_0(o){if((teal(o)||H(o,206,262)&&o.s>.35&&o.v>.35)&&o.y>.14&&!(Math.abs(o.x)>.075&&o.y>.93)&&!(o.bone==='head'&&Math.abs(o.x)>.16))ice(o,'#1c86de','#c9f8ff',.85);
  else if(o.bone==='head'&&o.y>.82&&Math.abs(o.x)>.13&&o.v>.62&&o.s<.2&&o.z<.45&&o.y>.95){const k=1-st(.62,.82,o.ny);const r=.5+.5*Math.sin(Math.atan2(o.y-.93,o.z-.12)*17);mix(o,hex('#3b4468').map(v=>v*(.72+.4*r)),k);}}},emi:{'^eye_':discE}};
const imp={col:{Material_0(o){if(o.s>.8&&o.v<.12)return;if(H(o,190,222)&&o.v>.62&&!(Math.abs(o.x)<.1&&o.y>.54&&o.y<.665&&o.v<.9))ice(o,'#2b93ea','#f2feff',.72);else if(box(o,-.05,.05,.40,.52,.03)&&H(o,195,232)&&o.s>.6&&o.nz>-.2)ice(o,'#0fa6e6','#b9fbff',.9);else if(H(o,200,235)&&o.s>.35){gain(o,1.12);sat(o,1.12);}}},
 geo(all,ch){puff(all,ch,v=>/^(uarm|farm|thigh|shin)/.test(v.bone)?.0065:0);
  for(const g of all){let k=0;for(const v of g.V){const d=Math.max(Math.abs(v.x)/.055,Math.abs(v.y-.463)/.075);if(d<1&&v.z>.02&&/chest|spine/.test(v.bone)){v.x*=1.45;v.y=.455+(v.y-.463)*1.4;v.z+=.006;k++;}}if(k)ch.add(g);}}};
export const RULES={
tw_hyun:{col:{'.'(o){if(/glow/.test(o.mat))return;if(/^(head|neck|jaw)/.test(o.bone)&&o.z>.3&&o.s<.5)tint(o,hex('#66776a'),.36,.7);else if(o.s<.2&&o.v>.18)gain(o,.82);}}},
turtle_v2:{apart:false,col:{'.'(o){if(H(o,42,95)&&o.s>.38&&o.v>.3&&!/glow|lamp/i.test(o.mat))tint(o,hex('#bdb07a'),.55,.8,.75);else if(H(o,90,170)&&o.s>.2&&o.v<.5)tint(o,hex('#8d7d52'),.33,.7,.7);else if(H(o,8,42)&&o.s>.35&&o.v<.42&&/arm|hand|thigh|shin|foot|head|neck/.test(o.bone))mix(o,hex('#8a7c54'),.55);}}},
bulga_v2:{apart:false,col:{'.'(o){if(H(o,315,14)&&o.s>.12&&o.s<.5&&o.v<.62&&o.y>.6&&o.z>.2)tint(o,hex('#4d3f3d'),.33,.85);else if(H(o,340,14)&&o.s>.5&&o.v>.5&&o.y>.9&&o.z>.1)mix(o,hex('#a24a40'),.4);else if(/arm.L|hand.L|(idx|mid|rng|pky|thb)\d?.L/.test(o.bone)&&H(o,8,45)&&o.s>.2)tint(o,hex('#5a4330'),.34,.85,.22);}}},
tw_moos:{col:{'^(skin|legs|head)$'(o){if(H(o,348,24)&&o.s>.5&&o.v<.5&&!(o.s>.82&&o.v>.36&&o.h<8|| o.h>350&&o.s>.8))tint(o,hex('#6a3f2a'),.2,.75,.8);else if(o.v>.5&&H(o,5,24)&&o.s>.3)mix(o,hex('#d08a78'),.25);},
  '^gear'(o){if(H(o,30,55)&&o.s>.45)tint(o,hex('#b98f3f'),.52,.6);}}},
tw_badg:{col:{'^body'(o){if(o.s<.22&&o.v>.3&&/thigh.L|shin.L|foot.L|w_pis/.test(o.bone)){gain(o,.5);mix(o,hex('#56606c'),.25);}else if(o.s<.22&&o.v>.35&&/^prop/.test(o.bone))gain(o,.72);else if(H(o,340,20)&&o.s>.2&&o.v<.5&&!/^prop/.test(o.bone))tint(o,hex('#5d3a2c'),.24,.45);}},
 geo(all,ch){for(const s of [-1,1])big(ch,isles(all).filter(e=>/^prop/.test(e.bone)&&Math.sign(e.c[0])===s&&e.c[2]>.34&&e.c[1]<.65),[1.15,1.35,1.22],[s*.48,.63,.36]);}},
tw_peac:{col:{'^(body|feather)$'(o){if(H(o,345,27)&&o.s>.3&&o.v>.12&&!(o.s>.66&&(o.h<6||o.h>350)))tint(o,hex('#6b4731'),.32,.85,.9);}}},
tw_wolv:{col:{'^head'(o){if(H(o,32,54)&&o.s>.35&&o.v>.45&&o.y>1.33){tint(o,hex('#c2a077'),.66,.9,.8);mix(o,hex('#7a4a30'),.55*st(.012,.05,Math.abs(o.x-.02)));}else if(H(o,350,26)&&o.s>.4&&o.v<.62)tint(o,hex('#70462f'),.27,.65,.9);else if(H(o,8,34)&&o.v>.6)mix(o,hex('#c69a78'),.35);},
  '^body'(o){if(H(o,36,56)&&o.s>.5&&o.v>.4)tint(o,hex('#a8873a'),.6,.75);else if(H(o,350,24)&&o.s>.4&&o.v<.55&&/arm|hand|thigh|shin|foot|toe|tail|idx|mid|rng|pky|thb/.test(o.bone))tint(o,hex('#6d432e'),.24,.6);}}},
tw_haet:{col:{'.'(o){if(H(o,80,175)&&o.s<.36)tint(o,hex('#808a74'),.5,.6);else if(H(o,55,110)&&o.s>.4)tint(o,hex('#7d8a3c'),.42,.45);else if(o.mat==='head'&&o.v>.78&&o.s<.2&&o.y<1.03)tint(o,hex('#d8cba6'),.9,.85);else if(H(o,8,34)&&o.s>.35&&o.v>.35)mix(o,hex('#a5764a'),.4);}},
 geo(all,ch){const T=isles(all).filter(e=>e.g.mat==='head'&&e.c[1]>.86&&e.c[1]<.945&&e.s[1]<.075&&e.s[2]<.07);for(const e of T)big(ch,[e],[.94,.72,.94],[e.c[0],e.c[1]+(e.c[1]>.89?1:-1)*e.s[1]*.35,e.c[2]]);}},
mb_imp:imp,mb_bimp:imp,mb_owl:owl,mb_bowl:owl,mb_ram:ram,mb_bram:ram,
mb_hare:{col:{Material_0(o){if(Math.abs(Math.abs(o.x)-.036)<.013&&Math.abs(o.y-.367)<.013&&o.z>.143&&o.s>.3){mix(o,hex(o.v<.12?'#123a66':'#2fe9ec'),.92);return;}if(o.v<.3&&o.y<.05){mix(o,hex('#2a3658'),.5);return;}if(H(o,215,290)&&o.s>.06&&o.s<.5&&o.v>.25){const q=Math.min(1,.55+L(o)*.55);mix(o,[q*.93,q*.955,q],.9);}else if(teal(o)||H(o,200,214)&&o.s>.6&&o.y<.42)ice(o,'#1c86de','#c9f8ff',.75);}},
 geo(all,ch){for(const s of [-1,1])big(ch,isles(all).filter(e=>e.bone==='head'&&Math.abs(e.c[0]-s*.036)<.004&&Math.abs(e.c[1]-.367)<.008&&e.s[1]<.03),[1.1,1.3,1.3],[s*.036,.366,.162]);puff(all,ch,v=>/hips|spine|chest|thigh|uarm/.test(v.bone)?.009:/shin|farm/.test(v.bone)?.0055:/hand|foot/.test(v.bone)?.003:0);}},
mb_spirit:{col:{'^eye_':disc,Material_0(o){if(teal(o)&&o.v<.85)ice(o,'#2f9ae8','#e4fbff',.8);}},emi:{'^eye_':discE}},
tw_toad:{col:{skin(o){tint(o,hex('#bb9f78'),.5,.75,.95);},'^gear'(o){if(H(o,35,55)&&o.s>.3&&o.v>.4)tint(o,hex('#b39a62'),.6,.5);}},orm:{skin(o){o.b*=.72;o.g=o.g*.7+.17;}}},
tw_horse:{col:{'.'(o){if(H(o,38,54)&&o.s>.6&&o.v>.45)tint(o,hex('#c49a42'),.62,.8);else if((H(o,345,14))&&o.s>.35&&o.v<.62)tint(o,hex('#7a4b33'),.28,.8);else if(o.mat!=='gear.001'&&H(o,14,30)&&o.s>.3&&o.v>.7)tint(o,hex('#bd8a5e'),.7,.6);}}},
tw_boara:{col:{'.'(o){if(o.mat==='head'&&H(o,335,22)&&o.s>.18&&o.v>.5&&o.z>.12){tint(o,hex('#c98f80'),.66,.75);if(o.y>1.29&&o.y<1.41&&Math.abs(o.x)>.045&&o.z>.2&&o.z<.3)mix(o,hex('#5b4538'),.75);}else if(o.mat!=='head'&&o.s<.14&&o.v>.45&&/arm/.test(o.bone))mix(o,hex('#e2d5b8'),.8);else if(H(o,40,56)&&o.s>.55&&o.v>.4&&/neck|chest/.test(o.bone))tint(o,hex('#c79a2e'),.58,.8);else if(o.mat!=='head'&&H(o,345,16)&&o.s>.3&&o.v<.55)tint(o,hex('#70402f'),.24,.6);}},
 geo(all,ch){for(const g of all){if(g.mat!=='head')continue;for(const v of g.V){const t=st(.28,.46,v.z),k=1-.22*t;v.x*=k;v.y=1.155+(v.y-1.155)*k;if(v.z>.28)v.z=.28+(v.z-.28)*.82;}ch.add(g);}}},
tw_mamm:{col:{'.'(o){if(H(o,4,26)&&o.s>.55&&o.v>.3)tint(o,hex(o.v>.6?'#a4482a':'#642a1b'),o.v>.6?.5:.27,.85);}}},
tw_pango:{col:{'.'(o){if(H(o,340,14)&&o.s>.35&&o.v<.68&&!(o.s>.75&&o.v>.5))tint(o,hex('#7a4636'),.27,.75);}}},
};
const leo={col:{'^(fur|nose)$'(o){if(!/head/i.test(o.bone))return;if(Math.abs(o.x+.004)<.062&&o.y>1.69&&o.z>-.02&&o.v<.8)mix(o,[.95,.955,.97],1);
   const S=[[0,1.752],[-.034,1.741],[.03,1.735],[-.012,1.722],[.05,1.755],[-.056,1.762],[.018,1.772],[-.026,1.782]];if(o.y>1.7&&o.z>-.03)for(const[a,b]of S){const r=Math.hypot(o.x-a,(o.y-b)*.9);if(r<.0085)mix(o,[.16,.15,.19],1-st(.0065,.0085,r));}},
  '^body'(o){if(H(o,232,282)&&o.s>.13&&o.v>.26&&o.y<1.03)tint(o,hex('#ddd8d0'),.42,.95,.35);}}};
for(const w of ['ball','blaster','glaive','sling','staff'])RULES['hr_leopard_'+w]=leo;
