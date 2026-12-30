/* 퀴즈쇼 버저 모드 규칙(방장 쪽 계산). 화면은 game.js, 목소리는 voice.js.
   한 문제: 곧 시작(pre) → 한 글자씩 읽기(read) → 누군가 누름(col, 잠깐 모음) → [동시면 가위바위보 rps → 결과 rpr] → 답 쓰기(ans)
     → 말풍선으로 말하기(say) → 맞으면 정답 공개(rev), 틀리면 X(wr) → 다음 순서로 누른 사람(ans) 또는 이어 읽기(read) → …
   - 누른 때는 각자의 화면에서 글자가 나온 때부터 잰 시간(c)으로 견줌. 인터넷이 느려 늦게 도착해도 먼저 눌렀으면 먼저(COL 만큼 기다려 모음).
   - 차이가 TIE(0.05초) 이하이면 동시: 3초 안에 가위바위보. 안 낸 사람은 낸 사람에게 짐. 비기면 이긴 사람이 나올 때까지.
   - 기회는 문제마다 각자 TRY(3)번. 답이 틀리거나 시간 안에 못 쓰면 한 번 줄어듦. 모두 다 쓰거나, 다 읽은 뒤 생각할 시간이 지나면 정답 공개.
   - 힌트: 한 문제에서 누구든 틀릴 때마다(시간 안에 못 쓴 것도) 모두에게 하나씩. 처음은 글자 수, 다음부터 초성을 앞에서부터 하나씩.
   - 점수: 힌트가 열릴수록 줄어듦(K.PT·PTD·PTM). 등수는 점수가 높은 순, 같으면 맞힌 문제에서 더 빨리 누른 순.
   - 답은 띄어쓰기와 표기까지 정답과 똑같아야 맞음(앞뒤 빈칸만 뗌). 그래서 답이 하나로 정해지고 띄어쓰기가 없는 한글 답 문제만 씀(LIST, QZ.hid 번호를 붙여 쓴 것).
   - 함정 문제(trap.js): 앞부분의 답을 쓰면 틀린 것과 같고(벌칙은 그대로), 말풍선에 "함정이었습니다!"가 뜬 뒤 나머지를 이어 읽음.
   이 파일은 node 에서도 돌아가게 window 만 씁니다(시험용). */
(function(){
"use strict";
var W=typeof window!=="undefined"?window:globalThis,QZ=W.QZ;
var K={CH:150,PRE:1800,COL:500,TIE:50,RPS:3000,RPR:1900,ANS:12000,WR:1900,WRT:3000,REV:5000,TRY:3,LEFT:6000,LEN:20,NQS:[10,20,30],
  PT:100,PTD:20,PTM:20};      /* 점수: 힌트 없이 맞히면 PT, 힌트가 하나 열릴 때마다 PTD 씩 줄고 적어도 PTM */
var LIST="cx1gu4sfumoouf38tmoexie99630p62pf1ai02nc7mev9akcr7crlh6xv8opca6wniy03jrkmzbm8rn1hsb4ijrczpubgyc36bq9xedaq9x4lea4cdgh85nk19okzcwr8unq82uzdl9eo696z5382ue5b4inyuhduqw1d0kvm1ltsk20ko4ujrrieroxzv51r48du7hg7496dk45i2itxljbmtmmhp19vxwkugtaw8oxf6mb87kcvg7100colnfl8up422dqd9kiauwnpwvstbdwqrwsg11mi8joydtbjt9nw77ke89bu8gakxnw0raw6garrhbjbzwswqhvkski5fl53lqyl8x5hc2a085ycf8dujpkjdgquli7u0jipmo75x9m3vfq8ovyjzs7kxl6h8aqitwe6ctpgwhua4mltjxsubd891ifxaikhjm6rx027mx32h863o1qgonkgd9rxzmihmbc3r7sg8urgbnqxavzfxfhh9l2h83khnq8o2kyue6wfabbflk7prguf7lws6o2hgkj445sal2nkd2l4882dlgs6008kvfhzrgy12rzx8p6yymwv736p0qc73bsyfz4grpsfjnvslifghe018smxqi7vjjdovkpcv8r9p1cvbtyclfwygll8vtcg2j8bit178l41cm8cx1dsvmu084pvnbxagt3142mlw75hxkeh3cwmd2fa4tgt4tcgb71qijlr7fw31svet85dtfvt4uzh5k4gm9wovz3c9oaxwijgta6afeih70yf5impcmn4yfrud3hlhs6357ftn0gpdotfsaced1ri9yrthfngbgh4z04iwoj9ood3hmgjk00fg9kdqbegl9cobc72dujibezei6plmd2emsczskif6rtnvrlc57ypj1ryzpmwptw1f2mgbzzg4mfjo6uf77mhj8w6lbz0zcfxjm11tdefir655mm2gxq99crxbquwruupa01jpy5cl3zzz68bgx0f2ar5xucdcylptgncwrdlxzxh6ddgtfreomvq0d90q1oy4se527288wk4lphk6inpvg5yxqby8sdzbna3vjukwb5tq3s5b3hv2oqkheiv6u0euf3f4ema6aj2jqptu9261e4bgkdjiqqf9ixxz7p9m1ptyma5c6mf8xnnxpcodbcdf2nmo2puesvj136yr31o4f24l5jp0eoanjdpsb8hy3xjle5bms9pnxjant256q5t45gsmqpvev18eqb98vmz74gv6acj6kizzq1lp740a3rcy1v2cahwdcz5r3qcbi43vukwh6mlhyhxpmrxxdo6nx4nfbhuogsmgdhxwyl4lxy3kn14agotk9p0xxtynrtqfby0g00pp8nn2jnv6w1yq7pyau7iisfzddr4zau9m91gwd8dvgg2ook2h2juohmursk2cxvj6zcjq321vd8wkve9gteai5jgdly7d0xt87kqiwg5mmajllrbp29zrzgt3r6v7jspso3ut5p0p1t6kb3gp1s4idweuts8gdj7vvbqs4qcnpc1gcf4bqees0gonjkt66b2k9mfmtuyc4r58ev1x3a3yc9hfnpydtxnk2dh2wg8h4mb68olqliqiy2qaurvt5n9sa76e5y319n12t59oh807b97x8h38cd1u8dhj78pxg6vqngd9y68ezikmwqe05vhrpitam8viqima22l5n3zzja780uughv10tn6udjc8w6yn569gy162hbxsqwy5f6mklnu8x0iie28r4exxuddpokjwc0eezb7ijqg4kyzcqfwr7aeiz6o29fk938ldplakiiu03jxohx03nm327jmn1zkt2ul3f7cvu64cibhsaeqpxuwv2y002050lp8ouqjvj25lhiiu4zfsychz8u80j4uw77p4dm0ik80fg9g8w9dab19vax1q4r0fb0cmmsxnq1o4z2fav2qfh17z1uubatz98bnuacfer2istzt8rvmq1eqny454pox46rw3j8lj99cyo7fr9e7am76qrz9gn1osf06u3ofh6pjdmfpc3p9l4vk4srcpl2vwtcgd95ipmtmuiksh6ngzq2n7q8lrnoylriokucrnt9jomz94bmhgz6bv1eurbuyssjoqn6ilcwe1ba7bxct5bw30vvnnvpil1t2olxsewkbzy7igvrq03exvd8mdkiyee1jlljaa8i22eaj8snrp0c2lhtha1mb758a0hoyfsmpita4rj8tm32sb4puqhnld4ir7zqhsf8rq4sxp5ipzn1ki0t03ezg1f5wli9ofrptxhxe96986kzkzp804kfuyrs2pcr8aafls6cgxv708xce5uk5nu92o9iyfinsqjfrbi4uo7qrd651rdnraniynwdcri1ae9qqrzl5csgr5mxlk5wwe4fpceqm7uarlnjpk72i244296mml8hpt5cnd1jbzuehxm4d4zxy9f0mnvpvzhss1m11qau26q2fxbu9wdaydsi8rfwnctcd85akno0ib0t4cde8vg8ksl2uqyu7aj0o1kfci9d2g5yqnio1c1r7fbe12jvqyzsfohv1sfr0k9lbfw6yjbq92e7n47xl88kykrhb9mizq31e8sypwqsncg44o9ln43q76p5ntpi62uzxf1928kitfha3xv1bdqhx16p4tf9r4ikpmjzy69a9doxu12apvpbh40ch460qrixcp5mvrsunjw5cpo35m25kmtpaoyy0hu2iu495catrhsqrqblutlgr27640y5xdu3tqwxpl4x5yfi2wwguhrdw8131kr42j8snm2jsb52qa2h97v2h0h36bsizome65mcuq976y89p0afkq8edz7oj3fkazt82hng1ke6oykv7hksp4zvqp2g57lym9xluacv1tpoqf49q35qu1oho5eabthx94vgm8u4qqk5ub9wkf3b2j6jhbcz2dpx7ohago1jau7ijzt445jqzw0ebgzljnox6epi3se9y7ubvwcd2i2wss3pqp2klwlqqvx6a50cvxbk9fface22wr9vnt7mnpxoe80qla6xz5ty87ru9w1umr1sk5w7kmc32bttr4qnj7pwr8f9o4hzb9u04ac7npl1bf8n9biczakkiw60otepmv4ray7vekspphbtn1kw9p9qkzdxbbdroqtpw9sl4r7fa727jwtmd7v580t6s9ki34g0atc8ukax457b5urmsa240z0jzcpy7jr9693xljilwqmyolf4cd99hm8myrr6wboay2t46oo65xgycltalrooj5yclwuel76j0azl8pmr67je747xh8mz6a3gp74f8ytpyxydxxc743k0jz0pxlr451dypvwwq1t6lkcx6asf1grfdsknvpwwefm4urs390tfoeawm04fqmb4w4yggevxb44gmtl8wjw5xyrdljiul72ud4bjjrgygs4660n1w8321evgun0y14qud5pzuo7tqk5635bo88k8kdnc645if06xwy4q3vjrjtfhqseb0vqmw8d0nf1i7310bt7gvlszu3ct9ejh7b035cmc2zd2zckuq15af16xjorhug9znmxlj4apw43dcgwq7amyzt9jhpvau6x0sfgdjt5fq9qqrt6qzwrud6obck6ygsi4ixgvs5r8nuz9veup90f2on5npwmy5lbyfy7mpdmtssvykhdb6j1lq65dlrxvnlv3aoy0fr2ydx6tliq9vqlfylnt3tq3m9omqlr8ew0hdomp811iaorn5p25rb3asbmv4q605y44eldn5guu8w7gmt61he02bm5t8jbkqy6dqnzd6f2r0yh62n6jysguv8b9x7yhij23innwlgjjdyv10hcbw9j6ralnkes51t7gk71jj4bsc4gsne562se6oz8w3tb2uzv8h5sa5uansei0ux60rsmisjx4cnaz7t7f92kcfgkqbxtgdmqddiy08qvnb7w7x4jndzzqmv9eiqfda4zapjv6lnhx5w5l4sc4oqz8p1t8ls56v0eqdxvg3ipfovr88uyc4fqmuiksh3f7lmkabrc4fa82pguzcf946jt6dqcnfwe16lluobiebvhkytsr8nbsbhh96qp4xgili7fg0exj9fbcsxv4p6awqer0wfuufrrols13oar48ljbjmvyelek3vu0iqjr6li5sjr543qejkrmjjic35dc8s2t0vjmg7aekc3d3xtn1saamjqs2cip5yhbob9bn09sd31aozaf4ipdqcg3e5na563a2ku8zerxdflkra9jb74zr5x8fzwjob3kfvg6vnu079h5i6aed69bue7spa8pspovluyf74cxc26w4hfyldmtiphwi9srjnwpx5ohpgsl0jf3lvrq4k4bevrmffucqrz7jtvleaogk23mtk59kpt7usltoeha7j0ux5un8et7t992oqlhfqgstj3ie2x67bpt4zv1y4s1pkjpf6ja5xwijjrh9ebuto150jjtj0tvbe3hejsot35qcbv0j3660jen5oanohn4fku6ef7gby7v9dw5jzzl89r2o79zz23z7g0enlac76s7wsifb7rst7d3gfige91tbitr6s6qskoc6alvlrv2pd498hab3vexswbp5d54dxj776spt4qjpa7shrkd16y2cu7ogm27xxuzcw8qgembgpcq479s6zp9oe763vncbe6mmrw9b9ctwy9mlig18pycrh2fbeehnl7d2i7t4esw8ychmqj7fn8ygsrfa6mg1s6zw87t1cb8ytlxylep9dlpwbrmvf4ed1fg8d3ivqoda5quvocc85iam7i8dyujqrrb6eft0c24sj53j4wdtuwisxrn4a2w3hpn6nq8669mjfb450j5l0px9vfcqc85xb123af00bv1586tl0mwcs3zecyg6c8yllqalkvnp2nn03ti206djv234yhwk4sh1xfhhhiq2md2lcfyb8phhz2e3reki4t38a284tsjv6skxbp4sngmy6bpjd0bx0qk7sweu8cbdwqcsu9adnandag9zj46i15zg2fpdxjx4vdvpdw0vdey68c1620bzn79ih2e0g88hgkk7w5iftf2";
var pool=null;
function ids(){if(!pool){pool=[];for(var i=0;i<LIST.length;i+=6){var x=QZ.idx(LIST.substr(i,6));if(x>=0)pool.push(x);}}return pool;}
function rint(r,n){return Math.floor(r()*n)%n;}
/* 함정 문제(trap.js): b[8].a = 앞부분의 답 */
function trap(q){var b=W.QZB[q],t=b&&b[8];return t&&t.a?t:null;}
function trapped(g){var t=trap(g.qs[g.i]);return !!(t&&g.say===t.a);}
var traps=null;
/* 버저 모드에 나올 수 있는 문제 가운데 긴 것 n개(화면이 문제 칸 높이를 정할 때 씀) */
function long(n){var B=W.QZB,L=ids().map(function(q){return B[q][2];});B.forEach(function(b){if(b[8])L.push(b[2]);});return L.sort(function(a,b){return b.length-a.length;}).slice(0,n);}
function shuf(a,r){for(var i=a.length-1;i>0;i--){var j=rint(r,i+1),t=a[i];a[i]=a[j];a[j]=t;}return a;}
/* n문제 고르기: 분야를 돌아가며, 앞은 쉽게 뒤는 어렵게, 본 사람이 적은 문제부터.
   함정은 다섯 문제에 하나쯤(n/5, 판마다 하나 많거나 적음, 적어도 하나). 그만큼은 함정의 앞부분과 글이 똑같은 보통 문제("이탈리아의 수도는?")를 넣어,
   앞부분만 듣고는 함정인지 알 수 없게 함. 한 판에 앞뒤가 겹치는 문제는 안 나옴. */
function pick(r,seen,n){
  var B=W.QZB,L=ids(),used={},out=[],cats=[],i;seen=seen||{};
  if(!traps){traps=[];B.forEach(function(b,q){if(b[8]&&b[8].a)traps.push(q);});}
  while(cats.length<n){var c=shuf(QZ.CAT.map(function(x,j){return j;}),r);
    if(cats.length&&c[0]===cats[cats.length-1])c.push(c.shift());cats=cats.concat(c);}
  function diff(i){return i<n*.35?1:i<n*.8?2:3;}
  function best(A,i,ok,sq){
    var m=1e9,G=[];A.forEach(function(q){if(!ok(q))return;var s=(seen[QZ.id(sq(q))]||0)*10+Math.abs(B[q][1]-diff(i));if(s<m){m=s;G=[q];}else if(s===m)G.push(q);});
    return G.length?G[rint(r,G.length)]:-1;
  }
  function me(q){return q;}
  if(traps.length){
    var pos=[];for(i=0;i<n;i++)pos.push(i);shuf(pos,r);
    var T=Math.max(1,Math.round(n/5)+rint(r,3)-1);
    for(i=0;i<T*2&&i<n;i++){
      var p=pos[i],tw=i>=T,x=best(traps,p,function(q){var t=B[q][8];return B[q][0]===cats[p]&&!used[t.f]&&!used[t.k];},tw?function(q){return B[q][8].f;}:me);
      if(x<0) continue;
      var t=B[x][8];used[t.f]=1;if(!tw&&t.k>=0)used[t.k]=1;out[p]=tw?t.f:x;
    }
  }
  for(i=0;i<n;i++){
    if(out[i]>=0) continue;
    var q=best(L,i,function(q){return !used[q]&&B[q][0]===cats[i];},me);used[q]=1;out[i]=q;
  }
  return {qs:out,pm:out.map(function(){return 0;})};
}
function answer(g){return W.QZB[g.qs[g.i]][3];}
function text(g){return W.QZB[g.qs[g.i]][2];}
function clean(s){s=String(s==null?"":s);if(s.normalize)s=s.normalize("NFC");return s.replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,K.LEN);}
/* 지금 맞히면 받을 점수 */
function points(g){return Math.max(K.PTM,K.PT-K.PTD*g.hn);}
/* 열린 힌트: null = 아직 없음, 아니면 글자마다 초성 또는 "" */
var CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
function hint(g){
  if(!g.hn) return null;
  return answer(g).split("").map(function(c,i){if(i>=g.hn-1)return "";var n=c.charCodeAt(0)-0xAC00;return n>=0&&n<11172?CHO.charAt(Math.floor(n/588)):c;});
}
function ranks(P){return QZ.ranks(P.map(function(p){return {c:p.pt,t:p.t};}));}
/* 읽기 시계로 다 읽는 데 걸리는 시간 */
function readMs(g){return text(g).length*K.CH;}

/* 봇이 함정에 걸리는 때: 앞부분만 있는 문제로 여기고 누를 때를 정했더니, 앞부분의 답이 나오기 전이었던 경우(보통 문제와 누르는 때가 같아 티가 안 남) */
/* 봇: 아는지, 언제 누를지(읽기 시계) */
var KNOW={1:.3,2:.5,3:.7},DADJ={1:.12,2:0,3:-.12};
function botPlan(g,p,r){
  var tr=trap(g.qs[g.i]);p.tr=0;
  if(tr){botWhen(g,p,r,tr.n*K.CH);if(p.kn&&p.bq>=0&&p.bq<=tr.n*K.CH){p.tr=1;return;}}
  botWhen(g,p,r,readMs(g));
}
function botWhen(g,p,r,L){
  var b=W.QZB[g.qs[g.i]],lv=p.bot;p.kn=r()<KNOW[lv]+DADJ[b[1]]?1:0;
  if(!p.kn&&r()<.45){p.bq=-1;return;}
  var f=lv===3?.6+r()*.4:lv===2?.75+r()*.25:.9+r()*.1;
  p.bq=Math.round(L*f+(f>.97?300:0)+r()*(lv===3?1800:lv===2?3200:4500));if(!p.kn)p.bq+=1500;
}
function setup(g,now,r){
  g.st="pre";g.t=now;g.dl=now+K.PRE;g.el=0;g.sb=0;g.q=[];g.cur=null;g.wr=[];g.say="";g.to=0;g.hn=0;g.rp=null;g.lim=readMs(g)+g.qt;
  g.P.forEach(function(p){p.n=0;p.k=-1;p.bq=-1;if(p.bot)botPlan(g,p,r);});
}
function init(g,now,r){g.sg=0;g.tn=0;g.rn=0;g.log=[];g.P.forEach(function(p){p.pt=0;});setup(g,now,r);}
function toRead(g,now){g.st="read";g.sg++;g.sb=g.el;g.t=g.s0=now;g.dl=now+Math.max(0,g.lim-g.el);g.cur=null;g.rp=null;}
function reveal(g,s,now){
  g.log[g.i]=s;g.P.forEach(function(p,i){p.A+=i===s?"o":p.n?"x":"-";});
  g.q=[];g.st="rev";g.t=now;g.dl=now+K.REV;
}
function inq(g,s){return g.q.some(function(x){return x.s===s;});}
/* 누르기. c = 그 사람이 누른 읽기 시계 */
function push(g,s,c,now,win){
  var p=g.P[s];
  if(!p||p.n>=K.TRY||inq(g,s)||g.cur&&g.cur.s===s||["read","col","rps","rpr","ans","say","wr"].indexOf(g.st)<0) return false;
  if((g.st==="say"||g.st==="wr")&&!g.cur) return false;
  g.q.push({s:s,c:Math.round(c)});g.q.sort(function(a,b){return a.c-b.c;});
  if(g.st==="read"){g.st="col";g.el=Math.min(g.lim,Math.round(c));g.t=now;g.dl=now+win;}
  else if(g.st==="col") g.el=Math.min(g.el,Math.round(c));
  return true;
}
function press(g,s,a,now,humans){
  var win=humans>1?K.COL:80,e=+a.e;if(!(e>=0)) return false;
  if(a.sg!==g.sg) return a.sg===g.sg-1?push(g,s,g.sb,now,win):false;      /* 이어 읽기가 시작되는 순간에 엇갈려 온 것 */
  var real=now-g.s0;e=Math.max(0,real-3000,Math.min(real,e));   /* 말이 안 되는 시간은 자름 */
  return push(g,s,g.sb+e,now,win);
}
function toRps(g,who,now){g.st="rps";g.rn++;g.rp={who:who,k:{},w:null};g.t=now;g.dl=now+K.RPS;}
function grant(g,s,now,r){
  var x=g.q.filter(function(y){return y.s===s;})[0];g.q=g.q.filter(function(y){return y.s!==s;});
  g.cur={s:s,c:x?x.c:g.el};g.tn++;g.st="ans";g.t=now;g.dl=now+K.ANS;g.say="";g.to=0;
  var p=g.P[s];if(p.bot)p.ba=now+1300+answer(g).length*(p.bot===3?140:p.bot===2?200:280)+Math.round(r()*1300);
}
function next(g,now,r,here){
  g.q=g.q.filter(function(x){return here(x.s);});
  if(g.q.length){
    var tie=g.q.filter(function(x){return x.c-g.q[0].c<=K.TIE;}).map(function(x){return x.s;});
    if(tie.length>1) toRps(g,tie,now); else grant(g,tie[0],now,r);
    return;
  }
  if(!g.P.some(function(p,i){return p.n<K.TRY&&here(i)&&(!p.bot||p.bq>=0);})){reveal(g,-1,now);return;}
  g.lim=Math.max(g.lim,g.el+K.LEFT);toRead(g,now);
}
/* 가위 0 · 바위 1 · 보 2. 이긴 사람들(비기면 다시 할 사람들) */
function judge(who,k){
  var T=who.filter(function(s){return k[s]===0||k[s]===1||k[s]===2;}),h=[0,0,0],n=0,i;
  if(!T.length) return who.slice();
  T.forEach(function(s){h[k[s]]=1;});n=h[0]+h[1]+h[2];
  if(n!==2) return T;
  i=!h[0]?2:!h[1]?0:1;                          /* 바위·보 → 보, 가위·보 → 가위, 가위·바위 → 바위 */
  return T.filter(function(s){return k[s]===i;});
}
function throwRps(g,s,a){
  if(g.st!=="rps"||a.rn!==g.rn||g.rp.who.indexOf(s)<0||g.rp.k[s]!==undefined||!(a.k===0||a.k===1||a.k===2)) return false;
  g.rp.k[s]=a.k;return true;
}
function speak(g,t,now){
  g.say=t;g.P[g.cur.s].n++;g.ok=t===answer(g)?1:0;g.st="say";g.t=now;g.dl=now+Math.min(2400,1000+t.length*110);
}
function say(g,s,a,now){
  if(g.st!=="ans"||a.tn!==g.tn||g.cur.s!==s) return false;
  var t=clean(a.s);if(!t) return false;speak(g,t,now);return true;
}
function wrong(g,now,r){
  var p=g.P[g.cur.s];g.st="wr";g.t=now;g.dl=now+(trapped(g)?K.WRT:K.WR);if(g.say&&g.wr.indexOf(g.say)<0)g.wr.push(g.say);
  g.hz=g.hn>answer(g).length?1:0;if(!g.hz)g.hn++;      /* hz = 더 열 힌트가 없음 */
  if(p.bot){p.bq=-1;p.tr=0;if(p.n<K.TRY&&r()<.4){p.kn=r()<.2+.12*g.hn?1:0;p.bq=Math.max(g.el,readMs(g))+Math.round(1500+r()*3500);}}
}
function botAnswer(g,p,r){
  var b=W.QZB[g.qs[g.i]],t=trap(g.qs[g.i]);if(t&&p.tr&&g.wr.indexOf(t.a)<0) return t.a;if(p.kn&&!p.tr) return b[3];
  var o=[b[4],b[5],b[6]].filter(function(x){return g.wr.indexOf(x)<0&&!(t&&x===t.a);});return o.length?clean(o[rint(r,o.length)]):b[3];
}
/* 방장이 0.3초마다. here(i) = 자리에 있나(봇은 늘 참). 돌려주는 값: 바뀌었나. 끝나면 g.fin=1 */
function tick(g,now,r,here,humans){
  var i,p,ch=false,gr=humans>1?600:0;               /* 남의 화면 시계는 조금 늦으므로 그만큼 더 기다림 */
  switch(g.st){
    case "pre": if(now>=g.dl){toRead(g,now);return true;}return false;
    case "read":
      for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot&&p.bq>=0&&p.bq<=g.sb+now-g.t&&push(g,i,Math.max(g.sb,p.bq),now,humans>1?K.COL:80)){ch=true;break;}}
      if(!ch&&(now>=g.dl+gr||!g.P.some(function(q,j){return q.n<K.TRY&&here(j)&&(!q.bot||q.bq>=0);}))){g.el=g.lim;reveal(g,-1,now);ch=true;}
      return ch;
    case "col": if(now>=g.dl){next(g,now,r,here);return true;}return false;
    case "rps":
      g.rp.who.forEach(function(s){if(g.P[s].bot&&g.rp.k[s]===undefined&&now-g.t>900){g.rp.k[s]=rint(r,3);ch=true;}});
      if(now>=g.dl+gr||g.rp.who.every(function(s){return g.rp.k[s]!==undefined||!here(s);})){
        var none=!g.rp.who.some(function(s){return g.rp.k[s]!==undefined;});g.idle=none?(g.idle||0)+1:0;
        g.rp.w=judge(g.rp.who,g.rp.k);
        if(none&&g.idle>=2){g.rp.w=[g.rp.who[rint(r,g.rp.who.length)]];g.idle=0;}   /* 아무도 안 내는 일이 이어지면 아무나 한 명 */
        g.st="rpr";g.t=now;g.dl=now+K.RPR;ch=true;
      }
      return ch;
    case "rpr": if(now>=g.dl){if(g.rp.w.length===1)grant(g,g.rp.w[0],now,r);else toRps(g,g.rp.w.slice(),now);return true;}return false;
    case "ans":
      p=g.P[g.cur.s];
      if(p.bot&&now>=p.ba){speak(g,botAnswer(g,p,r),now);return true;}
      if(now>=g.dl+gr||!here(g.cur.s)){p.n++;g.say="";g.to=1;g.ok=0;wrong(g,now,r);return true;}
      /* 곧 누르려던 봇은 줄을 섬 */
      for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot&&p.bq>=0&&p.bq-g.el<=Math.min(1500,now-g.t)&&push(g,i,Math.max(g.el,p.bq),now,0))ch=true;}
      return ch;
    case "say":
      if(now<g.dl) return false;
      if(g.ok){p=g.P[g.cur.s];p.c++;p.pt+=points(g);p.t+=Math.min(g.cur.c,g.lim);reveal(g,g.cur.s,now);}else wrong(g,now,r);
      return true;
    case "wr": if(now>=g.dl){next(g,now,r,here);return true;}return false;
    case "rev":
      if(now<g.dl) return false;
      if(g.i>=g.qs.length-1) g.fin=1; else{g.i++;setup(g,now,r);}
      return true;
  }
  return false;
}
W.QZBZ={K:K,trap:trap,trapped:trapped,long:long,ids:ids,pick:pick,answer:answer,text:text,clean:clean,points:points,hint:hint,ranks:ranks,readMs:readMs,init:init,press:press,rps:throwRps,say:say,tick:tick,judge:judge,inq:inq};
})();
