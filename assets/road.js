/* ============================================================================
   「길」 디자인 (2026-12-22, v12.5.0) — 홈·여행 상세를 풍경 한 장과 그 아래로 이어지는 길로 그립니다.
   · 모양은 road.css, 풍경 그림은 assets/scenes/*.svg, 어떤 그림을 고를지는 release-core.js 의 pickScene 이 정합니다.
   · 예전 모양으로 되돌리려면 backup/v12 의 v12.4.6 파일을 쓰면 됩니다.
   ============================================================================ */
'use strict';
/* 그림마다 하늘색 두 가지(위·아래). 어두운 화면 값은 dark */
const ROAD_SKY={
  'sea-winter':['#fbe0b9','#fac99a'],
  'mount-autumn':['#d3dfd8','#f5e0b8'],
  'seoul-spring':['#cdbfde','#f1c4c6'],
  'sea-summer':['#9acde4','#e6e6c4'],
  'abroad':['#bfddd6','#f8dfba'],
  'hills-spring':['#c3dfe6','#f6d7c9'],
  'hills-summer':['#97cae1','#e6e7be'],
  'hills-autumn':['#b5cad6','#f3d3b0'],
  'hills-winter':['#cbd2e2','#ecd3d3'],
  'jeju-winter':['#bfe0da','#fce5b4'],
  'jeju-summer':['#8fd3dd','#def3e4'],
  'busan-winter':['#a9cbe6','#f7dccb'],
  'busan-summer':['#74bcea','#cdebf5'],
  'south-winter':['#dfd4e6','#f8dcb0'],
  'south-summer':['#a5d2ea','#f6e8db'],
  'heritage':['#bdd8d4','#eaedda'],
  'gangneung-winter':['#b3bfea','#efe6ea'],
  'gangneung-summer':['#c3c6f2','#f3d9ea'],
  'sokcho-winter':['#8fbfe6','#e3eef2'],
  'sokcho-summer':['#ffb9a6','#ffe7bd'],
  'lake':['#9dbbdc','#efe7df'],
  'city':['#9fd0e0','#f4efcf']
};
const ROAD_SKY_DARK={
  'sea-winter':['#433131','#5a3b37'],
  'mount-autumn':['#3a3138','#584240'],
  'seoul-spring':['#382b3a','#573a44'],
  'sea-summer':['#2c2d3b','#534344'],
  'abroad':['#353138','#594241'],
  'hills-spring':['#36313b','#583f45'],
  'hills-summer':['#2b2d3a','#534442'],
  'hills-autumn':['#322d38','#573e3e'],
  'hills-winter':['#382e3a','#553e48'],
  'jeju-winter':['#22303c','#404b52'],
  'jeju-summer':['#1b3140','#375357'],
  'busan-winter':['#242a40','#524761'],
  'busan-summer':['#172a48','#314a67'],
  'south-winter':['#2a2540','#5e414a'],
  'south-summer':['#1f2d44','#514b5c'],
  'heritage':['#212e36','#47504d'],
  'gangneung-winter':['#2e2944','#5b4d5a'],
  'gangneung-summer':['#2b2a48','#5e4a63'],
  'sokcho-winter':['#2b303c','#51555d'],
  'sokcho-summer':['#3c2734','#6d4642'],
  'lake':['#2c303a','#53545c'],
  'city':['#2b3334','#51594d']
};
const DAY_ORD=['첫째 날','둘째 날','셋째 날','넷째 날','다섯째 날','여섯째 날','일곱째 날','여덟째 날','아홉째 날','열째 날'];
const dayOrd=i=>DAY_ORD[i]||(i+1)+'일째';
const dayLong=ds=>{const [,m,d]=ds.split('-').map(Number);return m+'월 '+d+'일 '+dowOf(ds)+'요일';};
const dayShort=ds=>mdLabel(ds)+'('+dowOf(ds)+')';
/* 큰 지명의 글자 폭(글자 크기의 몇 배인가) — 화면에 맞춰 줄이는 데 씁니다 */
const nameEm=s=>Math.max(1,[...s].reduce((a,c)=>a+(/[가-힣]/.test(c)?.82:c===' '?.2:/[·.,]/.test(c)?.28:.62),0)).toFixed(2);
const isDark=()=>document.documentElement.classList.contains('dark');
const jt=v=>TravelCore.jsText(v);

function sceneSrc(key,strip){return 'assets/scenes/'+key+(strip?'-strip':'')+(isDark()?'-dark':'')+'.svg'+(!strip&&innerWidth<=350?'#narrow':'');}
function sceneImg(key,strip){return `<img class="art" data-scene="${key}" ${strip?'data-strip="1"':''} src="${sceneSrc(key,strip)}" alt="" decoding="async" draggable="false">`;}
function sceneStyle(key){const c=(isDark()&&ROAD_SKY_DARK[key])||ROAD_SKY[key]||ROAD_SKY['sea-winter'];return `--sky0:${c[0]};--sky:${c[1]}`;}
/* 여행이 없을 때(첫 화면·빈 홈)는 지금 계절의 언덕과 길 */
function seasonScene(){return TravelCore.pickScene('','',new Date().toISOString().slice(0,10));}
paintStaticCovers=function(){const el=$('loginCover');if(!el||el.querySelector('img[data-scene]'))return;const key=seasonScene();el.style.backgroundImage='none';el.insertAdjacentHTML('afterbegin',sceneImg(key));el.dataset.scene=key;el.classList.add('road');el.setAttribute('style',sceneStyle(key));};
paintStaticCovers();
function tripScene(t){return TravelCore.pickScene(t.place,t.title,t.start);}
/* 한 목록에 같은 풍경이 또 나오면 보이는 자리를 달리합니다 (v12.8.0). 모양 여섯 가지는 road.css 끝에 있습니다 */
function sceneViews(list){const n={},out={};
  for(const t of list){if(t.cover&&t.cover.u)continue;const k=tripScene(t);out[t.id]=(n[k]=(n[k]||0)+1)-1;}
  return t=>out[t.id]%6?` v${out[t.id]%6}`:'';}
/* 직접 올린 사진이 없는 여행의 표지는 홈과 같은 풍경 그림 (2026-12-22 결정). 사진이 있으면 그 사진 그대로 */
const photoCover=coverArt;
coverArt=function(t,opt){
  if(!t||(t.cover&&t.cover.u&&!(opt&&opt.scenic)))return photoCover(t,opt);
  const key=tripScene(t),c=(isDark()&&ROAD_SKY_DARK[key])||ROAD_SKY[key];
  return `url('${sceneSrc(key).split('#')[0]}'), linear-gradient(${c[0]},${c[1]})`;
};
/* 홈·상세는 자기 머리(하늘)가 있어 공통 제목줄을 감추고, 휴대폰 위쪽 막대 색도 하늘에 맞춥니다 */
function roadFrame(){
  const phone=document.querySelector('.phone'), id=phone.dataset.screen, box=$(id), sky=box&&box.querySelector(':scope > .road[data-scene]');
  phone.classList.toggle('bare',!!sky||!!(box&&box.querySelector(':scope > .skel.home')));
  const m=document.querySelector('meta[name=theme-color]');
  if(m)m.setAttribute('content',sky?getComputedStyle(sky).getPropertyValue('--sky0').trim():getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
  const add=$('navAddText'), inTrip=id==='detail';
  if(add)add.textContent=inTrip?'일정 추가':'새 여행';
}
function navAdd(){if(document.querySelector('.phone').dataset.screen==='detail'&&trip(curTrip))openAddChoice(curDay);else openCreateTrip();}
const roadShow=show;
show=function(id,options){roadShow(id,options);roadFrame();};
const roadTheme=window.applyTheme;
window.applyTheme=function(t,save){roadTheme(t,save);
  document.querySelectorAll('[style*="assets/scenes/"]').forEach(x=>{x.style.backgroundImage=x.style.backgroundImage.replace(/(-dark)?\.svg/,isDark()?'-dark.svg':'.svg');});
  document.querySelectorAll('img[data-scene]').forEach(im=>{im.src=sceneSrc(im.dataset.scene,im.dataset.strip);});
  document.querySelectorAll('.road[data-scene]').forEach(x=>{x.setAttribute('style',sceneStyle(x.dataset.scene));});roadFrame();};

/* ── 길 위의 한 줄 ── */
function stopIcon(i){return i.cat==='transport'?({train:'i-train',plane:'i-plane',bus:'i-bus',ship:'i-ship',car:'i-car',route:'i-route'})[i.way||(TravelCore.rideOf(i)||{}).kind||TravelCore.transportKind(i.title,i.sub,i.place)]:(CAT[i.cat]||CAT.plan).icon;}
/* 타고 가는 일정은 접었을 때만 도착 시각을 적습니다. 펼치면 두 곳을 잇는 판에 모두 나옵니다 */
function stopSub(i){const r=TravelCore.rideOf(i);
  if(r){const s=[r.arr?r.arr+' 도착':'',r.rest].filter(Boolean).join(', ');return s?`<span class="pl shut">${esc(s)}</span>`:'';}
  return (i.place&&i.place!==i.title)||i.sub?`<span class="pl">${esc([i.place===i.title?'':i.place,i.sub].filter(Boolean).join(', '))}</span>`:'';}
function stopHead(i,st){return `<span class="tm"><b>${esc(i.time)}</b>${st==='next'?'<em>다음 일정</em>':(i.tour?'투어':esc((CAT[i.cat]||CAT.plan).name))}${st==='past'?'<span class="was">지남</span>':''}</span><span class="nm">${esc(i.title)}</span>${stopSub(i)}`;}
const CHEV=svg('i-down','ic chev');
function msgStop(icon,name,text,btn){return `<div class="stop msg"><span class="mk">${svg(icon)}</span><div class="rh"><span class="nm">${name}</span><span class="pl">${text}</span></div>${btn||''}</div>`;}
function txtBtn(icon,label,action){return `<button class="txt" onclick="${action}">${icon?svg(icon):''}${label}</button>`;}
function skyBrand(){return `<div class="brand"><span>여행가보젠</span><button class="ib" aria-label="내 계정" onclick="openAccount()">${svg('i-users')}</button></div>`;}

/* ── 홈 ── */
renderToday=function(){
  const box=$('today');
  if(!TRIPS_READY&&!TRIPS.length){box.innerHTML=loadingCard('','home');roadFrame();return;}
  const active=sortTrips(TRIPS.filter(t=>t.status!=='done'&&ddayOf(t)!=='종료'));
  if(!active.length){renderEmptyHome();return;}
  const t=active[0];curTrip=t.id;
  const next=nextItem(t), sum=tripSummary(t), days=t.days||[], count=sum.total, id=jt(t.id);
  const onTrip=sum.state==='now', dayNo=onTrip?Math.max(1,Math.round((new Date(new Date().toDateString())-dObj(t.start))/86400000)+1):0, lastDay=onTrip&&dayNo>=days.length;
  const ahead=onTrip&&next?Math.max(0,next.dayIdx-(dayNo-1)):0;   /* 오늘 일정이 끝나면 다음 일정은 내일 것 — 날짜를 함께 보여 줍니다 */
  const orb=onTrip?(dayNo===1?'D-DAY':dayNo+'일째'):sum.dday;
  let list='', when='';
  if(next){
    const d=days[next.dayIdx], its=(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)), from=its.findIndex(x=>x._id===next.item._id);
    when=dayShort(d.date);
    list=its.slice(from,from+3).map((x,k)=>`<div class="stop ${k?'':'next'}"><span class="mk">${svg(stopIcon(x))}</span><button class="rh" onclick="openTripDay('${id}',${next.dayIdx})">${stopHead(x,k?'':'next')}</button></div>`).join('');
  }else if(onTrip&&count)list=lastDay
    ?msgStop('i-camera','다녀온 곳을 추억으로 남겨 볼까요?','여행의 마지막 밤이에요. 사진을 올리면 여행책이 만들어져요.',txtBtn('','여행 보기',`openTrip('${id}')`))
    :msgStop('i-plus','내일 일정은 아직 비어 있어요','오늘 일정은 모두 마쳤어요. 내일 갈 곳을 지금 적어 두면 아침이 편해요.',txtBtn('i-plus','내일 일정 추가',`openTripDay('${id}',${Math.min(dayNo,days.length-1)});openAddChoice(${Math.min(dayNo,days.length-1)})`));
  else if(count)list=msgStop('i-cal','일정이 모두 지났어요','여행 정보 고치기에서 기간을 바꿀 수 있어요.',txtBtn('','여행 보기',`openTrip('${id}')`));
  else list=msgStop('i-plus','첫 일정을 담아볼까요?','예약 문자부터 가고 싶은 장소까지 차근차근 모아보세요.',txtBtn('i-plus','첫 일정 추가',`openTrip('${id}');openAddChoice(0)`));
  const cnt=k=>sum.cnt[k]||0, pack=t.pack||[], ready=['transport','stay','ticket'].map(k=>CAT[k].name+' '+cnt(k)).concat('준비물 '+(pack.length?pack.filter(p=>p.done).length+'/'+pack.length:'0')).join(', ');
  const key=tripScene(t), others=active.slice(1,3);
  box.innerHTML=`<div class="road home" data-scene="${key}" style="${sceneStyle(key)}">
    <section class="post" aria-label="다가오는 여행">${sceneImg(key)}<div class="in">${skyBrand()}<div class="t"><h2 class="big" style="--em:${nameEm(t.place||t.title)}">${esc(t.place||t.title)}</h2><p class="ttl">${esc(t.title)}</p><div class="facts"><span>${dayShort(t.start)}–${dayShort(t.end)}</span><span>${esc(t.groupType||'함께')} ${memberCount(t)}명</span><span>일정 ${count}개</span></div></div></div><b class="dday">${orb}</b><button class="gobtn" onclick="openTrip('${id}')">우리 일정 보기</button></section>
    <div class="list"><section class="rail"><div class="hd"><h3 class="h22">${!onTrip?'다가오는 일정':!ahead?'오늘은 어디로 갈까요?':ahead===1?'내일은 어디로 갈까요?':'다음 일정이에요'}</h3><span>${onTrip&&!ahead?`여행 ${dayNo}일째${lastDay?', 마지막 날':''}`:when}</span></div>${list}
      <div class="stop"><span class="mk">${svg('i-check')}</span><button class="rh" onclick="openTrip('${id}')"><span class="nm">여행 준비 한눈에</span><span class="pl">${ready}</span></button></div></section>
    <div class="todo">${txtBtn('i-share','함께할 사람 초대','openShare()')}${txtBtn('i-spark','AI로 일정 짜기','openPlanWizard()')}</div>
    ${others.length?`<section class="later"><div class="hd"><h3 class="h22">다음 여행도 기다려요</h3>${txtBtn('','모두 보기',"switchTab('trips')")}</div>${others.map(x=>`<div class="stop"><span class="mk">${svg('i-suitcase')}</span><button class="rh" onclick="openTrip('${jt(x.id)}')"><span class="tm"><b>${ddayOf(x)}</b>${dayShort(x.start)}–${dayShort(x.end)}</span><span class="nm">${esc(x.title)}</span><span class="pl">${esc(x.place||'')}</span></button></div>`).join('')}</section>`:''}
    <p class="share">변경 내용이 함께 공유돼요</p></div></div>`;
  roadFrame();afterRender();
};

/* ── 빈 홈 — 같은 풍경과 길로, 첫 여행까지의 세 걸음을 보여 줍니다 ── */
renderEmptyHome=function(){
  const done=doneTrips(), key=seasonScene();
  const steps=[['i-cal','여행지와 날짜 고르기','딱 두 가지만 고르면 돼요'],['i-pin','대표 명소로 채우기','관광공사 자료에서 골라 넣어요'],['i-users','동행 초대','링크 하나로 함께 고쳐요']];
  const head=done.length?'다음 여행은 어디로?':'어디로 떠날까요?';
  $('today').innerHTML=`<div class="road home empty-road" data-scene="${key}" style="${sceneStyle(key)}">
    <section class="post" aria-label="첫 화면">${sceneImg(key)}<div class="in">${skyBrand()}<div class="t"><h2 class="big" style="--em:${nameEm(head)}">${head}</h2><p class="ttl">${done.length?`${esc(ME.name)}님, 다녀온 여행 ${done.length}개는 추억에서 다시 볼 수 있어요.`:`${esc(ME.name)}님, 환영합니다. 어디로 언제 가는지만 고르면 함께 보는 일정이 생겨요.`}</p></div></div><button class="gobtn" onclick="openCreateTrip()">${done.length?'새 여행 만들기':'첫 여행 만들기'}</button></section>
    <div class="list"><section class="rail" aria-label="여행 만들기 3단계"><div class="hd"><h3 class="h22">세 걸음이면 끝나요</h3></div>${steps.map((s,i)=>`<div class="stop ${i?'':'next'}"><span class="mk">${svg(s[0])}</span><div class="rh"><span class="nm">${s[1]}</span><span class="pl">${s[2]}</span></div></div>`).join('')}</section>
    <div class="todo">${done.length?txtBtn('i-copy','지난 여행 복제하기','openClone()'):''}${txtBtn('i-key','초대 링크로 참여하기','joinPrompt()')}</div></div></div>`;
  roadFrame();
};

/* ── 여행 상세 ── */
let roadDayN=0;
/* 날짜 하나를 고르면 일정마다 지도가 바로 보이도록 펼쳐 둡니다(v12.4.6 까지와 같게). [전체]는 접힌 목록 */
const rowOpen=(id,di)=>openRows[id]===undefined?(!viewAll||!!openDays[di]):!!openRows[id];
expandAllDays=function(on){
  openRows={};openDays={};
  (trip(curTrip).days||[]).forEach((d,i)=>{openDays[i]=on;(d.items||[]).forEach(x=>{openRows[x._id]=on;});});
  renderDetail();
};
/* 접고 편 기억은 보고 있는 화면에서만 — [전체]에서 접은 것이 날짜 화면의 지도를 숨기지 않게 */
selDay=function(i){viewAll=false;curDay=i;openRows={};openDays={};renderDetail();};
selAll=function(){viewAll=true;openRows={};openDays={};renderDetail();};
function legHTML(a,b,ds){
  if(!b)return '';
  const from=endPlaceOf(a),to=startPlaceOf(b); if(!from||!to||from===to)return '';
  const gap=Math.round((dObj(ds,b.time)-dObj(ds,TravelCore.itemEnd(a)))/60000);
  return `<div class="leg hidden" data-from="${esc(from)}" data-to="${esc(to)}" data-name="${esc(b.title||'')}" data-gap="${gap}"></div>`;
}
function gapHTML(a,b,ds){
  if(!b)return '';const gap=Math.round((dObj(ds,b.time)-dObj(ds,TravelCore.itemEnd(a)))/60000);
  return gap>=GAP_MIN&&dObj(ds,b.time)>new Date()?`<div class="gapline"><span>${gapText(gap)} 비어 있어요</span>${txtBtn('i-spark','추천받기',`openGapSuggest('${jt(a._id)}')`)}</div>`:'';
}
function stopRow(i,di,ds,nextId,after,over){
  const st=itemState(ds,i,nextId), open=rowOpen(i._id,di);
  return `<div class="stop ${st==='past'&&over?'':st} ${open?'open':''}" data-id="${i._id}" data-day="${di}"><span class="mk">${svg(stopIcon(i))}</span><button class="rh" onclick="toggleRow('${jt(i._id)}')" aria-expanded="${open}">${stopHead(i,st==='past'&&over?'':st)}${CHEV}</button>${(PENDING_ADD.get(i._id)||{}).failed?'<p class="unsv">아직 저장 안 됨</p>':''}<div class="unfold"><div>${open?itemExtra(i)+after:''}</div></div></div>`;
}
/* 펼치고 접기 — 화면을 통째로 다시 그리지 않고 그 줄만 움직입니다 */
toggleRow=function(id){
  const row=document.querySelector('#detail .stop[data-id="'+id+'"]'), f=itemById(id); if(!row||!f)return;
  const open=!row.classList.contains('open'), box=row.querySelector('.unfold>div');
  openRows[id]=open;
  if(open){const t=trip(curTrip), di=+row.dataset.day, its=(t.days[di].items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)), k=its.findIndex(x=>x._id===id);
    box.innerHTML=itemExtra(its[k])+(viewAll?legHTML(its[k],its[k+1],t.days[di].date)+(curFilter==='all'?gapHTML(its[k],its[k+1],t.days[di].date):''):'');afterRender();void box.offsetHeight;}
  row.classList.toggle('open',open);row.querySelector('.rh').setAttribute('aria-expanded',open);
};
function dayWay(t){
  const cells=[{n:-1,label:'전체 '+t.days.length+'일',a:'전체',b:t.days.length+'일'}].concat(t.days.map((d,i)=>{
    const [,m,dd]=d.date.split('-').map(Number), same=i&&+t.days[i-1].date.split('-')[1]===m;
    return {n:i,label:dayLong(d.date),a:same?String(dd):m+'/'+dd,b:dowOf(d.date),one:mdLabel(d.date)+' '+dowOf(d.date)};}));
  const many=t.days.length>4, per=cells.length>7?Math.ceil(cells.length/Math.ceil(cells.length/7)):cells.length, sel=viewAll?0:curDay+1;
  let out='';
  for(let r=0;r<cells.length;r+=per){const part=cells.slice(r,r+per), here=sel>=r&&sel<r+per;
    out+=`<div class="way" style="--c:${per};--n:${here?Math.min(per-1,Math.max(0,roadDayN-r)):0}" ${here?`data-to="${sel-r}"`:''}>${part.map(c=>`<button class="${c.n+1===sel?'on':''}" aria-pressed="${c.n+1===sel}" aria-label="${c.label}" onclick="${c.n<0?'selAll()':`selDay(${c.n})`}"><i></i>${many?`<b>${c.a}</b>${c.b}`:c.n<0?'전체':c.one}</button>`).join('')}${here?'<span class="pinm" aria-hidden="true"><svg viewBox="0 0 29 40"><use href="#i-roadpin"/></svg></span>':''}</div>`;}
  return `<div class="days ${many?'many':''} ${cells.length>per?'fold':'stick'}" role="group" aria-label="날짜 고르기">${out}</div>`;
}
function filterLine(t){
  const c=catCounts(t,viewAll,curDay), have=CAT_ORDER.filter(k=>c[k]), total=have.reduce((a,k)=>a+c[k],0);
  if(have.length<2&&curFilter==='all')return '';
  let shown=have.slice(0,4);
  if(curFilter!=='all'&&!shown.includes(curFilter))shown=shown.slice(0,3).concat(curFilter);
  const b=(k,name,n)=>`<button class="${k===curFilter?'on':''}" aria-pressed="${k===curFilter}" onclick="selFilter('${k}')">${name} ${n}</button>`;
  return `<div class="flt" role="group" aria-label="분류로 골라 보기">${b('all','전체',total)}${shown.map(k=>b(k,CAT[k].name,c[k]||0)).join('')}${have.length>shown.length?'<button onclick="openFilterSheet()">더 보기</button>':''}</div>`;
}
function daySection(t,di,nextId,tools,over){
  const d=t.days[di], all=(d.items||[]).slice().sort((a,b)=>a.time.localeCompare(b.time)), its=curFilter==='all'?all:all.filter(x=>x.cat===curFilter);
  const add=`<div class="todo">${txtBtn('i-plus',dayOrd(di)+'에 일정 추가',`openAddChoice(${di})`)}</div>`;
  const hd=`<div class="hd"><h3 class="h22">${dayLong(d.date)}<span>${dayOrd(di)}</span></h3>${tools}</div>`;
  if(!its.length)return `<section class="dayb"><div class="rail">${hd}<p class="none">${curFilter==='all'?'아직 비어 있어요.':`${CAT[curFilter].name} 일정이 없어요.${all.length?` 다른 분류로 ${all.length}건이 있어요.`:''}`}</p></div>${add}</section>`;
  const rows=its.map((x,k)=>{const nx=its[k+1], way=curFilter==='all'?legHTML(x,nx,d.date)+gapHTML(x,nx,d.date):'';
    return stopRow(x,di,d.date,nextId,viewAll?way:'',over)+(viewAll?'':way);}).join('');
  return `<section class="dayb"><div class="rail">${hd}${rows}</div>${add}</section>`;
}
function voteSection(t){
  const props=t.proposals||[], alone=memberCount(t)<=1, mx=Math.max(0,...props.map(p=>(p.votes||[]).length));
  const rows=props.map((p,k)=>{const v=(p.votes||[]).length, mine=(p.votes||[]).includes(ME.uid);
    return `<div class="line"><div><b>${esc(p.name)}</b><span>${[esc(p.place||''),v+'표'+(mx>0&&v===mx?', 가장 많아요':'')].filter(Boolean).join(', ')}</span></div><button class="txt ${mine?'on':''}" aria-pressed="${mine}" onclick="vote(${k})">${svg(mine?'i-check':'i-vote')}${mine?'투표함':'투표'}</button><button class="ib" aria-label="${esc(p.name)} 후보 삭제" onclick="askDelProp(${k})">${svg('i-trash')}</button></div>`;}).join('');
  return `<section class="block"><h3 class="h22">${alone?'고민 중인 곳':'함께 정할 후보'}</h3>${rows||`<p>${alone?'갈지 말지 고민되는 곳을 적어 두고 천천히 정해 보세요.':'가고 싶은 후보를 올려 투표로 정해 보세요.'}</p>`}${txtBtn('i-plus',alone?'고민되는 곳 적어두기':'후보 장소 제안하기','openPropose()')}</section>`;
}
function packSection(t){
  if(!(t.pack||[]).length||!(curFilter==='all'||curFilter==='pack'))return '';
  return `<section class="block"><h3 class="h22">준비물 <span>${t.pack.filter(p=>p.done).length}/${t.pack.length}</span></h3>${t.pack.map((p,k)=>`<div class="pk ${p.done?'on':''}" data-pk="${k}" onclick="togglePack(${k})" role="checkbox" aria-checked="${!!p.done}" tabindex="0"><svg class="box" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.4l3.3 3.3L17.2 9"/></svg><div><b>${esc(p.title)}</b>${p.sub?`<span>${esc(p.sub)}</span>`:''}</div></div>`).join('')}</section>`;
}
function reportSection(t){
  if(!t.hasStudent)return '';
  const before=ddayOf(t)!=='종료';
  return `<section class="block"><h3 class="h22">${before?'체험학습 신청서':'체험학습 보고서'}</h3><p>${before?'가기 전에 내는 서류예요. 학교가 정한 기한을 확인해 주세요. 날짜와 장소는 채워 두었고, 학습 목표와 계획은 일정을 보고 만들어 드려요.':'다녀온 뒤 학교가 정한 기한 안에 내 주세요. 방문한 곳을 고르면 초안을 만들어 드려요.'}</p>${before?txtBtn('i-file','신청서 만들기','openApply()'):txtBtn('i-file','보고서 만들 곳 고르기','openReportPicker()')}</section>`;
}
renderDetail=function(){
  const t=trip(curTrip), box=$('detail');if(!t)return;
  if(curDay>=(t.days||[]).length)curDay=0;
  const key=tripScene(t), mine=t.owner===ME.uid, days=t.days||[], nx=nextItem(t), nextId=nx?nx.item._id:null, dd=ddayOf(t), over=dd==='종료';
  const facts=`<span>${esc(t.place)}</span><span>${mdLabel(t.start)}–${mdLabel(t.end)}</span><span>${over?'다녀온 여행':dd==='여행중'?'여행 중':dd}</span>`;
  const head=`<div class="dn"><button class="ib" aria-label="뒤로 가기" onclick="goBack()">${svg('i-left')}</button><button class="ib" aria-label="여행 메뉴" onclick="openTripMenu()">${svg('i-more')}</button></div><div class="head"><div class="sky">
      <div class="t"><h2>${esc(t.title)}</h2>${mine?`<button class="facts" aria-label="여행 정보 고치기: ${esc(t.place)}, ${mdLabel(t.start)}부터 ${mdLabel(t.end)}까지" onclick="openEditTrip()">${facts}${svg('i-edit')}</button>`:`<div class="facts">${facts}</div>`}</div>
      <div class="ppl"><button class="txt" onclick="openMembers()">${esc(t.groupType||'함께')} ${memberCount(t)}명${svg('i-right')}</button>${txtBtn('i-share','초대','openShare()')}${over?'':txtBtn('i-spark','AI로 짜기','openPlanWizard()')}</div></div></div>`;
  let body;
  if(!days.length)body='<div class="block"><p>이 여행엔 날짜가 없어요. 여행 정보 고치기에서 기간을 정해 주세요.</p></div>';
  else{
    const show=viewAll?days.map((_,i)=>i):[curDay];
    const list=curFilter==='all'||!viewAll?show:show.filter(i=>(days[i].items||[]).some(x=>x.cat===curFilter));
    const has=list.find(i=>(days[i].items||[]).some(x=>curFilter==='all'||x.cat===curFilter));
    const open=list.some(i=>(days[i].items||[]).some(x=>rowOpen(x._id,i)));
    body=list.map(i=>daySection(t,i,nextId,i===has?txtBtn('',open?'모두 접기':'모두 펼치기',`expandAllDays(${!open})`):'',over)).join('')
      ||`<div class="block"><p>${CAT[curFilter].name} 일정이 없어요.</p>${txtBtn('','전체 보기',"selFilter('all')")}</div>`;
  }
  box.innerHTML=`<div class="road detail" data-scene="${key}" style="${sceneStyle(key)}"><div class="side">${sceneImg(key).replace('class="art"','class="art wide" loading="lazy"')}${head}${days.length?dayWay(t):''}<div class="land">${days.length?filterLine(t):''}<div class="hill">${sceneImg(key,true)}</div></div></div><div class="list">${body}${curFilter==='all'?voteSection(t):''}${packSection(t)}${reportSection(t)}<p class="share">변경 내용이 함께 공유돼요</p></div></div>`;
  /* 핀은 앞서 있던 날짜에서 고른 날짜로 걸어갑니다 */
  const way=box.querySelector('.way[data-to]');
  if(way){void way.offsetWidth;way.style.setProperty('--n',way.dataset.to);roadDayN=viewAll?0:curDay+1;}
  roadFrame();afterRender();
};

/* ── 내 여행 — 앞으로 갈 여행이 길 위에 순서대로 놓입니다. 표지는 사진 그대로 ── */
renderTrips=function(){
  const box=$('trips');
  if(!TRIPS_READY&&!TRIPS.length){box.innerHTML=loadingCard('','trips');return;}
  const act=sortTrips(TRIPS.filter(t=>t.status!=='done'&&ddayOf(t)!=='종료'));
  const view=sceneViews(act);
  const rows=act.map((t,k)=>`<div class="stop trip ${k?'':'next'}"><span class="mk">${svg('i-suitcase')}</span><button class="rh" onclick="openTrip('${jt(t.id)}')"><span class="tm"><b>${ddayOf(t)==='여행중'?'여행 중':ddayOf(t)}</b>${dayShort(t.start)}–${dayShort(t.end)}</span><span class="nm">${esc(t.title)}</span><span class="pl">${esc(t.place)}</span><span class="photo${view(t)}" style="background-image:${coverArt(t)}"></span></button><button class="who" aria-label="${esc(t.title)} 함께 가는 사람 보기" onclick="curTrip='${jt(t.id)}';openMembers()">${avatarRow(t,4)}<span>${esc(t.groupType||'함께')} ${memberCount(t)}명</span></button></div>`).join('');
  box.innerHTML=`<div class="road">${verifyBar()}<div class="rail">${rows||msgStop('i-plus','예정된 여행이 없어요','여행지와 날짜만 고르면 함께 보는 일정이 생겨요.',txtBtn('i-plus','새 여행 만들기','openCreateTrip()'))}</div>
    <div class="todo">${txtBtn('i-camera','지난 여행 보기',"switchTab('history')")}${txtBtn('i-key','초대 링크로 참여하기','joinPrompt()')}</div></div>`;
  afterRender();
};

/* ── 추억 — 가장 최근 여행책이 맨 위, 지난 책은 아래 책꽂이에 (v12.6.0) ──
   사진 올리기는 맨 위 책의 것만 다루고, 다른 여행의 사진은 그 여행책 마지막 장에서 올립니다. */
let shelfAll=false;
const SHELF_FIRST=6;
/* "2026년 12월 2일–4일" · 달이나 해가 바뀌면 바뀐 것만 더 적습니다 */
function bookDate(t){const [y,m,d]=t.start.split('-').map(Number),[Y,M,D]=t.end.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일`+(t.start===t.end?'':'–'+(Y!==y?Y+'년 ':'')+(Y!==y||M!==m?M+'월 ':'')+D+'일');}
const bookMonth=t=>`${+t.start.slice(0,4)}년 ${+t.start.slice(5,7)}월`;
function bookCover(o){return `<button class="bk ${o.photo?'pic':''}" style="background-image:${o.art}" onclick="${o.action}"><span class="t"><span class="d">${o.date}</span><span class="n">${o.name}</span><span class="s">${o.sub}</span></span><span class="go">${o.btn}</span></button>`;}
const tripBook=(t,btn,action)=>bookCover({photo:!!(t.cover&&t.cover.u),art:coverArt(t),date:bookDate(t),name:esc(t.place||t.title),sub:t.place?esc(t.title):'',btn,action});
function shelfHTML(rest,view){
  const one=t=>`<button onclick="openAlbum('${jt(t.id)}')"><span class="bk sm ${t.cover&&t.cover.u?'pic':''}${view(t)}" style="background-image:${coverArt(t)}"></span><span class="cap"><b>${esc(t.title)}</b><em>${bookMonth(t)}</em></span></button>`;
  if(rest.length===1)return `<div class="shelf one">${one(rest[0])}</div>`;
  if(!shelfAll||rest.length<=SHELF_FIRST)return `<div class="shelf">${rest.slice(0,SHELF_FIRST).map(one).join('')}</div>${rest.length>SHELF_FIRST?txtBtn('',`${rest.length-SHELF_FIRST}권 더 보기`,'shelfAll=true;renderHistory()'):''}`;
  const years=[...new Set(rest.map(t=>t.start.slice(0,4)))];
  return years.map(y=>`<h4>${y}년</h4><div class="shelf">${rest.filter(t=>t.start.slice(0,4)===y).map(one).join('')}</div>`).join('')+'<p class="fin">다녀온 여행은 여기까지예요</p>';
}
function stampSection(done,max){
  const list=earnedStamps(), got=list.filter(s=>s.got), fresh=stampFresh(list);
  if(fresh.length)stampJust=fresh.map(s=>s.id);
  const spots=done.reduce((a,t)=>a+(t.days||[]).reduce((b,d)=>b+(d.items||[]).filter(i=>i.cat==='plan'||i.cat==='ticket').length,0),0);
  const late=got.slice().sort((a,b)=>(stampJust.includes(b.id)-stampJust.includes(a.id))||((b.when||{}).start||'').localeCompare((a.when||{}).start||'')).slice(0,max);
  const news=got.filter(s=>stampJust.includes(s.id));
  return `<section class="sec stamps"><div class="hd"><h3>여행 스탬프</h3>${txtBtn('','모두 보기','openAllStamps()')}</div>
    <p>여행 ${done.length}번${spots?`, ${spots}곳`:''}을 다녀와 ${got.length?`${got.length}개를 모았어요.`:'첫 스탬프를 기다리고 있어요.'}</p>
    ${late.length?`<div class="st">${late.map(s=>`<button style="--sink:${STAMP_INK[s.ink]||STAMP_INK.ink};--rot:0deg" onclick="openStamp('${s.id}')"><i class="${fresh.includes(s)?'hit':''}">${svg(s.icon)}</i>${esc(s.name)}</button>`).join('')}</div>`:''}
    ${news.length?`<p class="news">${news.length===1?`‘${esc(news[0].name)}’ 스탬프를 받았어요`:`새 스탬프 ${news.length}개를 받았어요`}</p>`:''}</section>`;
}
let stampJust=[];
function photoSection(t){
  const ph=photoList(t), inItems=allItemPhotos(t).length;
  return `<section class="sec photos"><div class="hd"><h3>사진</h3><label class="txt" for="memFile">${svg('i-plus')}사진 올리기</label></div>
    <input type="file" id="memFile" accept="image/*" multiple hidden onchange="addMemPhotos(event)">
    <p>한 사람이 ${PHOTO_PER_PERSON}장까지, 함께 간 사람에게도 보여요.${inItems?` 일정에 붙인 사진 ${inItems}장은 여행책에 있어요.`:''}</p>
    ${ph.length?`<div class="ph">${ph.map((p,i)=>`<button aria-label="사진 ${i+1} 크게 보기${photoWho(p)?', '+esc(photoWho(p)):''}" style="background-image:url('${photoThumb(p)}')" onclick="openPhotoView(${i})"></button>`).join('')}</div>`:''}
    ${memStorage(t)}</section>`;
}
renderHistory=function(){
  const box=$('history');
  if(!TRIPS_READY&&!TRIPS.length){box.innerHTML=loadingCard('','history');return;}
  const done=doneTrips();
  if(!done.length){
    const t=sortTrips(TRIPS.filter(x=>ddayOf(x)!=='종료'))[0], key=seasonScene(), c=(isDark()&&ROAD_SKY_DARK[key])||ROAD_SKY[key];
    const book=t?tripBook(t,'일정 보기',`openTrip('${jt(t.id)}')`)
      :bookCover({art:`url('${sceneSrc(key).split('#')[0]}'), linear-gradient(${c[0]},${c[1]})`,date:'아직 비어 있어요',name:'첫 여행책',sub:'다녀온 여행이 한 권씩 꽂혀요',btn:'첫 여행 만들기',action:'openCreateTrip()'});
    box.innerHTML=`<div class="road mb solo"><div class="l">${book}</div><div class="r"><section class="sec"><h3>${t?'다녀오면 첫 여행책이 돼요':'다녀오면 여행책이 돼요'}</h3><p>일정과 사진이 날짜별로 한 장씩 담겨요.</p></section></div></div>`;
    return;
  }
  const top=done[0], rest=done.slice(1); memTripId=top.id;
  box.innerHTML=`<div class="road mb ${rest.length?'':'solo'}"><div class="l">${tripBook(top,'여행책 펼치기',`openAlbum('${jt(top.id)}')`)}${rest.length?photoSection(top):''}</div>
    <div class="r">${rest.length?`<section class="sec"><div class="hd"><h3>지난 여행책</h3></div>${shelfHTML(rest,sceneViews([top,...rest]))}</section>`:photoSection(top)}${stampSection(done,rest.length?4:8)}
    <div class="two">${txtBtn('i-copy','지난 여행 복제하기','openClone()')}${txtBtn('i-compass','다녀온 곳 추천하기','openRecCompose()')}</div></div></div>`;
  watchTripPhotos(top.id);
};
