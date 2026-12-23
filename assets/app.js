
/* ============================================================================
   앱 로직 (Firebase 연결은 아래 module 스크립트가 담당하고, 여기서 호출합니다)
   ============================================================================ */
const CAT={
  transport:{name:"교통편",icon:"i-plane",color:"var(--c-transport)"},
  stay:{name:"숙박",icon:"i-bed",color:"var(--c-stay)"},
  rentcar:{name:"렌트카",icon:"i-car",color:"var(--c-rentcar)"},
  ticket:{name:"입장권",icon:"i-ticket",color:"var(--c-ticket)"},
  plan:{name:"일정/장소",icon:"i-pin",color:"var(--c-plan)"},
  pack:{name:"준비물",icon:"i-bag",color:"var(--c-pack)"},
};
const CAT_ORDER=["transport","stay","rentcar","ticket","plan","pack"];
const CAT_BG={transport:"rgba(47,125,181,.12)",stay:"rgba(122,90,240,.12)",rentcar:"rgba(14,158,142,.12)",
  ticket:"rgba(201,135,23,.14)",plan:"rgba(243,137,14,.17)",pack:"rgba(63,138,74,.14)"};
/* 흰 이니셜과 대비 4.5:1 이상이 되도록 조정한 색 */
const AVCOL=["#C2540F","#0B6463","#6242C6","#9A6D1F","#255F8C","#2F6B37"];
/* ============================================================================
   여행 표지(커버) — 여행지에 어울리는 손그림 풍경을 코드로 직접 그립니다.
   · 그림 파일을 내려받지 않으므로 인터넷이 끊겨도 표시되고, 저장 용량을 쓰지 않습니다.
   · 입력(여행지·제목·시작월·id)이 같으면 결과도 같아서, 홈·내 여행·추억 어디서나 같은 표지가 나옵니다.
   · 예전 버전이 저장해 둔 `cover`(단색 그라데이션) 값은 더 이상 화면에 쓰지 않습니다.
   ============================================================================ */
/* 여행지·제목에 나오는 낱말로 풍경 종류를 고릅니다 (위에서부터 먼저 걸리는 것) */
const SCENE_WORDS=[
  ["snow",  ["스키","보드","설경","눈꽃","휘닉스","하이원","용평","무주","비발디","곤지암","삿포로","홋카이도","니세코","알프스","스위스","핀란드","아이슬란드"]],
  ["sea",   ["제주","부산","강릉","속초","여수","통영","거제","포항","태안","남해","동해","서해","해운대","경포","월정","협재","바다","해변","해수욕","섬","등대","요트","크루즈","몰디브","괌","사이판","하와이","다낭","나트랑","푸켓","발리","보라카이","세부","코타키나발루","오키나와","니스","산토리니"]],
  ["mount", ["산","설악","지리","한라","오름","백두","태백","계룡","북한","등산","트레킹","암벽","네팔","안나푸르나","히말라야","돌로미티"]],
  ["forest",["숲","계곡","캠핑","글램핑","차박","수목원","휴양림","자연","가평","양평","포천","인제","정선","펜션","힐링","치유"]],
  /* 2026-09-12 추가한 풍경 4종 — 앞에 둘수록 먼저 잡힙니다 (도쿄는 '도시'보다 '일본'이 먼저) */
  ["palace",["궁궐","경복궁","창덕궁","덕수궁","창경궁","한옥","북촌","전주","경주","안동","하회","수원","화성","불국사","사찰","템플스테이","유적","고궁","서원"]],
  ["japan", ["일본","도쿄","동경","오사카","교토","후쿠오카","나고야","하코네","후지","가마쿠라","도톤보리","유니버셜","벳푸","유후인","가나자와","다카야마","시라카와","고베","히로시마","오사카성"]],
  ["asia",  ["동남아","방콕","치앙마이","태국","호치민","하노이","베트남","하롱","싱가포르","대만","타이베이","말레이시아","쿠알라룸푸르","코타키나발루","캄보디아","앙코르","씨엠립","라오스","루앙프라방","인도네시아","마닐라"]],
  ["europe",["유럽","파리","런던","로마","밀라노","피렌체","베네치아","베니스","이탈리아","프랑스","스페인","바르셀로나","마드리드","독일","베를린","뮌헨","체코","프라하","오스트리아","비엔나","암스테르담","네덜란드","리스본","포르투갈","크로아티아","두브로브니크","그리스","아테네","영국","에든버러","북유럽","노르웨이","스톡홀름"]],
  ["city",  ["서울","상하이","베이징","홍콩","마카오","뉴욕","시애틀","샌프란시스코","시드니","멜버른","두바이","워크숍","출장","시내","야경"]],
  ["field", ["들","시골","농장","목장","유채","코스모스","보성","순천","담양","남원","고창"]],
];
/* 새 풍경 4종은 코드로 그린 그림이 따로 없어, 사진을 못 불러올 때 비슷한 그림으로 대신합니다 */
const SCENE_ART_ALIAS={palace:'field', japan:'mount', asia:'sea', europe:'city'};
/* 계절별 색 — 네 계절이 한눈에 구분되도록 확실히 벌려 두되,
   지평선은 어느 계절이든 따뜻하게 남겨 '기록장' 인상을 지킵니다.
   봄=맑은 하늘·벚빛 / 여름=짙은 청록·한낮 해 / 가을=보랏빛 노을 / 겨울=차가운 하늘·복숭아빛 */
const COVER_PAL={
  /* 파스텔 톤 — 채도를 낮추고 밝기를 올렸습니다.
     다만 far > mid > near 순으로 '밝기 차이'는 확실히 남겨 둡니다.
     그래야 색이 옅어도 언덕·나무 같은 형태가 뭉개지지 않습니다. */
  spring:{sky:["#A9C9E8","#D7E7F1","#FBE6E1"],sun:"#F6B9A6",water:["#9DCACC","#74A9B0"],
          far:"#C3DCC0",mid:"#98C1A0",near:"#6E9C7E",bldg:["#AFC0CE","#8496A8"],snowc:"#FDFAF5"},
  summer:{sky:["#86B8D8","#BCDFEA","#FCEACD"],sun:"#F9C778",water:["#8CCBCC","#579FA8"],
          far:"#A9D2C7",mid:"#7CB6A8",near:"#548F85",bldg:["#A6B8C6","#7A8C9C"],snowc:"#FDFAF5"},
  /* 가을: 예전 하늘(#9C93BE)은 자줏빛이 강해 표지가 탁하게 보였습니다.
     위는 맑은 하늘빛, 아래로 갈수록 노을빛이 되도록 바꿉니다. */
  autumn:{sky:["#9DB6D6","#E4BCB4","#FBDDB8"],sun:"#F2A472",water:["#A9BFD2","#7A97AE"],
          far:"#E9CCA2","mid":"#D2A473",near:"#A87C55",bldg:["#B3ACBA","#877F92"],snowc:"#FDFAF5"},
  winter:{sky:["#9FBAD9","#CEDEEC","#F8E7D4"],sun:"#F6C3A2",water:["#9EBBD1","#6E90AC"],
          far:"#CEDAE7",mid:"#A3B5C9",near:"#79899F",bldg:["#B0BECD","#84939F"],snowc:"#FEFCF9"},
};
function coverSeason(ds){const m=Number(String(ds||"").split("-")[1])||6;
  return (m===12||m<=2)?"winter":m<=5?"spring":m<=8?"summer":"autumn";}
/* 글자를 숫자로 — 같은 여행은 항상 같은 그림이 나오도록 하는 씨앗값 */
function coverHash(s){let h=2166136261;s=String(s||"");
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  /* 마지막에 한 번 더 섞습니다 — 비슷한 제목끼리 값이 몰리지 않게 */
  h^=h>>>15; h=Math.imul(h,2246822507)>>>0; h^=h>>>13; return h>>>0;}
function coverScene(t){
  const hay=`${t.place||""} ${t.title||""}`;
  /* 2026-12-22: '산'·'들'·'섬' 한 글자는 울산·군산·'친구들'까지 걸려서 뺐고, 못 알아본 곳은 아무 풍경이나 고르지 않고 들판으로 둡니다 */
  for(const [scene,words] of SCENE_WORDS){ if(words.some(w=>w.length>1&&hay.includes(w))) return scene; }
  return TravelCore.isMountPlace(t.place||"")?"mount":"field";
}
/* --- 풍경 조각들 --- 모두 400×260 좌표계, 지평선은 y=160 부근.
   카드의 납작한 띠는 이 그림의 중간(하늘 아래~물 위)만 잘라 쓰고,
   히어로는 세로로 길어 그림 전체가 보입니다. 그래서 한 장으로 두 곳을 다 씁니다. */
const HZ=160;   /* 지평선 */
function cvSky(){return `<rect width="400" height="260" fill="url(#sky)"/>`;}
/* 해 — 둥근 원 하나만 있으면 '도형'으로 보입니다. 둘레에 번지는 빛을 깔아 '해'로 보이게 합니다 */
/* 해 — 원 하나만 그리면 스티커처럼 납작해 보입니다.
   둘레의 번짐 → 옅은 테 → 본체 → 가운데의 밝은 심 순서로 겹쳐 '빛나 보이게' 합니다. */
function cvSun(p,x,y,r){return `<circle cx="${x}" cy="${y}" r="${r*3.1}" fill="url(#glow)"/>`
  +`<circle cx="${x}" cy="${y}" r="${r+13}" fill="${p.sun}" opacity=".16"/>`
  +`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sunb)"/>`;}
/* 구름 — 하늘이 그라데이션 한 겹뿐이라 밋밋했습니다. 옅은 구름 띠로 깊이를 만듭니다 */
function cvClouds(h){
  const rows=[[46,42,92,11,.30],[214,28,110,9,.22],[126,76,74,8,.16],[292,98,96,10,.14]];
  return `<g fill="#fff">`+rows.map(([x,y,w,hh,o],i)=>{
    const dx=x+((h>>>(i*3))%5)*13, dy=y+((h>>>(i*2+1))%4)*7;
    return `<g opacity="${o}"><ellipse cx="${dx}" cy="${dy}" rx="${(w/2).toFixed(1)}" ry="${hh}"/>`
      +`<ellipse cx="${(dx-w*.28).toFixed(1)}" cy="${dy+2}" rx="${(w*.26).toFixed(1)}" ry="${(hh*.72).toFixed(1)}"/>`
      +`<ellipse cx="${(dx+w*.30).toFixed(1)}" cy="${dy+3}" rx="${(w*.22).toFixed(1)}" ry="${(hh*.64).toFixed(1)}"/></g>`;
  }).join('')+`</g>`;}
/* 능선에 닿은 빛 — 색 덩어리 위에 가는 밝은 선 하나를 얹으면 '그림'처럼 보입니다 */
function cvRidge(d,col,o){return `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${o||.3}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;}
/* 파스텔 색끼리는 경계가 흐려져 형태가 뭉개집니다.
   층과 층 사이에 아주 옅은 그림자를 넣어 앞뒤를 구분해 줍니다. */
function cvEdge(d){return `<path d="${d}" fill="none" stroke="#5A6470" stroke-opacity=".12" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;}
/* 지평선 부근에 낀 옅은 안개 — 멀리 있는 것일수록 하늘색에 묻히는 원근감 */
function cvHaze(y){return `<rect y="${y}" width="400" height="46" fill="url(#haze)"/>`;}
function cvBirds(x,y){return `<g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round">`
  +`<path d="M${x} ${y}q5 -5 10 0q5 -5 10 0"/><path d="M${x+28} ${y+15}q4 -4 8 0q4 -4 8 0"/></g>`;}
function sceneSea(p,h){
  const sx=286+(h%3)*16;
  return cvSky()+cvClouds(h)+cvSun(p,sx,78+((h>>>3)%16),23+((h>>>7)%8))
    +cvHaze(HZ-40)
    /* 지평선에 걸친 섬 두 덩이 */
    +`<path d="M-6 ${HZ}q40 -26 72 -4q26 -17 52 4z" fill="${p.far}" opacity=".85"/>`
    +cvRidge(`M-6 ${HZ}q40 -26 72 -4q26 -17 52 4`,'#fff',.26)
    +`<path d="M236 ${HZ}q34 -30 62 -7q22 -13 46 7z" fill="${p.mid}" opacity=".9"/>`
    +cvRidge(`M236 ${HZ}q34 -30 62 -7q22 -13 46 7`,'#fff',.3)
    +`<rect y="${HZ}" width="400" height="${260-HZ}" fill="url(#wtr)"/>`
    /* 해가 물에 부서지는 자국 */
    +`<g fill="${p.sun}" opacity=".34">`
    +[0,1,2,3,4].map(i=>`<rect x="${sx-26+(i%2?7:0)}" y="${HZ+8+i*17}" width="${56-i*9}" height="5" rx="2.5"/>`).join('')+`</g>`
    /* 물결 */
    +`<g fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="2.6" stroke-linecap="round">`
    +`<path d="M26 ${HZ+26}q14 -7 28 0"/><path d="M104 ${HZ+50}q14 -7 28 0"/><path d="M44 ${HZ+74}q14 -7 28 0"/>`
    +`<path d="M178 ${HZ+34}q14 -7 28 0"/><path d="M250 ${HZ+82}q14 -7 28 0"/></g>`
    +cvBirds(56,58);
}
function sceneMount(p,h){
  return cvSky()+cvClouds(h)+cvSun(p,78+(h%4)*16,66+((h>>>3)%16),22+((h>>>7)%8))
    +`<path d="M-10 260L104 96l64 76 46-38 82 98z" fill="${p.far}" opacity=".8"/>`
    +cvHaze(150)
    +`<path d="M146 260L272 62l58 68 48-32 62 122z" fill="${p.mid}" opacity=".93"/>`
    +cvRidge('M146 260L272 62l58 68 48-32 62 122','#fff',.22)
    /* 봉우리에 쌓인 눈 */
    +`<path d="M272 62l24 28q-24 10-45-3z" fill="${p.snowc}" opacity=".9"/>`
    +`<path d="M-10 260L78 138l68 58 66-32 92 96z" fill="${p.near}"/>`
    +cvRidge('M-10 260L78 138l68 58 66-32 92 96','#fff',.28)
    +cvBirds(300,52);
}
function sceneCity(p,h){
  const base=236;   /* 카드 띠(그림의 위쪽 3/4만 보임)에서도 건물 밑동이 보이도록 */
  /* 건물은 충분히 높게 — 카드의 납작한 띠에서는 그림의 중간만 보이므로
     낮은 건물만 세우면 스카이라인이 잘려 보이지 않습니다 */
  let back='';
  for(let i=0;i<9;i++){const w=36+((h>>>i)%3)*12, x=i*44-8, ht=118+((h>>>(i+2))%5)*22;
    back+=`<rect x="${x}" y="${base-ht}" width="${w}" height="${ht}" rx="3" fill="${p.bldg[0]}" opacity=".5"/>`;}
  let front='';
  for(let i=0;i<7;i++){const w=44+((h>>>(i+1))%3)*12, x=i*58-14, ht=112+((h>>>(i+3))%5)*28;
    front+=`<rect x="${x}" y="${base-ht}" width="${w}" height="${ht}" rx="3" fill="${p.bldg[1]}"/>`;
    /* 불 켜진 창 */
    for(let r=0;r<Math.floor((ht-16)/19);r++)for(let c=0;c<2;c++)
      if(((h>>>(i+r*2+c))&3)!==0) front+=`<rect x="${x+10+c*18}" y="${base-ht+13+r*19}" width="7" height="10" rx="1.5" fill="${p.sun}" opacity=".72"/>`;}
  return cvSky()+cvClouds(h)+cvSun(p,300+(h%3)*14,64+((h>>>3)%16),21+((h>>>7)%7))
    +cvHaze(96)+back+front
    /* 길바닥에 번지는 불빛 — 아래쪽이 비면 스카이라인이 공중에 뜬 것처럼 보입니다 */
    +`<rect y="236" width="400" height="24" fill="${p.bldg[1]}"/>`;
}
function sceneSnow(p,h){
  return cvSky()+cvClouds(h)+cvSun(p,286+(h%4)*14,72+((h>>>3)%16),21+((h>>>7)%7))
    +`<path d="M-10 208L92 96l70 66 62-40 190 86z" fill="${p.far}" opacity=".75"/>`
    +cvHaze(172)
    +`<path d="M-10 260q96 -56 202 -30t208 -18v48z" fill="${p.snowc}"/>`
    +cvRidge('M-10 260q96 -56 202 -30t208 -18','#fff',.5)
    /* 전나무 세 그루 */
    +[[58,236,2.0],[128,250,1.6],[196,242,1.15],[300,246,1.85],[352,236,1.3]].map(([x,y,s])=>
      `<g transform="translate(${x} ${y}) scale(${s})" fill="${p.near}">`
      +`<path d="M0 0l-16 0 16-32 16 32z"/><path d="M0 -17l-13 0 13-28 13 28z"/>`
      +`<rect x="-2.5" y="-2" width="5" height="11" rx="1.5" fill="#7A6350"/></g>`).join('')
    /* 눈송이 */
    +`<g fill="#fff" opacity=".72">`
    +[[40,54],[112,86],[188,42],[240,104],[348,132],[72,132],[268,36],[164,150],[330,64],[204,196]]
      .map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${2+((h>>>(x%7))%2)}"/>`).join('')+`</g>`;
}
function sceneForest(p,h){
  return cvSky()+cvClouds(h)+cvSun(p,74+(h%4)*18,64+((h>>>3)%16),20+((h>>>7)%8))
    +`<path d="M-10 260q84 -102 200 -66t210 -50v116z" fill="${p.far}" opacity=".8"/>`
    +cvRidge('M-10 260q84 -102 200 -66t210 -50','#fff',.2)
    /* 골짜기에 낀 안개 */
    +`<rect y="168" width="400" height="20" fill="#fff" opacity=".18"/>`
    +`<path d="M-10 260q94 -74 198 -34t212 -44v78z" fill="${p.mid}" opacity=".95"/>`
    +cvRidge('M-10 260q94 -74 198 -34t212 -44','#fff',.26)
    /* 앞줄 나무들 — 카드의 납작한 띠에도 들어오도록 언덕 위쪽에 세웁니다 */
    /* 뒷줄 나무 — 옅게, 작게 */
    +`<g fill="${p.mid}" opacity=".8">`
    +[0,1,2,3,4,5,6,7,8,9].map(i=>{const x=i*43+((h>>>i)%3)*12, y=224-((h>>>(i+1))%3)*8, s=1.5+((h>>>(i+2))%3)*.2;
      return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0l-15 0 15-32 15 32z"/><path d="M0 -17l-12 0 12-27 12 27z"/></g>`;}).join('')+`</g>`
    /* 앞줄 나무 — 크고 진하게. 이게 있어야 '숲'으로 보입니다 */
    +`<g fill="${p.near}">`
    +[0,1,2,3,4,5,6].map(i=>{const x=i*62+((h>>>i)%4)*14-10, y=258-((h>>>(i+1))%3)*6, s=2.2+((h>>>(i+2))%4)*.28;
      return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0l-17 0 17-36 17 36z"/><path d="M0 -19l-14 0 14-30 14 30z"/></g>`;}).join('')
    +`</g>`;
}
function sceneField(p,h){
  return cvSky()+cvClouds(h)+cvSun(p,288+(h%4)*16,72+((h>>>3)%16),22+((h>>>7)%8))
    +cvHaze(150)
    +`<path d="M-10 260q114 -120 208 -84t212 -62v146z" fill="${p.far}" opacity=".85"/>`
    +cvRidge('M-10 260q114 -120 208 -84t212 -62','#fff',.22)
    +`<path d="M-10 260q100 -92 196 -54t214 -58v112z" fill="${p.mid}" opacity=".95"/>`
    +cvRidge('M-10 260q100 -92 196 -54t214 -58','#fff',.26)
    +`<path d="M-10 260q124 -70 210 -40t210 -36v76z" fill="${p.near}"/>`
    +cvRidge('M-10 260q124 -70 210 -40t210 -36','#fff',.24)
    /* 언덕 위 외딴 나무 한 그루 */
    /* 언덕 위 외딴 나무 — 잎을 밑동보다 진하게 해야 '덩어리'가 아니라 '나무'로 보입니다 */
    +`<g transform="translate(${84+(h%4)*26} 196)"><rect x="-4" y="-4" width="8" height="34" rx="2.5" fill="#6B4A31"/>`
    +`<circle cx="0" cy="-28" r="24" fill="${p.near}"/><circle cx="-19" cy="-14" r="15" fill="${p.near}"/>`
    +`<circle cx="19" cy="-15" r="16" fill="${p.near}"/>`
    +`<circle cx="-7" cy="-35" r="14" fill="${p.mid}" opacity=".8"/>`
    +`<circle cx="11" cy="-26" r="11" fill="${p.mid}" opacity=".6"/></g>`
    +cvBirds(248,52);
}
/* ── 납작한 화풍의 표지 풍경 (2026-10-26) ──
   첫 여행·대표 명소·동행 초대 일러스트와 같은 화풍으로 표지를 통일합니다: 단색 덩어리, 테두리 없는 언덕,
   흰 구름 덩어리, 해는 원 하나, 그리고 여행가보젠의 서명인 '주황 점선 길 + 핀'이 모든 표지에 들어갑니다.
   계절 색(COVER_PAL)과 여행별 변주(h)는 그대로 씁니다. 되돌리려면 FLAT_COVERS=false. */
const FLAT_COVERS=true;
const BRAND_ROUTE='#C2540F';
function fCloud(x,y,s,o){return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o||.92}"><path d="M0 0h30a8 8 0 0 0-2-16a11 11 0 0 0-21 3a7 7 0 0 0-7 13z" fill="#fff"/></g>`;}
function fClouds(h){return fCloud(40+(h%5)*12,52+((h>>>2)%3)*8,1.3,.9)+fCloud(150+((h>>>4)%6)*10,30+((h>>>6)%3)*6,.9,.8)+fCloud(290+((h>>>8)%4)*9,70+((h>>>5)%3)*7,1.1,.85);}
function fSun(p,x,y,r){return `<circle cx="${x}" cy="${y}" r="${r+6}" fill="${p.sun}" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="${p.sun}"/><circle cx="${x-r*.3}" cy="${y-r*.3}" r="${(r*.28).toFixed(1)}" fill="#fff" opacity=".5"/>`;}
function fBirds(x,y){return `<g fill="none" stroke="#2F3D46" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"><path d="M${x} ${y}q5-5 10 0M${x+16} ${y-7}q4-4 8 0M${x+30} ${y+4}q4-4 8 0"/></g>`;}
function fPin(x,y,s){const k=s||1;return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-30c-10 0-16 7-16 16c0 12 16 26 16 26s16-14 16-26c0-9-6-16-16-16z" fill="${BRAND_ROUTE}" stroke="#fff" stroke-width="2.5"/><circle cy="-14" r="5.5" fill="#fff"/></g>`;}
function fRoute(d){return `<path d="${d}" fill="none" stroke="${BRAND_ROUTE}" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round" opacity=".95"/>`;}
function fSkyFlat(p){return `<rect width="400" height="260" fill="${p.sky[0]}"/><rect y="118" width="400" height="142" fill="${p.sky[1]}"/><rect y="146" width="400" height="114" fill="${p.sky[2]}" opacity=".7"/>`;}
function sceneSeaF(p,h){
  const sx=300+(h%3)*14, bx=120+((h>>>3)%5)*30;
  return fSkyFlat(p)+fClouds(h)+fSun(p,sx,70+((h>>>5)%3)*10,22)
    +`<path d="M-6 ${HZ}q50-34 96-6q22-12 44 6z" fill="${p.far}"/><path d="M236 ${HZ}q40-40 80-12q22-14 50 12z" fill="${p.mid}"/>`
    +`<rect y="${HZ}" width="400" height="${260-HZ}" fill="${p.water[1]}"/><rect y="${HZ}" width="400" height="22" fill="${p.water[0]}"/>`
    +`<g fill="#fff" opacity=".55"><rect x="${sx-22}" y="${HZ+30}" width="44" height="4" rx="2"/><rect x="${sx-14}" y="${HZ+44}" width="28" height="4" rx="2"/><rect x="${sx-8}" y="${HZ+58}" width="16" height="4" rx="2"/></g>`
    +`<g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"><path d="M40 ${HZ+48}q10-6 20 0M250 ${HZ+70}q10-6 20 0M120 ${HZ+86}q10-6 20 0"/></g>`
    /* 돛단배 */
    +`<g transform="translate(${bx} ${HZ+36})"><path d="M-18 0h40l-6 10h-28z" fill="${BRAND_ROUTE}"/><path d="M2-34v32h22z" fill="#fff"/><path d="M-2-34v32h-14z" fill="#fff" opacity=".8"/><rect x="0" y="-36" width="3" height="36" fill="#2F3D46"/></g>`
    +fRoute(`M30 236C110 212 170 216 ${bx} ${HZ+48}`)+fBirds(190,52)+fPin(282,HZ-8,.8);
}
function sceneMountF(p,h){
  const sx=72+(h%3)*20;
  return fSkyFlat(p)+fClouds(h)+fSun(p,sx,66+((h>>>5)%3)*8,22)
    +`<path d="M-10 230L70 120L130 180L190 90L260 170L320 110L410 220V260H-10Z" fill="${p.far}"/>`
    +`<path d="M-10 260L80 150L150 210L230 118L300 200L410 150V260Z" fill="${p.mid}"/>`
    +`<path d="M230 118L214 142q8 6 16 0q8 8 16 0L246 142Z" fill="${p.snowc}"/>`
    +`<path d="M-10 260L60 212L130 240L200 200L280 236L360 206L410 232V260Z" fill="${p.near}"/>`
    /* 산장 */
    +`<g transform="translate(${300+((h>>>3)%3)*14} 222)"><rect x="-13" y="-10" width="26" height="16" rx="2" fill="#fff"/><path d="M-17-9L0-24L17-9Z" fill="${BRAND_ROUTE}"/><rect x="-3" y="-3" width="6" height="9" fill="#2F3D46"/></g>`
    +fRoute(`M20 246C90 230 140 236 180 214S230 170 228 150`)+fBirds(300,70)+fPin(230,128,.75);
}
function sceneCityF(p,h){
  const b=p.bldg, sx=330+(h%3)*12, W=[[0,150,46],[52,120,40],[98,170,56],[160,110,34],[200,196,58],[264,140,44],[314,176,50],[370,126,40]];
  let s=fSkyFlat(p)+fClouds(h)+fSun(p,sx,64+((h>>>5)%3)*8,20);
  W.forEach(([x,hh,w],i)=>{const y=260-hh; s+=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${i%2?b[1]:b[0]}"/>`;
    for(let r=0;r<Math.floor((hh-24)/18);r++)for(let c=0;c<Math.floor((w-10)/14);c++){ if(((h>>>((r*3+c+i)%28))&1)===0)continue; s+=`<rect x="${x+8+c*14}" y="${y+12+r*18}" width="6" height="8" rx="1" fill="${p.sun}" opacity=".85"/>`; }});
  s+=`<rect x="226" y="40" width="4" height="26" fill="#2F3D46"/><circle cx="228" cy="38" r="4" fill="${BRAND_ROUTE}"/>`;
  s+=`<rect y="240" width="400" height="20" fill="${p.near}"/>`+fRoute(`M14 250C90 250 150 246 200 240S260 226 262 200`)+fBirds(60,60)+fPin(262,190,.75);
  return s;
}
function sceneSnowF(p,h){
  const sx=306+(h%3)*14;
  let s=fSkyFlat(p)+fClouds(h)+fSun(p,sx,70+((h>>>5)%3)*8,20)
    +`<path d="M-10 190L80 110L150 160L230 96L310 158L410 120V260H-10Z" fill="${p.far}"/>`
    +`<path d="M-10 260Q100 180 200 212T410 190V260Z" fill="${p.snowc}"/>`;
  const tree=(x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})"><rect x="-3" y="0" width="6" height="14" fill="#6B4A31"/><path d="M0-62L-22-30H-10L-26 0H26L10-30H22Z" fill="${c}"/></g>`;
  s+=tree(60,236,1,p.near)+tree(110,246,.8,p.mid)+tree(170,240,1.05,p.near)+tree(320,244,.9,p.mid)+tree(368,236,1.1,p.near);
  s+=`<g fill="#fff" opacity=".9">`+[0,1,2,3,4,5,6,7].map(i=>`<circle cx="${(i*53+((h>>>i)%40))%400}" cy="${30+((h>>>(i+2))%150)}" r="${2+(i%2)}"/>`).join('')+`</g>`;
  s+=`<g transform="translate(${236+((h>>>3)%3)*12} 232)"><path d="M-20 0L0-30L20 0Z" fill="${BRAND_ROUTE}"/><path d="M-6 0L0-10L6 0Z" fill="#2F3D46"/></g>`;
  s+=fRoute(`M20 250C80 236 140 244 200 236S236 220 240 208`)+fPin(242,198,.7);
  return s;
}
function sceneForestF(p,h){
  const sx=66+(h%3)*20;
  let s=fSkyFlat(p)+fClouds(h)+fSun(p,sx,62+((h>>>5)%3)*8,20);
  const row=(y,k,c,off)=>{let t='';for(let x=-20+off;x<440;x+=54)t+=`<path d="M${x} ${y}L${x+27} ${y-70*k}L${x+54} ${y}Z" fill="${c}"/>`;return t;};
  s+=row(200,1.1,p.far,(h%3)*10)+row(226,1.2,p.mid,20+((h>>>2)%3)*8)+row(260,1.25,p.near,((h>>>4)%3)*12);
  s+=`<rect y="248" width="400" height="12" fill="${p.near}"/>`;
  /* 텐트와 모닥불 */
  s+=`<g transform="translate(${250+((h>>>3)%3)*14} 250)"><path d="M-30 0L0-40L30 0Z" fill="${BRAND_ROUTE}"/><path d="M-9 0L0-14L9 0Z" fill="#2F3D46"/></g>`
    +`<g transform="translate(${190+((h>>>3)%3)*14} 250)"><path d="M-8 0q8-18 16 0z" fill="${p.sun}"/><rect x="-11" y="-2" width="22" height="3" rx="1.5" fill="#6B4A31"/></g>`;
  s+=fRoute(`M18 252C70 240 120 246 160 236S210 216 214 200`)+fBirds(300,58)+fPin(216,190,.7);
  return s;
}
function sceneFieldF(p,h){
  const sx=300+(h%3)*14, tx=84+(h%4)*26;
  return fSkyFlat(p)+fClouds(h)+fSun(p,sx,66+((h>>>5)%3)*8,22)
    +`<path d="M-10 260Q110 150 220 176T410 136V260Z" fill="${p.far}"/>`
    +`<path d="M-10 260Q120 190 230 206T410 184V260Z" fill="${p.mid}"/>`
    +`<path d="M-10 260Q130 222 240 236T410 224V260Z" fill="${p.near}"/>`
    /* 외딴 나무 — 일러스트 화풍의 둥근 수관 */
    +`<g transform="translate(${tx} 200)"><rect x="-4" y="-6" width="8" height="34" rx="2.5" fill="#6B4A31"/><circle cy="-26" r="24" fill="${p.near}"/><circle cx="-16" cy="-12" r="14" fill="${p.near}"/><circle cx="16" cy="-13" r="15" fill="${p.near}"/><circle cx="-6" cy="-32" r="12" fill="${p.mid}" opacity=".75"/></g>`
    /* 풍차 */
    +`<g transform="translate(${300+((h>>>3)%3)*16} 214)"><path d="M-8 20L-4-30H4L8 20Z" fill="#fff"/><g stroke="#2F3D46" stroke-width="3" stroke-linecap="round"><path d="M0-30L0-56M0-30L24-16M0-30L-24-16"/></g><circle cy="-30" r="4" fill="${BRAND_ROUTE}"/></g>`
    +fRoute(`M20 252C80 242 140 248 ${tx+30} 230S240 216 252 200`)+fBirds(200,64)+fPin(254,190,.7);
}
const SCENE_FN_FLAT={sea:sceneSeaF,mount:sceneMountF,city:sceneCityF,snow:sceneSnowF,forest:sceneForestF,field:sceneFieldF};

const SCENE_FN_SOFT={sea:sceneSea,mount:sceneMount,city:sceneCity,snow:sceneSnow,forest:sceneForest,field:sceneField};
const SCENE_FN=FLAT_COVERS?SCENE_FN_FLAT:SCENE_FN_SOFT;
/* ── 표지 사진 ──────────────────────────────────────────────
   covers/ 폴더의 실제 사진(Unsplash License — 상업 사용·수정 허용, 출처 표기 불필요)을
   풍경(바다·산·도시·설경·숲·들판)마다 3장씩 두고, 여행마다 다른 장을 고릅니다.
   ⚠ 사진 파일을 못 불러오는 경우(폴더를 안 올렸거나 오프라인)에는
      아래 코드로 그린 그림(SVG)이 자동으로 대신 보입니다 — CSS 배경을 두 겹으로 겹치기 때문. */
const COVER_PHOTO_N=3;
const COVER_PHOTO_DIR='covers/';
/* 2026-10-26: 표지·홈 카드는 사진(Unsplash, 풍경 종류별 3장)을 그대로 쓰고, 사진을 못 불러올 때 보이는 뒷그림만
   새 화풍(납작한 일러스트)으로 둡니다. 사용자 결정: "사진으로 되돌리되 뒷그림만 새 화풍". 그림만 쓰려면 false. */
const USE_PHOTO_COVERS=true;
function coverPhoto(scene,h){ return COVER_PHOTO_DIR+scene+((h>>>9)%COVER_PHOTO_N+1)+'.webp'; }
const _coverCache=new Map();
/* 여행 한 건의 표지 그림을 CSS background 값으로 돌려줍니다 */
/* opt.scenic=true 면 내 사진 표지가 있어도 풍경 사진을 씁니다.
   홈 맨 위 '다음 일정' 카드는 여행 카드와 구분되도록 늘 풍경 사진으로 둡니다(2026-09-12 요청). */
function coverArt(t,opt){
  if(!t)return "";
  const scenic=!!(opt&&opt.scenic);
  const own=(!scenic&&t.cover&&t.cover.u)?TravelCore.safeImage(t.cover.u):'';        /* 여행 사진으로 만든 표지 */
  const key=`${t.id}|${t.place}|${t.title}|${t.start}|${own?(t.cover.key||own.length):''}|${scenic?'s':''}`;
  if(_coverCache.has(key))return _coverCache.get(key);
  const p=COVER_PAL[coverSeason(t.start)], scene=coverScene(t), h=coverHash(key);
  const body=(SCENE_FN[scene]||SCENE_FN[SCENE_ART_ALIAS[scene]]||sceneSea)(p,h);
  const svgStr=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">`
    +`<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">`
    +`<stop offset="0" stop-color="${p.sky[0]}"/><stop offset=".54" stop-color="${p.sky[1]}"/><stop offset=".9" stop-color="${p.sky[2]}"/></linearGradient>`
    +`<linearGradient id="wtr" x1="0" y1="0" x2="0" y2="1">`
    +`<stop offset="0" stop-color="${p.water[0]}"/><stop offset="1" stop-color="${p.water[1]}"/></linearGradient>`
    /* 해 본체 — 원 하나에 색을 채우면 스티커처럼 납작합니다.
       가운데를 밝게, 가장자리를 본래 색으로 두어 '빛나는 덩어리'로 보이게 합니다. */
    +`<radialGradient id="sunb" cx=".42" cy=".34" r=".78">`
    +`<stop offset="0" stop-color="#FFFDF6" stop-opacity=".95"/>`
    +`<stop offset=".42" stop-color="${p.sun}"/>`
    +`<stop offset="1" stop-color="${p.sun}"/></radialGradient>`
    /* 해 둘레에 번지는 빛 */
    +`<radialGradient id="glow" cx=".5" cy=".5" r=".5">`
    +`<stop offset="0" stop-color="${p.sun}" stop-opacity=".42"/>`
    +`<stop offset=".5" stop-color="${p.sun}" stop-opacity=".13"/>`
    +`<stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient>`
    /* 위에서 드는 빛 — 그림이 납작해 보이지 않도록 위쪽만 살짝 밝힙니다 */
    +`<linearGradient id="lit" x1="0" y1="0" x2="0" y2="1">`
    +`<stop offset="0" stop-color="#fff" stop-opacity=".11"/>`
    +`<stop offset=".32" stop-color="#fff" stop-opacity=".025"/>`
    +`<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    /* 지평선 안개 */
    +`<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">`
    +`<stop offset="0" stop-color="#fff" stop-opacity="0"/>`
    +`<stop offset="1" stop-color="#fff" stop-opacity=".26"/></linearGradient>`
    /* 아래쪽 그늘 — 어떤 그림이 와도 그 위의 흰 글씨가 읽히도록 바닥을 눌러 줍니다 */
    +`<linearGradient id="vig" x1="0" y1="0" x2="0" y2="1">`
    +`<stop offset=".5" stop-color="#0D181F" stop-opacity="0"/>`
    +`<stop offset="1" stop-color="#0D181F" stop-opacity=".30"/></linearGradient>`
    /* 여행마다 색을 조금씩 돌립니다.
       같은 계절이면 팔레트가 같아서 여행이 여러 개일 때 표지가 다 비슷해 보였습니다.
       계절 느낌은 유지하면서 여행별로 구분되도록 색조를 ±24도 안에서 바꿉니다. */
    +`<filter id="tone" color-interpolation-filters="sRGB">`
    +`<feColorMatrix type="hueRotate" values="${(h%7-3)*9}"/>`
    +`<feColorMatrix type="saturate" values="${(1.04+((h>>>4)%5)*0.07).toFixed(2)}"/>`
    +`</filter></defs>`
    +`<g filter="url(#tone)">`+body+`</g>`
    +`<rect width="400" height="260" fill="url(#lit)"/>`
    +`<rect width="400" height="260" fill="url(#vig)"/></svg>`;
  /* 작은따옴표로 감쌉니다 — style="…" 안에 들어가므로 큰따옴표를 쓰면 속성이 끊깁니다.
     위치는 CSS(.tcv / .cover / .hero .bg)에서 정합니다 — 납작한 띠는 지평선 부근만 잘라 씁니다. */
  /* 앞 겹 = 사진(여행에서 찍은 사진이 있으면 그것, 없으면 풍경 사진), 뒷 겹 = 코드로 그린 그림(못 불러올 때) */
  const art=`url('data:image/svg+xml,${encodeURIComponent(svgStr)}')`;
  const css=own?`url('${own}'), ${art}`:(USE_PHOTO_COVERS?`url('${coverPhoto(scene,h)}'), ${art}`:art);
  _coverCache.set(key,css);
  return css;
}
/* ── 홈 맨 위 '다음 일정' 카드 전용 배경 ──────────────────────
   여행 카드의 표지(covers/)와는 완전히 다른 묶음(hero/)입니다. 장소 사진이 아니라
   '떠나고 싶어지는' 장면 — 떠나기 전엔 비행기 창·열기구, 여행 중에는 열린 길.
   여행마다 다른 장이 고정으로 배정되며, 파일을 못 불러오면 풍경 사진 → 그림 순으로 대신합니다. */
const HERO_SKY=['sky1','sky2','sky3','sky4','sky5'], HERO_ROAD=['road1','road2','road3'];
function heroArt(t){
  if(!t)return "";
  const st=(typeof tripSummary==='function')?tripSummary(t).state:'';
  const pool=(st==='now')?HERO_ROAD:HERO_SKY;
  const h=coverHash(`${t.id}|hero`);
  const pick=pool[h%pool.length];
  return (USE_PHOTO_COVERS?`url('hero/${pick}.webp'), `:'')+coverArt(t,{scenic:true});
}
/* 여행 데이터가 없는 화면(로그인·빈 홈)에서 쓸 대표 표지 — 늘 같은 바다 그림 */
function brandCover(){return coverArt({id:'gabojen',title:'',place:'바다',start:'2026-07-15'});}
/* 표지 그림은 코드로 그리므로, 고정 화면(로그인)에는 시작할 때 한 번 채워 둡니다 */
function paintStaticCovers(){
  const el=$('loginCover');
  if(el&&!el.dataset.painted){el.style.backgroundImage=brandCover();el.dataset.painted='1';}
  if(!window.__zoomReady){window.__zoomReady=1;setupZoomReset();setupKeyboardFix();}
}
/* 화면을 그리기 전이라도 키보드 대응은 미리 켜 둡니다 (로그인 화면이 첫 화면이므로) */
window.addEventListener('DOMContentLoaded',function(){
  if(!window.__zoomReady){window.__zoomReady=1;setupZoomReset();setupKeyboardFix();}
  lockAuthInputs(true);            // 로딩 중 키보드가 혼자 뜨지 않게
  guardAuthFocus();
  setTimeout(function(){lockAuthInputs(false);},9000);   // 어떤 경우에도 9초 뒤엔 풀어 줍니다
  startSplashAnim();
  /* 로그인 화면 표지는 [오늘] 화면을 그린 뒤에만 채워지고 있었습니다.
     처음 오시는 분은 로그인 화면부터 보는데 그때는 아직 안 그려져 회색으로 보였습니다. */
  paintStaticCovers();
});

let TRIPS=[];               // Firestore에서 실시간으로 받아오는 내 여행들
let ME={uid:null,name:"나",email:"",photo:"",verified:false};
let newPhoto=null;          // 프로필 편집 중 새로 고른 사진(임시)
let curTrip=null,curDay=0,curFilter="all",stack=[],authTab="login",viewAll=false,openRows={},openDays={};

const $=id=>document.getElementById(id);
const trip=id=>TRIPS.find(t=>t.id===id);
const svg=(id,cls="ic",style="")=>`<svg class="${cls}" style="${style}"><use href="#${id}"/></svg>`;
const esc=s=>(s==null?"":String(s)).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KDOW=["일","월","화","수","목","금","토"];
function dObj(ds,t){const[Y,M,D]=ds.split("-").map(Number);const[h,mi]=(t||"00:00").split(":").map(Number);return new Date(Y,M-1,D,h,mi);}
function mdLabel(ds){const[,M,D]=ds.split("-").map(Number);return M+"/"+D;}
function todayStr(){const n=new Date();const p=x=>String(x).padStart(2,'0');
  return n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate());}
function dowOf(ds){return KDOW[dObj(ds).getDay()];}
function daysBetween(a,b){return TravelCore.dateRange(a,b);}
function ddayOf(t){const n=new Date();const today=new Date(n.getFullYear(),n.getMonth(),n.getDate());
  const s=dObj(t.start),e=dObj(t.end);const diff=Math.ceil((s-today)/86400000);
  if(diff>0)return"D-"+diff; if(today<=e)return"여행중"; return"종료";}
function nextItem(t){const now=new Date();let best=null;(t.days||[]).forEach((d,di)=>(d.items||[]).forEach(it=>{const dt=dObj(d.date,it.time);if(dt>=now&&(!best||dt<best.dt))best={item:it,dayIdx:di,dt};}));return best;}
function relText(dt,now){let m=Math.round((dt-now)/60000);if(m<0)return"";if(m<60)return m+"분 후";
  const h=Math.floor(m/60);if(h<24)return h+"시간"+(m%60?" "+(m%60)+"분":"")+" 후";return Math.floor(h/24)+"일 후";}
function focusDayIdx(t){const now=new Date();let idx=0;(t.days||[]).forEach((d,i)=>{if(now>=dObj(d.date)&&now<=dObj(d.date,"23:59"))idx=i;});return idx;}
/* 예측 불가능한 임의 문자열.
   예전에는 Math.random() 을 썼는데, 이 함수는 '암호용'이 아니라서
   같은 브라우저에서 뽑은 값 몇 개를 알면 다음 값을 계산해 낼 수 있습니다.
   초대코드가 곧 여행 주소라서, 추측이 불가능한 방식으로 바꿉니다. */
function randId(n){
  const AB='abcdefghijkmnpqrstuvwxyz23456789';      // 헷갈리는 l,o,0,1 제외
  try{
    const a=new Uint8Array(n); crypto.getRandomValues(a);
    return Array.from(a,x=>AB[x%AB.length]).join('');
  }catch(e){
    let s=''; for(let i=0;i<n;i++)s+=AB[Math.floor(Math.random()*AB.length)];
    return s;
  }
}
function uid(){return randId(7);}          // 일정 등 내부 번호
function tripId(){return randId(20);}       // 여행 = 초대코드 (더 길게)
function initial(name){return (name||"?").trim().charAt(0)||"?";}

/* ---- 인증 화면 ---- */
let authBusy=false;
const IS_IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
function authMode(m){if(authBusy)return;authTab=m; $("signupConsent").hidden=m!=="signup"; if(m==='signup')signupTabAt=Date.now();
  $('tabLogin').classList.toggle('on',m==='login');$('tabSignup').classList.toggle('on',m==='signup');
  $('nameWrap').style.display=m==='signup'?'block':'none';
  $('authBtn').textContent=m==='signup'?'가입하고 시작하기':'로그인';$('authErr').innerHTML='';
  $('aPw').setAttribute('autocomplete',m==='signup'?'new-password':'current-password');
  /* 회원가입 탭에서는 '비밀번호를 잊으셨나요?'와 '회원가입 탭을 누르세요' 안내가 맞지 않습니다 */
  const rl=$('resetLink'); if(rl){rl.style.display=m==='signup'?'none':'';
    rl.textContent='비밀번호를 잊으셨나요?';rl.style.fontSize='';}
  $('faceHint').hidden=!IS_IOS||m==='signup';
  const nt=$('authNote'), keep=w=>IS_IOS?w+' 뒤 아이폰이 물으면 <b>암호 저장</b>을 눌러 주세요.':'계정에 로그인하면 함께 만든 여행을 이어서 볼 수 있어요.';
  if(nt)nt.innerHTML = (m==='signup')
    ? '가입하면 바로 여행을 만들거나 참여할 수 있어요.<br>'+keep('가입한')
    : '처음이시면 위 <b>회원가입</b> 탭을 눌러 계정을 만들어 주세요.<br>'+keep('로그인한');
}
function authError(msg){$('authErr').innerHTML=`<div class="err">${esc(msg)}</div>`;}
function fkey(e){return 'lf_'+(e||'').toLowerCase();}
function getFails(e){try{return parseInt(localStorage.getItem(fkey(e))||'0');}catch(x){return 0;}}
function setFails(e,n){try{localStorage.setItem(fkey(e),String(n));}catch(x){}}
function clearFails(e){try{localStorage.removeItem(fkey(e));}catch(x){}}
function lockPanel(){$('authErr').innerHTML='<div class="err">비밀번호를 5번 잘못 입력했습니다.<br>보안을 위해 로그인을 잠갔어요. 아래 <b>비밀번호 재설정 메일 보내기</b>를 눌러 이메일 인증으로 새 비밀번호를 설정해 주세요.</div>';$('authBtn').disabled=true;var rl=document.getElementById('resetLink');if(rl){rl.textContent='비밀번호 재설정 메일 보내기';rl.style.fontSize='14px';}}
function okPanel(m){$('authErr').innerHTML='<div class="err" style="background:rgba(63,138,74,.12);color:#2f6b38">'+m+'</div>';}
/* 가입만 하고 버리는 '일회용 메일' 주소는 막습니다.
   완벽한 차단은 아니지만(계속 새 도메인이 생깁니다), 손쉬운 대량 가입은 걸러집니다. */
const TEMP_MAIL=['mailinator.com','guerrillamail.com','guerrillamail.net','guerrillamail.org','guerrillamail.biz','guerrillamail.de','grr.la','sharklasers.com','guerrillamailblock.com',
  '10minutemail.com','10minutemail.net','10minutemail.org','10minemail.com','20minutemail.com','tempmail.com','temp-mail.org','temp-mail.io','tempmail.net','tempmail.dev','tempmailo.com','tempr.email','tmpmail.org','tmpmail.net','tmpeml.com','tmail.ws',
  'throwawaymail.com','throwam.com','yopmail.com','yopmail.fr','yopmail.net','cool.fr.nf','jetable.fr.nf','nospam.ze.tc','nomail.xl.cx','mega.zik.dj','speed.1s.fr','courriel.fr.nf','moncourrier.fr.nf','monemail.fr.nf','monmail.fr.nf',
  'trashmail.com','trashmail.net','trashmail.me','trashmail.io','trash-mail.com','trashmail.at','trash-mail.at','trashmail.de','kurzepost.de','objectmail.com','proxymail.eu','rcpt.at','wegwerfmail.de','wegwerfmail.net','wegwerfmail.org',
  'getnada.com','nada.email','maildrop.cc','dispostable.com','fakeinbox.com','mohmal.com','mohmal.in','mohmal.im','emailondeck.com','moakt.com','moakt.ws','moakt.cc','discard.email','discardmail.com','discardmail.de','spambog.com','spambog.de','spambog.ru',
  'mailnesia.com','inboxbear.com','1secmail.com','1secmail.org','1secmail.net','vpsmail.top','mailinator.net','mailinator.org','mailinator2.com','binkmail.com','bobmail.info','chammy.info','devnullmail.com','letthemeatspam.com','mailinater.com','notmailinator.com','reallymymail.com','reconmail.com','safetymail.info','sendspamhere.com','sogetthis.com','spamherelots.com','spamhereplease.com','suremail.info','thisisnotmyrealemail.com','tradermail.info','veryrealemail.com','zippymail.info',
  'mailcatch.com','mailexpire.com','mailforspam.com','mailfreeonline.com','mailmoat.com','mailnull.com','mailsac.com','mailtemp.info','mailtothis.com','mintemail.com','mytemp.email','mytrashmail.com','nowmymail.com','tempinbox.com','tempemail.net','temporaryemail.net','temporaryinbox.com','tempsky.com','fakemail.net','fakemailgenerator.com','emailtemporario.com.br','burnermail.io','burpcollaborator.net',
  'getairmail.com','mailhazard.com','harakirimail.com','spamgourmet.com','spamex.com','spam4.me','spamfree24.org','incognitomail.com','anonbox.net','anonymbox.com','mailme.lv','dropmail.me','10mail.org','emltmp.com','minuteinbox.com','tempail.com','crazymailing.com','mailtemp.net','luxusmail.org','tempmailaddress.com','mail-temporaire.fr','yomail.info','filzmail.com','mailzilla.com','mailzilla.org','pookmail.com','armyspy.com','cuvox.de','dayrep.com','einrot.com','fleckens.hu','gustr.com','jourrapide.com','rhyta.com','superrito.com','teleworm.us'];
function isTempMail(email){
  const d=String(email||'').split('@')[1];
  if(!d)return false;
  const dom=d.toLowerCase().trim();
  return TEMP_MAIL.some(x=>dom===x||dom.endsWith('.'+x));
}
/* ── 가입 어뷰징 방지 (2026-09-19) ──
   서버가 없는 앱이라 여기서 하는 것은 '손쉬운 대량 가입'을 막는 장치입니다.
   ① 일회용 메일 도메인 차단(위 목록·하위도메인 포함)  ② 별칭 주소(+태그) 차단 — 한 메일함으로 계정을 무한히 만드는 흔한 수법
   ③ 봇 함정 칸(aWebsite)  ④ 가입 탭을 연 뒤 3초 안의 제출 거부(봇은 즉시 제출)  ⑤ 한 기기에서 하루 N개 계정까지
   진짜 방어선은 Firebase 쪽입니다: 이메일 인증을 해야 사람을 초대하거나 모두에게 보이는 글을 올릴 수 있고(보안 규칙),
   Firebase 가 IP 당 가입 횟수를 제한합니다(콘솔 Authentication → 설정 → 가입 할당량에서 낮출 수 있음). */
let signupTabAt=0;
function emailShape(email){
  const s=String(email||'').trim().toLowerCase();
  if(!/^[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9.-]+\.[a-z]{2,}$/.test(s))return '이메일 주소 형식을 확인해 주세요.';
  if(/\+/.test(s.split('@')[0]))return '별칭 주소(+가 들어간 주소)로는 가입할 수 없어요. 기본 메일 주소를 입력해 주세요.';
  if(/\.\./.test(s))return '이메일 주소 형식을 확인해 주세요.';
  return '';
}
function signupLog(){try{const a=JSON.parse(localStorage.getItem('gbj_signups')||'[]');const cut=Date.now()-86400000;return Array.isArray(a)?a.filter(t=>t>cut):[];}catch(e){return [];}}
function noteSignup(){try{localStorage.setItem('gbj_signups',JSON.stringify(signupLog().concat(Date.now())));}catch(e){}}
function signupGuard(email){
  const bot=$('aWebsite'); if(bot&&bot.value)return '가입 요청을 처리할 수 없어요. 잠시 후 다시 시도해 주세요.';
  if(signupTabAt&&Date.now()-signupTabAt<3000)return '입력 내용을 한 번 더 확인한 뒤 가입해 주세요.';
  const shape=emailShape(email); if(shape)return shape;
  if(isTempMail(email))return '일회용 메일 주소로는 가입할 수 없어요. 평소 쓰시는 메일 주소를 입력해 주세요.';
  const max=(window.GABOJEN_RELEASE&&GABOJEN_RELEASE.signupsPerDevice)||3;
  if(signupLog().length>=max)return '이 기기에서는 오늘 더 이상 계정을 만들 수 없어요. 이미 만든 계정으로 로그인해 주세요.';
  return '';
}
/* 아이폰: 저장된 암호를 Face ID 로 불러오면 두 칸이 한꺼번에 채워집니다 → [로그인]을 또 누르지 않아도 바로 로그인합니다 (v12.10.0)
   컴퓨터 브라우저는 화면을 열자마자 스스로 채우기도 해서, 로그아웃하자마자 다시 로그인되지 않도록 아이폰·아이패드에서만 합니다 */
let autoAuthTimer=0;
function autoFilled(el){for(const s of [':autofill',':-webkit-autofill'])try{if(el.matches(s))return true;}catch(e){}return false;}
function onAuthFill(){
  if(!IS_IOS||authTab!=='login'||authBusy)return; clearTimeout(autoAuthTimer);
  autoAuthTimer=setTimeout(()=>{const e=$('aEmail'),p=$('aPw');if(authTab==='login'&&!authBusy&&!$('authBtn').disabled&&e.value&&p.value&&autoFilled(e)&&autoFilled(p))doAuth(true);},250);
}
/* 아이폰은 양식이 '실제로 제출'돼야 "암호를 저장하겠습니까?"를 묻습니다. 화면만 바뀌는 앱이라 묻지 않던 것 →
   로그인에 성공한 뒤 보이지 않는 빈 칸(about:blank)으로 한 번 제출합니다. 비밀번호는 인터넷으로 나가지 않습니다 */
function offerSavePassword(){
  if(IS_IOS)try{$('authForm').submit();}catch(e){}
  setTimeout(()=>{if(ME.uid)$('aPw').value='';},1500);
}
for(const id of ['aEmail','aPw'])$(id).addEventListener('input',onAuthFill);
async function doAuth(auto){
  if(authBusy)return;
  const mode=authTab;
  const email=$('aEmail').value.trim(),pw=$('aPw').value,name=($('aName').value||'').trim();
  if(!email||!pw){authError('이메일과 비밀번호를 입력해 주세요.');return;}
  if(authTab==='signup'&&(!name||name.length>100)){authError('이름은 1~100자로 입력해 주세요.');return;}
  if(authTab==='signup'){const why=signupGuard(email); if(why){authError(why);return;}}
  if(authTab==='signup'&&pw.length<8){
    authError('비밀번호를 8자 이상으로 만들어 주세요.');return;}
  if(!window.FB){authError('연결을 준비하고 있어요. 잠시 후 다시 시도해 주세요.');return;}
  if(authTab==='signup'&&(!$('agreeTerms').checked||!$('agreePrivacy').checked||!$('agreeAge').checked)){authError('가입에 필요한 필수 항목을 확인해 주세요.');return;}
  authBusy=true;
  $('authBtn').disabled=true;$('authBtn').textContent=mode==='signup'?'가입하는 중…':'로그인 중…';
  try{
    if(mode==='signup'){window.__signupName=name;await window.FB.signup(email,pw,name);noteSignup();}   /* 가입 직후에도 이메일 앞부분이 아니라 적은 이름으로 보이게 */
    else {await window.FB.login(email,pw);clearFails(email);}
    offerSavePassword();
  }catch(e){authError(auto&&/credential|wrong-password|user-not-found/.test(String(e&&e.code))?'저장된 암호가 맞지 않아요. 비밀번호를 직접 입력해 주세요.':window.FB.msg(e));}
  finally{authBusy=false;window.__signupName='';}
  $('authBtn').disabled=false;$('authBtn').textContent=(authTab==='signup'?'가입하고 시작하기':'로그인');
}
/* ---- 아바타(사진 또는 이니셜) ---- */
/* 예전에 저장된 흐린 아바타 색은 흰 이니셜이 잘 안 보였습니다.
   저장값을 고치지 않고, 화면에 그릴 때만 대비가 충분한 색으로 바꿔 줍니다. */
const AV_FIX={"#E2603B":"#C2540F","#C94B27":"#C2540F","#0E7C7B":"#0B6463","#7A5AF0":"#6242C6",
              "#D99A2B":"#9A6D1F","#2F7DB5":"#255F8C","#3F8A4A":"#2F6B37"};
function avatarColor(c){return AV_FIX[String(c||'').toUpperCase()]||(/^#[0-9a-f]{6}$/i.test(c||'')?c:AVCOL[0]);}
/* 2026-12-21 디자인 검수: 가족 6명이 '연 연 할 할 +2'로 보여 버그처럼 읽혔음 → 이름에서 고른 색 + 호칭 라벨(아빠·엄마·할머…) */
const KIN_LABEL=[['할아버지','할아'],['할머니','할머'],['아버지','아버'],['어머니','어머'],['외할아버지','외할'],['외할머니','외할'],['아빠','아빠'],['엄마','엄마'],['이모','이모'],['고모','고모'],['삼촌','삼촌'],['숙모','숙모'],['언니','언니'],['오빠','오빠'],['누나','누나'],['동생','동생'],['아들','아들'],['딸','딸']];
function avColorOf(m){ if(m&&!m.nm&&!m.name&&m.c)return avatarColor(m.c); const s=memberName(m)||''; let h=7; for(const ch of s)h=(h*31+ch.charCodeAt(0))>>>0; return AVCOL[h%AVCOL.length]; }
function avLabel(m,all){ const nm=(m&&(m.nm||m.name))||''; if(!nm)return (m&&m.n)||'?';
  for(const [k,l] of KIN_LABEL){ if(nm.endsWith(k))return l; }
  const first=nm.charAt(0); if(all&&all.some(x=>x!==m&&((x.nm||x.name||'').charAt(0)===first)))return nm.slice(0,2); return first; }
function avatarStyle(m){const u=TravelCore.safeImage(m&&m.photo);return u?`background-image:url('${u}')`:`background:${avColorOf(m)}`;}
/* 같은 여행 안에서는 순서대로 색을 배정해 겹치지 않게 (이름 해시는 두 사람이 같은 색이 될 수 있음) */
/* 명단·프로필의 색도 얼굴 줄과 같은 순서로 — 같은 사람이 화면마다 다른 색이던 것 수정 (2026-12-22) */
function memberStyle(m){const t=trip(curTrip),i=t?(t.members||[]).findIndex(x=>x.uid===m.uid):-1;return TravelCore.safeImage(m&&m.photo)||i<0?avatarStyle(m):`background:${AVCOL[i%AVCOL.length]}`;}
function avatarSpan(m,all){const l=avLabel(m,all);const i=all?all.indexOf(m):-1;const st=(m&&m.photo)?avatarStyle(m):(i>=0?`background:${AVCOL[i%AVCOL.length]}`:avatarStyle(m));return `<span class="${l.length>1?'two':''}" style="${st}" title="${esc(memberName(m))}">${m&&m.photo?'':esc(l)}</span>`;}
/* 예전에는 멤버를 '이름 첫 글자'만 저장해서, 초대코드로 들어온 사람이 누구인지 알 수 없었습니다.
   이제 전체 이름(nm)도 같이 저장하고, 없으면 첫 글자로라도 보여 줍니다. */
function memberName(m){return (m&&(m.nm||m.name))||(m&&m.n?m.n+'○○':'이름 미설정');}
function memberRec(){return {n:initial(ME.name),nm:ME.name,c:AVCOL[0],uid:ME.uid,photo:ME.photo||'',joinedAt:todayStr()};}
function memberCount(t){return ((t&&t.members)||[]).length;}
/* 아바타 줄 — 4명까지 얼굴, 넘으면 +N. 누르면 참여자 명단이 열립니다. */
function avatarRow(t,max){
  const ms=(t&&t.members)||[], n=max||4, rest=ms.length-n;
  return `<div class="avatars">${ms.slice(0,n).map(m=>avatarSpan(m,ms)).join('')}${
    rest>0?`<span class="more">+${rest}</span>`:''}</div>`;}

function setTheme(t){window.applyTheme(t,true);window.__theme=t;markTheme();toast(t==='light'?'밝은 화면으로 바꿨어요':(t==='dark'?'어두운 화면으로 바꿨어요':'휴대폰 설정을 따릅니다'));}
function markTheme(){var w=document.getElementById('themeTabs');if(!w)return;
  if(!window.__theme)window.__theme='light';
  var b=w.querySelectorAll('button'),k=['light','dark','auto'];
  for(var i=0;i<b.length;i++){const on=k[i]===(window.__theme||'auto');b[i].classList.toggle('on',on);b[i].setAttribute('aria-pressed',on);}}
/* 사진 보관소가 실제로 되는지 아주 작은 파일 하나로 시험해 봅니다.
   "올리는 중"에서 멈추던 문제를 사용자가 스스로 확인할 수 있게 만든 점검 도구입니다. */
async function runStorageDiag(){
  const t=trip(curTrip)||TRIPS[0];
  if(!t){toast('먼저 여행을 하나 만들어 주세요.');return;}
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px">
      <b style="font-size:16px">사진 보관소 점검</b>
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div id="stDiag">${aiBusy('아주 작은 시험 파일을 올려 보는 중… (최대 12초)')}</div>`);
  /* 1x1 점 하나짜리 그림 */
  const tiny='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsL'
    +'DBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAA'
    +'AAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
  const t0=Date.now();
  const up=await window.FB.uploadPhoto(t.id,tiny);
  const sec=((Date.now()-t0)/1000).toFixed(1);
  const st=window.FB.storageState();
  const box=$('stDiag'); if(!box)return;
  if(up){
    window.FB.deletePhoto(up.path);
    box.innerHTML=`<div class="hint"><div class="ht">${svg('i-check')}</div>
      <div class="hb"><b class="t">보관소를 쓸 수 있습니다</b>
      시험 파일을 ${sec}초 만에 올리고 지웠습니다.
      ${USE_PHOTO_STORAGE
        ? '앱이 이미 보관소를 쓰고 있어, 사진을 <b>수백 장</b> 넣을 수 있습니다.'
        : '다만 앱에서는 <b>아직 꺼 둔 상태</b>입니다. 켜려면 <b>index.html</b> 의 <b>USE_PHOTO_STORAGE=false</b> 를 <b>true</b> 로 바꿔 다시 올리면 됩니다.'}</div></div>`;
  }else if(!USE_PHOTO_STORAGE){
    box.innerHTML=`<div class="hint"><div class="ht">${svg('i-info')}</div>
      <div class="hb"><b class="t">지금은 보관소를 쓰지 않습니다</b>
      사진을 <b>여행 데이터 안에</b> 작게 넣어 저장하고 있습니다. 파이어베이스 콘솔에서 따로 할 일이 없는 대신,
      <b>여행 1건에 30장쯤</b>이 한계입니다. 얼마 안 남으면 화면에 미리 알려 드립니다.
      <div class="muted small" style="margin-top:8px">더 많이 넣으시려면 'firebase_사진보관소_설정.txt' 를 참고해 창고를 먼저 만드세요.</div></div></div>
      <button class="btn ghost sm" style="margin-top:10px" onclick="closeOv()">닫기</button>`;
  }else{
    const why=String(st.why||'');
    let 원인='보관소가 아직 켜져 있지 않은 것 같습니다.';
    if(/unauthorized|permission/i.test(why))원인='보관소는 켜졌는데 <b>규칙(Rules)</b>이 막고 있습니다. 안내문의 규칙을 붙여넣고 [게시]를 눌러 주세요.';
    else if(/시간 초과|retry|timeout/i.test(why))원인='보관소에 연결되지 않습니다. <b>Storage를 아직 만들지 않았을</b> 가능성이 큽니다.';
    else if(/app-check|401|403/i.test(why))원인='앱 인증(App Check)이 보관소를 막고 있습니다. Firebase 콘솔 → App Check 에서 <b>Storage</b>를 확인해 주세요.';
    else if(/bucket|not-found|404/i.test(why))원인='보관소(버킷)가 없습니다. Firebase 콘솔 → Storage → [시작하기]를 눌러 만들어 주세요.';
    box.innerHTML=`<div class="hint warn"><div class="ht">${svg('i-info')}</div>
      <div class="hb"><b class="t">보관소를 쓰지 못하고 있습니다</b>
      ${원인}<br><br>
      지금은 <b>예전 방식(사진을 여행 데이터에 넣기)</b>으로 저장되고 있어, 여행 1건에 <b>30장쯤</b>이 한계입니다.
      앱은 정상 작동합니다.
      <div class="muted small" style="margin-top:8px">기술 메시지: ${esc(why||'(없음)')} · ${sec}초</div></div></div>
      <button class="btn ghost sm" style="margin-top:10px" onclick="closeOv()">닫기</button>`;
  }
}

/* ============================================================================
   약관 · 개인정보 처리방침 · 회원 탈퇴
   ============================================================================ */
const POLICY_DATE='2026-08-24';
function openTerms(){
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:6px">
      <b style="font-size:16px">이용약관</b>
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="policy">
      <p class="pd">시행일 ${POLICY_DATE}</p>
      <h4>1. 이 앱은 무엇인가요</h4>
      <p>여행가보젠은 가족·친구와 여행 일정과 사진을 함께 보관하고 나누는 무료 서비스입니다.
        현재 요금을 받지 않으며, 광고도 넣지 않습니다.</p>
      <h4>2. 계정</h4>
      <p>이메일과 비밀번호로 가입합니다. 비밀번호는 Google Firebase 가 암호화해 보관하며
        저희도 볼 수 없습니다. 계정은 본인이 직접 관리해 주세요.</p>
      <h4>3. 올리신 내용</h4>
      <p>여행 일정·사진·글의 권리는 올리신 분에게 있습니다. 저희는 서비스를 보여 드리기 위한
        목적 외에 이를 쓰지 않으며, 광고나 학습 자료로 활용하지 않습니다.</p>
      <h4>4. 함께 보는 여행</h4>
      <p>초대코드를 알려 준 사람은 그 여행의 일정과 사진을 함께 봅니다.
        <b>초대코드는 신뢰하는 사람에게만</b> 알려 주세요.</p>
      <h4>5. 하시면 안 되는 일</h4>
      <p>다른 사람의 권리를 해치는 내용, 법에 어긋나는 내용을 올리실 수 없습니다.
        서비스를 자동화 수단으로 무리하게 사용하는 행위도 제한될 수 있습니다.</p>
      <h4>6. 서비스 중단·변경</h4>
      <p>개인이 무료로 운영하는 서비스라, 사정에 따라 기능이 바뀌거나 중단될 수 있습니다.
        중단하게 되면 앱 안에 미리 알리고, 데이터를 내려받을 수 있는 기간을 드립니다.</p>
      <h4>7. 책임의 한계</h4>
      <p>AI 가 만든 일정·보고서·장소 정보는 <b>사실과 다를 수 있습니다.</b>
        중요한 일정(항공·숙소·입장)은 반드시 원본 예약처에서 확인해 주세요.
        무료로 제공되는 서비스이므로, 이용으로 생긴 손해에 대해 법이 허용하는 범위에서 책임을 지지 않습니다.</p>
      <h4>8. 문의</h4>
      <p>앱 안 [내 계정] 화면의 연락처로 문의해 주세요.</p>
    </div>
    <button class="btn ghost sm" style="margin-top:12px" onclick="closeOv()">닫기</button>
      <p class="pd" style="margin-top:14px;opacity:.85">표지 사진: <b>Unsplash</b> (Unsplash License) · 아이콘: <b>Lucide</b> (ISC) · 움직임: <b>anime.js</b> (MIT)</p>
      <button class="btn ghost sm" style="margin-top:12px" onclick="openPrivacy()">${svg('i-file','ic')} 개인정보 처리방침 보기</button>`);
}
function openPrivacy(){
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:6px">
      <b style="font-size:16px">개인정보 처리방침</b>
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="policy">
      <p class="pd">시행일 ${POLICY_DATE}</p>
      <h4>1. 무엇을 모으나요</h4>
      <table class="ptbl">
        <tr><th>이메일</th><td>로그인에 씁니다</td></tr>
        <tr><th>이름</th><td>함께 여행하는 사람에게 누구인지 보여 주려고요</td></tr>
        <tr><th>프로필 사진</th><td>선택 사항입니다</td></tr>
        <tr><th>여행 일정·사진</th><td>직접 올리신 내용입니다</td></tr>
      </table>
      <h4>2. 어디에 보관하나요</h4>
      <p>Google Firebase(Firestore) 에 보관합니다. 서버는 Google 이 운영하며,
        저장 위치는 Google 의 정책을 따릅니다.</p>
      <h4>3. 누가 볼 수 있나요</h4>
      <p>여행에 <b>초대된 사람만</b> 그 여행의 일정과 사진을 봅니다.
        초대되지 않은 사람은 볼 수 없도록 서버 규칙으로 막혀 있습니다.</p>
      <h4>4. AI 에 보내는 것</h4>
      <p>일정 추천·보고서 작성을 누르셨을 때만, 그 기능에 필요한 내용
        (장소 이름, 날짜, 학생이 쓴 문장, 선택한 사진)이 Google Gemini 로 전송됩니다.
        <b>학생의 실명은 보내지 않습니다.</b> 누르지 않으면 아무것도 전송되지 않습니다.</p>
      <h4>5. 미성년자 정보</h4>
      <p>체험학습 신청서의 학교·학년·반·번호·학생 이름은
        <b>이 기기에만 저장</b>하며 서버로 보내지 않습니다.
        앱을 지우거나 아래 [기기에 저장된 정보 지우기]를 누르면 사라집니다.</p>
      <h4>6. 얼마나 보관하나요</h4>
      <p>탈퇴하실 때까지 보관하고, 탈퇴하면 지웁니다.</p>
      <h4>7. 본인의 권리</h4>
      <p>언제든 내용을 고치거나 지울 수 있고, [내 계정]에서 <b>탈퇴</b>하실 수 있습니다.
        탈퇴하면 만드신 여행과 사진이 함께 지워집니다.</p>
      <h4>8. 안전을 위해 하고 있는 것</h4>
      <p>비밀번호 암호화 보관, 서버 접근 규칙, 앱 인증(App Check), 전송 구간 암호화(HTTPS).</p>
    </div>
    <button class="btn ghost sm" style="margin-top:12px" onclick="clearLocalData()">${svg('i-trash','ic')} 기기에 저장된 정보 지우기</button>
    <button class="btn ghost sm" style="margin-top:8px" onclick="closeOv()">닫기</button>
      <button class="btn ghost sm" style="margin-top:12px" onclick="openTerms()">${svg('i-file','ic')} 이용약관 보기</button>`);
}
/* 이 기기에만 저장해 둔 것(학생 정보·본 안내·AI 결과)을 지웁니다 */
function clearLocalData(){
  let n=0;
  try{
    const keys=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
      if(k&&(k.indexOf('gbj_')===0||k.indexOf('lf_')===0))keys.push(k);}
    keys.forEach(k=>{localStorage.removeItem(k);n++;});
  }catch(e){}
  closeOv(); toast(n?`이 기기에 저장된 정보 ${n}건을 지웠어요.`:'지울 정보가 없어요.');
}
/* ── 회원 탈퇴 ── */
function openLeave(){
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:6px">
      <b style="font-size:16px">회원 탈퇴</b>
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="hint warn"><div class="ht">${svg('i-info')}</div>
      <div class="hb"><b class="t">되돌릴 수 없습니다</b>
        · 내가 만든 여행과 그 안의 <b>사진이 모두 지워집니다</b><br>
        · 다른 여행에서는 <b>내 계정으로 작성한 일정·의견·사진</b>을 삭제하고 참여를 종료합니다<br>· 작성자를 구분할 수 없는 옛 자료는 별도 확인이 필요할 수 있어요<br>
        · 계정이 지워져 같은 이메일로 다시 가입해도 예전 자료는 돌아오지 않습니다</div></div>
    <p class="muted small" style="margin:12px 2px 8px">확인을 위해 <b>비밀번호</b>를 넣어 주세요.</p>
    <input class="input" id="lvPw" type="password" placeholder="비밀번호" autocomplete="current-password">
    <p class="muted small" style="margin:2px 2px 10px">아래 칸에 <b>탈퇴합니다</b> 를 그대로 적어 주세요.</p>
    <input class="input" id="lvOk" placeholder="탈퇴합니다">
    <div id="lvErr"></div>
    <button class="btn" id="lvBtn" style="background:#B3202E" onclick="doLeave()">${svg('i-trash','ic')} 탈퇴하기</button>
    <button class="btn ghost sm" style="margin-top:8px" onclick="closeOv()">그만두기</button>`);
}
async function doLeave(){
  const pw=($('lvPw')||{}).value||'', ok=(($('lvOk')||{}).value||'').trim();
  const err=$('lvErr');
  const fail=m=>{ if(err)err.innerHTML=`<div class="err">${esc(m)}</div>`; };
  if(ok!=='탈퇴합니다'){ fail('확인 문구를 정확히 적어 주세요.'); return; }
  if(!pw){ fail('비밀번호를 넣어 주세요.'); return; }
  const btn=$('lvBtn'); if(btn){btn.disabled=true;btn.textContent='처리 중…';}
  try{
    await window.FB.reauth(pw);
  }catch(e){
    if(btn){btn.disabled=false;btn.innerHTML=svg('i-trash','ic')+' 탈퇴하기';}
    fail('비밀번호가 맞지 않습니다.'); return;
  }
  try{
    await window.FB.deleteAccount();
    try{ const keys=[];
      for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
        if(k&&k.indexOf('gbj_')===0)keys.push(k);}
      keys.forEach(k=>localStorage.removeItem(k)); }catch(e){}
    closeOv(); toast('탈퇴가 끝났습니다. 그동안 함께해 주셔서 고맙습니다.');
  }catch(e){
    if(btn){btn.disabled=false;btn.innerHTML=svg('i-trash','ic')+' 탈퇴하기';}
    fail('탈퇴하지 못했습니다: '+(window.FB.msg?window.FB.msg(e):(e&&e.message||e)));
  }
}

/* ============================================================================
   관리자 화면 (관리자에게만 보입니다)
   · 관리자 판정: Firestore 에 admins/{내uid} 문서가 있을 때만. 이 문서는 콘솔에서만 만들 수 있습니다.
   · 개인정보보호법에 맞춘 원칙
     ① 탈퇴한 회원의 개인정보는 남기지 않습니다. '언제 몇 명이 떠났는지'만 익명으로 셉니다.
     ② 가입 회원은 운영에 필요한 최소한만 봅니다(가입일·최근 접속일·여행 수).
        이메일은 화면에서 가려서 보여 줍니다.
     ③ 개인별 상세 행동(무엇을 눌렀는지 등)은 아예 모으지 않습니다.
   ============================================================================ */
function maskEmail(e,short){
  e=String(e||''); const i=e.indexOf('@'); if(i<1)return '(없음)';
  const id=e.slice(0,i), dom=e.slice(i);
  /* short: 폰처럼 좁은 화면에서는 별표를 3개로 줄여 도메인(@kakaocorp.com)이 잘리지 않게 (2026-10-22) */
  return (id.length<=2?id[0]+'*':id.slice(0,2)+'*'.repeat(Math.min(short?3:6,id.length-2)))+dom;
}
/* 가입일·접속일은 판에 따라 'YYYY-MM-DD' 글자, 숫자(밀리초), Firestore Timestamp 로 섞여 저장돼 있습니다.
   (예전 판 회원은 숫자 → 화면에 1787622835481 처럼 보이던 문제) → 전부 날짜 글자로 통일 */
function fmtDay(v){
  if(!v)return '';
  if(typeof v==='string')return v.slice(0,10);
  if(typeof v==='number')return new Date(v).toISOString().slice(0,10);
  if(v&&typeof v.seconds==='number')return new Date(v.seconds*1000).toISOString().slice(0,10);
  if(v&&typeof v.toDate==='function')return v.toDate().toISOString().slice(0,10);
  return '';
}
function daysAgo(v){
  const ymd=fmtDay(v); if(!ymd)return null;
  const d=Math.round((new Date(new Date().toISOString().slice(0,10))-new Date(ymd))/86400000);
  return isNaN(d)?null:d;
}
/* 운영 현황 → [회원 N명] 을 누르면 여는 두 번째 단계 */
function openAdminMembers(){
  const members=window.__admMembers||[];
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px">
      <b style="font-size:16px">${svg('i-users','ic')} 회원 ${members.length}명</b>
      <button class="ibtn" onclick="closeOv();openAdmin()" aria-label="뒤로">${svg('i-left','ic')}</button></div>
    <div class="admrow admhead" aria-hidden="true"><span class="em">이메일</span><span class="dt">가입일</span><span class="tp">여행</span><span class="sn">마지막 접속</span></div>
    <div class="admlist tall">${members.slice(0,200).map(m=>{
      const n=daysAgo(m.seen); const cls=n===null?'':(n<=7?'on':(n<=30?'mid':'off'));
      return `<div class="admrow">
        <span class="em" title="${esc(maskEmail(m.email))}">${esc(maskEmail(m.email,window.innerWidth<700))}</span>
        <span class="dt">${esc((window.innerWidth<700?String(fmtDay(m.joined)||'').replace(/^20(\d\d)-(\d\d)-(\d\d)$/,'$1.$2.$3'):fmtDay(m.joined))||'-')}</span>
        <span class="tp">${m.trips||0}개</span>
        <span class="sn ${cls}">${n===null?'-':(n===0?'오늘':n+'일 전')}</span></div>`;}).join('')
      ||'<p class="muted small" style="padding:10px 2px">아직 없습니다.</p>'}</div>
    <p class="muted small" style="margin:8px 2px 0">이메일은 앞 두 글자만 보입니다. 여행 수는 그 회원이 앱을 연 시점 기준이라, 한동안 안 들어온 회원은 예전 숫자일 수 있어요.</p>`);
}
function openAdminLeaves(){
  const {byMonth,avgUsed}=window.__admLeaves||{byMonth:{},avgUsed:null};
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px">
      <b style="font-size:16px">${svg('i-out','ic')} 탈퇴 통계 <span style="font-size:12px;color:var(--muted)">· 익명</span></b>
      <button class="ibtn" onclick="closeOv();openAdmin()" aria-label="뒤로">${svg('i-left','ic')}</button></div>
    <div class="admlist">${Object.keys(byMonth).sort().reverse().slice(0,12).map(m=>
      `<div class="admrow"><span class="em">${esc(m)}</span><span class="sn">${byMonth[m]}명</span></div>`).join('')
      ||'<p class="muted small" style="padding:10px 2px">아직 없습니다.</p>'}</div>
    ${avgUsed!==null?`<p class="muted small" style="margin:8px 2px 0">평균 <b>${avgUsed}일</b> 쓰고 떠났어요.</p>`:''}`);
}
async function openAdmin(){
  if(!IS_ADMIN){toast('관리자만 볼 수 있어요.');return;}
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px">
      <b style="font-size:16px">${svg('i-grid','ic')} 운영 현황</b>
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div id="admBody">${aiBusy('불러오는 중…')}</div>`);
  const adminUid=ME.uid,adminBox=$('admBody');
  let d;
  try{ d=await window.FB.adminStats(); }
  catch(e){ const b=$('admBody'); if(b)b.innerHTML=`<div class="err">불러오지 못했습니다: ${esc((e&&e.code)||e)}</div>`; return; }
  if(!IS_ADMIN||ME.uid!==adminUid||!sheetIsCurrent(adminBox))return;
  /* 2026-09-19: 앱에서 세던 누적 수치(가입·여행·사진·AI 호출)는 보안 규칙이 stats 쓰기를 막아 더 이상 쌓이지 않습니다.
     관리자가 실제로 읽을 수 있는 자료(회원 목록·탈퇴 기록)에서 바로 셉니다. 여행·사진·AI 호출 수는 Firebase 콘솔에서 확인합니다. */
  const out=(d.leaves||[]).length;
  const active30=(d.members||[]).filter(m=>{const n=daysAgo(m.seen); return n!==null&&n<=30;}).length;
  const active7 =(d.members||[]).filter(m=>{const n=daysAgo(m.seen); return n!==null&&n<=7;}).length;
  /* 탈퇴 통계 — 월별로 묶습니다 */
  const byMonth={};
  (d.leaves||[]).forEach(x=>{const m=String(x.date||'').slice(0,7); if(m)byMonth[m]=(byMonth[m]||0)+1;});
  const avgUsed=(function(){
    const v=(d.leaves||[]).map(x=>x.daysUsed).filter(x=>typeof x==='number');
    return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null;})();
  const box=$('admBody'); if(!box)return;
  const members=d.members||[]; const total=members.length;
  const rate=total?active7/total:0;
  window.__admMembers=members;                    /* 회원 목록 팝업(두 번째 단계)이 씁니다 */
  box.innerHTML=`
    <div class="card statrow" style="margin:0 0 10px">
      <div class="stat"><span class="sic">${svg('i-users')}</span><b id="admTotal">${total}</b><em>조회된 회원</em></div>
      <span class="sdiv"></span>
      <div class="stat">${dialSvg(rate,'i-heart')}<b id="admA7">${active7}</b><em>최근 7일 접속</em></div>
    </div>
    <div class="admgrid six">
      <div><b>${active30}</b><span>30일 접속</span></div>
      <div><b>${out}</b><span>탈퇴 (익명)</span></div>
      <div><b>${total-active30}</b><span>30일 넘게 미접속</span></div>
    </div>
    <p class="muted small" style="margin:8px 2px 0;line-height:1.55">회원 목록은 최대 200명까지 조회합니다. 여행·사진 수와 AI 호출량, 요금은 Firebase·Google Cloud 콘솔에서 확인해 주세요.</p>

    <div class="menu" style="margin-top:14px">
      ${d.membersErr
        ?`<div class="err" style="margin:0">회원 목록을 볼 권한이 없습니다 (${esc(d.membersErr)}). 보안 규칙에 관리자 조회 권한을 넣어 주세요.</div>`
        :menuRow('i-users',`회원 ${total}명`,'가입일 · 여행 수 · 마지막 접속','openAdminMembers()')}
      ${d.leavesErr?'':menuRow('i-out',`탈퇴 통계`, (Object.keys(byMonth).length?`최근 ${Object.keys(byMonth).length}개월 · 익명`:'아직 없음'),'openAdminLeaves()')}
      ${menuRow('i-check','추천 검수','회원이 올린 다녀온 곳 · 신고 처리','closeOv();openAdminRecs()')}
      ${menuRow('i-star','이달의 추천 관리','운영자가 고른 곳 · 여행 추천 맨 위에 표시','closeOv();openAdminPicks()')}
    </div>

    <div class="hint" style="margin-top:14px"><div class="ht">${svg('i-info')}</div>
      <div class="hb"><span class="t">여기에 없는 것</span>
        탈퇴한 분의 이메일·이름·기록은 남기지 않습니다. 개인정보보호법에 따라 탈퇴 즉시 파기하고,
        언제 몇 명이 떠났는지만 익명으로 셉니다.<br>
        누가 무엇을 눌렀는지 같은 개인별 행동 기록도 모으지 않습니다.</div></div>`;
  window.__admLeaves={byMonth,avgUsed};
  if(typeof axRing==='function')axRing(box);
  if(typeof axCountUp==='function'){axCountUp($('admTotal'),total,{delay:80,duration:800});axCountUp($('admA7'),active7,{delay:180,duration:800});}
}
/* 저장 진단 — 최근 저장 실패 기록과 연결 상태 (2026-10-19) */
async function openSaveLog(){
  const log=window.__saveLog||[];
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px"><b style="font-size:16px">${svg('i-info','ic')} 저장 진단</b><button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="admlist" style="text-align:left"><div class="admrow"><span style="flex:1">실시간 연결</span><span class="muted small">${lastTripsAt?Math.round((Date.now()-lastTripsAt)/1000)+'초 전 갱신':'아직 없음'}</span></div>
      <div class="admrow"><span style="flex:1">인터넷</span><span class="muted small">${navigator.onLine?'연결됨':'끊김'}</span></div>
      <div class="admrow"><span style="flex:1">앱 인증(App Check)</span><span class="muted small" id="slAppCheck">확인 중…</span></div>
      <div class="admrow"><span style="flex:1">저장 대기·실패</span><span class="muted small">${(typeof releaseState!=='undefined'&&releaseState)?releaseState.pending+'건 진행 · '+releaseState.failed.size+'건 실패':'-'}</span></div></div>
    <div class="eyebrow" style="margin-top:12px">최근 저장 오류 ${log.length}건</div>
    <div class="admlist" style="text-align:left">${log.map(x=>`<div class="admrow" style="flex-direction:column;align-items:flex-start;gap:2px"><span class="muted small">${esc(x.at)} · ${esc(x.stage)}${x.tripId?' · '+esc(x.tripId):''}</span><b style="font-size:13px">${esc(x.code||'(코드 없음)')}</b><span class="small" style="overflow-wrap:anywhere">${esc(x.msg)}</span></div>`).join('')||'<p class="muted small" style="padding:8px 2px">이번 접속에서 저장 오류가 없었어요.</p>'}</div>
    <button class="btn ghost sm" style="margin-top:12px" onclick="copyCode(JSON.stringify({ver:APP_VERSION,online:navigator.onLine,log:(window.__saveLog||[]).slice(0,10)}))">${svg('i-copy','ic')} 진단 내용 복사</button>
    <p class="muted small" style="margin:10px 2px 0">일정이 저장되지 않을 때 이 화면을 캡처하거나 복사해 보내 주세요. 비밀번호·개인정보는 들어 있지 않아요.</p>`);
  try{ const r=window.FB&&window.FB.checkAppCheck?await window.FB.checkAppCheck():{ok:false,msg:'확인 불가'}; const el=$('slAppCheck'); if(el)el.textContent=r.ok?'정상':('실패 · '+r.msg); }catch(e){ const el=$('slAppCheck'); if(el)el.textContent='확인 실패'; }
}
/* 내 UID — 관리자 등록(Firestore admins) 에 필요합니다.
   내 것을 나에게만 보여 주는 것이라 개인정보 문제는 없습니다. */
function uidRow(){
  const uid=ME.uid||'';
  if(!uid)return '';
  const why=window.__adminWhy;
  const note = (why==='denied')
    ? `<div class="muted small" style="margin-top:6px;line-height:1.55">
         관리자 확인을 못 했어요. <b>보안 규칙(4판)</b>을 아직 올리지 않으셨을 수 있습니다.</div>`
    : '';
  return `<div class="eyebrow" style="margin-top:4px">내 UID</div>
    <div class="uidrow">
      <code id="myUid">${esc(uid)}</code>
      <button class="btn ghost sm" style="width:auto;flex-shrink:0" onclick="copyUid()">${svg('i-copy','ic')} 복사</button>
    </div>${note}
    <div style="height:14px"></div>`;
}
function copyUid(){
  const t=(ME.uid||'');
  const done=function(){ toast('UID를 복사했어요'); };
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(done,fallback); }
    else fallback();
  }catch(e){ fallback(); }
  function fallback(){
    /* 복사가 막힌 환경(구형 브라우저·권한 거부)에서는 글자를 선택해 드립니다 */
    try{
      const el=document.getElementById('myUid'); if(!el)return;
      const r=document.createRange(); r.selectNodeContents(el);
      const sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      toast('길게 눌러 복사해 주세요');
    }catch(e2){ toast('복사가 안 되면 길게 눌러 주세요'); }
  }
}
/* 2026-12-22 「여행만 앞으로」: 여행에 관한 셋만 판 위에 그림과 함께, 나머지는 같은 높이의 한 줄. 모양은 road.css 의 .acct */
function acStop(icon,label,sub,onclick){return `<button class="ac-stop" onclick="${onclick}"><span class="ac-mk">${svg(icon)}</span><span class="ac-tx"><b>${esc(label)}</b><em>${esc(sub)}</em></span>${svg('i-right','ic ac-ch')}</button>`;}
function acRow(label,note,onclick){return `<button class="ac-row" onclick="${onclick}"><span>${esc(label)}</span>${note?`<em>${esc(note)}</em>`:''}${svg('i-right','ic ac-ch')}</button>`;}
function openAccount(){
  const v=ME.verified;
  openSheet(`<div class="grab"></div><h3>내 계정</h3><div class="acct">
  <div class="ac-me">
    <div class="ac-av" style="${avatarStyle({photo:ME.photo,c:AVCOL[0]})}">${ME.photo?'':esc(initial(ME.name))}</div>
    <div class="ac-who"><b>${esc(ME.name)}</b><span>${esc(ME.email)}</span><span class="${v?'ok':'no'}">${v?svg('i-check')+'이메일 인증 완료':svg('i-info')+'이메일 미인증'}</span></div>
    <button class="ac-pill s" onclick="openProfile()">프로필 수정</button>${v?'':`<button class="ac-pill s wide" onclick="needVerify()">메일 인증하기</button>`}
  </div>${v?'':'<p class="muted small" style="margin:8px 2px 0">인증해 두면 주소에 오타가 없는지 확인돼서, 비밀번호를 잊어도 메일로 찾을 수 있어요.</p>'}
  <section class="ac-panel"><h4>여행</h4>
    ${acStop('i-key','초대코드로 여행 참여','받은 코드를 입력해요','joinPrompt()')}
    ${acStop('i-compass','내 추천 관리','여행 추천 탭에 올린 다녀온 곳','openMyRecs()')}
    ${acStop('i-save','내 여행 데이터 내려받기','일정을 파일로, 사진은 빼고','exportMyTrips()')}
  </section>
  <section><h4>설정</h4>
    <div class="ac-row"><span>화면 테마</span><div class="ac-seg" id="themeTabs" role="group" aria-label="화면 테마">
      <button onclick="setTheme('light')">밝게</button><button onclick="setTheme('dark')">어둡게</button><button onclick="setTheme('auto')">자동</button></div></div>
    ${acRow('비밀번호 변경','메일로 링크 받기','changePw()')}
  </section>
  <section><h4>도움말</h4>
    ${acRow('사용법 다시 보기','','closeOv();openIntro()')}
    ${acRow('문의 · 신고','','openSupport()')}
    ${acRow('저장 진단','저장이 안 될 때','openSaveLog()')}
  </section>
  <div id="adminSlot">${IS_ADMIN?adminMenuHtml():''}</div>
  <button class="ac-pill out" onclick="window.FB.logout()">${svg('i-out')}로그아웃</button>
  <div class="ac-end"><button onclick="openTerms()">이용약관</button><button onclick="openPrivacy()">개인정보 처리방침</button><button class="q" onclick="closeOv();openLeave()">회원 탈퇴</button><span>${APP_VERSION.split(' ')[0]}</span></div></div>`);
  setTimeout(markTheme,0);
  refreshAdminSlot();}

/* 관리자 확인은 로그인 직후 서버에 물어봐서 정해집니다.
   답이 늦게 오면 시트를 열었을 때 버튼이 없을 수 있어, 열 때 한 번 더 확인해 채워 넣습니다. */
function adminMenuHtml(){
  return `<section><h4>운영 <i>관리자만 보입니다</i></h4>${acRow('운영 현황','회원, 사용량, 탈퇴','closeOv();openAdmin()')}${acRow('사진 보관소 점검','','runStorageDiag()')}</section>`;
}
/* 목록 한 줄 — 아이콘 · 이름 · (설명) · › */
function menuRow(icon,label,sub,onclick){
  return `<button class="mrow" onclick="${onclick}">${svg(icon)}<span class="mtx"><b>${esc(label)}</b>${sub?`<em>${esc(sub)}</em>`:''}</span>${svg('i-right','mch')}</button>`;
}
function refreshAdminSlot(){
  if(IS_ADMIN||!window.FB||!window.FB.isAdmin)return;
  const uid=ME.uid;
  window.FB.isAdmin().then(function(v){
    if(!v||!uid||ME.uid!==uid)return;
    IS_ADMIN=true;
    document.querySelectorAll('.ai-quota').forEach(el=>el.outerHTML=aiQuotaNote());
    const slot=document.getElementById('adminSlot');
    if(slot)slot.innerHTML=adminMenuHtml();
  }).catch(function(){});
}

/* ---- 프로필 수정 (이름 + 사진) ---- */
function openProfile(){newPhoto=null;
  openSheet(`<div class="grab"></div><h3>프로필 수정</h3>
  <div class="center">
    <label for="pfFile" style="cursor:pointer;display:inline-block">
      <div class="prof" id="pfPrev" style="${avatarStyle({photo:ME.photo,c:AVCOL[0]})}">${ME.photo?'':esc(initial(ME.name))}
        <span class="cam">${svg('i-camera','ic')}</span></div></label>
    <input type="file" id="pfFile" accept="image/*" style="display:none" onchange="pickPhoto(event)">
    <div class="muted small" style="margin-bottom:14px">사진을 눌러 변경 (자동으로 작게 저장돼요)</div>
  </div>
  <label class="fld">이름</label><input class="input" id="pfName" value="${esc(ME.name)}" placeholder="이름">
  ${ME.photo?`<button class="btn ghost sm" onclick="removePhoto()">${svg('i-trash','ic')} 사진 삭제</button><div style="height:10px"></div>`:''}
  <button class="btn brand" id="pfBtn" onclick="saveProfile()">${svg('i-check','ic')} 저장</button>`);}
function pickPhoto(ev){const f=ev.target.files&&ev.target.files[0];if(!f)return;
  if(f.size>8*1024*1024){toast('8MB 이하 사진을 선택해 주세요.');return;}
  const r=new FileReader();
  r.onload=e=>{const img=new Image();
    img.onload=()=>{ // 정사각형으로 잘라 160px로 축소 (용량 절약)
      const s=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=160;
      c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,160,160);
      const p=$('pfPrev');if(!p||!ev.target.isConnected)return;
      newPhoto=c.toDataURL('image/jpeg',0.82);
      p.style.backgroundImage=`url('${newPhoto}')`;p.style.background=`url('${newPhoto}') center/cover`;
      p.innerHTML=`<span class="cam">${svg('i-camera','ic')}</span>`;};
    img.src=e.target.result;};
  r.readAsDataURL(f);}
function removePhoto(){newPhoto="";const p=$('pfPrev');if(p){p.style.background=AVCOL[0];p.style.backgroundImage='none';
  p.innerHTML=esc(initial($('pfName').value||ME.name))+`<span class="cam">${svg('i-camera','ic')}</span>`;}toast('저장을 누르면 반영됩니다');}
async function saveProfile(){
  const name=($('pfName').value||'').trim();if(!name||name.length>100){toast('이름은 1~100자로 입력해 주세요.');return;}
  const button=$('pfBtn'),profileUid=ME.uid;
  button.disabled=true;
  const photo=(newPhoto===null)?ME.photo:newPhoto;
  try{
    await window.FB.updateMyProfile(name,photo);
    if(ME.uid!==profileUid)return;
    ME.name=name;ME.photo=photo;
    // 내가 속한 여행들의 멤버 정보(이름/사진)도 함께 갱신
    for(const t of TRIPS){if(ME.uid!==profileUid)return;let ch=false;
      (t.members||[]).forEach(m=>{if(m.uid===ME.uid){m.n=initial(name);m.nm=name;m.photo=photo||"";ch=true;}});
      if(ch)await window.FB.saveTrip(t);}
    if(ME.uid!==profileUid)return;
    if(sheetIsCurrent(button))closeOv();toast('프로필을 저장했어요');rerender();
  }catch(e){if(ME.uid===profileUid)toast('프로필 정보를 모두 저장하지 못했어요. 연결을 확인한 뒤 다시 저장해 주세요.');}
  finally{if(button.isConnected)button.disabled=false;}
}
async function changePw(){try{await window.FB.resetPw(ME.email);toast('비밀번호 변경 메일을 보냈어요.');closeOv();}
  catch(e){toast('발송 실패: 잠시 후 다시 시도해 주세요.');}}
async function doReset(){const email=$('aEmail').value.trim();
  if(!email){authError('먼저 이메일을 입력한 뒤 눌러주세요.');return;}
  try{await window.FB.resetPw(email);clearFails(email);$('authBtn').disabled=false;okPanel('가입된 주소라면 재설정 메일이 갑니다. 메일함과 스팸함에서 링크를 눌러 새 비밀번호를 정해 주세요.<br><br><b>10분이 지나도 안 오면</b> 가입할 때 쓴 주소가 맞는지 확인해 주세요. 그래도 안 오면 다른 이메일로 새로 가입한 뒤 초대 링크를 다시 받아 주세요. 함께하던 여행을 이어서 볼 수 있어요.');}
  catch(e){authError(window.FB.msg(e));}}
function joinPrompt(){openSheet(`<div class="grab"></div><h3>초대코드로 참여</h3>
  <p class="muted small" style="margin:0 0 12px">함께 가는 사람이 알려준 <b>초대코드</b>를 입력하면 그 여행에 참여합니다.</p>
  <input class="input" id="jCode" placeholder="예: a1b2c3d">
  <button class="btn brand" onclick="doJoin()">${svg('i-check','ic')} 참여하기</button>`);}
async function doJoin(){
  const code=($('jCode').value||'').trim();if(!code){toast('코드를 입력해 주세요.');return;}
  try{await window.FB.joinTrip(code);closeOv();toast('여행에 참여했어요!');
    /* 참여만 하고 제자리에 있으면 뭐가 됐는지 알 수 없으므로 [내 여행] 목록으로 데려다 줍니다.
       (참여한 여행이 목록에 들어오는 데 잠깐 걸려 조금 기다렸다 이동합니다) */
    setTimeout(()=>switchTab('trips'),300);}
  catch(e){toast('참여 실패: 코드를 확인해 주세요.');}}

/* ---- 화면 전환 ---- */
function show(id,{title,kicker,back=false,nav=true,push=true}={}){
  /* 화면이 바뀌면 열려 있던 시트·팝업은 반드시 닫습니다.
     (예: [내 계정]에서 로그아웃하면 로그인 화면 위에 계정 시트가 남아 있던 문제) */
  closeOv();
  document.querySelector('.phone').dataset.screen=id;
  const prev=document.querySelector('.screen.active');
  if(push){if(prev)stack.push(prev.id);}
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $(id).classList.add('active');$(id).scrollTop=0;
  /* 앞으로 가면(push) 오른쪽에서, 뒤로 가면(back) 왼쪽에서 들어옵니다.
     탭끼리 옮길 때(push=false·back=false)는 방향 없이 살짝 떠오릅니다. */
  if(typeof axScreenIn==='function'&&prev&&prev.id!==id)axScreenIn($(id), push?1:(back?-1:0));
  const isLogin=id==='login';
  $('topbar').classList.toggle('hidden',isLogin);
  $('nav').classList.toggle('hidden',isLogin||!nav);
  $('backBtn').style.display=back?'flex':'none';
  $('moreBtn').style.display=(id==='detail'||id==='album')?'flex':'none';   // 여행 메뉴는 상세·여행책에서
  $('acctBtn').style.display=(id==='detail')?'none':'flex';
  if(!isLogin){$('ptitle').textContent=title||'여행가보젠';$('kicker').textContent=kicker||'';}
  /* 상세 화면의 '여행지 · 날짜' 줄을 누르면 바로 고칠 수 있게 (2026-09-16) */
  const k=$('kicker'); if(k){ const ed=id==='detail'&&trip(curTrip)&&trip(curTrip).owner===ME.uid;
    k.classList.toggle('tap',!!ed); k.onclick=ed?openEditTrip:null; k.title=ed?'여행 정보 고치기':''; }
  const tabFor={today:'today',trips:'trips',history:'history',go:'go',detail:'trips',paste:'trips',report:'trips',apply:'trips'}[id];
  document.querySelectorAll('.nav button').forEach(b=>(b.classList.toggle('on',b.dataset.tab===tabFor), b.setAttribute('aria-current',b.dataset.tab===tabFor?'page':'false')));
  moveNavInd();                 // 아래 메뉴바의 핀을 선택된 칸으로 옮깁니다
  watchScreenScroll($(id));     // 이 화면을 내리면 제목줄이 떠오르게
}

/* ── 아래 메뉴바의 핀 (2026-12-22) ── 길 위의 핀이 지금 화면의 자리로 옮겨 갑니다.
   자리를 재지 않고 몇 번째 칸인지만 넘기므로(CSS 가 옮김) 화면이 가려졌다 돌아와도 어긋나지 않습니다. */
function moveNavInd(){
  const way=$('navWay'); if(!way)return;
  const cells=[...way.querySelectorAll('button')], n=cells.findIndex(b=>b.classList.contains('on'));
  way.classList.toggle('nopin',n<0);
  if(n>=0)way.style.setProperty('--n',n);
}

function watchScreenScroll(el){
  if(!el)return;
  const bar=$('topbar');
  const upd=function(){ if(bar)bar.classList.toggle('stuck', el.scrollTop>4); };
  if(!el.dataset.scrollWatch){
    el.dataset.scrollWatch='1';
    el.addEventListener('scroll',upd,{passive:true});
  }
  upd();
}
function goBack(){const p=stack.pop();if(p)routeTo(p,{push:false});else switchTab('today');}
function switchTab(id){stack=[];routeTo(id,{push:false});}
function routeTo(id,opt={}){
  if(id==='today'){renderToday();
    /* 제목줄은 '진행 중·예정' 여행일 때만 그 여행 이름 — 끝난 여행이 curTrip 에 남아 있어도 '오늘의 여행'으로 표시하지 않음 (2026-09-19) */
    const home=trip(curTrip), live=home&&home.status!=='done'&&ddayOf(home)!=='종료';
    show('today',{kicker:live?'오늘의 여행':'',title:live?home.title:'여행가보젠',...opt});}
  else if(id==='trips'){renderTrips();show('trips',{title:'내 여행',...opt});}
  else if(id==='history'){renderHistory();show('history',{title:'추억',...opt});}
  else if(id==='go'){renderGo();show('go',{title:'여행 추천',...opt});}
  else if(id==='detail'){if(!trip(curTrip)){switchTab('trips');return;}renderDetail();show('detail',{kicker:trip(curTrip).place+' · '+mdLabel(trip(curTrip).start)+'–'+mdLabel(trip(curTrip).end),title:trip(curTrip).title,back:true,...opt});}
  else if(id==='paste'){renderPaste();show('paste',{title:'문자·투어 붙여넣기',back:true,...opt});}
  else if(id==='report'){renderReport();show('report',{title:'체험학습 보고서',back:true,...opt});}
  else if(id==='apply'){renderApply();show('apply',{title:'체험학습 신청서',back:true,...opt});}
  else if(id==='album'){const t=trip(albumTrip); if(!t){switchTab('history');return;}
    /* 2026-10-13: 여행책에서도 ⋯(여행 관리) 메뉴를 쓸 수 있게 — 추억에서 들어온 지난 여행을 지울 길이 없었음 */
    curTrip=t.id; if(typeof watchTripPhotos==='function')watchTripPhotos(t.id);
    renderAlbum(); show('album',{kicker:'여행책',title:t.title,back:true,nav:false,...opt});}
  else show(id,opt);
}
// 현재 화면 다시 그리기 (실시간 반영용)
function rerender(){const cur=document.querySelector('.screen.active');if(!cur)return;const id=cur.id;
  if(cur.querySelector(':scope > .skel')){cur.classList.add('arrive');setTimeout(()=>cur.classList.remove('arrive'),400);}   /* 스켈레톤 → 실물 0.25초 교차 */
  if(id==='today')renderToday();else if(id==='trips')renderTrips();else if(id==='detail'){if(trip(curTrip))renderDetail();else switchTab('trips');}
  else if(id==='history')renderHistory();
  else if(id==='go')renderGo();
  else if(id==='album')renderAlbum();
  else if(id==='report')renderReport();
  else if(id==='apply')renderApply();}     /* 보고서 화면에서 사진을 올리면 바로 반영되게 */
// 화면을 그린 뒤에는 항상 지도를 실제 지도로 채웁니다
function afterRender(){setTimeout(async()=>{
  /* 장소 칸이 빈 일정은 제목으로 먼저 찾아 보고, 새로 알게 된 것이 있으면 한 번만 다시 그립니다 */
  if(typeof mountMaps==='function')mountMaps();      /* 아는 곳의 지도부터 먼저 */
  const seen=document.querySelector('.screen.active'), tr=trip(curTrip);
  if(seen&&(seen.id==='detail'||seen.id==='album')&&tr&&await resolveTitles((tr.days||[]).flatMap(d=>d.items||[]))&&curTrip===tr.id&&document.querySelector('.screen.active')===seen){rerender();return;}
  if(typeof mountMaps==='function')mountMaps();
  if(typeof mountLegs==='function')mountLegs();
  if(typeof mountRouteMap==='function')mountRouteMap();
  markScrollers();
  paintStaticCovers();},0);}
/* 옆으로 더 있는 줄(DAY 탭·분류 칩)에 '더 있음' 표시를 켭니다.
   칩이 화면 끝에서 뚝 잘리면 고장난 것처럼 보이므로, 실제로 넘칠 때만 끝을 흐리게 합니다. */
function markScrollers(){
  document.querySelectorAll('.dayseg,.filterbar').forEach(el=>{
    const upd=()=>{
      const more=el.scrollWidth-el.clientWidth-el.scrollLeft>4;   /* 오른쪽에 더 있나 */
      const back=el.scrollLeft>4;                                 /* 왼쪽에 더 있나 */
      el.classList.toggle('more-r',more);
      el.classList.toggle('more-l',back);
    };
    upd();
    if(!el.dataset.sbound){el.dataset.sbound='1';el.addEventListener('scroll',upd,{passive:true});}
  });
}

/* 안내 박스: 아이콘+본문 정렬을 한 곳에서 관리 (한글 어절 단위 줄바꿈) */
/* 안내 상자.
   action(버튼)은 글 칸 안이 아니라 **상자 폭 전체를 쓰는 별도 줄**에 놓습니다.
   예전에는 버튼이 글 칸 안에 있어서 왼쪽만 아이콘 폭(43px)만큼 밀려 있었습니다. */
function hintBox(icon,html,action){
  return '<div class="hint"><div class="ht">'+svg(icon)+'</div><div class="hb">'+html+'</div>'
    +(action?'<div class="ha">'+action+'</div>':'')+'</div>';}
function catTile(cat,size=42){const c=CAT[cat];return `<div class="tile" style="width:${size}px;height:${size}px;background:${CAT_BG[cat]};color:${c.color}">${svg(c.icon)}</div>`;}
/* 분류 고르기 — 드롭다운 대신 버튼 6개 (2026-10-19, 폰에서 한 번에 보이게). 값은 숨은 input(#id)에 들어가 기존 코드($('aCat').value)가 그대로 동작합니다 */
function catPicker(id,val){
  const cur=CAT[val]?val:'plan';
  return `<input type="hidden" id="${id}" value="${cur}"><div class="cat-pick" role="radiogroup" aria-label="분류" data-for="${id}">${CAT_ORDER.map(k=>`<button type="button" class="cp${k===cur?' on':''}" data-cat="${k}" role="radio" aria-checked="${k===cur}" style="--cc:${CAT[k].color};--cb:${CAT_BG[k]}" onclick="catPickSet('${id}','${k}')">${svg(CAT[k].icon,'ic')}<span>${CAT[k].name}</span></button>`).join('')}</div>`;
}
function catPickSet(id,val){
  const inp=document.getElementById(id); if(!inp||!CAT[val])return; inp.value=val;
  document.querySelectorAll(`.cat-pick[data-for="${id}"] .cp`).forEach(b=>{const on=b.dataset.cat===val;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);});
}

/* ============ 카카오맵 ============
   · SDK가 준비되면 실제 지도를 그립니다.
   · 도메인 미등록이나 인터넷 문제로 못 불러오면, 예쁜 대체 그림 + '카카오맵에서 열기'로 동작합니다. */
let kakaoReady=false;const geoCache={};let mapSeq=0;
// 지도를 못 불러올 때 '가짜 지도' 대신 정직한 안내 카드를 보여줍니다.
function mapPlaceholder(place){
  return `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;
    gap:6px;background:var(--paper);color:var(--muted)">
    <div class="tile" style="background:rgba(243,137,14,.17);color:var(--brand-ink)">${svg('i-pin')}</div>
    <b style="font-size:13.5px;color:var(--ink)">${esc(place)}</b>
    <span style="font-size:12px">눌러서 카카오맵으로 보기</span></div>`;}
// 왜 지도가 안 뜨는지 사람이 읽을 수 있게 설명
function mapDiagText(){
  const d=window.__kakaoDiag;
  if(d==='file')return '지도는 파일을 직접 열면(file://) 작동하지 않아요. VS Code의 Live Server로 열어 주세요.';
  if(d==='sdk'||window.__kakaoLoadFailed)return '카카오 개발자 콘솔에서 실행 주소(예: http://localhost:5500)를 도메인으로 등록했는지 확인해 주세요.';
  if(d==='noservices')return '장소 검색 기능을 불러오지 못했습니다.';
  return '지도를 불러오지 못했습니다.';}
// 타임라인용 지도 썸네일 (렌더 후 mountMaps()가 실제 지도로 교체)
/* 위치를 모르는 곳은 빈 지도 대신 한 줄로 (v12.6.0) */
function noMapRow(id){return `<span>위치를 아직 몰라요</span>${id?`<button type="button" onclick="event.stopPropagation();fixPlace('${TravelCore.jsText(id)}')">위치 정하기</button>`:''}`;}
function fixPlace(id){openEditItem(id);const i=$('ePlace');if(i){i.focus({preventScroll:true});i.scrollIntoView({block:'center'});i.dispatchEvent(new Event('input'));}}
function mapThumb(place,item){const id='km'+(++mapSeq);
  if(placeUnknown(place))return `<div class="nomap">${noMapRow(item)}</div>`;
  return `<div class="map" id="${id}" data-place="${esc(place)}" data-item="${esc(item||'')}" onclick="event.stopPropagation();openMap('${TravelCore.jsText(place)}')">
    ${mapPlaceholder(place)}<div class="lbl">${svg('i-pin')} <span>${esc(place)}</span></div>
    <button class="go" aria-label="${esc(place)} 길찾기" onclick="event.stopPropagation();kakaoRoute('${TravelCore.jsText(place)}')">길찾기</button></div>`;}
/* ══ 장소 고르기 ══════════════════════════════════════════
   예전에는 입력한 글자로 카카오 검색 '1등'을 몰래 썼습니다. "강원도 봉평"의 1등이 휘닉스 평창이면
   지도·거리가 그리로 갑니다. 이제 입력하는 동안 후보를 보여 주고, 고른 장소의 좌표를
   좌표는 저장하지 않고(카카오 이용정책) 이번 접속 동안 메모리에만 둡니다. 다음에 열면 그 이름으로 다시 검색합니다. */
/* 입력칸 아래에 후보 목록을 붙입니다. 확실히 맞는 곳이 없으면 '이 이름 그대로 쓰기'가 맨 위에 나오고, 원하면 주소를 적어 지도를 켭니다.
   칸의 상태는 inp._pl = {pick:고른 후보, picked:예전에 골라 둔 이름인지, addr:직접 적은 주소, touched:이번에 손댔는지} */
function attachPlacePicker(inputId,item){
  const inp=document.getElementById(inputId); if(!inp||inp._pl)return;
  const st=inp._pl={pick:null,picked:!!(item&&item.picked),addr:(item&&item.addr)||'',touched:false};
  const box=document.createElement('div'); box.className='psugg'; inp.insertAdjacentElement('afterend',box);
  const adr=document.createElement('div'); adr.className='paddr'; box.insertAdjacentElement('afterend',adr);
  const note=document.createElement('div'); note.className='pnote'; note.setAttribute('aria-live','polite'); adr.insertAdjacentElement('afterend',note);
  let timer=null, atimer=null, seq=0, aseq=0;
  const region=()=>(trip(curTrip)||{}).place||'';
  const say=(text,btn,fn)=>{note.innerHTML=text?`<span>${text}</span>${btn?`<button type="button">${btn}</button>`:''}`:'';if(text&&btn)note.querySelector('button').onclick=fn;};
  const shut=()=>{box.innerHTML='';box.classList.remove('on');};
  const nameOnly=()=>say('이름만 적어 둘게요','주소 적기',()=>openAddr(true));
  const openAddr=focus=>{
    adr.innerHTML=`<input class="input" type="text" aria-label="주소" placeholder="예: 평창군 봉평면 기풍로 160" autocomplete="off" maxlength="200"><p>함께 가는 사람에게도 보여요</p>`;
    const a=adr.querySelector('input'); a.value=st.addr; if(focus)a.focus();
    const clear=()=>{st.addr='';st.touched=true;aseq++;clearTimeout(atimer);adr.innerHTML='';nameOnly();};
    const check=()=>{clearTimeout(atimer);const my=++aseq,q=st.addr;
      if(q.length<2||!kakaoReady){say(q?'주소를 적어 둘게요':'','주소 지우기',clear);return;}
      atimer=setTimeout(async()=>{const x=await placeLookup(q,{region:region(),picked:true});if(my!==aseq||!inp.isConnected)return;
        say(x.match?'주소를 찾았어요. 지도에 표시할게요':x.failed?'지금은 주소를 확인하지 못했어요. 적어 둘게요':'이 주소는 찾지 못했어요. 도로 이름과 번호를 확인해 주세요','주소 지우기',clear);},400);};
    a.addEventListener('input',()=>{st.addr=a.value.trim();st.touched=true;check();});
    check();};
  const choose=async r=>{
    inp.value=r.name; Object.assign(st,{pick:r,picked:true,addr:'',touched:true}); seq++; clearTimeout(timer); shut(); adr.innerHTML='';
    geoCache[r.name]={name:r.name,addr:r.addr,lat:r.lat,lng:r.lng}; geoSig[r.name]='pick';   /* 지도·거리 계산이 바로 이 위치를 쓰게 */
    note.innerHTML=`${svg('i-pin')}<span><b>${esc(r.name)}</b>${r.addr?' '+esc(r.addr):''}</span>`;
    /* 좌표는 저장하지 않으므로 다음에는 이름으로 다시 찾습니다. 그때 같은 곳이 안 나올 이름이면 미리 알려 줍니다 */
    const my=seq,x=await placeLookup(r.name,{region:region(),picked:true});
    if(my===seq&&inp.isConnected&&!x.failed&&(!x.match||haversine(x.match,r)>1))say('이름이 같은 곳이 여럿이에요. 주소를 적어 두면 확실해요','주소 적기',()=>openAddr(true));};
  const render=(q,x)=>{
    const list=x.list.slice(0,x.match?4:3), own=!x.match&&!x.failed;
    if(!list.length&&!own){shut();return;}
    box.innerHTML=(own?`<button type="button" class="ps own">${svg('i-edit')}<span class="pn"><b>‘${esc(q)}’ 그대로 쓰기</b><em>지도 없이 이름만 적어요</em></span></button>`:'')
      +list.map((r,i)=>`<button type="button" class="ps" data-i="${i}">${svg('i-pin')}<span class="pn"><b>${esc(r.name)}</b><em>${esc([r.addr,r.cat].filter(Boolean).join(', '))}</em></span></button>`).join('');
    box.classList.add('on');
    const o=box.querySelector('.own'); if(o)o.onclick=()=>{seq++;st.touched=true;shut();nameOnly();};
    box.querySelectorAll('.ps[data-i]').forEach(b=>b.onclick=()=>choose(list[+b.dataset.i]));};
  inp.addEventListener('input',function(){
    const q=inp.value.trim(), same=item&&q===(item.place||'').trim(), known=q?placeNote(q):{addr:'',picked:false};
    Object.assign(st,{pick:null,picked:same?!!item.picked:false,addr:same?(item.addr||''):known.addr,touched:true});
    clearTimeout(timer); clearTimeout(atimer); aseq++; const my=++seq; adr.innerHTML=''; say('');
    if(st.addr){shut();openAddr(false);return;}                /* 전에 주소를 적어 둔 이름이면 그 주소를 그대로 */
    if(q.length<2||!kakaoReady){shut();return;}
    timer=setTimeout(function(){ placeLookup(q,{region:region()}).then(x=>{ if(my===seq&&inp.isConnected)render(q,x); }); },320);
  });
  if(st.addr)openAddr(false);
  else if(item&&!item.place&&placeOf(item)){const g=geoCache[placeOf(item)];if(g)note.innerHTML=`${svg('i-pin')}<span>제목으로 찾은 곳: <b>${esc(g.name)}</b></span>`;}
  else if(item&&item.place){const g=geoCache[item.place.trim()];if(g)note.innerHTML=`${svg('i-pin')}<span><b>${esc(g.name)}</b>${g.addr?' '+esc(g.addr):''}</span>`;else if(placeUnknown(item.place))nameOnly();}
}
/* 저장할 때: 직접 적은 주소(it.addr)와 '목록에서 골랐음'(it.picked)만 일정에 남깁니다.
   카카오 로컬 API 이용정책(검색 결과 저장 금지)에 따라 카카오가 돌려준 좌표와 주소는 저장하지 않습니다(2026-09-30). */
function takeGeo(inputId,it,t){
  const inp=document.getElementById(inputId), st=inp&&inp._pl; if(!st||!st.touched)return;
  const place=(it.place||'').trim(), set=x=>{if(st.addr&&place)x.addr=st.addr;else delete x.addr;if(st.picked&&!st.addr&&place)x.picked=true;else delete x.picked;};
  set(it);
  /* 한 여행 안에서 같은 이름은 같은 곳이므로 주소도 함께 맞춥니다 */
  if(place)((t||{}).days||[]).forEach(d=>(d.items||[]).forEach(x=>{if(x!==it&&(x.place||'').trim()===place)set(x);}));
}
/* 여행을 불러오면 저장된 좌표를 캐시에 미리 넣어 둡니다 — 다시 검색하지 않도록 */
function seedGeoCache(trips){
  /* 2026-09-30: 저장된 좌표를 더 이상 쓰지 않습니다(카카오 이용정책). 남아 있는 옛 geo 는 메모리에서 지우고,
     다음 저장 때 서버에서도 빠집니다(firebase.js 가 저장 직전에 제거). */
  (trips||[]).forEach(t=>(t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{ if(i&&i.geo)delete i.geo; })));
}
/* 장소 이름 → 위치.  v12.6.0: 이름이 확실히 맞을 때만 받아들입니다(TravelCore.matchPlace).
   일정에 직접 적어 둔 주소(it.addr)가 있으면 그 주소로 찾고, 후보 목록에서 고른 이름(it.picked)은 '할머니집' 같은 가게 이름이어도 찾습니다.
   주소는 이용자가 적은 글자라 일정에 저장하지만, 카카오가 돌려준 좌표와 주소는 저장하지 않습니다. */
const geoSig={};
function placeNote(place){
  const find=t=>{let hit=null;for(const d of ((t||{}).days||[]))for(const i of (d.items||[]))if((i.place||'').trim()===place){if(i.addr)return {addr:String(i.addr).trim(),picked:false};hit={addr:'',picked:!!(i.picked||(hit&&hit.picked))};}return hit;};
  const here=find(trip(curTrip)); if(here)return here;          /* 지금 보는 여행에 적힌 것이 먼저 */
  for(const t of TRIPS){const o=find(t);if(o&&(o.addr||o.picked))return o;}
  return {addr:'',picked:false};
}
/* 검색은 여기 한 곳에서만: match = 확실히 맞는 곳(없으면 null), list = 후보, failed = 검색이 잠깐 실패 */
function placeLookup(q,opt){return new Promise(res=>{
  const S=kakao.maps.services; let failed=false;
  const run=(fn,cb)=>{try{fn((d,s)=>{if(s===S.Status.ERROR)failed=true;cb(s===S.Status.OK&&d?d:[]);});}catch(e){failed=true;cb([]);}};
  run(cb=>new S.Geocoder().addressSearch(q,cb),a=>{
    const g=a.find(x=>TravelCore.inRegion(x.address_name,(opt||{}).region))||a[0];   /* '남포동'은 밀양에도 있습니다 — 여행 지역 것을 먼저 */
    const hit=g?{name:q,addr:g.address_name,lat:+g.y,lng:+g.x}:null;
    const near=x=>({name:x.place_name,addr:[x.address_name,x.road_address_name].filter(Boolean).join(' ')});
    const more=(k,next)=>{const b=TravelCore.beachQuery(q,k.map(near),hit,opt);if(b)run(cb=>new S.Places().keywordSearch(b,cb),e=>next(k.concat(e.filter(x=>/(해수욕장|해변)$/.test(x.place_name)))));else next(k);};
    run(cb=>new S.Places().keywordSearch(q,cb),first=>more(first,k=>{
      const list=k.map(x=>({name:x.place_name,addr:x.road_address_name||x.address_name||'',cat:(x.category_name||'').split('>').pop().trim(),lat:+x.y,lng:+x.x,all:[x.address_name,x.road_address_name].filter(Boolean).join(' ')}));
      const m=TravelCore.matchPlace(q,list.map((x,n)=>({n,name:x.name,addr:x.all,lat:x.lat,lng:x.lng})),hit,opt);
      const done=match=>res({match,list:list.slice(0,first.length||list.length),failed}), found=m&&m.n!==undefined?list[m.n]:m, again=TravelCore.nearQuery(q,found,hit,opt);
      if(!again){done(found);return;}
      run(cb=>new S.Geocoder().addressSearch(again,cb),x=>run(cb=>new S.Places().keywordSearch(again,cb),y=>done(TravelCore.nearPlace(q,x.map(v=>({name:q,addr:v.address_name,lat:+v.y,lng:+v.x})),
        y.map(v=>({name:v.place_name,addr:v.address_name||'',cat:(v.category_name||'').split('>').pop().trim(),lat:+v.y,lng:+v.x})),opt)||found)));
    }));
  });});}
const placeSig=(place,note)=>[note.addr,note.picked?1:0,(trip(curTrip)||{}).place||''].join('|');
async function geocode(place){
  place=String(place||'').trim(); if(!place)return null;
  const note=placeNote(place), sig=placeSig(place,note);
  if(geoCache[place]!==undefined&&(geoSig[place]===sig||(geoSig[place]==='pick'&&!note.addr)))return geoCache[place];
  if(!kakaoReady)return null;
  const {match,failed}=await placeLookup(note.addr||place,{region:(trip(curTrip)||{}).place||'',picked:note.picked||!!note.addr});
  if(!match&&failed)return null;                               /* 검색이 잠깐 실패한 것은 '모름'으로 굳히지 않습니다 */
  geoSig[place]=sig;
  return geoCache[place]=match?{name:note.addr?place:match.name,addr:match.addr,lat:match.lat,lng:match.lng}:null;}
/* 장소 칸을 비워 두어도 제목이 장소 이름이면 그곳으로 봅니다 (v12.6.0, "일정을 추가했는데 지도는 따로 지정해야 하나요?").
   확실할 때만 쓰고, 일정에는 저장하지 않습니다. titleGeo: 여행 지역|제목 → 찾은 이름, 없으면 '' */
const titleGeo={}, PLACE_CATS=['stay','rentcar','ticket','plan'];
const titleKey=i=>((trip(curTrip)||{}).place||'')+'|'+i.title;
const wantsPlace=i=>!!i&&!(i.place||'').trim()&&PLACE_CATS.indexOf(i.cat)>=0;
/* 타고 가는 일정은 떠나는 곳과 내리는 곳이 다릅니다. 거리는 '앞 일정이 끝나는 곳'에서 '다음 일정이 시작하는 곳'까지 잽니다 (v12.7.0) */
function endPlaceOf(i){const r=TravelCore.rideOf(i);return r?r.endPlace:placeOf(i);}
function startPlaceOf(i){const r=TravelCore.rideOf(i);return r?r.startPlace:placeOf(i);}
function placeOf(i){return (i&&i.place||'').trim()||(wantsPlace(i)&&titleGeo[titleKey(i)])||'';}
async function resolveTitles(items){
  if(!kakaoReady)return false; let found=false;
  const todo=(items||[]).filter(i=>wantsPlace(i)&&titleGeo[titleKey(i)]===undefined);
  await Promise.all([...new Map(todo.map(i=>[titleKey(i),i])).values()].slice(0,30).map(async i=>{
    const key=titleKey(i), q=TravelCore.titlePlace(i.title); if(!q){titleGeo[key]='';return;}
    const {match,failed}=await placeLookup(q,{region:(trip(curTrip)||{}).place||'',title:true});
    if(!match&&failed)return;
    if(match){geoCache[match.name]={name:match.name,addr:match.addr,lat:match.lat,lng:match.lng};geoSig[match.name]='pick';found=true;}
    titleGeo[key]=match?match.name:'';}));
  return found||todo.some(i=>titleGeo[titleKey(i)]==='');}
/* 위치를 모르는 곳으로 이미 정해졌는지 — 지도 자리를 처음부터 한 줄로 그리기 위해 */
function placeUnknown(place){
  const p=String(place||'').trim(), note=placeNote(p);
  if(geoCache[p]!==undefined&&(geoSig[p]===placeSig(p,note)||geoSig[p]==='pick'))return geoCache[p]===null;
  return !note.addr&&!note.picked&&TravelCore.isOwnPlace(p);}
// 화면에 있는 지도 자리들을 실제 지도로 채우기
async function mountMaps(){
  if(!kakaoReady)return;
  const els=document.querySelectorAll('.map[data-place]:not([data-done])');
  for(const el of els){
    el.setAttribute('data-done','1');
    const place=el.getAttribute('data-place');
    const p=await geocode(place);
    if(!p){                                      // 모르는 곳으로 정해졌으면 한 줄로 접고, 검색이 실패한 것이면 대체 그림 유지
      if(placeUnknown(place)&&el.isConnected){const row=document.createElement('div');row.className='nomap fold';row.style.setProperty('--h',el.offsetHeight+'px');row.innerHTML=noMapRow(el.dataset.item);el.replaceWith(row);}
      continue;}
    const lbl=el.querySelector('.lbl'), go=el.querySelector('.go');
    el.innerHTML='';                             // SVG 제거
    const box=document.createElement('div');box.style.cssText='position:absolute;inset:0';
    el.appendChild(box);if(lbl)el.appendChild(lbl);if(go)el.appendChild(go);
    const map=new kakao.maps.Map(box,{center:new kakao.maps.LatLng(p.lat,p.lng),level:5,draggable:false,zoomable:false});
    new kakao.maps.Marker({map,position:new kakao.maps.LatLng(p.lat,p.lng)});
  }
}
/* 지도가 화면보다 늦게 도착해도 열려 있는 화면의 지도와 이동 거리를 그때 채웁니다 */
window.onKakaoReady=function(){kakaoReady=true;mountMaps();mountLegs();
  if(typeof mountRouteMap==='function')mountRouteMap();};
window.onKakaoLate=function(){mountRouteMap();const a=$('mapAddr');if(a&&!kakaoReady)a.textContent=mapDiagText();};

/* ---- 홈 ---- */
/* 여행 한 건의 요약값 계산 — 홈 카드에서 한눈에 보여줄 정보 */
function tripSummary(t){
  const n=new Date(), today=new Date(n.getFullYear(),n.getMonth(),n.getDate());
  const st=dObj(t.start), en=dObj(t.end);
  const diff=Math.ceil((st-today)/86400000);
  const state = diff>0 ? 'soon' : (today<=en ? 'now' : 'done');   // 예정 / 여행중 / 종료
  const cnt={}; let total=0;
  (t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{cnt[i.cat]=(cnt[i.cat]||0)+1;total++;}));
  return {dday:ddayOf(t),state,cnt,total,nx:nextItem(t),days:(t.days||[]).length};
}
/* 여행 정렬: 여행중 → 다가오는 순 */
function sortTrips(list){const rank={now:0,soon:1,done:2};
  return list.slice().sort(function(a,b){
    const ra=rank[tripSummary(a).state], rb=rank[tripSummary(b).state];
    return ra!==rb ? ra-rb : String(a.start).localeCompare(String(b.start));});}
/* 홈 요약 카드 한 장 (탭하면 그 여행 상세로)
   — 위: 그 여행의 표지 그림 위에 제목·장소·기간 / 아래: 종이면에 다음 일정·등록 건수·멤버 */
function tripCard(t,lead){
  const s=tripSummary(t);
  const chips=CAT_ORDER.filter(k=>s.cnt[k]).map(k=>
    `<span class="tchip" style="background:${CAT_BG[k]};color:${CAT[k].color}">${svg(CAT[k].icon)}${s.cnt[k]}</span>`).join('');
  const nx=s.nx;
  return `<div class="tcard${lead?' lead':''}" onclick="openTrip('${t.id}')">
    <div class="tcv" style="background-image:${coverArt(t)}">
      <div class="grad"></div><div class="grain"></div>
      <span class="stamp ${s.state}">${s.dday}</span>
      <div class="cc">
        <div class="txt">
          <b class="tt">${esc(t.title)}</b>
          <div class="tm">${svg('i-pin')}<span>${esc(t.place||'장소 미정')}</span><i>·</i>
            <span>${mdLabel(t.start)}–${mdLabel(t.end)}</span><i>·</i><span>${s.days}일</span></div>
        </div>
        ${avatarRow(t,3)}
      </div>
    </div>
    <div class="tbd">
      ${nx?`<div class="tn">${svg('i-clock')}<b>${esc(nx.item.time)}</b><span>${esc(tidyTitle(nx.item.title,20))}</span></div>`:''}
      <div class="tf">${chips||`<span class="tchip empty">${svg('i-plus')} 예약·일정을 추가해 보세요</span>`}</div>
    </div>
  </div>`;
}
/* ---- 홈: 지금 할 일(히어로) + 여행별 요약 카드 ---- */
/* 여행 목록이 도착하기 전에는 '없어요' 대신 '불러오는 중'을 보여 줍니다.
   (예전에는 로그인 직후 잠깐 '여행이 없어요'가 떠서 고장난 것처럼 보였습니다) */
function loadingCard(msg,kind){
  /* 2026-12-22: 회색 글상자 대신 실물과 같은 자리·높이의 스켈레톤(1.2초 linear). 실물이 오면 0.25초 교차(rerender 의 .arrive) */
  const label=esc(msg||'여행을 불러오는 중…');
  const bar=(w,h,r)=>`<i class="sk" style="width:${w};height:${h}px;border-radius:${r||8}px"></i>`;
  const lead=`<div class="skel-lead">${bar('38%',12,4)}${bar('72%',26,6)}${bar('54%',14,4)}</div>`;
  let body='';
  if(kind==='trips')body=`${lead}${bar('100%',48,12)}<div style="height:24px"></div>${bar('30%',12,4)}<div style="height:12px"></div>${bar('100%',221,16)}`;
  else if(kind==='history')body=`<div class="skel-row">${bar('48%',100,14)}${bar('48%',100,14)}</div>${bar('100%',96,16)}<div style="height:14px"></div><div class="skel-row">${bar('48%',200,14)}${bar('48%',200,14)}</div>`;
  else return `<div class="skel home" role="status" aria-live="polite" aria-label="${label}">${bar('100%',516,0)}<div class="skel-stops">${bar('58%',22,6)}${bar('82%',44,6)}${bar('70%',44,6)}</div></div>`;
  return `<div class="skel" role="status" aria-live="polite" aria-label="${label}">${body}</div>`;
}
function renderToday(){
  if(!TRIPS_READY&&!TRIPS.length){$('today').innerHTML=loadingCard('','home');return;}
  const act=sortTrips(TRIPS.filter(x=>x.status!=='done'));
  if(!act.length){renderEmptyHome();return;}
  if(!curTrip||!trip(curTrip)||trip(curTrip).status==='done')curTrip=act[0].id;
  const t=act[0];                                   // 히어로 = 여행중 > 가장 임박한 여행
  const now=new Date(), nx=nextItem(t), s=tripSummary(t);
  const fIdx=focusDayIdx(t), day=(t.days||[])[fIdx];
  const heroBody=nx?`<div class="cap">다음 일정 · ${relText(nx.dt,now)||'곧'}</div>
      <div class="hnow"><span class="ht">${esc(nx.item.time)}</span><span class="hc">${CAT[nx.item.cat].name}</span></div>
      <h2>${esc(tidyTitle(nx.item.title,30))}</h2>
      ${nx.item.place?`<div class="meta">${svg('i-pin')} ${esc(nx.item.place)}</div>`:''}`
    :`<div class="cap">예정된 다음 일정이 없어요</div><h2>일정을 추가해 볼까요?</h2>
      <div class="meta">${svg('i-plus')} 아래에서 바로 추가할 수 있어요</div>`;
  const dots=(t.days||[]).map((d,i)=>`<i class="${i<=fIdx?'on':''}"></i>`).join('');
  /* 오늘 쓸 입장권 — 실제 여행 중일 때만 노출 */
  const tks=(s.state==='now'&&day)?(day.items||[]).filter(i=>i.cat==='ticket'):[];
  const tkBlock=tks.length?`<div class="eyebrow">${svg('i-ticket','ic')} 오늘 사용할 입장권</div>`+
    tks.map(i=>`<div class="card"><div class="row" style="justify-content:space-between">
      <div class="row"><div class="tile" style="background:${CAT_BG.ticket};color:var(--c-ticket)">${svg('i-ticket')}</div>
      <div><b style="font-size:14.5px">${esc(i.title)}</b><div class="muted small" style="margin-top:2px">${esc(i.time)} 사용 예정</div></div></div>
      <button class="pill" style="background:${CAT_BG.pack};color:#2f6b38;border:none;cursor:pointer" onclick="openQR('${TravelCore.jsText(i.title)}')">${svg('i-ticket')} 이용권</button>
    </div></div>`).join(''):'';
  /* 오늘 남은 일정 — 여행 중일 때만, 요약 4건까지 (자세히는 내 여행에서) */
  let todayBlock='';
  if(s.state==='now'&&day){
    const rest=(day.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time))
      .filter(i=>dObj(day.date,i.time)>=now);
    if(rest.length){
      const show=rest.slice(0,4);
      todayBlock=`<div class="eyebrow">${svg('i-clock','ic')} 오늘 남은 일정 ${rest.length}건</div><div class="rows">`
        +show.map(i=>{const c=CAT[i.cat];return `<div class="crow" onclick="openTripDay('${t.id}',${fIdx})">
            <span class="ctime">${esc(i.time)}</span>
            <span class="cico" style="background:${CAT_BG[i.cat]};color:${c.color}">${svg(c.icon)}</span>
            <span class="ctitle">${esc(tidyTitle(i.title,22))}</span>
            <span class="cchev">${svg('i-right')}</span></div>`;}).join('')+`</div>`
        +(rest.length>show.length?`<button class="lnk" onclick="openTripDay('${t.id}',${fIdx})">나머지 ${rest.length-show.length}건 보기</button>`:'');
    }
  }
  $('today').innerHTML=`
    <div class="hero"><div class="bg" style="background-image:${heroArt(t)}"></div><div class="grain"></div><div class="in">
      <div class="top"><span class="badge">${svg('i-suitcase')} ${esc(t.title)}</span>
        <span class="now">${s.state==='now'&&day?mdLabel(day.date)+'('+dowOf(day.date)+')':s.dday}</span></div>
      ${heroBody}<div class="track">${dots}</div>
      <button class="cta" onclick="openTrip('${t.id}')">${svg('i-suitcase','ic')} 여행 전체 보기</button>
    </div></div>${tkBlock}${todayBlock}
    <div class="eyebrow">${svg('i-grid','ic')} 내 여행${act.length>1?' '+act.length:''}</div>
    ${act.map(x=>tripCard(x,x.id===t.id)).join('')}
    <button class="btn ghost" onclick="openCreateTrip()">${svg('i-plus','ic')} 새 여행 만들기</button>`;
  afterRender();
  if(typeof axStaggerIn==='function')axStaggerIn('.hero, .card.trip',$('today'),{step:64,dy:14,start:40});
  if(typeof mountParallax==='function')mountParallax($('today'));
}
/* 일정의 상태: 지난 일정 / 다음 일정 / 예정 */
function itemState(dateStr,item,nextId){
  if(nextId&&item._id===nextId)return 'next';
  return dObj(dateStr,item.time) < new Date() ? 'past' : '';
}
/* 두 지점 사이 거리(직선) — 지구 곡률 반영 */
function haversine(a,b){const R=6371,rad=Math.PI/180;
  const dLat=(b.lat-a.lat)*rad,dLng=(b.lng-a.lng)*rad;
  const s=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(s));}
/* 이동 수단·시간 추정 (직선거리 × 1.3 을 실제 도로거리로 가정) */
function estimateTravel(km){
  const road=km*1.3;
  if(road<1.2)return {icon:'i-users',mode:'걸어서',min:Math.max(3,Math.round(road/4*60)),km:road};
  return {icon:'i-car',mode:'차로',min:Math.round(road/40*60)+5,km:road};}
/* 일정과 일정 사이가 이만큼 비면 '추천받기'를 띄웁니다 */
const GAP_MIN=150;                      // 2시간 30분
function gapText(m){const h=Math.floor(m/60),mi=m%60;
  return (h?h+'시간':'')+(mi?(h?' ':'')+mi+'분':'');}
/* 타임라인 만들기: 일정 + 사이의 이동 정보 + 비어 있는 시간 안내 */
function buildTimeline(items,dateStr,dayIdx,nextId){
  let out='';
  items.forEach((i,idx)=>{
    out+=timelineNode(i,dayIdx,dateStr,nextId);
    const nx=items[idx+1];
    if(nx&&i.place&&nx.place&&i.place!==nx.place){
      const gap=Math.round((dObj(dateStr,nx.time)-dObj(dateStr,i.time))/60000);
      out+=`<div class="leg hidden" data-from="${esc(i.place)}" data-to="${esc(nx.place)}" data-name="${esc(nx.title||'')}" data-gap="${gap}"></div>`;
    }
    /* 아직 오지 않은 시간대에 크게 빈 곳이 있으면 그 자리에서 바로 추천을 권합니다.
       (지나간 시간은 채울 수 없으므로 띄우지 않습니다) */
    if(nx){
      const gap=Math.round((dObj(dateStr,nx.time)-dObj(dateStr,i.time))/60000);
      if(gap>=GAP_MIN&&dObj(dateStr,nx.time)>new Date())
        out+=`<div class="gaprow" onclick="openGapSuggest('${TravelCore.jsText(i._id)}')">
          <span class="gt">${svg('i-clock')} ${gapText(gap)} 비어 있어요</span>
          <span class="ga">${svg('i-spark')} 추천받기</span></div>`;
    }
  });
  return out;}
/* 렌더 후 실제 거리·시간 채우기 (카카오맵이 준비된 경우에만) */
async function mountLegs(){
  if(!kakaoReady)return;
  const els=document.querySelectorAll('.leg[data-from]:not([data-done])');
  for(const el of els){
    el.setAttribute('data-done','1');
    const A=await geocode(el.getAttribute('data-from'));
    const B=await geocode(el.getAttribute('data-to'));
    if(!A||!B)continue;
    const t=estimateTravel(haversine(A,B));
    const gap=parseInt(el.getAttribute('data-gap'))||0;
    const tight=gap>0&&gap<t.min;
    el.className='leg';
    /* 2026-09-30: 이 줄은 '다음 일정까지' 가는 길입니다. 앞 일정 카드 바로 아래에 놓여 그 일정의 거리로 오해되어 목적지를 함께 적습니다 */
    /* 목적지는 다음 일정의 이름으로 (장소 칸에 긴 주소가 들어 있으면 '강원특별자치도 평창군 봉…'처럼 잘렸음) */
    const to=tidyTitle(el.getAttribute('data-name')||el.getAttribute('data-to')||'',16);
    el.innerHTML=`${svg(t.icon)} <b>${esc(to)}</b>까지 약 ${t.km<1?Math.round(t.km*1000)+'m':t.km.toFixed(1)+'km'} · ${t.mode} ${t.min}분`+
      (tight?` <span class="warn">· 일정이 빠듯해요 (${gap}분)</span>`:'');
  }}

/* 일정 한 줄.
   ⚠ 예전에는 '접힌 줄(.crow)'과 '펼친 카드(.node)'가 완전히 다른 모양이라
     같은 항목인지 알아보기 어려웠습니다. 이제 둘은 **같은 줄**이고,
     펼치면 그 아래(오른쪽 열)에 지도·사진·의견이 딸려 나올 뿐입니다.
   open=false 로 부르면 딸림 부분 없이 한 줄만 그립니다. */
/* ── 타고 가는 일정: 도착 도시 지도 대신 두 곳과 시각을 한 선으로 (v12.7.0) ── */
function minText(m){const h=Math.floor(m/60),n=m%60;return [h?h+'시간':'',n?n+'분':''].filter(Boolean).join(' ');}
function rideBoard(r,i){
  const f=itemById(i._id), gone=f&&dObj(f.d.date,i.time)<new Date(), J=TravelCore.jsText;
  const line=`<span class="fly"><svg class="arc" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path d="${r.kind==='plane'?'M1 25 Q50 -9 99 25':'M1 14 H99'}"/></svg><i class="${r.kind}">${svg('i-'+r.kind)}</i></span>`;
  const top=r.arr?`<b class="t">${esc(r.dep)}</b>${line}<b class="t r">${esc(r.arr)}</b><span class="p">${esc(r.from)}</span><span class="d">${r.mins?minText(r.mins):''}</span><span class="p r">${esc(r.to)}</span>`
    :`<b class="t nm2">${esc(r.from)}</b>${line}<b class="t nm2 r">${esc(r.to)}</b><span class="p">출발</span><span class="d"></span><span class="p r">도착</span>`;
  const go=gone?'':r.askStart?`<button class="go2" onclick="askAirport()">출발 공항 길찾기</button>`:r.startPlace?`<button class="go2" onclick="routeFrom('${J(r.startPlace)}')">${esc(r.from)} 길찾기</button>`:'';
  const no=r.resv?`<button class="rv" onclick="copyResv('${J(r.resv)}')" aria-label="예약번호 ${esc(r.resv)} 복사"><small>예약번호</small><b>${esc(r.resv)}</b>${svg('i-copy')}</button>`:go?'<span class="p">지금 위치에서</span>':'';
  return `<div class="ride"><div class="rt ${r.arr?'':'nt0'}">${top}</div>${go||no?`<div class="ft">${no}${go}</div>`:''}</div>${r.rest?`<p class="tnote">${esc(r.rest)}</p>`:''}`;
}
async function copyResv(v){toast(await copyText(v)?'예약번호를 복사했어요':'복사하지 못했어요. 번호를 길게 눌러 복사해 주세요');}
/* 지도를 그리지 않은 곳이라 좌표를 먼저 찾습니다. 못 찾으면 카카오맵에서 이름으로 찾습니다.
   이미 아는 곳은 바로 넘어갑니다(누른 직후가 아니면 새 창이 막힙니다) */
async function routeFrom(place){if(!geoCache[place]&&kakaoReady){try{await Promise.race([geocode(place),new Promise(r=>setTimeout(r,700))]);}catch(_){}}kakaoRoute(place);}
function askAirport(){openModal(`<b style="font-size:17px">어느 공항에서 타나요?</b><div style="height:16px"></div>
  <button class="btn brand" onclick="closeOv();routeFrom('김포국제공항')">김포공항</button><div style="height:10px"></div>
  <button class="btn ghost" onclick="closeOv();routeFrom('인천국제공항')">인천공항</button>`);}
/* ── 여행사 투어: 만나는 곳 지도 아래에 코스 ── */
function courseList(c){return c&&c.length?`<ul class="crs">${c.map(x=>`<li><b>${esc(x.name)}</b>${x.min?`<span>${minText(x.min)}</span>`:''}</li>`).join('')}</ul>`:'';}
function tourBody(u){return (u.early?`<p class="tnote on">출발 ${+u.early}분 전까지 오세요</p>`:'')+courseList(u.course)+(u.meal?`<p class="tnote">${esc(u.meal)}</p>`:'');}
function itemExtra(i){
  const ride=TravelCore.rideOf(i);
  const cc=(i.comments&&i.comments.length)||0;
  return `<div class="xd" onclick="event.stopPropagation()">
      ${ride?rideBoard(ride,i):i.map&&(i.place||'').trim()?mapThumb(i.place,i._id):!wantsPlace(i)?'':placeOf(i)?mapThumb(placeOf(i),i._id):titleGeo[titleKey(i)]===''?`<div class="nomap">${noMapRow(i._id)}</div>`:''}
      ${i.tour?tourBody(i.tour):''}
      ${voucherButton(i)}
      ${i.qr?`<button class="btn ghost sm" style="margin-top:10px" onclick="openQR('${TravelCore.jsText(i.title)}')">${svg('i-ticket','ic')} 이용권 확인</button>`:''}
      ${canHavePhotos(i.cat)?itemPhotoStrip(i):''}
      <div class="cbar">${i.by?`<span class="by">${svg('i-users')} ${esc(i.by)}</span>`:''}
        ${(i.cat==='transport'||i.cat==='stay'||i.cat==='rentcar')?`<button class="cbtn" onclick="goProvider('${i._id}')">${svg('i-ext')} 예약처 열기</button>`:''}
        ${i.tour&&TravelCore.safeURL(i.tour.link)?`<button class="cbtn" onclick="openExt('${TravelCore.jsText(i.tour.link)}')">${svg('i-ext')} 상품 보기</button>`:''}
        <button class="cbtn" onclick="openComments('${i._id}')">${svg('i-chat')} 의견 ${cc}</button>
        <button class="cbtn gray" style="margin-left:auto" onclick="openItemMenu('${i._id}')" aria-label="더보기">${svg('i-more')}</button></div>
    </div>`;
}
function timelineNode(i,dayIdx,dateStr,nextId,open){
  if(open===undefined)open=true;
  const c=CAT[i.cat];
  const st=dateStr?itemState(dateStr,i,nextId):'';
  const badge= st==='next'?'<span class="nx">다음</span>'
             : st==='past'?'<span class="dn">지남</span>':'';
  const extra = open?itemExtra(i):'';
  return `<div class="ent ${st}" data-id="${i._id}" onclick="toggleRow('${i._id}')">
    <div class="tm"><b>${esc(i.time)}</b><i style="color:${c.color}">${svg(c.icon)}</i></div>
    <div class="hd">
      <div class="tt"><span class="nm">${esc(i.title)}</span>${badge}</div>
      <div class="pl">${svg('i-pin')}<span>${esc(i.place||c.name)}${i.sub?`<em> · ${esc(i.sub)}</em>`:''}</span></div>
    </div>${extra}</div>`;
}
/* ============================================================================
   일정 항목 사진 — 그날 그 자리에서 찍은 사진을 일정에 바로 붙입니다.
   여행이 끝나면 [추억] 화면에 날짜·장소와 함께 그대로 모입니다.
   ============================================================================ */
function itemPhotoStrip(i){
  const ph=photoList(i), mine=myPhotoCount(i), room=ITEM_PHOTO_PER_PERSON-mine;
  const addBtn=`<input type="file" id="ip_${i._id}" accept="image/*" multiple style="display:none" onchange="addItemPhotos(event,'${i._id}')">`;
  if(!ph.length)
    return `<label class="addphoto" for="ip_${i._id}">${svg('i-camera')} 사진 남기기 <em>· 1인 ${ITEM_PHOTO_PER_PERSON}장</em>${addBtn}</label>${photoRoomNote(trip(curTrip))}`;
  return `<div class="iphotos">
    ${ph.map((p,k)=>{const w=photoWho(p);return `<div class="ip${p.loading?' wait':''}" style="background-image:url('${photoThumb(p)}')" onclick="openItemPhoto('${i._id}',${k})"
        ${w?`title="${esc(w)} 올림"`:''}>${w?`<span class="who">${esc(w)}</span>`:''}</div>`;}).join('')}
    ${room>0?`<label class="ip more" for="ip_${i._id}">${svg('i-plus')}${addBtn}</label>`:''}
  </div>
  <div class="muted small" style="margin-top:6px">사진 ${ph.length}장 · 내가 올린 ${mine}/${ITEM_PHOTO_PER_PERSON}장${
    room>0?'':' <b>(다 채웠어요)</b>'}</div>${photoRoomNote(trip(curTrip))}`;
}
async function addItemPhotos(ev,id){
  const t=trip(curTrip), f=itemById(id);
  const files=[...(ev.target.files||[])];
  ev.target.value='';
  if(!t||!f)return;
  const it=f.it; it.photos=it.photos||[];
  /* 한 사람이 올릴 수 있는 장수로 셉니다 (남이 올린 사진은 내 몫을 깎지 않습니다) */
  const room=ITEM_PHOTO_PER_PERSON-myPhotoCount(it);
  if(room<=0){toast(`이 일정에는 한 사람당 ${ITEM_PHOTO_PER_PERSON}장까지 올릴 수 있어요.`);return;}
  let added=0, full=false;
  const list=files.slice(0,room);
  for(let n=0;n<list.length;n++){
    toast(list.length>1?`사진 올리는 중… (${n+1}/${list.length})`:'사진 올리는 중…');
    let rec;
    try{ rec=await preparePhoto(t.id,list[n]); }
    catch(e){ toast('20MB 이하의 JPG·PNG·WebP 사진을 선택해 주세요. 열 수 없는 파일은 건너뛰었어요.'); continue; }
    it.photos.push(rec);
    /* 한도를 넘으면 방금 넣은 것만 되돌립니다 — 넘긴 채 저장하면 이 여행 전체가 저장 불가 */
    if(docSize(t)>DOC_SAFE){ it.photos.pop(); if(rec.ref)window.FB.deletePhotoDoc(rec.ref); full=true; break; }
    added++;
  }
  if(added){
    try{ await window.FB.saveTrip(t); }
    catch(e){ it.photos.splice(it.photos.length-added,added); rerender();
      toast('저장 실패: 인터넷 연결을 확인해 주세요.'); return; }
    rerender();
    autoCover(t);                          /* 첫 사진이면 표지로 */
  }
  toast(full
    ? (added?`${added}장 저장했어요. 저장공간이 꽉 차 나머지는 못 올렸어요.`:'저장공간이 꽉 찼어요. 사진을 좀 지우고 올려 주세요.')
    : (added?`사진 ${added}장을 남겼어요`:'올린 사진이 없어요'));
  if(added)noteStorageFallback();
}
function openItemPhoto(id,k){
  const f=itemById(id); if(!f)return;
  const p=photoList(f.it)[k]; if(!p)return;
  /* 여럿이 같이 보는 사진이라, 남이 올린 것은 지우지 못하게 합니다 */
  const mine=canDeletePhoto(p);
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px">
      <b style="text-align:left;flex:1;min-width:0">${esc(f.it.title)}</b>
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <img src="${photoSrc(p)}" alt="여행 기록 사진" style="width:100%;border-radius:14px">
    <div class="muted small" style="margin-top:8px">${mdLabel(f.d.date)}(${dowOf(f.d.date)}) ${esc(f.it.time)}${f.it.place?' · '+esc(f.it.place):''}</div>
    ${p.by?`<div class="muted small" style="margin-top:3px">${svg('i-users')} ${canDeletePhoto(p)?'내가':esc(p.by)+' 님이'} 올린 사진</div>`:''}
    ${coverBtn(trip(curTrip),p,`setCoverFromItem('${id}',${k})`)}
    ${mine?`<button class="btn ghost sm" style="margin-top:10px;color:#B3202E" onclick="delItemPhoto('${id}',${k})">${svg('i-trash','ic')} 이 사진 삭제</button>`
          :`<p class="muted small" style="margin:10px 0 0">다른 사람이 올린 사진은 지울 수 없어요.</p>`}`);}
/* [이 사진을 표지로] / [표지 해제] 버튼 — 사진을 크게 볼 때 */
function coverBtn(t,p,onSet){
  if(!t||!p||!photoSrc(p))return '';
  return isCoverPhoto(t,p)
    ? `<button class="btn ghost sm" style="margin-top:10px" onclick="closeOv();clearTripCover(trip('${t.id}'))">${svg('i-camera','ic')} 지금 표지예요 · 풍경 사진으로 되돌리기</button>`
    : `<button class="btn ghost sm" style="margin-top:10px" onclick="closeOv();${onSet}">${svg('i-camera','ic')} 이 사진을 표지로</button>`;
}
function setCoverFromItem(id,k){const f=itemById(id); if(!f)return; setTripCover(trip(curTrip),photoList(f.it)[k]);}
function setCoverFromMem(i){const t=memTrip(); if(!t)return; setTripCover(t,photoList(t)[i]);}
async function delItemPhoto(id,k){
  const t=trip(curTrip), f=itemById(id); if(!t||!f||!f.it.photos)return;
  const p=photoList(f.it)[k]; if(!p||!canDeletePhoto(p)){toast('내가 올린 사진만 지울 수 있어요.');return;}
  f.it.photos.splice(k,1);if(isCoverPhoto(t,p))delete t.cover;
  try{await window.FB.saveTrip(t,false,p.ref?[p.ref]:[]);if(p.ref)delete PHOTOS[p.ref];closeOv();toast('사진을 삭제했어요');rerender();await autoCover(t);}catch(e){toast('사진을 삭제하지 못했어요. 상단에서 미저장 내용을 확인해 주세요.');}}

/* 일정 항목 메뉴 — 수정·삭제·보고서를 한 곳에 모아 화면을 단순하게 */
/* ── 예약처 바로가기: 항공사·숙소·렌터카 앱/사이트로 원탭 연결 ── */
var AIRLINE_LINK={
 LJ:{n:'진에어',u:'https://www.jinair.com/'},
 KE:{n:'대한항공',u:'https://www.koreanair.com/'},
 OZ:{n:'아시아나항공',u:'https://flyasiana.com/'},
 '7C':{n:'제주항공',u:'https://www.jejuair.net/ko/ibe/mypage/viewOnOffReservationList.do'},
 TW:{n:'티웨이항공',u:'https://www.twayair.com/'},
 BX:{n:'에어부산',u:'https://www.airbusan.com/'},
 RS:{n:'에어서울',u:'https://flyairseoul.com/'},
 ZE:{n:'이스타항공',u:'https://www.eastarjet.com/'},
 YP:{n:'에어프레미아',u:'https://www.airpremia.com/'},
 RF:{n:'에어로케이',u:'https://www.aerok.com/'}};
var STAY_LINK=[
 {k:/야놀자/,n:'야놀자',u:'https://www.yanolja.com/'},
 {k:/여기어때/,n:'여기어때',u:'https://www.goodchoice.kr/'},
 {k:/아고다|agoda/i,n:'아고다',u:'https://www.agoda.com/'},
 {k:/부킹|booking/i,n:'부킹닷컴',u:'https://www.booking.com/'},
 {k:/에어비앤비|airbnb/i,n:'에어비앤비',u:'https://www.airbnb.co.kr/'},
 {k:/호텔스컴바인|hotelscombined/i,n:'호텔스컴바인',u:'https://www.hotelscombined.co.kr/'}];
var CAR_LINK=[
 {k:/롯데/,n:'롯데렌터카',u:'https://www.lotterentacar.net/'},
 {k:/에스케이|SK|쏘카/i,n:'SK렌터카',u:'https://www.skcarrental.com/'},
 {k:/그린카/,n:'그린카',u:'https://www.greencar.co.kr/'},
 {k:/제주|하나|해피/,n:'렌터카 검색',u:'https://map.kakao.com/?q=%EB%A0%8C%ED%84%B0%EC%B9%B4'}];
function flightCarrier(it){
  var m=String(it.title||'').match(/\(([A-Z0-9]{2})\s?\d{3,4}\)/);
  if(m&&AIRLINE_LINK[m[1]])return AIRLINE_LINK[m[1]];
  var t=(it.title||'')+' '+(it.sub||'');
  for(var k in AIRLINE_LINK){if(t.indexOf(AIRLINE_LINK[k].n)>=0)return AIRLINE_LINK[k];}
  return null;}
function providerFor(it){
  var t=(it.title||'')+' '+(it.sub||'')+' '+(it.place||''),i;
  if(it.cat==='transport')return flightCarrier(it);
  if(it.cat==='stay'){for(i=0;i<STAY_LINK.length;i++)if(STAY_LINK[i].k.test(t))return STAY_LINK[i];return null;}
  if(it.cat==='rentcar'){for(i=0;i<CAR_LINK.length;i++)if(CAR_LINK[i].k.test(t))return CAR_LINK[i];return null;}
  return null;}
function openExt(u){const safe=TravelCore.safeURL(u);if(!safe){toast('올바른 웹 주소가 아니에요. 예약처에서 확인해 주세요.');return;}window.open(safe,'_blank','noopener,noreferrer');}
function telLinks(it){
  var raw=String(it.tel||''); if(!raw)return '';
  var parts=raw.split(/[,/·]| 및 /).map(function(x){return x.trim();}).filter(Boolean), out='';
  for(var i=0;i<parts.length&&i<3;i++){
    var num=parts[i].replace(/[^0-9+]/g,''); if(num.length<4)continue;
    out+='<button class="btn ghost" onclick="location.href=\'tel:'+num+'\'">'+svg('i-users','ic')+' '+esc(parts[i])+' 전화</button><div style="height:10px"></div>';}
  return out;}
/* 일정 카드에 바로 붙는 이용권 버튼.
   입장권·이용권은 그 일정의 핵심 정보라, 분류와 상관없이 있으면 항상 크게 보여 줍니다. */
function voucherButton(i){
  var vs=itemVouchers(i); if(!vs.length)return '';
  var one=vs.length===1;
  var label=one?(vs[0].who?esc(vs[0].who)+' 이용권 열기':'이용권·예약확인 열기')
               :('이용권 '+vs.length+'개 열기');
  return '<button class="btn sm vbtn-open" style="margin-top:10px" onclick="openVouchers(\''+i._id+'\')">'
    +svg('i-ticket','ic')+' '+label+(one?svg('i-ext','ic'):'')+'</button>';
}
/* 이용권이 하나면 바로 열고, 여러 개면 누구 것인지 골라 열게 합니다 */
function openVouchers(id){
  var f=itemById(id); if(!f)return;
  var vs=itemVouchers(f.it);
  if(!vs.length)return;
  if(vs.length===1){ openExt(vs[0].url); return; }
  openSheet('<div class="grab"></div><h3>'+esc(f.it.title)+'</h3>'
    +'<p class="muted small" style="margin:-8px 0 14px">이용권·예약확인이 <b style="color:var(--ink)">'+vs.length+'개</b> 있어요. 누구 것을 여실 건가요?</p>'
    +vs.map(function(v){
      return '<button class="btn brand" onclick="openExt(\''+TravelCore.jsText(v.url)+'\')">'+svg('i-ticket','ic')+' '
        +(v.who?esc(v.who)+' 이용권':'이용권·예약확인')+svg('i-ext','ic')+'</button><div style="height:10px"></div>';
    }).join(''));
}
/* 저장된 일정에서 이용권 목록 꺼내기 (예전에 저장된 링크 1개짜리도 함께 처리) */
function itemVouchers(it){
  if(it&&Array.isArray(it.vouchers)&&it.vouchers.length)
    return it.vouchers.filter(function(v){return v&&v.url;});
  if(it&&it.url)return [{who:'',url:it.url}];
  return [];
}
function goProvider(id){var f=itemById(id);if(!f)return;var it=f.it;
  var p=providerFor(it), links='';
  /* 이용권은 사람마다 다를 수 있어, 누구 것인지 함께 보여 줍니다 */
  var vs=itemVouchers(it);
  for(var vi=0;vi<vs.length&&vi<6;vi++){
    var lbl=vs[vi].who?(esc(vs[vi].who)+' 이용권·예약 확인'):'모바일 이용권·예약 확인';
    links+='<button class="btn brand" onclick="openExt(\''+esc(vs[vi].url)+'\')">'+svg('i-ticket','ic')+' '+lbl+svg('i-ext','ic')+'</button><div style="height:10px"></div>';}
  links+=telLinks(it);
  if(p)links+='<button class="btn brand" onclick="openExt(\''+p.u+'\')">'+esc(p.n)+' 열기'+svg('i-ext','ic')+'</button><div style="height:10px"></div>';
  if(it.cat==='transport'){
    links+='<button class="btn ghost" onclick="openExt(\'https://www.airportal.go.kr/knowledge/statusM/RealStatus.jsp\')">'+svg('i-clock','ic')+' 실시간 운항정보'+svg('i-ext','ic')+'</button><div style="height:10px"></div>';}
  if(it.place)links+='<button class="btn ghost" onclick="closeOv();openMap(\''+esc(it.place)+'\')">'+svg('i-pin','ic')+' 지도·길찾기</button><div style="height:10px"></div>';
  links+='<button class="btn ghost" onclick="openExt(\'https://search.naver.com/search.naver?query='+encodeURIComponent((it.title||'')+' 예약확인')+'\')">'+svg('i-spark','ic')+' 검색으로 찾기'+svg('i-ext','ic')+'</button>';
  openSheet('<div class="grab"></div><h3>'+esc(it.title)+'</h3>'
    +'<p class="muted small" style="margin:-8px 0 14px">'+(p?('<b style="color:var(--ink)">'+esc(p.n)+'</b>에서 체크인·예약확인을 진행하세요. 앱이 설치돼 있으면 앱으로 열립니다.'):'예약처를 자동으로 알아내지 못했어요. 아래에서 선택하세요.')+'</p>'
    +(it.sub?'<div class="card" style="padding:12px;box-shadow:none;background:var(--paper)"><div class="small muted">'+esc(it.sub)+'</div></div>':'')
    +links);}

function openItemMenu(id){const f=itemById(id);if(!f)return;const it=f.it;const t=trip(curTrip);
  const canReport=t.hasStudent&&(it.cat==='plan'||it.cat==='ticket');
  openSheet(`<div class="grab"></div><h3>${esc(it.title)}</h3>
    <div class="muted small" style="margin:-8px 0 14px">${esc(it.time)} · ${esc(it.place||'장소 없음')}</div>
    ${(it.cat==='transport'||it.cat==='stay'||it.cat==='rentcar')?`<button class="btn ghost" onclick="closeOv();goProvider('${id}')">${svg('i-ext','ic')} 예약처에서 확인·체크인</button><div style="height:10px"></div>`:''}
    ${it.place?`<button class="btn ghost" onclick="closeOv();openMap('${TravelCore.jsText(it.place)}')">${svg('i-pin','ic')} 지도에서 보기</button><div style="height:10px"></div>`:''}
    ${canReport?`<button class="btn" style="background:var(--teal)" onclick="openReportFor('${id}')">${svg('i-file','ic')} 이 장소로 체험학습 보고서</button><div style="height:10px"></div>`:''}
    ${(ddayOf(t)==='종료'||t.status==='done')&&TravelCore.REC_CATS.includes(it.cat)?`<button class="btn" style="background:var(--teal)" onclick="closeOv();openRecCompose('${TravelCore.jsText(t.id)}','${TravelCore.jsText(id)}')">${svg('i-compass','ic')} 이 곳을 다른 회원에게 추천</button><div style="height:10px"></div>`:''}
    <button class="btn ghost" onclick="closeOv();openEditItem('${id}')">${svg('i-edit','ic')} 수정</button>
    <div style="height:10px"></div>
    <button class="btn ghost" style="color:#B3202E" onclick="closeOv();delItem('${id}')">${svg('i-trash','ic')} 삭제</button>`);}
/* 여행 메뉴 (상단 ⋯) */
function openTripMenu(){const t=trip(curTrip);if(!t)return;
  const over=ddayOf(t)==='종료'||t.status==='done';
  const rows=(t.hasStudent?acRow('체험학습 신청서 만들기','가기 전','openApply()')+acRow('체험학습 보고서 만들기','다녀온 뒤','openReportPicker()'):'')
    +(over?acRow('다녀온 곳 추천하기','여행 추천 탭에 공개',`closeOv();openRecCompose('${TravelCore.jsText(t.id)}')`):'');
  openSheet(`<div class="grab"></div><h3>여행 관리</h3><div class="acct">
    <section class="ac-panel">
      ${acStop('i-edit','여행 정보 고치기','제목, 여행지, 기간','openEditTrip()')}
      ${acStop('i-spark','AI로 일정 짜기','빈 날을 채울 안을 받아요','openPlanWizard()')}
      ${acStop('i-share','멤버 초대','초대 링크를 보내요','closeOv();openShare()')}
    </section>
    ${rows?`<section>${rows}</section>`:''}
    <div class="ac-end"><button onclick="closeOv();openAccount()">내 계정</button>${t.owner===ME.uid?`<button class="del" onclick="closeOv();askDeleteTrip()">이 여행 삭제</button>`:`<button class="del" onclick="leaveCurrentTrip()">이 여행에서 나가기</button>`}</div></div>`);}
/* 신규 사용자가 가장 먼저 보는 화면 — '아직 아무것도 안 적은 기록장의 첫 장'으로 보이게 합니다.
   여행이 생기면 어떤 모습이 되는지 표지 미리보기로 함께 알려 줍니다. */
/* ── 직접 그린 일러스트 (2026-10-26) — 외부 이미지 없이 브랜드 색으로만 그렸습니다. 다크 모드는 CSS 변수로 따라갑니다. */
const ILLUS={
  first:`<svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="il">
    <rect width="320" height="140" style="fill:var(--paper)"/>
    <circle cx="262" cy="34" r="15" style="fill:#E2A856"/>
    <path d="M70 42h26a7 7 0 0 0-2-14a10 10 0 0 0-19 3a6 6 0 0 0-5 11z" style="fill:var(--card)"/>
    <path d="M198 30q4-4 8 0M209 24q4-4 8 0" style="fill:none;stroke:var(--ink-2);stroke-width:1.5;stroke-linecap:round"/>
    <path d="M0 108C60 84 110 84 160 100S260 118 320 96V140H0Z" style="fill:var(--teal);opacity:.18"/>
    <path d="M0 122C70 104 140 112 200 118S290 112 320 120V140H0Z" style="fill:var(--teal);opacity:.28"/>
    <path d="M40 112C90 96 118 130 168 106S238 86 266 74" style="fill:none;stroke:var(--brand);stroke-width:3;stroke-dasharray:7 7;stroke-linecap:round"/>
    <rect x="22" y="104" width="22" height="14" rx="2" style="fill:var(--card);stroke:var(--ink);stroke-width:2"/>
    <path d="M18 105L33 91L48 105Z" style="fill:var(--brand)"/>
    <rect x="30" y="110" width="6" height="8" style="fill:var(--ink)"/>
    <rect x="126" y="98" width="32" height="24" rx="5" style="fill:var(--teal)"/>
    <rect x="137" y="91" width="10" height="7" rx="2" style="fill:none;stroke:var(--teal);stroke-width:3"/>
    <rect x="126" y="107" width="32" height="3" style="fill:var(--card);opacity:.7"/>
    <path d="M268 48c-9 0-15 7-15 15c0 11 15 25 15 25s15-14 15-25c0-8-6-15-15-15z" style="fill:var(--brand)"/>
    <circle cx="268" cy="63" r="5" style="fill:var(--card)"/></svg>`,
  fill:`<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="il">
    <path d="M62 30L120 18L180 30L240 18V92L180 104L120 92L62 104Z" style="fill:var(--card);stroke:var(--ink);stroke-width:2;stroke-linejoin:round"/>
    <path d="M120 18V92M180 30V104" style="fill:none;stroke:var(--line-2);stroke-width:2"/>
    <path d="M72 76C100 56 138 86 168 64S214 44 230 56" style="fill:none;stroke:var(--teal);stroke-width:2.5;stroke-dasharray:5 6;stroke-linecap:round"/>
    <g style="fill:var(--brand)"><path d="M100 36c-7 0-12 5-12 12c0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z"/><path d="M150 50c-7 0-12 5-12 12c0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z"/><path d="M206 28c-7 0-12 5-12 12c0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z"/></g>
    <g style="fill:var(--card)"><circle cx="100" cy="48" r="4"/><circle cx="150" cy="62" r="4"/><circle cx="206" cy="40" r="4"/></g>
</svg>`,
  invite:`<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="il">
    <path d="M86 100a24 24 0 0 1 48 0z" style="fill:var(--teal)"/><circle cx="110" cy="56" r="13" style="fill:var(--brand-bg);stroke:var(--ink);stroke-width:2"/>
    <path d="M186 100a24 24 0 0 1 48 0z" style="fill:var(--brand)"/><circle cx="210" cy="56" r="13" style="fill:var(--brand-bg);stroke:var(--ink);stroke-width:2"/>
    <rect x="140" y="66" width="40" height="30" rx="4" style="fill:var(--card);stroke:var(--ink);stroke-width:2"/>
    <path d="M160 72c-5 0-8 3-8 8c0 6 8 13 8 13s8-7 8-13c0-5-3-8-8-8z" style="fill:var(--brand)"/><circle cx="160" cy="80" r="3" style="fill:var(--card)"/>
    <path d="M236 44L294 22L266 60L256 46Z" style="fill:var(--card);stroke:var(--ink);stroke-width:2;stroke-linejoin:round"/>
    <path d="M256 46L294 22" style="fill:none;stroke:var(--ink);stroke-width:2"/>
    <path d="M184 58C200 50 220 54 236 44" style="fill:none;stroke:var(--ink-2);stroke-width:1.5;stroke-dasharray:3 5;stroke-linecap:round"/>
</svg>`};
function illus(name){return ILLUS[name]||'';}

function renderEmptyHome(){
  /* 2026-09-19: 지난 여행이 있는 분에게 '첫 여행' 안내가 나오던 것 구분 — 다녀온 여행이 있으면 '다음 여행' 안내 */
  const done=doneTrips();
  if(done.length){
    $('today').innerHTML=`<div class="empty">
      <div class="blankcard">
        <div class="art" style="background-image:${brandCover()}"></div>
        <span class="tape"></span>
        <div class="lbl">${svg('i-plus','ic')} 여기에 다음 여행이 들어갑니다</div>
      </div>
      <h2 style="margin:0 0 6px;font-size:20px">${esc(ME.name)}님, 다음 여행을 준비해 볼까요?</h2>
      <p class="muted small" style="margin:0 auto;max-width:300px">지금 진행 중이거나 예정된 여행이 없어요.<br>다녀온 여행 ${done.length}개는 <b>추억</b>에서 다시 볼 수 있어요.</p>
      <div style="height:18px"></div>
      <button class="btn brand" onclick="openCreateTrip()">${svg('i-plus','ic')} 새 여행 만들기</button>
      <div style="height:10px"></div>
      <button class="btn ghost" onclick="openClone()">${svg('i-copy','ic')} 지난 여행 복제해서 만들기</button>
      <div style="height:10px"></div>
      <button class="btn ghost" onclick="joinPrompt()">${svg('i-key','ic')} 초대코드로 참여하기</button>
    </div>`;
    return;
  }
  $('today').innerHTML=`<div class="empty">
      <div class="blankcard">
        <div class="art illus-art">${illus('first')}</div>
        <span class="tape"></span>
        <div class="lbl">${svg('i-plus','ic')} 여기에 첫 여행이 들어갑니다</div>
      </div>
      <h2 style="margin:0 0 6px;font-size:20px">${esc(ME.name)}님, 환영합니다</h2>
      <p class="muted small" style="margin:0 auto;max-width:280px">어디로 언제 가는지만 고르면, 1분 안에 함께 보는 일정이 생겨요.</p>
      <div class="flow3" aria-label="첫 여행 3단계">
        <div class="f"><i>${svg('i-cal')}</i><b>여행지와 날짜 고르기</b><small>딱 두 가지만</small></div><span class="arr" aria-hidden="true">${svg('i-right')}</span>
        <div class="f"><i>${svg('i-pin')}</i><b>대표 명소로 채우기</b><small>관광공사 자료에서 골라 넣기</small></div><span class="arr" aria-hidden="true">${svg('i-right')}</span>
        <div class="f"><i>${svg('i-users')}</i><b>동행 초대</b><small>링크 하나로 함께 고쳐요</small></div>
      </div><div style="height:18px"></div>
      <button class="btn brand" onclick="openCreateTrip()">${svg('i-plus','ic')} 첫 여행 만들기</button>
      <div style="height:10px"></div>
      <button class="btn ghost" onclick="joinPrompt()">${svg('i-key','ic')} 초대코드로 참여하기</button>
    </div>`;
}


/* ============================================================================
   [떠나기] — 이번 달 여행 소식
   · 소식지는 앱이 실시간으로 관광공사 API 를 부르지 않습니다.
     매달 한 번 GitHub Actions 가 news/YYYY-MM.json 을 만들어 올려 둡니다.
     → 인증키가 앱(공개 저장소)에 들어가지 않고, 호출 한도도 안 씁니다.
   · 개인화(계절·다음 여행지·자녀 동행·안 가본 지역)는 전부 **이 폰 안에서만** 계산합니다.
     서버로 보내는 것은 없습니다.
   ============================================================================ */
let NEWS=null, NEWS_STATE='idle';       // idle | loading | ok | none
/* 2026-09-29: 회원 추천(다녀온 곳)·숙소 가까운 순 */
let RECS=null, RECS_STATE='idle';       // idle | loading | ok | none
/* 2030 검색 트렌드 (2026-10-18) — 깃허브가 소식지가 올라올 때마다 news/trend.json 을 만듭니다(네이버 데이터랩 19~34세).
   파일이 없으면 아무 표시도 하지 않습니다. */
let TREND=null;
async function loadTrend(){
  try{ const r=await fetch('news/trend.json?v='+new Date().toISOString().slice(0,10),{cache:'no-cache'});
    if(r.ok){ TREND=TravelCore.normalizeTrend(await r.json()); if(TREND&&document.querySelector('.screen.active')?.id==='go')goRefreshPlaces(); } }catch(e){}
}
const trendOf=sp=>TREND&&sp?TREND.items[String(sp.id)]||null:null;
const pctUp=g=>g==null?'':'+'+Math.round((g-1)*100)+'%';
/* 붐빔 정보 — 2026-10-22: 예전에는 소식지 안 장소끼리 3등분(붐빔/보통/한산)했는데, 집중률은 장소마다 기준이 달라
   작은 향교가 '붐빔 예상'으로 보이는 등 오해를 샀음. 이제는 그 장소 안에서 평일과 주말을 비교해 보여 줍니다. */
const CROWD_LABEL={we:'주말에 붐벼요',wd:'평일에 붐벼요',even:'요일 차이 적어요'};
function crowdKind(c){ if(!c||c.we==null||c.wd==null||!(c.wd>0)||!(c.we>0))return ''; return c.we>=c.wd*1.1?'we':c.wd>=c.we*1.1?'wd':'even'; }
/* 회원 추천 — 같은 지역·같은 이름은 한 곳으로 묶어 '몇 명이 추천했는지' 셉니다 */
const recKey=(region,title)=>String(region||'')+'|'+String(title||'').replace(/\([^)]*\)|\[[^\]]*\]/g,'').replace(/[\s·.,]/g,'').toLowerCase();
function recGroups(list){ const m=new Map(); (list||[]).forEach(r=>{const k=recKey(r.region,r.title); if(!m.has(k))m.set(k,[]); m.get(k).push(r);}); return m; }
let goSort='basic', goAnchorTried='', goRecLimit=4;
/* 2026-10-19 트렌드 신호(앱 안): 장소별 '일정에 담은 횟수', 운영자 '이달의 추천', 회원 추천 '도움돼요' */
let PLACE_STATS={}, PLACE_STATS_REGION='', PLACE_STATS_LOADING='';
let PICKS=null, PICKS_STATE='idle';      // idle | loading | ok | none
let MY_VOTES=null;                       // Set(추천 번호)
/* 바깥에서 최신 반응 보기 — 앱은 아무것도 저장하지 않고 링크만 엽니다 */
function tagOf(name){return String(name||'').replace(/\(.*?\)/g,'').replace(/[^0-9A-Za-z가-힣]/g,'');}
function extLinks(name,region){
  const q=encodeURIComponent(String(name||'').trim());
  /* 2026-10-19: '티피'·'바람'처럼 짧고 흔한 이름은 해시태그로 쓸모가 없어 "결과 없음"이 떴음 → 3자 이하면 지역을 붙입니다(#제주바람) */
  const tagText=tagOf(name).length<=3?tagOf((region||'')+tagOf(name)):tagOf(name), tag=encodeURIComponent(tagText);
  const q2=encodeURIComponent(((region?region+' ':'')+String(name||'')+' 여행').trim());
  return `<div class="ext-links" aria-label="바깥에서 보기">
    <button class="ext" onclick="openExt('https://www.instagram.com/explore/tags/${tag}/')">${svg('i-camera','ic')}인스타그램<small>#${esc(tagText.slice(0,12))}</small></button>
    <button class="ext" onclick="openExt('https://search.naver.com/search.naver?where=blog&query=${q}')">${svg('i-file','ic')}블로그 후기<small>네이버</small></button>
    <button class="ext" onclick="openExt('https://www.youtube.com/results?search_query=${q2}')">${svg('i-ext','ic')}영상<small>유튜브</small></button>
  </div><p class="muted small" style="margin:6px 2px 0">요즘 반응은 바깥에서 직접 확인해요. 앱은 아무것도 저장하지 않아요.</p>`;
}
function placeKey(region,id){return String(region||'')+'_'+String(id||'').replace(/[^A-Za-z0-9_-]/g,'');}
function placeCount(region,id){return PLACE_STATS_REGION===region?(PLACE_STATS[placeKey(region,id)]||0):0;}
/* '내 여행 일정에 담기'·'이 곳으로 여행 만들기'를 눌렀을 때 — 누가 담았는지는 없이 숫자만 */
function bumpPlaceStat(p){
  if(!p||!p.id||!p.region||!window.FB||!window.FB.bumpPlace)return;
  const key=placeKey(p.region,p.id);
  if(PLACE_STATS_REGION===p.region)PLACE_STATS[key]=(PLACE_STATS[key]||0)+1;
  window.FB.bumpPlace(key,p.title,p.region).catch(()=>{});
}
async function loadPlaceStats(region){
  if(!region||PLACE_STATS_LOADING===region||PLACE_STATS_REGION===region||!window.FB||!window.FB.placeStats)return;
  PLACE_STATS_LOADING=region;
  try{ const m=await window.FB.placeStats(region); if(PLACE_STATS_LOADING!==region)return; PLACE_STATS=m; PLACE_STATS_REGION=region; }
  catch(e){ PLACE_STATS={}; PLACE_STATS_REGION=region; }
  finally{ if(PLACE_STATS_LOADING===region)PLACE_STATS_LOADING=''; }
  if(document.querySelector('.screen.active')?.id==='go')goRefreshPlaces();
}
async function loadPicks(){
  if(PICKS_STATE==='loading'||PICKS_STATE==='ok')return;
  if(!window.FB||!window.FB.listPicks){PICKS_STATE='none';return;}
  PICKS_STATE='loading';
  try{ PICKS=await window.FB.listPicks(); PICKS_STATE='ok'; }catch(e){ PICKS=[]; PICKS_STATE='none'; }
  if(document.querySelector('.screen.active')?.id==='go'){const b=$('go'),y=b.scrollTop;renderGo();b.scrollTop=y;}
}
/* 가장 최근 달(오늘 이전)의 추천만, 순서대로 최대 6곳 */
function currentPicks(){
  const list=PICKS||[]; if(!list.length)return [];
  const months=[...new Set(list.map(p=>p.month))].sort().reverse();
  const latest=months.find(m=>m<=todayStr().slice(0,7))||months[0];
  return list.filter(p=>p.month===latest).slice(0,6);
}
function pickCard(p){
  return `<button class="pick-card" onclick="openPick('${TravelCore.jsText(p.id)}')"><span class="pk-region">${esc(p.region)}</span><b>${esc(p.title)}</b><span class="pk-reason">${esc(p.reason)}</span></button>`;
}
function openPick(id){
  const p=(PICKS||[]).find(x=>x.id===id); if(!p)return;
  const link=p.link?TravelCore.safeURL(p.link):'';
  openSheet(`<div class="grab"></div>
    <p class="muted small" style="margin:0 2px;font-weight:700;color:var(--brand-ink)">운영자가 고른 ${esc(p.month)} 추천 · ${esc(p.region)}</p>
    <h3 style="margin-top:2px">${esc(p.title)}</h3>
    <p class="rec-note-full">${esc(p.reason)}</p>
    ${link?`<button class="btn ghost sm" style="margin-top:10px" onclick="openExt('${TravelCore.jsText(link)}')">${svg('i-ext','ic')} 참고 링크</button>`:''}
    ${extLinks(p.title,p.region)}
    <button class="btn brand" style="margin-top:14px" onclick="closeOv();window.__editorialPlace={title:'${TravelCore.jsText(p.title)}',region:'${TravelCore.jsText(p.region)}',id:'pick_${TravelCore.jsText(p.id)}'};addEditorialToTrip()">${svg('i-pin','ic')} 내 여행 일정에 담기</button>
    <button class="btn ghost" style="margin-top:8px" onclick="closeOv();window.__tripSeed={title:'${TravelCore.jsText(p.title)} 여행',place:'${TravelCore.jsText(p.region+' · '+p.title)}',start:'',end:''};bumpPlaceStat({id:'pick_${TravelCore.jsText(p.id)}',region:'${TravelCore.jsText(p.region)}',title:'${TravelCore.jsText(p.title)}'});openCreateTrip()">${svg('i-plus','ic')} 이 곳으로 여행 만들기</button>
    <button class="btn ghost" style="margin-top:8px" onclick="closeOv();openMap('${TravelCore.jsText(p.title)}')">${svg('i-pin','ic')} 지도에서 보기</button>`);
}
/* 관리자 — 이달의 추천 관리 */
async function openAdminPicks(){
  if(!IS_ADMIN){toast('관리자만 볼 수 있어요.');return;}
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px">
      <b style="font-size:16px">${svg('i-star','ic')} 이달의 추천 관리</b>
      <button class="ibtn" onclick="closeOv();openAdmin()" aria-label="뒤로">${svg('i-left','ic')}</button></div>
    <div id="admPickBox">${aiBusy('불러오는 중…')}</div>`);
  const who=ME.uid; let list=[];
  try{ list=await window.FB.listPicks(); PICKS=list; PICKS_STATE='ok'; }
  catch(e){ const b=$('admPickBox'); if(b)b.innerHTML=`<div class="err">불러오지 못했습니다 (${esc((e&&e.code)||e)}). 보안 규칙 8판이 게시됐는지 확인해 주세요.</div>`; return; }
  if(ME.uid!==who)return; const box=$('admPickBox'); if(!box)return;
  const month=todayStr().slice(0,7);
  box.innerHTML=`<div class="admlist">${list.map(p=>`<div class="admrow" style="align-items:flex-start;gap:10px">
      <div style="flex:1;min-width:0"><b style="font-size:14px">${esc(p.title)}</b><div class="muted small" style="margin-top:2px">${esc(p.month)} · ${esc(p.region)} · 순서 ${esc(String(p.order||''))}</div><div class="small" style="margin-top:4px;overflow-wrap:anywhere">${esc(p.reason)}</div></div>
      <button class="ibtn" aria-label="수정" onclick="pickForm('${TravelCore.jsText(p.id)}')">${svg('i-edit','ic')}</button>
      <button class="ibtn" aria-label="삭제" onclick="adminDeletePick('${TravelCore.jsText(p.id)}')">${svg('i-trash','ic')}</button></div>`).join('')||'<p class="muted small" style="padding:10px 2px">아직 없어요. 아래에서 이달의 추천을 적어 주세요.</p>'}</div>
    <div id="pickFormBox"></div>
    <button class="btn brand sm" style="margin-top:12px" onclick="pickForm('')">${svg('i-plus','ic')} ${esc(month)} 추천 추가</button>
    <p class="muted small" style="margin:10px 2px 0">직접 다녀왔거나 믿을 만한 근거가 있는 곳만 적어 주세요. 이유는 사실 위주로 짧게. 가장 최근 달의 추천이 [여행 추천] 맨 위에 보여요.</p>`;
}
function pickForm(id){
  const p=(PICKS||[]).find(x=>x.id===id)||{title:'',region:'강원',reason:'',month:todayStr().slice(0,7),order:5,link:''};
  const box=$('pickFormBox'); if(!box)return;
  box.innerHTML=`<div class="card" style="margin-top:12px;text-align:left">
    <label class="fld" for="pkTitle">장소 이름</label><input class="input" id="pkTitle" maxlength="80" value="${esc(p.title)}">
    <div class="row" style="gap:8px"><div style="flex:1"><label class="fld" for="pkRegion">지역</label><select class="input" id="pkRegion">${REGION_LIST.map(r=>`<option ${r===p.region?'selected':''}>${r}</option>`).join('')}</select></div>
      <div style="flex:1"><label class="fld" for="pkMonth">달 (YYYY-MM)</label><input class="input" id="pkMonth" maxlength="7" value="${esc(p.month)}"></div>
      <div style="flex:0 0 72px"><label class="fld" for="pkOrder">순서</label><input class="input" id="pkOrder" type="number" min="1" max="9" value="${esc(String(p.order||5))}"></div></div>
    <label class="fld" for="pkReason">왜 추천하나요 (300자)</label><textarea class="input" id="pkReason" rows="3" maxlength="300">${esc(p.reason)}</textarea>
    <label class="fld" for="pkLink">참고 링크 (선택, 공식 안내 등)</label><input class="input" id="pkLink" value="${esc(p.link||'')}" placeholder="https://">
    <button class="btn brand" style="margin-top:10px" onclick="adminSavePick('${TravelCore.jsText(id)}')">${svg('i-check','ic')} 저장</button></div>`;
}
async function adminSavePick(id){
  const d={title:$('pkTitle').value.trim(),region:$('pkRegion').value,reason:$('pkReason').value.trim(),month:$('pkMonth').value.trim(),order:$('pkOrder').value,link:$('pkLink').value.trim()};
  if(!d.title){toast('장소 이름을 적어 주세요.');return;}
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.month)){toast('달은 2026-10 형식으로 적어 주세요.');return;}
  if(d.link&&!TravelCore.safeURL(d.link)){toast('링크는 http(s) 주소만 넣을 수 있어요.');return;}
  try{ await window.FB.savePick(id||'',d); PICKS=null; PICKS_STATE='idle'; toast('저장했어요'); openAdminPicks(); }
  catch(e){ toast('저장하지 못했어요: '+((e&&e.code)||e)); }
}
async function adminDeletePick(id){
  if(!confirm('이 추천을 지울까요?'))return;
  try{ await window.FB.deletePick(id); PICKS=null; PICKS_STATE='idle'; toast('지웠어요'); openAdminPicks(); }catch(e){ toast('지우지 못했어요'); }
}
/* 회원 추천 '도움돼요' — 한 사람이 한 번 */
async function voteRec(id){
  const r=(RECS||[]).find(x=>x.id===id); if(!r)return;
  if(r.mine){toast('내 추천에는 누를 수 없어요.');return;}
  if(MY_VOTES&&MY_VOTES.has(id)){toast('이미 도움돼요를 눌렀어요.');return;}
  if(needVerify('도움돼요를 누르려면'))return;
  const b=document.getElementById('voteBtn'); if(b)b.disabled=true;
  try{ const n=await window.FB.helpfulRec(id); r.helpful=n; (MY_VOTES=MY_VOTES||new Set()).add(id);
    if(b)b.innerHTML=svg('i-heart','ic')+' 도움돼요 '+n+' · 눌렀어요'; toast('고마워요. 추천이 더 위로 올라가요.'); }
  catch(e){ if(b)b.disabled=false; toast(e&&e.code==='travel/voted'?'이미 도움돼요를 눌렀어요.':(/permission|denied/i.test(String(e&&(e.code||e.message)))?'아직 준비 중이에요. 잠시 후 다시 시도해 주세요.':'누르지 못했어요. 연결을 확인해 주세요.')); }
}
/* 2026-09-30: '어디로 떠나볼까요?' 분위기 타일 — 장소 이름·소개의 낱말로 거릅니다 (주소는 제외: '부산'의 '산' 같은 오탐 방지) */
let goMood='';
const GO_MOODS=[
  ['바다','i-wave', /해변|해수욕장|바다|해안|섬|등대|포구|갯벌|해상|요트|방파제|비치|해파랑|낙조|일출|항구|해녀|해상케이블/],
  ['자연','i-tree', /산(?=[\s·(,)]|$)|산림|숲|계곡|호수|공원|정원|수목원|휴양림|둘레길|오름|폭포|습지|생태|국립공원|트레킹|자연|캠핑|천문대|동굴|온천/],
  ['도시','i-city', /시장|거리|골목|타워|전망대|야경|광장|카페|맛집|브루어리|스트리트|테마파크|놀이공원|워터파크|아쿠아리움|쇼핑|백화점|야시장|먹거리|랜드|파크/],
  ['문화','i-medal',/박물관|미술관|궁|사찰|사원|암자|한옥|유적|성곽|산성|읍성|서원|향교|전시|문화|기념관|역사|고택|가옥|종택|문학관|생가|마을|민속/],
];
function moodOf(name){return GO_MOODS.find(m=>m[0]===name)||null;}
/* '부산·울산·안산…' 같은 도시 이름의 '산'은 지우고 봅니다 (자연 분위기 오탐 방지) */
function moodMatch(mood,sp){if(!mood)return true;const text=(String(sp.title||'')+' '+String(sp.intro||'')).replace(/[부울안마군익경오아논서양괴예용송합노문일장성]산/g,'');return mood[2].test(text);}
function goSetMood(m){ goMood=(goMood===m)?'':m; goPlaceLimit=6; goRefreshPlaces(); }
const REGION_LIST=['서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주'];
let goRegion=null;                       // 지금 보고 있는 지역 (null = 추천)

function newsUrl(){ return (window.__newsUrl||'news/latest.json')+'?v='+new Date().toISOString().slice(0,10); }
async function loadNews(){
  if(NEWS_STATE==='loading'||NEWS_STATE==='ok')return;
  NEWS_STATE='loading';
  try{
    const r=await fetch(newsUrl(),{cache:'no-cache'});
    if(!r.ok)throw new Error('없음');
    NEWS=TravelCore.normalizeNews(await r.json()); NEWS_STATE='ok'; loadTrend();
  }catch(e){try{const r=await fetch('news/editorial.json');if(!r.ok)throw new Error('없음');NEWS=TravelCore.normalizeNews(await r.json());NEWS_STATE='ok';}catch(_){NEWS=null;NEWS_STATE='none';}}
  if(document.querySelector('.screen.active')&&document.querySelector('.screen.active').id==='go')renderGo();
}
/* 날짜 글자(20261003) → '10/3' */
function fdate(v){ return v&&v.length===8 ? (v.slice(0,4)!==String(new Date().getFullYear())?v.slice(0,4)+'/':'')+(+v.slice(4,6))+'/'+(+v.slice(6,8)) : ''; }
function todayYmd(){ const d=new Date(); return ''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'); }
/* 며칠짜리 행사인가 — 관광공사 자료에는 '왕궁수문장 교대의식'처럼
   1년 내내 하는 상설 프로그램이 축제와 섞여 옵니다(전체의 1/5).
   60일을 넘으면 '상시'로 보고 이번 달 축제와 나눠 보여 줍니다. */
function festDays(f){
  if(!f.start||!f.end)return 1;
  const D=v=>new Date(+v.slice(0,4),+v.slice(4,6)-1,+v.slice(6,8));
  const n=Math.round((D(f.end)-D(f.start))/86400000)+1;
  return isNaN(n)?1:n;
}
function isSeasonal(f){ return festDays(f)<=60; }
/* 지금 열리는 중인가 / 며칠 남았나 */
function festState(f){
  const t=todayYmd();
  if(f.end&&f.end<t)return {k:'past',label:'끝남'};
  if(f.start<=t)return {k:'now',label:'열리는 중'};
  const d=Math.round((new Date(f.start.slice(0,4),+f.start.slice(4,6)-1,+f.start.slice(6,8))-new Date(t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8)))/86400000);
  return {k:'soon',label:d<=7?`${d}일 뒤`:''};
}
/* ── 이 폰 안에서만 하는 개인화 ────────────────────────────── */
const grabRegions=txt=>REGION_LIST.filter(r=>String(txt||'').includes(r));
/* 앞으로 갈 여행들 — 지역과 기간을 같이 봅니다 */
function myTrips(){
  const t0=todayYmd();
  const upcoming=(TRIPS||[]).filter(t=>t.status!=='done'
    && String(t.end||t.start||'').replace(/-/g,'')>=t0);
  const act=(typeof sortTrips==='function')?sortTrips(upcoming):upcoming;
  return act.map(t=>({
    regions:[...new Set(grabRegions(t.place).concat(grabRegions(t.title)))],
    start:String(t.start||'').replace(/-/g,''), end:String(t.end||'').replace(/-/g,''),
  })).filter(x=>x.regions.length&&x.start);
}
function myRegions(){ const o=[]; myTrips().forEach(t=>o.push(...t.regions)); return [...new Set(o)]; }
/* 그 여행지에서, 그 기간에 실제로 겹치는 축제인가 */
function matchesMyTrip(f){
  return myTrips().some(t=>
    t.regions.includes(f.region) && f.start<=(t.end||t.start) && (f.end||f.start)>=t.start);
}
/* 다녀온 지역 — '완료'로 표시된 것뿐 아니라 날짜가 지난 여행도 포함합니다 */
function visitedRegions(){
  const t0=todayYmd();
  const past=(TRIPS||[]).filter(t=>t.status==='done'||String(t.end||'').replace(/-/g,'')<t0);
  const out=[];
  past.forEach(t=>out.push(...grabRegions(t.place),...grabRegions(t.title)));
  return [...new Set(out)];
}
/* ── 계절 추천 ────────────────────────────────────────────────
   여행 기록이 없는 분께는 '지금 계절에 가기 좋은 곳'을 권합니다.
   (관광공사 자료에 인기 순위가 없어 계절·지역의 일반적인 특징으로 정했습니다) */
const SEASON_PICK={
  봄:  [['전남','동백과 매화가 먼저 핍니다'],['경남','벚꽃이 이르게 옵니다'],['제주','유채가 한창이에요']],
  여름:[['강원','바다와 계곡이 같이 있어요'],['제주','물빛이 가장 좋을 때'],['부산','해수욕장과 도시를 함께']],
  가을:[['강원','단풍과 억새가 나란히'],['전북','고즈넉한 단풍길'],['경북','고택과 단풍을 같이']],
  겨울:[['강원','눈과 온천을 함께'],['충북','붐비지 않는 온천'],['부산','남쪽이라 덜 춥습니다']],
};
function seasonNow(){ const m=new Date().getMonth()+1;
  return m<=2||m===12?'겨울':(m<=5?'봄':(m<=8?'여름':'가을')); }
/* 이 사람에게 권할 지역 한 곳 + 왜 그런지 한 줄 */
function recommendRegion(been,spots){
  const has=r=>((spots||{})[r]||[]).length>0;
  /* ⚠ 다녀온 지역은 추천 대상에서 아예 뺍니다 (강원 다녀오셨으면 강원은 권하지 않습니다) */
  const ok=r=>has(r)&&!been.includes(r);
  const season=seasonNow(), picks=(SEASON_PICK[season]||[]).filter(([r])=>has(r));
  /* ① 여행 기록이 없으면 — 계절 추천 */
  if(!been.length){
    const [r,why]=picks[0]||['제주','어디로든 떠나기 좋아요'];
    return {region:r, head:`${season}엔 여기가 좋아요`, why, kind:'season'};
  }
  /* ② 기록이 있으면 — 이 계절 추천 중 '아직 안 가본 곳' */
  const fresh=picks.filter(([r])=>ok(r));
  if(fresh.length){ const [r,why]=fresh[0];
    return {region:r, head:'아직 안 가보신 곳', why:`${season}엔 ${why}`, kind:'new'}; }
  /* ③ 계절 추천을 다 가보셨으면 — 안 가본 지역 아무 곳이나(날마다 바뀝니다) */
  const notBeen=REGION_LIST.filter(ok);
  if(notBeen.length){
    const r=notBeen[Math.floor(Date.now()/86400000)%notBeen.length];
    return {region:r, head:'아직 안 가보신 곳', why:`${been.length}곳을 다녀오셨네요. 여기는 어떠세요`, kind:'new'};
  }
  /* ④ 갈 만한 곳을 다 다니셨을 때만 — '다시'라고 분명히 밝힙니다 */
  const [r,why]=picks[0]||[been[0],''];
  return {region:r, head:`${season}에 다시 가볼 만한 곳`,
    why:`가볼 만한 곳은 다 다녀오셨네요. ${why}`, kind:'again'};
}
function hasStudentTrip(){ return (TRIPS||[]).some(t=>t.hasStudent); }

/* ── 숙소 가까운 순 (2026-09-29) ──
   이 지역으로 갈 예정인 여행에서 숙소(없으면 장소가 적힌 첫 일정)를 기준점으로 삼습니다.
   좌표는 카카오 검색으로 그때그때 구해 메모리(geoCache)에만 둡니다 — 저장하지 않습니다. */
function goAnchorFor(region){
  const t0=todayYmd();
  const trips=(TRIPS||[]).filter(t=>t.status!=='done'&&String(t.end||t.start||'').replace(/-/g,'')>=t0
    &&(grabRegions(t.place).includes(region)||grabRegions(t.title).includes(region)));
  for(const t of (typeof sortTrips==='function'?sortTrips(trips):trips)){
    const items=(t.days||[]).flatMap(d=>d.items||[]);
    const it=items.find(i=>i.cat==='stay'&&(i.place||i.title))||items.find(i=>i.place);
    if(it)return {name:String(it.place||it.title).trim(),kind:it.cat==='stay'?'숙소':'일정',trip:t.title};
  }
  return null;
}
function kmLabelShort(km){ return km==null?'':(km<1?Math.round(km*1000)+'m':(km<10?km.toFixed(1):Math.round(km))+'km'); }
function goSetSort(s){ goSort=s; goRefreshPlaces(); }
/* 회원 추천 불러오기 — 공개(검수 통과)된 것만 서버가 내려줍니다 */
async function loadRecs(){
  if(RECS_STATE==='loading'||RECS_STATE==='ok')return;
  if(!window.FB||!window.FB.listRecs){RECS_STATE='none';return;}
  RECS_STATE='loading';
  try{ RECS=await window.FB.listRecs(); RECS_STATE='ok'; }
  catch(e){ RECS=[]; RECS_STATE='none'; console.warn('[회원 추천] 불러오기 실패:',e&&e.code||e); }
  if(document.querySelector('.screen.active')?.id==='go'){const box=$('go'),y=box.scrollTop;renderGo();box.scrollTop=y;}
}

function renderGo(){
  const box=$('go'); if(!box)return;
  if(NEWS_STATE==='idle'){ loadNews(); }
  if(NEWS_STATE==='idle'||NEWS_STATE==='loading'){
    box.innerHTML=`<div class="gohead"><b>이번 달 여행 소식</b><span>불러오는 중…</span></div>
      <div class="goskel"></div><div class="goskel"></div>`;
    return;
  }
  if(NEWS_STATE==='none'||!NEWS){
    box.innerHTML=`<div class="empty">
      <div class="big">${svg('i-compass','ic')}</div>
      <h2 style="margin:0 0 6px;font-size:19px">여행 소식을 불러오지 못했어요</h2>
      <p class="muted small" style="margin:0 auto;max-width:290px">인터넷 연결을 확인한 뒤 다시 시도해 주세요. 내 여행의 일정은 계속 확인할 수 있어요.</p>
      <button class="btn ghost sm" style="margin:18px auto 0;width:auto" onclick="NEWS_STATE='idle';renderGo()">${svg('i-info','ic')} 다시 확인</button></div>`;
    return;
  }

  const s=goState();
  const {grouped,rec,pickR,data,anchor,ageo,km,mood,shown,moodRegions}=s;
  /* 숙소 기준 거리 — 좌표가 이미 있으면 바로, 없으면 한 번만 검색해 두고 장소 부분만 다시 그립니다 */
  if(anchor&&ageo===undefined&&goAnchorTried!==anchor.name&&kakaoReady){
    goAnchorTried=anchor.name;
    geocodeSafe(anchor.name,4000).then(g=>{ if(g&&g!=='timeout'&&document.querySelector('.screen.active')?.id==='go')goRefreshPlaces(); });
  }
  const festivals=data.festivals.slice(0,goFestivalLimit);
  /* 같은 곳을 여러 회원이 추천했으면 한 장으로 묶고 많이 추천된 곳부터 (최근 순은 그다음) */
  const recG=recGroups((RECS||[]).filter(r=>r.region===pickR));
  const recs=[...recG.values()].map(g=>({...g[0],count:g.length,helpful:g.reduce((n,x)=>n+(Number(x.helpful)||0),0)}))
    .sort((a,b)=>(b.count-a.count)||(b.helpful-a.helpful)||String(b.createdAt).localeCompare(String(a.createdAt)));
  if(RECS_STATE==='idle')loadRecs();
  if(PICKS_STATE==='idle')loadPicks();
  if(!data.editorial)loadPlaceStats(pickR);
  const picks=currentPicks();
  const fcard=f=>{
    const state=festState(f);
    return `<button class="fcard" data-region="${esc(f.region)}" onclick="openFestival('${TravelCore.jsText(f.id)}')">
      <span class="fimg" style="background-image:url('${TravelCore.safeImage(f.thumb||f.img)}')">${state.k==='now'?'<i class="now">열리는 중</i>':state.label?`<i>${esc(state.label)}</i>`:''}</span>
      <span class="ftx"><b>${esc(f.title)}</b><em>${fdate(f.start)}${f.end!==f.start?' – '+fdate(f.end):''}</em>${matchesMyTrip(f)?'<small class="trip-match">내 여행 날짜와 맞아요</small>':''}</span></button>`;
  };
  const month=String(NEWS.month||'').slice(0,7), stale=month&&month<todayStr().slice(0,7);
  box.innerHTML=`<header class="page-lead go-lead"><span class="section-label">국내 여행 아이디어</span>
      <h2>다음 여행, 어디로 갈까요?</h2><p>갈 만한 곳부터 그 지역의 축제까지, 가볍게 둘러보세요.</p></header>
    ${picks.length?`<section class="picks-section" aria-label="이달의 추천">
      <div class="section-heading"><h3>${esc(String(parseInt(picks[0].month.slice(5),10)||''))}월, 운영자가 고른 곳</h3><span class="muted small">사람이 직접 골랐어요</span></div>
      <div class="pick-list">${picks.map(pickCard).join('')}</div>
    </section>`:''}
    ${data.editorial?'':`<section class="mood-pick" aria-label="분위기로 고르기">
      <div class="section-heading"><h3>어디로 떠나볼까요?</h3><span id="moodHead">${goMood?`<button class="lnk" onclick="goSetMood('')">전체 보기</button>`:'<span class="muted small">분위기로 고르기</span>'}</span></div>
      <div class="mood-tiles">${GO_MOODS.map(([m,ic])=>`<button class="mood${goMood===m?' on':''}" data-mood="${m}" aria-pressed="${goMood===m}" onclick="goSetMood('${m}')">${svg(ic,'ic')}<span>${m}</span></button>`).join('')}</div>
      <div class="mood-regions">${goMoodRegionsHtml(s)}</div>
    </section>`}
    <div class="region-picker"><label for="goRegionSelect">여행 지역</label><select class="input" id="goRegionSelect" onchange="goPick(this.value)">${REGION_LIST.map(r=>`<option value="${r}" ${r===pickR?'selected':''}>${r}</option>`).join('')}</select></div>
    <div class="season-regions"><span>${esc(seasonNow())} 추천</span>${(SEASON_PICK[seasonNow()]||[]).filter(([r])=>(grouped?.[r]||[]).length).map(([r])=>`<button class="rchip${r===pickR?' on':''}" aria-pressed="${r===pickR}" onclick="goPick('${r}')">${r}</button>`).join('')}</div>
    <section class="go-places" aria-labelledby="goPlacesTitle">${goPlacesHtml(s)}</section>
    ${data.courses.length?`<section class="course-section" aria-labelledby="goCoursesTitle">
      <div class="section-heading"><h3 id="goCoursesTitle">관광공사 추천 코스</h3><span class="muted small">${data.courses.length}개</span></div>
      <p class="muted small go-reason">한국관광공사가 묶어 둔 ${esc(pickR)} 코스예요. 고르면 코스의 장소들이 일정으로 바로 들어가요.</p>
      <div class="course-list">${data.courses.map(c=>`<button class="course-card" onclick="openCourse('${TravelCore.jsText(pickR)}','${TravelCore.jsText(c.id)}')">
        <span class="cimg" style="${(c.thumb||c.img)?`background-image:url('${TravelCore.safeImage(c.thumb||c.img)}')`:''}"></span>
        <span class="ctx"><b>${esc(c.title)}</b><em>${c.spots.length}곳${c.taketime?' · '+esc(c.taketime):''}${c.distance?' · '+esc(c.distance):''}</em>${c.spots.length?`<span>${esc(c.spots.map(s=>s.name).join(' → '))}</span>`:''}</span></button>`).join('')}</div>
    </section>`:''}
    <section class="member-recs" aria-labelledby="goRecsTitle">
      <div class="section-heading"><h3 id="goRecsTitle">회원이 다녀온 곳</h3><span class="muted small">${RECS_STATE==='loading'?'불러오는 중':RECS_STATE==='ok'?recs.length+'곳':''}</span></div>
      <p class="muted small go-reason">여행을 다녀온 회원이 직접 추천한 장소예요. 이름·연락처 없이 장소와 이유만 올릴 수 있고, 운영자 검수를 거쳐 공개돼요.</p>
      <div class="rec-list">${recs.slice(0,goRecLimit).map(recCard).join('')||`<p class="go-empty">${RECS_STATE==='loading'?'회원 추천을 불러오는 중이에요.':RECS_STATE==='none'?'회원 추천은 아직 준비 중이에요.':'아직 '+esc(pickR)+' 추천이 없어요. 다녀온 여행에서 좋았던 곳을 첫 번째로 추천해 보세요.'}</p>`}</div>
      ${recs.length>goRecLimit?`<button class="btn ghost sm go-more" onclick="goMoreRecs()">추천 더 보기 · ${Math.min(goRecLimit,recs.length)}/${recs.length}</button>`:''}
      ${RECS_STATE!=='none'&&doneTrips().length?`<button class="btn ghost sm go-more" onclick="openRecCompose()">${svg('i-plus','ic')} 내가 다녀온 곳 추천하기</button>`:''}
    </section>
    <section class="region-festivals" aria-labelledby="goFestivalsTitle">
      <div class="section-heading"><h3 id="goFestivalsTitle">${esc(pickR)}의 축제·행사</h3><span class="muted small">${data.editorial?'연결 필요':data.festivals.length+'개'}</span></div>
      ${!data.editorial?`<p class="muted small go-reason">${esc(pickR)}에서 진행 중이거나 앞으로 열릴 행사예요.</p>`:''}
      <div class="flist">${festivals.map(fcard).join('')||`<p class="go-empty">${data.editorial?'지금은 축제 정보를 불러오지 못했어요.':'현재 수집된 '+esc(pickR)+'의 예정된 축제·행사가 없어요.'}<br>${data.editorial?'장소 아이디어는 계속 둘러볼 수 있어요.':'지역을 바꾸면 다른 곳의 소식을 볼 수 있어요.'}</p>`}</div>
      ${data.festivals.length>festivals.length?`<button class="btn ghost sm go-more" id="goFestivalMore" onclick="goShowMore('festivals')">${esc(pickR)} 행사 더 보기 · ${festivals.length}/${data.festivals.length}</button>`:''}
    </section>
    ${NEWS.collectionWarnings?.length?'<p class="muted small go-source">일부 장소는 이전 수집 정보를 함께 보여드려요.</p>':''}
    ${stale?`<div class="news-stale">${esc(month)}에 수집한 정보예요. 최신 운영 여부는 주최 측에서 확인해 주세요.</div>`:''}
    <p class="muted small go-source">${data.editorial?'공식 관광 안내를 참고한 기본 여행 아이디어예요. 카드 사진은 분위기 이미지로 실제 장소와 다를 수 있어요.':'사진·정보: 한국관광공사 TourAPI · '+esc(NEWS.madeAt||month)+' 수집'}${TREND?'<br>2030 관심: 네이버 데이터랩 검색어 트렌드('+esc(TREND.ages)+') · '+esc(TREND.madeAt)+' 계산':''}${NEWS.crowdInfo?'<br>붐빔 예상: 한국관광공사 관광지 집중률 예측(KT 통신 데이터)':''}<br>운영시간·요금·행사 일정은 방문 전 공식 안내를 확인해 주세요.</p>`;
}
/* 화면에 필요한 값을 한 번에 계산 — 전체 그리기(renderGo)와 부분 갱신(goRefreshPlaces)이 같이 씁니다 (2026-09-30) */
function goState(){
  const grouped=NEWS.kind==='editorial'
    ? Object.fromEntries(REGION_LIST.map(r=>[r,NEWS.places.filter(p=>p.region===r)])) : NEWS.spots;
  const rec=recommendRegion(visitedRegions(),grouped);
  const pickR=REGION_LIST.includes(goRegion)?goRegion:rec.region;
  const data=TravelCore.discoveryFor(NEWS,pickR,todayYmd(),goTheme);
  const anchor=data.editorial?null:goAnchorFor(pickR);
  const ageo=anchor?geoCache[anchor.name]:undefined;
  const km=new Map();
  if(ageo&&ageo.lat)data.places.forEach(sp=>{const d=TravelCore.distanceKm(ageo,sp);if(d!=null)km.set(sp.id,d);});
  const cnt=sp=>placeCount(pickR,sp.id);
  const ordered=(goSort==='near'&&km.size)?data.places.slice().sort((a,b)=>(km.has(a.id)?km.get(a.id):1e9)-(km.has(b.id)?km.get(b.id):1e9))
    :(goSort==='popular'?data.places.slice().sort((a,b)=>cnt(b)-cnt(a)):data.places);
  const anyStats=!data.editorial&&PLACE_STATS_REGION===pickR&&data.places.some(sp=>cnt(sp)>0);
  /* 분위기 타일이 켜져 있으면 그 분위기의 장소만 (자료 파일 안에서만 거릅니다) */
  const mood=data.editorial?null:moodOf(goMood);
  const shown=mood?ordered.filter(sp=>moodMatch(mood,sp)):ordered;
  const moodRegions=mood?REGION_LIST.map(r=>[r,(grouped[r]||[]).filter(sp=>!['38','32','25'].includes(String(sp.contentTypeId||''))&&moodMatch(mood,sp)).length]).filter(x=>x[1]>0&&x[0]!==pickR).sort((a,b)=>b[1]-a[1]).slice(0,5):[];
  return {grouped,rec,pickR,data,anchor,ageo,km,mood,shown,moodRegions,anyStats};
}
/* 타일 아래 한 줄 — 분위기를 안 골랐을 때도 같은 높이를 차지해 화면이 출렁이지 않습니다 */
function goMoodRegionsHtml(s){
  if(!s.mood)return '<span class="muted small">분위기를 고르면 그 분위기가 많은 지역도 알려 드려요</span>';
  return `<span>${esc(goMood)} 분위기가 많은 곳</span>`+(s.moodRegions.map(([r,n])=>`<button class="rchip" onclick="goPick('${r}')">${r} <i>${n}</i></button>`).join('')||'<span class="muted small">다른 지역에도 아직 없어요</span>');
}
/* '이런 곳은 어때요?' 섹션 안쪽 — 분위기·종류·정렬·더 보기는 이 부분만 다시 그립니다 (사진이 다시 뜨며 울렁이던 문제) */
function goPlacesHtml(s){
  const {data,rec,pickR,anchor,km,mood,shown,anyStats}=s, spots=shown.slice(0,goPlaceLimit);
  return `      <div class="section-heading"><h3 id="goPlacesTitle">${mood?esc(pickR)+'의 '+esc(goMood)+' 분위기':esc(pickR)+', 이런 곳은 어때요?'}</h3><span class="muted small">${mood?shown.length+'곳':data.total+'곳'}</span></div>
      ${!goRegion?`<p class="muted small go-reason">${esc(rec.why)}</p>`:''}
      ${data.themes.length>2?`<div class="go-themes" aria-label="장소 종류">${data.themes.map(t=>`<button class="rchip${t===goTheme?' on':''}" aria-pressed="${t===goTheme}" onclick="goChooseTheme('${TravelCore.jsText(t)}')">${esc(t)}</button>`).join('')}</div>`:''}
      ${(km.size||anyStats)?`<div class="go-near">${km.size?`${svg(anchor.kind==='숙소'?'i-bed':'i-pin')}<span>${esc(anchor.kind)} <b>${esc(anchor.name)}</b> 기준</span>`:`${svg('i-users')}<span>정렬</span>`}<button class="rchip${goSort==='basic'?' on':''}" aria-pressed="${goSort==='basic'}" onclick="goSetSort('basic')">기본</button>${anyStats?`<button class="rchip${goSort==='popular'?' on':''}" aria-pressed="${goSort==='popular'}" onclick="goSetSort('popular')">많이 담은 순</button>`:''}${km.size?`<button class="rchip${goSort==='near'?' on':''}" aria-pressed="${goSort==='near'}" onclick="goSetSort('near')">가까운 순</button>`:''}</div>`:''}
      ${!mood&&goTheme==='전체'?trendStripHtml(data.places,pickR):''}
      <div class="place-grid">${spots.map(sp=>`<button class="place-card" data-place-id="${esc(sp.id)}" onclick="${data.editorial?`openEditorial('${TravelCore.jsText(sp.id)}')`:`openSpot('${TravelCore.jsText(pickR)}','${TravelCore.jsText(sp.id)}')`}">
        <span class="place-photo">${(sp.img||sp.thumb||sp.image)?`<img src="${TravelCore.safeImage(sp.img||sp.thumb||sp.image)}" alt="" loading="lazy" decoding="async">`:svg('i-pin','ic')}${trendOf(sp)?.up?`<i class="trend-badge">${svg('i-trend')} 2030 관심 ${pctUp(trendOf(sp).g)}</i>`:''}</span>
        <span class="place-copy"><small>${esc(data.editorial?sp.tag:TravelCore.placeTheme(sp))}${sp.pet===true?' · 반려동물 OK':''}${sp.stroller===true?' · 유모차 OK':''}</small>${placeSignals(sp,pickR)}<b>${esc(sp.title)}</b>${sp.intro?`<span class="place-intro">${esc(sp.intro)}</span>`:''}<em>${esc((sp.addr||sp.region||pickR).split(' ').slice(0,3).join(' '))}${km.has(sp.id)?` · <span class="place-dist">${esc(anchor.kind)}에서 ${kmLabelShort(km.get(sp.id))}</span>`:''}</em></span></button>`).join('')||`<p class="go-empty">${mood?esc(pickR)+'에는 '+esc(goMood)+' 분위기로 모은 장소가 아직 없어요. 위의 다른 지역을 눌러 보세요.':'이 지역의 장소 정보를 준비하고 있어요. 다른 지역도 둘러보세요.'}</p>`}</div>
      ${shown.length>spots.length?`<button class="btn ghost sm go-more" id="goPlaceMore" onclick="goShowMore('places')">장소 더 보기 · ${spots.length}/${shown.length}</button>`:''}
`;
}
function goRefreshPlaces(){
  const box=$('go'); if(!box||NEWS_STATE!=='ok'||!NEWS)return;
  const s=goState();
  box.querySelectorAll('.mood-tiles .mood').forEach(b=>{const on=b.dataset.mood===goMood;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  const head=box.querySelector('#moodHead'); if(head)head.innerHTML=goMood?`<button class="lnk" onclick="goSetMood('')">전체 보기</button>`:'<span class="muted small">분위기로 고르기</span>';
  const mr=box.querySelector('.mood-regions'); if(mr)mr.innerHTML=goMoodRegionsHtml(s);
  const sec=box.querySelector('.go-places'); if(sec)sec.innerHTML=goPlacesHtml(s); else renderGo();
}
function goMoreRecs(){ const box=$('go'),y=box?box.scrollTop:0; goRecLimit+=6; renderGo(); if(box)box.scrollTop=y; }
let goTheme='전체',goPlaceLimit=6,goFestivalLimit=3;
/* 지역 고르기.
   ⚠ 예전에는 고른 뒤 드롭다운에 포커스를 줘서 휴대폰에서 '지역 선택' 창이 저절로 열렸고,
     화면까지 맨 위로 튕겼습니다. 이제 보던 자리에서 내용만 바뀝니다. */
function goPick(r){
  if(!REGION_LIST.includes(r))return;
  const box=$('go'), keep=box?box.scrollTop:0;
  goRegion=r;goTheme='전체';goPlaceLimit=6;goFestivalLimit=3;goRecLimit=4;goSort='basic';
  renderGo();
  if(box)box.scrollTop=keep;                       /* 보던 위치 유지 */
  const sel=$('goRegionSelect'); if(sel)sel.value=r;   /* 드롭다운 값만 맞추고 열지는 않음 */
}
function goChooseTheme(theme){
  goTheme=theme;goPlaceLimit=6;const box=$('go'),x=box.querySelector('.go-themes')?.scrollLeft||0;
  goRefreshPlaces();const chips=box.querySelector('.go-themes');if(chips){chips.scrollLeft=x;chips.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});}
}
function goShowMore(kind){
  const box=$('go'),y=box.scrollTop;
  const selector=kind==='places'?'.place-card':'.fcard',count=box.querySelectorAll(selector).length;
  if(kind==='places'){goPlaceLimit+=6;goRefreshPlaces();}else{goFestivalLimit+=3;renderGo();}
  const next=box.querySelectorAll(selector)[count];if(next)next.focus({preventScroll:true});
  box.scrollTop=y;
}

/* 축제 하나 자세히 — 바로 '여행 만들기'로 이어집니다 */
function openFestival(id){
  const f=((NEWS&&NEWS.festivals)||[]).find(x=>String(x.id)===String(id)); if(!f)return;
  const st=festState(f);
  openSheet(`<div class="grab"></div>
    ${f.img?`<div class="fbig" style="background-image:url('${TravelCore.safeImage(f.img)}')"></div>`:''}
    <h3 style="margin-top:12px">${esc(f.title)}</h3>
    <div class="menu" style="margin-top:10px">
      <div class="mrow" style="cursor:default">${svg('i-cal')}<span class="mtx"><b>${
        `${fdate(f.start)}${f.end&&f.end!==f.start?' – '+fdate(f.end):''}`
      }</b>${st.label?`<em>${esc(st.label)}</em>`:''}</span></div>
      ${f.addr?`<div class="mrow" style="cursor:default">${svg('i-pin')}<span class="mtx"><b>${esc(f.addr)}</b></span></div>`:''}
      ${f.tel?`<a class="mrow" href="tel:${esc(f.tel)}">${svg('i-info')}<span class="mtx"><b>${esc(f.tel)}</b><em>주최 측에 확인</em></span>${svg('i-right','mch')}</a>`:''}
    </div>
    <button class="btn brand" style="margin-top:14px" onclick="closeOv();tripFromFestival('${TravelCore.jsText(f.id)}')">
      ${svg('i-plus','ic')} 이 축제로 여행 만들기</button>
    ${f.addr?`<button class="btn ghost sm" style="margin-top:8px" onclick="closeOv();openMap('${TravelCore.jsText(f.title)}')">${svg('i-pin','ic')} 지도에서 보기</button>`:''}
    <p class="muted small" style="margin:12px 2px 0">표시된 기간 중 세부 진행일·시간은 주최 측 안내를 확인해 주세요.<br>사진·정보: 한국관광공사</p>`);
}
function openSpot(region,id){
  const sp=(((NEWS&&NEWS.spots)||{})[region]||[]).find(x=>String(x.id)===String(id)); if(!sp)return;
  /* 2026-09-29: 이용시간·쉬는 날·주차·문의·반려동물·유모차·대표메뉴·사진 여러 장 (자료가 있을 때만 줄이 생깁니다) */
  const fact=(icon,label,val,html)=>val?`<li>${svg(icon,'ic')}<b>${label}</b>${html||esc(val)}</li>`:'';
  const facts=[
    fact('i-clock','이용시간',sp.hours), fact('i-cal','쉬는 날',sp.closed),
    sp.menu?fact('i-star','대표 메뉴',sp.menu):'', fact('i-car','주차',sp.parking),
    sp.pet!==null&&sp.pet!==undefined?fact('i-heart','반려동물',sp.pet?'동반 가능'+(sp.petText&&!/^가능$/.test(sp.petText)?' · '+sp.petText:''):'동반 불가'):'',
    sp.stroller!==null&&sp.stroller!==undefined?fact('i-users','유모차',sp.stroller?'대여·이용 가능':'이용 어려움'):'',
    sp.tel?fact('i-info','문의',sp.tel,`<a href="tel:${esc(sp.tel.replace(/[^\d+-]/g,''))}">${esc(sp.tel)}</a>`):'',
    sp.crowd&&(crowdKind(sp.crowd)||sp.crowd.peak)?fact('i-users','붐빔 정보',crowdText(sp.crowd)):'',
    trendOf(sp)?fact('i-trend','2030 관심',trendText(trendOf(sp))):'',
    recCountOf(region,sp.title)?fact('i-heart','회원 추천',recCountOf(region,sp.title)+'명이 추천했어요'):'',
  ].join('');
  const pics=(sp.images||[]).length?`<div class="spot-pics" aria-label="사진">${sp.images.map(u=>`<img src="${TravelCore.safeImage(u)}" alt="" loading="lazy" decoding="async">`).join('')}</div>`:'';
  openSheet(`<div class="grab"></div>
    ${sp.img?`<div class="fbig" style="background-image:url('${TravelCore.safeImage(sp.img)}')"></div>`:''}
    <p class="muted small" style="margin:12px 2px 0;font-weight:700;color:var(--brand-ink)">${esc(TravelCore.placeTheme(sp))}</p>
    <h3 style="margin-top:2px">${esc(sp.title)}</h3>
    ${sp.intro?`<p class="spot-intro">${esc(sp.intro)}</p>`:''}
    ${sp.addr?`<p class="muted small" style="margin:4px 2px 0">${svg('i-pin')} ${esc(sp.addr)}</p>`:''}
    ${facts?`<ul class="spot-facts">${facts}</ul>`:''}
    ${pics}
    ${placeCount(region,sp.id)?`<p class="muted small" style="margin:10px 2px 0">${svg('i-users')} 회원들이 이 곳을 일정에 <b>${placeCount(region,sp.id)}번</b> 담았어요</p>`:''}
    ${extLinks(sp.title,region)}
    <button class="btn brand" style="margin-top:14px" onclick="closeOv();window.__editorialPlace={title:'${TravelCore.jsText(sp.title)}',region:'${TravelCore.jsText(region)}',id:'${TravelCore.jsText(sp.id)}'};addEditorialToTrip()">${svg('i-pin','ic')} 내 여행 일정에 담기</button>
    <button class="btn ghost" style="margin-top:8px" onclick="closeOv();openMap('${TravelCore.jsText(sp.title)}')">${svg('i-pin','ic')} 지도에서 보기</button>
    <p class="muted small" style="margin:12px 2px 0">사진·정보: 한국관광공사 · 이용시간·요금은 방문 전 확인해 주세요.${sp.crowd&&(crowdKind(sp.crowd)||sp.crowd.peak)?'<br>붐빔 정보: 관광공사 관광지 집중률 예측(KT 통신 데이터, 앞으로 30일). 이 장소의 평일과 주말을 비교한 값이라, 다른 장소와 붐빔 정도를 비교하는 숫자는 아니에요.':''}${trendOf(sp)?'<br>2030 관심: 네이버 데이터랩 '+esc(TREND.ages)+' 검색량, 최근 4주와 그 전 8주 비교.':''}</p>`);
}
/* 붐빔·관심·회원 추천을 카드 한 줄로 (근거가 있는 것만) */
function placeSignals(sp,region){
  const out=[];
  const ck=crowdKind(sp.crowd); if(ck)out.push(`<span class="sig crowd-${ck}">${CROWD_LABEL[ck]}</span>`);
  const n=recCountOf(region,sp.title); if(n)out.push(`<span class="sig rec">회원 추천 ${n}</span>`);
  const c=placeCount(region,sp.id); if(c)out.push(`<span class="sig pop">일정에 ${c}번 담김</span>`);
  return out.length?`<span class="place-sigs">${out.join('')}</span>`:'';
}
function recCountOf(region,title){ if(!RECS||!RECS.length)return 0; const k=recKey(region,title); return RECS.filter(r=>recKey(r.region,r.title)===k).length; }
function crowdText(c){
  const k=crowdKind(c), pct=(a,b)=>Math.round((a/b-1)*100);
  const wk=k==='we'?`주말이 평일보다 약 ${pct(c.we,c.wd)}% 더 붐벼요`:k==='wd'?`평일이 주말보다 약 ${pct(c.wd,c.we)}% 더 붐벼요`:k==='even'?'평일과 주말이 비슷해요':'';
  const dow=v=>'일월화수목금토'[new Date(+v.slice(0,4),+v.slice(4,6)-1,+v.slice(6,8)).getDay()];
  const peak=c.peak?`가장 붐비는 날 ${fdate(c.peak)}(${dow(c.peak)})`:'';
  return '앞으로 30일 · '+[wk,peak].filter(Boolean).join(' · ');
}
function trendText(t){
  if(t.up)return `19~34세 검색이 최근 4주 ${pctUp(t.g)} 늘었어요`;
  if(t.g!=null&&t.g<0.8)return '19~34세 검색이 최근 줄었어요';
  return '19~34세 검색이 꾸준해요';
}
/* '요즘 2030이 찾는 곳' — 관심이 늘어난 곳만(근거 있는 것만). 없으면 줄 자체를 그리지 않습니다 */
function trendStripHtml(places,region){
  if(!TREND)return '';
  const up=places.filter(sp=>trendOf(sp)?.up).sort((a,b)=>(trendOf(b).g||0)-(trendOf(a).g||0)).slice(0,6);
  if(!up.length)return '';
  return `<div class="trend-strip" aria-label="요즘 2030이 찾는 곳"><span class="ts-head">${svg('i-trend')} 요즘 2030이 더 찾는 곳</span>
    <div class="ts-list">${up.map(sp=>`<button class="ts-chip" onclick="openSpot('${TravelCore.jsText(region)}','${TravelCore.jsText(sp.id)}')"><b>${esc(sp.title)}</b><i>${pctUp(trendOf(sp).g)}</i></button>`).join('')}</div></div>`;
}
/* 관광공사 추천 코스 하나 — 장소 목록 + [이 코스로 여행 만들기] */
function openCourse(region,id){
  const c=(((NEWS&&NEWS.courses)||{})[region]||[]).find(x=>String(x.id)===String(id)); if(!c)return;
  openSheet(`<div class="grab"></div>
    ${c.img?`<div class="fbig" style="background-image:url('${TravelCore.safeImage(c.img)}')"></div>`:''}
    <p class="muted small" style="margin:12px 2px 0;font-weight:700;color:var(--brand-ink)">추천 코스 · ${esc(region)}</p>
    <h3 style="margin-top:2px">${esc(c.title)}</h3>
    ${(c.taketime||c.distance)?`<p class="muted small" style="margin:4px 2px 0">${c.taketime?svg('i-clock')+' '+esc(c.taketime):''}${c.taketime&&c.distance?' · ':''}${c.distance?esc(c.distance):''}</p>`:''}
    ${c.intro?`<p class="spot-intro">${esc(c.intro)}</p>`:''}
    <ol class="course-stops">${c.spots.map(s=>`<li><div><b>${esc(s.name)}</b>${s.intro?`<span>${esc(s.intro)}</span>`:''}</div></li>`).join('')}</ol>
    <button class="btn brand" style="margin-top:14px" onclick="closeOv();tripFromCourse('${TravelCore.jsText(region)}','${TravelCore.jsText(c.id)}')">${svg('i-plus','ic')} 이 코스로 여행 만들기</button>
    <p class="muted small" style="margin:12px 2px 0">코스의 장소가 하루 4곳씩 일정에 들어가요. 시간과 순서는 만든 뒤 자유롭게 고칠 수 있어요.<br>사진·정보: 한국관광공사</p>`);
}
function tripFromCourse(region,id){
  const c=(((NEWS&&NEWS.courses)||{})[region]||[]).find(x=>String(x.id)===String(id)); if(!c)return;
  window.__tripSeed={title:c.title,place:region,start:'',end:'',items:c.spots.map(s=>({title:s.name,place:s.name,sub:s.intro||''}))};
  openCreateTrip();
}
/* ── 회원 추천 '다녀온 곳' ── */
function recCard(r){
  const cat=CAT[r.cat]||CAT.plan;
  return `<button class="rec-card" onclick="openRec('${TravelCore.jsText(r.id)}')"><span class="rec-ic" style="color:${cat.color}">${svg(cat.icon,'ic')}</span>
    <span><b>${esc(r.title)}</b><span class="rec-note">${esc(r.note)}</span>${recThumbs(r)}<em>${r.count>1?`<b class="rec-count">회원 ${r.count}명 추천</b> · `:''}${r.helpful?`${svg('i-heart')} ${r.helpful} · `:''}${r.month}월에 다녀왔어요 · ${esc(cat.name)}${r.mine?' · 내 추천':''}</em></span></button>`;
}
function openRec(id){
  const r=(RECS||[]).find(x=>x.id===id); if(!r)return;
  const cat=CAT[r.cat]||CAT.plan;
  openSheet(`<div class="grab"></div>
    <p class="muted small" style="margin:0 2px;font-weight:700;color:var(--brand-ink)">회원 추천 · ${esc(r.region)} · ${esc(cat.name)}</p>
    <h3 style="margin-top:2px">${esc(r.title)}</h3>
    <p class="rec-note-full">${esc(r.note)}</p>
    ${(()=>{const others=(RECS||[]).filter(x=>x.id!==r.id&&recKey(x.region,x.title)===recKey(r.region,r.title));
      return others.length?`<div class="rec-others"><b>이곳을 추천한 다른 회원 ${others.length}명</b>${others.slice(0,5).map(x=>`<p>“${esc(x.note)}” <em>${x.month}월</em></p>`).join('')}</div>`:'';})()}
    ${(r.thumbs||[]).length?`<div class="spot-pics rec-pics" id="recPics">${r.thumbs.map((t,i)=>`<img src="${TravelCore.safeImage(t)}" alt="" data-i="${i}" onclick="openRecPhotoBig(this)">`).join('')}</div>`:''}
    <p class="muted small" style="margin:8px 2px 0">${r.month}월에 다녀온 회원의 추천이에요. 운영시간·요금은 바뀔 수 있으니 방문 전 확인해 주세요.</p>
    ${r.mine?`<p class="muted small" style="margin:8px 2px 0">${svg('i-heart')} 도움돼요 ${r.helpful||0}</p>`:`<button class="btn ghost sm" id="voteBtn" style="margin-top:10px" ${MY_VOTES&&MY_VOTES.has(r.id)?'disabled':''} onclick="voteRec('${TravelCore.jsText(r.id)}')">${svg('i-heart','ic')} 도움돼요 ${r.helpful||0}${MY_VOTES&&MY_VOTES.has(r.id)?' · 눌렀어요':''}</button>`}
    ${extLinks(r.title,r.region)}
    <button class="btn brand" style="margin-top:14px" onclick="closeOv();window.__editorialPlace={title:'${TravelCore.jsText(r.title)}',region:'${TravelCore.jsText(r.region)}',id:'rec_${TravelCore.jsText(r.id)}'};addEditorialToTrip()">${svg('i-pin','ic')} 내 여행 일정에 담기</button>
    <button class="btn ghost" style="margin-top:8px" onclick="closeOv();openMap('${TravelCore.jsText(r.title)}')">${svg('i-pin','ic')} 지도에서 보기</button>
    <div class="row" style="justify-content:center;gap:14px;margin-top:12px">
      ${r.mine?`<button class="lnk" onclick="deleteMyRec('${TravelCore.jsText(r.id)}')">내 추천 삭제</button>`:`<button class="lnk" style="color:var(--muted)" onclick="openRecReport('${TravelCore.jsText(r.id)}')">${svg('i-info','ic')} 신고</button>`}
    </div>`);
  loadRecPics(r);
  if(MY_VOTES===null&&window.FB&&window.FB.myVotes){ window.FB.myVotes().then(list=>{ MY_VOTES=new Set(list); const b=document.getElementById('voteBtn'); if(b&&MY_VOTES.has(r.id)){b.disabled=true;b.innerHTML=svg('i-heart','ic')+' 도움돼요 '+(r.helpful||0)+' · 눌렀어요';} }).catch(()=>{MY_VOTES=new Set();}); }
}
/* 게시물의 작은 그림 띠 (목록용) */
function recThumbs(r){const th=(r&&r.thumbs)||[];return th.length?`<span class="rec-thumbs">${th.map(t=>`<img src="${TravelCore.safeImage(t)}" alt="" loading="lazy">`).join('')}</span>`:'';}
/* 큰 그림은 시트를 연 뒤 따로 받아 작은 그림을 바꿔 끼웁니다 (목록을 무겁게 하지 않기 위해) */
async function loadRecPics(r){
  if(!(r.photoIds||[]).length||!window.FB||!window.FB.recPhotos)return;
  const box=$('recPics'); if(!box)return;
  try{ const full=await window.FB.recPhotos(r.photoIds); const imgs=box.querySelectorAll('img');
    full.forEach((p,i)=>{ if(imgs[i]&&p.u)imgs[i].src=TravelCore.safeImage(p.u); }); }catch(e){}
}
function openRecPhotoBig(img){ if(!img||!img.src)return; openModal(`<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div><img src="${TravelCore.safeImage(img.src)}" alt="추천 사진" style="width:100%;border-radius:14px">`); }
/* 관리자 검수용 — 게시물 번호로 큰 그림을 받아 봅니다 */
async function openRecPhotoView(ids){
  const list=String(ids||'').split(',').filter(Boolean); if(!list.length)return;
  openModal(`<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div><div id="recBigPics">${aiBusy('사진을 불러오는 중…')}</div>`);
  try{ const full=await window.FB.recPhotos(list); const b=$('recBigPics'); if(b)b.innerHTML=full.map(p=>`<img src="${TravelCore.safeImage(p.u)}" alt="추천 사진" style="width:100%;border-radius:14px;margin-bottom:10px">`).join('')||'<p class="muted small">사진을 찾지 못했어요.</p>'; }
  catch(e){ const b=$('recBigPics'); if(b)b.innerHTML='<p class="muted small">사진을 불러오지 못했어요.</p>'; }
}
/* ── 추천 사진 고르기 (2장까지) ── */
let recPhotoSel=[];            // [{key, src}] key: 'item:번호' 또는 'up:번호'
let recUploadSeq=0, recPhotoPollTimer=null;
async function facesIn(src){
  if(!('FaceDetector' in window))return null;
  try{ const im=new Image(); await new Promise((ok,err)=>{im.onload=ok;im.onerror=err;im.src=src;});
    const d=new window.FaceDetector({fastMode:true,maxDetectedFaces:3}); const f=await d.detect(im); return f.length; }
  catch(e){ return null; }
}
function recSelectedItem(){ const pick=document.querySelector('input[name=recItem]:checked'); if(!pick)return null; const t=trip($('recTrip')?.value); let item=null; (t&&t.days||[]).forEach(d=>(d.items||[]).forEach(it=>{ if(it._id===pick.value)item=it; })); return item; }
function recRenderPhotos(){
  const box=$('recPhotos'); if(!box)return;
  const item=recSelectedItem(); const list=item?photoList(item):[];
  const tiles=[];
  list.forEach((p,i)=>{ const key='item:'+i, on=recPhotoSel.some(x=>x.key===key);
    if(p.loading){ tiles.push(`<div class="rp loading" aria-label="사진 불러오는 중"></div>`); return; }
    const src=photoThumb(p); if(!src)return;
    tiles.push(`<button type="button" class="rp${on?' on':''}" style="background-image:url('${src}')" aria-pressed="${on}" onclick="recTogglePhoto('${key}')"></button>`); });
  recPhotoSel.filter(x=>x.key.startsWith('up:')).forEach(x=>tiles.push(`<button type="button" class="rp on" style="background-image:url('${x.src}')" aria-pressed="true" onclick="recTogglePhoto('${x.key}')"></button>`));
  if(recPhotoSel.length<2)tiles.push(`<label class="rp add" for="recFile">${svg('i-camera','ic')}<span>직접 올리기</span></label>`);
  box.innerHTML=tiles.join('')+`<input type="file" id="recFile" accept="image/*" multiple style="display:none" onchange="recAddUpload(event)">`;
  const note=$('recPhotoNote'); if(note)note.textContent=recPhotoSel.length?`${recPhotoSel.length}/2장 골랐어요`:(list.length?'일정에 붙인 사진을 누르거나 직접 올려 주세요':'직접 올리거나, 사진 없이 올려도 돼요');
  const agreeWrap=$('recPhotoAgreeWrap'); if(agreeWrap)agreeWrap.style.display=recPhotoSel.length?'flex':'none';
  if(list.some(p=>p.loading)&&!recPhotoPollTimer){ let n=0; recPhotoPollTimer=setInterval(()=>{ n++; const b=$('recPhotos'); if(!b||n>10){clearInterval(recPhotoPollTimer);recPhotoPollTimer=null;return;} const l=recSelectedItem()?photoList(recSelectedItem()):[]; if(!l.some(p=>p.loading)){clearInterval(recPhotoPollTimer);recPhotoPollTimer=null;recRenderPhotos();} },500); }
}
async function recTogglePhoto(key){
  const i=recPhotoSel.findIndex(x=>x.key===key);
  if(i>=0){ recPhotoSel.splice(i,1); recRenderPhotos(); return; }
  if(recPhotoSel.length>=2){ toast('사진은 2장까지 올릴 수 있어요.'); return; }
  const item=recSelectedItem(); const idx=Number(key.split(':')[1]); const p=item?photoList(item)[idx]:null; const src=p?photoSrc(p):'';
  if(!src)return;
  const faces=await facesIn(src);
  if(faces>0){ toast('사람 얼굴이 보이는 사진은 올릴 수 없어요.'); return; }
  recPhotoSel.push({key,src}); recRenderPhotos();
}
async function recAddUpload(ev){
  const files=[...(ev.target.files||[])]; ev.target.value='';
  for(const f of files){
    if(recPhotoSel.length>=2){ toast('사진은 2장까지 올릴 수 있어요.'); break; }
    if(!/^image\//.test(f.type)){ toast('사진 파일만 올릴 수 있어요.'); continue; }
    if(f.size>12*1024*1024){ toast('12MB 이하 사진을 골라 주세요.'); continue; }
    try{ const src=await shrinkPhoto(f,1000,0.8);
      const faces=await facesIn(src); if(faces>0){ toast('사람 얼굴이 보이는 사진은 올릴 수 없어요.'); continue; }
      recPhotoSel.push({key:'up:'+(++recUploadSeq),src}); }
    catch(e){ toast('사진을 열지 못했어요.'); }
  }
  recRenderPhotos();
}
/* 올릴 크기로 줄이기: 큰 그림 800px, 작은 그림 160px. 한도(큰 260,000자 · 작은 16,000자)를 넘으면 더 줄입니다 */
async function recPreparePhotos(){
  const out=[];
  for(const x of recPhotoSel){
    let full=await shrinkDataUrl(x.src,800,0.72); if(full.length>260000)full=await shrinkDataUrl(x.src,640,0.6); if(full.length>260000)full=await shrinkDataUrl(x.src,480,0.55);
    let thumb=await shrinkDataUrl(x.src,160,0.55); if(thumb.length>16000)thumb=await shrinkDataUrl(x.src,120,0.5); if(thumb.length>16000)thumb=await shrinkDataUrl(x.src,96,0.45);
    out.push({full,thumb});
  }
  return out;
}
/* 추천 올리기 — 다녀온 여행(학생 동행 제외)의 일정 중 장소·입장권·숙소 하나를 고릅니다 */
function openRecCompose(tripId,itemId){
  if(needVerify('추천을 올리려면'))return;
  /* 2026-09-30: 학생 동행 여행도 허용 — 추천에는 장소 이름·이유만 올라가고 학생 정보는 들어가지 않습니다 */
  const trips=doneTrips();
  if(!trips.length){toast('다녀온 여행이 있어야 추천할 수 있어요.');return;}
  /* 2026-09-30: 추억·일정 메뉴에서 넘어오면 그 여행·그 일정이 미리 골라집니다 */
  if(tripId&&!trips.some(t=>t.id===tripId)){toast('다녀온 여행만 추천할 수 있어요.');return;}
  const first=trips.find(t=>t.id===tripId)||trips[0];
  openSheet(`<div class="grab"></div><h3>내가 다녀온 곳 추천하기</h3>
    <p class="muted small" style="margin:-6px 0 12px">장소 이름과 추천 이유만 올라가요. 이름·사진·날짜·연락처는 올라가지 않아요. 운영자 검수 뒤에 [여행 추천] 탭에 공개돼요.</p>
    <label class="fld" for="recTrip">다녀온 여행</label>
    <select class="input" id="recTrip" onchange="recPickTrip(this.value)">${trips.map(t=>`<option value="${esc(t.id)}" ${t.id===first.id?'selected':''}>${esc(t.title)} (${esc(t.start)})</option>`).join('')}</select>
    <label class="fld">추천할 곳 <span class="muted" style="font-weight:500">· 장소·입장권·숙소 일정 중 하나</span></label>
    <div class="rec-items" id="recItems"></div>
    <label class="fld">사진 <span class="muted" style="font-weight:500">· 선택 · 2장까지 · 사람 얼굴이 없는 사진만</span></label>
    <div class="rec-photos" id="recPhotos"></div>
    <p class="muted small" id="recPhotoNote" style="margin:-4px 2px 12px"></p>
    <label class="fld" for="recRegion">지역</label>
    <select class="input" id="recRegion">${REGION_LIST.map(r=>`<option value="${r}">${r}</option>`).join('')}</select>
    <label class="fld" for="recNote">왜 추천하나요? <span class="muted" style="font-weight:500">· 10~300자</span></label>
    <textarea class="input" id="recNote" rows="4" maxlength="300" placeholder="예: 오후 4시쯤 가면 사람이 적고 노을이 예뻐요. 주차는 입구 쪽이 편했어요."></textarea>
    ${hintBox('i-lock','<span class="t">올릴 수 없는 것</span>사람 이름, 전화번호, 이메일, 링크, 사진. 동행자나 다른 사람 이야기는 넣지 마세요. 이런 내용이 있으면 올라가지 않아요.')}
    <label class="fld" style="display:flex;align-items:flex-start;gap:9px;cursor:pointer;margin-top:10px;font-weight:500;line-height:1.5"><input type="checkbox" id="recAgree" style="width:18px;height:18px;flex-shrink:0;margin-top:2px"> 내가 직접 다녀온 곳이며, 다른 사람의 개인정보가 들어 있지 않아요. 이 글이 앱의 회원들에게 표시되는 것에 동의해요.</label>
    <label class="fld" id="recPhotoAgreeWrap" style="display:none;align-items:flex-start;gap:9px;cursor:pointer;margin-top:6px;font-weight:500;line-height:1.5"><input type="checkbox" id="recPhotoAgree" style="width:18px;height:18px;flex-shrink:0;margin-top:2px"> 고른 사진은 내가 찍었고, 사람 얼굴·차량 번호판·이름표가 나오지 않아요.</label>
    <button class="btn brand" id="recBtn" style="margin-top:12px" onclick="submitRec()">${svg('i-check','ic')} 추천 올리기</button>`);
  recPhotoSel=[]; recUploadSeq=0;
  recPickTrip(first.id,itemId);
}
function recPickTrip(tripId,itemId){
  const t=trip(tripId), box=$('recItems'); if(!t||!box)return;
  const rows=[];
  (t.days||[]).forEach((d,di)=>(d.items||[]).forEach(it=>{ if(TravelCore.REC_CATS.includes(it.cat)&&String(it.title||'').trim())rows.push({id:it._id,title:it.title,cat:it.cat,date:d.date,di}); }));
  const pick=rows.some(r=>r.id===itemId)?itemId:(rows[0]&&rows[0].id);
  box.innerHTML=rows.length?rows.map(r=>`<label><input type="radio" name="recItem" value="${esc(r.id)}" ${r.id===pick?'checked':''}> ${svg(CAT[r.cat].icon,'ic')} <span style="min-width:0;overflow-wrap:anywhere">${esc(tidyTitle(r.title,40))}</span><em>${dayOrd(r.di)}</em></label>`).join('')
    :'<p class="muted small" style="margin:4px 2px">이 여행에는 추천할 장소·입장권·숙소 일정이 없어요.</p>';
  const reg=grabRegions(t.place).concat(grabRegions(t.title))[0]; const sel=$('recRegion'); if(sel&&reg)sel.value=reg;
  /* 사진: 일정에 붙인 사진을 고를 수 있게 그 여행의 사진 문서를 불러옵니다. 일정을 바꾸면 고른 일정 사진은 풉니다 */
  recPhotoSel=recPhotoSel.filter(x=>x.key.startsWith('up:'));
  if(typeof watchTripPhotos==='function')watchTripPhotos(t.id);
  box.querySelectorAll('input[name=recItem]').forEach(r=>r.addEventListener('change',()=>{recPhotoSel=recPhotoSel.filter(x=>x.key.startsWith('up:'));recRenderPhotos();}));
  recRenderPhotos();
}
async function submitRec(){
  const tripId=$('recTrip')?.value, t=trip(tripId); if(!t)return;
  const pick=document.querySelector('input[name=recItem]:checked'); if(!pick){toast('추천할 곳을 골라 주세요.');return;}
  let item=null,date='';
  (t.days||[]).forEach(d=>(d.items||[]).forEach(it=>{ if(it._id===pick.value){item=it;date=d.date;} }));
  if(!item){toast('추천할 곳을 골라 주세요.');return;}
  if(!$('recAgree').checked){toast('안내 내용을 확인하고 동의해 주세요.');return;}
  if(recPhotoSel.length&&!$('recPhotoAgree').checked){toast('사진 안내를 확인하고 동의해 주세요.');return;}
  const rec={region:$('recRegion').value,cat:item.cat,title:String(item.title||'').slice(0,60),note:$('recNote').value,month:Number(String(date).slice(5,7))||new Date().getMonth()+1};
  try{TravelCore.validateRec(rec);}catch(e){toast(e.message);return;}
  const b=$('recBtn'),who=ME.uid; b.disabled=true; b.textContent=recPhotoSel.length?'사진을 줄이는 중…':'올리는 중…';
  try{
    const mine=await window.FB.myRecs();
    if(mine.length>=30)throw new Error('추천은 30개까지 올릴 수 있어요. 오래된 추천을 지운 뒤 다시 올려 주세요.');
    if(mine.filter(x=>x.tripId===tripId).length>=5)throw new Error('한 여행에서는 5곳까지 추천할 수 있어요.');
    if(mine.some(x=>x.title===rec.title&&x.region===rec.region))throw new Error('같은 곳을 이미 추천하셨어요.');
    const pics=await recPreparePhotos();
    await window.FB.addRec({...rec,thumbs:pics.map(p=>p.thumb)},tripId,pics.map(p=>({u:p.full})));
    if(ME.uid!==who)return;
    closeOv(); toast('추천을 올렸어요. 운영자 검수 뒤에 공개돼요.');
  }catch(e){
    if(ME.uid!==who)return;
    toast(/permission|denied/i.test(String(e&&(e.code||e.message)))?'추천 게시판이 아직 열리지 않았어요. 잠시 후 다시 시도해 주세요.':(e&&e.message&&!/Firebase|[a-z]+\//i.test(e.message)?e.message:'올리지 못했어요. 연결을 확인해 주세요.'));
  }finally{ if(b.isConnected){b.disabled=false;b.innerHTML=svg('i-check','ic')+' 추천 올리기';} }
}
async function deleteMyRec(id){
  if(!confirm('이 추천을 지울까요?'))return;
  try{ await window.FB.deleteRec(id); RECS=(RECS||[]).filter(x=>x.id!==id); closeOv(); toast('추천을 지웠어요'); if(document.querySelector('.screen.active')?.id==='go')goSetSort(goSort); }
  catch(e){ toast('지우지 못했어요. 다시 시도해 주세요.'); }
}
function openRecReport(id){
  if(needVerify('신고하려면'))return;
  openModal(`<h3>추천 신고</h3><p class="muted small">문제가 있는 추천을 운영자에게 알립니다. 확인 뒤 숨김 처리돼요.</p>
    <label class="fld" for="repReason">이유</label>
    <select class="input" id="repReason"><option>개인정보·연락처가 들어 있음</option><option>광고·홍보 글</option><option>장소와 관계없는 내용</option><option>사실과 다름</option><option>기타</option></select>
    <button class="btn brand" style="margin-top:12px" onclick="sendRecReport('${TravelCore.jsText(id)}')">신고하기</button>
    <button class="btn ghost" style="margin-top:8px" onclick="closeOv()">취소</button>`);
}
async function sendRecReport(id){
  try{ await window.FB.reportRec(id,$('repReason').value); closeOv(); toast('신고를 접수했어요. 확인 뒤 처리할게요.'); }
  catch(e){ toast('신고를 보내지 못했어요. 다시 시도해 주세요.'); }
}
const REC_STATUS={pending:'검수 중',public:'공개',hidden:'숨김'};
async function openMyRecs(){
  openSheet(`<div class="grab"></div><h3>내 추천 관리</h3><div id="myRecBox">${aiBusy('불러오는 중…')}</div>`);
  const who=ME.uid; let list=[];
  try{ list=await window.FB.myRecs(); }catch(e){ const b=$('myRecBox'); if(b)b.innerHTML='<p class="muted small">추천 게시판이 아직 열리지 않았어요.</p>'; return; }
  if(ME.uid!==who)return; const box=$('myRecBox'); if(!box)return;
  box.innerHTML=(list.map(r=>`<div class="admrow" style="align-items:flex-start;gap:10px">
      <div style="flex:1;min-width:0"><b style="font-size:14px">${esc(r.title)}</b><div class="muted small" style="margin-top:2px">${esc(r.region)} · ${r.month}월 · ${esc(r.createdAt)}</div><div class="small" style="margin-top:4px;overflow-wrap:anywhere">${esc(r.note)}</div>${recThumbs(r)}</div>
      <span class="rec-status ${esc(r.status)}">${esc(REC_STATUS[r.status]||r.status)}</span>
      <button class="ibtn" aria-label="삭제" onclick="deleteMyRec('${TravelCore.jsText(r.id)}')">${svg('i-trash','ic')}</button></div>`).join('')
    ||'<p class="muted small" style="padding:10px 2px">아직 올린 추천이 없어요. [여행 추천] 탭에서 다녀온 곳을 추천해 보세요.</p>')
    +'<p class="muted small" style="margin:10px 2px 0">검수 중인 추천은 운영자 확인 뒤 공개돼요. 지우면 바로 사라져요.</p>';
}
/* 관리자 — 검수 대기 추천과 신고 처리 */
async function openAdminRecs(){
  if(!IS_ADMIN){toast('관리자만 볼 수 있어요.');return;}
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px">
      <b style="font-size:16px">${svg('i-check','ic')} 추천 검수</b>
      <button class="ibtn" onclick="closeOv();openAdmin()" aria-label="뒤로">${svg('i-left','ic')}</button></div>
    <div id="admRecBox">${aiBusy('불러오는 중…')}</div>`);
  const who=ME.uid; let pending=[],reports=[];
  try{ [pending,reports]=await Promise.all([window.FB.adminPendingRecs(),window.FB.adminReports()]); }
  catch(e){ const b=$('admRecBox'); if(b)b.innerHTML=`<div class="err">불러오지 못했습니다 (${esc((e&&e.code)||e)}). 보안 규칙 6판이 게시됐는지 확인해 주세요.</div>`; return; }
  if(ME.uid!==who||!IS_ADMIN)return; const box=$('admRecBox'); if(!box)return;
  const row=(r,btns)=>`<div class="admrow" style="align-items:flex-start;gap:10px;flex-wrap:wrap">
      <div style="flex:1;min-width:0"><b style="font-size:14px">${esc(r.title)}</b><div class="muted small" style="margin-top:2px">${esc(r.region||'')} · ${r.month?r.month+'월 · ':''}${esc(r.createdAt||'')}</div><div class="small" style="margin-top:4px;overflow-wrap:anywhere">${esc(r.note||'')}</div>${(r.photoIds||[]).length?`<div class="rec-thumbs" role="button" tabindex="0" onclick="openRecPhotoView('${TravelCore.jsText((r.photoIds||[]).join(','))}')" title="크게 보기">${(r.thumbs||[]).map(t=>`<img src="${TravelCore.safeImage(t)}" alt="">`).join('')}<span class="muted small" style="align-self:center">사진 ${r.photoIds.length}장 · 눌러서 확인</span></div>`:''}</div>
      <div class="row" style="gap:6px;flex-shrink:0">${btns}</div></div>`;
  box.innerHTML=`<div class="eyebrow" style="margin-top:0">검수 대기 ${pending.length}건</div>
    <div class="admlist">${pending.map(r=>row(r,`<button class="btn ghost sm" style="width:auto" onclick="adminRecSet('${TravelCore.jsText(r.id)}','public')">공개</button><button class="btn ghost sm" style="width:auto" onclick="adminRecSet('${TravelCore.jsText(r.id)}','hidden')">숨김</button>`)).join('')||'<p class="muted small" style="padding:10px 2px">기다리는 추천이 없어요.</p>'}</div>
    <div class="eyebrow" style="margin-top:14px">신고 ${reports.length}건</div>
    <div class="admlist">${reports.map(x=>row({title:x.rec?x.rec.title:'(지워진 추천)',region:x.rec?x.rec.region:'',createdAt:x.createdAt,note:'신고 이유: '+x.reason+(x.rec?' · 현재 '+(REC_STATUS[x.rec.status]||x.rec.status):'')},
      (x.rec&&x.rec.status!=='hidden'?`<button class="btn ghost sm" style="width:auto" onclick="adminRecSet('${TravelCore.jsText(x.rec.id)}','hidden','${TravelCore.jsText(x.id)}')">숨김</button>`:'')+`<button class="btn ghost sm" style="width:auto" onclick="adminReportDone('${TravelCore.jsText(x.id)}')">처리 완료</button>`)).join('')||'<p class="muted small" style="padding:10px 2px">신고가 없어요.</p>'}</div>
    <p class="muted small" style="margin:10px 2px 0">공개하면 모든 회원의 [여행 추천] 탭에 보여요. 숨기면 작성자만 자기 목록에서 봅니다. 개인정보·연락처가 있거나 <b>사진에 사람 얼굴·번호판이 보이면 반드시 숨겨</b> 주세요.</p>`;
}
async function adminRecSet(id,status,reportId){
  try{ await window.FB.setRecStatus(id,status); if(reportId)await window.FB.deleteReport(reportId); RECS_STATE='idle'; RECS=null; toast(status==='public'?'공개했어요':'숨겼어요'); openAdminRecs(); }
  catch(e){ toast('처리하지 못했어요: '+((e&&e.code)||e)); }
}
async function adminReportDone(id){
  try{ await window.FB.deleteReport(id); toast('처리 완료'); openAdminRecs(); }catch(e){ toast('처리하지 못했어요'); }
}
/* 축제 날짜·장소를 채운 채로 여행 만들기 화면을 엽니다 */
function tripFromFestival(id){
  const f=((NEWS&&NEWS.festivals)||[]).find(x=>String(x.id)===String(id)); if(!f)return;
  const iso=v=>v&&v.length===8?`${v.slice(0,4)}-${v.slice(4,6)}-${v.slice(6,8)}`:'';
  window.__tripSeed={title:f.title, place:(f.region||'')+(f.addr?' '+f.addr.split(' ').slice(0,2).join(' '):''),
    start:iso(f.start>todayYmd()?f.start:todayYmd()),
    end:iso(festDays(f)>7?(f.start>todayYmd()?f.start:todayYmd()):(f.end||f.start))};
  openCreateTrip();
}

/* ---- 내 여행 ---- */
function renderTrips(){
  if(!TRIPS_READY&&!TRIPS.length){$('trips').innerHTML=loadingCard('','trips');return;}
  const av=t=>avatarRow(t,4);
  const act=sortTrips(TRIPS.filter(t=>t.status!=='done'&&ddayOf(t)!=='종료'));
  const list=act.length?act.map(t=>`<div class="card trip" onclick="openTrip('${t.id}')">
      <div class="cover" style="background-image:${coverArt(t)}"><div class="grad"></div><div class="grain"></div>
        <span class="stamp ${tripSummary(t).state}">${ddayOf(t)}</span>
        <div class="cc"><h3>${esc(t.title)}</h3><div class="loc">${svg('i-pin')} ${esc(t.place)} · ${mdLabel(t.start)}–${mdLabel(t.end)}</div></div></div>
      <div class="foot"><span class="pill" style="background:${CAT_BG.plan};color:var(--brand-ink)">${svg('i-users')} ${esc(t.groupType)}</span>${av(t)}</div>
    </div>`).join(''):`<div class="card center" style="padding:26px"><p class="muted small" style="margin:0">진행 중·예정된 여행이 없어요.</p></div>`;
  $('trips').innerHTML=`<button class="btn brand" onclick="openCreateTrip()">${svg('i-plus','ic')} 새 여행 만들기</button>
    <div class="eyebrow">진행 중 · 예정된 여행</div>${list}
    <button class="btn ghost" onclick="switchTab('history')">${svg('i-camera','ic')} 지난 여행(추억) 보기</button>`;
  if(typeof axStaggerIn==='function')axStaggerIn('.card.trip',$('trips'),{step:58,dy:14,start:40});
}
/* 여행을 열면 기본은 [전체] 일정. (특정 날짜로 바로 갈 때는 openTripDay 를 씁니다) */
/* 지금 보고 있는 여행의 사진만 내려받습니다 (다른 여행 사진은 안 불러옴 = 데이터 절약) */
let watchingTrip=null;
function watchTripPhotos(id){
  if(!id||watchingTrip===id)return;
  watchingTrip=id;
  if(!window.FB.watchPhotos)return;
  window.FB.watchPhotos(id,(map,err)=>{
    if(err){PHOTO_DOCS_OK=false;return;}
    PHOTOS=map; rerender();
  });
}
function openTrip(id){
  watchTripPhotos(id);curTrip=id;curDay=focusDayIdx(trip(id));curFilter="all";
  /* 여행 중에는 지난 날짜를 내려 지나갈 필요가 없도록 오늘부터 엽니다 (2026-12-22) */
  viewAll=tripSummary(trip(id)).state!=="now";openRows={};openDays={};routeTo('detail');}
function openTripDay(id,di){curTrip=id;curDay=di;curFilter="all";viewAll=false;openRows={};openDays={};routeTo('detail');}

/* ---- 여행 상세 ---- */
function renderDetail(){
  const t=trip(curTrip);if(!t)return;
  if(!t.days||!t.days.length){$('detail').innerHTML=`<div class="card center" style="padding:26px"><p class="muted small">이 여행엔 날짜가 없어요.</p></div>`;return;}
  if(curDay>=t.days.length)curDay=0;
  // DAY 선택 — 한 줄 세그먼트. 날짜만 표시하고 'DAY n'은 아래 제목줄에서 안내
  const dayTabs=`<div class="dseg all ${viewAll?'on':''}" onclick="selAll()">${svg('i-grid')} 전체</div>`
    +t.days.map((d,i)=>`<div class="dseg ${(!viewAll&&i===curDay)?'on':''}" onclick="selDay(${i})">${mdLabel(d.date)}<span class="w">${dowOf(d.date)}</span></div>`).join('');
  // 분류 필터 — 실제로 등록된 분류만, 최대 4개까지 노출하고 나머지는 ＋버튼
  const fc=catCounts(t,viewAll,curDay);
  const have=CAT_ORDER.filter(k=>fc[k]);
  const fTot=have.reduce((a,k)=>a+fc[k],0);
  let shown=have.slice(0,4);
  if(curFilter!=='all'&&have.indexOf(curFilter)>=0&&shown.indexOf(curFilter)<0){shown=shown.slice(0,3);shown.push(curFilter);}
  const hid=have.filter(k=>shown.indexOf(k)<0);
  const chips=have.length?
    `<div class="fchip ${curFilter==='all'?'on':''}" onclick="selFilter('all')">${svg('i-grid')} 전체 <em>${fTot}</em></div>`
    +shown.map(k=>{const on=k===curFilter;
      return `<div class="fchip ${on?'on':''}" onclick="selFilter('${k}')" style="${on?`color:${CAT[k].color};border-color:${CAT[k].color}55;background:${CAT_BG[k]}`:''}">${svg(CAT[k].icon)} ${CAT[k].name} <em>${fc[k]}</em></div>`;}).join('')
    +(hid.length?`<div class="fchip more" onclick="openFilterSheet()">${svg('i-plus')} ${hid.length}</div>`:'')
    :'';
  let items=(t.days[curDay].items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
  if(curFilter!=='all')items=items.filter(i=>i.cat===curFilter);
  // 항목이 없을 때: 지금 어떤 필터를 보고 있는지 + 바로 추가 버튼
  const allCnt=(t.days[curDay].items||[]).length;
  const emptyMsg = curFilter==='all'
    ? `<div class="card center" style="padding:22px"><div class="tile" style="margin:0 auto 10px;background:${CAT_BG.plan};color:var(--brand-ink)">${svg('i-pin')}</div>
        <b style="font-size:14.5px">DAY ${curDay+1}에 아직 일정이 없어요</b>
        <p class="muted small" style="margin:6px 0 0">아래 <b style="color:var(--ink)">일정·예약 추가</b>로 채워보세요.</p></div>`
    : `<div class="card center" style="padding:20px"><div class="tile" style="margin:0 auto 10px;background:${CAT_BG[curFilter]};color:${CAT[curFilter].color}">${svg(CAT[curFilter].icon)}</div>
        <b style="font-size:14.5px">${CAT[curFilter].name} 항목이 없어요</b>
        <p class="muted small" style="margin:6px 0 ${allCnt?'12px':'0'}">${allCnt?`이 날엔 다른 분류로 ${allCnt}건이 있어요.`:'이 날은 아직 비어 있어요.'}</p>
        ${allCnt?`<button class="btn ghost sm" style="width:auto;margin:0 auto" onclick="selFilter('all')">${svg('i-grid','ic')} 전체 보기</button>`:''}</div>`;
  const nxD=nextItem(t);
  const nxId=nxD?nxD.item._id:null;
  let tl;
  if(viewAll){
    let total=0, out='';
    for(let di=0;di<t.days.length;di++){
      let its=(t.days[di].items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
      if(curFilter!=='all')its=its.filter(x=>x.cat===curFilter);
      total+=its.length;
      /* 날짜 하나가 카드 한 장입니다 (머리글 + 그 날의 일정) */
      out+=`<section class="daycard"><div class="dayhead"><span class="dnum">DAY ${di+1}</span>
        <span class="ddate">${mdLabel(t.days[di].date)}(${dowOf(t.days[di].date)})</span>
        <span class="dcnt">${its.length?its.length+'건':'없음'}</span>
        ${its.length?`<button class="lnk dtog" onclick="toggleDay(${di})">${openDays[di]?'접기':'자세히'}</button>`:''}</div>`;
      if(!its.length){
        out+=`<div class="dayempty">이 날은 비어 있어요<button class="lnk" onclick="openAddChoice(${di})">＋ 추가</button></div>`;
      } else if(openDays[di]){
        out+=`<div class="tl">${buildTimeline(its,t.days[di].date,di,nxId)}</div>`;
      } else {
        /* 접힌 줄과 펼친 줄이 같은 지면 위에 나란히 놓입니다 */
        /* 2026-09-30: [전체] 탭에서도 줄을 펼치면 '다음 일정까지 가는 길'을 그 아래에 보여 줍니다.
           (예전에는 날짜 탭이나 '자세히'에서만 보여 "이동 시간 항목이 사라졌다"로 보였음) */
        out+='<div class="tl rows">'+its.map(function(x,k){
          let h=timelineNode(x,di,t.days[di].date,nxId,!!openRows[x._id]);
          const nx=its[k+1];
          if(openRows[x._id]&&nx&&x.place&&nx.place&&x.place!==nx.place){
            const gap=Math.round((dObj(t.days[di].date,nx.time)-dObj(t.days[di].date,x.time))/60000);
            h+=`<div class="leg hidden" data-from="${esc(x.place)}" data-to="${esc(nx.place)}" data-name="${esc(nx.title||'')}" data-gap="${gap}"></div>`;
          }
          return h;
        }).join('')+'</div>';
      }
      out+='</section>';
    }
    const anyOpen=Object.keys(openDays).some(function(k){return openDays[k];});
    /* 건수는 바로 위 [전체 N] 칩에 이미 있습니다 — 같은 말을 두 번 하지 않습니다 */
    /* '모두 펼치기'는 예전에 자기만의 띠를 하나 더 차지했습니다 — 날짜 줄 옆으로 옮겼습니다 */
    window.__allToggle=`<button class="lnk seglnk" onclick="expandAllDays(${anyOpen?'false':'true'})">${anyOpen?'모두 접기':'모두 펼치기'}</button>`;
    tl=out;
  } else {
    tl=items.length?`<div class="tl">${buildTimeline(items,t.days[curDay].date,curDay,nxId)}</div>`:emptyMsg;
  }
  let voteBlock='';
  const props=t.proposals||[];
  if(props.length){const mx=Math.max(0,...props.map(p=>(p.votes||[]).length));
    voteBlock=`<div class="eyebrow">${svg('i-vote','ic')} 함께 정할 후보 <span style="text-transform:none;font-weight:700;color:var(--muted)">· 투표로 결정</span></div>`+
      props.map((p,idx)=>{const mine=(p.votes||[]).includes(ME.uid);const win=mx>0&&(p.votes||[]).length===mx;
        return `<div class="vote ${win?'win':''}"><div style="flex:1;min-width:0"><b style="font-size:14px">${esc(p.name)}</b>
          <div class="muted small">${esc(p.place||'')}${p.place?' · ':''}${(p.votes||[]).length}표${win?' · 최다':''}</div></div>
          <button class="vbtn ${mine?'on':''}" onclick="vote(${idx})">${svg('i-vote')} ${mine?'투표함':'투표'}</button>
          <button class="ibtn" style="width:34px;height:34px;flex-shrink:0" aria-label="후보 삭제" onclick="askDelProp(${idx})">${svg('i-trash','ic')}</button></div>`;}).join('')+
      `<div class="center"><button class="lnk" onclick="openPropose()">＋ 후보 장소 제안하기</button></div>`;
  }else{
    /* 혼자 여행이면 '멤버 투표'를 권할 수 없습니다 — 고민되는 곳을 적어 두는 용도로 안내를 바꿉니다 */
    const alone=((t.members||[]).length<=1);
    voteBlock=`<div class="eyebrow">${svg('i-vote','ic')} ${alone?'고민 중인 곳':'함께 정할 후보'}</div>
    <div class="card center" style="padding:18px"><p class="muted small" style="margin:0 0 4px">${
      alone?'갈지 말지 고민되는 곳을 적어 두고 천천히 정해 보세요.'
           :'가고 싶은 후보를 올려 멤버 투표로 정해보세요.'}</p>
    <button class="lnk" onclick="openPropose()">＋ ${alone?'고민되는 곳 적어두기':'후보 장소 제안하기'}</button></div>`;}
  let packBlock='';
  if((curFilter==='all'||curFilter==='pack')&&(t.pack||[]).length){
    packBlock=`<div class="eyebrow">${svg('i-bag','ic')} 준비물 <span style="text-transform:none;font-weight:700;color:var(--muted)">· 날짜와 무관</span></div>
      <div class="card">${t.pack.map((p,idx)=>`<div class="pk ${p.done?'on':''}" data-pk="${idx}" style="${idx<t.pack.length-1?'border-bottom:1px solid var(--line)':''}" onclick="togglePack(${idx})" role="checkbox" aria-checked="${p.done?'true':'false'}" tabindex="0">
        <svg class="box" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.4l3.3 3.3L17.2 9"/></svg>
        <div style="flex:1"><b style="font-size:14px">${esc(p.title)}</b>${p.sub?`<div class="muted small">${esc(p.sub)}</div>`:''}</div></div>`).join('')}
      </div>`;
  }
  /* 멤버 줄 전체를 누르면 '누가 참여했는지' 명단이 열립니다 (예전에는 얼굴만 있고 눌러도 아무 일이 없었음) */
  const memberBar=`<div class="mbar">
    <div class="mbtap" onclick="openMembers()">${avatarRow(t)}
      <span class="mbtx">${esc(t.groupType)} · ${memberCount(t)}명 · <u>누가 가나요</u></span>
      ${svg('i-right','mbch')}</div>
    <button class="btn ghost sm" style="width:auto;flex-shrink:0" onclick="openShare()">${svg('i-share','ic')} 초대</button></div>`;
  // 학생 동행 여행이면 '바로 시작하는 버튼'을 둡니다.
  // (예전에는 "각 일정의 ⋯ 메뉴에서 만드세요"라는 설명만 있어서, 어디를 눌러야 하는지 알 수 없었음)
  /* 아직 안 다녀온 여행이면 '신청서'를, 다녀온 뒤면 '보고서'를 먼저 안내합니다 */
  const beforeTrip = ddayOf(t)!=='종료';
  const reportHint=t.hasStudent?(beforeTrip
    ? hintBox('i-file',
      '<span class="t">체험학습 신청서 · 가기 전에 내는 서류</span>'
      +'학교에서 정한 제출 기한을 확인해 주세요. 날짜·장소는 이미 채워져 있고, '
      +'<b>학습 목표와 계획</b>은 일정을 보고 만들어 드립니다.',
      `<button class="btn sm" style="background:var(--teal)" onclick="openApply()">`
      +`${svg('i-file','ic')} 신청서 만들기</button>`)
    : hintBox('i-file',
      '<span class="t">체험학습 결과 보고서</span>'
      +'다녀온 뒤 학교에서 정한 기한 안에 제출해 주세요. 방문한 곳을 고르면 초안을 만들어 드려요.',
      `<button class="btn sm" style="background:var(--teal)" onclick="openReportPicker()">`
      +`${svg('i-file','ic')} 보고서 만들 곳 고르기</button>`)):'';
  /* 항공·숙소만 있고 할 일이 비어 있는 여행이면, 일정을 대신 짜 주겠다고 먼저 제안합니다 */
  /* 예전에는 화면 맨 위를 큰 카드가 통째로 차지해, 정작 일정을 보러 들어온 사람이
     일정을 보려면 한참 내려야 했습니다. 한 줄 안내로 줄이고 눌러서 시작하게 합니다. */
  const planHelp=needsPlanHelp(t)?`<button class="nudge" onclick="openPlanWizard()">
      ${svg('i-spark')}<span><b>일정을 대신 짜 드릴까요?</b> 3가지만 고르시면 2가지 안을 만들어 드려요.</span>
      ${svg('i-right','ch')}</button>`:'';
  /* 분류가 한 종류뿐이면 필터 줄은 아무 일도 하지 않습니다 — 띠 하나를 줄입니다 */
  const showFilter = chips && have.length>1;
  $('detail').innerHTML=`${memberBar}${planHelp}
    <div class="segrow"><div class="dayseg">${dayTabs}</div>${viewAll?(window.__allToggle||''):''}</div>
    ${showFilter?`<div class="filterbar">${chips}</div>`:'<div style="height:6px"></div>'}
    ${viewAll?tl:`<section class="daycard"><div class="dayhead"><span class="dnum">DAY ${curDay+1}</span>
       <span class="ddate">${mdLabel(t.days[curDay].date)}(${dowOf(t.days[curDay].date)})</span>
       <span class="dcnt">${items.length?items.length+'건':'없음'}</span></div>${tl}</section>`}
    ${curFilter==='all'?voteBlock:''}${packBlock}${reportHint}
    <div class="ctaroom"></div>
    <div class="stickycta"><button class="btn brand" onclick="openAddChoice(${curDay})">${svg('i-plus','ic')} 일정·예약 추가</button></div>`;
  if(typeof axSheetIn==='function')axSheetIn();   // 지면이 살아납니다 (아래 axSheetIn 참고)
  afterRender();
}
/* 추가 방법 선택 — 버튼 2개를 1개로 합쳐 화면을 단순하게 */
/* ── AI 사용 한도 (2026-09-19) — 여행 1건당 구성원 1명 N회 ──
   · 횟수는 여행 문서의 aiUse{uid:n} 에 저장돼 기기를 바꿔도 이어집니다. 성공한 호출만 셉니다.
   · firebase.js 의 readText/readImage/askJson 이 호출 전 aiQuotaCheck(), 성공 후 aiQuotaConsume() 을 부릅니다.
   · 관리자(admins/{uid} 문서가 있는 계정)는 세지도 막지도 않습니다 (v12.9.2).
   · 앱 안에서 막는 장치라 정상 사용자에게만 유효합니다. 프로젝트 전체 상한은 Google Cloud 콘솔의 Gemini 할당량으로 겁니다. */
const AI_PER_TRIP=(window.GABOJEN_RELEASE&&GABOJEN_RELEASE.aiPerTrip)||5;
function aiUsed(t){return (t&&t.aiUse&&Number(t.aiUse[ME.uid]))||0;}
function aiLeft(t){return IS_ADMIN?Infinity:Math.max(0,AI_PER_TRIP-aiUsed(t));}
function aiQuotaNote(t){t=t||trip(curTrip); if(!t)return '';
  if(IS_ADMIN)return `<p class="muted small ai-quota" style="margin:0 2px 12px">${svg('i-spark')} 관리자는 AI를 횟수 제한 없이 쓸 수 있어요</p>`;
  const n=aiLeft(t);
  return `<p class="muted small ai-quota" style="margin:0 2px 12px">${svg('i-spark')} 이 여행에서 남은 AI 사용 <b style="color:${n?'var(--ink)':'var(--brand-ink)'}">${n}/${AI_PER_TRIP}회</b>${n?'':' · 일정은 직접 추가할 수 있어요'}</p>`;}
window.aiQuotaCheck=function(){
  const t=trip(curTrip);
  if(!t)throw Object.assign(new Error('여행을 연 뒤 AI 기능을 사용할 수 있어요.'),{code:'travel/quota'});
  if(aiLeft(t)<=0)throw Object.assign(new Error(`이 여행에서 쓸 수 있는 AI ${AI_PER_TRIP}회를 모두 썼어요. 일정은 직접 추가할 수 있어요.`),{code:'travel/quota'});
};
window.aiQuotaConsume=function(){
  const t=trip(curTrip); if(!t||!ME.uid||IS_ADMIN)return;
  t.aiUse=Object.assign({},t.aiUse||{},{[ME.uid]:aiUsed(t)+1});
  document.querySelectorAll('.ai-quota').forEach(el=>el.outerHTML=aiQuotaNote(t));
  window.FB.saveTrip(t).catch(()=>{});
};
/* ===== 사진(캡처)으로 일정 추가 : AI 비전 전용 ===== */
var ocrDay=0, ocrGuess=[], ocrPlaces=[], ocrKind='flight';

function openPhotoAdd(dayIdx){ocrDay=dayIdx||0;ocrGuess=[];ocrPlaces=[];ocrKind='flight';
  openSheet('<div class="grab"></div><h3>사진으로 추가</h3>'
  +'<div id="ocrPick"><p class="muted small" style="margin:-8px 0 14px"><b style="color:var(--ink)">예약화면을 캡처해 올리면</b> 날짜·시간·예약번호를 읽어 <b style="color:var(--ink)">미리 채워</b> 드립니다. 틀린 곳만 고쳐 저장하세요.<br>항공·기차·버스·숙박·렌트카·입장권·공연·식당 예약 모두 됩니다.</p>'
  +'<label class="btn brand" style="cursor:pointer" for="ocrFile">사진 선택하기</label>'
  +'<input type="file" id="ocrFile" accept="image/*" style="display:none" onchange="runOCR(event)">'
  +'<div style="height:10px"></div><button class="btn ghost" onclick="ocrForm([],true)">사진 없이 직접 입력</button></div>'
  +'<div id="ocrStat"></div><div id="ocrOut"></div>'
  +'<div id="ocrHint"><div style="height:14px"></div>'+hintBox('i-check','사진은 <b>저장하지 않습니다.</b> 예약 정보만 읽어 필요한 항목으로 정리합니다.')+'</div>');}
/* 사진을 다 읽었거나 직접 적기를 고르면, 사진 고르기 부분을 치우고 확인할 칸을 맨 위에서 보여 줍니다 */
function ocrForm(segs,manual){
  ['ocrPick','ocrHint','ocrStat'].forEach(function(id){var e=document.getElementById(id);if(e)e.innerHTML='';});
  var h=document.querySelector('#ovc h3');if(h)h.outerHTML='<h3 id="dialogHeading">'+(manual?'예약 직접 적기':'AI가 정리했어요')+'</h3><p class="muted small" style="margin:-8px 0 12px">'+(manual?'날짜와 시각, 이름만 적어도 저장돼요.':'확인하고 고친 뒤 저장하세요.')+'</p>';
  buildForm(segs);$('ovc').scrollTop=0;}

function prepImage(file){return new Promise(function(res,rej){
  if(file.size<900*1024){res(file);return;}
  var img=new Image(), url=URL.createObjectURL(file);
  img.onload=function(){
    var sc=Math.min(1,1600/Math.max(img.width,img.height));
    var c=document.createElement('canvas');
    c.width=Math.round(img.width*sc); c.height=Math.round(img.height*sc);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    c.toBlob(function(b){URL.revokeObjectURL(url);res(b||file);},'image/jpeg',0.9);};
  img.onerror=function(){URL.revokeObjectURL(url);rej(new Error('이미지를 열 수 없습니다'));};
  img.src=url;});}

/* AI 가 모르는 값을 '출발지 미상' 처럼 말로 채워 오는 일이 있어, 그런 말은 빈 칸으로 둡니다 (2026-12-22 사진) */
function aiKnown(v){v=String(v==null?'':v).trim();
  return /^(\S{1,6}\s*)?(미상|미정|불명|알\s?수\s?없음|정보\s?없음|확인\s?필요|해당\s?없음)$|^(없음|unknown|n\/?a|null|none|undefined|-+)$/i.test(v)?'':v;}
function aiToSegs(j){
  var kind=(j&&j.kind)||'flight', items=(j&&j.items)||[], out=[];
  for(var i=0;i<items.length;i++){var g={},raw=items[i]||{};Object.keys(raw).forEach(function(k){g[k]=typeof raw[k]==='object'?raw[k]:aiKnown(raw[k]);});
    out.push({date:g.date||'',time:g.time||'',arr:(kind==='flight'?(g.endTime||''):''),
      from:g.from||'',to:g.to||'',flight:g.code||'',resv:g.resv||'',
      addr:g.addr||'',tel:g.tel||'',url:g.url||'',
      outDate:(kind==='flight'?'':(g.endDate||'')),outTime:(kind==='flight'?'':(g.endTime||''))});}
  return {kind:kind,segs:out};}

function aiFailReason(msg,fallbackTitle){
  var m=String(msg||'');
  /* ── 별도 Gemini 키로 부른 경우: 실패 원인이 Firebase 방식과 다릅니다 ── */
  if(/\[별도키\]/.test(m)){
    if(/api.?key.?not.?valid|API_KEY_INVALID|\[400\]/i.test(m))
      return {t:'AI 키가 올바르지 않아요',
              d:'index.html 의 GEMINI_API_KEY 값을 다시 확인해 주세요. 앞뒤 공백이나 따옴표가 섞이지 않았는지도 봐 주세요.'};
    if(/referer|referrer|BLOCKED|\[403\]/i.test(m))
      return {t:'이 주소에서는 AI 키를 쓸 수 없게 막혀 있어요',
              d:'Google Cloud 콘솔에서 이 키의 [HTTP 리퍼러] 목록에 https://gabojen.github.io/* 를 추가해 주세요.'};
    if(/quota|429|exhaust|RESOURCE_EXHAUSTED/i.test(m))
      return {t:'오늘 무료 사용량을 다 썼어요', d:'잠시 뒤 또는 내일 다시 시도해 주세요.'};
    if(/\[404\]|not found|model/i.test(m))
      return {t:'AI 모델을 찾지 못했어요', d:'키는 정상이지만 모델 이름이 맞지 않습니다. 이 화면을 알려주세요.'};
    if(/JSON|형식/i.test(m))
      return {t:'AI가 내용을 정리하지 못했어요', d:'잠시 후 다시 시도해 주세요.'};
    if(/failed to fetch|network|offline/i.test(m))
      return {t:'인터넷 연결이 불안정해요', d:'연결을 확인한 뒤 다시 시도해 주세요.'};
    return {t:fallbackTitle||'AI를 부르지 못했어요', d:m.slice(0,200)};
  }
  if(fallbackTitle&&/JSON|형식/i.test(m))
    return {t:'AI가 내용을 정리하지 못했어요', d:'잠시 후 다시 시도해 주세요.'};
  if(/app.?check|unregistered|attestation|401/i.test(m))
    return {t:'앱 인증(App Check)에 막혔어요',
            d:'AI를 쓰려면 "진짜 이 앱에서 온 요청"임을 증명해야 하는데, 그 증명이 통과되지 않았습니다. 아래 [점검하기]를 눌러 어디가 막혔는지 확인해 주세요.'};
  if(/permission|denied|403|unauthor/i.test(m))
    return {t:'AI 사용 권한이 거부됐어요',
            d:'Firebase 콘솔의 AI Logic 설정과 도메인 등록을 확인해 주세요.'};
  if(/quota|429|rate|exhaust/i.test(m))
    return {t:'오늘 무료 사용량을 다 썼어요', d:'잠시 뒤 또는 내일 다시 시도해 주세요.'};
  if(/network|fetch|offline/i.test(m))
    return {t:'인터넷 연결이 불안정해요', d:'연결을 확인한 뒤 다시 시도해 주세요.'};
  if(/not found|404|model/i.test(m))
    return {t:'AI 모델을 찾지 못했어요', d:'앱 업데이트가 필요합니다. 이 화면을 알려주세요.'};
  if(/JSON|형식/i.test(m))
    return {t:'AI가 내용을 정리하지 못했어요',
            d:'사진이 흐리거나 잘렸을 수 있어요. 예약 정보가 잘 보이게 다시 캡처해 주세요.'};
  if(/찾지 못했|비어/i.test(m))
    return {t:'사진에서 예약 정보를 찾지 못했어요',
            d:'항공권·숙소·렌터카 예약 화면이 잘 보이게 캡처해 주세요.'};
  return {t:fallbackTitle||'사진을 읽지 못했어요', d:m||'잠시 후 다시 시도해 주세요.'};}

/* ============================================================================
   AI로 '만들기' — 추천·일정 생성·보고서가 함께 쓰는 도구들
   · 호출은 반드시 사용자가 버튼을 눌렀을 때만 합니다(무료 사용량 절약).
   · AI가 지어낸 장소를 그대로 믿지 않도록, 카카오맵으로 실재 여부를 확인합니다.
   ============================================================================ */
/* AI가 추천한 장소들이 실제로 있는지 지도에서 확인합니다.
   지도를 못 쓰는 상태(오프라인·SDK 미로드)면 '확인 안 함'으로 두고 지우지 않습니다.
   — 여기서 전부 지워버리면 결과가 통째로 사라지기 때문입니다. */
/* 지도 조회는 콜백으로 답이 오므로, 답이 안 오면 영영 기다리게 됩니다.
   확인 중 화면에서 멈추지 않도록 한 건당 시간 제한을 둡니다. */
function geocodeSafe(q,ms){
  return Promise.race([
    geocode(q).catch(()=>null),
    new Promise(r=>setTimeout(()=>r('timeout'),ms||3500))
  ]);
}
async function verifyPlaces(list){
  if(!kakaoReady){list.forEach(x=>{x.check='skip';});return list;}
  const queue=list.slice(0,48);list.slice(48).forEach(x=>x.check='skip');
  let index=0;
  await Promise.all(Array.from({length:4},async()=>{while(index<queue.length){const x=queue[index++],q=(x.place||x.title||'').trim();const g=q?await geocodeSafe(q,2500):null;if(g==='timeout'){x.check='skip';continue;}if(g){x.check='ok';x.geo=g;x.place=x.place||g.name;}else x.check='miss';}}));
  return list;
}
/* 로딩 카드 / 실패 카드 — 기존 사진 인식과 같은 말투를 씁니다 */
function aiBusy(msg){return `<div class="card" style="margin-top:12px"><b>${esc(msg)}</b>
  <div class="muted small" style="margin-top:4px">보통 5~15초 걸립니다</div></div>`;}
function aiErrCard(e,fallbackTitle,retryFn){
  const raw=String((e&&e.message)||e||'');
  const isDirect=/\[별도키\]/.test(raw);
  /* ★ 일정 짜기·추천·보고서는 '별도 AI 키'로 도는 기능입니다.
     키가 없으면 예전(파이어베이스) 방식으로 넘어가 앱 인증 오류가 나는데,
     그걸 그대로 보여 주면 리캡차를 뒤지게 되어 엉뚱한 곳을 고치게 됩니다.
     그래서 키가 없을 때는 '키가 없다'고 정확히 알려 줍니다. */
  const noKey=!isDirect && !!(window.FB&&window.FB.aiRoute&&window.FB.aiRoute()==='firebase');
  if(noKey){
    return `<div class="card" style="margin-top:12px"><b>AI 키가 설정되지 않았어요</b>
      <div class="muted small" style="margin:4px 0 10px;line-height:1.6">
        이 기능(일정 짜기·추천·보고서)은 <b>ai-key.js</b> 의 키로 동작합니다.
        키가 없어 예전 방식으로 시도했고, 그 방식이 막혔습니다.
        <b>리캡차·App Check 문제가 아닙니다.</b></div>
      <button class="btn ghost sm" style="margin-bottom:8px" onclick="runKeyStatus()">${svg('i-info','ic')} 키 상태 확인하기</button>
      <div id="keyStat"></div>
      <div class="row" style="gap:8px">
        ${retryFn?`<button class="btn ghost sm" style="flex:1" onclick="${retryFn}">${svg('i-spark','ic')} 다시 시도</button>`:''}
        <button class="lnk" onclick="showAiDebug()">자세한 내용 보기</button></div></div>`;
  }
  const r=aiFailReason(raw,fallbackTitle);
  /* 앱 인증(App Check) 때문에 막힌 경우에만 자가 점검 버튼을 줍니다 */
  const isAppCheck=!isDirect&&/app.?check|401|unauthor/i.test(raw);
  return `<div class="card" style="margin-top:12px"><b>${esc(r.t)}</b>
    <div class="muted small" style="margin:4px 0 10px">${esc(r.d)}</div>
    ${isAppCheck?`<button class="btn ghost sm" style="margin-bottom:8px" onclick="runAiDiag()">${svg('i-info','ic')} 어디가 막혔는지 점검하기</button>
      <div id="aiDiag"></div>`:''}
    ${isDirect?`<button class="btn ghost sm" style="margin-bottom:8px" onclick="runKeyDiag()">${svg('i-info','ic')} AI 키 점검하기</button>
      <div id="keyDiag"></div>`:''}
    <div class="row" style="gap:8px">
      ${retryFn?`<button class="btn ghost sm" style="flex:1" onclick="${retryFn}">${svg('i-spark','ic')} 다시 시도</button>`:''}
      <button class="lnk" onclick="showAiDebug()">자세한 내용 보기</button></div></div>`;
}
/* ai-key.js 가 실제로 불러와졌는지 / 키가 들어 있는지 딱 잘라 알려 줍니다.
   (원인이 '파일 문제'인지 '키 문제'인지 바로 갈립니다) */
function runKeyStatus(){
  const box=$('keyStat'); if(!box)return;
  const v=window.GABOJEN_AI_KEY;
  let title,guide;
  if(typeof v==='undefined'){
    title='❌ ai-key.js 파일을 못 불러왔어요';
    guide=`GitHub 저장소 <b>맨 위 폴더</b>에 <b>ai-key.js</b> 라는 이름의 파일이 있는지 확인해 주세요.<br>
      · 이름이 정확한가요? (<b>ai-key.js</b> — 대소문자·하이픈 주의)<br>
      · index.html 과 <b>같은 위치</b>에 있나요? (폴더 안에 넣으면 안 됩니다)<br>
      · Commit 을 눌러 저장하셨나요?`;
  }else if(!String(v).trim()){
    title='❌ 파일은 있는데 키가 비어 있어요';
    guide=`ai-key.js 는 잘 불러왔습니다. 다만 따옴표 사이가 비어 있습니다.<br>
      <b>window.GABOJEN_AI_KEY = "여기에키";</b> 처럼 따옴표 <b>사이</b>에 키를 넣어 주세요.`;
  }else{
    const s=String(v).trim();
    title='✅ 키가 들어와 있어요';
    guide=`키를 정상적으로 읽었습니다 (<b>${esc(s.slice(0,6))}…${esc(s.slice(-3))}</b>, ${s.length}자).<br>
      이 화면이 보인다면 화면을 <b>새로고침</b>한 뒤 다시 시도해 주세요.`;
  }
  box.innerHTML=`<div class="card" style="padding:12px 13px;margin:0 0 8px;box-shadow:none;background:var(--paper)">
    <b style="font-size:13.5px">${title}</b>
    <div class="muted small" style="margin-top:6px;line-height:1.7">${guide}</div>
    <div class="muted small" style="margin-top:7px;opacity:.8">지금 쓰는 방식: <b>${
      (window.FB&&window.FB.aiRoute&&window.FB.aiRoute()==='direct')?'별도 AI 키':'예전(파이어베이스) 방식'}</b></div>
  </div>`;
}
/* 별도 AI 키가 살아 있는지 + 그 키로 쓸 수 있는 모델이 무엇인지 알려 줍니다 */
async function runKeyDiag(){
  const box=$('keyDiag'); if(!box)return;
  box.innerHTML=`<div class="muted small" style="padding:6px 2px">키를 확인하는 중…</div>`;
  if(!(window.FB&&window.FB.checkGeminiKey)){
    box.innerHTML=`<div class="sm-warn">${svg('i-info')} 점검 기능을 불러오지 못했어요. 새 index.html 을 올렸는지 확인해 주세요.</div>`;return;}
  const r=await window.FB.checkGeminiKey();
  if(r.ok){
    const list=(r.models||[]);
    const now=(window.__aiDebug&&window.__aiDebug.tried||[]).join(' ');
    const usable=list.filter(m=>/flash|pro/.test(m)).slice(0,12);
    box.innerHTML=`<div class="card" style="padding:12px 13px;margin:0 0 8px;box-shadow:none;background:var(--paper)">
      <b style="font-size:13.5px">✅ 키는 정상입니다 (${esc(r.msg)})</b>
      <div class="muted small" style="margin-top:6px;line-height:1.6">
        이 키로 <b>쓸 수 있는 모델</b>이에요. 앱이 부르는 이름과 다르면 그게 원인입니다.</div>
      <div class="muted small" style="margin-top:7px;line-height:1.8;word-break:break-all">
        ${usable.length?usable.map(m=>'· <b>'+esc(m)+'</b>').join('<br>'):'(생성 가능한 모델이 없습니다)'}
        ${list.length>usable.length?'<br>· … 외 '+(list.length-usable.length)+'개':''}</div>
      <div class="muted small" style="margin-top:8px;line-height:1.6">
        위 목록에 있는 이름을 <b>ai-key.js</b> 의 <b>GABOJEN_AI_MODELS</b> 줄에 넣어 주세요.</div>
    </div>`;
  }else{
    const guide = r.step==='nokey'
      ? `<b>ai-key.js</b> 의 따옴표 사이가 비어 있습니다.`
      : `키가 <b>거부됐습니다</b>. 아래 중 하나일 가능성이 높습니다.<br>
         ① 키가 <b>무효화</b>됨 — GitHub에 공개돼 구글이 자동으로 막았을 수 있어요. <b>새 키를 만들어</b> 바꿔 보세요.<br>
         ② 키를 붙여넣을 때 <b>일부가 빠지거나 공백</b>이 섞임<br>
         ③ 그 키의 프로젝트에서 <b>Generative Language API</b> 가 꺼져 있음`;
    box.innerHTML=`<div class="card" style="padding:12px 13px;margin:0 0 8px;box-shadow:none;background:var(--paper)">
      <b style="font-size:13.5px">❌ 키를 쓸 수 없습니다</b>
      <div class="muted small" style="margin-top:6px;line-height:1.6">${guide}</div>
      <div class="muted small" style="margin-top:8px;word-break:break-all;opacity:.85">기술 메시지: ${esc(r.msg||'')}</div>
    </div>`;
  }
}
/* 앱 인증이 어디서 막혔는지 확인해 비개발자도 알아볼 수 있게 알려 줍니다 */
async function runAiDiag(){
  const box=$('aiDiag'); if(!box)return;
  box.innerHTML=`<div class="muted small" style="padding:6px 2px">점검 중…</div>`;
  if(!(window.FB&&window.FB.checkAppCheck)){
    box.innerHTML=`<div class="sm-warn">${svg('i-info')} 점검 기능을 불러오지 못했어요.</div>`;return;}
  const r=await window.FB.checkAppCheck();
  const guide = r.ok
    ? `앱 인증은 정상입니다. 그렇다면 <b>Firebase 콘솔 → App Check → API</b> 에서
       <b>Firebase AI Logic(Vertex AI)</b> 항목이 <b>'적용(Enforced)'</b> 인지 확인해 주세요.`
    : (r.step==='init'
      ? `앱 인증을 <b>시작조차 못 했습니다</b>. 대개 <b>reCAPTCHA 키에 이 주소가 등록되지 않아서</b>입니다.
         <b>gabojen.github.io</b> 를 reCAPTCHA 도메인 목록에 추가해 주세요.`
      : `앱 인증 <b>토큰을 받지 못했습니다</b>. reCAPTCHA 키의 <b>허용 도메인</b>에
         <b>gabojen.github.io</b> 가 있는지, Firebase 콘솔의 <b>App Check</b> 에 이 웹앱이
         <b>reCAPTCHA Enterprise</b> 로 등록돼 있는지 확인해 주세요.`);
  box.innerHTML=`<div class="card" style="padding:12px 13px;margin:0 0 8px;box-shadow:none;background:var(--paper)">
      <b style="font-size:13.5px">${r.ok?'✅ 앱 인증 통과':'❌ 앱 인증에서 막힘'}</b>
      <div class="muted small" style="margin-top:5px;line-height:1.6">${guide}</div>
      <div class="muted small" style="margin-top:7px;word-break:break-all;opacity:.8">기술 메시지: ${esc(r.msg)}</div>
    </div>`;
}
/* AI가 돌려준 시각을 HH:MM 으로 다듬습니다(형식이 흔들려도 앱이 깨지지 않게) */
function fixTime(v,fallback){
  const m=String(v||'').match(/(\d{1,2})\s*[:시]\s*(\d{1,2})?/);
  if(!m)return fallback||'12:00';
  const h=Math.min(23,parseInt(m[1])||0), mi=Math.min(59,parseInt(m[2]||'0')||0);
  return String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0');
}

function runOCR(ev){var f=ev.target.files&&ev.target.files[0];if(!f)return;
  window.__lastFile=f;
  var st=document.getElementById('ocrStat');
  var out=document.getElementById('ocrOut'); if(out)out.innerHTML='';
  st.innerHTML='<div class="card" style="margin-top:12px"><b>AI가 사진을 읽는 중…</b>'
    +'<div class="muted small" style="margin-top:4px">보통 3~10초 걸립니다</div></div>';
  if(!(window.FB&&window.FB.readImage)){
    st.innerHTML='<div class="err">AI 기능을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.</div>';return;}
  prepImage(f).then(function(blob){return window.FB.readImage(blob);})
   .then(function(j){
      var r=aiToSegs(j); ocrKind=r.kind; ocrGuess=r.segs; ocrPlaces=[];
      if(!r.segs.length)throw new Error('예약 정보를 찾지 못했어요');
      if(!document.getElementById('ocrOut'))return;   /* 기다리다 창을 닫았으면 아무것도 하지 않습니다 */
      ocrForm(ocrGuess);
   })
   .catch(function(e){
      if(!document.getElementById('ocrStat'))return;
      var r=aiFailReason((e&&e.message)||e);
      document.getElementById('ocrStat').innerHTML=
        '<div class="card" style="margin-top:12px;background:rgba(178,59,59,.09);border-color:rgba(178,59,59,.32)">'
        +'<b style="color:#8E2F2F">'+esc(r.t)+'</b>'
        +'<div class="muted small" style="margin-top:4px">'+esc(r.d)+'</div>'
        +'<div class="row" style="gap:8px;margin-top:12px">'
        +'<button class="btn brand sm" style="flex:1" onclick="retryAI()">다시 시도</button>'
        +'<button class="btn ghost sm" style="flex:1" onclick="ocrForm([],true)">직접 입력</button></div>'
        +'<button class="lnk" onclick="showAiDebug()">자세한 내용 보기</button></div>';
   });}
/* AI 분석이 실패했을 때 '왜' 실패했는지 기술 기록을 그대로 보여줍니다 */
function showAiDebug(){
  var d=window.__aiDebug||{};
  var lines=(d.tried||[]).map(function(x){return '· '+esc(String(x));}).join('<br>')||'기록이 없습니다.';
  openSheet('<div class="grab"></div><h3>AI 분석 상세 기록</h3>'
    +'<p class="muted small" style="margin:-8px 0 12px">앱이 AI에 요청한 과정입니다. 캡처해서 알려주시면 원인을 빠르게 찾을 수 있어요.</p>'
    +'<div class="card" style="background:var(--paper);box-shadow:none"><div class="small" style="line-height:1.75;word-break:break-all">'+lines+'</div></div>'
    +(d.raw?'<div class="eyebrow">AI 응답 원문(앞부분)</div>'
       +'<div class="card" style="background:var(--paper);box-shadow:none"><div class="small muted" style="line-height:1.6;word-break:break-all">'+esc(String(d.raw).slice(0,600))+'</div></div>':'')
    +'<button class="btn ghost" onclick="closeOv()">닫기</button>');}
function retryAI(){var f=window.__lastFile;if(!f){toast('사진을 다시 선택해 주세요.');return;}
  runOCR({target:{files:[f]}});}

/* 붙여넣기·사진으로 담을 수 있는 예약 종류
   (항공만이 아니라 기차·버스·배, 입장권·공연·체험, 식당 예약까지) */
var OCR_KINDS=['flight','stay','rentcar','ticket','etc'];
function kindLabel(k){return k==='stay'?'숙박':k==='rentcar'?'렌트카'
  :k==='ticket'?'입장권·공연':k==='etc'?'식당·기타':'교통편';}
/* 저장할 때 앱의 어느 분류로 들어갈지 */
function kindToCat(k){return k==='stay'?'stay':k==='rentcar'?'rentcar'
  :k==='ticket'?'ticket':k==='etc'?'plan':'transport';}
/* 날짜·시간 칸 — 아이폰은 빈 칸에 아무 글자도 보여 주지 않아, 무엇을 할지 글로 덧붙입니다 (2026-12-22) */
function whenInput(type,id,val,ph){
  return '<span class="when'+(val?'':' blank')+'" data-ph="'+esc(ph||(type==='date'?'날짜 고르기':'시간 고르기'))+'"><input class="input" type="'+type+'" lang="ko-KR" id="'+id+'" value="'+esc(val||'')+'" oninput="whenSet(this)" onchange="whenSet(this)"></span>';}
function whenSet(e){e.parentNode.classList.toggle('blank',!e.value);}
function segCard(i,g){
  var isStay=ocrKind==='stay', isCar=ocrKind==='rentcar',
      isSpot=(ocrKind==='ticket'||ocrKind==='etc');
  var chips='',k;
  for(k=0;k<Math.min(ocrPlaces.length,6);k++)
    chips+='<button class="fchip" style="padding:5px 10px" onclick="fillPlace('+i+',\''+TravelCore.jsText(ocrPlaces[k])+'\')">'+esc(ocrPlaces[k])+'</button>';
  var many=ocrGuess.length>1;
  var h='<div class="segc'+(many?' many':'')+'">'
  +'<div class="row" style="justify-content:space-between;margin-bottom:8px"'+(many?'':' hidden')+'><b>'+kindLabel(ocrKind)+' '+(i+1)+'</b>'
  +(i>0?'<button class="lnk" style="color:#B3202E" onclick="delSeg('+i+')">삭제</button>':'')+'</div>';
  if(isStay){
    h+='<label class="fld">숙소 이름</label><input class="input" id="sg'+i+'f" value="'+esc(g.from||'')+'" placeholder="예: 휘닉스 파크">'
    +'<label class="fld">객실 타입</label><input class="input" id="sg'+i+'n" value="'+esc(g.flight||'')+'" placeholder="예: 스카이 로얄">'
    +'<label class="fld">주소 · 체크인 장소</label><input class="input" id="sg'+i+'ad" value="'+esc(g.addr||'')+'" placeholder="예: 강원 평창군 봉평면 태기로 174">'
    +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">체크인 날짜</label>'+whenInput('date','sg'+i+'d',g.date,'')+'</div>'
    +'<div style="flex:1;min-width:0"><label class="fld">시각</label>'+whenInput('time','sg'+i+'h',g.time,'')+'</div></div>'
    +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">체크아웃 날짜</label>'+whenInput('date','sg'+i+'od',g.outDate,'없어도 돼요')+'</div>'
    +'<div style="flex:1;min-width:0"><label class="fld">시각</label>'+whenInput('time','sg'+i+'ot',g.outTime,'')+'</div></div>';
  }else if(isCar){
    h+='<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">차종</label><input class="input" id="sg'+i+'n" value="'+esc(g.flight||'')+'" placeholder="예: 카니발"></div>'
    +'<div style="flex:1;min-width:0"><label class="fld">대여 지점</label><input class="input" id="sg'+i+'f" value="'+esc(g.from||'')+'" placeholder="예: 제주공항점"></div></div>'
    +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">대여 날짜</label>'+whenInput('date','sg'+i+'d',g.date,'')+'</div>'
    +'<div style="flex:1;min-width:0"><label class="fld">시각</label>'+whenInput('time','sg'+i+'h',g.time,'')+'</div></div>'
    +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">반납 날짜</label>'+whenInput('date','sg'+i+'od',g.outDate,'없어도 돼요')+'</div>'
    +'<div style="flex:1;min-width:0"><label class="fld">시각</label>'+whenInput('time','sg'+i+'ot',g.outTime,'')+'</div></div>'
    +'<label class="fld">반납 지점</label><input class="input" id="sg'+i+'t" value="'+esc(g.to||'')+'">';
  }else if(isSpot){
    /* 입장권·공연·체험 / 식당·기타 예약 — 장소 한 곳에서 시작해 끝나는 일정 */
    h+='<label class="fld">'+(ocrKind==='ticket'?'이용 시설·공연 이름':'가게·장소 이름')+'</label>'
    +'<input class="input" id="sg'+i+'f" value="'+esc(g.from||'')+'" placeholder="'+(ocrKind==='ticket'?'예: 아쿠아플라넷 제주':'예: 흑돼지 명가')+'">'
    +'<label class="fld">'+(ocrKind==='ticket'?'권종·인원':'인원·메뉴')+'</label>'
    +'<input class="input" id="sg'+i+'n" value="'+esc(g.flight||'')+'" placeholder="'+(ocrKind==='ticket'?'예: 성인 2, 어린이 1':'예: 4인 · 저녁')+'">'
    +'<label class="fld">주소 · 만나는 곳</label><input class="input" id="sg'+i+'ad" value="'+esc(g.addr||'')+'" placeholder="예: 서귀포시 성산읍 …">'
    +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">날짜</label>'+whenInput('date','sg'+i+'d',g.date,'')+'</div>'
    +'<div style="flex:1;min-width:0"><label class="fld">시각</label>'+whenInput('time','sg'+i+'h',g.time,'')+'</div></div>'
    +'<label class="fld">종료 시각 <span style="font-weight:700;color:var(--muted)">· 없으면 비워 두세요</span></label>'
    +''+whenInput('time','sg'+i+'a',g.arr,'없어도 돼요')+'';
  }else{
    h+='<label class="fld">날짜</label>'+whenInput('date','sg'+i+'d',g.date,'')+''
    +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">출발지</label><input class="input" id="sg'+i+'f" value="'+esc(g.from||'')+'" placeholder="예: 제주"></div>'
    +'<div style="flex:1;min-width:0"><label class="fld">도착지</label><input class="input" id="sg'+i+'t" value="'+esc(g.to||'')+'" placeholder="예: 원주"></div></div>'
    +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">출발 시각</label>'+whenInput('time','sg'+i+'h',g.time,'')+'</div>'
    +'<div style="flex:1;min-width:0"><label class="fld">도착 시각</label>'+whenInput('time','sg'+i+'a',g.arr,'없어도 돼요')+'</div></div>'
    +'<label class="fld">편명·열차번호</label><input class="input" id="sg'+i+'n" value="'+esc(g.flight||'')+'" placeholder="예: LJ472 · KTX 101">';
  }
  h+='<label class="fld">예약번호</label><input class="input" id="sg'+i+'r" value="'+esc(g.resv||'')+'">'
  +'<div class="row" style="gap:8px"><div style="flex:1;min-width:0"><label class="fld">문의 전화</label>'
  +'<input class="input" id="sg'+i+'tel" value="'+esc(g.tel||'')+'" placeholder="예: 1577-0069"></div></div>'
  /* ── 이용권·예약확인: 사람마다 링크가 다른 경우가 많아 여러 개 담습니다 ──
     누구 것인지 적어 두면, 같이 가는 사람도 자기 것을 바로 찾을 수 있습니다. */
  +'<label class="fld">이용권·예약확인 <span style="font-weight:700;color:var(--muted)">· 사람별로 여러 개 넣을 수 있어요</span></label>'
  +'<div id="sg'+i+'vw">'+voucherRows(i,vouchersOf(g))+'</div>'
  +'<button class="btn ghost sm" style="margin-bottom:12px" onclick="addVoucher('+i+')">'+svg('i-plus','ic')+' 이용권·예약확인 추가</button>'
  +(chips&&!isStay?'<div class="muted small" style="margin-bottom:6px">사진에서 찾은 지명 (누르면 빈 칸에 입력)</div><div class="filters" style="padding-bottom:4px">'+chips+'</div>':'')
  +'</div>';
  return h;}

/* ============================================================================
   이용권·예약확인 — 한 일정에 사람 수만큼 들어갈 수 있습니다.
   예: 가족 4명이면 모바일 이용권 링크도 4개. 누구 것인지 적어 두면 서로 찾기 쉽습니다.
   ============================================================================ */
function vouchersOf(g){
  if(g&&Array.isArray(g.vouchers)&&g.vouchers.length)return g.vouchers.slice();
  if(g&&g.url)return [{who:'',url:g.url}];        /* 예전 방식(링크 1개)도 그대로 이어받습니다 */
  return [{who:'',url:''}];
}
function voucherRows(i,list){
  return list.map(function(v,k){
    return '<div class="vrow">'
      +'<input class="input vw" value="'+esc(v.who||'')+'" placeholder="누구 것">'
      +'<input class="input vu" value="'+esc(v.url||'')+'" placeholder="https:// 링크">'
      +'<button class="vdel" onclick="delVoucher('+i+','+k+')" aria-label="이 이용권 지우기">'+svg('i-trash')+'</button>'
      +'</div>';}).join('');
}
function readVouchers(i){
  var box=document.getElementById('sg'+i+'vw'); if(!box)return [{who:'',url:''}];
  var rows=[].slice.call(box.querySelectorAll('.vrow')).map(function(r){
    return {who:(r.querySelector('.vw').value||'').trim(),
            url:(r.querySelector('.vu').value||'').trim()};});
  return rows.length?rows:[{who:'',url:''}];
}
function addVoucher(i){var cur=readForm(); if(!cur[i])return;
  cur[i].vouchers=(cur[i].vouchers||[]).concat([{who:'',url:''}]); buildForm(cur);}
function delVoucher(i,k){var cur=readForm(); if(!cur[i]||!cur[i].vouchers)return;
  cur[i].vouchers.splice(k,1);
  if(!cur[i].vouchers.length)cur[i].vouchers=[{who:'',url:''}];
  buildForm(cur);}
/* 저장할 때 쓰는 형태로 정리 (빈 줄 제거) */
function cleanVouchers(list){
  return (list||[]).filter(function(v){return v&&v.url;})
                   .map(function(v){return {who:(v.who||'').trim(),url:v.url.trim()};});
}
function buildForm(segs){
  if(!segs||!segs.length){segs=[{date:'',time:'',arr:'',from:'',to:'',flight:'',resv:'',outDate:'',outTime:''}];}
  ocrGuess=segs; var t=trip(curTrip);
  var d0=(t&&t.days&&t.days[ocrDay])?t.days[ocrDay].date:'';
  for(var i=0;i<segs.length;i++){if(!segs[i].date)segs[i].date=d0;}
  var h='<label class="fld">종류</label>';
  h+='<div class="cat-pick kinds" role="radiogroup" aria-label="예약 종류">'
   +OCR_KINDS.map(function(k){var on=ocrKind===k;return '<button type="button" class="cp'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" onclick="switchKind(\''+k+'\')">'+svg(CAT[kindToCat(k)].icon,'ic')+'<span>'+kindLabel(k)+'</span></button>';}).join('')
   +'</div>';
  for(var k2=0;k2<segs.length;k2++)h+=segCard(k2,segs[k2]);
  /* '항목 추가'는 이용권 추가와 헷갈리므로, 무엇이 추가되는지 이름에 분명히 적습니다.
     (이용권·예약확인은 위 각 카드 안에서 추가합니다) */
  h+='<button class="btn ghost sm" onclick="addSeg()">＋ 다른 예약 항목 추가</button>'
   +'<p class="muted small" style="margin:7px 2px 12px">가는편·오는편처럼 <b>일정 자체가 하나 더</b> 있을 때만 쓰세요. '
   +'이용권만 더 있으면 [이용권·예약확인 추가]를 눌러 주세요.</p>'
   +'<button class="btn brand" onclick="saveOcr()">'+svg('i-check','ic')+' 여행에 저장</button>';
  document.getElementById('ocrOut').innerHTML=h;}

function switchKind(k){var cur=readForm();ocrKind=k;buildForm(cur);}
function gv(id){var e=document.getElementById(id);return e?(e.value||'').trim():'';}
function readForm(){var out=[],i;
  for(i=0;i<ocrGuess.length;i++){ if(!document.getElementById('sg'+i+'d'))continue;
    out.push({date:gv('sg'+i+'d'),time:gv('sg'+i+'h'),arr:gv('sg'+i+'a'),
      from:gv('sg'+i+'f'),to:gv('sg'+i+'t'),flight:gv('sg'+i+'n'),resv:gv('sg'+i+'r'),
      addr:gv('sg'+i+'ad'),tel:gv('sg'+i+'tel'),vouchers:readVouchers(i),
      outDate:gv('sg'+i+'od'),outTime:gv('sg'+i+'ot')});}
  return out;}
function fillPlace(i,val){var a=document.getElementById('sg'+i+'f'),b=document.getElementById('sg'+i+'t');
  if(a&&!a.value){a.value=val;return;} if(b&&!b.value){b.value=val;return;} if(a)a.value=val;}
function addSeg(){var cur=readForm();var last=cur[cur.length-1]||{};
  cur.push({date:last.date||'',time:'',arr:'',from:last.to||'',to:'',flight:'',resv:last.resv||'',outDate:'',outTime:''});buildForm(cur);}
function delSeg(i){var cur=readForm();cur.splice(i,1);buildForm(cur);}
/* 제목 다듬기: 괄호 안 부가정보 제거 (편명 괄호는 유지) */
function tidyTitle(x,max){
  var t=String(x||'').replace(/\s+/g,' ').trim();
  t=t.replace(/\((?:[^()]{0,12})\)/g,function(m){
    return /[A-Z]{2}\s?\d{3,4}/.test(m)?m:'';});
  t=t.replace(/\s{2,}/g,' ').replace(/\s+\)/g,')').trim();
  max=max||28;
  if(t.length>max)t=t.slice(0,max-1).trim()+'\u2026';
  return t;}
function dayIndexFor(t,date){var k;for(k=0;k<(t.days||[]).length;k++){if(t.days[k].date===date)return k;}
  return ocrDay<(t.days||[]).length?ocrDay:0;}
/* ── 중복 등록 방지 ──
   같은 분류·같은 날·같은 시각에 제목이 같으면 중복으로 봅니다.
   예약번호가 같고 제목도 같으면 시각이 달라도 중복으로 봅니다. */
/* ── 중복 등록 방지 (엄격 판정) ──
   "완전히 똑같은 일정"만 중복으로 봅니다.
   분류·날짜·시각·제목·장소·메모가 전부 같아야 중복입니다.
   왕복 항공권처럼 날짜나 편명이 다르면 절대 중복이 아닙니다. */
function normT(x){return String(x||'').replace(/\s+/g,' ').trim().toLowerCase();}
function sameItem(a,b){
  return a.cat===b.cat
    && (a.time||'')===(b.time||'')
    && normT(a.title)===normT(b.title)
    && normT(a.place)===normT(b.place)
    && normT(a.sub)===normT(b.sub);}
function findDup(t,cat,date,time,title,resv,obj){
  var probe=obj||{cat:cat,time:time,title:title,place:'',sub:''};
  for(var k=0;k<(t.days||[]).length;k++){
    if(t.days[k].date!==date)continue;
    var its=t.days[k].items||[];
    for(var i=0;i<its.length;i++){
      if(sameItem(its[i],probe))return {it:its[i],date:t.days[k].date};}
  }
  return null;}
/* 저장 예정 목록에서 완전 중복만 걸러냅니다 */
function screenDups(t,plan){
  var fresh=[],dups=[],seen=[];
  for(var i=0;i<plan.length;i++){var q=plan[i],d=t.days[q.di].date,j,hit=false;
    for(j=0;j<seen.length;j++){if(seen[j].d===d&&sameItem(seen[j].o,q.obj)){hit=true;break;}}
    if(hit){dups.push({q:q,why:'이번에 올린 내용 안에 똑같은 항목이 있음'});continue;}
    seen.push({d:d,o:q.obj});
    var f=findDup(t,q.obj.cat,d,q.obj.time,q.obj.title,q.resv,q.obj);
    if(f)dups.push({q:q,why:'이미 똑같이 등록됨 ('+f.date.slice(5).replace('-','/')+' '+(f.it.time||'')+')'});
    else fresh.push(q);}
  return {fresh:fresh,dups:dups};}
/* 일정이 저장된 뒤 어디로 갈지 —
   붙여넣기처럼 '작업용 화면'에 그대로 남으면 끝난 건지 알 수 없으므로 여행 상세로 데려다 줍니다.
   이미 여행 상세를 보고 있었다면 그 자리에서 새로 그리기만 합니다. */
function afterItemsSaved(){
  const cur=document.querySelector('.screen.active');
  if(cur&&cur.id==='detail'){rerender();return;}
  if(trip(curTrip)){viewAll=true;routeTo('detail');}   /* 왕복 항공처럼 여러 날에 걸쳐 저장될 수 있어 전체로 보여 줍니다 */
  else rerender();
}
/* 저장 중인 새 일정 — 서버에서 아직 이 일정이 없는 사본이 내려와도 화면에서 사라지지 않게 다시 얹습니다 */
const PENDING_ADD=new Map();
function keepPending(){PENDING_ADD.forEach(function(p,id){const t=trip(p.trip),d=t&&(t.days||[]).find(x=>x.date===p.date);
  if(!d||(t.days||[]).some(x=>(x.items||[]).some(i=>i._id===id)))return;
  d.items=(d.items||[]).concat([p.obj]).sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));});}
/* 2026-12-22: "사진 분석 후 일정을 추가했는데 등록이 늦다" — 서버 응답을 기다리지 않고 바로 일정에 보여 주고,
   저장 결과는 메뉴바 위 띠로 알립니다. 실패해도 일정을 지우지 않고 '아직 저장 안 됨' 표시와 [다시 저장]을 보여 줍니다. */
async function commitPlan(t,list){
  if(!list.length){closeOv();toast('새로 저장할 항목이 없어요');afterItemsSaved();return true;}
  if(!navigator.onLine){toast('인터넷이 끊겨 있어요. 연결되면 다시 눌러 주세요');return false;}
  const id=t.id;
  list.forEach(function(x){pushItem(t,x.di,x.obj);PENDING_ADD.set(x.obj._id,{trip:id,date:t.days[x.di].date,obj:x.obj,failed:false});});
  window.__justAdded=list[0].obj._id;
  const saving=save();                      /* 화면을 바꾸기 전에 저장부터 시작합니다 */
  const slow=setTimeout(function(){setSyncStatus('saving','저장이 늦어지고 있어요. 앱을 닫지 말아 주세요');},10000);
  closeOv();afterItemsSaved();markFresh();
  const ok=await saving;clearTimeout(slow);
  list.forEach(function(x){if(ok)PENDING_ADD.delete(x.obj._id);else if(PENDING_ADD.has(x.obj._id))PENDING_ADD.get(x.obj._id).failed=true;});
  if(!ok)rerender();                        /* 지우지 않고 '아직 저장 안 됨' 표시를 붙입니다 */
  return ok;}
function clearPending(tripId){PENDING_ADD.forEach(function(p,id){if(p.failed&&(!tripId||p.trip===tripId))PENDING_ADD.delete(id);});}
/* 아래 띠의 [다시 저장] */
async function saveAgain(){
  if(releaseState.failed.size){await retryUnsaved(true);return;}
  if(await save()){clearPending(curTrip);rerender();}}
function askDup(t,res){
  var rows='';
  for(var i=0;i<res.dups.length;i++){var d=res.dups[i];
    rows+='<div class="row" style="padding:9px 0;border-bottom:1px solid var(--line)">'
      +'<div class="tile" style="width:34px;height:34px;background:'+CAT_BG[d.q.obj.cat]+';color:'+CAT[d.q.obj.cat].color+'">'+svg(CAT[d.q.obj.cat].icon)+'</div>'
      +'<div style="flex:1"><b style="font-size:14px">'+esc(d.q.obj.title)+'</b>'
      +'<div class="muted small">'+esc(d.q.obj.time||'')+' · '+esc(d.why)+'</div></div></div>';}
  var fresh='';
  for(var k=0;k<res.fresh.length;k++)fresh+='<div class="muted small" style="padding:3px 0">· '+esc(res.fresh[k].obj.title)+'</div>';
  window.__dupPlan={t:t,res:res};
  openSheet('<div class="grab"></div><h3>똑같은 일정이 이미 있어요</h3>'
    +'<p class="muted small" style="margin:-8px 0 12px">아래 '+res.dups.length+'건은 <b style="color:var(--ink)">내용이 완전히 같습니다</b>. 기존 일정은 <b style="color:var(--ink)">지워지지 않습니다.</b></p>'
    +'<div class="card" style="padding:6px 14px">'+rows+'</div>'
    +(res.fresh.length?'<div class="eyebrow" style="margin-top:4px">새로 저장될 '+res.fresh.length+'건</div><div class="card" style="padding:10px 14px">'+fresh+'</div>':'')
    +'<button class="btn brand" onclick="dupSkip()">'+svg('i-check','ic')+' 중복 빼고 '+res.fresh.length+'건 저장</button>'
    +'<div style="height:10px"></div>'
    +'<button class="btn ghost" onclick="dupAll()">그래도 전부 저장 ('+(res.fresh.length+res.dups.length)+'건)</button>');}
function dupSkip(){var d=window.__dupPlan;if(!d)return;window.__dupPlan=null;commitPlan(d.t,d.res.fresh,'');}
function dupAll(){var d=window.__dupPlan;if(!d)return;window.__dupPlan=null;
  var all=d.res.fresh.slice();for(var i=0;i<d.res.dups.length;i++)all.push(d.res.dups[i].q);
  commitPlan(d.t,all,'');}

function pushItem(t,di,obj){
  /* 2026-10-19: 확인 팝업(중복 등)을 보는 사이 서버에서 새 사본이 내려오면 t 는 옛 객체가 됩니다.
     옛 객체에 넣으면 저장(save → trip(curTrip))에 빠져 '등록했는데 사라짐'이 됩니다 → 항상 목록의 최신 객체에 넣습니다. */
  const live=(t&&trip(t.id))||t; if(!live||!live.days||!live.days[di])return;
  live.days[di].items=live.days[di].items||[];
  if(!live.days[di].items.some(x=>x._id===obj._id))live.days[di].items.push(obj);
  live.days[di].items.sort(function(a,b){return a.time.localeCompare(b.time);});curDay=di;}
/* 저장이 실패했을 때 방금 넣은 항목을 화면에서도 되돌립니다 (안 그러면 보이기만 하고 새로고침하면 사라짐) */
function unpushItem(tripId,obj){const t=trip(tripId); if(!t||!obj)return; (t.days||[]).forEach(d=>{d.items=(d.items||[]).filter(x=>x._id!==obj._id);});}
function saveOcr(){var t=trip(curTrip);if(!t||!sheetIsCurrent($('ocrOut')))return;var segs=readForm(),plan=[],i;
  /* 시각은 앱이 지어내지 않습니다 — 비어 있으면 그 칸으로 데려갑니다 */
  for(i=0;i<segs.length;i++){var q=segs[i];if(!q.from&&!q.to&&!q.flight)continue;
    var need=!q.date?'d':!q.time?'h':(q.outDate&&!q.outTime)?'ot':'';
    if(need){var box=document.getElementById('sg'+i+need);box.scrollIntoView({block:'center'});box.focus({preventScroll:true});
      toast((need==='d'?'날짜를':need==='ot'?(ocrKind==='stay'?'체크아웃 시각을':'반납 시각을'):({flight:'출발 시각을',stay:'체크인 시각을',rentcar:'대여 시각을'}[ocrKind]||'시각을'))+' 골라 주세요');return;}}
  for(i=0;i<segs.length;i++){var g=segs[i];
    if(!g.from&&!g.to&&!g.flight)continue;
    var di=dayIndexFor(t,g.date);
    if(ocrKind==='stay'){
      var nm=tidyTitle(g.from||'숙소',20), loc=g.addr||g.from||'';
      plan.push({di:di,resv:g.resv,obj:{_id:uid(),cat:'stay',time:g.time||'15:00',title:nm+' 체크인',
        place:loc,tel:g.tel||'',vouchers:cleanVouchers(g.vouchers),url:(cleanVouchers(g.vouchers)[0]||{}).url||'',stayName:g.from||'',
        sub:[g.flight?g.flight:'',g.resv?('예약번호 '+g.resv):'',
             g.outDate?('체크아웃 '+g.outDate.slice(5).replace('-','/')+' '+(g.outTime||'')):''].filter(Boolean).join(' · '),
        by:ME.name,createdBy:ME.uid,comments:[],map:!!loc}});
      if(g.outDate)plan.push({di:dayIndexFor(t,g.outDate),resv:g.resv,obj:{_id:uid(),cat:'stay',time:g.outTime||'11:00',
        title:nm+' 체크아웃',place:loc,tel:g.tel||'',vouchers:cleanVouchers(g.vouchers),url:(cleanVouchers(g.vouchers)[0]||{}).url||'',stayName:g.from||'',
        sub:[g.resv?('예약번호 '+g.resv):'','체크인 '+(g.date?g.date.slice(5).replace('-','/'):'')+' '+(g.time||'')].filter(Boolean).join(' · '),
        by:ME.name,createdBy:ME.uid,comments:[],map:!!loc}});
    }else if(ocrKind==='rentcar'){
      plan.push({di:di,resv:g.resv,obj:{_id:uid(),cat:'rentcar',time:g.time||'10:00',
        title:(g.flight?tidyTitle(g.flight,16)+' ':'')+'렌터카 대여',place:g.from||'',
        sub:[g.resv?('예약번호 '+g.resv):'',g.outDate?('반납 '+g.outDate.slice(5).replace('-','/')+' '+(g.outTime||'')):''].filter(Boolean).join(' · '),
        tel:g.tel||'',vouchers:cleanVouchers(g.vouchers),url:(cleanVouchers(g.vouchers)[0]||{}).url||'',by:ME.name,createdBy:ME.uid,comments:[],map:!!g.from}});
      if(g.outDate)plan.push({di:dayIndexFor(t,g.outDate),resv:g.resv,obj:{_id:uid(),cat:'rentcar',time:g.outTime||'10:00',
        title:'렌터카 반납',place:g.to||g.from||'',sub:g.resv?('예약번호 '+g.resv):'',by:ME.name,createdBy:ME.uid,comments:[],map:!!(g.to||g.from)}});
    }else if(ocrKind==='ticket'||ocrKind==='etc'){
      /* 입장권·공연·체험 / 식당·기타 — 한 장소에서 시작하는 일정 한 건 */
      var spot=tidyTitle(g.from||(ocrKind==='ticket'?'입장권':'예약'),24), sloc=g.addr||g.from||'';
      plan.push({di:di,resv:g.resv,obj:{_id:uid(),cat:kindToCat(ocrKind),
        time:g.time||(ocrKind==='ticket'?'10:00':'12:00'),
        title:spot,place:sloc,tel:g.tel||'',
        vouchers:cleanVouchers(g.vouchers),url:(cleanVouchers(g.vouchers)[0]||{}).url||'',
        sub:[g.flight?g.flight:'',g.resv?('예약번호 '+g.resv):'',g.arr?('~ '+g.arr+' 종료'):''].filter(Boolean).join(' · '),
        by:ME.name,createdBy:ME.uid,comments:[],map:!!sloc}});
    }else{
      plan.push({di:di,resv:g.resv,obj:{_id:uid(),cat:'transport',time:g.time||'09:00',
        title:(g.from||'출발')+' → '+(g.to||'도착')+(g.flight?' ('+g.flight+')':''),
        /* 항공편일 때만 '공항'을 붙입니다 (기차·버스는 지명 그대로가 지도에서 더 잘 찾힘) */
        place:(g.to?(/^[A-Z]{2}\s?\d{2,4}$/i.test((g.flight||'').trim())?g.to+'공항':g.to):''),
        sub:[g.resv?('예약번호 '+g.resv):'',g.arr?('도착 '+g.arr):''].filter(Boolean).join(' · '),
        tel:g.tel||'',vouchers:cleanVouchers(g.vouchers),url:(cleanVouchers(g.vouchers)[0]||{}).url||'',by:ME.name,createdBy:ME.uid,comments:[],map:!!g.to}});
      var made=plan[plan.length-1].obj, rr=TravelCore.rideOf(made);
      if(rr&&rr.kind==='plane'&&rr.endPlace)made.place=rr.endPlace;      /* '부산공항'이 아니라 '김해국제공항' */
    }
  }
  if(!plan.length){toast('내용을 한 가지 이상 입력해 주세요.');return;}
  var res=screenDups(t,plan);
  if(res.dups.length){askDup(t,res);return;}
  commitPlan(t,res.fresh,'');}

/* ============================================================================
   기능 ① 항공·숙박만 있는 여행에, 질문 몇 개로 일정 2안 만들기
   ============================================================================ */
/* 항공·숙소는 넣었는데 정작 '무엇을 할지'는 아직 안 정한 여행인가? */
/* 일정 짜기 제안 카드를 띄울지 — 끝난 여행만 빼고, 아직 비는 시간이 있으면 계속 제안합니다.
   (예전에는 일정이 2건만 넘으면 카드가 사라져 '기능이 없어진 것처럼' 보였습니다) */
function needsPlanHelp(t){
  if(!t||!t.days||!t.days.length)return false;
  const n=new Date(), today=new Date(n.getFullYear(),n.getMonth(),n.getDate());
  if(dObj(t.end)<today)return false;                       // 이미 끝난 여행
  return (t.days||[]).some(d=>freeWindows(d).length>0);    // 채울 빈 시간이 하나라도 있으면
}
/* 하루에서 '비어 있는 시간대'를 찾습니다. 앞뒤 일정을 함께 돌려주어 이동 거리를 따질 수 있게 합니다. */
const PLAN_DAY_START='09:00', PLAN_DAY_END='21:00';
function freeWindows(d){
  if(!d)return [];
  const items=(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
  const out=[];
  if(!items.length){out.push({from:PLAN_DAY_START,to:PLAN_DAY_END,after:null,before:null,mins:720});return out;}
  const gap=(a,b)=>Math.round((dObj(d.date,b)-dObj(d.date,a))/60000);
  if(items[0].time>PLAN_DAY_START&&gap(PLAN_DAY_START,items[0].time)>=GAP_MIN)
    out.push({from:PLAN_DAY_START,to:items[0].time,after:null,before:items[0],mins:gap(PLAN_DAY_START,items[0].time)});
  for(let i=0;i<items.length-1;i++){
    const from=TravelCore.itemEnd(items[i]), m=gap(from,items[i+1].time);
    if(m>=GAP_MIN)out.push({from,to:items[i+1].time,after:items[i],before:items[i+1],mins:m});
  }
  const last=items[items.length-1], end=TravelCore.itemEnd(last);
  if(end<PLAN_DAY_END&&gap(end,PLAN_DAY_END)>=GAP_MIN)
    out.push({from:end,to:PLAN_DAY_END,after:last,before:null,mins:gap(end,PLAN_DAY_END)});
  return out;
}
const PLAN_Q=[
  {k:'pace',  label:'여행 속도',   opts:[['여유','여유롭게 · 하루 2~3곳'],['알차게','알차게 · 하루 4~5곳']]},
  {k:'taste', label:'주로 하고 싶은 것 · 2개까지', opts:[['자연','자연·경치'],['맛집','맛집·카페'],['체험','체험·액티비티'],['실내','실내·전시·박물관']]},
  {k:'move',  label:'이동 수단',   opts:[['렌터카','렌터카'],['대중교통','대중교통·도보']]},
  {k:'range', label:'숙소에서 얼마나 멀리까지', opts:[['50','50km 안'],['100','100km 안'],['150','150km 안']]},
];
/* 2026-09-30: 취향(taste)은 배열 — 2개까지 골라 AI가 섞어서 배분합니다 */
let planAns={pace:'여유',taste:['자연'],move:'렌터카',range:'50',day:'all'};
function planTastes(){return Array.isArray(planAns.taste)?planAns.taste:[planAns.taste];}
function tasteLabel(v){return (PLAN_Q[1].opts.find(o=>o[0]===v)||[v,v])[1];}
/* 거리를 재는 기준점 — 숙소가 있으면 숙소, 없으면 여행지 */
function planBase(t){
  let stay='';
  (t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{ if(!stay&&i.cat==='stay'&&i.place)stay=i.place; }));
  return stay||t.place||'';
}
/* ── AI 결과 보관 ──────────────────────────────────────────────
   앱을 잠깐 벗어났다 돌아오면(다른 앱 확인, 화면 꺼짐 등) 휴대폰이 앱을 정리해
   방금 받은 AI 추천이 통째로 사라졌습니다. 다시 만들면 그만큼 비용이 나갑니다.
   그래서 받은 결과를 이 기기에 저장해 두고, 다시 열면 그대로 되살립니다.
   (하루가 지난 결과는 버립니다. 저장되는 것은 추천 목록뿐이고 사진은 넣지 않습니다.) */
const AI_KEEP_MS=24*60*60*1000;
function aiKeepKey(k){return 'gbj_ai_'+(ME.uid||'guest')+'_'+k+'_'+(curTrip||'');}
function aiKeep(k,data){
  try{localStorage.setItem(aiKeepKey(k),JSON.stringify({at:Date.now(),data}));}catch(e){}}
function aiTake(k){
  try{const r=JSON.parse(localStorage.getItem(aiKeepKey(k))||'null');
    if(!r||!r.data)return null;
    if(Date.now()-r.at>AI_KEEP_MS){aiDrop(k);return null;}
    return r;}catch(e){return null;}}
function aiDrop(k){try{localStorage.removeItem(aiKeepKey(k));}catch(e){}}
function agoLabel(at){const m=Math.floor((Date.now()-at)/60000);
  if(m<1)return '방금';
  if(m<60)return m+'분 전';
  const h=Math.floor(m/60); return h<24?h+'시간 전':Math.floor(h/24)+'일 전';}
/* 되살린 결과 위에 붙는 안내 — 새로 만들면 비용이 드는 것을 분명히 알려 줍니다 */
function aiKeptBar(at,fn){
  return `<div class="keptbar">${svg('i-clock')}
    <span>${agoLabel(at)==='방금'?'방금':agoLabel(at)+'에'} 받은 추천이에요. 그대로 쓰셔도 됩니다.</span>
    <button class="lnk" onclick="${fn}">새로 만들기</button></div>`;}

function openPlanWizard(){
  const t=trip(curTrip); if(!t)return;
  planAns={pace:'여유',taste:['자연'],move:'렌터카',range:'50',day:'all'};
  const base=planBase(t);
  const dayOpts=`<option value="all">여행 전체 (${(t.days||[]).length}일)</option>`
    +(t.days||[]).map((d,i)=>`<option value="${i}">${mdLabel(d.date)}(${dowOf(d.date)}) ${dayOrd(i)}${(d.items||[]).length?'':' · 비어 있음'}</option>`).join('');
  openSheet(`<div class="grab"></div><h3>일정 짜기</h3>
    <p class="muted small" style="margin:-8px 0 14px">몇 가지만 고르시면 <b style="color:var(--ink)">서로 다른 2가지 안</b>을 만들어 드려요.</p>
    <label class="fld">어느 날짜를 짤까요</label>
    <select class="input" id="planDay" onchange="planAns.day=this.value">${dayOpts}</select>
    ${PLAN_Q.map(q=>`<label class="fld">${q.label}</label>
      <div class="qrow" data-k="${q.k}">${q.opts.map((o,i)=>{const on=q.k==='taste'?planTastes().includes(o[0]):i===0;
        return `<button class="qopt${on?' on':''}" data-v="${o[0]}" aria-pressed="${on}" onclick="pickPlanOpt('${q.k}','${o[0]}',this)">${o[1]}</button>`;}).join('')}</div>`).join('')}
    ${base?`<p class="muted small" style="margin:-6px 2px 12px">거리는 <b>${esc(base)}</b> 기준으로 재고, <b>범위를 넘는 곳은 자동으로 빼</b> 드려요.</p>`
          :hintBox('i-info','숙소가 등록돼 있지 않아 거리를 정확히 재기 어려워요. 숙소를 먼저 넣으면 더 잘 골라 드려요.')}
    ${t.hasStudent?hintBox('i-users','<b>학생(자녀) 동행</b> 여행이라, 아이와 함께 가기 좋은 곳 위주로 골라 드려요.'):''}
    ${aiQuotaNote(t)}
    <button class="btn brand" id="planBtn" onclick="runPlanAI()">${svg('i-spark','ic')} 2가지 안 만들기</button>
    <div id="planOut"></div>`);
  restorePlan();
}
/* 지난번에 받은 2가지 안이 남아 있으면 그대로 다시 보여 줍니다 (다시 만들지 않음 = 비용 아낌) */
function restorePlan(){
  const r=aiTake('plan'), out=$('planOut'); if(!r||!out)return;
  window.__plans=r.data.plans;
  out.innerHTML=aiKeptBar(r.at,'freshPlan()')+r.data.html;
}
function freshPlan(){aiDrop('plan');window.__plans=null;runPlanAI();}
function pickPlanOpt(k,v,el){
  const row=el.parentElement;
  if(k==='taste'){ /* 2개까지 겹쳐 고르기 — 마지막 하나는 풀 수 없음 */
    let cur=planTastes().slice();
    if(cur.includes(v)){ if(cur.length===1){toast('취향은 하나 이상 골라 주세요.');return;} cur=cur.filter(x=>x!==v); }
    else { if(cur.length>=2){toast('취향은 2개까지 고를 수 있어요. 하나를 풀고 골라 주세요.');return;} cur.push(v); }
    planAns.taste=cur;
    [...row.children].forEach(c=>{const on=cur.includes(c.dataset.v);c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);});
    return; }
  planAns[k]=v;[...row.children].forEach(c=>{c.classList.remove('on');c.setAttribute('aria-pressed','false');});el.classList.add('on');el.setAttribute('aria-pressed','true');}
/* 이미 등록된 일정(도착·체크인 등)을 AI에게 알려 줘야 그 사이를 채울 수 있습니다 */
function planContext(t,onlyIdx){
  return (t.days||[]).map((d,i)=>{
    if(onlyIdx!=null&&i!==onlyIdx)return null;
    const its=(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
    const line=`DAY${i+1} ${d.date}(${dowOf(d.date)}): `+
      (its.length?its.map(x=>`${x.time} ${CAT[x.cat].name} ${x.title}${x.place?'@'+x.place:''}`).join(' / '):'비어 있음');
    /* 어디가 비었고, 그 앞뒤가 어디인지 알려 줘야 이동 거리를 따져 채울 수 있습니다 */
    const fw=freeWindows(d).map(w=>{
      const a=w.after?`${w.after.title}${endPlaceOf(w.after)?'@'+endPlaceOf(w.after):''}`:'하루 시작';
      const b=w.before?`${w.before.title}${startPlaceOf(w.before)?'@'+startPlaceOf(w.before):''}`:'하루 끝';
      return `    · ${w.from}~${w.to} (${w.mins}분) — 직전: ${a} / 다음: ${b}`;}).join('\n');
    return line+(fw?`\n  [비어 있는 시간]\n${fw}`:'\n  [비어 있는 시간] 없음');
  }).filter(Boolean).join('\n');
}
async function runPlanAI(){
  const t=trip(curTrip); if(!t)return;
  window.__planTripId=t.id;
  if(t.days.length>14&&planAns.day==='all'){toast('긴 여행은 날짜를 하루씩 선택해 추천받아 주세요.');return;}
  const b=$('planBtn'); if(b)b.disabled=true;
  const out=$('planOut'); out.innerHTML=aiBusy('일정 2가지 안을 짜는 중…');
  const who=t.hasStudent?'초·중학생 자녀가 함께하는 가족':(t.groupType||'일행');
  const base=planBase(t);
  const km=parseInt(planAns.range)||50;
  const onlyDay=planAns.day==='all'?null:(t.days||[])[parseInt(planAns.day)];
  const dayScope=onlyDay
    ? `DAY ${parseInt(planAns.day)+1} (${onlyDay.date}) 하루만`
    : `여행 전체(${(t.days||[]).length}일)`;
  const prompt=`너는 한국 여행 일정을 짜 주는 도우미다. 아래 여행에 대해 성격이 뚜렷이 다른 2가지 안을 만들어라.

[여행]
- 여행지: ${t.place||''}
- 기간: ${t.start} ~ ${t.end}
- 동행: ${who}
- 원하는 속도: ${planAns.pace==='여유'?'여유롭게(하루 2~3곳)':'알차게(하루 4~5곳)'}
- 주 관심사: ${planTastes().map(tasteLabel).join(' + ')}${planTastes().length>1?' — 두 가지를 한쪽에 치우치지 않게 섞어라. 하루 안에서도 번갈아 넣고, 여러 날이면 날마다 균형 있게 배분하라. 2가지 안은 섞는 비율이나 순서가 서로 달라야 한다.':''}
- 이동 수단: ${planAns.move}
- 숙소(거리 기준점): ${base||'(없음)'}

[짜야 할 범위]
${dayScope}

[이미 정해진 일정과 비어 있는 시간 — 정해진 일정은 절대 바꾸지 말고, 비어 있는 시간만 채워라]
${planContext(t,onlyDay?parseInt(planAns.day):null)}

[반드시 지킬 것]
- ★ 위 [비어 있는 시간]에만 넣어라. 이미 일정이 있는 시간대에는 겹치게 넣지 마라.
- ★ 각 빈 시간의 <직전>·<다음> 일정 장소를 보고, **그 사이를 오갈 수 있는 곳**만 골라라.
  직전 장소에서 가고, 다음 일정 시각까지 돌아올 수 있어야 한다. 이동 시간을 빼고 계산하라.
- ★ 모든 장소는 ${base?`"${base}"`:'숙소'} 에서 직선거리 ${km}km 안이어야 한다. 넘으면 넣지 마라.
- ★ ${onlyDay?`오직 ${onlyDay.date} 하루치만 만들어라. 다른 날짜는 넣지 마라.`:'위 DAY 목록에 있는 날짜만 쓴다.'}
- 빈 시간이 짧으면(2~3시간) 한 곳만, 길면 두세 곳을 넣어라.
- 이미 정해진 항공 도착 시각 전, 출발 시각 후에는 아무것도 넣지 마라.
- 숙소 체크인·체크아웃 시각과 부딪히지 않게 하라.
- 하루 안에서 장소들이 서로 가깝게, 이동이 최소가 되도록 묶어라.
- 실제로 존재하는, 이름이 널리 알려진 곳만 넣어라. 지어내지 마라.
- "place"에는 지도에서 검색되는 정확한 명칭을 쓴다.
- 2가지 안은 컨셉이 뚜렷이 달라야 한다(예: 자연 중심 / 실내·먹거리 중심).

아래 JSON만 출력하라. 설명·마크다운 없이 JSON만.
{"plans":[{"name":"안 이름(12자 이내)","summary":"한 줄 설명(30자 이내)","days":[{"date":"YYYY-MM-DD","items":[{"time":"HH:MM","title":"일정 제목(20자 이내)","place":"지도 검색용 정확한 장소명","kind":"plan 또는 ticket","why":"한 줄 이유(25자 이내)"}]}]}]}`;
  try{
    const j=await window.FB.askJson(prompt);
    /* 날짜 하루만 고른 경우엔 그 날짜만 남깁니다 (AI가 다른 날을 넣어도 걸러짐) */
    const valid=new Set(onlyDay?[onlyDay.date]:(t.days||[]).map(d=>d.date));
    const plans=TravelCore.normalizePlans(j,[...valid]);
    if(!plans.length)throw new Error('일정을 만들지 못했어요');
    out.innerHTML=aiBusy('추천한 곳이 실제로 있는지, 거리가 맞는지 지도에서 확인하는 중…');
    const flat=[];plans.forEach(p=>p.days.forEach(d=>d.items.forEach(x=>flat.push(x))));
    await verifyPlaces(flat);

    /* ── 거리 확인: AI 말만 믿지 않고 실제로 잽니다 ──
       기준점에서 ${km}km 를 넘는 곳은 목록에서 빼고, 무엇을 뺐는지 알려 줍니다.
       (좌표를 못 구한 곳은 잴 수 없으므로 빼지 않고 '미확인'으로 둡니다) */
    const baseGeo=(base&&kakaoReady)?await geocodeSafe(base):null;
    const far=[];
    if(baseGeo&&baseGeo!=='timeout'){
      flat.forEach(x=>{ if(x.geo){ x.km=Math.round(haversine(baseGeo,x.geo)); if(x.km>km)x.tooFar=true; } });
      plans.forEach(p=>{
        p.days.forEach(d=>{
          d.items=d.items.filter(x=>{ if(x.tooFar){far.push(x.title+' ('+x.km+'km)');return false;} return true; });
        });
        p.days=p.days.filter(d=>d.items.length);
      });
    }
    const kept=plans.filter(p=>p.days.length);
    if(!kept.length){
      out.innerHTML=`<div class="card" style="margin-top:12px"><b>${km}km 안에서는 마땅한 곳을 못 찾았어요</b>
        <div class="muted small" style="margin:4px 0 10px">추천된 곳이 모두 범위를 벗어났습니다${far.length?' ('+esc(far.slice(0,3).join(', '))+' 등)':''}.
          범위를 넓혀서 다시 시도해 보세요.</div>
        <button class="btn ghost sm" onclick="runPlanAI()">${svg('i-spark','ic')} 다시 시도</button></div>`;
      return;
    }
    window.__plans=kept;
    const planHtml=`<div class="eyebrow" style="margin-top:16px">${svg('i-spark','ic')} 2가지 안 <span style="font-weight:700;color:var(--muted)">· ${esc(base||'여행지')}에서 ${km}km 안</span></div>`
      +(far.length?`<div class="sugg" style="padding:0"><div class="sm-warn" style="margin:0 0 10px">${svg('i-info')}
          <span>${km}km를 넘어 <b>${far.length}곳</b>을 뺐어요 — ${esc(far.slice(0,3).join(', '))}${far.length>3?' 외 '+(far.length-3)+'곳':''}</span></div></div>`:'')
      +kept.map((p,pi)=>{
        const cnt=p.days.reduce((a,d)=>a+d.items.length,0);
        const miss=p.days.reduce((a,d)=>a+d.items.filter(x=>x.check==='miss').length,0);
        return `<div class="card planopt">
          <div class="row" style="align-items:flex-start">
            <div class="pnum">${pi+1}안</div>
            <div style="flex:1;min-width:0">
              <b style="font-size:15px">${esc(p.name)}</b>
              <div class="muted small" style="margin-top:2px">${esc(p.summary)}</div>
              <div class="muted small" style="margin-top:3px">${p.days.length}일 · ${cnt}건${miss?` · <span style="color:#8A5D10;font-weight:800">지도 미확인 ${miss}건</span>`:''}</div>
            </div></div>
          <div class="pdays">${p.days.map(d=>`
            <div class="pd"><div class="pdh">${mdLabel(d.date)}(${dowOf(d.date)})</div>
              ${d.items.map(x=>`<div class="pdi"><span class="pt">${esc(x.time)}</span>
                <span class="px">${esc(x.title)}${x.check==='miss'?' <span class="pw">?</span>':''}</span>
                ${x.km!=null?`<span class="pkm">${x.km}km</span>`:''}</div>`).join('')}
            </div>`).join('')}</div>
          <button class="btn ghost sm" style="margin-top:11px" onclick="savePlan(${pi})">${svg('i-check','ic')} 이 안으로 일정 채우기</button>
        </div>`;}).join('')
      +`<p class="muted small" style="margin-top:2px">AI가 짠 초안이에요. 저장한 뒤 자유롭게 고치실 수 있어요.
        옆의 <b>km</b>는 ${esc(base||'여행지')}에서 잰 직선거리, <b>?</b> 는 지도에서 못 찾은 곳이에요.</p>`;
    out.innerHTML=planHtml;
    aiKeep('plan',{plans:kept,html:planHtml});   // 앱을 벗어났다 와도 남아 있게
  }catch(e){
    out.innerHTML=aiErrCard(e,'일정을 만들지 못했어요','runPlanAI()');
  }finally{ const bb=$('planBtn'); if(bb)bb.disabled=false; }
}
function savePlan(pi){
  const t=trip(curTrip); const p=(window.__plans||[])[pi]; if(!t||!p)return;
  if(window.__planTripId&&window.__planTripId!==t.id){toast('다른 여행의 추천이에요. 이 여행에서 다시 추천받아 주세요.');return;}
  const clashes=TravelCore.planConflicts(t,p);
  if(clashes.length){openModal('<h3>일정 시간이 겹쳐요</h3><p class="muted small">방문 60분·이동 여유 15분을 기준으로 기존 일정 또는 추천 일정끼리 겹치는 항목이 있어요. 조건을 바꿔 다시 추천받거나, 필요한 장소를 직접 추가해 주세요.</p><p class="draft-warning">'+clashes.map(x=>esc(x.date+' '+x.time+' '+x.title)).join('<br>')+'</p><button class="btn ghost" onclick="openPlanWizard()">추천 조건으로 돌아가기</button>');return;}
  const list=[];
  p.days.forEach(d=>{
    const di=dayIndexFor(t,d.date); if(di<0)return;
    d.items.forEach(x=>list.push({di,resv:'',obj:{_id:uid(),cat:x.kind,time:x.time,
      title:x.title,place:x.place,sub:x.why?('AI 추천 · '+x.why):'AI 추천',
      by:ME.name,createdBy:ME.uid,comments:[],map:!!x.place,aiGenerated:true}}));
  });
  if(!list.length){toast('저장할 일정이 없어요');return;}
  const res=screenDups(t,list);
  if(res.dups.length){askDup(t,res);return;}
  aiDrop('plan');                                  // 이미 일정에 넣었으니 보관본은 버립니다
  commitPlan(t,res.fresh,'');
}

/* ============================================================================
   기능 ② 비어 있는 시간에 무엇을 할지 추천받기
   · 빈 시간을 찾는 것은 계산(AI 아님), 무엇을 할지 고르는 것만 AI가 합니다.
   · 추천은 '직전 일정 장소 근처'로 한정해야 쓸모가 있습니다.
   ============================================================================ */
let gapCtx=null;    // {prev, next, date, di, mins}
function openGapSuggest(prevId){
  const t=trip(curTrip); const f=itemById(prevId); if(!t||!f)return;
  const items=(f.d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
  const k=items.findIndex(x=>x._id===prevId); const nx=items[k+1]; if(!nx)return;
  const mins=Math.round((dObj(f.d.date,nx.time)-dObj(f.d.date,TravelCore.itemEnd(f.it)))/60000);
  gapCtx={prev:f.it,next:nx,date:f.d.date,di:dayIndexFor(t,f.d.date),mins};
  openSheet(`<div class="grab"></div><h3>비어 있는 시간</h3>
    <p class="muted small" style="margin:-8px 0 12px">${mdLabel(f.d.date)}(${dowOf(f.d.date)}) ·
      <b style="color:var(--ink)">${esc(TravelCore.itemEnd(f.it))} ~ ${esc(nx.time)}</b> · ${gapText(mins)}</p>
    <div class="card" style="padding:12px 13px;background:var(--paper);box-shadow:none">
      <div class="muted small">앞 일정 <b style="color:var(--ink)">${esc(tidyTitle(f.it.title,22))}</b>${f.it.place?' · '+esc(f.it.place):''}</div>
      <div class="muted small" style="margin-top:3px">다음 일정 <b style="color:var(--ink)">${esc(tidyTitle(nx.title,22))}</b>${nx.place?' · '+esc(nx.place):''}</div>
    </div>
    ${hintBox('i-spark','앞 일정 장소 <b>근처</b>에서, 다음 일정 시각까지 <b>충분히 돌아올 수 있는</b> 곳으로 3가지를 추천해 드려요.')}
    ${aiQuotaNote(t)}
    <button class="btn brand" id="gapBtn" onclick="runGapSuggest()">${svg('i-spark','ic')} 추천받기</button>
    <div id="gapOut"></div>`);
  restoreGap(prevId);
}
function restoreGap(prevId){
  const r=aiTake('gap_'+prevId), out=$('gapOut'); if(!r||!out)return;
  window.__gapList=r.data.list;
  out.innerHTML=aiKeptBar(r.at,'freshGap()')+r.data.html;
}
function freshGap(){if(gapCtx&&gapCtx.prev)aiDrop('gap_'+gapCtx.prev._id);window.__gapList=null;runGapSuggest();}
async function runGapSuggest(){
  const t=trip(curTrip); if(!t||!gapCtx)return;
  const b=$('gapBtn'); if(b)b.disabled=true;
  const out=$('gapOut'); out.innerHTML=aiBusy('어울리는 곳을 찾는 중…');
  const g=gapCtx;
  const who=t.hasStudent?'초·중학생 자녀가 함께 있는 가족':(t.groupType||'일행');
  const prompt=`너는 한국 여행 일정을 짜 주는 도우미다. 아래 상황에서 빈 시간에 할 만한 것을 3가지 추천해라.

[상황]
- 여행지: ${t.place||''}
- 날짜: ${g.date} (${dowOf(g.date)}요일)
- 비는 시간: ${g.prev.time} ~ ${g.next.time} (약 ${g.mins}분)
- 직전 일정: ${g.prev.title}${endPlaceOf(g.prev)?' / 위치: '+endPlaceOf(g.prev):''}
- 다음 일정: ${g.next.title}${startPlaceOf(g.next)?' / 위치: '+startPlaceOf(g.next):''}
- 동행: ${who}

[반드시 지킬 것]
- 직전 일정 위치에서 자동차로 30분 이내 거리로 한정한다.
- 이동 시간을 빼고도 다음 일정 시각까지 여유 있게 돌아올 수 있어야 한다.
- 실제로 존재하는, 이름이 널리 알려진 곳만 추천한다. 지어내지 마라.
- "place"에는 지도에서 검색되는 정확한 명칭을 쓴다(지점명 포함).
- 확실하지 않으면 3개보다 적게 추천해도 된다.

아래 JSON만 출력하라. 설명·마크다운 없이 JSON만.
{"items":[{"title":"할 일(15자 이내)","place":"지도 검색용 정확한 장소명","time":"HH:MM 시작 권장 시각","stay":머무는분수(숫자),"why":"추천 이유 한 줄(25자 이내)"}]}`;
  try{
    const j=await window.FB.askJson(prompt);
    let list=(j.items||[]).slice(0,3).map(x=>({
      title:String(x.title||'').slice(0,40),
      place:String(x.place||'').slice(0,60),
      time:fixTime(x.time,g.prev.time),
      stay:Math.max(20,Math.min(g.mins,parseInt(x.stay)||60)),
      why:String(x.why||'').slice(0,60)}))
      .filter(x=>x.title);
    if(!list.length)throw new Error('추천을 찾지 못했어요');
    out.innerHTML=aiBusy('추천한 곳이 실제로 있는지 지도에서 확인하는 중…');
    list=await verifyPlaces(list);
    /* 앞 일정 위치에서 얼마나 걸리는지 실제 좌표로 계산해 함께 보여 줍니다 */
    const fromRaw=endPlaceOf(g.prev)&&kakaoReady?await geocodeSafe(endPlaceOf(g.prev)):null;
    const from=(fromRaw&&fromRaw!=='timeout')?fromRaw:null;
    window.__gapList=list;
    const gapHtml=`<div class="eyebrow" style="margin-top:16px">${svg('i-spark','ic')} 추천 ${list.length}가지</div>`
      +list.map((x,i)=>{
        let move='';
        if(from&&x.geo){const tv=estimateTravel(haversine(from,x.geo));
          move=`<span class="sm-move">${svg(tv.icon)} ${tv.mode} 약 ${tv.min}분</span>`;}
        const warn=x.check==='miss'
          ? `<div class="sm-warn">${svg('i-info')} 지도에서 못 찾은 곳이에요. 실제로 있는지 한 번 확인해 주세요.</div>`
          : (x.check==='skip'?`<div class="sm-warn">${svg('i-info')} 지금은 지도를 쓸 수 없어 확인하지 못했어요.</div>`:'');
        return `<div class="card sugg">
          <div class="row" style="align-items:flex-start">
            <div class="tile" style="background:${CAT_BG.plan};color:var(--c-plan)">${svg('i-pin')}</div>
            <div style="flex:1;min-width:0">
              <b style="font-size:14.5px">${esc(x.title)}</b>
              <div class="muted small" style="margin-top:2px">${esc(x.time)} 시작 · ${x.stay}분 · ${esc(x.place)}</div>
              ${x.why?`<div class="sm-why">${esc(x.why)}</div>`:''}
              ${move}
            </div></div>
          ${warn}
          <button class="btn ghost sm" style="margin-top:10px" onclick="addSuggestion(${i})">${svg('i-plus','ic')} 이 일정 추가하기</button>
        </div>`;}).join('')
      +`<p class="muted small" style="margin-top:2px">AI 추천이라 사실과 다를 수 있어요. 영업시간·휴무는 꼭 확인해 주세요.</p>`;
    out.innerHTML=gapHtml;
    aiKeep('gap_'+g.prev._id,{list,html:gapHtml});
  }catch(e){
    out.innerHTML=aiErrCard(e,'추천을 만들지 못했어요','runGapSuggest()');
  }finally{ const bb=$('gapBtn'); if(bb)bb.disabled=false; }
}
async function addSuggestion(i){
  const t=trip(curTrip); const x=(window.__gapList||[])[i]; if(!t||!x||!gapCtx)return;
  const obj={_id:uid(),cat:'plan',time:x.time,title:x.title,place:x.place,
    sub:x.why?('AI 추천 · '+x.why):'AI 추천',by:ME.name,createdBy:ME.uid,comments:[],map:!!x.place};
  const f=findDup(t,obj.cat,gapCtx.date,obj.time,obj.title,'',obj);
  if(f){confirmDupOne(t,gapCtx.di,obj,f);return;}
  aiDrop('gap_'+gapCtx.prev._id);
  await commitPlan(t,[{di:gapCtx.di,obj}]);
}

/* 2026-10-26: '무엇을 추가할까요?' 선택 화면을 없앴습니다 — 바로 입력 칸이 열리고, 예약 문자·사진은 그 안의 버튼으로 */
function openAddChoice(dayIdx){openAddItem(dayIdx);}
/* 지금 보고 있는 범위(하루 또는 전체)의 분류별 건수 */
function catCounts(t,all,di){
  const c={}; const ds = all ? (t.days||[]) : [(t.days||[])[di]].filter(Boolean);
  ds.forEach(d=>(d.items||[]).forEach(i=>{c[i.cat]=(c[i.cat]||0)+1;}));
  return c;}
/* ＋버튼 — 모든 분류를 건수와 함께 보여주고 고르게 */
function openFilterSheet(){
  const t=trip(curTrip);if(!t)return;
  const c=catCounts(t,viewAll,curDay);
  const have=CAT_ORDER.filter(k=>c[k]);
  const tot=have.reduce((a,k)=>a+c[k],0);
  const row=(key,name,icon,n,bg,col)=>`<div class="frow ${key===curFilter?'on':''}" onclick="selFilter('${key}');closeOv()">
      <div class="tile" style="width:34px;height:34px;background:${bg};color:${col}">${svg(icon)}</div>
      <b>${name}</b><span class="fc">${n}건</span>${key===curFilter?svg('i-check','ic'):''}</div>`;
  openSheet('<div class="grab"></div><h3>분류로 골라 보기</h3>'
    +'<p class="muted small" style="margin:-8px 0 10px">'+(viewAll?'전체 일정':dayOrd(curDay))+' 기준 건수예요.</p>'
    +row('all','전체','i-grid',tot,'var(--paper)','var(--ink-2)')
    +have.map(k=>row(k,CAT[k].name,CAT[k].icon,c[k],CAT_BG[k],CAT[k].color)).join(''));}
function selDay(i){viewAll=false;curDay=i;renderDetail();}
function selAll(){viewAll=true;renderDetail();}
function toggleRow(id){openRows[id]=!openRows[id];
  window.__justOpened=openRows[id]?id:null;   // 방금 펼친 줄 (아래 axSheetIn 이 씁니다)
  renderDetail();}
function toggleDay(i){
  /* 2026-12-22: 다시 그린 뒤 카드 높이를 전→후로 0.25초에 잇고, 내용은 0.08초 뒤 나타납니다(아코디언). 아래 줄이 튀지 않습니다 */
  const before=document.querySelectorAll('#detail .daycard')[i];const h0=before?before.getBoundingClientRect().height:0;
  openDays[i]=!openDays[i];renderDetail();
  const after=document.querySelectorAll('#detail .daycard')[i];if(!after||!h0||MOTION_OFF)return;
  const h1=after.getBoundingClientRect().height;if(Math.abs(h1-h0)<2)return;
  after.style.transition='none';after.style.height=h0+'px';void after.offsetHeight;
  after.style.transition='height .25s cubic-bezier(.22,.8,.28,1)';after.style.height=h1+'px';
  const tl=after.querySelector('.tl');if(tl)tl.classList.add('enter');
  setTimeout(()=>{after.style.height='';after.style.transition='';},280);}
function expandAllDays(on){var t=trip(curTrip);openDays={};openRows={};
  if(on)for(var i=0;i<(t.days||[]).length;i++)openDays[i]=true;
  renderDetail();}
function selFilter(k){curFilter=k;renderDetail();}

/* ---- 데이터 변경 → Firestore 저장 ---- */
async function save(){const t=trip(curTrip);if(!t)return false;try{await window.FB.saveTrip(t);return true;}catch(e){return false;}}
function togglePack(idx){const t=trip(curTrip);if(!t||!t.pack||!t.pack[idx])return;t.pack[idx].done=!t.pack[idx].done;
  /* 2026-12-21: 목록을 다시 그리지 않고 그 줄만 바꿉니다 — 체크 선이 그려지는 움직임(라인 드로잉)이 보이도록 */
  const row=document.querySelector('.pk[data-pk="'+idx+'"]');
  if(row){row.classList.toggle('on',t.pack[idx].done);row.setAttribute('aria-checked',t.pack[idx].done?'true':'false');}else renderDetail();
  save();}
function itemById(id){const t=trip(curTrip);for(const d of (t.days||[])){const it=(d.items||[]).find(x=>x._id===id);if(it)return {it,d};}return null;}
function vote(idx){const t=trip(curTrip);const p=t.proposals[idx];p.votes=p.votes||[];
  const k=p.votes.indexOf(ME.uid);if(k>=0)p.votes.splice(k,1);else p.votes.push(ME.uid);renderDetail();save();}
function openPropose(){openSheet(`<div class="grab"></div><h3>후보 장소 제안</h3>
  <p class="muted small" style="margin:0 0 12px">고민되는 곳을 올리면 멤버들이 투표로 정할 수 있어요.</p>
  <label class="fld">장소/메뉴 이름</label><input class="input" id="ppName" placeholder="예: 저녁 · 흑돼지 명가">
  <label class="fld">지역(선택)</label><input class="input" id="ppPlace" placeholder="예: 제주시">
  <button class="btn brand" onclick="savePropose()">${svg('i-check','ic')} 제안하기</button>`);}
function askDelProp(idx){var t=trip(curTrip);if(!t||!t.proposals||!t.proposals[idx])return;
  var p=t.proposals[idx];
  openModal('<b style="font-size:16px">이 후보를 삭제할까요?</b>'
    +'<div class="card" style="margin:12px 0;padding:12px;text-align:left"><b style="font-size:14px">'+esc(p.name)+'</b>'
    +'<div class="muted small">'+esc(p.place||'')+' · '+((p.votes||[]).length)+'표</div></div>'
    +'<div class="row" style="gap:10px"><button class="btn ghost" style="flex:1" onclick="closeOv()">취소</button>'
    +'<button class="btn" style="flex:1;background:#B3202E" onclick="delProp('+idx+')">삭제</button></div>');}
async function delProp(idx){var t=trip(curTrip);if(!t||!t.proposals)return;
  t.proposals.splice(idx,1);if(await save()){closeOv();toast('후보를 삭제했어요');renderDetail();}}
async function savePropose(){const t=trip(curTrip);const n=$('ppName').value.trim();if(!n){toast('이름을 입력해 주세요.');return;}
  t.proposals=t.proposals||[];t.proposals.push({_id:uid(),name:n,place:$('ppPlace').value.trim(),votes:[ME.uid],createdBy:ME.uid});
  if(await save()){closeOv();toast('제안했어요');renderDetail();}}
function openComments(id){const f=itemById(id);if(!f)return;const it=f.it;it.comments=it.comments||[];
  const list=it.comments.length?it.comments.map(c=>`<div class="cmt"><span class="cw" style="color:${AVCOL[(c.who||'').charCodeAt(0)%AVCOL.length]}">${esc(c.who)}</span>${esc(c.text)}</div>`).join(''):`<p class="muted small center" style="padding:14px 0">아직 의견이 없어요. 첫 의견을 남겨보세요.</p>`;
  openSheet(`<div class="grab"></div><h3>${esc(it.title)}</h3>
    <div class="cmts">${list}</div>
    <div class="row" style="gap:8px;margin-top:12px"><input class="input" id="cIn" style="margin:0" placeholder="의견 남기기…">
      <button class="btn brand" style="width:54px;flex-shrink:0" onclick="addComment('${id}')" aria-label="보내기">${svg('i-right','ic')}</button></div>`);}
async function addComment(id){const f=itemById(id);if(!f)return;const v=$('cIn').value.trim();if(!v)return;
  f.it.comments=f.it.comments||[];f.it.comments.push({_id:uid(),who:ME.name,uid:ME.uid,text:v.slice(0,2000)});if(await save()){closeOv();toast('의견을 남겼어요');rerender();}}
/* 그 날의 마지막 일정 두 시간 뒤를 기본 시간으로 (없으면 10:00) */
function nextSlot(t,di){const its=((t.days||[])[di]||{}).items||[]; if(!its.length)return '10:00';
  const last=its.map(i=>i.time||'').sort().pop(); const h=Math.min(22,(parseInt(last.slice(0,2),10)||9)+2); return String(h).padStart(2,'0')+':00';}
function openAddItem(dayIdx){const t=trip(curTrip);if(!t||!t.days.length){toast('여행 날짜가 필요해요.');return;}
  dayIdx=Math.min(Math.max(0,dayIdx||0),t.days.length-1);
  const dayOpts=t.days.map((d,i)=>`<option value="${i}" ${i===dayIdx?'selected':''}>${mdLabel(d.date)}(${dowOf(d.date)}) ${dayOrd(i)}</option>`).join('');
  /* 2026-10-26: 제목을 맨 위에, 장소·메모는 접어서 입력 6칸 → 3칸. 예약 문자·사진 추가는 선택 화면 대신 여기 버튼으로 */
  openSheet(`<div class="grab"></div><h3>일정·예약 추가</h3>
    <div class="add-alt"><button type="button" class="chip-btn" onclick="closeOv();pasteDay=${dayIdx};routeTo('paste')">${svg('i-clip','ic')} 문자·투어 붙여넣기</button><button type="button" class="chip-btn" onclick="closeOv();openPhotoAdd(${dayIdx})">${svg('i-camera','ic')} 사진으로 추가</button></div>
    <label class="fld">무엇을 하나요?</label><input class="input" id="aTitle" placeholder="예: 성산일출봉, 흑돼지 저녁" autofocus maxlength="200">
    <label class="fld">분류</label>${catPicker('aCat','plan')}
    <div class="row" style="gap:8px;align-items:flex-start"><div style="flex:1.5;min-width:0"><label class="fld">날짜</label><select class="input" id="aDay">${dayOpts}</select></div><div style="flex:1;min-width:0"><label class="fld">시간</label><input class="input" id="aTime" type="time" lang="ko-KR" value="${nextSlot(t,dayIdx)}"></div></div>
    <details class="more" id="aMore"><summary>${svg('i-pin','ic')} 장소·메모 더 적기</summary>
      <label class="fld">장소</label><input class="input" id="aPlace" placeholder="예: 오죽헌, 할머니댁" autocomplete="off" maxlength="200">
      <label class="fld">메모</label><input class="input" id="aSub" placeholder="예약번호·인원 등" maxlength="6000"></details>
    ${doneBtn('aDone','saveAddItem()','추가하기')}`);
  attachPlacePicker('aPlace');
  $('aDay').addEventListener('change',()=>{$('aTime').value=nextSlot(t,parseInt($('aDay').value)||0);});}
async function saveAddItem(){const t=trip(curTrip);const title=$('aTitle').value.trim();if(!title){toast('제목을 입력해 주세요.');return;}
  const di=parseInt($('aDay').value)||0;const place=$('aPlace').value.trim();
  const obj={_id:uid(),cat:$('aCat').value,time:$('aTime').value||"09:00",title,place,sub:$('aSub').value.trim(),by:ME.name,createdBy:ME.uid,comments:[],map:!!place};
  takeGeo('aPlace',obj,t);
  const f=findDup(t,obj.cat,t.days[di].date,obj.time,obj.title,'',obj);
  if(f){confirmDupOne(t,di,obj,f);return;}
  if(!sheetIsCurrent($('aTitle')))return;      /* 두 번 눌러도 한 번만 */
  await commitPlan(t,[{di,obj}]);}
/* 한 건 중복 확인 */
function confirmDupOne(t,di,obj,f){
  window.__dupOne={t:t,di:di,obj:obj};
  openModal('<b style="font-size:16px">이미 같은 일정이 있어요</b>'
    +'<div class="card" style="margin:12px 0;text-align:left;padding:12px"><b style="font-size:14px">'+esc(f.it.title)+'</b>'
    +'<div class="muted small">'+esc(f.date.slice(5).replace('-','/'))+' '+esc(f.it.time||'')+'</div></div>'
    +'<p class="muted small" style="margin:0 0 14px">그래도 추가하시겠어요?</p>'
    +'<div class="row" style="gap:10px"><button class="btn ghost" style="flex:1" onclick="closeOv()">취소</button>'
    +'<button class="btn brand" style="flex:1" onclick="dupOneGo()">그래도 추가</button></div>');}
async function dupOneGo(){var d=window.__dupOne;if(!d)return;window.__dupOne=null;await commitPlan(d.t,[{di:d.di,obj:d.obj}]);}
function openEditItem(id){const f=itemById(id);if(!f)return;const it=f.it;const t=trip(curTrip);
  window.__editTripDraft=window.FB.createDraft?window.FB.createDraft(t):TravelCore.clone(t);
  const catOpts=CAT_ORDER.map(k=>`<option value="${k}" ${k===it.cat?'selected':''}>${CAT[k].name}</option>`).join('');
  /* 날짜도 고칠 수 있어야 합니다 — 예전에는 시간만 바꿀 수 있어 하루 밀린 일정을 옮길 방법이 없었습니다 */
  const curIdx=(t&&t.days)?t.days.findIndex(d=>d.date===f.d.date):0;
  const dayOpts=((t&&t.days)||[]).map((d,i)=>
    `<option value="${i}" ${i===curIdx?'selected':''}>${mdLabel(d.date)}(${dowOf(d.date)}) ${dayOrd(i)}</option>`).join('');
  openSheet(`<div class="grab"></div><h3>일정 수정</h3>
    <label class="fld">분류</label>${catPicker('eCat',it.cat)}
    ${it.cat==='transport'?`<label class="fld">교통수단</label><select class="input" id="eWay">${[['','자동으로'],['plane','비행기'],['train','기차'],['bus','버스'],['ship','배'],['car','자동차']].map(([v,n])=>`<option value="${v}" ${v===(it.way||'')?'selected':''}>${n}</option>`).join('')}</select>`:''}
    <div class="row" style="gap:8px;align-items:flex-start">
      <div style="flex:1.5;min-width:0"><label class="fld">날짜</label><select class="input" id="eDay">${dayOpts}</select></div>
      <div style="flex:1;min-width:0"><label class="fld">시간</label><input class="input" id="eTime" type="time" lang="ko-KR" value="${esc(it.time)}"></div></div>
    <label class="fld">제목</label><input class="input" id="eTitle" value="${esc(it.title)}">
    <label class="fld">장소</label><input class="input" id="ePlace" value="${esc(it.place||'')}" autocomplete="off" maxlength="200">
    <label class="fld">메모</label><input class="input" id="eSub" value="${esc(it.sub||'')}">
    ${doneBtn('eDone',"saveEditItem('"+id+"')",'저장')}`);
  attachPlacePicker('ePlace',it);}
async function saveEditItem(id){const t=window.__editTripDraft;if(!t)return;const d=t.days.find(d=>d.items.some(i=>i._id===id));if(!d)return;const f={d,it:d.items.find(i=>i._id===id)},it=f.it;
  it.cat=$('eCat').value;it.time=$('eTime').value||it.time;it.title=$('eTitle').value.trim()||it.title;
  it.place=$('ePlace').value.trim();it.sub=$('eSub').value.trim();it.map=!!it.place;
  if($('eWay')){if($('eWay').value)it.way=$('eWay').value;else delete it.way;}
  takeGeo('ePlace',it,t);
  /* 날짜가 바뀌었으면 그 날로 옮깁니다 */
  const newIdx=parseInt(($('eDay')||{}).value);
  const oldIdx=(t&&t.days)?t.days.findIndex(d=>d.date===f.d.date):-1;
  if(t&&t.days&&!isNaN(newIdx)&&newIdx>=0&&newIdx<t.days.length&&newIdx!==oldIdx){
    f.d.items=(f.d.items||[]).filter(x=>x._id!==it._id);      // 원래 날에서 빼고
    pushItem(t,newIdx,it);                                    // 새 날에 넣기(시간순 정렬 포함)
  }else{
    f.d.items.sort((a,b)=>a.time.localeCompare(b.time));
  }
  if(doneBusy('eDone'))return;
  if(await doneRun('eDone',async()=>{try{await window.FB.saveTrip(t);return true;}catch(e){return false;}},'저장됐어요')){window.__editTripDraft=null;window.__justAdded=id;closeOv();rerender();markFresh();}}
function delItem(id){openModal(`<b style="font-size:16px">이 일정을 삭제할까요?</b>
  <p class="muted small" style="margin:8px 0 16px">삭제하면 되돌릴 수 없습니다.</p>
  <div class="row" style="gap:10px"><button class="btn ghost" style="flex:1" onclick="closeOv()">취소</button>
  <button class="btn" style="flex:1;background:#B3202E" onclick="doDelItem('${id}')">삭제</button></div>`);}
async function doDelItem(id){PENDING_ADD.delete(id);const t=trip(curTrip);(t.days||[]).forEach(d=>{d.items=(d.items||[]).filter(x=>x._id!==id);});
  if(await save()){closeOv();toast('삭제했습니다');rerender();}}
function askDeleteTrip(){openModal(`<b style="font-size:16px">여행을 삭제할까요?</b>
  <p class="muted small" style="margin:8px 0 16px">모든 일정·의견이 함께 사라지며 되돌릴 수 없습니다.</p>
  <div class="row" style="gap:10px"><button class="btn ghost" style="flex:1" onclick="closeOv()">취소</button>
  <button class="btn" style="flex:1;background:#B3202E" onclick="doDeleteTrip()">삭제</button></div>`);}
async function doDeleteTrip(){const id=curTrip;closeOv();await window.FB.deleteTrip(id);curTrip=null;toast('여행을 삭제했습니다');switchTab('trips');}

/* ---- 새 여행 ---- */
/* ── 메일 인증은 '사람을 초대할 때'와 '모두에게 보이는 글(추천·도움돼요·신고)'에만 필요합니다 (v12.9.4) ──────────
   참여·사진·새 여행까지 막았더니, 인증 메일이 안 오면 초대받은 가족이 아예 쓰지 못했습니다. 보안 규칙 9판과 짝입니다. */
/* v12.9.4: 창은 '실제로 보냈을 때만' 보냈다고 말합니다. (예전에는 메일을 보내지 않으면서 "보낸 메일에서"라고 안내했습니다) */
const VF={why:'',err:'',code:'',note:'',busy:false,last:0,timer:0};
const vfBox=()=>{const b=document.getElementById('vfBox');return sheetIsCurrent(b)?b:null;};   /* 닫힌 창의 내용은 뒤에 남아 있어 '열려 있을 때만' 찾습니다 */
const vfKey=uid=>'gbj_vmail_'+uid;
function verifySentAt(){try{const n=+localStorage.getItem(vfKey(ME.uid))||0;return Date.now()-n<86400000?n:0;}catch(e){return 0;}}
window.noteVerifyMail=function(uid,err){
  VF.last=Date.now(); const c=String((err&&err.code)||'');
  VF.code=c.replace(/^auth\//,'').slice(0,60)||'unknown';
  VF.err=!err?'':/too-many|quota/.test(c)?'many':c.includes('network')?'net':'etc';
  if(!err)try{localStorage.setItem(vfKey(uid),String(VF.last));}catch(e){}
  if(vfBox())drawVerify();
};
function needVerify(why){
  if(ME.verified)return false;
  VF.why=why||''; VF.note=''; VF.busy=false;
  openModal('<div id="vfBox" class="vf"></div>'); drawVerify(); checkVerify(true);
  return true;
}
function drawVerify(ask){
  const box=vfBox(); if(!box)return; clearTimeout(VF.timer);
  const at=verifySentAt(), left=Math.max(0,Math.ceil((VF.last+60000-Date.now())/1000)), d=new Date(at);
  const when=at?(d.toDateString()===new Date().toDateString()?'':(d.getMonth()+1)+'월 '+d.getDate()+'일 ')+d.toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})+'에 보냄':'';
  const btn=(cls,label,fn,off)=>`<button class="btn ${cls}" onclick="${fn}"${off?' disabled':''}>${label}</button>`;
  const send=(cls,label,wait)=>btn(cls,VF.busy?'보내는 중…':wait&&left?label+' · '+left+'초 뒤':label,'mailVerify()',VF.busy||(wait&&left>0));
  const done=cls=>btn(cls,cls==='brand'?'인증했어요':'이미 인증했어요','recheckVerify()',VF.busy);
  let t,p,b;
  if(ask){t='다른 주소로 다시 가입할까요?';p='로그아웃한 뒤 맞는 주소로 새로 가입해요.';b=btn('brand','로그아웃하고 다시 가입','reSignup()')+btn('ghost','돌아가기','drawVerify()');}
  else if(VF.err){t='메일을 보내지 못했어요';
    p={many:'요청이 많아 잠시 막혔어요. 이미 받은 메일이 있으면 그 링크를 누르고, 없으면 한두 시간 뒤에 다시 보내 주세요.',net:'인터넷 연결을 확인한 뒤 다시 눌러 주세요.',etc:'로그아웃했다가 다시 로그인한 뒤 눌러 주세요. 계속 안 되면 아래 글자를 알려 주세요.<br><span>'+esc(VF.code)+'</span>'}[VF.err];
    b=VF.err==='many'?done('brand')+send('ghost','다시 보내기',true):send('brand','다시 보내기')+(VF.err==='etc'?btn('ghost','문의하기','openSupport()'):done('ghost'));}
  else if(at){t='인증 메일을 보냈어요';p='메일의 링크를 누른 뒤 이 화면으로 돌아오세요. 안 보이면 <b>스팸함</b>도 봐 주세요.';b=done('brand')+send('ghost','다시 보내기',true);}
  else{t=VF.why?VF.why+' 메일 인증이 필요해요':'메일 인증을 해 두세요';p='버튼을 누르면 이 주소로 인증 메일을 보내 드려요.';b=send('brand','인증 메일 보내기')+done('ghost');}
  box.innerHTML=`<div class="vf-x"><button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <h3>${t}</h3><p class="vf-to"><b>${esc(ME.email).replace('@','<wbr>@')}</b>${when&&!ask?'<span>'+when+'</span>':''}</p><p class="vf-p">${p}</p>
    <p class="vf-note" role="status">${ask?'':esc(VF.note)}</p>${b}
    ${ask?'':`<button class="lnk" onclick="${TRIPS.length?'openSupport()':'drawVerify(true)'}">주소가 틀렸어요</button>`}`;
  if(left&&!ask&&!VF.busy)VF.timer=setTimeout(()=>drawVerify(),1000);
}
async function mailVerify(){
  if(VF.busy)return; const uid=ME.uid; VF.busy=true; VF.note=''; drawVerify(); let err=null;
  try{await window.FB.sendVerify();}catch(e){err=e;}
  VF.busy=false; if(ME.uid===uid)window.noteVerifyMail(uid,err);
}
async function checkVerify(quiet){
  const uid=ME.uid; let ok=false,bad=false;
  try{ok=await window.FB.refreshVerified();}catch(e){bad=true;}
  if(ME.uid!==uid||ME.verified)return;
  if(ok){verifyDone();return;}
  if(!quiet){VF.note=bad?'확인하지 못했어요. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.':'아직 인증되지 않았어요. 메일의 링크를 누른 뒤 다시 눌러 주세요.';drawVerify();}
}
function recheckVerify(){return checkVerify(false);}
function verifyDone(){
  ME.verified=true; clearTimeout(VF.timer); VF.err=''; try{localStorage.removeItem(vfKey(ME.uid));}catch(e){}
  if(vfBox())closeOv(); rerender(); toast('인증됐어요. 하던 일을 이어서 해 주세요.');
}
async function reSignup(){await window.FB.logout();setTimeout(()=>{if(!ME.uid||$('login').classList.contains('active'))authMode('signup');},300);}
/* 메일 앱에 다녀오면 스스로 확인합니다 */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vfBox()&&!VF.busy)checkVerify(true);});
/* ══ 기간 달력 ══════════════════════════════════════════════
   출발일·도착일을 칸 두 개에 따로 넣던 것을, 달력 하나에서 **두 번 탭**으로 끝냅니다.
   · 첫 탭 = 출발일, 둘째 탭 = 도착일 (출발일보다 앞을 누르면 출발일을 다시 잡음)
   · 위의 [당일·1박 2일·…] 을 누르면 출발일 기준으로 도착일이 자동으로 잡힘
   · 결과는 숨은 칸(startId/endId)에 'YYYY-MM-DD' 로 들어가서, 저장 코드는 그대로 씁니다. */
const RP_DOW=['일','월','화','수','목','금','토'];
function rpIso(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function rpParse(v){ if(!v||v.length!==10)return null; const d=new Date(+v.slice(0,4),+v.slice(5,7)-1,+v.slice(8,10)); return isNaN(d)?null:d; }
function rpAdd(d,n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
function rpLabel(v){ const d=rpParse(v); if(!d)return ''; return (d.getMonth()+1)+'/'+d.getDate()+'('+RP_DOW[d.getDay()]+')'; }
function mountRangePicker(boxId,startId,endId){
  const box=document.getElementById(boxId), sIn=document.getElementById(startId), eIn=document.getElementById(endId);
  if(!box||!sIn||!eIn)return;
  const today=rpIso(new Date());
  const st={start:sIn.value||'', end:eIn.value||'', phase:'start'};
  const base=rpParse(st.start)||new Date();
  st.y=base.getFullYear(); st.m=base.getMonth();
  if(st.start&&st.end)st.phase='start';

  const nights=function(){ if(!st.start||!st.end)return null;
    return Math.round((rpParse(st.end)-rpParse(st.start))/86400000); };
  const sync=function(){ sIn.value=st.start; eIn.value=st.end; };
  const summary=function(){
    const n=nights();
    if(!st.start)return `<b>출발일을 눌러 주세요</b>`;
    if(!st.end)return `<b>${rpLabel(st.start)}</b><span>→ 도착일을 눌러 주세요</span>`;
    return `<b>${rpLabel(st.start)} → ${rpLabel(st.end)}</b><span>${n===0?'당일':n+'박 '+(n+1)+'일'}</span>`;
  };
  const draw=function(){
    sync();
    const first=new Date(st.y,st.m,1), last=new Date(st.y,st.m+1,0);
    let cells='';
    for(let i=0;i<first.getDay();i++)cells+='<i></i>';
    for(let d=1;d<=last.getDate();d++){
      const iso=rpIso(new Date(st.y,st.m,d));
      const cls=['rp-d'];
      if(iso===st.start||iso===st.end)cls.push('on');
      if(st.start&&st.end&&iso>st.start&&iso<st.end)cls.push('in');
      if(iso===today)cls.push('today');
      if(iso<today)cls.push('past');
      if(iso===st.start)cls.push('a'); if(iso===st.end)cls.push('b');
      cells+=`<button type="button" class="${cls.join(' ')}" data-d="${iso}" aria-label="${st.y}년 ${st.m+1}월 ${d}일${iso===st.start?' 출발':iso===st.end?' 도착':''}">${d}</button>`;
    }
    const chips=[['당일',0],['1박',1],['2박',2],['3박',3],['4박',4]].map(([t,n])=>
      `<button type="button" class="rp-chip${nights()===n?' on':''}" data-n="${n}">${t}</button>`).join('');
    box.innerHTML=`<div class="rp-sum">${summary()}</div>
      <div class="rp-chips">${chips}</div>
      <div class="rp-head"><button type="button" class="rp-nav" data-go="-1" aria-label="이전 달">${svg('i-left')}</button>
        <b>${st.y}년 ${st.m+1}월</b>
        <button type="button" class="rp-nav" data-go="1" aria-label="다음 달">${svg('i-right')}</button></div>
      <div class="rp-dow">${RP_DOW.map(w=>`<span>${w}</span>`).join('')}</div>
      <div class="rp-grid">${cells}</div>`;
  };
  box.addEventListener('click',function(ev){
    const nav=ev.target.closest('.rp-nav'); if(nav){ st.m+=+nav.dataset.go; if(st.m<0){st.m=11;st.y--;} if(st.m>11){st.m=0;st.y++;} draw(); return; }
    const chip=ev.target.closest('.rp-chip'); if(chip){
      const n=+chip.dataset.n; const s0=rpParse(st.start)||new Date();
      st.start=rpIso(s0); st.end=rpIso(rpAdd(s0,n)); st.phase='start';
      const e=rpParse(st.end); st.y=e.getFullYear(); st.m=e.getMonth(); draw(); return; }
    const day=ev.target.closest('.rp-d'); if(!day)return;
    const iso=day.dataset.d;
    if(st.phase==='start'||!st.start||iso<st.start){ st.start=iso; st.end=''; st.phase='end'; }
    else { st.end=iso; st.phase='start'; }
    draw();
  });
  draw();
}
function openCreateTrip(){
  const y=new Date().getFullYear();
  /* [떠나기]의 축제에서 넘어왔으면 제목·여행지·날짜가 미리 채워집니다 */
  const seed=window.__tripSeed||null; window.__tripSeed=null;
  /* 추천 코스에서 넘어오면 코스의 장소들이 일정으로 들어갑니다 (저장할 때 날짜별로 나눔) */
  window.__seedItems=(seed&&Array.isArray(seed.items)&&seed.items.length)?seed.items:null;
  /* 2026-10-26: 첫 사용자가 "할 일이 너무 많다"고 해서 입력 5칸 → 2칸(여행지·기간). 제목은 자동, 그룹은 접힘, 학생 체크는 [여행 정보 고치기]로 옮김 */
  openSheet(`<div class="grab"></div><h3>새 여행 만들기</h3>
    ${seed?`<p class="muted small" style="margin:-4px 2px 10px">${svg('i-compass')} <b>${esc(seed.title)}</b>${window.__seedItems?` 코스의 장소 ${window.__seedItems.length}곳이 일정으로 들어가요. 날짜만 골라 주세요.`:' 일정으로 채웠어요. 고치셔도 됩니다.'}</p>`:`<p class="muted small" style="margin:-4px 2px 12px">어디로, 언제 가는지만 고르면 돼요. 제목은 자동으로 붙고 나중에 바꿀 수 있어요.</p>`}
    <label class="fld">여행지</label><input class="input" id="cPlace" maxlength="200" placeholder="예: 제주, 속초, 경주" value="${seed?esc(seed.place):''}" autocomplete="off" ${seed?'':'autofocus'}>
    <label class="fld">여행 기간</label>
    <div class="rp" id="cRange"></div>
    <input type="hidden" id="cStart" value="${seed&&seed.start?esc(seed.start):''}">
    <input type="hidden" id="cEnd" value="${seed&&seed.end?esc(seed.end):''}">
    <details class="more" id="cMore"${seed?' open':''}><summary>${svg('i-edit','ic')} 제목·그룹 직접 정하기</summary>
      <label class="fld">여행 제목</label><input class="input" id="cTitle" maxlength="100" placeholder="비워 두면 '제주 11/20~22'처럼 자동" value="${seed?esc(seed.title):''}">
      <label class="fld">함께 가는 그룹</label>
      <select class="input" id="cGroup"><option>가족</option><option>친구</option><option>동료</option><option>기타</option></select></details>
    <div style="height:6px"></div>
    <button class="btn brand" id="cBtn" onclick="saveCreateTrip()">${svg('i-check','ic')} 여행 만들기</button>`);
  mountRangePicker('cRange','cStart','cEnd');}
/* 제목 자동 짓기: '제주 11/20~22' (달이 다르면 '11/30~12/2') */
function autoTripTitle(place,start,end){
  const [,m1,d1]=start.split('-').map(Number),[,m2,d2]=end.split('-').map(Number);
  const range=start===end?`${m1}/${d1}`:(m1===m2?`${m1}/${d1}~${d2}`:`${m1}/${d1}~${m2}/${d2}`);
  return `${(place||'여행').trim()} ${range}`.slice(0,100);}
async function saveCreateTrip(){
  const placeIn=$('cPlace').value.trim();
  const start=$('cStart').value,end=$('cEnd').value;
  if(!placeIn&&!$('cTitle').value.trim()){toast('어디로 가는지 적어 주세요.');$('cPlace').focus();return;}
  if(!start||!end){toast('달력에서 출발일과 도착일을 골라 주세요.');return;}
  const title=$('cTitle').value.trim()||autoTripTitle(placeIn||'여행지',start,end);
  try{TravelCore.dateRange(start,end);}catch(e){toast(e.message);return;}
  const button=$('cBtn'),createUid=ME.uid;
  button.disabled=true;
  const t={id:tripId(),title,place:$('cPlace').value.trim()||"여행지",groupType:$('cGroup').value,
    hasStudent:false,status:"active",start,end,   /* 학생 동행은 [여행 정보 고치기]에서 켭니다 · 표지는 저장하지 않고 coverArt()가 그때그때 그립니다 */
    members:[memberRec()],memberUids:[ME.uid],
    days:daysBetween(start,end).map(d=>({date:d,items:[]})),pack:[],proposals:[],owner:ME.uid};
  /* 추천 코스의 장소를 하루 4곳씩 시간순으로 넣습니다 (10:00·12:30·14:30·16:30) */
  const seedItems=window.__seedItems||[]; window.__seedItems=null;
  if(seedItems.length)seedItemsInto(t,seedItems);
  try{await window.FB.saveTrip(t,true);      // true = 새로 만든 여행(통계용)
    /* 서버에서 목록이 다시 내려오길 기다리지 않고 바로 엽니다.
       (인터넷이 느리면 0.2초 안에 안 내려와서 엉뚱하게 [내 여행] 목록으로 튕기던 문제) */
    if(ME.uid!==createUid)return;
    if(!trip(t.id))TRIPS.push(t);
    if(!sheetIsCurrent(button)){toast('여행을 만들었어요. 내 여행에서 확인해 주세요.');rerender();return;}
    curTrip=t.id;curDay=0;curFilter="all";viewAll=true;closeOv();   /* 2026-12-21: '여행을 만들었어요!' 토스트 제거 — 다음 시트와 겹쳐 주요 버튼을 가렸음 */
    routeTo('detail');
    if(!seedItems.length)setTimeout(()=>offerFirstFill(t.id),450);}
  catch(e){if(ME.uid===createUid)toast(e.code==='travel/conflict'?'여행을 저장하지 못했어요. 다시 시도해 주세요.':e.message&& !/Firebase|[a-z]+\//i.test(e.message)?e.message:'저장 실패: 인터넷 연결을 확인해 주세요.');}
  finally{if(button.isConnected)button.disabled=false;}
}

/* 장소들을 하루 4곳씩 시간순으로 넣습니다 (10:00·12:30·14:30·16:30) — 여행 만들기·추천 코스·첫 채우기가 같이 씁니다 */
function seedItemsInto(t,items){
  const slots=['10:00','12:30','14:30','16:30'];
  const start=(t.days||[]).reduce((n,d)=>n+(d.items||[]).length,0);
  items.forEach((s,i)=>{ const k=start+i; const day=t.days[Math.min(t.days.length-1,Math.floor(k/slots.length))];
    day.items=day.items||[];
    day.items.push({_id:uid(),cat:'plan',time:slots[k%slots.length],title:String(s.title||'').slice(0,200),place:String(s.place||s.title||'').slice(0,200),
      sub:String(s.sub||'').slice(0,300),by:ME.name,createdBy:ME.uid,comments:[],map:true}); });
  t.days.forEach(d=>d.items.sort((a,b)=>a.time.localeCompare(b.time)));
}
/* ── 첫 채우기 (2026-10-26) ──
   체험한 지인들의 답: "할 이유를 못 찾겠다", "동선이 복잡하다". 여행을 만들면 빈 날짜만 보였기 때문입니다.
   이제 만들자마자 그 지역의 대표 명소·장소를 후보로 보여 주고, 고른 곳을 일정에 넣습니다(관광공사 소식지 자료). 그다음 동행 초대를 권합니다. */
const REGION_HINTS={서울:['서울','강남','홍대','종로','명동','잠실','이태원','성수'],부산:['부산','해운대','광안리','기장'],대구:['대구','팔공산'],인천:['인천','강화','송도','영종','을왕리'],
  광주:['광주'],대전:['대전','유성'],울산:['울산'],세종:['세종'],
  경기:['경기','수원','가평','양평','파주','용인','안성','포천','여주','이천','화성','남양주','양주','연천','김포','고양','성남','안산'],
  강원:['강원','속초','강릉','춘천','평창','양양','정선','동해','삼척','홍천','인제','고성','원주','영월','태백','횡성','철원','화천'],
  충북:['충북','청주','충주','단양','제천','보은','옥천','영동','괴산'],충남:['충남','천안','아산','태안','보령','공주','부여','서산','당진','예산','논산','홍성','서천'],
  전북:['전북','전주','군산','남원','고창','부안','무주','익산','정읍','김제','진안','순창','임실'],
  전남:['전남','여수','순천','담양','목포','보성','완도','해남','강진','구례','광양','나주','진도','신안','곡성','장흥','영광','함평'],
  경북:['경북','경주','포항','안동','영주','문경','울진','영덕','구미','울릉','독도','청송','봉화','예천','영천','상주','김천'],
  경남:['경남','통영','거제','남해','창원','진주','김해','양산','하동','사천','밀양','함양','거창','산청','합천','고성'],
  제주:['제주','서귀포','우도','성산','애월','중문','한림','표선']};
function regionFromText(text){
  const s=String(text||''); let best='',len=0;
  for(const [r,keys] of Object.entries(REGION_HINTS))for(const k of keys){ if(s.includes(k)&&k.length>len){best=r;len=k.length;} }
  return best;}
function firstFillCandidates(region){
  if(!NEWS||!NEWS.spots||NEWS.kind==='editorial')return [];
  const d=TravelCore.discoveryFor(NEWS,region,todayYmd());
  const marks=d.places.filter(p=>p.landmark), rest=d.places.filter(p=>!p.landmark&&String(p.contentTypeId)!=='39'), food=d.places.filter(p=>String(p.contentTypeId)==='39');
  const out=[]; const seen=new Set();
  const push=(p,kind)=>{ if(out.length>=10||seen.has(String(p.id))||!p.title)return; seen.add(String(p.id)); out.push({id:p.id,title:p.title,thumb:p.thumb||p.img||'',kind}); };
  marks.forEach(p=>push(p,'대표 명소')); rest.slice(0,6).forEach(p=>push(p,TravelCore.placeTheme(p))); food.slice(0,2).forEach(p=>push(p,'맛집·카페'));
  return out;}
async function offerFirstFill(tripId){
  const t=trip(tripId); if(!t||curTrip!==tripId)return;
  if((t.days||[]).some(d=>(d.items||[]).length))return;
  const region=regionFromText((t.place||'')+' '+(t.title||'')); if(!region){offerInvite();return;}
  if(NEWS_STATE==='idle')loadNews();
  if(NEWS_STATE==='loading')await new Promise(r=>{const s=Date.now();const iv=setInterval(()=>{if(NEWS_STATE!=='loading'||Date.now()-s>5000){clearInterval(iv);r();}},100);});
  if(curTrip!==tripId)return;
  const c=firstFillCandidates(region); if(c.length<3){offerInvite();return;}
  window.__fillCand=c; window.__fillRegion=region;
  openSheet(`<div class="grab"></div><div class="illus">${illus('fill')}</div>
    <h3>${esc(region)} 대표 명소로 채워 볼까요?</h3>
    <p class="muted small" style="margin:-2px 2px 12px">관광공사 자료에서 골랐어요. 필요 없는 곳은 체크를 풀어 주세요. 넣은 뒤에도 얼마든지 지우거나 옮길 수 있어요.</p>
    <div class="fill-list">${c.map((p,i)=>`<label class="fill-row"><input type="checkbox" ${i<6?'checked':''} data-i="${i}" onchange="fillCount()">${p.thumb?`<img src="${esc(p.thumb)}" alt="" loading="lazy">`:`<span class="ph">${svg('i-pin','ic')}</span>`}<span><b>${esc(p.title)}</b><small>${esc(p.kind)}</small></span></label>`).join('')}</div>
    <button class="btn brand" id="fillBtn" onclick="applyFirstFill()">${svg('i-check','ic')} 고른 ${Math.min(6,c.length)}곳을 일정에 넣기</button>
    <button class="lnk" style="margin-top:10px" onclick="closeOv();offerInvite()">비워 둘게요</button>`);
}
function fillCount(){const n=document.querySelectorAll('.fill-row input:checked').length;const b=$('fillBtn');if(b)b.innerHTML=`${svg('i-check','ic')} ${n?`고른 ${n}곳을 일정에 넣기`:'한 곳 이상 골라 주세요'}`;}
async function applyFirstFill(){
  const t=trip(curTrip); const c=window.__fillCand||[]; if(!t)return;
  const picked=[...document.querySelectorAll('.fill-row input:checked')].map(x=>c[+x.dataset.i]).filter(Boolean);
  if(!picked.length){toast('한 곳 이상 골라 주세요.');return;}
  seedItemsInto(t,picked.map(p=>({title:p.title,place:p.title,sub:''})));
  const btn=$('fillBtn'); if(btn)btn.disabled=true;
  if(await save()){ closeOv(); toast(`${picked.length}곳을 일정에 넣었어요`); rerender(); setTimeout(offerInvite,500); }
  else { picked.forEach(p=>unpushItem(t.id,{_id:'x'})); rerender(); if(btn)btn.disabled=false; }
}
function offerInvite(){
  const t=trip(curTrip); if(!t||(t.memberUids||[]).length>1||window.__invitedOnce===t.id)return; window.__invitedOnce=t.id;
  openModal(`<div class="illus sm">${illus('invite')}</div>
    <b style="font-size:17px">함께 갈 사람을 불러 볼까요?</b>
    <p class="muted small" style="margin:8px 0 16px">링크를 받은 사람은 같은 일정을 보고 함께 고칠 수 있어요.<br>혼자 쓰는 메모가 아니라, 우리 일정이 됩니다.</p>
    <button class="btn brand" onclick="closeOv();openShare()">${svg('i-share','ic')} 카톡·문자로 초대 링크 보내기</button>
    <button class="lnk" style="margin-top:10px" onclick="closeOv()">나중에 할게요</button>`);
}

/* ---- 여행 정보 고치기 (제목·여행지·그룹·기간) ----
   2026-09-16: 만든 뒤에는 날짜를 못 바꿔서(2박 3일 → 3박 4일 등) 지우고 다시 만들어야 했습니다.
   · 기간을 줄이면 잘려 나가는 날의 일정 개수를 세어서 먼저 물어봅니다. 조용히 지우지 않습니다.
   · 기간을 늘리면 새 날은 빈 채로 붙고, 기존 날의 일정은 그대로 남습니다.
   · 저장은 기존 save() 그대로 — release-core.validateTrip 이 days 와 start/end 가 맞는지 다시 확인합니다. */
function openEditTrip(){
  const t=trip(curTrip); if(!t)return;
  if(t.owner!==ME.uid){toast('여행을 만든 분만 고칠 수 있어요.');return;}
  closeOv();
  openSheet(`<div class="grab"></div><h3>여행 정보 고치기</h3>
    <label class="fld">여행 제목</label><input class="input" id="eTitle" value="${esc(t.title||'')}">
    <label class="fld">여행지</label><input class="input" id="ePlace" value="${esc(t.place||'')}">
    <label class="fld">함께 가는 그룹</label>
    <select class="input" id="eGroup">${['가족','친구','동료','기타'].map(g=>`<option ${g===t.groupType?'selected':''}>${g}</option>`).join('')}</select>
    <label class="fld">여행 기간</label>
    <div class="rp" id="eRange"></div>
    <input type="hidden" id="eStart" value="${esc(t.start||'')}">
    <input type="hidden" id="eEnd" value="${esc(t.end||'')}">
    <label class="fld" style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="eStudent" style="width:18px;height:18px" ${t.hasStudent?'checked':''}> 학생(자녀)이 함께 가요 · 체험학습 보고서 기능 켜기</label>
    <p class="muted small" style="margin:6px 2px 0">기간을 늘리면 새 날이 빈 채로 붙고, 줄이면 그 날의 일정은 지워집니다(지우기 전에 한 번 더 물어봐요).</p>
    <div style="height:6px"></div>
    <button class="btn brand" id="eBtn" onclick="saveEditTrip()">${svg('i-check','ic')} 저장</button>`);
  mountRangePicker('eRange','eStart','eEnd');
}
async function saveEditTrip(force){
  const t=trip(curTrip); if(!t)return;
  const title=$('eTitle').value.trim(); if(!title){toast('여행 제목을 입력해 주세요.');return;}
  const start=$('eStart').value,end=$('eEnd').value;
  if(!start||!end){toast('달력에서 출발일과 도착일을 골라 주세요.');return;}
  let dates; try{dates=daysBetween(start,end);}catch(e){toast(e.message);return;}
  const lost=(t.days||[]).filter(d=>!dates.includes(d.date));
  const lostItems=lost.reduce((n,d)=>n+((d.items||[]).length),0);
  const snap={title,place:$('ePlace').value.trim(),group:$('eGroup').value,student:$('eStudent').checked,start,end};
  if(lostItems&&!force){
    /* ⚠ openModal 은 시트를 통째로 갈아끼우므로 입력값(snap)은 그 전에 읽어 둔다 */
    openModal(`<b style="font-size:16px">${lost.length}일이 기간에서 빠져요</b>
      <p class="muted small" style="margin:8px 0 16px">${lost.map(d=>mdLabel(d.date)).join(', ')}에 적어 둔 <b>일정 ${lostItems}개</b>가 함께 지워집니다. 되돌릴 수 없어요.</p>
      <div class="row" style="gap:10px"><button class="btn ghost" style="flex:1" onclick="closeOv();openEditTrip();__editKeep()">다시 고르기</button>
      <button class="btn" style="flex:1;background:#B3202E" onclick="closeOv();__editApply()">지우고 저장</button></div>`);
    window.__editApply=()=>applyEditTrip(snap);
    window.__editKeep=()=>{ /* 고른 값 유지한 채 다시 열기 */
      $('eTitle').value=snap.title;$('ePlace').value=snap.place;$('eGroup').value=snap.group;$('eStudent').checked=snap.student;
      $('eStart').value=snap.start;$('eEnd').value=snap.end;mountRangePicker('eRange','eStart','eEnd'); };
    return;
  }
  await applyEditTrip(snap);
}
async function applyEditTrip(v){
  const t=trip(curTrip); if(!t)return;
  const before=JSON.stringify({a:t.title,b:t.place,c:t.groupType,d:t.hasStudent,e:t.start,f:t.end,g:t.days});
  const dates=daysBetween(v.start,v.end);
  const old=Object.fromEntries((t.days||[]).map(d=>[d.date,d]));
  /* 제목이 자동 제목('제주 11/20~22') 그대로였으면 바뀐 여행지·날짜로 다시 짓는다 (레드팀 2026-10-26: 날짜를 바꿔도 제목의 날짜가 틀린 채 남음) */
  if(typeof autoTripTitle==='function'&&v.title===autoTripTitle(t.place,t.start,t.end))v.title=autoTripTitle(v.place||t.place,v.start,v.end);
  t.title=v.title; t.place=v.place||'여행지'; t.groupType=v.group; t.hasStudent=v.student;
  t.start=v.start; t.end=v.end;
  t.days=dates.map(d=>old[d]||{date:d,items:[]});
  if(curDay>=t.days.length)curDay=0;
  const btn=$('eBtn'); if(btn)btn.disabled=true;
  if(await save()){closeOv();toast('여행 정보를 고쳤어요.');routeTo('detail',{push:false});}   /* push:false — 이미 상세 화면이라 뒤로가기 기록을 쌓지 않음 */
  else{ const o=JSON.parse(before); t.title=o.a;t.place=o.b;t.groupType=o.c;t.hasStudent=o.d;t.start=o.e;t.end=o.f;t.days=o.g;
    if(btn&&btn.isConnected)btn.disabled=false; toast('저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
}

/* ---- 붙여넣기 ---- */
const SMS=`[예시 호텔] 예약안내 (화면 체험용)
○ 이용자명 : 여행자
○ 예약번호 : SAMPLE123
○ 입실일자 : 2026-10-03
○ 퇴실일자 : 2026-10-04
○ 객실타입 : 스탠다드 1실
* 체크인시간 : 15:00 부터
* 체크아웃시간 : 11:00 까지
제주특별자치도 제주시`;
let parsed=null;
let pasteDay=null;      /* 어느 날의 [일정 추가]에서 왔는지 */
function renderPaste(){parsed=null;
  $('paste').innerHTML=`<label class="fld" for="pbox">예약 문자나 투어 상품 글</label>
    <textarea class="input" id="pbox" placeholder="예약 확인 문자·메일이나 투어 상품 페이지의 글을 붙여넣어 주세요" oninput="pasteLook()"></textarea>
    <div id="pgo"></div><div id="pstat"></div><div id="pres"></div>
    <div style="height:14px"></div>`+hintBox('i-check','<span class="t">개인정보 보호</span>붙여넣은 <b>원문 전체는 저장하지 않고</b>, 꼭 필요한 항목만 추출해 저장합니다.');
  window.__tourLink='';pasteLook();}
/* 붙여넣은 것에 맞춰 아래 버튼을 바꿉니다. 링크만으로는 내용을 읽을 수 없어 다음에 할 일을 알려 줍니다 */
function pasteLook(){const box=$('pgo'), k=TravelCore.pasteKind($('pbox').value);
  if(k.url)window.__tourLink=k.url;
  const mode=k.kind==='link'?'link':'read'; if(box.dataset.k===mode)return; box.dataset.k=mode; $('pstat').innerHTML='';
  /* 아이폰 사파리에는 웹 페이지의 '전체 선택'이 없어, 손가락으로 쓰는 기기에는 캡처를 먼저 권합니다 (2026-12-22 확인) */
  const touch=matchMedia('(pointer:coarse)').matches, open=c=>`<button class="btn ${c}" onclick="openExt(window.__tourLink)">${svg('i-ext','ic')} 상품 페이지 열기</button>`,
    pick=c=>`<label class="btn ${c}" for="tuFiles">${svg('i-camera','ic')} 캡처한 사진 올리기</label>`;
  box.innerHTML=mode==='link'?`<div class="rd"><b>링크만으로는 내용을 읽을 수 없어요</b><p>${touch?'상품 페이지에서 코스를 모두 펼친 뒤 조금씩 겹치게 캡처해 올려 주세요. 5장까지 함께 올릴 수 있어요.':'상품 페이지에서 코스를 모두 펼친 뒤 글을 모두 복사해 위 칸에 붙여넣어 주세요. 캡처한 사진도 5장까지 올릴 수 있어요.'} 링크는 일정에 함께 넣어 둘게요.</p></div>
      ${aiQuotaNote()}${open(touch?'ghost':'brand')}<div style="height:10px"></div>${pick(touch?'brand':'ghost')}
      <input type="file" id="tuFiles" accept="image/*" multiple hidden onchange="tourPhotos(this.files)">`
    :`${aiQuotaNote()}<button class="btn brand" onclick="aiPaste()">${svg('i-spark','ic')} AI로 정리하기</button>
      <div style="height:10px"></div>
      <div class="row" style="gap:10px"><button class="btn ghost" style="flex:1" onclick="$('pbox').value=SMS;pasteLook()">예시 넣기</button>
        <button class="btn ghost" style="flex:1" onclick="parsePaste()">간단 정리</button></div>`;}
function aiPaste(){
  var txt=($('pbox').value||'').trim();
  if(!txt){toast('먼저 내용을 붙여넣어 주세요.');return;}
  var st=document.getElementById('pstat');
  st.innerHTML='<div class="card" style="margin-top:12px"><b>AI가 내용을 정리하는 중…</b>'
    +'<div class="muted small" style="margin-top:4px">보통 3~10초 걸립니다</div></div>';
  if(!(window.FB&&window.FB.readText)){st.innerHTML='<div class="err">AI 기능을 불러오지 못했습니다.</div>';return;}
  var isTour=TravelCore.pasteKind(txt).kind==='tour';
  window.FB.readText(txt,isTour?'tour':'').then(function(j){
    if(isTour){tourRead(j,TravelCore.pasteKind(txt).url||window.__tourLink);return;}
    var r=aiToSegs(j);
    if(!r.segs.length)throw new Error('예약 정보를 찾지 못했어요');
    ocrKind=r.kind; ocrGuess=r.segs; ocrPlaces=[]; ocrDay=pasteDay===null?curDay:pasteDay;
    st.innerHTML='';
    closeOv();
    openSheet('<div class="grab"></div><h3>AI가 정리했어요</h3>'
      +'<p class="muted small" style="margin:-8px 0 12px">확인하고 고친 뒤 저장하세요.</p>'
      +'<div id="ocrStat"></div><div id="ocrOut"></div>');
    buildForm(ocrGuess);
  }).catch(function(e){
    var r=aiFailReason((e&&e.message)||e);
    st.innerHTML='<div class="card" style="margin-top:12px;background:rgba(178,59,59,.09);border-color:rgba(178,59,59,.32)">'
      +'<b style="color:#8E2F2F">'+esc(r.t)+'</b>'
      +'<div class="muted small" style="margin-top:4px">'+esc(r.d)+'</div>'
      +'<button class="lnk" onclick="showAiDebug()">자세한 내용 보기</button></div>';
  });}

/* ── 투어 확인 창 (v12.7.0): 이름 · 날짜 · 만나는 곳 · 코스 ── */
let tourDraft=null;
function tourRead(j,link){const u=TravelCore.cleanTour(j);if(!u.name&&!u.meet.length&&!u.course.length)throw new Error('투어 내용을 찾지 못했어요');
  if(!$('pstat')||!document.querySelector('#paste.active'))return;      /* 기다리다 다른 화면으로 갔으면 창을 띄우지 않습니다 */
  $('pstat').innerHTML='';openTourForm(u,link||'');}
async function tourPhotos(files){const list=[...(files||[])].slice(0,5),st=$('pstat'),link=window.__tourLink;if(!list.length||st.dataset.busy)return;
  st.dataset.busy='1';st.innerHTML='<div class="rd2" role="status"><i></i>상품을 읽는 중</div>';
  try{tourRead(await window.FB.readText('','tour',await Promise.all(list.map(prepImage))),link);}
  catch(e){const r=/투어 내용/.test(e&&e.message)?{t:'투어 내용을 찾지 못했어요',d:'만나는 곳과 코스가 보이는 화면을 캡처해 다시 올려 주세요.'}:aiFailReason((e&&e.message)||e);st.innerHTML='<div class="rd" role="alert"><b>'+esc(r.t)+'</b><p>'+esc(r.d)+'</p></div><button class="txt2" onclick="openAddItem(pasteDay===null?curDay:pasteDay)">직접 적기</button>';}
  finally{delete st.dataset.busy;if($('tuFiles'))$('tuFiles').value='';}}
function openTourForm(u,link){
  const t=trip(curTrip);if(!t)return;
  const di=pasteDay!==null&&t.days[pasteDay]?pasteDay:(!viewAll&&t.days[curDay]?curDay:t.days.length===1?0:-1);
  tourDraft={u,link:TravelCore.safeURL(link),di,pick:u.meet.length===1?0:-1,near:-1,touched:false};
  openSheet(`<div class="grab"></div><h3>투어를 읽었어요</h3>
    <label class="fld" for="tuName">이름</label><textarea class="input" id="tuName" rows="2" maxlength="100">${esc(u.name)}</textarea>
    <span class="fld" id="tuDayL">날짜</span>${t.days.length<=4?`<div class="dayp" role="radiogroup" aria-labelledby="tuDayL">${t.days.map((d,i)=>`<button type="button" role="radio" data-d="${i}" onclick="tourDay(${i})">${Number(d.date.slice(5,7))}/${Number(d.date.slice(8))} ${dowOf(d.date)}</button>`).join('')}</div>`
      :`<select class="input" id="tuDay" aria-labelledby="tuDayL" onchange="tourDay(+this.value)"><option value="-1">날짜 고르기</option>${t.days.map((d,i)=>`<option value="${i}">${mdLabel(d.date)}(${dowOf(d.date)}) ${dayOrd(i)}</option>`).join('')}</select>`}
    <span class="fld" id="tuMeetL">만나는 곳</span>${u.meet.length?`<div class="meet" role="radiogroup" aria-labelledby="tuMeetL">${u.meet.map((m,i)=>`<button type="button" role="radio" data-m="${i}" onclick="tourMeet(${i})"><i></i><span><b>${esc(m.place)}</b><small></small></span><strong>${esc(m.time)}</strong></button>`).join('')}</div>${u.meet.length>1?'<p class="tnote">예약할 때 고른 곳이 있으면 그곳으로 맞춰 주세요</p>':''}`
      :`<input class="input" id="tuPlace" placeholder="예: 해운대역 5번 출구" maxlength="80">`}
    <div id="tuTimeBox" hidden><label class="fld" for="tuTime">만나는 시각</label>${whenInput('time','tuTime','','')}</div>
    ${u.course.length?`<span class="fld">코스</span>${courseList(u.course)}`:''}
    <details class="more" id="tuMore"><summary>예약번호, 문의 전화 더 적기</summary>
      <label class="fld" for="tuResv">예약번호</label><input class="input" id="tuResv" maxlength="60">
      <label class="fld" for="tuTel">문의 전화</label><input class="input" id="tuTel" type="tel" value="${esc(u.tel)}" maxlength="40"></details>
    ${doneBtn('tuDone','saveTour()','일정에 넣기')}`);
  paintTour();nearMeet();}
function tourDay(i){tourDraft.di=i;paintTour();nearMeet();}
function tourMeet(i){tourDraft.pick=i;tourDraft.touched=true;paintTour();}
function paintTour(){const T=tourDraft,t=trip(curTrip);if(!T||!t||!$('tuName'))return;
  document.querySelectorAll('.dayp button').forEach(b=>{const on=+b.dataset.d===T.di;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);});
  if($('tuDay'))$('tuDay').value=T.di;
  document.querySelectorAll('.meet button').forEach(b=>{const i=+b.dataset.m,on=i===T.pick,m=T.u.meet[i];b.classList.toggle('on',on);b.setAttribute('aria-checked',on);
    const s=[m.drop?m.drop+'에 내려요':T.u.meet.some(x=>x.drop)?'내리는 시각은 못 읽었어요':'',i===T.near?'숙소에서 가장 가까워요':''].filter(Boolean).join(', '),e=b.querySelector('small');e.textContent=s;e.hidden=!s;});
  const m=T.u.meet[T.pick];$('tuTimeBox').hidden=T.u.meet.length?!(m&&!m.time):false;
  const d=t.days[T.di],l=document.querySelector('#tuDone .lbl');if(l&&d)l.lastChild.textContent=' '+Number(d.date.slice(5,7))+'월 '+Number(d.date.slice(8))+'일에 넣기';}
/* 전날 밤 숙소를 알고, 한 곳이 뚜렷하게 가까울 때만 먼저 골라 둡니다. 직접 고른 뒤에는 바꾸지 않습니다 */
async function nearMeet(){const T=tourDraft,t=trip(curTrip);if(!T||!t||T.u.meet.length<2||T.di<0||!kakaoReady)return;
  const di=T.di,before=t.days.slice(0,di).flatMap(d=>(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time))).filter(i=>i.cat==='stay'&&placeOf(i)),st=before[before.length-1];
  let near=-1;
  if(st&&!/체크아웃|퇴실/.test(st.title)){try{
    const h=await geocode(placeOf(st)),g=await Promise.all(T.u.meet.map(m=>geocode(m.place)));
    if(h&&g.every(Boolean)){const o=g.map((x,i)=>[haversine(h,x),i]).sort((a,b)=>a[0]-b[0]);if(o[1][0]-o[0][0]>2)near=o[0][1];}}catch(_){}}
  if(tourDraft!==T||T.di!==di)return;
  T.near=near;if(!T.touched)T.pick=near;paintTour();}
async function saveTour(){const T=tourDraft,t=trip(curTrip);if(!T||!t||!sheetIsCurrent($('tuName')))return;
  const name=$('tuName').value.replace(/\s+/g,' ').trim(),m=T.u.meet[T.pick]||{},place=m.place||(($('tuPlace')||{}).value||'').trim(),time=m.time||$('tuTime').value;
  const stop=(e,msg)=>{e.scrollIntoView({block:'center'});if(e.focus)e.focus({preventScroll:true});toast(msg);};
  if(!name)return stop($('tuName'),'이름을 적어 주세요');
  if(!t.days[T.di])return stop($('tuDay')||document.querySelector('.dayp button'),'날짜를 골라 주세요');
  if(T.u.meet.length&&T.pick<0)return stop(document.querySelector('.meet button'),'만나는 곳을 골라 주세요');
  if(!time)return stop($('tuTime'),'만나는 시각을 골라 주세요');
  const resv=$('tuResv').value.trim(),tel=$('tuTel').value.trim();
  const obj={_id:uid(),cat:'ticket',time,title:name,place,tel,sub:[m.drop?m.drop+'에 내려요':'',resv?'예약번호 '+resv:''].filter(Boolean).join(' · '),
    tour:{link:T.link,early:T.u.early,drop:m.drop||'',meal:T.u.meal,course:T.u.course},by:ME.name,createdBy:ME.uid,comments:[],map:!!place};
  const res=screenDups(t,[{di:T.di,resv,obj}]);tourDraft=null;window.__tourLink='';pasteDay=null;
  if(res.dups.length){askDup(t,res);return;}
  await commitPlan(t,res.fresh);}
function parsePaste(){const txt=$('pbox').value.trim();if(!txt){toast('먼저 문자를 붙여넣어 주세요.');return;}
  const dm=txt.match(/(\d{4})[년.\-\/ ]+(\d{1,2})[월.\-\/ ]+(\d{1,2})/);
  const iso=dm?`${dm[1]}-${String(dm[2]).padStart(2,"0")}-${String(dm[3]).padStart(2,"0")}`:null;
  const time=(txt.match(/\d{1,2}:\d{2}/)||[''])[0];
  const resv=(txt.match(/예약번호[^0-9A-Za-z]*([0-9A-Za-z\-]+)/)||['',''])[1];
  const flight=(txt.match(/편명[^0-9A-Za-z]*([0-9A-Za-z]+)/)||['',''])[1];
  const route=(txt.match(/([가-힣A-Za-z]+\([A-Z]{3}\)\s*→\s*[가-힣A-Za-z]+\([A-Z]{3}\))/)||['',''])[1];
  let cat="transport";
  if(/렌터카|렌트카|rentacar/i.test(txt))cat="rentcar";
  else if(/호텔|리조트|체크인|숙박|hotel|스테이|펜션/i.test(txt))cat="stay";
  parsed={cat,date:iso,time:time||"09:00",title:route||flight||"새 예약",place:"",
    sub:[flight?("편명 "+flight):"",resv?("예약번호 "+resv):""].filter(Boolean).join(" · ")};
  const t=trip(curTrip);
  const dayOpts=(t.days||[]).map((d,i)=>`<option value="${i}" ${d.date===iso?'selected':''}>${mdLabel(d.date)}(${dowOf(d.date)}) ${dayOrd(i)}</option>`).join('');
  const catOpts=CAT_ORDER.map(k=>`<option value="${k}" ${k===cat?'selected':''}>${CAT[k].name}</option>`).join('');
  $('pres').innerHTML=`<div class="eyebrow" style="margin-top:24px">${svg('i-check','ic')} 이렇게 정리했어요 (확인 후 저장)</div>
    <div class="card"><div class="row" style="margin-bottom:12px"><div class="tile" style="background:${CAT_BG[cat]};color:${CAT[cat].color}">${svg(CAT[cat].icon)}</div>
        <div style="flex:1"><b>${esc(parsed.title)}</b><div class="muted small" style="margin-top:3px">${iso||'날짜 인식 필요'} ${time}</div>
        <div class="muted small">${esc(parsed.sub||'-')}</div></div></div>
      <label class="fld">분류</label>${catPicker('pcat',cat)}
      <label class="fld">저장할 날짜</label><select class="input" id="pday">${dayOpts}</select>
      <button class="btn brand" onclick="savePaste()">${svg('i-check','ic')} 이 여행에 저장</button></div>`;}
async function savePaste(){const t=trip(curTrip);const di=parseInt($('pday').value)||0;parsed.cat=$('pcat').value;
  const obj={_id:uid(),cat:parsed.cat,time:parsed.time,title:parsed.title,place:parsed.place,sub:parsed.sub,by:ME.name,createdBy:ME.uid,comments:[]};
  const f=findDup(t,obj.cat,t.days[di].date,obj.time,obj.title,'',obj);
  if(f){confirmDupOne(t,di,obj,f);return;}
  if(!$('pres').innerHTML)return;$('pres').innerHTML='';      /* 두 번 눌러도 한 번만 */
  await commitPlan(t,[{di:di,obj:obj}]);}

/* ---- 추억 ---- */

/* ============================================================================
   여행책 (추억 앨범)
   · 참고한 방식: TripMemo 의 'TripBook', Polarsteps 의 'Travel Book' —
     표지 → 날짜별 페이지 → 마무리 장으로, 스크롤이 아니라 '한 장씩 넘기는' 책.
   · 옆으로 밀어 넘깁니다(CSS scroll-snap). 손가락으로 밀거나 좌우 버튼을 누릅니다.
   ============================================================================ */
let albumTrip=null, albumPage=0;
function openAlbum(id){albumTrip=id;albumPage=0;watchTripPhotos(id);routeTo('album');}

/* 여행책에서 '여행 전체(추억) 사진'을 크게 봅니다 */
function openAlbumTripPhoto(i){
  const t=trip(albumTrip); if(!t)return;
  const p=photoList(t)[i]; if(!p||!photoSrc(p))return;
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>${esc(t.title)}</b>
    <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <img src="${photoSrc(p)}" alt="여행 기록 사진" style="width:100%;border-radius:14px">
    ${p.by?`<p class="muted small" style="margin:8px 2px 0">${esc(photoWho(p)||p.by)} 올린 사진</p>`:''}
    ${coverBtn(t,p,`setTripCover(trip('${t.id}'),photoList(trip('${t.id}'))[${i}])`)}
    ${ddayOf(t)==='종료'&&canDeletePhoto(p)?`<button class="btn ghost sm" style="margin-top:10px;color:#B3202E" onclick="memTripId='${t.id}';delMemPhoto(${i})">${svg('i-trash','ic')} 이 사진 삭제</button>`:''}`);
}
/* 이 여행의 사진을 날짜별로 모읍니다 (일정에 붙인 사진 + 여행 전체 사진) */
function albumPhotosByDate(t){
  const by={};
  (t.days||[]).forEach((d,di)=>{
    (d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)).forEach(it=>{
      photoList(it).forEach((ph,pi)=>{
        (by[d.date]=by[d.date]||[]).push({ph,it,pi,di,time:it.time});
      });
    });
  });
  return by;
}
function albumStats(t){
  let spots=0, photos=0;
  (t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{
    if(i.cat==='plan'||i.cat==='ticket')spots++;
    photos+=photoList(i).length;
  }));
  photos+=photoList(t).length;
  return {days:(t.days||[]).length, spots, photos, people:memberCount(t)};
}


/* ============================================================================
   여행 지도 — 다녀온 곳을 순서대로 잇고, 이동한 거리를 잽니다
   · 방문한 곳(일정/장소·입장권·숙박)만 이어 그립니다. 준비물처럼 장소가 없는 건 뺍니다.
   · 좌표는 카카오맵에서 찾아오고, 한 번 찾은 것은 다시 찾지 않습니다(geoCache).
   ============================================================================ */
const ROUTE_CATS=['transport','stay','rentcar','ticket','plan'];
/* 여행 전체를 시간 순서대로 늘어놓습니다 */
function tripRoute(t){
  const out=[];
  (t&&t.days||[]).forEach((d,di)=>{
    (d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)).forEach(it=>{
      const q=endPlaceOf(it); if(!q)return;
      if(ROUTE_CATS.indexOf(it.cat)<0)return;
      const last=out[out.length-1];
      if(last&&last.q===q)return;                 // 같은 곳이 이어지면 한 번만
      out.push({q, title:it.title, cat:it.cat, date:d.date, di, time:it.time});
    });
  });
  return out;
}
/* 좌표를 채워 넣습니다 (못 찾은 곳은 빼고 셉니다) */
async function routePoints(t){
  const list=tripRoute(t), pts=[];
  for(const r of list){
    const g=await geocodeSafe(r.q, 3000);
    if(g&&g!=='timeout'&&g.lat)pts.push({...r, lat:g.lat, lng:g.lng});
    else pts.push({...r, lat:null, lng:null});
  }
  return pts;
}
/* 이어진 좌표 사이 거리를 모두 더합니다 */
function routeDistance(pts){
  let km=0, legs=0;
  const ok=pts.filter(p=>p.lat!=null);
  for(let i=1;i<ok.length;i++){ km+=haversine(ok[i-1],ok[i]); legs++; }
  return {km, legs, found:ok.length, total:pts.length};
}
function kmLabel(km){ return km<1 ? Math.round(km*1000)+'m' : (km<10?km.toFixed(1):Math.round(km))+'km'; }

/* 화면에 그리기 — 앨범을 그린 뒤 afterRender 에서 불립니다 */
async function mountRouteMap(){
  const box=document.getElementById('routeMap'); if(!box)return;
  /* 화면을 다시 그리면 지도 자리도 새로 생깁니다. 그래서 '이미 그렸는지'를
     전역 변수가 아니라 그 자리(DOM)에 표시해 둡니다.
     (예전에는 전역 변수로 판단해서, 다시 그려진 빈 자리에 지도가 안 채워졌습니다) */
  if(box.getAttribute('data-drawn'))return;
  box.setAttribute('data-drawn','1');
  const tid=box.getAttribute('data-trip');
  const t=trip(tid); if(!t){box.removeAttribute('data-drawn');return;}
  const info=document.getElementById('routeInfo');
  if(!kakaoReady){
    box.innerHTML=`<div class="rmempty">${svg('i-pin')}<b>${window.__kakaoDiag||window.__kakaoLoadFailed?'지도를 불러오지 못했어요':'지도를 불러오는 중이에요'}</b>
      <span>${esc(mapDiagText())}</span></div>`;
    if(info)info.innerHTML='';
    box.removeAttribute('data-drawn');            // 지도가 늦게 준비되면 다시 시도
    return;
  }
  const pts=await routePoints(t);
  const okPts=pts.filter(p=>p.lat!=null);
  if(!okPts.length){
    box.innerHTML=`<div class="rmempty">${svg('i-pin')}<b>지도에 표시할 장소가 없어요</b>
      <span>일정에 장소를 적으면 여기에 지도가 그려집니다.</span></div>`;
    if(info)info.innerHTML='';
    return;
  }
  box.innerHTML='';
  const map=new kakao.maps.Map(box,{center:new kakao.maps.LatLng(okPts[0].lat,okPts[0].lng),level:7});
  const bounds=new kakao.maps.LatLngBounds();
  const path=okPts.map(p=>{const ll=new kakao.maps.LatLng(p.lat,p.lng); bounds.extend(ll); return ll;});
  /* 번호가 붙은 동그란 표시 */
  const pinEls=[];
  okPts.forEach((p,i)=>{
    const el=document.createElement('div');
    el.className='rmpin'+(i===0?' first':'')+(i===okPts.length-1?' last':'');
    el.textContent=String(i+1);
    el.title=p.title+' · '+p.q;
    pinEls.push(el);
    new kakao.maps.CustomOverlay({map,position:path[i],content:el,yAnchor:0.5,xAnchor:0.5,zIndex:3});
  });
  map.setBounds(bounds,40,40,40,40);
  /* 지나온 길 — 출발지부터 순서대로 그려지고, 번호도 하나씩 찍힙니다 */
  if(path.length>1){
    const drawn=axDrawRoute(map,path,pinEls);
    if(!drawn){                                   // 애니메이션을 못 쓰면 한 번에 그립니다
      new kakao.maps.Polyline({map,path,strokeWeight:4,strokeColor:'#C2540F',
        strokeOpacity:0.85,strokeStyle:'solid'});
    }
  }
  const d=routeDistance(pts);
  if(info){
    const miss=d.total-d.found;
    /* 지도에서 가까운 점끼리는 겹쳐 보입니다. 다녀온 순서를 글로도 보여 줍니다. */
    let prev=null, n=0;
    const rows=pts.map(pp=>{
      const has=pp.lat!=null;
      let leg='';
      if(has){ n++; if(prev)leg=kmLabel(haversine(prev,pp)); prev=pp; }
      return `<div class="rmrow${has?'':' off'}">
        <span class="no">${has?n:'–'}</span>
        <span class="tx"><b>${esc(tidyTitle(pp.title,20))}</b>
          <i>${esc(pp.q)}${has?'':' · 위치를 몰라 거리에서 뺐어요'}</i></span>
        <span class="km">${leg||''}</span></div>`;
    }).join('');
    info.innerHTML=`<div class="rmstat">
        <div><b id="rmKm">0km</b><span>이동했어요</span></div>
        <div><b id="rmSpot">0</b><span>곳을 다녀왔고</span></div>
        <div><b id="rmDay">0</b><span>일 동안</span></div>
      </div>
      <div class="eyebrow" style="margin-top:16px">${svg('i-list','ic')} 다녀온 순서</div>
      <div class="rmlist">${rows}</div>
      <p class="muted small" style="margin:10px 2px 0;line-height:1.6">
        오른쪽 숫자는 <b>앞 장소에서 여기까지</b>의 직선거리예요. 실제 이동거리와는 차이가 있어요.
        ${miss?`<br>위치를 모르는 곳 ${miss}곳은 거리 계산에서 뺐어요.`:''}
        <br>지도는 손가락으로 <b>확대·이동</b>할 수 있어요.</p>`;
  }
  /* 요약 숫자가 0에서 올라갑니다 */
  axCountUp($('rmKm'), d.km, {delay:400, format:kmLabel});
  axCountUp($('rmSpot'), d.found, {delay:520});
  axCountUp($('rmDay'), (t.days||[]).length, {delay:640});
  /* 마무리 장의 '이동했어요' 칸도 같이 채웁니다 */
  const ek=document.getElementById('endKm');
  if(ek){ ek.classList.remove('dim'); ek.querySelector('b').textContent=kmLabel(d.km); }
}
function renderAlbum(){
  const t=trip(albumTrip); if(!t){switchTab('history');return;}
  const over=ddayOf(t)==='종료'; if(over)memTripId=t.id;         /* 이 책에서 올리고 지우는 사진은 이 여행의 것 */
  const byDate=albumPhotosByDate(t), st=albumStats(t);
  const pages=[];

  /* ── 1장: 표지 ── */
  pages.push(`<section class="pg cover">
    <div class="art" style="background-image:${coverArt(t)}"><div class="pgrad"></div><div class="grain"></div></div>
    <div class="cvin">
      <div class="kick">${esc(t.start.replace(/-/g,'.'))} – ${esc(t.end.replace(/-/g,'.'))}</div>
      <h2>${esc(t.title)}</h2>
      <div class="sub">${svg('i-pin')} ${esc(t.place||'')}</div>
      <div class="who">${avatarRow(t,5)}<span>${esc(t.groupType)} · ${st.people}명</span></div>
      <div class="figs"><b>${st.days}</b>일<i>·</i><b>${st.spots}</b>곳${st.photos?`<i>·</i><b>${st.photos}</b>장`:''}</div>${st.photos?'':'<p class="muted small" style="margin:4px 0 0">사진을 올리면 여행책이 채워져요</p>'}
    </div>
    <div class="turn">${svg('i-right')} 옆으로 넘겨 보세요</div>
  </section>`);

  /* ── 2장: 다녀온 길 (지도) ── */
  if(tripRoute(t).length){
    pages.push(`<section class="pg mapPg">
      <div class="dhd"><span class="dno">${svg('i-pin')} 다녀온 길</span>
        <b>${esc(t.place||t.title)}</b></div>
      <div class="rmwrap"><div id="routeMap" data-trip="${esc(t.id)}">
        <div class="rmempty"><div class="spin"></div><span>지도를 그리는 중…</span></div>
      </div></div>
      <div id="routeInfo"></div>
    </section>`);
  }

  /* ── 3장~: 하루에 한 장 ── */
  (t.days||[]).forEach((d,di)=>{
    const items=(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
    const shots=byDate[d.date]||[];
    if(!items.length&&!shots.length)return;
    const big=shots.slice(0,1), rest=shots.slice(1,5);
    pages.push(`<section class="pg day">
      <div class="dhd"><span class="dno">DAY ${di+1}</span>
        <b>${mdLabel(d.date)}(${dowOf(d.date)})</b>
        <span class="cnt">${shots.length?shots.length+'장':''}</span></div>
      ${big.length?`<div class="shot big" onclick="openTrailPhoto('${TravelCore.jsText(big[0].it._id)}',${big[0].pi})"
          style="background-image:url('${photoThumb(big[0].ph)}')">
          <div class="cap"><b>${esc(tidyTitle(big[0].it.title,18))}</b>${
            photoWho(big[0].ph)?`<span>${esc(photoWho(big[0].ph))}</span>`:''}</div></div>`
        :`<div class="noshot">${svg('i-camera')} 이 날은 남긴 사진이 없어요</div>`}
      ${rest.length?`<div class="strip">${rest.map(x=>
          `<div class="shot sm" onclick="openTrailPhoto('${TravelCore.jsText(x.it._id)}',${x.pi})"
             style="background-image:url('${photoThumb(x.ph)}')"></div>`).join('')}</div>`:''}
      <div class="route">${items.map(it=>`<div class="rw">
          <span class="tm">${esc(it.time)}</span>
          <span class="dot" style="background:${CAT[it.cat].color}"></span>
          <span class="nm">${esc(tidyTitle(it.title,22))}</span></div>`).join('')}</div>
    </section>`);
  });

  /* ── 마지막 장: 마무리 ── */
  /* 날짜별 일정 사진 + 여행 전체(추억) 사진. 예전에는 12장까지만 자르고 추억 사진은 빠져 있어
     '장수'와 보이는 사진이 달랐습니다. 이제 전부 보입니다. */
  const trailAll=[]; Object.keys(byDate).sort().forEach(k=>byDate[k].forEach(x=>trailAll.push(x)));
  const tripShots=photoList(t).map((ph,pi)=>({ph,pi,it:null}));
  const wallAll=trailAll.concat(tripShots).filter(x=>photoThumb(x.ph));
  pages.push(`<section class="pg end">
    <div class="eyebrow" style="margin-top:0">${svg('i-star','ic')} 이번 여행은</div>
    <div class="endfig">
      <div><b data-num="${st.days}">${st.days}</b><span>일 동안</span></div>
      <div><b data-num="${st.spots}">${st.spots}</b><span>곳을 다녀오고</span></div>
      <div><b data-num="${st.photos}">${st.photos}</b><span>장을 남겼어요</span></div>
      <div id="endKm" class="dim"><b>–</b><span>이동했어요</span></div>
    </div>
    <div class="eyebrow">${svg('i-users','ic')} 함께한 사람</div>
    <div class="endppl">${(t.members||[]).map(m=>`<div class="pp">
        <div class="mav" style="${memberStyle(m)}">${m.photo?'':esc(avLabel(m))}</div>
        <span>${esc(memberName(m))}</span></div>`).join('')}</div>
    ${wallAll.length?`<div class="eyebrow">${svg('i-camera','ic')} 사진 모아보기 <span style="font-weight:700;color:var(--muted)">· ${wallAll.length}장</span></div>
      <div class="mosaic">${wallAll.map(x=>
        `<div onclick="${x.it?`openTrailPhoto('${TravelCore.jsText(x.it._id)}',${x.pi})`:`openAlbumTripPhoto(${x.pi})`}"
           style="background-image:url('${photoThumb(x.ph)}')"></div>`).join('')}</div>`:''}
    ${over?`<label class="btn ghost sm" style="cursor:pointer;margin-top:16px" for="bookFile">${svg('i-plus','ic')} 사진 올리기</label>
    <input type="file" id="bookFile" accept="image/*" multiple style="display:none" onchange="addMemPhotos(event)">
    <p class="muted small" style="margin:6px 2px 0;color:var(--muted)">한 사람이 ${PHOTO_PER_PERSON}장까지, 함께 간 사람에게도 보여요.</p>${memStorage(t)}`:''}
    <button class="btn brand sm" style="margin-top:16px" onclick="exportTripBook()">
      ${svg('i-file','ic')} 여행책 PDF로 저장하기</button>
    <button class="btn ghost sm" style="margin-top:8px" onclick="openTrip('${t.id}')">
      ${svg('i-list','ic')} 그때의 일정 자세히 보기</button>
  </section>`);

  const n=pages.length;
  $('album').innerHTML=`<div class="book">
      <div class="pages" id="bookPages" onscroll="albumScrolled()">${pages.join('')}</div>
      <div class="bnav">
        <button class="bbtn" onclick="albumGo(-1)" aria-label="이전 장">${svg('i-left','ic')}</button>
        <div class="dots" id="bookDots">${pages.map((_,i)=>`<i class="${i===0?'on':''}"></i>`).join('')}</div>
        <button class="bbtn" onclick="albumGo(1)" aria-label="다음 장">${svg('i-right','ic')}</button>
      </div>
    </div>`;
  setTimeout(()=>{const el=$('bookPages');
    if(el){ setupBookSwipe(el); if(albumPage)el.scrollLeft=el.clientWidth*albumPage; }
    animateEndFigures();},0);
  afterRender();          // 지도 자리를 실제 지도로 채웁니다
}

/* ── 여행책 옆으로 넘기기 ──────────────────────────────────────
   세로로 스크롤되는 상자(화면·각 장)와 가로로 넘기는 상자가 겹쳐 있어서,
   아이폰이 옆으로 미는 손가락을 '세로 스크롤'로 잘못 잡는 일이 있었습니다.
   그래서 옆으로 미는 동작만 직접 받아 처리합니다. 위아래로 미는 것은 그대로 둡니다. */
/* 지금 몇 번째 장인지는 '스크롤 위치'로 판단합니다 (변수보다 확실합니다) */
function bookPageNow(el){return Math.round(el.scrollLeft/(el.clientWidth||1));}
function bookGoTo(el,n){
  const max=el.children.length-1, W=el.clientWidth||1;
  albumPage=Math.max(0,Math.min(max,n));
  const target=albumPage*W;
  el._go=1;
  el.style.scrollBehavior='smooth';
  try{ el.scrollTo({left:target,behavior:'smooth'}); }catch(_){ el.scrollLeft=target; }
  /* 부드러운 이동이 중간에 멈추는 기기가 있어, 조금 뒤 정확한 자리에 확실히 앉힙니다.
     (이게 없으면 장과 장 사이에 어중간하게 걸쳐 있게 됩니다) */
  setTimeout(function(){
    el.style.scrollSnapType='';
    if(Math.abs(el.scrollLeft-target)>2){ el.style.scrollBehavior='auto'; el.scrollLeft=target; }
    el._go=0;
    albumPage=Math.round(el.scrollLeft/(el.clientWidth||1));
    albumScrolled();
    animateEndFigures();      // 마지막 장에 닿았는지 여기서 직접 확인합니다
  },340);
}
function setupBookSwipe(el){
  if(!el||el.dataset.swipe)return; el.dataset.swipe='1';
  let x0=0,y0=0,lastX=0,left0=0,dragging=false,decided=false,active=false;
  const W=()=>el.clientWidth||1;
  el.addEventListener('touchstart',function(e){
    if(e.touches.length!==1)return;
    x0=e.touches[0].clientX; y0=e.touches[0].clientY; lastX=x0;
    left0=el.scrollLeft; dragging=true; decided=false; active=false;
    el.style.scrollBehavior='auto';
    el.style.scrollSnapType='none';        // 끄지 않으면 손끝을 따라오지 않습니다
  },{passive:true});
  el.addEventListener('touchmove',function(e){
    if(!dragging||e.touches.length!==1)return;
    const dx=e.touches[0].clientX-x0, dy=e.touches[0].clientY-y0;
    if(!decided){
      if(Math.abs(dx)<6&&Math.abs(dy)<6)return;      // 아직 방향을 알 수 없음
      decided=true;
      active=Math.abs(dx)>Math.abs(dy)*1.2;          // 옆으로 미는 뜻이 분명할 때만
      if(!active){ el.style.scrollSnapType=''; dragging=false; return; }  // 위아래는 원래대로
    }
    if(!active)return;
    e.preventDefault();                              // 세로 스크롤이 가로채지 못하게
    lastX=e.touches[0].clientX;
    el.scrollLeft=left0-dx;
  },{passive:false});
  function end(){
    if(!dragging&&!active){el.style.scrollSnapType='';return;}
    dragging=false;
    if(active){
      /* 책장 넘기듯 — 화면 폭의 18%만 밀어도 다음 장으로 넘어갑니다.
         (절반 넘게 밀어야 넘어가면 넘길 때마다 손이 아픕니다) */
      const dx=lastX-x0, from=Math.round(left0/W());
      const go=Math.abs(dx)>W()*0.18 ? from+(dx<0?1:-1) : from;
      bookGoTo(el,go);
    }else{ el.style.scrollSnapType=''; }
    active=false;
  }
  el.addEventListener('touchend',end,{passive:true});
  el.addEventListener('touchcancel',end,{passive:true});
}
/* 여행책 마무리 장의 숫자가 0에서 올라갑니다 (그 장을 펼쳤을 때) */
function animateEndFigures(){
  const wrap=document.querySelector('#album .endfig'); if(!wrap)return;
  if(wrap.dataset.counted)return;
  const pg=wrap.closest('.pg'), pages=$('bookPages');
  if(pages&&pg){
    const idx=[...pages.children].indexOf(pg);
    if(idx>=0&&Math.round(pages.scrollLeft/(pages.clientWidth||1))!==idx)return;  // 아직 그 장이 아님
  }
  wrap.dataset.counted='1';
  /* 움직임을 못 쓰는 상태면 이미 올바른 숫자가 적혀 있으므로 그대로 둡니다 */
  if(!AX.on)return;
  wrap.querySelectorAll('b[data-num]').forEach(function(b,i){
    const to=parseFloat(b.getAttribute('data-num'))||0;
    b.textContent='0';                       // 올리기 직전에만 0 으로
    axCountUp(b, to, {delay:i*120});
  });
}

/* ============================================================================
   여행책 PDF 로 내보내기
   · 브라우저의 '인쇄 → PDF로 저장'을 씁니다. 따로 프로그램을 붙이지 않아
     글자가 또렷한(벡터) PDF 가 나옵니다.
   · 화면용 여행책과 따로, 종이에 맞는 판을 새로 짭니다.
   ============================================================================ */
function bookPhotosByDate(t){
  const by={};
  (t.days||[]).forEach(d=>{
    (d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)).forEach(it=>{
      photoList(it).forEach((ph,pi)=>{
        if(!photoSrc(ph))return;
        (by[d.date]=by[d.date]||[]).push({ph,it});
      });
    });
  });
  return by;
}
async function exportTripBook(){
  const t=trip(albumTrip)||trip(curTrip);
  if(!t){toast('여행을 먼저 골라 주세요.');return;}
  /* ⚠ 홈 화면에 추가한 앱(독립 실행)에서는 아이폰이 인쇄 창을 열지 않습니다 → 브라우저로 안내 */
  if(isStandaloneApp()){
    openModal(`<b style="font-size:16px">PDF 저장은 브라우저에서</b>
      <p class="muted small" style="margin:8px 0 14px;line-height:1.6;text-align:left">
        홈 화면에 추가한 앱 안에서는 휴대폰이 <b>인쇄·PDF 창을 열어 주지 않습니다.</b><br>
        아래 버튼으로 Safari/Chrome 에서 열고, 같은 자리에서 [PDF로 저장하기]를 누르세요.</p>
      <a class="btn brand" href="${location.href.split('#')[0]}?open=album&trip=${encodeURIComponent(t.id)}" target="_blank" rel="noopener"
         onclick="closeOv()">${svg('i-ext','ic')} 브라우저에서 열기</a>
      <button class="btn ghost sm" style="margin-top:8px" onclick="closeOv()">닫기</button>`);
    return;
  }
  toast('책을 만드는 중…');
  watchTripPhotos(t.id);
  await new Promise(r=>setTimeout(r,400));          // 사진이 도착할 틈을 줍니다
  const st=albumStats(t), byDate=bookPhotosByDate(t);
  /* 거리 계산은 '덤'입니다. 지도가 느리거나 안 되면 예전엔 장소마다 3초씩 기다려 24초까지 멈춰 있었습니다
     → 전체 2.5초만 기다리고, 못 구하면 거리 없이 책을 만듭니다. */
  const pts=(typeof routePoints==='function')
    ? await Promise.race([routePoints(t).catch(()=>[]), new Promise(r=>setTimeout(()=>r([]),2500))])
    : [];
  const okPts=(pts||[]).filter(p=>p.lat!=null);
  const dist=(typeof routeDistance==='function'&&pts.length)?routeDistance(pts):null;

  const cover=coverArt(t);
  let html=`<section class="bp bp-cover" style="background-image:${cover}">
      <div class="bp-shade"></div>
      <div class="bp-cv">
        <div class="bp-kick">${esc(t.start.replace(/-/g,'.'))} – ${esc(t.end.replace(/-/g,'.'))}</div>
        <h1>${esc(t.title)}</h1>
        <div class="bp-sub">${esc(t.place||'')}</div>
        <div class="bp-figs"><b>${st.days}</b>일 · <b>${st.spots}</b>곳${st.photos?` · <b>${st.photos}</b>장`:''}${
          dist&&dist.km?` · <b>${kmLabel(dist.km)}</b>`:''}</div>
        <div class="bp-who">${(t.members||[]).map(m=>esc(memberName(m))).join(' · ')}</div>
      </div>
    </section>`;

  /* 다녀온 길 */
  if(okPts.length){
    html+=`<section class="bp">
      <h2 class="bp-h">다녀온 길</h2>
      <ol class="bp-route">${okPts.map((p,i)=>{
        let leg='';
        if(i>0)leg=kmLabel(haversine(okPts[i-1],p));
        return `<li><span class="n">${i+1}</span>
          <span class="tx"><b>${esc(p.title)}</b><i>${esc(p.q)}</i></span>
          <span class="km">${leg}</span></li>`;}).join('')}</ol>
      ${dist?`<p class="bp-note">모두 ${kmLabel(dist.km)}를 다녔어요. (지도 위 직선거리를 더한 값이에요)</p>`:''}
    </section>`;
  }

  /* 날짜별 */
  (t.days||[]).forEach((d,di)=>{
    const items=(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time));
    const shots=byDate[d.date]||[];
    if(!items.length&&!shots.length)return;
    html+=`<section class="bp">
      <h2 class="bp-h"><span class="bp-day">DAY ${di+1}</span> ${mdLabel(d.date)}(${dowOf(d.date)})</h2>
      ${shots.length?`<div class="bp-pics${shots.length===1?' one':''}">${
        shots.map(x=>`<figure><img src="${photoSrc(x.ph)}" alt="">
          <figcaption>${esc(tidyTitle(x.it.title,20))}${photoWho(x.ph)?' · '+esc(photoWho(x.ph)):''}</figcaption>
        </figure>`).join('')}</div>`:''}
      ${items.length?`<ul class="bp-list">${items.map(it=>`<li>
          <span class="tm">${esc(it.time)}</span>
          <span class="tx"><b>${esc(it.title)}</b>${it.place?`<i>${esc(it.place)}</i>`:''}</span>
        </li>`).join('')}</ul>`:''}
    </section>`;
  });

  /* 마무리 */
  const stamps=(typeof earnedStamps==='function')?earnedStamps().filter(x=>x.got):[];
  html+=`<section class="bp">
      ${(function(){ const tp=photoList(t).filter(p=>photoSrc(p)); if(!tp.length)return '';
        return `<h2 class="bp-h">여행 사진</h2><div class="bp-pics">${tp.map(p=>`<figure><img src="${photoSrc(p)}" alt="">`
          +(photoWho(p)?`<figcaption>${esc(photoWho(p))}</figcaption>`:'')+`</figure>`).join('')}</div>`; })()}
      <h2 class="bp-h">이번 여행은</h2>
      <div class="bp-end">
        <div><b>${st.days}</b><span>일 동안</span></div>
        <div><b>${st.spots}</b><span>곳을 다녀오고</span></div>
        <div><b>${st.photos}</b><span>장을 남겼어요</span></div>
        ${dist&&dist.km?`<div><b>${kmLabel(dist.km)}</b><span>를 다녔어요</span></div>`:''}
      </div>
      <h3 class="bp-h3">함께한 사람</h3>
      <p class="bp-ppl">${(t.members||[]).map(m=>esc(memberName(m))).join(' · ')}</p>
      ${stamps.length?`<h3 class="bp-h3">모은 스탬프 ${stamps.length}개</h3>
        <p class="bp-ppl">${stamps.map(x=>esc(x.name)).join(' · ')}</p>`:''}
      <p class="bp-foot">여행가보젠에서 만든 여행책</p>
    </section>`;

  let box=document.getElementById('printBook');
  if(!box){ box=document.createElement('div'); box.id='printBook'; document.body.appendChild(box); }
  box.innerHTML=html;
  document.body.classList.add('printing-book');
  const cleanup=function(){
    document.body.classList.remove('printing-book');
    setTimeout(function(){ if(box&&box.parentNode)box.parentNode.removeChild(box); },300);
    window.removeEventListener('afterprint',cleanup);
  };
  window.addEventListener('afterprint',cleanup);
  toast('인쇄 창에서 "PDF로 저장"을 고르세요');
  setTimeout(function(){ try{window.print();}catch(e){ cleanup(); toast('인쇄를 열지 못했어요.'); } },250);
  setTimeout(cleanup,60000);            // 인쇄창을 그냥 닫아도 정리되게
}
/* 홈 화면에 추가해 독립 실행 중인지 (아이폰 Safari 는 navigator.standalone, 그 외는 display-mode) */
function isStandaloneApp(){
  try{ if(window.navigator.standalone===true)return true;
       if(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)return true; }catch(e){}
  return false;
}
/* 어느 장을 보고 있는지 점으로 표시 */
function albumScrolled(){
  const el=$('bookPages'); if(!el||el._go)return;   // 옮기는 중엔 끼어들지 않음
  const i=Math.round(el.scrollLeft/el.clientWidth);
  if(i===albumPage)return; albumPage=i;
  animateEndFigures();                    // 마무리 장에 닿으면 숫자가 올라갑니다
  const d=$('bookDots'); if(!d)return;
  [...d.children].forEach((c,k)=>c.className=(k===i?'on':''));
}
function albumGo(dir){
  const el=$('bookPages'); if(!el)return;
  bookGoTo(el, bookPageNow(el)+dir);
}


/* ============================================================================
   여행 스탬프 — 다녀온 여행에서 '자동으로' 찍힙니다
   · 따로 누를 것이 없습니다. 여행이 끝나면 기록을 보고 알아서 찍힙니다.
   · 아직 못 받은 스탬프도 '무엇을 하면 받는지'를 흐리게 보여 줍니다(모으는 재미).
   · 여권 도장처럼 잉크가 번진 모양으로 그립니다.
   ============================================================================ */
const STAMP_INK={sea:'#1F6E7A',mount:'#7A4A22',city:'#3A4E6B',forest:'#2E6B3C',
  field:'#8A6412',snow:'#4A6A8C',ink:'#243746',brand:'#A63B18',teal:'#0B6463',plum:'#6B3A6E'};

/* 한 여행에서 뽑아내는 값들 — 스탬프 판정에 씁니다 */
function tripFacts(t){
  const items=[];(t.days||[]).forEach(d=>(d.items||[]).forEach(i=>items.push(i)));
  const photos=items.reduce((a,i)=>a+photoList(i).length,0)+photoList(t).length;
  const times=items.map(i=>i.time).filter(Boolean);
  const daysWithItems=(t.days||[]).filter(d=>(d.items||[]).length).length;
  return {
    scene:coverScene(t), season:coverSeason(t.start),
    days:(t.days||[]).length, daysWithItems,
    spots:items.filter(i=>i.cat==='plan'||i.cat==='ticket').length,
    photos, people:memberCount(t), group:t.groupType||'', student:!!t.hasStudent,
    hasAir:items.some(i=>i.cat==='transport'), hasCar:items.some(i=>i.cat==='rentcar'),
    hasTicket:items.some(i=>i.cat==='ticket'),
    early:times.some(x=>x<'07:00'), late:times.some(x=>x>='21:00'),
    place:(t.place||'').trim(), items:items.length
  };
}
/* 스탬프 목록 — one: 여행 한 건으로 판정 / all: 전체 여행을 모아 판정 */
const STAMPS=[
  /* ── 발자국 ── */
  {id:'first', name:'첫 발자국', icon:'i-flag', ink:'brand', hint:'첫 여행을 다녀오면',
   all:d=>d.trips.length>=1},
  {id:'three', name:'여행자', icon:'i-suitcase', ink:'ink', hint:'여행 3번을 다녀오면',
   all:d=>d.trips.length>=3},
  {id:'ten', name:'베테랑', icon:'i-medal', ink:'brand', hint:'여행 10번을 다녀오면',
   all:d=>d.trips.length>=10},
  /* ── 풍경 ── */
  {id:'sea', name:'바다', icon:'i-wave', ink:'sea', hint:'바닷가로 여행을 다녀오면',
   one:f=>f.scene==='sea'},
  {id:'mount', name:'산', icon:'i-mount', ink:'mount', hint:'산으로 여행을 다녀오면',
   one:f=>f.scene==='mount'},
  {id:'city', name:'도시', icon:'i-city', ink:'city', hint:'도시로 여행을 다녀오면',
   one:f=>f.scene==='city'},
  {id:'forest',name:'숲', icon:'i-tree', ink:'forest', hint:'숲·계곡으로 여행을 다녀오면',
   one:f=>f.scene==='forest'},
  {id:'field', name:'들판', icon:'i-field', ink:'field', hint:'들판·시골로 여행을 다녀오면',
   one:f=>f.scene==='field'},
  {id:'snow', name:'설원', icon:'i-snow', ink:'snow', hint:'눈 오는 곳으로 여행을 다녀오면',
   one:f=>f.scene==='snow'},
  /* ── 계절 ── */
  {id:'spring',name:'봄', icon:'i-tree', ink:'forest', hint:'3~5월에 여행을 다녀오면',
   one:f=>f.season==='spring'},
  {id:'summer',name:'여름', icon:'i-wave', ink:'sea', hint:'6~8월에 여행을 다녀오면',
   one:f=>f.season==='summer'},
  {id:'autumn',name:'가을', icon:'i-field', ink:'field', hint:'9~11월에 여행을 다녀오면',
   one:f=>f.season==='autumn'},
  {id:'winter',name:'겨울', icon:'i-snow', ink:'snow', hint:'12~2월에 여행을 다녀오면',
   one:f=>f.season==='winter'},
  {id:'fourseason', name:'사계절', icon:'i-star', ink:'plum', hint:'네 계절을 모두 여행하면',
   all:d=>['spring','summer','autumn','winter'].every(x=>d.seasons.has(x))},
  /* ── 여행 방식 ── */
  {id:'air', name:'하늘길', icon:'i-plane', ink:'city', hint:'항공편을 등록한 여행을 다녀오면',
   one:f=>f.hasAir},
  {id:'drive', name:'드라이버', icon:'i-car', ink:'teal', hint:'렌트카를 등록한 여행을 다녀오면',
   one:f=>f.hasCar},
  {id:'long', name:'장기전', icon:'i-cal', ink:'ink', hint:'5일 이상 여행을 다녀오면',
   one:f=>f.days>=5},
  {id:'explorer', name:'탐험가', icon:'i-compass', ink:'brand', hint:'한 여행에서 7곳 이상 다녀오면',
   one:f=>f.spots>=7},
  {id:'full', name:'개근', icon:'i-check', ink:'teal', hint:'여행 기간 모든 날에 일정을 채우면',
   one:f=>f.days>=2&&f.daysWithItems===f.days},
  /* ── 시간 ── */
  {id:'early', name:'얼리버드', icon:'i-sunrise', ink:'field', hint:'오전 7시 이전 일정을 넣으면',
   one:f=>f.early},
  {id:'night', name:'올빼미', icon:'i-moon', ink:'plum', hint:'밤 9시 이후 일정을 넣으면',
   one:f=>f.late},
  /* ── 함께 ── */
  {id:'together', name:'함께', icon:'i-users', ink:'brand', hint:'3명 이상이 함께 여행하면',
   one:f=>f.people>=3},
  {id:'family', name:'가족', icon:'i-heart', ink:'brand', hint:'가족 여행을 다녀오면',
   one:f=>f.group==='가족'},
  {id:'study', name:'체험학습', icon:'i-file', ink:'teal', hint:'학생과 함께 여행을 다녀오면',
   one:f=>f.student},
  /* ── 기록 ── */
  {id:'photo10', name:'사진가', icon:'i-camera', ink:'ink', hint:'한 여행에 사진 10장을 남기면',
   one:f=>f.photos>=10},
  {id:'photo30', name:'기록광', icon:'i-star', ink:'plum', hint:'사진을 모두 30장 남기면',
   all:d=>d.photos>=30},
  {id:'ticket', name:'입장권', icon:'i-ticket', ink:'field', hint:'입장권을 등록한 여행을 다녀오면',
   one:f=>f.hasTicket},
  {id:'again', name:'단골', icon:'i-pin', ink:'sea', hint:'같은 곳을 두 번 다녀오면',
   all:d=>{const c={};let hit=false;d.places.forEach(p=>{if(!p)return;c[p]=(c[p]||0)+1;if(c[p]>=2)hit=true;});return hit;}},
];
/* 다녀온 여행 전체를 훑어 '받은 스탬프'를 계산합니다 */
function earnedStamps(){
  const trips=doneTrips();
  const facts=trips.map(t=>({t,f:tripFacts(t)}));
  const d={trips, seasons:new Set(facts.map(x=>x.f.season)),
    photos:facts.reduce((a,x)=>a+x.f.photos,0),
    places:facts.map(x=>x.f.place)};
  return STAMPS.map(st=>{
    let got=false, when=null;
    if(st.one){ const hit=facts.filter(x=>st.one(x.f));
      if(hit.length){got=true;
        /* 가장 오래된 것 = 처음 받은 때 */
        when=hit.slice().sort((a,b)=>(a.t.start||'').localeCompare(b.t.start||''))[0].t;} }
    else if(st.all){ got=!!st.all(d); if(got&&trips.length)when=trips[trips.length-1]; }
    return {...st, got, when};
  });
}
/* 스탬프 한 개 그리기 — 여권 도장처럼 살짝 기울이고 잉크가 번진 느낌 */
function stampChip(s,i,fresh){
  const rot=((i*37)%7)-3;                        // -3° ~ +3° 로 조금씩 다르게
  if(!s.got) return `<button class="stamp-c off" style="transform:rotate(${rot}deg)"
      onclick="openStamp('${s.id}')" aria-label="${esc(s.name)} (아직 못 받음)">
      <span class="ring"></span>${svg('i-lock')}<b>?</b></button>`;
  return `<button class="stamp-c ${fresh?'hit':''}" style="transform:rotate(${rot}deg);--rot:${rot}deg;--sink:${STAMP_INK[s.ink]||STAMP_INK.ink}"
      onclick="openStamp('${s.id}')" aria-label="${esc(s.name)}">
      <span class="ring"></span>${svg(s.icon)}<b>${esc(s.name)}</b></button>`;
}
/* 스탬프 하나를 눌렀을 때 */
function openStamp(id){
  const s=earnedStamps().find(x=>x.id===id); if(!s)return;
  const ink=STAMP_INK[s.ink]||STAMP_INK.ink;
  openModal(`<div class="row" style="justify-content:flex-end;margin-bottom:-4px">
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="stamp-big${s.got?'':' off'}" style="--sink:${ink}">
      <span class="ring"></span>${svg(s.got?s.icon:'i-lock')}</div>
    <h3 class="center" style="margin:12px 0 4px">${s.got?esc(s.name):'아직 못 받은 스탬프'}</h3>
    <p class="muted small center" style="margin:0">${s.got
      ? (s.when?`<b>${esc(s.when.title)}</b> 에서 처음 받았어요`:'받았어요')
      : esc(s.hint)+' 받을 수 있어요.'}</p>
    ${s.got&&s.when?`<button class="btn ghost sm" style="margin-top:14px" onclick="closeOv();openAlbum('${s.when.id}')">
      ${svg('i-list','ic')} 그 여행책 펼쳐보기</button>`:''}`);
}
/* 스탬프 판 — 기본은 접혀 있고, 눌러야 펼쳐집니다 */
let stampOpen=false;
function toggleStamps(){stampOpen=!stampOpen;renderHistory();
  if(stampOpen)setTimeout(()=>{
    const el=$('stampWrap');
    if(el)el.scrollIntoView({behavior:'smooth',block:'nearest'});
    /* 2026-12-21: 판 열 때 전체 '쿵'(axStampIn) 제거 — 새로 받은 도장 하나만 찍힙니다(stampFresh) */
  },60);}
/* 도넛 게이지 그림.
   frac 은 '이미 계산되어 넘어온 비율'입니다. 여기서 새로 세거나 계산하지 않습니다.
   가운데에는 아이콘을 얹습니다. */
function dialSvg(frac,icon){
  const C=119.4;                                   /* 반지름 19 인 원의 둘레 */
  const f=Math.max(0,Math.min(1,frac||0));
  const off=(C*(1-f)).toFixed(1);
  return `<span class="dial"><svg viewBox="0 0 44 44" aria-hidden="true">`
    +`<circle class="tr" cx="22" cy="22" r="19"/>`
    +`<circle class="pg" cx="22" cy="22" r="19" stroke-dasharray="${C}" `
    +`style="stroke-dashoffset:${off}" data-off="${off}" data-c="${C}"/>`
    +`</svg><span class="cn">${svg(icon)}</span></span>`;
}
function stampBoard(){
  const list=earnedStamps(), got=list.filter(x=>x.got).length;
  const recent=list.filter(x=>x.got).slice(-3).reverse();
  const fresh=stampFresh(list);                  // 이번에 처음 보는 도장(새로 받은 것)
  if(fresh.length)stampOpen=true;                // 받은 순간은 판을 펼쳐 보여 줍니다
  const preview=fresh.length
    ? fresh.concat(list.filter(x=>x.got&&!fresh.includes(x))).concat(list.filter(x=>!x.got)).slice(0,6)
    : list.filter(x=>x.got).concat(list.filter(x=>!x.got)).slice(0,6);
  return `<div class="card stampcard" id="stampWrap">
    <button class="stamphd" onclick="toggleStamps()" aria-expanded="${stampOpen}" aria-controls="stampPreview">
      ${dialSvg(list.length?got/list.length:0,'i-medal')}
      <div style="flex:1;min-width:0;text-align:left">
        <b style="font-size:14.5px">여행 스탬프</b>
        <div class="muted small" style="margin-top:2px"><b style="color:var(--brand-ink)">${got}</b> / ${list.length}개 모았어요</div>
      </div>
      ${!stampOpen&&recent.length?`<div class="peek">${recent.map(s=>
        `<span style="--sink:${STAMP_INK[s.ink]||STAMP_INK.ink}">${svg(s.icon)}</span>`).join('')}</div>`:''}
      <span class="chev ${stampOpen?'up':''}">${svg('i-down')}</span>
    </button>
    ${stampOpen?`<div id="stampPreview"><div class="stamp-grid stamp-preview">${preview.map((s,i)=>stampChip(s,i,fresh.includes(s))).join('')}</div>
      ${fresh.length?`<p class="stamp-got">${fresh.length===1?`'${esc(fresh[0].name)}' 스탬프를 받았어요`:`스탬프 ${fresh.length}개를 받았어요`}</p>`:''}
      <p class="muted small stamp-note">여행이 끝나면 자동으로 모여요.</p>
      <button class="btn ghost sm stamp-more" onclick="openAllStamps()">전체 스탬프 ${list.length}개 보기 ${svg('i-right','ic')}</button></div>`:''}
  </div>`;
}
function openAllStamps(){
  const list=earnedStamps();
  openSheet(`<h3>여행 스탬프</h3><p class="muted small">${list.filter(s=>s.got).length} / ${list.length}개 모았어요. 스탬프를 누르면 받는 방법을 볼 수 있어요.</p><div class="stamp-grid stamp-all">${list.map((s,i)=>stampChip(s,i)).join('')}</div>`);
}



/* ── 이미 올린 사진 줄이기 ────────────────────────────────────
   예전 설정(480px)으로 저장된 사진은 1장에 95KB 나 됩니다.
   이 도구는 이미 저장된 사진을 지금 설정(320px)으로 다시 줄여 자리를 되찾습니다.
   사진이 사라지지는 않고, 화면에서 보이는 크기 그대로 조금 부드러워질 뿐입니다. */
function reencode(dataUrl,maxPx,q){return new Promise(function(res){
  const im=new Image();
  im.onload=function(){
    const sc=Math.min(1,maxPx/Math.max(im.width,im.height));
    if(sc>=1){res(null);return;}                       // 이미 충분히 작으면 그대로 둠
    const c=document.createElement('canvas');
    c.width=Math.round(im.width*sc); c.height=Math.round(im.height*sc);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    res(c.toDataURL('image/jpeg',q));
  };
  im.onerror=function(){res(null);};
  im.src=dataUrl;});}
async function compactTripPhotos(){
  const t=memTrip()||trip(curTrip); if(!t){toast('여행을 먼저 골라 주세요.');return;}
  const before=docSize(t);
  const targets=[];
  (t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{
    (i.photos||[]).forEach((p,k)=>{ if(p&&typeof p==='object'&&/^data:/.test(p.u||''))targets.push({box:i.photos,k}); });
  }));
  (t.photos||[]).forEach((p,k)=>{ if(p&&typeof p==='object'&&/^data:/.test(p.u||''))targets.push({box:t.photos,k}); });
  if(!targets.length){toast('줄일 사진이 없어요.');return;}
  openModal(`<div class="center" style="padding:6px 0">
    <div class="spin" style="margin:0 auto 12px"></div>
    <b>사진을 줄이는 중…</b>
    <p class="muted small" id="cpProg" style="margin:6px 0 0">0 / ${targets.length}장</p></div>`);
  let done=0;
  for(const {box,k} of targets){
    const cur=box[k];
    const small=await reencode(cur.u, ITEM_PHOTO_PX, ITEM_PHOTO_Q);
    if(small&&small.length<cur.u.length)box[k]={...cur,u:small};
    done++; const e=$('cpProg'); if(e)e.textContent=`${done} / ${targets.length}장`;
  }
  const after=docSize(t);
  try{ await window.FB.saveTrip(t); }
  catch(e){ closeOv(); toast('저장 실패: 인터넷 연결을 확인해 주세요.'); return; }
  closeOv(); rerender();
  const savedKB=Math.max(0,Math.round((before-after)/1024));
  const left=photoRoomLeft(t);
  openModal(`<div class="row" style="justify-content:flex-end;margin-bottom:-4px">
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="center"><div class="tile" style="width:52px;height:52px;margin:0 auto 12px;background:var(--brand-bg);color:var(--brand-ink)">${svg('i-check')}</div>
    <b style="font-size:16px">${targets.length}장을 줄였어요</b>
    <p class="muted small" style="margin:8px 0 0;line-height:1.7">
      저장공간 <b>${Math.round(before/1024)}KB → ${Math.round(after/1024)}KB</b> (${savedKB}KB 되찾음)<br>
      이제 사진을 <b>${left}장쯤</b> 더 넣을 수 있어요.</p></div>`);
}

/* ── 예전에 올린 사진을 밖으로 옮기기 ──────────────────────────
   여행 데이터 '안에' 들어 있던 사진을 photos 칸으로 하나씩 옮깁니다.
   사진은 그대로 보이고, 여행 데이터만 홀쭉해져 '저장공간 98%' 경고가 사라집니다.
   화질도 그대로입니다(줄이는 게 아니라 자리를 옮기는 것). */
function embeddedPhotoSpots(t){
  const out=[];
  (t&&t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{
    (i.photos||[]).forEach((p,k)=>{
      const u=(typeof p==='string')?p:(p&&p.u);
      if(u&&/^data:/.test(u)&&!(p&&p.ref))out.push({box:i.photos,k,p});
    });
  }));
  (t&&t.photos||[]).forEach((p,k)=>{
    const u=(typeof p==='string')?p:(p&&p.u);
    if(u&&/^data:/.test(u)&&!(p&&p.ref))out.push({box:t.photos,k,p});
  });
  return out;
}
async function migratePhotosOut(){
  const t=memTrip()||trip(curTrip); if(!t){toast('여행을 먼저 골라 주세요.');return;}
  const spots=embeddedPhotoSpots(t);
  if(!spots.length){toast('옮길 사진이 없어요.');return;}
  if(!window.FB.savePhoto){toast('아직 준비되지 않았어요.');return;}
  const before=docSize(t);
  openModal(`<div class="center" style="padding:6px 0">
    <div class="spin" style="margin:0 auto 12px"></div>
    <b>사진을 옮기는 중…</b>
    <p class="muted small" id="mgProg" style="margin:6px 0 0">0 / ${spots.length}장</p>
    <p class="muted small" style="margin:8px 0 0">화질은 그대로예요. 자리만 옮깁니다.</p></div>`);
  let moved=0, failed=0;
  for(const sp of spots){
    const cur=sp.p, u=(typeof cur==='string')?cur:cur.u;
    try{
      const id=await window.FB.savePhoto(t.id,{u, by:(cur&&cur.by)||ME.name});
      PHOTOS[id]={u, by:(cur&&cur.by)||ME.name, uid:(cur&&cur.uid)||ME.uid};
      sp.box[sp.k]={ref:id, by:(cur&&cur.by)||ME.name, uid:(cur&&cur.uid)||ME.uid};
      moved++;
    }catch(e){ failed++; if(failed>=2)break; }     // 규칙이 없으면 두 번 실패하고 멈춥니다
    const e2=$('mgProg'); if(e2)e2.textContent=`${moved} / ${spots.length}장`;
  }
  if(!moved){
    closeOv();
    openModal(`<div class="row" style="justify-content:flex-end;margin-bottom:-4px">
        <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
      <div class="hint warn"><div class="ht">${svg('i-info')}</div>
        <div class="hb"><b class="t">아직 옮길 수 없어요</b>
        사진을 따로 저장하려면 <b>보안 규칙</b>을 먼저 붙여넣어야 합니다.
        받으신 <b>firestore_보안규칙_붙여넣기.txt</b> 안내대로 Firebase 콘솔에서
        [Firestore Database] → [규칙] 에 붙여넣고 <b>게시</b>를 눌러 주세요.</div></div>`);
    return;
  }
  try{ await window.FB.saveTrip(t); }
  catch(e){ closeOv(); toast('저장 실패: 인터넷 연결을 확인해 주세요.'); return; }
  const after=docSize(t);
  closeOv(); rerender();
  openModal(`<div class="row" style="justify-content:flex-end;margin-bottom:-4px">
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="center"><div class="tile" style="width:52px;height:52px;margin:0 auto 12px;background:var(--brand-bg);color:var(--brand-ink)">${svg('i-check')}</div>
    <b style="font-size:16px">사진 ${moved}장을 옮겼어요</b>
    <p class="muted small" style="margin:8px 0 0;line-height:1.7">
      저장공간 <b>${usagePctOf(before)}% → ${usagePctOf(after)}%</b><br>
      이제 사진 장수 제한이 없어요. 화질도 그대로입니다.</p></div>`);
}
function usagePctOf(bytes){return Math.min(100,Math.round(bytes/DOC_SAFE*100));}

/* ============================================================================
   처음 오신 분께 보여 드리는 사용법 (4장)
   · 널리 쓰이는 방식 그대로: 3~5장을 옆으로 넘기고, [건너뛰기]는 눈에 띄게 둡니다.
   · 마지막 장에서 [시작하기]를 누르면 창이 확실히 닫히고 다시 뜨지 않습니다.
   ============================================================================ */
/* 안내에 넣을 '작은 실제 화면' — 사진이 아니라 앱 부품으로 직접 그립니다.
   그래서 용량이 늘지 않고, 앱 디자인이 바뀌면 이 그림도 같이 바뀝니다. */
/* 일정 한 줄 — 실제 화면(.tl .ent)과 같은 구조: 왼쪽에 시각, 그 아래 분류 아이콘, 오른쪽에 제목 */
function demoRow(cat,time,title,place){
  return `<div class="drow"><span class="dtm"><b>${time}</b><i style="color:${CAT[cat].color}">${svg(CAT[cat].icon)}</i></span>`
    +`<span class="dtx"><b>${esc(title)}</b>${place?`<em>${svg('i-pin')}${esc(place)}</em>`:''}</span></div>`;
}
/* DAY 머리글 — 실제 화면(.dayhead)처럼 굵은 잉크선 */
function demoDay(n,date){ return `<div class="dtag"><span>DAY ${n}</span><b>${date}</b></div>`; }
function demoPlan(){
  return `<div class="dph">
    <div class="dcv" style="background-image:${coverArt({id:'intro-jeju',title:'제주 가족여행',place:'제주',start:'2026-08-19'})}">
      <b>제주 가족여행</b><span>제주 · 8/19–8/20 · 2일</span></div>
    ${demoDay(1,'8/19(수)')}
    ${demoRow('transport','08:20','김포–제주 KE1201','김포공항')}
    ${demoRow('stay','15:00','제주신라호텔 체크인','제주신라호텔')}
    ${demoRow('plan','17:30','협재해수욕장 산책','협재해수욕장')}
    ${demoDay(2,'8/20(목)')}
    ${demoRow('ticket','10:00','아쿠아플라넷 제주','아쿠아플라넷')}
  </div>`;
}
function demoPaste(){
  return `<div class="dph">
    <div class="dmsg">[대한항공] 김광석님<br>8/19(수) 08:20 김포→제주<br>KE1201 예약이 확정되었습니다.</div>
    <div class="dmid">${svg('i-spark')} 붙여넣으면 알아서 정리</div>
    ${demoRow('transport','08:20','김포–제주 KE1201','김포공항 · 좌석 12A')}
    <div class="dnote">날짜 · 시간 · 편명까지 자동으로</div>
  </div>`;
}
function demoShare(){
  return `<div class="dph">
    <div class="dmem"><span class="dav" style="background:#C2540F">김</span>
      <span class="dav" style="background:#0B6463">이</span>
      <span class="dav" style="background:#6242C6">김</span>
      <em>가족 · 3명</em></div>
    <div class="dcode"><b>초대 링크로 함께해요</b></div>
    ${demoRow('plan','17:30','협재해수욕장 산책','협재해수욕장')}
    <div class="dpics">
      <span style="background:linear-gradient(140deg,#2F6E96,#7FB4C0)"><i>나</i></span>
      <span style="background:linear-gradient(140deg,#0E7C7B,#5EAEB4)"><i>이수정</i></span>
      <span style="background:linear-gradient(140deg,#A96C36,#D0995A)"><i>김하늘</i></span>
    </div>
    <div class="dnote">각자 올린 사진이 한자리에</div>
  </div>`;
}
function demoBook(){
  return `<div class="dph dbook">
    <div class="dcover" style="background-image:${brandCover()}">
      <div class="dcgrad"></div>
      <div class="dctx"><b>제주 가족여행</b><span>4일 · 7곳 · 12장</span></div>
    </div>
    <div class="ddots"><i class="on"></i><i></i><i></i><i></i><i></i></div>
    <div class="dstamps">
      <span style="--sink:#1F6E7A">${svg('i-wave')}</span>
      <span style="--sink:#7A4A22">${svg('i-mount')}</span>
      <span style="--sink:#A63B18">${svg('i-flag')}</span>
      <span class="off">${svg('i-lock')}</span>
    </div>
    <div class="dnote">표지부터 한 장씩 넘겨 보세요</div>
  </div>`;
}
const INTRO=[
  {demo:demoPlan, t:'여행 하나에 전부 담아요',
   b:'항공권·숙소·렌트카·입장권·할 일을<br>한 여행 안에 <b>날짜순으로</b> 모아 둡니다.'},
  {demo:demoPaste, t:'예약 문자를 붙여넣기만',
   b:'항공사·숙소에서 온 문자를 그대로 붙여넣으면<br>날짜·시간·장소를 <b>알아서 정리</b>해 드려요.'},
  {demo:demoShare, t:'같이 가는 사람과 함께',
   b:'<b>초대 링크</b>로 참여하면 같은 여행을 함께 봅니다.<br>각자 사진을 올리고 의견도 남길 수 있어요.'},
  {demo:demoBook, t:'끝나면 여행책이 됩니다',
   b:'다녀온 뒤에는 <b>추억</b>에서 한 장씩 넘겨 보세요.<br>다녀온 길 지도와 <b>스탬프</b>도 모입니다.'},
];
function introSeen(){
  try{ return localStorage.getItem('gbj_intro_'+(ME.uid||'guest'))==='1'; }catch(e){ return true; }
}
function markIntroSeen(){
  try{ localStorage.setItem('gbj_intro_'+(ME.uid||'guest'),'1'); }catch(e){}
}
let introPage=0;
function openIntro(){
  closeIntro();                                  // 혹시 열려 있으면 먼저 정리
  introPage=0;
  const el=document.createElement('div');
  el.id='intro';
  el.innerHTML=`
    <button class="skip" onclick="closeIntro(true)">건너뛰기</button>
    <div class="ipages" id="introPages">
      ${INTRO.map(p=>`<section class="ipg">
        <div class="idemo">${p.demo()}</div>
        <h2>${p.t}</h2>
        <p>${p.b}</p>
      </section>`).join('')}
    </div>
    <div class="ifoot">
      <div class="idots" id="introDots">${INTRO.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>
      <button class="btn brand" id="introBtn" onclick="introNext()">다음</button>
    </div>`;
  document.body.appendChild(el);
  const pages=document.getElementById('introPages');
  setupIntroSwipe(pages);
  pages.addEventListener('scroll',introScrolled,{passive:true});
}
function introScrolled(){
  const el=document.getElementById('introPages'); if(!el||el._go)return;   // 옮기는 중엔 끼어들지 않음
  const i=Math.round(el.scrollLeft/(el.clientWidth||1));
  if(i===introPage)return;
  introPage=i; introPaint();
}
function introPaint(){
  const d=document.getElementById('introDots');
  if(d)[...d.children].forEach((c,k)=>c.className=(k===introPage?'on':''));
  const b=document.getElementById('introBtn');
  if(b)b.textContent=(introPage>=INTRO.length-1)?'시작하기':'다음';
  const sk=document.querySelector('#intro .skip');
  if(sk)sk.style.visibility=(introPage>=INTRO.length-1)?'hidden':'visible';
}
function introGo(n){
  const el=document.getElementById('introPages'); if(!el)return;
  const W=el.clientWidth||1, max=INTRO.length-1;
  introPage=Math.max(0,Math.min(max,n));
  const target=introPage*W;
  el._go=1;                                    // 옮기는 중 표시
  el.style.scrollBehavior='smooth';
  try{ el.scrollTo({left:target,behavior:'smooth'}); }catch(_){ el.scrollLeft=target; }
  setTimeout(function(){
    el.style.scrollSnapType='';
    if(Math.abs(el.scrollLeft-target)>2){ el.style.scrollBehavior='auto'; el.scrollLeft=target; }
    el._go=0;
    introPage=Math.round(el.scrollLeft/(el.clientWidth||1));   // 실제 위치로 맞춤
    introPaint();
  },320);
  introPaint();
}
function introNext(){
  if(introPage>=INTRO.length-1){ closeIntro(true); return; }   // 마지막 장 → 확실히 닫기
  introGo(introPage+1);
}
/* 닫기 — 화면에서 완전히 걷어내고, 다시 뜨지 않게 표시해 둡니다 */
function closeIntro(seen){
  const el=document.getElementById('intro');
  if(el&&el.parentNode)el.parentNode.removeChild(el);
  if(seen)markIntroSeen();
}
/* 옆으로 넘기기 — 여행책과 같은 방식 */
function setupIntroSwipe(el){
  if(!el||el.dataset.swipe)return; el.dataset.swipe='1';
  let x0=0,y0=0,lastX=0,left0=0,dragging=false,decided=false,active=false;
  const W=()=>el.clientWidth||1;
  el.addEventListener('touchstart',function(e){
    if(e.touches.length!==1)return;
    x0=e.touches[0].clientX; y0=e.touches[0].clientY; lastX=x0;
    left0=el.scrollLeft; dragging=true; decided=false; active=false;
    el.style.scrollBehavior='auto'; el.style.scrollSnapType='none';
  },{passive:true});
  el.addEventListener('touchmove',function(e){
    if(!dragging||e.touches.length!==1)return;
    const dx=e.touches[0].clientX-x0, dy=e.touches[0].clientY-y0;
    if(!decided){
      if(Math.abs(dx)<6&&Math.abs(dy)<6)return;
      decided=true; active=Math.abs(dx)>Math.abs(dy)*1.2;
      if(!active){ el.style.scrollSnapType=''; dragging=false; return; }
    }
    if(!active)return;
    e.preventDefault(); lastX=e.touches[0].clientX; el.scrollLeft=left0-dx;
  },{passive:false});
  function end(){
    if(!dragging&&!active){ el.style.scrollSnapType=''; return; }
    dragging=false;
    if(active){
      const dx=lastX-x0, from=Math.round(left0/W());
      introGo(Math.abs(dx)>W()*0.18 ? from+(dx<0?1:-1) : from);
    }else{ el.style.scrollSnapType=''; }
    active=false;
  }
  el.addEventListener('touchend',end,{passive:true});
  el.addEventListener('touchcancel',end,{passive:true});
}
function renderHistory(){
  if(!TRIPS_READY&&!TRIPS.length){$('history').innerHTML=loadingCard('추억을 불러오는 중…','history');return;}
  const done=doneTrips();
  const upcoming=TRIPS.filter(t=>ddayOf(t)!=='종료');
  // 통계: 다녀온 여행 수 / 방문 장소 수
  let spots=0;done.forEach(t=>(t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{if(i.cat==='plan'||i.cat==='ticket')spots++;})));

  if(!done.length){
    // 아직 끝난 여행이 없을 때 — 전체 폭을 쓰는 안내 화면
    $('history').innerHTML=`
      <div class="empty">
        <div class="big">${svg('i-camera','ic')}</div>
        <h2 style="margin:0 0 6px;font-size:19px">아직 완성된 추억이 없어요</h2>
        <p class="muted small" style="margin:0 auto;max-width:290px">
          여행이 끝나면 이곳에 자동으로 모입니다.<br>그때의 일정·의견·사진을 다시 꺼내 볼 수 있어요.</p>
        ${upcoming.length?`
          <div class="card" style="margin-top:20px;text-align:left">
            <div class="eyebrow" style="margin-top:0">${svg('i-suitcase','ic')} 다가오는 여행</div>
            ${upcoming.slice(0,2).map(t=>`<div class="row" style="padding:8px 0;cursor:pointer" onclick="openTrip('${t.id}')">
              <div class="tile" style="background:${CAT_BG.plan};color:var(--brand-ink)">${svg('i-pin')}</div>
              <div style="flex:1"><b style="font-size:14px">${esc(t.title)}</b>
                <div class="muted small">${esc(t.place)} · ${mdLabel(t.start)}–${mdLabel(t.end)} · <span style="white-space:nowrap">${ddayOf(t)}</span></div></div>
              ${svg('i-right','ic')}</div>`).join('')}
            <p class="muted small" style="margin:10px 0 0">여행이 끝나면 여기에서 추억으로 볼 수 있어요.</p>
          </div>`:`
          <div style="height:18px"></div>
          <button class="btn brand" onclick="openCreateTrip()">${svg('i-plus','ic')} 첫 여행 만들기</button>`}
      </div>`;
    return;
  }

  const cards=done.map(t=>`<div class="album" style="background-image:${coverArt(t)}" onclick="openAlbum('${t.id}')">
      <div class="grad"></div><div class="grain"></div><div class="yr">${t.start.slice(0,4)}</div>
      <div class="cap"><b>${esc(t.title)}</b>
        <div class="small" style="opacity:.92;margin-top:1px">${esc(t.place)} · ${esc(t.groupType)}</div></div></div>`).join('');
  $('history').innerHTML=`
    <div class="card statrow">
      <div class="stat"><span class="sic">${svg('i-suitcase')}</span>
        <b id="hsTrip">${done.length}</b><em>다녀온 여행</em></div>
      <span class="sdiv"></span>
      <div class="stat"><span class="sic">${svg('i-pin')}</span>
        <b id="hsSpot">${spots}</b><em>방문한 곳</em></div>
    </div>
    ${stampBoard()}
    <p class="muted small" style="margin:2px 2px 12px">눌러서 <b style="color:var(--ink)">여행책</b>을 펼쳐 보세요 — 표지부터 날짜별로 한 장씩 넘겨 볼 수 있어요.</p>
    <div class="grid">${cards}</div>
    <div class="eyebrow" style="margin-top:18px">${svg('i-camera','ic')} 여행 사진</div>
    ${photoBlock()}
    ${done.length?`<button class="btn ghost" style="margin-top:8px" onclick="openRecCompose()">${svg('i-compass','ic')} 다녀온 곳 다른 회원에게 추천하기</button>`:''}
    <button class="btn ghost" style="margin-top:8px" onclick="openClone()">${svg('i-copy','ic')} 지난 여행 복제해서 새로 만들기</button>`;
  if(typeof axHistoryIn==='function')axHistoryIn();}

/* ---- 추억 사진 (작게 압축해 보관) ----
   [중요] '어느 지난 여행의 사진인가'는 반드시 memTrip() 한 곳에서만 정합니다.
   예전에는 화면(정렬함)과 저장(정렬 안 함)이 서로 다른 여행을 가리켜,
   지난 여행이 2개 이상이면 엉뚱한 여행에 사진이 저장·삭제되는 문제가 있었습니다. */
const PHOTO_PER_PERSON=2;               // 추억 사진: 한 사람이 올릴 수 있는 장수(초대한 사람들과 같이 보임)
const DOC_SAFE=800*1024;                // 여행 1건의 안전 저장 한도 (Firestore 문서 1MB의 80%)
/* ── 일정 항목 사진 ──
   · 사진은 여행 데이터에 함께 저장되므로 초대된 멤버 모두가 봅니다.
   · 그래서 '한 일정에 몇 장'이 아니라 **한 사람이 몇 장**으로 제한합니다.
     (4명이면 한 일정에 최대 8장까지 모입니다)
   · 교통편·렌트카는 남길 사진이 없으므로 제외합니다. */
const ITEM_PHOTO_PER_PERSON=2;          // 한 일정에 내가 올릴 수 있는 장수
/* Photos are compressed previews stored in separate Firestore documents.
   Legacy Storage helpers are kept for operator diagnostics only.
   Printing a full A4 page at 300 dpi needs an original-resolution image. */
const USE_PHOTO_STORAGE=false;
const PHOTO_FULL_PX=1600, PHOTO_FULL_Q=0.82;
const PHOTO_THUMB_PX=320, PHOTO_THUMB_Q=0.52;
const ITEM_PHOTO_PX=1280, ITEM_PHOTO_Q=0.78;
/* 예전에는 사진을 '주소 문자열'만 저장해 누가 올렸는지 알 수 없었습니다.
   이제 {u:사진, by:이름, uid:누구} 로 저장하고, 예전 자료도 함께 읽습니다. */
/* 사진 한 장 = {u:작은 그림(글자로 저장), f:원본 주소(보관소), sp:보관소 경로, by:올린 사람, uid}
   · u 는 항상 있습니다 — 보관소가 꺼져 있어도, 인터넷이 느려도 바로 보입니다.
   · f 가 있으면 크게 볼 때 원본을 씁니다. */
/* 사진 한 장은 세 가지 모양 중 하나입니다.
   ① {ref:'문서번호'}  — 지금 방식. 실제 그림은 photos 칸에 따로 있고 여기엔 쪽지만.
   ② {u:'data:...'}    — 예전 방식(여행 데이터 안에 그림). 그대로 계속 보입니다.
   ③ 'data:...'        — 아주 예전 방식(문자열).
   아직 그림을 못 받아온 ①은 u 가 비어 있고 loading:true 로 표시됩니다. */
let PHOTOS={};                 // 지금 보고 있는 여행의 사진 그림들 {문서번호: {u,by,uid}}
function photoList(o){
  return ((o&&o.photos)||[]).map(p=>{
    if(typeof p==='string')return {u:p,f:'',ref:'',by:'',uid:'',loading:false};
    if(p&&p.ref){
      const got=PHOTOS[p.ref];
      return {u:got?got.u:'', f:'', ref:p.ref,
              by:p.by||(got&&got.by)||'', uid:p.uid||(got&&got.uid)||'', loading:!got};
    }
    return {u:(p&&p.u)||'',f:(p&&p.f)||'',ref:'',by:(p&&p.by)||'',uid:(p&&p.uid)||'',loading:false};
  });
}
function photoSrc(p){return TravelCore.safeImage(p&&(p.f||p.u));}      /* 크게 볼 때 */
function photoThumb(p){return TravelCore.safeImage(p&&(p.u||p.f));}    /* 목록에서 작게 볼 때 */
function myPhotoCount(o){return photoList(o).filter(p=>p.uid&&p.uid===ME.uid).length;}
/* 내가 지울 수 있는 사진인가 — 내 사진이거나, 올린 사람을 알 수 없는 예전 사진 */
function photoWho(p){return (p&&p.uid&&p.uid===ME.uid)?'나':((p&&p.by)||'');}   // 내 사진은 '나'로 표시
function canDeletePhoto(p){return !p.uid||p.uid===ME.uid;}
const NO_PHOTO_CATS=['transport','rentcar'];
function canHavePhotos(cat){return NO_PHOTO_CATS.indexOf(cat)<0;}
/* 이 여행이 저장 한도를 몇 % 쓰고 있는지 */
function usagePct(t){return t?Math.min(100,Math.round(docSize(t)/DOC_SAFE*100)):0;}
/* 이 여행에 사진을 몇 장쯤 더 넣을 수 있는지 — 실제 사진으로 재 보니 1장이 평균 27KB 였습니다.
   갑자기 '꽉 찼어요'가 뜨지 않도록, 여유가 얼마 안 남으면 미리 알려 주기 위한 계산입니다. */
const PHOTO_AVG_FALLBACK=32*1024;      // 아직 사진이 없을 때 쓰는 기준값
/* 이 여행에 실제로 들어 있는 사진들의 평균 크기를 재서 씁니다.
   (사진 종류에 따라 3배 넘게 차이 나서, 고정값으로 어림하면 크게 빗나갑니다) */
function photoAvgBytes(t){
  const all=[]; (t&&t.days||[]).forEach(d=>(d.items||[]).forEach(i=>photoList(i).forEach(p=>all.push(p))));
  photoList(t).forEach(p=>all.push(p));
  const inDoc=all.filter(p=>p.u&&/^data:/.test(p.u));
  if(!inDoc.length)return PHOTO_AVG_FALLBACK;
  return Math.round(inDoc.reduce((a,p)=>a+p.u.length,0)/inDoc.length);
}
function photoRoomLeft(t){
  if(!t)return 99;
  if(PHOTO_DOCS_OK)return 99;          // 사진을 따로 저장하는 중 — 장수 걱정이 없습니다
  return Math.max(0,Math.floor((DOC_SAFE-docSize(t))/photoAvgBytes(t)));
}
/* 여유가 8장 아래로 내려가면 붙이는 한 줄 */
function photoRoomNote(t){
  const left=photoRoomLeft(t);
  if(left>8)return '';
  return `<div class="roomnote${left<=2?' low':''}">${svg('i-info')}
    <span>${left>0?`이 여행에 사진 <b>${left}장</b>쯤 더 넣을 수 있어요.`
      :'사진 저장공간이 다 찼어요.'}
      <button class="lnk" style="padding:0 2px" onclick="migratePhotosOut()">사진 밖으로 옮기기</button></span></div>`;
}
/* 여행 전체에서 일정에 붙은 사진을 날짜순으로 모읍니다 (추억 화면에서 사용) */
function allItemPhotos(t){
  const out=[];
  (t&&t.days||[]).forEach((d,di)=>(d.items||[]).forEach(it=>{
    photoList(it).forEach((p,pi)=>out.push({url:photoThumb(p),full:photoSrc(p),by:p.by,uid:p.uid,date:d.date,di,title:it.title,place:it.place||'',id:it._id,pi}));
  }));
  return out;
}
let memTripId=null;                     // 지금 사진을 보고 있는 지난 여행
function doneTrips(){return TRIPS.filter(t=>ddayOf(t)==='종료')
  .sort((a,b)=>(b.start||'').localeCompare(a.start||''));}
function memTrip(){const done=doneTrips();if(!done.length)return null;
  if(!memTripId||!done.some(x=>x.id===memTripId))memTripId=done[0].id;
  return trip(memTripId);}
function selMemTrip(id){memTripId=id;renderHistory();}
/* 이 여행을 저장하면 몇 바이트인지 (한도 초과 여부 판단용) */
function docSize(t){const s=JSON.stringify(t);
  try{return new Blob([s]).size;}catch(e){return s.length;}}
/* 사진 1장을 작게 줄여 문자열로 변환
   · 사진은 여행 데이터 안에 글자로 들어가고, 여행 1건은 1MB를 넘을 수 없습니다.
     그래서 일정에 붙이는 사진은 추억 사진보다 더 작게 줄입니다. */
function shrinkPhoto(file,maxPx,q){return new Promise(function(res,rej){
  const MP=maxPx||700, Q=q||0.72;
  const r=new FileReader();
  r.onload=function(e){const im=new Image();
    im.onload=function(){const sc=Math.min(1,MP/Math.max(im.width,im.height));
      const c=document.createElement('canvas');
      c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      res(c.toDataURL('image/jpeg',Q));};
    im.onerror=function(){rej(new Error('이미지를 열 수 없습니다'));};
    im.src=e.target.result;};
  r.onerror=function(){rej(new Error('파일을 읽지 못했습니다'));};
  r.readAsDataURL(file);});}

/* ══ 여행 사진을 표지로 ══════════════════════════════════════
   · 사진을 처음 올리면 그 사진이 자동으로 그 여행의 표지가 됩니다.
   · 사진을 크게 볼 때 [이 사진을 표지로] 로 바꿀 수 있습니다.
   · 표지는 작은 그림(640px, 약 20KB)으로 여행 데이터에 같이 저장됩니다.
     → 목록 화면처럼 그 여행의 사진을 아직 안 불러온 곳에서도 표지가 바로 보입니다. */
const COVER_PX=640, COVER_Q=0.62;
function shrinkDataUrl(src,maxPx,q){return new Promise(function(res,rej){
  const im=new Image();
  im.onload=function(){const sc=Math.min(1,maxPx/Math.max(im.width,im.height));
    const c=document.createElement('canvas');
    c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    res(c.toDataURL('image/jpeg',q));};
  im.onerror=function(){rej(new Error('이미지를 열 수 없습니다'));};
  im.src=src;});}
/* 여행 안의 모든 사진을 올린 순서대로 (추억 사진 → 날짜순 일정 사진) */
function allTripPhotos(t){
  const out=[];
  photoList(t).forEach(function(p){ if(photoSrc(p))out.push(p); });
  (t.days||[]).forEach(function(d){ (d.items||[]).forEach(function(i){
    photoList(i).forEach(function(p){ if(photoSrc(p))out.push(p); }); }); });
  return out;
}
function photoKey(p){ const src=photoSrc(p)||''; return p&&p.ref ? 'r:'+p.ref : 'h:'+coverHash(src).toString(36)+':'+src.length; }
function isCoverPhoto(t,p){ return !!(t&&t.cover&&p&&t.cover.key===photoKey(p)); }
async function setTripCover(t,p,quiet){
  if(!t||!p||!photoSrc(p))return false;
  try{
    const u=await shrinkDataUrl(photoSrc(p),COVER_PX,COVER_Q);
    t.cover={key:photoKey(p),ref:p.ref||'',u:u,createdBy:p.uid||ME.uid};
    _coverCache.clear();
    await window.FB.saveTrip(t);
    if(!quiet)toast('이 사진이 표지가 됐어요');
    rerender(); return true;
  }catch(e){ if(!quiet)toast('표지로 만들지 못했어요'); return false; }
}
async function clearTripCover(t){
  if(!t||!t.cover)return;
  delete t.cover; _coverCache.clear();
  await window.FB.saveTrip(t); toast('풍경 사진 표지로 돌아갔어요'); rerender();
}
/* 표지가 없으면 첫 사진을, 표지 사진이 지워졌으면 다음 사진을 자동으로 표지로 */
async function autoCover(t){
  if(!t)return;
  const list=allTripPhotos(t);
  if(t.cover){
    const still=list.some(function(p){return isCoverPhoto(t,p);});
    if(still)return;
    if(!list.length){ delete t.cover; _coverCache.clear(); await window.FB.saveTrip(t); rerender(); return; }
  } else if(!list.length) return;
  await setTripCover(t,list[0],true);
}
/* 사진 한 장을 저장할 수 있는 형태로 만듭니다.
   ① 보관소가 켜져 있으면 → 원본(1600px)은 보관소로 올리고, 작은 그림(320px)만 데이터에 남깁니다.
      이러면 여행 1건에 사진 수백 장을 넣어도 데이터가 거의 늘지 않습니다.
   ② 보관소가 꺼져 있으면 → 예전처럼 480px 그림 한 장만 데이터에 넣습니다. */
let PHOTO_DOCS_OK=true;        // 사진을 따로 저장할 수 있는지 (규칙이 없으면 false 로 내려감)
async function preparePhoto(tripId,file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw new Error('20MB 이하의 JPG·PNG·WebP 사진을 선택해 주세요.');
  const url=await shrinkPhoto(file,ITEM_PHOTO_PX,ITEM_PHOTO_Q);
  /* ① 사진을 따로 저장 — 이러면 여행 1건의 장수 제한이 사라집니다 */
  if(PHOTO_DOCS_OK&&window.FB.savePhoto){
    try{
      const id=await window.FB.savePhoto(tripId,{u:url,by:ME.name});
      PHOTOS[id]={u:url,by:ME.name,uid:ME.uid};      // 화면에 바로 보이게 미리 담아 둡니다
      return {ref:id,by:ME.name,uid:ME.uid};
    }catch(e){
      PHOTO_DOCS_OK=false;
      console.warn('[사진] 따로 저장 실패 — 예전 방식으로 넣습니다:',e&&e.code||e);
    }
  }
  /* ② 실패하면 예전처럼 여행 데이터 안에 (여행당 40장쯤 한계) */
  return {u:url,f:'',by:ME.name,uid:ME.uid};
}
/* 사진을 올린 뒤, 보관소를 못 쓴 경우에만 한 번 알려 줍니다 (매번 뜨면 성가심) */
let _stToldOnce=false;
function noteStorageFallback(){
  if(!USE_PHOTO_STORAGE)return;          // 애초에 안 쓰기로 한 상태 — 알릴 것이 없습니다
  const st=window.FB.storageState?window.FB.storageState():{ok:null};
  if(st.ok!==false||_stToldOnce)return;
  _stToldOnce=true;
  setTimeout(()=>toast('사진 보관소가 꺼져 있어 작게 저장했어요. 여행당 30장쯤이 한계예요.'),1400);
}
/* 저장공간 안내 — 추억 탭과 여행책이 함께 씁니다 */
function memStorage(t){if(!t)return '';const usage=usagePct(t);return photoRoomNote(t)+(()=>{const emb=embeddedPhotoSpots(t).length;
      if(!emb)return '';
      return `<div class="gauge${usage>=80?' warn':''}"><i style="width:${usage}%"></i></div>
      <p class="muted small" style="margin:5px 2px 0">저장공간 ${usage}% 사용${usage>=80?' · 거의 찼어요':''}
        <br>예전에 올린 사진 <b>${emb}장</b>이 여행 데이터 안에 들어 있어요.</p>
      <button class="btn ghost sm" style="margin-top:9px" onclick="migratePhotosOut()">
        ${svg('i-camera','ic')} 사진을 밖으로 옮겨 자리 비우기</button>
      <p class="muted small" style="margin:6px 2px 0">화질은 그대로예요. 자리만 옮깁니다.</p>`;})();}
function photoBlock(){
  const t=memTrip();
  const done=doneTrips();
  const ph=photoList(t), myPh=myPhotoCount(t);
  /* 지난 여행이 2개 이상이면 어느 여행의 사진인지 직접 고르게 (엉뚱한 저장 방지) */
  const picker=done.length>1
    ? `<label class="fld">사진을 볼·올릴 여행</label>
       <select class="input" style="margin-bottom:12px" onchange="selMemTrip(this.value)">
         ${done.map(x=>`<option value="${x.id}" ${t&&x.id===t.id?'selected':''}>${esc(x.title)} (${esc(x.start)})</option>`).join('')}
       </select>` : '';
  let g='';
  for(let i=0;i<ph.length;i++)
    g+=`<div class="album" style="height:110px;background:url('${photoThumb(ph[i])}') center/cover" onclick="openPhotoView(${i})">${
        photoWho(ph[i])?`<span class="who">${esc(photoWho(ph[i]))}</span>`:''}</div>`;
  /* 일정마다 붙여 둔 사진('그날의 기록')은 여행책의 날짜 장에 이미 날짜별로 들어 있습니다.
     2026-09-19: 추억 화면에 같은 사진을 한 번 더 펼치지 않고, 여행책으로 안내만 합니다.
     (여행이 여러 개일 때 화면이 길어지고, 같은 사진이 두 곳에 보이는 문제) */
  const trail=allItemPhotos(t);
  const trailBlock=trail.length&&t?`<div class="nudge" style="margin-top:14px" onclick="openAlbum('${TravelCore.jsText(t.id)}')" role="button">
      ${svg('i-cal','ic')}<span style="flex:1">일정에 붙인 사진 <b>${trail.length}장</b>은 <b>여행책</b>의 날짜 장에서 볼 수 있어요</span>${svg('i-right','ic')}</div>`:'';
  return `${picker}<div class="grid">${g}</div>${ph.length?'<div style="height:10px"></div>':''}
    <label class="btn ghost sm" style="cursor:pointer" for="memFile">${svg('i-plus','ic')} 사진 올리기${t?' · '+esc(t.title):''}</label>
    <input type="file" id="memFile" accept="image/*" multiple style="display:none" onchange="addMemPhotos(event)">
    <p class="muted small" style="margin:8px 2px 0">사진은 작게 줄여 저장돼요. <b>한 사람이 ${PHOTO_PER_PERSON}장까지</b> 올릴 수 있고,
      올린 사진은 같이 여행한 사람들에게도 보여요.${ph.length?` (모두 ${ph.length}장 · 내가 올린 ${myPh}장)`:''}</p>
    ${memStorage(t)}
    ${trailBlock}`;}
/* 추억 화면에서 일정 사진을 눌렀을 때 — 그 여행을 보고 있는 상태로 맞춰 준 뒤 크게 보여 줍니다 */
function openTrailPhoto(id,k){const t=memTrip(); if(t){curTrip=t.id;watchTripPhotos(t.id);} openItemPhoto(id,k);}
function openPhotoView(i){const t=memTrip();
  const list=photoList(t), p=list[i]; if(!p)return;
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>${esc(t.title)}</b>
    <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <img src="${photoSrc(p)}" alt="여행 기록 사진" style="width:100%;border-radius:14px">
    ${p.by?`<p class="muted small" style="margin:8px 2px 0">${canDeletePhoto(p)?'내가':esc(p.by)+' 님이'} 올린 사진</p>`:''}
    ${coverBtn(t,p,`setCoverFromMem(${i})`)}
    ${canDeletePhoto(p)
      ?`<button class="btn ghost sm" style="margin-top:10px;color:#B3202E" onclick="delMemPhoto(${i})">${svg('i-trash','ic')} 이 사진 삭제</button>`
      :`<p class="muted small" style="margin:10px 2px 0">다른 사람이 올린 사진은 지울 수 없어요.</p>`}`);}
async function delMemPhoto(i){const t=memTrip();
  if(!t||!t.photos)return;
  if(!canDeletePhoto(photoList(t)[i]||{})){toast('다른 사람이 올린 사진은 지울 수 없어요.');return;}
  const gone=photoList(t)[i]||{};
  t.photos.splice(i,1);if(isCoverPhoto(t,gone))delete t.cover;
  try{await window.FB.saveTrip(t,false,gone.ref?[gone.ref]:[]);if(gone.ref)delete PHOTOS[gone.ref];closeOv();toast('사진을 삭제했어요');rerender();await autoCover(t);}catch(e){toast('사진을 삭제하지 못했어요. 상단에서 미저장 내용을 확인해 주세요.');}}
async function addMemPhotos(ev){
  const t=memTrip();
  const files=[...(ev.target.files||[])];
  ev.target.value='';                                     // 같은 사진을 다시 고를 수 있게 초기화
  if(!t){toast('끝난 여행이 없어요.');return;}
  t.photos=t.photos||[];
  const room=PHOTO_PER_PERSON-myPhotoCount(t);
  if(room<=0){toast(`한 사람이 ${PHOTO_PER_PERSON}장까지 올릴 수 있어요. 내가 올린 사진을 지우고 다시 올려 주세요.`);return;}
  let added=0, full=false;
  const list2=files.slice(0,room);
  for(let n=0;n<list2.length;n++){
    toast(list2.length>1?`사진 올리는 중… (${n+1}/${list2.length})`:'사진 올리는 중…');
    let rec;
    try{ rec=await preparePhoto(t.id,list2[n]); }
    catch(e){ toast('20MB 이하의 JPG·PNG·WebP 사진을 선택해 주세요. 열 수 없는 파일은 건너뛰었어요.'); continue; }
    t.photos.push(rec);
    /* 저장 한도를 넘으면 방금 넣은 사진을 되돌립니다 (넘긴 채 저장하면 그 여행 전체가 저장 불가) */
    if(docSize(t)>DOC_SAFE){ t.photos.pop(); if(rec.ref)window.FB.deletePhotoDoc(rec.ref); full=true; break; }
    added++;
  }
  if(added){
    try{ await window.FB.saveTrip(t); autoCover(t); }
    catch(e){ t.photos.splice(t.photos.length-added,added); rerender();
      toast('저장 실패: 인터넷 연결을 확인해 주세요.'); return; }
    rerender();
  }
  toast(full
    ? (added?`${added}장 저장했어요. 저장공간이 꽉 차 나머지는 못 올렸어요.`:'저장공간이 꽉 찼어요. 기존 사진을 지우고 올려 주세요.')
    : (added?`사진 ${added}장을 올렸어요`:'올린 사진이 없어요'));
  if(added)noteStorageFallback();}

/* 지난 여행 복제 */
function openClone(){
  const done=doneTrips();                       // 최신 여행이 먼저 오도록 (추억 화면과 같은 순서)
  if(!done.length){toast('복제할 지난 여행이 없어요.');return;}
  openSheet(`<div class="grab"></div><h3>지난 여행 복제</h3>
    <p class="muted small" style="margin:-8px 0 12px">일정·준비물은 그대로 가져오고, 의견·투표는 새로 시작합니다.</p>
    <label class="fld">복제할 여행</label>
    <select class="input" id="clSrc">${done.map(t=>`<option value="${t.id}">${esc(t.title)} (${t.start})</option>`).join('')}</select>
    <label class="fld">새 여행 제목</label><input class="input" id="clTitle" placeholder="예: 제주 여행 2026">
    <label class="fld">새 출발일</label>${whenInput('date','clStart','','')}
    <button class="btn brand" onclick="doClone()">${svg('i-check','ic')} 복제하기</button>`);}
async function doClone(){
  const src=trip(document.getElementById('clSrc').value); if(!src)return;
  const title=(document.getElementById('clTitle').value||'').trim()||src.title;
  const start=document.getElementById('clStart').value;
  if(!start){toast('새 출발일을 골라 주세요.');return;}
  const span=daysBetween(src.start,src.end).length;
  const days=daysBetween(start,(function(){const d=dObj(start);d.setDate(d.getDate()+span-1);
    return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);})());
  const nd=days.map((dt,i)=>({date:dt,items:((src.days&&src.days[i]&&src.days[i].items)||[]).map(x=>({
    _id:uid(),cat:x.cat,time:x.time,title:x.title,place:x.place,...(x.addr?{addr:x.addr}:{}),...(x.picked?{picked:true}:{}),sub:'',by:ME.name,createdBy:ME.uid,comments:[],map:x.map}))}));
  const t={id:tripId(),title,place:src.place,groupType:src.groupType,hasStudent:src.hasStudent,status:'active',
    start,end:days[days.length-1],members:[memberRec()],
    memberUids:[ME.uid],days:nd,pack:(src.pack||[]).map(p=>({title:p.title,sub:p.sub,done:false})),proposals:[],owner:ME.uid};
  /* 2026-09-19: createUid·button 이 정의돼 있지 않아 저장은 됐는데 '복제 실패'가 뜨던 버그 수정 */
  const createUid=ME.uid, button=document.querySelector('#ovc .btn.brand');
  try{await window.FB.saveTrip(t,true);   // 복제도 새 여행이라 통계에 셉니다
    if(ME.uid!==createUid)return;
    if(!trip(t.id))TRIPS.push(t);
    if(!sheetIsCurrent(button)){toast('여행을 만들었어요. 내 여행에서 확인해 주세요.');rerender();return;}          /* 위와 같은 이유 — 바로 열 수 있게 */
    curTrip=t.id;curDay=0;viewAll=true;closeOv();toast('복제했어요!');routeTo('detail');}
  catch(e){toast('복제 실패: 잠시 후 다시 시도해 주세요.');}}


/* ============================================================================
   교외체험학습 신청서 (여행 3일 전까지 학교에 제출)
   · 결과 보고서는 '다녀온 뒤', 신청서는 '가기 전'에 냅니다. 둘 다 필요합니다.
   · 학생·보호자 정보는 매번 같으므로 이 기기에만 저장해 두고 다시 씁니다.
     ⚠ 미성년자 정보이므로 서버(Firestore)에는 올리지 않습니다.
   ============================================================================ */
const APPLY_KINDS=['가족동반 여행','친인척 방문','답사·견학','체험활동','기타'];
let applyDraft={school:'',grade:'',cls:'',no:'',name:'',
                guardian:'',relation:'부',phone:'',kind:'가족동반 여행',
                goal:'',plan:'',leader:''};
function applyKey(){return 'gbj_student_'+(ME.uid||'guest');}
function loadStudent(){
  try{ const v=JSON.parse(localStorage.getItem(applyKey())||'null');
    if(v)Object.assign(applyDraft,v); }catch(e){}
}
function saveStudent(){
  try{ const {school,grade,cls,no,name,guardian,relation,phone,leader}=applyDraft;
    localStorage.setItem(applyKey(),JSON.stringify({school,grade,cls,no,name,guardian,relation,phone,leader}));
  }catch(e){}
}
function keepApply(){
  ['school','grade','cls','no','name','guardian','relation','phone','kind','goal','plan','leader']
    .forEach(k=>{const e=$('ap_'+k); if(e)applyDraft[k]=e.value;});
}
function openApply(){ loadStudent(); routeTo('apply'); }
function renderApply(){
  const t=trip(curTrip);
  if(!t){ $('apply').innerHTML=`<div class="card center" style="padding:26px">
    <p class="muted small" style="margin:0">여행을 먼저 골라 주세요.</p></div>`; return; }
  const days=(t.days||[]).length;
  const row=(k,label,ph,w)=>`<div style="flex:${w||1};min-width:0">
    <label class="fld">${label}</label>
    <input class="input" id="ap_${k}" placeholder="${ph}" value="${esc(applyDraft[k]||'')}" oninput="keepApply()"></div>`;
  $('apply').innerHTML=`
    ${hintBox('i-file','<span class="t">교외체험학습 신청서</span>학교별 신청 기한과 양식을 먼저 확인해 주세요. '
      +'여행 날짜·장소는 이미 채워 두었고, <b>학습 목표와 계획</b>은 일정을 보고 만들어 드려요.')}

    <div class="eyebrow">${svg('i-suitcase','ic')} 이 여행</div>
    <div class="card" style="padding:13px">
      <table class="rmeta" style="margin:0"><tr><th>기간</th><td>${esc(t.start.replace(/-/g,'.'))} ~ ${esc(t.end.replace(/-/g,'.'))} (${days}일간)</td></tr>
        <tr><th>장소</th><td>${esc(t.place||t.title)}</td></tr></table>
    </div>

    <div class="eyebrow">${svg('i-users','ic')} 학생 정보 <span style="font-weight:700;color:var(--muted);text-transform:none">· 한 번 적으면 다음에도 그대로</span></div>
    <div class="card">
      ${row('school','학교','예: ○○중학교')}
      <div class="row" style="gap:8px;align-items:flex-start">
        ${row('grade','학년','1')}${row('cls','반','3')}${row('no','번호','12')}
      </div>
      ${row('name','학생 이름','예: 김하늘')}
    </div>

    <div class="eyebrow">${svg('i-users','ic')} 보호자</div>
    <div class="card">
      <div class="row" style="gap:8px;align-items:flex-start">
        ${row('guardian','보호자 이름','예: 김광석',2)}${row('relation','관계','부',1)}
      </div>
      ${row('phone','연락처','010-0000-0000')}
      ${row('leader','인솔자','예: 보호자 김광석')}
    </div>

    <div class="eyebrow">${svg('i-pin','ic')} 학습 형태</div>
    <div class="card">
      <select class="input" id="ap_kind" onchange="keepApply()">
        ${APPLY_KINDS.map(k=>`<option ${applyDraft.kind===k?'selected':''}>${k}</option>`).join('')}
      </select>
    </div>

    <div class="eyebrow">${svg('i-spark','ic')} 학습 목표와 계획</div>
    <div class="card">
      <p class="muted small" style="margin:0 2px 10px;line-height:1.6">
        학교는 <b>여행 후기가 아니라 '무엇을 배우러 가는지'</b>를 봅니다.
        일정을 보고 초안을 만들어 드릴게요. 그대로 쓰셔도 되고 고치셔도 됩니다.</p>
      <button class="btn outline sm" id="apAiBtn" onclick="draftApplyPlan()">${svg('i-spark','ic')} 일정 보고 초안 만들기</button>
      <div style="height:12px"></div>
      <label class="fld">학습 목표</label>
      <textarea class="input" id="ap_goal" rows="3" oninput="keepApply()"
        placeholder="이번 체험학습에서 무엇을 배우려 하는지" style="min-height:auto">${esc(applyDraft.goal||'')}</textarea>
      <label class="fld">일자별 학습 계획</label>
      <textarea class="input" id="ap_plan" rows="6" oninput="keepApply()"
        placeholder="날짜별로 어디서 무엇을 하며 무엇을 배울지" style="min-height:auto">${esc(applyDraft.plan||'')}</textarea>
      <button class="btn" style="background:var(--teal)" onclick="finishApply()">${svg('i-file','ic')} 신청서 완성하기</button>
    </div>
    <div id="apOut"></div>`;
}
/* 일정에서 '무엇을 배우러 가는지' 초안을 만듭니다 */
async function draftApplyPlan(){
  const t=trip(curTrip); if(!t)return;
  keepApply();
  const b=$('apAiBtn'); if(b)b.disabled=true;
  const out=$('apOut'); out.innerHTML=aiBusy('일정을 보고 학습 목표와 계획을 잡는 중…');
  const lines=(t.days||[]).map((d,i)=>{
    const its=(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time))
      .filter(x=>x.cat==='plan'||x.cat==='ticket'||x.cat==='stay');
    return `${i+1}일차 ${d.date}(${dowOf(d.date)}): `+(its.length?its.map(x=>x.title+(x.place?'@'+x.place:'')).join(', '):'미정');
  }).join('\n');
  const prompt=`너는 학부모가 학교에 낼 '교외체험학습 신청서'의 학습 목표와 계획을 써 주는 도우미다.

[여행]
- 장소: ${t.place||t.title}
- 기간: ${t.start} ~ ${t.end} (${(t.days||[]).length}일)
- 형태: ${applyDraft.kind}

[짜 둔 일정]
${lines}

[반드시 지킬 것]
- 학교는 '여행 후기'가 아니라 **무엇을 배우러 가는지**를 봅니다. 관광·휴식 표현을 쓰지 마라.
- 실제로 일정에 있는 장소만 근거로 삼아라. 없는 곳을 지어내지 마라.
- 학습 목표: 이 여행 전체에서 무엇을 배울지 **2~3문장**.
- 일자별 계획: 일정에 있는 날짜만, 한 줄씩. "N일차: 장소 — 무엇을 보고 무엇을 배운다" 형식.
- 학부모가 쓴 것처럼 담담한 문어체. 과장하지 마라.
- 일정이 비어 있는 날은 "가족과 함께 지역을 둘러보며 ○○을 살펴본다" 정도로 무리 없이 쓴다.

아래 JSON만 출력하라. 설명·마크다운 없이 JSON만.
{"goal":"학습 목표 2~3문장","plan":"1일차: ...\\n2일차: ..."}`;
  try{
    const j=await window.FB.askJson(prompt);
    if(j&&(j.goal||j.plan)){
      applyDraft.goal=String(j.goal||'').trim();
      applyDraft.plan=String(j.plan||'').trim();
      const g=$('ap_goal'), pl=$('ap_plan');
      if(g)g.value=applyDraft.goal; if(pl)pl.value=applyDraft.plan;
      out.innerHTML=`<div class="hint"><div class="ht">${svg('i-check')}</div>
        <div class="hb">초안을 넣었어요. <b>사실과 다른 곳이 있으면 직접 고쳐</b> 주세요.</div></div>`;
    } else out.innerHTML='';
  }catch(e){
    out.innerHTML=aiErrCard(e,'초안을 만들지 못했어요','draftApplyPlan()');
  }
  if(b)b.disabled=false;
}
/* 완성된 신청서 — 인쇄하면 그대로 제출용 서류가 됩니다 */
function finishApply(){
  const t=trip(curTrip); if(!t)return;
  keepApply(); saveStudent();
  const need=[['school','학교'],['name','학생 이름'],['guardian','보호자 이름']];
  for(const [k,label] of need){
    if(!(applyDraft[k]||'').trim()){ toast(label+'을(를) 적어 주세요.');
      const e=$('ap_'+k); if(e){e.focus();e.scrollIntoView({block:'center'});} return; }
  }
  const days=(t.days||[]).length;
  const nl=x=>esc(x||'').replace(/\n/g,'<br>');
  $('apOut').innerHTML=`<div class="eyebrow">${svg('i-file','ic')} 완성된 신청서</div>
    <div class="card report" id="reportPaper">
      <h4>교외체험학습 신청서</h4>
      <table class="rmeta">
        <tr><th>학교</th><td>${esc(applyDraft.school)}</td></tr>
        <tr><th>학년·반</th><td>${esc(applyDraft.grade)}학년 ${esc(applyDraft.cls)}반 ${esc(applyDraft.no)}번</td></tr>
        <tr><th>학생</th><td>${esc(applyDraft.name)}</td></tr>
        <tr><th>기간</th><td>${esc(t.start.replace(/-/g,'.'))} ~ ${esc(t.end.replace(/-/g,'.'))} (${days}일간)</td></tr>
        <tr><th>장소</th><td>${esc(t.place||t.title)}</td></tr>
        <tr><th>형태</th><td>${esc(applyDraft.kind)}</td></tr>
        <tr><th>인솔자</th><td>${esc(applyDraft.leader||applyDraft.guardian)}</td></tr>
      </table>
      <div class="rsec"><b>1. 학습 목표</b><p>${nl(applyDraft.goal)}</p></div>
      <div class="rsec"><b>2. 일자별 학습 계획</b><p>${nl(applyDraft.plan)}</p></div>
      <table class="rmeta" style="margin-top:14px">
        <tr><th>보호자</th><td>${esc(applyDraft.guardian)} (${esc(applyDraft.relation)}) · ${esc(applyDraft.phone)}</td></tr>
      </table>
      <p class="rfoot">위와 같이 교외체험학습을 신청합니다.</p>
    </div>
    <div class="row" style="gap:8px;margin-top:4px">
      <button class="btn ghost sm" style="flex:1" onclick="printReport()">${svg('i-file','ic')} 인쇄·PDF 저장</button>
      <button class="btn ghost sm" style="flex:1" onclick="copyApplyText()">${svg('i-copy','ic')} 글만 복사</button>
    </div>
    <p class="muted small" style="margin-top:10px">학교마다 양식이 다를 수 있어요. 제출 전에 학교 양식과 견주어 보세요.</p>`;
  $('apOut').scrollIntoView({behavior:'smooth',block:'start'});
}
function copyApplyText(){
  const t=trip(curTrip); if(!t)return;
  const txt=`교외체험학습 신청서\n\n`
    +`· 학교: ${applyDraft.school}\n· 학년·반: ${applyDraft.grade}학년 ${applyDraft.cls}반 ${applyDraft.no}번\n`
    +`· 학생: ${applyDraft.name}\n`
    +`· 기간: ${t.start.replace(/-/g,'.')} ~ ${t.end.replace(/-/g,'.')} (${(t.days||[]).length}일간)\n`
    +`· 장소: ${t.place||t.title}\n· 형태: ${applyDraft.kind}\n`
    +`· 인솔자: ${applyDraft.leader||applyDraft.guardian}\n\n`
    +`[1. 학습 목표]\n${applyDraft.goal}\n\n[2. 일자별 학습 계획]\n${applyDraft.plan}\n\n`
    +`보호자: ${applyDraft.guardian} (${applyDraft.relation}) · ${applyDraft.phone}\n`;
  try{navigator.clipboard.writeText(txt);toast('신청서 내용을 복사했어요');}catch(e){toast('복사하지 못했어요');}
}
/* ---- 체험학습 보고서 ---- */
let reportItemId=null;   // 어떤 일정(장소)로 보고서를 쓰는지
function openReportFor(id){
  if(curTrip)watchTripPhotos(curTrip);reportItemId=id;closeOv();routeTo('report');}
/* 장소를 아직 안 골랐을 때 — 방문한 곳 목록부터 보여 줍니다.
   (이 목록 화면은 예전부터 있었지만 들어갈 길이 없어 아무도 볼 수 없었습니다) */
function openReportPicker(){reportItemId=null;closeOv();routeTo('report');}
function renderReport(){const t=trip(curTrip);
  const f=reportItemId?itemById(reportItemId):null;
  const it=f?f.it:null;
  const dayDate=f?f.d.date:null;
  if(!it){ // 특정 일정 없이 들어온 경우 — 장소를 먼저 고르게
    const list=[];(t.days||[]).forEach(d=>(d.items||[]).forEach(i=>{if(i.cat==='plan'||i.cat==='ticket')list.push({i,d});}));
    /* 고를 곳이 있을 때만 "아래에서 고르세요" 안내를 띄웁니다 (없는데 고르라고 하면 헷갈림) */
    $('report').innerHTML=(list.length?hintBox('i-file',
        '<span class="t">어느 곳으로 보고서를 쓸까요?</span>'
        +'아래에서 방문한 곳을 고르면 다음 화면에서 <b>초안</b>을 만들어 드려요.'):'')
      +(list.length?`<div class="eyebrow">${svg('i-pin','ic')} 방문한 곳 ${list.length}곳</div>`
        +list.map(x=>`<div class="card" style="cursor:pointer;padding:13px" onclick="reportItemId='${x.i._id}';renderReport()">
        <div class="row"><div class="tile" style="background:${CAT_BG[x.i.cat]};color:${CAT[x.i.cat].color}">${svg(CAT[x.i.cat].icon)}</div>
        <div style="flex:1"><b style="font-size:14.5px">${esc(x.i.title)}</b>
          <div class="muted small">${mdLabel(x.d.date)}(${dowOf(x.d.date)}) ${esc(x.i.time)} · ${esc(x.i.place||'')}</div></div>
        ${svg('i-right','ic')}</div></div>`).join('')
      /* 고를 것이 없을 때: 왜 비어 있는지 + 무엇을 하면 되는지까지 알려 줍니다 */
      :hintBox('i-file','<span class="t">아직 고를 곳이 없어요</span>보고서는 방문한 <b>장소</b>를 기준으로 씁니다. 먼저 다녀올 곳을 일정에 넣어 주세요.')
        +`<div class="card center" style="padding:22px 18px">
          <p class="muted small" style="margin:0 0 14px">보고서는 <b>일정/장소</b>·<b>입장권</b>으로 등록한 항목에서 쓸 수 있어요.<br>교통편·숙박·렌트카는 대상이 아니에요.</p>
          <button class="btn brand sm" onclick="goBack()">${svg('i-plus','ic')} 일정 추가하러 가기</button>
        </div>`);
    return;}
  /* ── 보고서는 학생이 직접 씁니다. AI는 '무엇을 쓸지' 질문만 던져 줍니다. ── */
  const ph=photoList(it);
  const box=(k,label,ph2,rows)=>`
    <div class="wbox">
      <div class="wh"><label class="fld" style="margin:0">${label}</label>
        <button class="lnk" style="padding:2px 4px" onclick="reportIdea('${k}')">${svg('i-spark','ic')} 뭘 쓸지 힌트</button></div>
      <textarea class="input" id="w_${k}" rows="${rows||3}" placeholder="${ph2}"
        oninput="keepReport()" style="min-height:auto">${esc(reportDraft[k]||'')}</textarea>
      <div id="idea_${k}" class="ideas"></div>
    </div>`;
  $('report').innerHTML=`
    ${hintBox('i-file','<span class="t">교외체험학습 결과 보고서</span>학생이 <b>한두 문장씩만</b> 적고 사진을 올리면, AI가 <b>사진을 보고</b> 그 <b>장소 정보</b>를 더해 중학생 수준의 보고서로 완성해 드려요. <b>경험과 느낌은 학생이 쓴 것에서 벗어나지 않습니다.</b>')}
    <div class="eyebrow">${svg('i-pin','ic')} 다녀온 곳</div>
    <div class="card" style="padding:13px"><div class="row">
      <div class="tile" style="background:${CAT_BG[it.cat]};color:${CAT[it.cat].color}">${svg(CAT[it.cat].icon)}</div>
      <div style="flex:1;min-width:0"><b style="font-size:14.5px">${esc(it.title)}</b>
        <div class="muted small">${dayDate?mdLabel(dayDate)+'('+dowOf(dayDate)+') ':''}${esc(it.time)}${it.place?' · '+esc(it.place):''}</div></div>
      <button class="lnk" onclick="reportItemId=null;renderReport()">변경</button></div></div>

    <div class="eyebrow">${svg('i-camera','ic')} 찍은 사진 <span style="font-weight:700;color:var(--muted)">· 모두 ${ph.length}장 · 내가 올린 ${myPhotoCount(it)}/${ITEM_PHOTO_PER_PERSON}장</span></div>
    <div class="card" style="padding:13px">
      ${ph.length?`<div class="iphotos">${ph.map((p,k)=>
          `<div class="ip" style="background-image:url('${photoThumb(p)}')" onclick="openItemPhoto('${it._id}',${k})">${photoWho(p)?`<span class="who">${esc(photoWho(p))}</span>`:''}</div>`).join('')}
        ${myPhotoCount(it)<ITEM_PHOTO_PER_PERSON?`<label class="ip more" for="rp_${it._id}">${svg('i-plus')}
          <input type="file" id="rp_${it._id}" accept="image/*" multiple style="display:none" onchange="addItemPhotos(event,'${it._id}')"></label>`:''}
        </div>`
        :`<label class="btn ghost sm" style="cursor:pointer;margin:0" for="rp_${it._id}">${svg('i-camera','ic')} 사진 올리기
          <input type="file" id="rp_${it._id}" accept="image/*" multiple style="display:none" onchange="addItemPhotos(event,'${it._id}')"></label>`}
      <p class="muted small" style="margin:9px 2px 0">여행 중에 이 일정에 남긴 사진이 있으면 여기에 그대로 나와요.</p>
    </div>

    <div class="eyebrow">${svg('i-edit','ic')} 학생이 직접 쓰기</div>
    <div class="card">
      <label class="fld">학생 이름</label>
      <input class="input" id="w_name" placeholder="학생 이름" value="${esc(reportDraft.name||'')}" oninput="keepReport()">
      ${box('did','1. 무엇을 보고 무엇을 했나요','본 것, 한 일을 순서대로 적어 보세요.')}
      ${box('learned','2. 새롭게 알게 된 점','전에는 몰랐다가 새로 알게 된 것을 적어 보세요.')}
      ${box('felt','3. 느낀 점','내 마음이 어땠는지 솔직하게 적어 보세요.')}
      <p class="muted small" style="margin:-4px 2px 10px;line-height:1.6">
        각 칸에 <b>한 문장씩만</b> 적어도 됩니다. 사진과 장소 정보를 엮어 보고서 분량으로 넓혀 드려요.<br>
        다만 <b>안 간 곳·안 한 일은 절대 넣지 않으니</b>, 실제로 있었던 일을 적어 주세요.</p>
      <button class="btn" id="finBtn" style="background:var(--teal)" onclick="finishReport()">${svg('i-spark','ic')} 보고서 완성하기</button>
    </div>
    <div id="rout"></div>`;}
/* 학생이 쓴 내용을 화면이 다시 그려져도 잃지 않도록 담아 둡니다 */
let reportDraft={name:'',did:'',learned:'',felt:'',fact:'',captions:[]};
function keepReport(){
  ['name','did','learned','felt'].forEach(k=>{const e=$('w_'+k); if(e)reportDraft[k]=e.value;});
}
/* AI는 답을 써 주지 않고, 스스로 쓰도록 '질문'만 만들어 줍니다 */
async function reportIdea(k){
  const f=reportItemId?itemById(reportItemId):null; if(!f)return;
  const box=$('idea_'+k); if(!box)return;
  const label={did:'무엇을 보고 무엇을 했는지',learned:'새롭게 알게 된 점',felt:'느낀 점'}[k];
  box.innerHTML=`<div class="muted small" style="padding:6px 2px">생각할 거리를 찾는 중…</div>`;
  const prompt=`너는 초·중학생이 교외체험학습 보고서를 스스로 쓰도록 돕는 선생님이다.
학생이 '${f.it.title}${f.it.place?'('+f.it.place+')':''}'에 다녀왔다.
'${label}' 칸을 채우기 위해 학생이 스스로 떠올려 볼 만한 질문 3개를 만들어라.

[반드시 지킬 것]
- 답을 써 주지 마라. 반드시 물음표로 끝나는 질문만 만들어라.
- 학생이 직접 보고 느낀 것을 떠올리게 하는 질문이어야 한다.
- 그 장소에 대한 지식·설명을 넣지 마라.
- 한 질문은 25자 이내, 쉬운 말로.

아래 JSON만 출력하라. 설명·마크다운 없이 JSON만.
{"questions":["질문1","질문2","질문3"]}`;
  try{
    const j=await window.FB.askJson(prompt);
    const qs=(j.questions||[]).filter(x=>x).slice(0,3);
    if(!qs.length)throw new Error('질문을 만들지 못했어요');
    box.innerHTML=`<div class="ideabox"><div class="il">${svg('i-spark')} 이런 걸 떠올려 보세요</div>
      ${qs.map(q=>`<div class="iq">· ${esc(String(q).slice(0,60))}</div>`).join('')}
      <div class="muted small" style="margin-top:7px">답은 <b>직접</b> 위 칸에 적어 주세요.</div></div>`;
  }catch(e){
    box.innerHTML=`<div class="ideabox"><div class="il">${svg('i-spark')} 이런 걸 떠올려 보세요</div>
      <div class="iq">· 가장 기억에 남는 장면은 무엇인가요?</div>
      <div class="iq">· 가기 전에 생각한 것과 어떻게 달랐나요?</div>
      <div class="iq">· 친구에게 한 가지만 알려 준다면?</div>
      <div class="muted small" style="margin-top:7px">지금은 인터넷이 불안정해 기본 질문을 보여 드려요.</div></div>`;
  }
}
/* 학생이 쓴 내용 + 사진으로 보고서를 완성합니다 (AI가 문장을 만들지 않습니다) */
/* 학생이 쓴 글이 너무 짧으면 AI가 다듬을 거리가 없습니다.
   ("좋았어요." 같은 한 마디를 늘리면 AI가 없는 내용을 지어내게 됩니다) */
const MIN_LEN=8;      /* 공백 뺀 글자수. '한 문장씩만 써도 된다'고 안내하므로 짧은 문장도 통과시킵니다
                         (예전 15자는 "별이 많아서 놀랐다."(9자)조차 막아서, AI가 돌지도 못했습니다) */
const SEC_LABEL={did:'1번(무엇을 보고 했나)',learned:'2번(새롭게 알게 된 점)',felt:'3번(느낀 점)'};
function reportGaps(){
  const g=[];
  if(!reportDraft.name.trim())g.push({k:'name',why:'학생 이름을 적어 주세요.'});
  ['did','learned','felt'].forEach(k=>{
    const v=(reportDraft[k]||'').trim();
    if(!v)g.push({k,why:SEC_LABEL[k]+'을 적어 주세요.'});
    else if(v.replace(/\s/g,'').length<MIN_LEN)
      g.push({k,why:SEC_LABEL[k]+'을 한 문장으로 적어 주세요. (예: 천체관에서 별자리 영상을 봤다)'});
  });
  return g;
}
/* 학생이 쓴 내용을 '제출할 수 있는 문장'으로 다듬습니다.
   ⚠ 학생이 쓰지 않은 사실·감정은 절대 새로 만들지 않습니다. */
async function finishReport(){
  keepReport();
  const f=reportItemId?itemById(reportItemId):null; if(!f)return;
  const gaps=reportGaps();
  if(gaps.length){
    toast(gaps[0].why);
    const el=$('w_'+gaps[0].k); if(el){el.focus();el.scrollIntoView({block:'center'});}
    return;
  }
  const btn=$('finBtn'); if(btn)btn.disabled=true;
  reportDraft.fact=''; reportDraft.captions=[];      // 지난번 결과가 섞이지 않게
  const out=$('rout'); out.innerHTML=aiBusy('사진을 보고 장소를 확인하며 보고서를 쓰는 중…');
  const it0=f.it;
  /* AI에는 '글자로 저장된 작은 그림(u)'만 보냅니다 — 보관소 주소(f)는 AI가 열어볼 수 없습니다 */
  const pics=photoList(it0).map(p=>p.u).filter(u=>/^data:/.test(u)).slice(0,3);
  const dateLine=f.d?`${f.d.date}(${dowOf(f.d.date)}요일)`:'';
  const prompt=`너는 중학생의 교외체험학습 보고서를 완성해 주는 선생님이다.
학생이 쓴 짧은 문장이 뼈대이고, 너는 살을 붙여 '실제로 다녀온 사람이 쓴 것 같은' 보고서로 만든다.

[다녀온 곳]
- 장소: ${it0.title}${it0.place?' ('+it0.place+')':''}
- 날짜: ${dateLine}

[학생이 직접 쓴 문장 — 경험과 감정의 유일한 근거]
1. 무엇을 보고 무엇을 했나: ${reportDraft.did}
2. 새롭게 알게 된 점: ${reportDraft.learned}
3. 느낀 점: ${reportDraft.felt}

[함께 보내는 사진 ${pics.length}장]
${pics.length?'학생이 그곳에서 직접 찍은 사진이다. 사진에 실제로 보이는 것만 근거로 삼아라.':'사진 없음.'}

[반드시 지킬 것]
① 장소 정보(fact)
   - 그 장소에 대해 **널리 알려진 확실한 사실**만 2~3문장으로 쓴다(무엇을 하는 곳인지, 어떤 특징이 있는지).
   - 연도·수치·인물은 **확실할 때만** 쓴다. 조금이라도 자신 없으면 쓰지 마라.
   - 아는 것이 없으면 fact 를 빈 문자열("")로 두어라. 지어내는 것보다 비우는 것이 낫다.
② 사진 설명(captions) — 사진 순서대로 한 장에 한 줄(20자 내외)
   - **사진에 실제로 보이는 것만** 쓴다. 안 보이는 것을 넣지 마라.
   - 사진이 없으면 빈 배열.
③ 본문(did/learned/felt)
   - **학생이 쓴 경험과 감정은 절대 바꾸지 마라.** 안 간 곳, 안 한 일, 학생이 느끼지 않은 감정을 만들지 마라.
   - 학생이 쓴 한 문장을, 사진에서 본 장면과 ①의 사실을 엮어 **3~5문장으로 자연스럽게 넓혀라.**
   - 중학생이 쓴 것처럼 쓴다. 어려운 한자어·논설문 말투를 쓰지 마라. '~했다/~였다' 체.
④ 뻔한 문장 금지 — 아래 표현은 **쓰지 마라**
   "좋은 경험이었다" "뜻깊은 시간이었다" "많은 것을 배웠다" "유익했다" "잊지 못할" "앞으로 더 열심히"
   "기회가 된다면 또 가고 싶다" — 대신 그날 실제로 있었던 구체적인 장면·행동·순간을 써라.
⑤ 세 항목이 서로 같은 문장을 반복하지 않게 하라.

아래 JSON만 출력하라. 설명·마크다운 없이 JSON만.
{"fact":"장소에 대한 확실한 사실 2~3문장(모르면 빈 문자열)",
 "captions":["사진1 한 줄 설명","사진2 한 줄 설명"],
 "did":"1번 본문","learned":"2번 본문","felt":"3번 본문"}`;
  let body=null, tidied=false;
  try{
    const j=await window.FB.askJson(prompt,pics);
    if(j&&(j.did||j.learned||j.felt)){
      body={did:String(j.did||reportDraft.did).trim(),
            learned:String(j.learned||reportDraft.learned).trim(),
            felt:String(j.felt||reportDraft.felt).trim()};
      reportDraft.fact=String(j.fact||'').trim().slice(0,400);
      reportDraft.captions=(Array.isArray(j.captions)?j.captions:[])
                             .slice(0,pics.length).map(x=>String(x||'').trim().slice(0,40));
      tidied=true;
    }
  }catch(e){
    if(btn)btn.disabled=false;
    out.innerHTML=aiErrCard(e,'문장을 다듬지 못했어요','finishReport()')
      +`<p class="muted small" style="margin:10px 0 0">지금 쓰신 그대로 보고서를 만들 수도 있어요.</p>
        <button class="btn ghost sm" style="margin-top:8px" onclick="renderReportPaper(false)">${svg('i-file','ic')} 내가 쓴 그대로 만들기</button>`;
    return;
  }
  if(btn)btn.disabled=false;
  if(body){ reportDraft.did=body.did; reportDraft.learned=body.learned; reportDraft.felt=body.felt;
    ['did','learned','felt'].forEach(k=>{const e=$('w_'+k); if(e)e.value=reportDraft[k];}); }
  renderReportPaper(tidied);
}
/* 보고서 종이 그리기 (다듬었는지 여부만 다름) */
function renderReportPaper(tidied){
  const f=reportItemId?itemById(reportItemId):null; if(!f)return;
  const it=f.it, ph=photoList(it);
  const dLabel=f.d?f.d.date.replace(/-/g,'.'):'';
  const nl=s=>esc(s).replace(/\n/g,'<br>');
  $('rout').innerHTML=`<div class="eyebrow">${svg('i-file','ic')} 완성된 보고서</div>
    <div class="card report" id="reportPaper">
      <h4>교외체험학습 결과 보고서</h4>
      <table class="rmeta"><tr><th>학생</th><td>${esc(reportDraft.name)}</td></tr>
        <tr><th>장소</th><td>${esc(it.title)}${it.place?' ('+esc(it.place)+')':''}</td></tr>
        <tr><th>일자</th><td>${esc(dLabel)}</td></tr></table>
      ${ph.length?`<div class="rphotos">${ph.map((p,k)=>`<figure><img src="${photoSrc(p)}" alt="">${
        (reportDraft.captions||[])[k]?`<figcaption>${esc(reportDraft.captions[k])}</figcaption>`:''}</figure>`).join('')}</div>`:''}
      ${reportDraft.fact?`<div class="rsec rfact"><b>다녀온 곳은 이런 곳입니다</b><p>${nl(reportDraft.fact)}</p></div>`:''}
      <div class="rsec"><b>1. 무엇을 보고 무엇을 했나요</b><p>${nl(reportDraft.did)}</p></div>
      <div class="rsec"><b>2. 새롭게 알게 된 점</b><p>${nl(reportDraft.learned)}</p></div>
      <div class="rsec"><b>3. 느낀 점</b><p>${nl(reportDraft.felt)}</p></div>
      <p class="rfoot">※ ${tidied?'학생이 쓴 내용과 직접 찍은 사진을 바탕으로 작성했습니다.':'학생이 직접 작성했습니다.'}</p>
    </div>
    ${tidied?`<div class="hint warn" style="margin-top:10px"><div class="ht">${svg('i-info')}</div>
      <div class="hb"><b class="t">제출 전에 꼭 확인해 주세요</b>
        ${reportDraft.fact?'<b>「다녀온 곳은 이런 곳입니다」</b> 부분은 AI가 아는 정보로 쓴 것이라 <b>사실과 다를 수 있어요.</b> 안내판·홈페이지와 맞는지 학생이 확인하게 해 주세요.<br>':''}
        경험과 느낌은 학생이 쓴 내용을 넓힌 것이라, <b>실제와 다른 문장이 있으면 직접 고쳐</b> 주세요.
        위 <b>학생이 직접 쓰기</b> 칸에 글이 들어가 있으니, 고친 뒤 다시 [보고서 완성하기]를 누르면 됩니다.</div></div>`:''}
    <div class="row" style="gap:8px;margin-top:4px">
      <button class="btn ghost sm" style="flex:1" onclick="printReport()">${svg('i-file','ic')} 인쇄·PDF 저장</button>
      <button class="btn ghost sm" style="flex:1" onclick="copyReportText()">${svg('i-copy','ic')} 글만 복사</button>
    </div>
    <p class="muted small" style="margin-top:10px">학교 제출 전에 학생 본인이 한 번 더 읽고 고쳐 주세요.</p>`;
  $('rout').scrollIntoView({behavior:'smooth',block:'start'});
}
function printReport(){window.print();}
function copyReportText(){
  const f=reportItemId?itemById(reportItemId):null; if(!f)return;
  const it=f.it, dLabel=f.d?f.d.date.replace(/-/g,'.'):'';
  const txt=`교외체험학습 결과 보고서\n\n· 학생: ${reportDraft.name}\n· 장소: ${it.title}${it.place?' ('+it.place+')':''}\n· 일자: ${dLabel}\n\n`
    +(reportDraft.fact?`[다녀온 곳은 이런 곳입니다]\n${reportDraft.fact}\n\n`:'')
    +`1. 무엇을 보고 무엇을 했나요\n${reportDraft.did}\n\n2. 새롭게 알게 된 점\n${reportDraft.learned}\n\n3. 느낀 점\n${reportDraft.felt}\n`;
  if(navigator.clipboard)navigator.clipboard.writeText(txt);
  toast('글을 복사했어요 (사진은 인쇄로 저장하세요)');
}

/* ---- 모달 ---- */
function openSheet(html){
  const x=`<button class="sheetX" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button>`;
  $('ovc').outerHTML='<div id="ovc" class="sheet">'+x+html+'</div>';$('ov').className='ov bottom on';
  document.querySelector('.phone').classList.add('ovopen');   /* 2026-12-22: 뒤 화면이 4.5% 물러나 '위에 얹혔다'는 깊이 */
  axOvIn(); if(typeof axPop==='function')axPop($('ovc'),'sheet');}
function openModal(html){$('ovc').outerHTML='<div id="ovc" class="modal">'+html+'</div>';$('ov').className='ov center on';
  axOvIn(); if(typeof axPop==='function')axPop($('ovc'),'modal');}
/* ⚠ 2026-09-12 사고: 닫힘을 '스르륵'으로 바꾸며 260ms 뒤에 닫는 예약을 걸었는데,
   [삭제] 처럼 "닫고 → 곧바로 확인 팝업 열기"(closeOv();delItem()) 를 하는 곳이 15군데 있어
   새로 연 확인 팝업이 그 예약에 의해 260ms 뒤 저절로 닫혀 버렸습니다.
   → 열 때마다 번호(_ovGen)를 올리고, 닫기 예약은 "내가 닫으려던 그 화면이 아직 열려 있을 때만" 닫습니다. */
let _ovGen=0;
function sheetIsCurrent(element){return element?.isConnected&&$('ov').classList.contains('on')&&!$('ov').dataset.closing;}
function closeOv(){
  $('ov').dataset.closing='true';
  const ov=$('ov');
  const ph=document.querySelector('.phone');
  if(ph&&ph.classList.contains('ovopen')){ph.classList.remove('ovopen');ph.classList.add('ovclosing');setTimeout(()=>ph.classList.remove('ovclosing'),260);}
  if(!ov.classList.contains('on')){ov.className='ov';ov.style.opacity='';return;}
  const gen=_ovGen;                                   /* 지금 닫으려는 화면의 번호 */
  const done=function(){
    if(_ovGen!==gen)return;                           /* 그 사이 새 화면이 열렸으면 손대지 않음 */
    ov.className='ov'; ov.style.opacity='';
  };
  /* 2026-12-22: 닫힘은 CSS(.closing — 어둠 0.24초 ease-in, 시트는 아래로 20px) */
  if(MOTION_OFF){done();return;}
  ov.classList.add('closing');
  setTimeout(done,250);
}
/* 시트·팝업이 열릴 때 — 번호를 올려 이전 닫기 예약을 무효화하고, 배경을 스르륵 어둡게 */
function axOvIn(){
  const ov=$('ov'); if(!ov)return;delete ov.dataset.closing;
  _ovGen++;
  const gen=_ovGen;
  try{ if(typeof AX!=='undefined'&&AX.on&&AX.A.utils&&AX.A.utils.remove)AX.A.utils.remove(ov); }catch(e){}  /* 진행 중이던 닫힘 애니메이션 중단 */
  ov.style.opacity='';
  /* 2026-12-22: 어두워지는 것은 CSS(.ov.on 의 ovin 0.25초 ease-out)가 맡습니다 */
  void gen;
}
document.getElementById('ov').addEventListener('click',e=>{if(e.target.id==='ov')closeOv();});
function openQR(title){const t=trip(curTrip);const it=t&&(t.days||[]).flatMap(d=>d.items||[]).find(i=>i.title===title);
  if(it&&itemVouchers(it).length){openVouchers(it._id);return;}
  openModal(`<h3>예약처의 이용권을 확인해 주세요</h3><p class="muted small">${esc(title)}의 실제 이용권이 아직 등록되지 않았어요. 예약 문자나 메일의 이용권 링크를 일정에 추가해 주세요.</p><button class="btn brand" onclick="closeOv()">확인</button>`);}
async function openMap(place){
  openModal(`<div class="row" style="justify-content:space-between;margin-bottom:10px">
      <b style="font-size:16px;text-align:left">${svg('i-pin','ic')} ${esc(place)}</b>
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div id="bigMap" style="height:230px;border-radius:14px;overflow:hidden;border:1px solid var(--line);position:relative;background:var(--paper)">
      ${mapPlaceholder(place)}</div>
    <div id="mapAddr" class="muted small" style="margin:10px 2px 0;text-align:left"></div>
    <div class="row" style="gap:8px;margin-top:12px">
      <button class="btn ghost sm" style="flex:1" onclick="kakaoSearch('${TravelCore.jsText(place)}')">카카오맵 열기${svg('i-ext','ic')}</button>
      <button class="btn brand sm" style="flex:1" onclick="kakaoRoute('${TravelCore.jsText(place)}')">${svg('i-car','ic')} 길찾기</button></div>`);
  if(!kakaoReady){$('mapAddr').textContent=mapDiagText();return;}
  const p=await geocode(place);
  const box=$('bigMap');if(!box)return;
  if(!p){$('mapAddr').textContent='정확한 위치를 찾지 못했어요. 아래 버튼으로 검색해 보세요.';return;}
  box.innerHTML='';
  const map=new kakao.maps.Map(box,{center:new kakao.maps.LatLng(p.lat,p.lng),level:4});
  new kakao.maps.Marker({map,position:new kakao.maps.LatLng(p.lat,p.lng)});
  const a=$('mapAddr');if(a)a.textContent=(p.name&&p.name!==place?p.name+' · ':'')+(p.addr||'');
}
function kakaoSearch(place){window.open('https://map.kakao.com/?q='+encodeURIComponent(place),'_blank');}
/* 길찾기: 내 현재 위치를 출발지로 잡아 카카오맵 앱(없으면 웹)으로 연결 */
function kakaoRoute(place){
  const p=geoCache[place];
  if(!p){window.open('https://map.kakao.com/?q='+encodeURIComponent(place),'_blank');return;}
  const web=`https://map.kakao.com/link/to/${encodeURIComponent(p.name||place)},${p.lat},${p.lng}`;
  function go(sp){
    const scheme = sp
      ? `kakaomap://route?sp=${sp.lat},${sp.lng}&ep=${p.lat},${p.lng}&by=CAR`
      : `kakaomap://route?ep=${p.lat},${p.lng}&by=CAR`;
    let moved=false;
    const t=setTimeout(function(){ if(!moved)window.open(web,'_blank','noopener'); },1200);
    window.addEventListener('pagehide',function(){moved=true;clearTimeout(t);},{once:true});
    location.href=scheme;
  }
  toast('현재 위치를 확인하는 중…');
  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(
      function(pos){go({lat:pos.coords.latitude,lng:pos.coords.longitude});},
      function(){go(null);},                     /* 위치 거부 시 앱이 현위치를 사용 */
      {timeout:4000,maximumAge:60000});
  } else go(null);}
function openShare(){const t=trip(curTrip);openSheet(`<div class="grab"></div><h3>${svg('i-share','ic')} 멤버 초대</h3>
  <p class="muted small" style="margin:0 0 14px">아래 <b>초대코드</b>를 함께 가는 사람에게 알려주세요.<br>그 사람이 앱에서 [내 계정 → 초대코드로 참여하기]에 입력하면 같은 여행을 함께 보게 됩니다.</p>
  <div class="center" style="margin-bottom:14px"><span class="code">${esc(t.id)}</span></div>
  <button class="btn brand" onclick="copyCode('${TravelCore.jsText(t.id)}')">${svg('i-copy','ic')} 초대코드 복사</button>`);}
function copyCode(c){navigator.clipboard&&navigator.clipboard.writeText(c);toast('초대코드를 복사했어요');closeOv();}
/* ── 함께 가는 사람 명단 ──
   초대코드로 들어온 사람이 누구인지 서로 알 수 없던 문제를 풀기 위한 화면입니다.
   보여 주는 것은 '이름·프로필 사진·역할'뿐이고, 이메일 같은 연락처는 보여 주지 않습니다. */
function openMembers(){
  const t=trip(curTrip); if(!t)return;
  const ms=(t.members||[]).slice();
  /* 만든 사람 먼저, 그다음 참여한 순서 (참여일이 없는 옛 기록은 맨 뒤) */
  const jd=m=>m.joinedAt||'9999';
  ms.sort((a,b)=>(t.owner===a.uid?-1:t.owner===b.uid?1:0)||jd(a).localeCompare(jd(b)));
  const unknown=ms.filter(m=>!(m.nm||m.name)).length;
  const rows=ms.map(m=>{
    const me=m.uid===ME.uid, own=t.owner&&t.owner===m.uid;
    return `<div class="mrow" onclick="openMemberProfile('${TravelCore.jsText(m.uid)}')">
      <div class="mav" style="${memberStyle(m)}">${m.photo?'':esc(avLabel(m))}</div>
      <div style="flex:1;min-width:0">
        <b>${esc(memberName(m))}${me?' <span class="tagme">나</span>':''}</b>
        <div class="muted small">${own?'이 여행을 만든 사람':'초대코드로 참여'}${
          m.joinedAt&&!own?` · ${esc(mdLabel(m.joinedAt))} 참여`:''}</div>
      </div>${svg('i-right','ic')}</div>`;}).join('');
  openSheet(`<div class="grab"></div><h3>${svg('i-users','ic')} 함께 가는 사람 ${ms.length}명</h3>
    <div class="mlist">${rows}</div>
    ${unknown?`<p class="muted small" style="margin:10px 2px 0">이름이 <b>○○</b>로 보이는 분은 아직 앱에서 이름을 등록하지 않았어요.
      그분이 앱을 한 번 열면 이름이 자동으로 채워집니다.</p>`:''}
    <button class="btn ghost" style="margin-top:14px" onclick="closeOv();openShare()">${svg('i-share','ic')} 초대코드로 더 부르기</button>`);}
/* 명단에서 한 사람을 누르면 그 사람 프로필을 크게 봅니다.
   보여 주는 것은 프로필 사진·이름·역할뿐입니다 (이메일 등 연락처는 보여 주지 않습니다). */
function openMemberProfile(uid){
  const t=trip(curTrip); if(!t)return;
  const m=(t.members||[]).find(x=>x.uid===uid); if(!m)return;
  const me=m.uid===ME.uid, own=t.owner&&t.owner===m.uid;
  openModal(`<div class="row" style="justify-content:flex-end;margin-bottom:-6px">
      <button class="ibtn" onclick="closeOv()" aria-label="닫기">${svg('i-x','ic')}</button></div>
    <div class="prof" style="${memberStyle(m)}">${m.photo?'':esc(m.n||'?')}</div>
    <h3 class="center" style="margin:0 0 4px">${esc(memberName(m))}${me?' <span class="tagme">나</span>':''}</h3>
    <p class="muted small center" style="margin:0">${own?'이 여행을 만든 사람':'초대코드로 참여한 사람'}${
      m.joinedAt&&!own?` · ${esc(mdLabel(m.joinedAt))} 참여`:''}</p>
    ${!(m.nm||m.name)?`<p class="muted small center" style="margin:10px 0 0">아직 앱에서 이름을 등록하지 않은 분이에요.</p>`:''}
    ${me?`<button class="btn ghost sm" style="margin-top:14px" onclick="closeOv();openProfile()">${svg('i-edit','ic')} 내 프로필 수정</button>`:''}
    <button class="btn ghost sm" style="margin-top:8px" onclick="closeOv();openMembers()">${svg('i-left','ic')} 명단으로 돌아가기</button>`);}
function resetZoom(){
  var m=document.querySelector('meta[name=viewport]'); if(!m)return;
  var orig=m.getAttribute('content');
  /* 잠깐 '확대 금지'로 바꿨다 되돌리면 브라우저가 배율을 1로 되돌립니다 */
  m.setAttribute('content','width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
  setTimeout(function(){ m.setAttribute('content',orig); },400);
  try{ window.scrollTo(0,0); }catch(e){}
}
/* ============================================================================
   휴대폰 키보드가 올라올 때 입력칸이 가려지던 문제
   · 아이폰은 키보드가 떠도 '화면 크기'는 그대로라서, 브라우저가 페이지를 위로 밀어 올립니다.
     그 바람에 정작 입력 중인 칸이 화면 밖으로 사라졌습니다.
   · 키보드가 차지한 만큼 앱 높이를 줄여 주고, 누른 입력칸을 화면 가운데로 데려옵니다.
   ============================================================================ */
/* 입력칸을 '그 칸이 들어 있는 스크롤 상자' 안에서만 가운데로 옮깁니다.
   scrollIntoView 는 창 전체를 움직여 버려, 아이폰에서 화면이 위로 밀려 올라갔습니다. */
function centerInput(el){
  const sc=el.closest('#ovc')||el.closest('.screen');
  if(!sc){ try{el.scrollIntoView({block:'center',behavior:'smooth'});}catch(_){} return; }
  const r=el.getBoundingClientRect(), sr=sc.getBoundingClientRect();
  const gap=el._pl?48:(sr.height-r.height)/2;              // 장소 칸은 위쪽에 두어 아래 추천 목록이 보이게 합니다
  const to=sc.scrollTop+(r.top-sr.top)-gap;
  try{ sc.scrollTo({top:Math.max(0,to),behavior:'smooth'}); }catch(_){ sc.scrollTop=Math.max(0,to); }
}
function setupKeyboardFix(){
  const vv=window.visualViewport; if(!vv)return;
  const phone=document.querySelector('.phone'); if(!phone)return;
  /* 기준 높이는 키보드와 상관없는 '창 높이'로 잡습니다.
     예전에는 이 함수가 도는 순간의 vv.height 를 기준으로 삼았는데,
     그때 이미 키보드가 떠 있으면 기준이 작게 잡혀 보정이 아예 안 걸렸습니다.
     (앱을 켜자마자 키보드가 뜨는 경우가 정확히 이 상황이었습니다) */
  const baseOf=function(){return Math.max(document.documentElement.clientHeight||0, window.innerHeight||0, vv.height);};
  let base=baseOf(), last=0, timer=0;
  function apply(){
    if(vv.scale>1.02){phone.style.height='';return;}   // 확대 중에는 건드리지 않음
    base=baseOf();                                     // 지금 창 높이와 견줍니다. 예전 최댓값과 견주면 창을 줄이거나 돌렸을 때도 키보드로 착각했습니다
    const kb=base-vv.height;                           // 키보드가 가린 높이
    const up=kb>120;
    phone.style.height = up ? vv.height+'px' : '';
    /* 창이 줄어든 '뒤에' 한 번 더 맞춥니다. 먼저 맞추면 줄어들면서 적던 칸이 다시 화면 밖으로 밀립니다 (실제 아이폰 확인) */
    if(up&&Math.abs(vv.height-last)>20){
      clearTimeout(timer);
      timer=setTimeout(function(){const a=document.activeElement;if(a&&a.matches('input,textarea'))centerInput(a);},140);}
    last=up?vv.height:0;
    document.body.classList.toggle('kb-up',up);        // 키보드 중에는 표지를 접어 입력칸에 자리를 줍니다
    /* 아이폰은 키보드가 뜨면 페이지 자체를 위로 밀어 올립니다. 그래서 입력칸이 화면 밖으로
       사라졌습니다. 밀린 만큼 도로 내려 줍니다. */
    if(up&&(window.scrollY||window.pageYOffset||0)>0){ try{window.scrollTo(0,0);}catch(_){} }
  }
  vv.addEventListener('resize',apply);
  vv.addEventListener('scroll',apply);
  /* 키보드가 올라와 있는 동안 창이 밀리면 계속 되돌립니다 */
  window.addEventListener('scroll',function(){
    if(document.body.classList.contains('kb-up')&&(window.scrollY||window.pageYOffset||0)>0){
      try{window.scrollTo(0,0);}catch(_){}
    }
  },{passive:true});
  window.addEventListener('orientationchange',function(){setTimeout(function(){base=baseOf();apply();},350);});
  /* 누른 입력칸을 화면 가운데로 (키보드가 다 올라온 뒤에) */
  document.addEventListener('focusin',function(e){
    const el=e.target;
    /* 날짜·시간·선택 칸은 키보드 대신 고르기 창이 그 자리에 뜹니다. 화면을 옮기면 창이 엉뚱한 곳을 가리킵니다 (실제 아이폰 확인) */
    if(!el||!el.matches||!el.matches('input:not([type=date],[type=time],[type=checkbox],[type=radio],[type=file]),textarea'))return;
    setTimeout(function(){ apply(); centerInput(el); },300);
    setTimeout(function(){ apply(); centerInput(el); },650);   // 키보드가 늦게 뜨는 기기 대비
  });
  apply();
}
function setupZoomReset(){
  var vv=window.visualViewport, btn=document.getElementById('zoomReset');
  if(!vv||!btn)return;                       // 지원 안 하는 브라우저면 버튼을 아예 안 씁니다
  function upd(){
    var zoomed=vv.scale>1.08;   /* 살짝 스친 정도로는 안 뜨게 (일부러 확대했을 때만) */
    btn.classList.toggle('on',zoomed);
    if(zoomed){
      /* 보이는 영역의 '아래쪽 가운데'에 놓습니다.
         (위쪽은 뒤로가기·제목과 겹칩니다) 확대배율만큼 줄여 글자 크기는 그대로 보이게 합니다. */
      var s=vv.scale, w=btn.offsetWidth||150, h=btn.offsetHeight||40;
      btn.style.left=(vv.offsetLeft+vv.width/2-(w/s)/2)+'px';
      btn.style.top =(vv.offsetTop +vv.height-(h/s)-(16/s))+'px';
      btn.style.transform='scale('+(1/s)+')';
    }
  }
  vv.addEventListener('resize',upd); vv.addEventListener('scroll',upd); upd();
}
let tt;function toast(m){const e=$('toast');e.textContent=m;
  if(typeof axClear==='function')axClear(e);      // 이전 흔적부터 지우고 시작
  e.classList.add('show');          /* 2026-12-21: 튀어 오름(axToast) 제거 — 제자리 페이드로 통일(11-17 기준표) */
  clearTimeout(tt);
  tt=setTimeout(function(){
    if(typeof axClear==='function')axClear(e);    // 흔적을 지워야 CSS 로 사라집니다
    e.classList.remove('show');
  },2000);}


/* ── 로딩 중에 키보드가 혼자 올라오던 문제 ──────────────────────
   로딩 화면 뒤에는 로그인 입력칸이 이미 놓여 있습니다.
   사파리(또는 비밀번호 관리자)가 자동완성을 하려고 그 칸에 커서를 갖다 놓으면,
   화면은 로딩인데 키보드만 불쑥 올라옵니다.
   → 로딩이 끝날 때까지 입력칸을 '읽기 전용'으로 둡니다. 읽기 전용 칸은 키보드를 부르지 않습니다. */
const AUTH_FIELDS=['aName','aEmail','aPw'];
function lockAuthInputs(lock){
  AUTH_FIELDS.forEach(function(id){
    const el=document.getElementById(id); if(!el)return;
    if(lock)el.setAttribute('readonly','readonly');
    else el.removeAttribute('readonly');
  });
  if(lock){
    try{ const a=document.activeElement;
      if(a&&AUTH_FIELDS.indexOf(a.id)>=0)a.blur(); }catch(e){}
  }
}
/* 로딩 중에 커서가 들어오면 곧바로 빼냅니다 */
function guardAuthFocus(){
  document.addEventListener('focusin',function(e){
    const sp=document.getElementById('splash');
    if(!sp||sp.style.display==='none')return;          // 로딩이 끝났으면 그냥 둡니다
    const el=e.target;
    if(el&&el.id&&AUTH_FIELDS.indexOf(el.id)>=0){ try{el.blur();}catch(x){} }
  },true);
}
/* ── 로딩 화면 애니메이션 ────────────────────────────────────
   길이 그려지고, 그 위를 핀이 따라가고, 이름이 떠오릅니다.
   anime.js 를 못 불러오면 조용히 예전 방식(도는 원)으로 돌아갑니다. */
let splashAnim=null;
function startSplashAnim(){
  const sp=document.getElementById('splash'); if(!sp)return;
  const A=window.anime;
  if(window.__animeFailed||!A||!A.animate){ sp.classList.add('plain'); return; }
  const draw=document.getElementById('spDraw');
  const pin=document.getElementById('spPin');
  const word=document.getElementById('spWord');
  const msg=document.getElementById('splashMsg');
  if(!draw||!pin){ sp.classList.add('plain'); return; }
  let len=0;
  try{ len=draw.getTotalLength(); }catch(e){}
  if(!len){ sp.classList.add('plain'); return; }
  draw.style.strokeDasharray=len;
  draw.style.strokeDashoffset=len;
  try{
    /* 길이 그려지는 만큼 핀도 그 길 위를 따라갑니다 */
    const st={t:0};
    splashAnim=A.animate(st,{
      t:1, duration:1600, ease:'inOutSine', loop:true, alternate:true,
      onUpdate:function(){
        const v=Math.max(0,Math.min(1,st.t));
        draw.style.strokeDashoffset=len*(1-v);
        try{ const pt=draw.getPointAtLength(len*v);
             pin.style.left=pt.x+'px'; pin.style.top=pt.y+'px'; }catch(e){}
      }
    });
    /* 핀이 살짝 위아래로 흔들려 '떠 있는' 느낌을 줍니다 */
    A.animate(pin,{translateY:[0,-3,0],duration:1200,loop:true,ease:'inOutSine'});
    /* 앱 이름은 글자 하나씩 떠오릅니다 */
    let wordTargets=word;
    try{ if(A.text&&A.text.split){ const sp2=A.text.split(word,{chars:true}); wordTargets=sp2.chars; } }catch(e){}
    A.animate(wordTargets,{opacity:[0,1],translateY:[12,0],duration:640,
      delay:(wordTargets===word?0:A.stagger(45)),ease:'out(3)'});
    if(msg)A.animate(msg,{opacity:[0,1],duration:700,delay:420,ease:'out(3)'});
  }catch(e){ sp.classList.add('plain'); }
}
function stopSplashAnim(){
  try{ if(splashAnim&&splashAnim.pause)splashAnim.pause(); }catch(e){}
  splashAnim=null;
}
/* 로딩 화면을 부드럽게 걷어냅니다.
   ⚠ 애니메이션이 어떤 이유로든 끝나지 않아도 화면은 반드시 사라져야 합니다.
      (안 사라지면 앱이 멈춘 것처럼 보입니다) 그래서 시간 제한을 함께 겁니다. */
function hideSplash(){
  const sp=document.getElementById('splash'); if(!sp)return;
  if(sp.dataset.hiding)return; sp.dataset.hiding='1';
  stopSplashAnim();
  const done=function(){ sp.style.display='none'; sp.style.opacity=''; lockAuthInputs(false); };
  const A=window.anime;
  setTimeout(done,600);                        // 무슨 일이 있어도 0.6초 뒤엔 사라집니다
  if(window.__animeFailed||!A||!A.animate){ done(); return; }
  try{ A.animate(sp,{opacity:[1,0],duration:340,ease:'out(2)',onComplete:done}); }
  catch(e){ done(); }
}

/* ============================================================================
   움직임 모음 (anime.js)
   · anime.js 를 못 불러와도 앱은 그대로 동작합니다. 이 파일의 모든 함수는
     엔진이 없으면 '아무것도 하지 않고' 조용히 빠져나옵니다.
   · 기기 설정에서 '동작 줄이기'를 켠 분에게는 애니메이션을 넣지 않습니다(접근성).
   ============================================================================ */
const AX={
  get on(){
    if(window.__animeFailed||!window.anime||!window.anime.animate)return false;
    try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches)return false; }catch(e){}
    return true;
  },
  get A(){ return window.anime; }
};
/* ⚠ anime.js 는 화면에 '직접 쓴 스타일(inline style)'을 남깁니다.
   이 값은 CSS 규칙보다 우선하기 때문에, 남아 있으면
   ① 사라져야 할 것이 안 사라지고(안내 문구가 계속 떠 있음)
   ② 보여야 할 것이 안 보입니다(opacity:0 인 채로 멈춤).
   그래서 애니메이션이 끝나거나 실패해도 흔적을 반드시 지웁니다. */
function axClear(els){
  const list=(els&&els.length!==undefined&&!els.style)?els:[els];
  /* anime.js 가 제공하는 공식 '흔적 지우기'를 먼저 시도합니다(더 확실합니다) */
  try{
    const u=window.anime&&window.anime.utils;
    if(u&&u.cleanInlineStyles){ for(let i=0;i<list.length;i++) if(list[i]) u.cleanInlineStyles(list[i]); }
  }catch(e){}
  for(let i=0;i<list.length;i++){
    const el=list[i]; if(!el||!el.style)continue;
    el.style.opacity=''; el.style.transform='';
  }
}
/* 정해진 시간이 지나면 무조건 흔적을 지웁니다 */
function axCleanAfter(els,ms){ setTimeout(function(){ axClear(els); }, ms||1200); }
/* 숫자가 0에서 올라갑니다 (여행 통계) */
function axCountUp(el,to,opt){
  if(!el)return;
  opt=opt||{};
  const suffix=opt.suffix||'', dur=opt.duration||1100, delay=opt.delay||0;
  const fin=function(){ el.textContent=(opt.format?opt.format(to):Math.round(to))+suffix; };
  if(!AX.on){ fin(); return; }
  const st={v:0};
  /* ⚠ 숫자를 0 으로 두고 올리는 방식이라, 도중에 멈추면 0 이 그대로 보입니다.
     그래서 끝날 시간이 지나면 무슨 일이 있어도 끝값을 적습니다. */
  setTimeout(fin, delay+dur+300);
  try{
    AX.A.animate(st,{v:to,duration:dur,ease:'out(3)',delay:delay,
      onUpdate:function(){ el.textContent=(opt.format?opt.format(st.v):Math.round(st.v))+suffix; },
      onComplete:fin});
  }catch(e){ fin(); }
}
/* 여러 개가 차례로 나타납니다 */
function axStaggerIn(sel,root,opt){
  if(!AX.on)return;
  const els=(root||document).querySelectorAll(sel);
  if(!els.length)return;
  opt=opt||{};
  const dur=opt.duration||420, step=opt.step||40, start=opt.start||0;
  try{
    AX.A.animate(els,{
      opacity:[0,1],
      translateY:[opt.dy!=null?opt.dy:10,0],
      duration:dur,
      delay:AX.A.stagger(step,{start:start}),
      ease:'out(3)',
      onComplete:function(){ axClear(els); }
    });
  }catch(e){ axClear(els); return; }
  axCleanAfter(els, start+step*els.length+dur+400);
}
/* ── 일정 지면이 살아나는 방식 ────────────────────────────────
   ① DAY 구획선(굵은 잉크선)이 왼쪽에서 오른쪽으로 그어지고
   ② 일정 줄이 아래에서 차례로 올라옵니다
   ③ 날짜를 바꾸면 넘긴 방향으로 지면이 밀려 들어옵니다 (앞→뒤면 왼쪽에서)
   ⚠ 모든 움직임은 '멈춰도 반드시 보이는 상태'로 끝나도록 안전장치를 둡니다. */
let __lastDayIdx=null;
function axSheetIn(){
  const root=$('detail'); if(!root)return;
  const ents=root.querySelectorAll('.tl .ent');
  const rules=root.querySelectorAll('.dayhead');
  const others=root.querySelectorAll('.mday, .card.sugg');
  /* 넘긴 방향 — 뒷날로 가면 오른쪽에서, 앞날로 가면 왼쪽에서 들어옵니다 */
  const cur=(typeof viewAll!=='undefined'&&viewAll)?-1:(typeof curDay!=='undefined'?curDay:0);
  let dir=0;
  if(__lastDayIdx!==null&&cur!==__lastDayIdx)dir=(cur>__lastDayIdx)?1:-1;
  __lastDayIdx=cur;

  const clearAll=function(){
    if(typeof axClear==='function'){ axClear(ents); axClear(rules); axClear(others); }
    for(let i=0;i<rules.length;i++)rules[i].style.transform='';
  };
  if(typeof AX==='undefined'||!AX.on){ clearAll(); return; }

  /* 무슨 일이 있어도 1.4초 뒤에는 전부 제자리·제색으로 */
  setTimeout(clearAll,1400);
  try{
    /* 굵은 구획선이 그어집니다 */
    if(rules.length)AX.A.animate(rules,{
      opacity:[0,1], scaleX:[.35,1], duration:520,
      delay:AX.A.stagger(90,{start:40}), ease:'out(3)',
      onComplete:function(){ if(typeof axClear==='function')axClear(rules); }});
    for(let i=0;i<rules.length;i++)rules[i].style.transformOrigin='left center';
    /* 일정 줄이 차례로 */
    if(ents.length)AX.A.animate(ents,{
      opacity:[0,1], translateY:[10,0], translateX:[dir*22,0],
      duration:460, delay:AX.A.stagger(38,{start:90}),
      ease:AX.A.createSpring({stiffness:170,damping:22}),
      onComplete:function(){ if(typeof axClear==='function')axClear(ents); }});
    if(others.length)AX.A.animate(others,{
      opacity:[0,1], translateY:[10,0], duration:420,
      delay:AX.A.stagger(38,{start:120}), ease:'out(3)',
      onComplete:function(){ if(typeof axClear==='function')axClear(others); }});
    /* 방금 펼친 줄의 딸림 부분(지도·사진·의견)만 따로 열어 줍니다 */
    const jid=window.__justOpened;
    if(jid){
      const ent=root.querySelector('.tl .ent[data-id="'+jid+'"]');
      const xd=ent&&ent.querySelector('.xd');
      if(xd){
        const fin=function(){ xd.style.opacity=''; xd.style.transform=''; xd.style.height=''; };
        setTimeout(fin,1200);
        try{
          AX.A.animate(xd,{opacity:[0,1],translateY:[-8,0],duration:420,
            ease:AX.A.createSpring({stiffness:200,damping:24}),onComplete:fin});
        }catch(e){ fin(); }
      }
      window.__justOpened=null;
    }
  }catch(e){ clearAll(); }
}
/* 화면이 바뀔 때 — 앞으로 가면 오른쪽에서, 뒤로 가면 왼쪽에서 밀려 들어옵니다.
   (dir: 1 앞으로 / -1 뒤로 / 0 탭 이동) 움직임이 멈춰도 화면은 반드시 제자리에 보입니다. */
function axScreenIn(el,dir){
  if(!el)return;
  if(typeof AX==='undefined'||!AX.on)return;
  el.style.animation='none';                     /* CSS 기본 연출과 겹치지 않게 */
  const fin=function(){ el.style.opacity=''; el.style.transform=''; };
  setTimeout(fin,700);
  try{
    AX.A.animate(el,{opacity:[0,1],translateX:[dir*26,0],translateY:[dir?0:8,0],
      duration:dir?340:260,ease:'out(3)',onComplete:fin});
  }catch(e){fin();}
}
/* 홈의 큰 표지 사진 — 스크롤을 따라 사진이 글자보다 천천히 움직여 깊이감이 납니다 */
function mountParallax(screen){
  if(!screen||screen.dataset.plx)return;
  screen.dataset.plx='1';
  let tick=false;
  screen.addEventListener('scroll',function(){
    if(tick)return; tick=true;
    requestAnimationFrame(function(){
      tick=false;
      const bg=screen.querySelector('.hero .bg'); if(!bg)return;
      const y=Math.min(screen.scrollTop,150);          /* 최대 57px — 위에 깔아 둔 여유(60px) 안에서만 */
      bg.style.transform='translateY('+(y*0.38).toFixed(1)+'px)';
    });
  },{passive:true});
}
/* 바닥에서 올라오는 시트 — CSS 로 밀어 올리던 것을 스프링으로 바꿉니다.
   motion.dev 문서가 말하는 '시각적 길이(visualDuration)' 개념대로,
   대부분의 움직임이 0.3초 안에 끝나고 마지막에만 살짝 정착합니다. */
function axPop(el,kind){
  if(!el)return;
  if(typeof AX==='undefined'||!AX.on)return;
  el.style.animation='none';                       /* CSS 연출과 겹치지 않게 끕니다 */
  const fin=function(){ el.style.opacity=''; el.style.transform=''; };
  setTimeout(fin,1000);
  try{
    if(kind==='modal')
      AX.A.animate(el,{scale:[.93,1],opacity:[0,1],duration:420,
        ease:AX.A.createSpring({stiffness:260,damping:22}),onComplete:fin});
    else
      AX.A.animate(el,{translateY:[42,0],duration:540,
        ease:AX.A.createSpring({stiffness:200,damping:22}),onComplete:fin});
  }catch(e){ fin(); }
}
/* 도넛 게이지가 0 에서 제자리까지 차오릅니다.
   ⚠ 숫자 애니메이션과 같은 위험(도중에 멈추면 0 인 채로 남음)이 있으므로
     끝날 시간이 지나면 무조건 끝값을 적습니다. */
function axRing(root){
  const els=(root||document).querySelectorAll('.dial .pg[data-off]');
  for(let i=0;i<els.length;i++){
    (function(el,i){
      const to=parseFloat(el.getAttribute('data-off'));
      const C=parseFloat(el.getAttribute('data-c'));
      const fin=function(){ el.style.strokeDashoffset=to; };
      if(!AX.on){ fin(); return; }
      el.style.strokeDashoffset=C;                 /* 빈 원에서 시작 */
      setTimeout(fin, 300+i*110+1000);
      try{
        AX.A.animate(el,{strokeDashoffset:[C,to],duration:900,delay:300+i*110,
          ease:'out(3)',onComplete:fin});
      }catch(e){ fin(); }
    })(els[i],i);
  }
}
/* 추억 화면이 그려진 직후 — 숫자·게이지·앨범이 차례로 살아납니다.
   ⚠ 여기서 세거나 계산하는 것은 없습니다. 화면에 이미 적힌 값을 그대로 씁니다. */
function axHistoryIn(){
  const root=$('history'); if(!root)return;
  setTimeout(function(){
    axRing(root);
    const a=root.querySelector('#hsTrip'), b=root.querySelector('#hsSpot');
    if(a)axCountUp(a, parseInt(a.textContent,10)||0, {delay:120,duration:900});
    if(b)axCountUp(b, parseInt(b.textContent,10)||0, {delay:230,duration:900});
    axStaggerIn('.grid .album', root, {start:220,step:70,dy:14});
  },0);
}
/* 도장이 '쿵' 찍힙니다 — 크게 들어와서 튕기며 자리를 잡습니다 */
function axStampIn(root){
  if(!AX.on)return;
  const els=(root||document).querySelectorAll('.stamp-c:not(.off)');
  if(!els.length)return;
  try{
    AX.A.animate(els,{
      scale:[{to:1.55,duration:0},{to:.88,duration:190,ease:'in(2)'},{to:1,duration:520,ease:'outElastic(1.1,.42)'}],
      opacity:[{to:0,duration:0},{to:1,duration:150}],
      delay:AX.A.stagger(55),
      onComplete:function(){ axClear(els); }
    });
  }catch(e){ axClear(els); return; }
  axCleanAfter(els, 55*els.length+900);
  const off=(root||document).querySelectorAll('.stamp-c.off');
  if(off.length){
    try{ AX.A.animate(off,{opacity:[0,1],duration:400,delay:AX.A.stagger(30,{start:180}),ease:'out(2)',
      onComplete:function(){ axClear(off); }}); }catch(e){ axClear(off); }
    axCleanAfter(off, 30*off.length+800);
  }
}
/* 알림 문구가 튀어 오릅니다 */
function axToast(el){
  if(!AX.on||!el)return;
  const done=function(){ axClear(el); };      // 흔적을 지워 CSS 가 다시 주도권을 갖게
  try{
    /* 보이고/사라지는 것(opacity)은 CSS 에 맡기고, 튀어 오르는 움직임만 맡깁니다.
       그래야 애니메이션이 안 돌아도 문구는 정상적으로 보였다 사라집니다. */
    AX.A.animate(el,{translateY:[26,0],duration:520,
      ease:AX.A.createSpring({stiffness:150,damping:12}), onComplete:done});
  }catch(e){ done(); return; }
  axCleanAfter(el,900);
}
/* 지도 위 길이 그려지고, 번호가 하나씩 찍힙니다 */
function axDrawRoute(map,path,pins){
  if(!AX.on||!path||path.length<2){
    if(pins)pins.forEach(function(el){el.style.opacity='1';});
    return null;
  }
  let line=null;
  try{
    line=new kakao.maps.Polyline({map,path:[path[0],path[0]],strokeWeight:4,
      strokeColor:'#C2540F',strokeOpacity:.85,strokeStyle:'solid'});
  }catch(e){ return null; }
  if(pins)pins.forEach(function(el){el.style.opacity='0';el.style.transform='scale(.4)';});
  const st={p:0};
  AX.A.animate(st,{p:1,duration:1500,ease:'inOutSine',delay:220,
    onUpdate:function(){
      const n=Math.max(2,Math.round(st.p*(path.length-1))+1);
      try{ line.setPath(path.slice(0,n)); }catch(e){}
    },
    onComplete:function(){ try{ line.setPath(path); }catch(e){} }});
  if(pins&&pins.length){
    AX.A.animate(pins,{opacity:[0,1],scale:[.4,1],duration:520,
      delay:AX.A.stagger(1500/Math.max(1,pins.length),{start:260}),
      ease:'outElastic(1,.55)'});
  }
  return line;
}
/* ---- Firebase가 호출하는 콜백들 ---- */
window.onAuthed=function(user,profile){
  profile=profile||{};
  ME={uid:user.uid,name:profile.name||user.displayName||window.__signupName||(user.email||'').split('@')[0],
      email:user.email||'',photo:profile.photo||'',verified:!!user.emailVerified};
  healMyMember();                                   // 로그인 순서에 상관없이 내 멤버 정보를 채웁니다
  if(window.FB.touch)window.FB.touch();             // 마지막 접속일만 기록(운영·휴면 판단용)
  if(window.FB.isAdmin)window.FB.isAdmin().then(v=>{if(ME.uid!==user.uid)return;IS_ADMIN=v; if(v)rerender();});
  hideSplash();
  /* 앱을 잠깐 벗어났다 돌아오면 로그인 확인이 한 번 더 일어납니다.
     그때마다 [오늘] 화면으로 되돌리면 보고 있던 화면과 열어 둔 AI 결과가 닫혀 버립니다.
     그래서 '처음 로그인'일 때만 첫 화면으로 보내고, 이후에는 보던 화면을 그대로 둡니다. */
  const firstTime=(AUTHED_UID!==user.uid);
  AUTHED_UID=user.uid;
  if(firstTime||!document.querySelector('.screen.active')){stack=[];switchTab('today');}
  else rerender();
  /* 홈 화면 앱에서 [브라우저에서 열기]로 넘어온 경우 — 그 여행책을 바로 엽니다 */
  try{ const q=new URLSearchParams(location.search);
    if(q.get('open')==='album'&&q.get('trip')){ const id=q.get('trip');
      /* 여행 목록이 아직 안 왔을 수 있어 최대 6초까지 기다립니다 */
      let tries=0; (function go(){ if(ME.uid!==user.uid)return; if(trip(id)){openAlbum(id);return;} if(++tries<12)setTimeout(go,500); })();
      history.replaceState(null,'',location.pathname); } }catch(e){}
  /* 처음 오신 분에게만 사용법을 보여 드립니다 (한 번 보면 다시 안 뜹니다) */
  if(firstTime&&!introSeen())setTimeout(()=>{if(ME.uid===user.uid)openIntro();},450);};
let AUTHED_UID=null;
let IS_ADMIN=false;          // admins/{내uid} 문서가 있을 때만 true
const APP_VERSION='v12.10.0 (2026-12-23)';   // [내 계정] 맨 아래에 표시 — 폰이 옛 파일을 쓰는지 확인용
window.onSignedOut=function(){ME={uid:null,name:"나",email:"",photo:"",verified:false};TRIPS=[];curTrip=null;HEALED.clear();AUTHED_UID=null;TRIPS_READY=false;PHOTOS={};
  paintStaticCovers();
  hideSplash();stack=[];show('login',{push:false});authBusy=false;authMode('login');
  $('aEmail').value='';$('aPw').value='';$('aName').value='';
  for(const id of ['agreeTerms','agreePrivacy','agreeAge'])$(id).checked=false;};
let TRIPS_READY=false;
let lastTripsAt=0;
/* 2026-10-19: 폰에서 다른 앱에 다녀오면 실시간 연결이 끊긴 채 남을 수 있어, 돌아올 때 목록을 다시 구독합니다 */
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&ME.uid&&window.FB&&window.FB.reloadTrips&&Date.now()-lastTripsAt>45000)window.FB.reloadTrips(); });
window.addEventListener('online',()=>{ if(ME.uid&&window.FB&&window.FB.reloadTrips)window.FB.reloadTrips(); });
window.onTrips=function(list){TRIPS=list;keepPending();TRIPS_READY=true;lastTripsAt=Date.now();
  if(window.FB&&window.FB.syncTripCount)window.FB.syncTripCount(list.length+((window.__invalidTrips||[]).length));
  if(curTrip&&!trip(curTrip))curTrip=null;
  if(!curTrip){const act=TRIPS.filter(t=>t.status!=='done');if(act.length)curTrip=act[0].id;}
  healMyMember();
  if(typeof seedGeoCache==="function")seedGeoCache(TRIPS); rerender();};
/* 예전 방식으로 참여한 사람은 멤버 기록에 '이름 첫 글자'만 있어 다른 사람이 누구인지 알 수 없습니다.
   앱을 열 때 내 기록만 조용히 채워 넣습니다 (여행 하나당 한 번, 바뀐 게 있을 때만 저장). */
const HEALED=new Set();
function healMyMember(){
  if(!ME.uid)return;
  TRIPS.forEach(t=>{
    if(HEALED.has(t.id))return;
    const m=(t.members||[]).find(x=>x.uid===ME.uid); if(!m)return;
    let ch=false;
    if(ME.name&&m.nm!==ME.name){m.nm=ME.name;m.n=initial(ME.name);ch=true;}
    if((m.photo||'')!==(ME.photo||'')){m.photo=ME.photo||'';ch=true;}
    HEALED.add(t.id);
    if(ch)window.FB.saveTrip(t).catch(()=>HEALED.delete(t.id));
  });}
window.onFbError=function(msg){if(window.showBootError)window.showBootError(msg);else $('splashMsg').textContent=msg;};

/* ── 2026-12-21 작은 반응(마이크로 인터랙션) 도우미 — 전부 CSS 로 움직이고, 여기서는 상태(class)만 바꿉니다 ── */
const MOTION_OFF=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function axWait(ms){return new Promise(r=>setTimeout(r,MOTION_OFF?0:ms));}
/* 누른 자리에서 끝나는 단추(P014): 줄어듦 → 고리 → 체크 선 → 펴지며 문구 */
function doneBtn(id,onclick,label){
  return `<div class="donebtn" id="${id}"><button class="btn brand" onclick="${onclick}"><span class="lbl">${svg('i-check','ic')} ${label}</span><span class="ring" aria-hidden="true"></span><svg class="ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>`;}
function doneBusy(id){const w=$(id);return !!(w&&w.className.indexOf(' s')>=0);}
async function doneRun(id,work,doneText){
  const w=$(id);if(!w)return await work();
  w.classList.add('s1');                                   // 줄어들며 고리
  const r=await Promise.all([work(),axWait(300)]);          // 저장이 빨라도 고리는 0.3초는 보이게
  if(!r[0]){w.classList.remove('s1');return false;}
  w.classList.remove('s1');w.classList.add('s2');          // 체크 선 그리기
  await axWait(260);
  w.classList.remove('s2');w.classList.add('s3');          // 펴지며 '추가됐어요'
  const l=w.querySelector('.lbl');if(l)l.textContent=doneText;
  await axWait(260);                                        // 2026-12-22: 0.7초 → 0.26초 (저장 뒤 기다리는 느낌을 줄임)
  return true;}
/* 방금 넣은(고친) 일정 줄이 자리 잡는 모습 — 왼쪽에서 살짝, 옅은 주황이 가라앉음 */
function markFresh(){const id=window.__justAdded;if(!id)return;window.__justAdded=null;
  setTimeout(()=>{const el=document.querySelector('.stop[data-id="'+id+'"],.ent[data-id="'+id+'"]');if(!el)return;
    el.classList.add('fresh');el.scrollIntoView({behavior:MOTION_OFF?'auto':'smooth',block:'nearest'});
    setTimeout(()=>el.classList.remove('fresh'),1800);},0);}
/* 새로 받은 스탬프 — 전에 본 도장 목록(기기 저장)과 비교. 처음 한 번은 모두 '본 것'으로 두어 한꺼번에 찍히지 않게 */
function stampFresh(list){
  const KEY='gb_stamps_seen_'+(ME&&ME.uid||'x');let seen=null;
  try{seen=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){seen=null;}
  const got=list.filter(s=>s.got).map(s=>s.id);
  if(!Array.isArray(seen)){try{localStorage.setItem(KEY,JSON.stringify(got));}catch(e){}return [];}
  const fresh=list.filter(s=>s.got&&seen.indexOf(s.id)<0);
  if(fresh.length){try{localStorage.setItem(KEY,JSON.stringify(got));}catch(e){}}
  return fresh;}
