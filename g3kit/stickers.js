// 채팅 이모티콘: a round mochi character "몽이" with a speech bubble. A sticker travels in chat as the
// text "[s:id]" (so the lounge, the room chat and the filters need nothing new); pages that know it draw
// the picture, older pages just show the text.
const STK=[
  {id:"hi",t:"안녕하세요",e:"happy",m:"smile",p:"wave",c:"#ffe9c7"},
  {id:"can",t:"할 수 있다! 나라면!",e:"spark",m:"open",p:"fist",c:"#ffd6c2"},
  {id:"did",t:"내가 해냄!",e:"happy",m:"grin",p:"crown",c:"#fff0b8"},
  {id:"tease",t:"너 못하잖아~",e:"smug",m:"cat",p:"cover",c:"#e6dcff"},
  {id:"night",t:"굿밤",e:"sleep",m:"small",p:"moon",c:"#d6e4ff"},
  {id:"gg",t:"GG! 잘했어",e:"happy",m:"smile",p:"thumb",c:"#d7f5dc"},
  {id:"wow",t:"대박!",e:"star",m:"o",p:"spark",c:"#fff0b8"},
  {id:"lol",t:"ㅋㅋㅋㅋ",e:"laugh",m:"grin",p:"tears",c:"#ffe9c7"},
  {id:"sorry",t:"미안해…",e:"sad",m:"wobble",p:"sweat",c:"#dcecff"},
  {id:"angry",t:"두고 보자!",e:"angry",m:"pout",p:"steam",c:"#ffd0d0"},
  {id:"thx",t:"고마워!",e:"happy",m:"smile",p:"heart",c:"#ffdbe8"},
  {id:"wait",t:"잠깐만!",e:"dot",m:"o",p:"stop",c:"#e8f1ff"},
  {id:"ready",t:"준비 완료!",e:"spark",m:"grin",p:"flag",c:"#d7f5dc"},
  {id:"luck",t:"행운을 빌어!",e:"happy",m:"smile",p:"clover",c:"#e2f7d2"},
  {id:"scam",t:"사기치지마",e:"angry",m:"pout",p:"point",c:"#ffd9c2"},
  {id:"noway",t:"말도 안 돼",e:"shock",m:"o",p:"spark2",c:"#e6dcff"},
  {id:"help",t:"살려주세요",e:"sad",m:"wobble",p:"tears2",c:"#dcecff"},
  {id:"gift",t:"선물이에요",e:"happy",m:"smile",p:"gift",c:"#ffdbe8"},
  {id:"trap",t:"You just activated my trap card!",e:"smug",m:"grin",p:"card",c:"#d7f5dc"},
  {id:"tkl",t:"Take the L~",e:"smug",m:"grin",p:"ell",c:"#fff0b8"},
  {id:"pray",t:"요트 가즈아!!!",e:"shut",m:"wobble",p:"pray",c:"#ffe9c7"},
  {id:"cold",t:"싸늘하다…",e:"cold",m:"flat",p:"chill",c:"#d6e4ff"},
  {id:"check",t:"자, 지금부터 확인 들어가겠습니다잉",e:"smug",m:"cat",p:"lens",c:"#ffe9c7"},
  {id:"yerim",t:"이봐 예림이! 그 패 봐봐!",e:"angry",m:"open",p:"point2",c:"#ffd9c2"},
  {id:"ssok",t:"쏘옥 쏙쏙",e:"happy",m:"cat",p:"pop",c:"#ffe3ef"},
  {id:"kkabi",t:"까비~",e:"shut",m:"wobble",p:"miss",c:"#e8f1ff"},
  {id:"report",t:"신고합니다!",e:"angry",m:"open",p:"report",c:"#ffd9c2"},
  {id:"sus",t:"너 수상해…",e:"cold",m:"flat",p:"sus",c:"#e6dcff"},
  {id:"yum",t:"맛있다!",e:"happy",m:"grin",p:"yum",c:"#ffe9c7"},
  {id:"yuck",t:"이거 맛없다ㅠㅠ",e:"sad",m:"wobble",p:"yuck",c:"#dff0d0"},
  {id:"thatsit",t:"이거지!",e:"spark",m:"grin",p:"yes",c:"#fff0b8"},
  {id:"lvs1",t:"반짝반짝!",e:"star",m:"smile",p:"spark",c:"#c9d6ff",lv:20},
  {id:"lvs2",t:"소원을 빌어 봐",e:"happy",m:"cat",p:"moon",c:"#d6e4ff",lv:20},
  {id:"lvs3",t:"별 따러 가자!",e:"spark",m:"grin",p:"fist",c:"#ffe9c7",lv:20}];
const STK_MAP=new Map(STK.map(s=>[s.id,s]));
const stkOf=x=>{const m=/^\[s:([a-z]{2,8})\]$/.exec(String(x||"").trim());return m&&STK_MAP.get(m[1])||null};
function stkSVG(s){
  const L="#5b3d2a",B=s.c;
  const eyes={
    happy:`<path d="M45 76q4-5 8 0M67 76q4-5 8 0" stroke="${L}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    spark:`<circle cx="49" cy="75" r="4.2" fill="${L}"/><circle cx="71" cy="75" r="4.2" fill="${L}"/><circle cx="50.5" cy="73.5" r="1.6" fill="#fff"/><circle cx="72.5" cy="73.5" r="1.6" fill="#fff"/>`,
    smug:`<path d="M44 76h9M66 76h9" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/><path d="M44 73q4-2 9 0M66 73q4-2 9 0" stroke="${L}" stroke-width="1.6" fill="none"/>`,
    sleep:`<path d="M44 77q4.5 3 9 0M66 77q4.5 3 9 0" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    star:`<path d="M49 69l1.9 4 4.3.5-3.2 3 .9 4.3L49 78.6l-3.9 2.2.9-4.3-3.2-3 4.3-.5zM71 69l1.9 4 4.3.5-3.2 3 .9 4.3L71 78.6l-3.9 2.2.9-4.3-3.2-3 4.3-.5z" fill="#ffb72c" stroke="${L}" stroke-width="1"/>`,
    laugh:`<path d="M44 73l7 3-7 3M76 73l-7 3 7 3" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    sad:`<circle cx="49" cy="76" r="3.6" fill="${L}"/><circle cx="71" cy="76" r="3.6" fill="${L}"/><path d="M43 71l8-3M77 71l-8-3" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`,
    angry:`<circle cx="49" cy="77" r="3.4" fill="${L}"/><circle cx="71" cy="77" r="3.4" fill="${L}"/><path d="M43 70l9 4M77 70l-9 4" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/>`,
    shock:`<circle cx="49" cy="75" r="5" fill="#fff" stroke="${L}" stroke-width="2"/><circle cx="71" cy="75" r="5" fill="#fff" stroke="${L}" stroke-width="2"/><circle cx="49" cy="75" r="1.8" fill="${L}"/><circle cx="71" cy="75" r="1.8" fill="${L}"/>`,
    shut:`<path d="M43 72l8 4l-8 4M77 72l-8 4l8 4" stroke="${L}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 67l9 2M78 67l-9 2" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`,
    cold:`<path d="M44 76h9M67 76h9" stroke="${L}" stroke-width="3" stroke-linecap="round"/><path d="M43 71l10 1M77 71l-10 1" stroke="${L}" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="76" r="1.3" fill="#fff"/><circle cx="73" cy="76" r="1.3" fill="#fff"/>`,
    dot:`<circle cx="49" cy="76" r="3.8" fill="${L}"/><circle cx="71" cy="76" r="3.8" fill="${L}"/><circle cx="50.3" cy="74.8" r="1.3" fill="#fff"/><circle cx="72.3" cy="74.8" r="1.3" fill="#fff"/>`}[s.e];
  const mouth={
    smile:`<path d="M55 84q5 5 10 0" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    open:`<path d="M53 83q7 10 14 0z" fill="#e8636f" stroke="${L}" stroke-width="2"/>`,
    grin:`<path d="M52 82q8 11 16 0z" fill="#e8636f" stroke="${L}" stroke-width="2"/><path d="M54 83h12" stroke="#fff" stroke-width="2"/>`,
    cat:`<path d="M54 84q3 3 6 0q3 3 6 0" stroke="${L}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    small:`<ellipse cx="60" cy="85" rx="2.4" ry="1.8" fill="${L}"/>`,
    o:`<ellipse cx="60" cy="86" rx="4" ry="5" fill="#e8636f" stroke="${L}" stroke-width="2"/>`,
    wobble:`<path d="M53 87q2.3-3 4.6 0t4.6 0 4.6 0" stroke="${L}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    flat:`<path d="M55 87h10" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/>`,
    pout:`<path d="M55 87q5-5 10 0" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`}[s.m];
  const arm=(x,y,r)=>`<ellipse cx="${x}" cy="${y}" rx="7" ry="6" fill="${B}" stroke="${L}" stroke-width="2.4" transform="rotate(${r} ${x} ${y})"/>`;
  const prop={
    wave:arm(96,70,-30)+`<path d="M103 58q4 3 3 8M107 55q5 4 4 10" stroke="${L}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>`,
    fist:arm(98,74,0)+`<path d="M90 50q8-12 18-4q-6 0-6 8q-6-6-12-4z" fill="#ff7a3d" opacity=".85"/>`,
    crown:`<path d="M44 52l6 10 10-12 10 12 6-10v14H44z" fill="#ffc83d" stroke="${L}" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="58" r="2" fill="#e8636f"/>`,
    cover:`<ellipse cx="69" cy="88" rx="8" ry="6" fill="${B}" stroke="${L}" stroke-width="2.4"/>`,
    moon:`<path d="M95 52a10 10 0 1 0 8 15a8 8 0 0 1-8-15z" fill="#ffd95a" stroke="${L}" stroke-width="1.6"/><text x="84" y="62" font-size="9" font-weight="700" fill="${L}">z</text><text x="90" y="54" font-size="7" font-weight="700" fill="${L}">z</text>`,
    thumb:arm(98,76,0)+`<rect x="95" y="62" width="6" height="10" rx="3" fill="${B}" stroke="${L}" stroke-width="2.2"/>`,
    spark:`<path d="M24 58l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM98 54l1.5 3.5 3.5 1.5-3.5 1.5L98 64l-1.5-3.5L93 59l3.5-1.5z" fill="#ffc83d"/>`,
    tears:`<path d="M41 80q-5 6-1 9q4-3 1-9zM79 80q5 6 1 9q-4-3-1-9z" fill="#7cc4ff"/>`,
    sweat:`<path d="M84 62q-4 6-1 8q4-2 1-8z" fill="#7cc4ff" stroke="${L}" stroke-width="1"/>`,
    steam:`<path d="M90 52q4-4 0-8q4-4 0-8M98 54q4-4 0-8q4-4 0-8" stroke="#ff6b6b" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M40 82h6M74 82h6" stroke="#ff6b6b" stroke-width="2" opacity=".6"/>`,
    heart:`<path d="M96 66c-6-5-10 2-5 6l5 5 5-5c5-4 1-11-5-6z" fill="#ff5d8f" stroke="${L}" stroke-width="1.6"/>`,
    stop:arm(98,68,0)+`<path d="M93 60v-6M97 59v-7M101 60v-6" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/>`,
    flag:`<path d="M96 46v36" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/><path d="M96 47h16l-4 5 4 5H96z" fill="#5cc87a" stroke="${L}" stroke-width="1.6"/>`+arm(94,76,0),
    point:arm(97,72,0)+`<path d="M101 70l10 -4" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M101 70l10 -4" stroke="${B}" stroke-width="2" stroke-linecap="round"/><path d="M88 50l3 6M96 46l1 7M104 50l-2 6" stroke="#ff6b6b" stroke-width="2.2" stroke-linecap="round"/>`,
    spark2:`<path d="M22 60l-6 -4M22 68h-7M98 60l6 -4M98 68h7" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/><text x="90" y="52" font-size="15" font-weight="900" fill="#e5484d">?!</text>`,
    tears2:`<path d="M43 80q-6 9 -1 13q5 -4 1 -13zM77 80q6 9 1 13q-5 -4 -1 -13z" fill="#7cc4ff"/>`+arm(30,66,30)+arm(90,66,-30),
    gift:`<g transform="translate(84 66)"><rect x="0" y="6" width="22" height="17" rx="2" fill="#ff5d8f" stroke="${L}" stroke-width="1.8"/><rect x="-2" y="1" width="26" height="7" rx="2" fill="#ff86aa" stroke="${L}" stroke-width="1.8"/><path d="M11 1v22" stroke="#ffd95a" stroke-width="3.4"/><path d="M11 1q-7 -9 -9 -2q3 4 9 2q7 -9 9 -2q-3 4 -9 2" fill="#ffd95a" stroke="${L}" stroke-width="1.4"/></g>`,
    card:`<g transform="translate(86 54) rotate(12)"><rect width="19" height="27" rx="2.5" fill="#7a3fd6" stroke="${L}" stroke-width="1.8"/><rect x="3" y="3" width="13" height="21" rx="1.5" fill="none" stroke="#e9dcff" stroke-width="1.2"/><path d="M9.5 8l2 4l4 .5l-3 3l.8 4.2l-3.8 -2l-3.8 2l.8 -4.2l-3 -3l4 -.5z" fill="#ffd95a"/></g>`+arm(92,84,0),
    ell:`<path d="M52 52v15h11" fill="none" stroke="${L}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 52v15h11" fill="none" stroke="#ff5d8f" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`+arm(66,60,-20)+`<path d="M92 60l8 -5M94 68h9M92 76l8 5" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
    pray:`<path d="M54 100q-2 -9 5 -12q3 4 1 12zM66 100q2 -9 -5 -12q-3 4 -1 12z" fill="${B}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/><path d="M28 60l-5 -5M24 68h-7M92 60l5 -5M96 68h7" stroke="#ffb72c" stroke-width="2.4" stroke-linecap="round"/><path d="M84 60q-3 6 0 8q3 -2 0 -8z" fill="#7cc4ff"/><g transform="translate(92 78)"><rect width="13" height="13" rx="3" fill="#fff" stroke="${L}" stroke-width="1.6" transform="rotate(12)"/><circle cx="5" cy="7.5" r="1.5" fill="#e5484d"/></g>`,
    chill:`<path d="M84 60q-3 7 0 9q3 -2 0 -9z" fill="#7cc4ff" stroke="${L}" stroke-width="1"/><g stroke="#7fb6ff" stroke-width="2" stroke-linecap="round"><path d="M20 58v12M14 64h12M16 60l8 8M24 60l-8 8"/><path d="M100 82v10M95 87h10"/></g><path d="M30 96q4 -4 8 0M82 98q4 -4 8 0" stroke="#9cc8ff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    lens:arm(92,82,0)+`<circle cx="98" cy="64" r="9" fill="#dff4ff" fill-opacity=".8" stroke="${L}" stroke-width="2.4"/><path d="M94 60q3 -3 7 -1" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M95 72l-3 8" stroke="${L}" stroke-width="3.4" stroke-linecap="round"/>`,
    point2:arm(97,74,0)+`<path d="M101 72l11 -3" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M101 72l11 -3" stroke="${B}" stroke-width="2" stroke-linecap="round"/><g transform="translate(14 58) rotate(-14)"><rect width="15" height="21" rx="2" fill="#fffdf8" stroke="${L}" stroke-width="1.6"/><text x="7.5" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#c0392b">A</text></g><path d="M88 52l3 6M96 48l1 7" stroke="#ff6b6b" stroke-width="2.2" stroke-linecap="round"/>`,
    pop:`<path d="M40 50q-5 -6 -2 -13M60 46v-13M80 50q5 -6 2 -13" fill="none" stroke="#ff8fb8" stroke-width="2.6" stroke-linecap="round"/><path d="M26 58l2.2 4.6l5 .6l-3.7 3.4l1 5l-4.5 -2.5l-4.5 2.5l1 -5l-3.700 -3.4l5 -.6z" fill="#ffd95a" stroke="${L}" stroke-width="1"/><circle cx="97" cy="60" r="3" fill="#ffd95a" stroke="${L}" stroke-width="1"/><rect x="16" y="93" width="88" height="13" rx="6.5" fill="#d9b382" stroke="${L}" stroke-width="2.2"/><path d="M26 99h68" stroke="#b98d58" stroke-width="1.4" stroke-linecap="round"/>`+arm(40,92,0)+arm(80,92,0),
    miss:`<g transform="translate(24 62)"><circle r="12" fill="#fff" stroke="${L}" stroke-width="1.8"/><circle r="7.600" fill="#ff8a8a" stroke="${L}" stroke-width="1"/><circle r="3.2" fill="#fff" stroke="${L}" stroke-width="1"/></g><path d="M40 46l-7 9" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/><path d="M40 46l1 -6l4 4z" fill="#ffd95a" stroke="${L}" stroke-width="1"/><path d="M33.500 54.500l-3.600 1l1.400 -3.400z" fill="${L}"/><path d="M84 60q-3 7 0 9q3 -2 0 -9z" fill="#7cc4ff" stroke="${L}" stroke-width="1"/>`+arm(93,78,-25)+`<path d="M99 68l5 -5M103 74h7" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
    report:`<g transform="translate(60 49)"><rect x="-9" y="2" width="18" height="5" rx="1.5" fill="#5d6470" stroke="${L}" stroke-width="1.4"/><path d="M-7 2a7 8 0 0 1 14 0z" fill="#ff4d4d" stroke="${L}" stroke-width="1.4"/><path d="M-3 -3a3 3.500 0 0 1 3 -2.500" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></g><path d="M40 44l-6 -5M80 44l6 -5M60 38v-7" stroke="#ff4d4d" stroke-width="2.4" stroke-linecap="round"/>`+arm(88,66,-35)+`<path d="M83 62l-9 -3" stroke="${L}" stroke-width="2" stroke-linecap="round"/><g transform="translate(20 74) rotate(-10)"><rect width="14" height="18" rx="2" fill="#fffdf8" stroke="${L}" stroke-width="1.6"/><path d="M3 5h8M3 9h8M3 13h5" stroke="${L}" stroke-width="1.2" stroke-linecap="round"/></g>`,
    sus:`<path d="M42 68l11 3M78 66l-11 4" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/><text x="90" y="56" font-size="19" font-weight="900" fill="#7a3fd6" stroke="${L}" stroke-width=".6">?</text><text x="101" y="46" font-size="12" font-weight="900" fill="#b08cff">?</text>`+arm(58,97,0)+`<path d="M52 93q6 -6 12 0" fill="none" stroke="${L}" stroke-width="1.6" stroke-linecap="round"/><path d="M22 60l5 3M21 68h6" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`,
    yum:`<path d="M55 90q5 8 10 0z" fill="#ff7a9c" stroke="${L}" stroke-width="1.3" stroke-linejoin="round"/><g transform="translate(96 54) rotate(18)"><path d="M0 8v26" stroke="${L}" stroke-width="3.4" stroke-linecap="round"/><path d="M0 8v26" stroke="#dfe3e9" stroke-width="1.8" stroke-linecap="round"/><path d="M-4 -6v10q4 4 8 0v-10M0 -6v10" fill="none" stroke="${L}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="0" cy="-8" rx="7" ry="5.500" fill="#c9783a" stroke="${L}" stroke-width="1.5"/><path d="M-3 -9q3 -2 5 0" stroke="#f0b47a" stroke-width="1.3" fill="none" stroke-linecap="round"/></g><path d="M22 60q-3 -4 0 -6q3 2 0 6zM28 70q-2.500 -3 0 -4.500q2.500 1.500 0 4.500z" fill="#ff7a9c"/><path d="M86 46l2 4l4 .5l-3 3l.8 4l-3.800 -2l-3.800 2l.8 -4l-3 -3l4 -.5z" fill="#ffd95a" stroke="${L}" stroke-width=".8"/>`+arm(92,84,0),
    yuck:`<path d="M43 80q-6 9 -1 13q5 -4 1 -13zM77 80q6 9 1 13q-5 -4 -1 -13z" fill="#7cc4ff"/><path d="M55 90q5 9 10 0z" fill="#9ccf6a" stroke="${L}" stroke-width="1.3" stroke-linejoin="round"/><g transform="translate(84 84)"><path d="M0 0h24q-1 12 -12 12q-11 0 -12 -12z" fill="#f4f1ea" stroke="${L}" stroke-width="1.6"/><path d="M2 0q4 -7 10 -3q5 -5 10 3z" fill="#8fbf4a" stroke="${L}" stroke-width="1.4"/><circle cx="8" cy="-2" r="1.2" fill="#5a8a2a"/><circle cx="15" cy="-1" r="1" fill="#5a8a2a"/></g><path d="M90 72q-3 -5 1 -8M98 74q-2 -5 2 -8" stroke="#8fbf4a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    yes:arm(28,62,30)+arm(92,62,-30)+`<path d="M20 50l-5 -6M14 60h-8M100 50l5 -6M106 60h8M60 42v-9M48 44l-3 -7M72 44l3 -7" stroke="#ffb72c" stroke-width="2.6" stroke-linecap="round"/>`,
    clover:`<g transform="translate(97 62)" stroke="${L}" stroke-width="1.4" fill="#5cc87a"><circle cx="-4" cy="-4" r="4.5"/><circle cx="4" cy="-4" r="4.5"/><circle cx="-4" cy="4" r="4.5"/><circle cx="4" cy="4" r="4.5"/><path d="M0 4l3 12" fill="none" stroke-width="2"/></g>`}[s.p]||"";
  return`<svg class="stk" viewBox="0 30 120 82" role="img" aria-label="${esc(s.t)}"><ellipse cx="60" cy="106" rx="30" ry="4" fill="#000" opacity=".12"/><path d="M40 52q-6-12 4-12q6 2 8 9M80 52q6-12-4-12q-6 2-8 9" fill="${B}" stroke="${L}" stroke-width="2.4"/><path d="M26 82q0-34 34-34t34 34q0 22-34 22T26 82z" fill="${B}" stroke="${L}" stroke-width="2.6"/><ellipse cx="41" cy="84" rx="6" ry="3.6" fill="#ff9bb0" opacity=".6"/><ellipse cx="79" cy="84" rx="6" ry="3.6" fill="#ff9bb0" opacity=".6"/>${eyes}${mouth}${prop}</svg>`;
}
// text for a chat line: a sticker picture, or the plain (escaped) text
function stkHTML(s){return`<span class="stkw"><span class="stkb">${esc(s.t)}</span>${stkSVG(s)}</span>`}
function msgHTML(x){const s=stkOf(x);return s?stkHTML(s):esc(x)}
// what the voice reads for a sticker
function stkSay(x){const s=stkOf(x);return s?s.t:x}
// the picker: a 😊 button beside a chat input; picking one sends "[s:id]" through that input's send
function stkPicker(inputId,send){
  const inp=$(inputId);if(!inp||inp.dataset.stk)return;inp.dataset.stk="1";
  const b=document.createElement("button");b.type="button";b.className="btn ghost small stkbtn";b.setAttribute("aria-label","이모티콘");b.textContent="😊";
  const pop=document.createElement("div");pop.className="stkpop";pop.hidden=true;pop.setAttribute("role","dialog");pop.setAttribute("aria-label","이모티콘 고르기");
  pop.innerHTML=STK.map(s=>`<button type="button" data-stk="${s.id}"${s.lv?` data-lv="${s.lv}"`:""} title="${esc(s.t)}">${stkHTML(s)}</button>`).join("");
  const myLv=()=>typeof LVL!=="undefined"&&LVL.me&&LVL.me.level||0,locks=()=>{for(const k of pop.querySelectorAll("[data-lv]"))k.classList.toggle("lock",myLv()<+k.dataset.lv)};
  inp.insertAdjacentElement("beforebegin",b);document.body.appendChild(pop);
  const place=()=>{const r=b.getBoundingClientRect(),w=Math.min(360,innerWidth-16);pop.style.width=w+"px";pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+"px";pop.style.bottom=(innerHeight-r.top+8)+"px"};
  b.onclick=e=>{e.preventDefault();if(b.disabled||inp.disabled)return;pop.hidden=!pop.hidden;if(!pop.hidden){locks();place()}};
  pop.addEventListener("click",e=>{const k=e.target.closest("[data-stk]");if(!k)return;if(k.dataset.lv&&myLv()<+k.dataset.lv){toast(`레벨 ${k.dataset.lv}이 되면 쓸 수 있는 이모티콘이에요.`);return}pop.hidden=true;const old=inp.value,code=`[s:${k.dataset.stk}]`;inp.value=code;send();setTimeout(()=>{if(inp.value===code)inp.value=old},60)});
  document.addEventListener("pointerdown",e=>{if(!pop.hidden&&!pop.contains(e.target)&&e.target!==b)pop.hidden=true},true);
  addEventListener("resize",()=>{if(!pop.hidden)place()});
  new MutationObserver(()=>{b.disabled=inp.disabled}).observe(inp,{attributes:true,attributeFilter:["disabled"]});b.disabled=inp.disabled;
}
