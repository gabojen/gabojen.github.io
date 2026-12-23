/* 로그인 편의 1단계 (v12.11.0) — 로그인이 덜 풀리게, 풀려도 메일 없이 돌아올 수 있게.
   안내는 한 화면에 하나만: 오류 → 카카오톡 안 → 마지막 이메일 → 홈 화면 앱 → Face ID */
'use strict';
const UA=navigator.userAgent, IS_ANDROID=/Android/.test(UA), IN_KAKAO=/KAKAOTALK/i.test(UA);
const IS_SAFARI=IS_IOS&&/Safari\//.test(UA)&&!/CriOS|FxiOS|EdgiOS|KAKAOTALK|NAVER|Instagram|FBA[NV]|Line\//i.test(UA);
const OUT_APP=IS_ANDROID?'Chrome':'Safari';
const devGet=k=>{try{return localStorage.getItem(k)||'';}catch(e){return '';}}, devSet=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k);}catch(e){}};
const LAST_MAIL='gbj_last_mail', HOME_TIP='gbj_home_tip';

/* ── 로그인 화면의 안내 한 줄 ── */
const KT={stay:false,state:''};
function paintLoginHint(){
  const box=$('loginHint'); if(!box)return;
  const login=authTab==='login', mail=devGet(LAST_MAIL), face='암호를 저장해 두셨다면 <b>이메일 칸을 눌러 보세요.</b>';
  let h='';
  if(IN_KAKAO&&!KT.stay){
    h=KT.state==='done'?`<p>${OUT_APP}에서 열었어요. <b>이 창은 닫아도 돼요.</b></p>`
     :KT.state==='fail'?`<p><b>안 열렸나요?</b><br>주소를 복사해서 ${OUT_APP} 주소 칸에 붙여 넣어 주세요.</p>`
     :`<p>지금은 <b>카카오톡 안</b>이에요.<br>${OUT_APP}로 열면 다음에도 로그인이 이어져요.</p>`;
    h+=`<div class="lh-b">${KT.state==='fail'?'<button type="button" class="btn ghost" onclick="copyHere()">주소 복사</button>':KT.state==='done'?'':`<button type="button" class="btn ghost" onclick="openOutside()">${OUT_APP}로 열기</button>`}<button type="button" class="lnk" onclick="KT.stay=true;paintLoginHint()">여기서 계속하기</button></div>`;
  }else if(login&&mail){
    h=`<p><b class="lh-m">${esc(maskEmail(mail)).replace('@','<wbr>@')}</b> 으로 로그인했었어요</p><div class="lh-b"><button type="button" class="btn ghost" onclick="useLastMail()">이 이메일 쓰기</button><button type="button" class="lnk" onclick="forgetLastMail()">지우기</button></div>`;
  }else if(login&&isStandaloneApp())h=`<label for="aEmail">처음 한 번만 로그인하면 돼요.${IS_IOS?'<br>'+face:''}</label>`;
  else if(login&&IS_IOS)h=`<label for="aEmail">${face}<br>Face ID나 지문으로 바로 로그인돼요.</label>`;
  box.innerHTML=h; box.hidden=!h;
}
function useLastMail(){$('aEmail').value=devGet(LAST_MAIL);$('aPw').focus();}
function forgetLastMail(){devSet(LAST_MAIL,'');paintLoginHint();toast('이 기기에서 지웠어요');}

/* ── 카카오톡 안에서 열었을 때 ── 초대 주소(#invite=)까지 그대로 넘깁니다 */
function openOutside(){
  KT.state='';let left=false;
  const seen=()=>{if(document.hidden)left=true;else if(left){document.removeEventListener('visibilitychange',seen);KT.state='done';paintLoginHint();}};
  document.addEventListener('visibilitychange',seen);
  setTimeout(()=>{if(!left&&!document.hidden){document.removeEventListener('visibilitychange',seen);KT.state='fail';paintLoginHint();}},2000);
  location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href);
}
async function copyHere(){toast(await copyText(location.href)?'복사했어요':'복사하지 못했어요. 다시 눌러 주세요.');}

/* ── 홈 화면에 추가 ── 아이폰 Safari 는 7일 동안 안 들르면 로그인이 지워지지만 홈 화면 앱은 이어집니다 */
let installAsk=null;
window.addEventListener('beforeinstallprompt',e=>{installAsk=e;});
const canAddHome=()=>!isStandaloneApp()&&!IN_KAKAO&&(IS_SAFARI||IS_ANDROID);
function homeTip(){
  if(!IS_SAFARI||!canAddHome()||devGet(HOME_TIP))return '';
  return `<div class="hometip" id="homeTip"><p>홈 화면에 두면 로그인이 잘 안 풀려요.</p><div>${txtBtn('','방법 보기','openAddHome()')}${txtBtn('','괜찮아요','closeHomeTip()')}</div></div>`;
}
function closeHomeTip(){devSet(HOME_TIP,'1');$('homeTip')?.remove();}
const STEP_ICON={
  menu:'<path d="M4 7h16M4 12h16M4 17h10"/>',
  share:'<path d="M12 15V3m0 0L8 7m4-4l4 4M7 11H5v10h14V11h-2"/>',
  plus:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7"/>'};
async function openAddHome(){
  if(installAsk){const ask=installAsk;installAsk=null;try{closeOv();await ask.prompt();return;}catch(e){}}
  const steps=IS_ANDROID?[['menu','Chrome 오른쪽 위 <b>메뉴</b>를 눌러요'],['plus','<b>홈 화면에 추가</b>를 눌러요'],['check','<b>추가</b>나 <b>설치</b>를 누르면 끝이에요']]
    :[['share','주소 칸 왼쪽 메뉴에서 <b>공유</b>를 눌러요','화면 아래에 공유 버튼이 바로 보이면 그것을 눌러요'],['plus','<b>홈 화면에 추가</b>를 눌러요','안 보이면 더 보기를 먼저 눌러요'],['check','오른쪽 위 <b>추가</b>를 누르면 끝이에요']];
  openSheet(`<div class="grab"></div><h3>홈 화면에 추가하기</h3><ol class="lh-steps">${steps.map(([i,t,s])=>`<li><svg viewBox="0 0 24 24" aria-hidden="true">${STEP_ICON[i]}</svg><div><p>${t}</p>${s?`<small>${s}</small>`:''}</div></li>`).join('')}</ol>
    <p class="lh-end">이제 홈 화면의 여행가보젠으로 열어 주세요. <b>처음 한 번만 다시 로그인하면 돼요.</b></p><button class="btn brand" onclick="closeOv()">알겠어요</button>`);
}

/* ── 로그인 도움 ── 무엇을 모르는지 고르면 같은 창에서 답으로 바뀝니다 */
function openLoginHelp(step){
  const back=to=>`<button class="lnk lh-back" onclick="openLoginHelp('${to}')">${svg('i-left','ic')} 뒤로</button>`;
  const pick=(t,s,to)=>`<button class="mrow" onclick="openLoginHelp('${to}')"><span class="mtx"><b>${t}</b><em>${s}</em></span>${svg('i-right','mch')}</button>`;
  const mail=$('aEmail').value.trim()||devGet(LAST_MAIL);
  const V={
    pw:['새 비밀번호 만들기',`<p>가입한 이메일로 링크를 보내 드려요.</p><label class="fld" for="lhMail">이메일</label><input class="input" id="lhMail" type="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(mail)}">
      <p class="lh-msg" id="lhMsg" role="status"></p><button class="btn brand" id="lhSend" onclick="sendReset()">새 비밀번호 메일 받기</button><button class="lnk" onclick="openLoginHelp('mail')">메일이 안 와요</button>`,''],
    id:['이메일을 찾아봐요',`<ol class="lh-ol"><li>휴대폰에 저장된 암호에서 <b>gabojen</b>을 찾아보세요.</li><li>로그인된 다른 휴대폰이나 컴퓨터가 있으면 <b>내 계정</b>을 열어 보세요. 이메일이 적혀 있어요.</li><li>가입할 때 온 인증 메일이 있는 메일함을 찾아보세요. 그 메일 주소로 가입한 거예요.</li></ol>
      <button class="btn brand" onclick="closeOv();$('aEmail').focus()">찾았어요</button><button class="lnk" onclick="openLoginHelp('new')">그래도 모르겠어요</button>`,''],
    mail:['메일이 안 올 때',`<ol class="lh-ol"><li><b>스팸함</b>을 열어 보세요.</li><li>이메일 주소에 <b>틀린 글자</b>가 없는지 보세요.</li><li>10분쯤 기다려 보세요.</li></ol>
      <button class="btn brand" onclick="openLoginHelp('pw')">다시 받기</button><button class="lnk" onclick="openLoginHelp('new')">그래도 안 와요</button>`,''],
    new:['새로 가입해도 괜찮아요',`<p><b>초대받은 여행이라면</b> 다른 이메일로 새로 가입하고 초대 링크를 다시 받으세요. 여행을 만든 분이 예전 자리에 이어 줄 수 있어요.</p><p><b>내가 만든 여행이라면</b> 새로 가입하기 전에 먼저 문의해 주세요.</p>
      <button class="btn brand" onclick="closeOv();authMode('signup')">새로 가입하기</button><button class="btn ghost" onclick="openSupport()">문의하기</button>`,'']}[step];
  openSheet(`<div class="grab"></div><div class="lh">${V?`${back('')}<h3>${V[0]}</h3>${V[1]}`:`<h3>무엇이 안 되나요?</h3><div class="mlist">${pick('비밀번호를 몰라요','새 비밀번호를 만들어요','pw')}${pick('이메일도 몰라요','어떤 이메일인지 찾아봐요','id')}${pick('메일이 안 와요','다른 방법을 알려 드려요','mail')}</div>`}</div>`);
}
async function sendReset(){
  const inp=$('lhMail'),b=$('lhSend'),m=$('lhMsg'),email=inp.value.trim(),say=(t,bad)=>{if(m.isConnected){m.textContent=t;m.classList.toggle('bad',!!bad);}};
  if(!email||!/^\S+@\S+\.\S+$/.test(email)){say('이메일 주소를 확인해 주세요.',true);inp.focus();return;}
  if(!window.FB){say('연결을 준비하고 있어요. 잠시 후 다시 눌러 주세요.',true);return;}
  b.disabled=true;b.textContent='보내는 중…';
  try{await window.FB.resetPw(email);$('aEmail').value=email;say('가입한 이메일이라면 곧 메일이 와요. 메일 속 링크를 눌러 주세요.');}
  catch(e){say(window.FB.msg(e),true);}
  b.disabled=false;b.textContent='다시 받기';
}

/* ── 예전 자리 이어 주기 ── 여행을 만든 사람만. 새 계정보다 먼저 들어온 사람만 고를 수 있습니다 */
function seatChoices(t,m){
  if(!t||t.owner!==ME.uid||!m||m.uid===ME.uid)return [];
  const day=x=>x.joinedAt||'', same=x=>memberName(x)===memberName(m)?0:1;
  return (t.members||[]).filter(x=>x.uid!==ME.uid&&x.uid!==m.uid&&day(x)<=day(m)).sort((a,b)=>same(a)-same(b));
}
const seatFace=m=>`<div class="mav" style="${memberStyle(m)}">${m.photo?'':esc(avLabel(m))}</div>`;
const seatDay=m=>m.joinedAt?mdLabel(m.joinedAt)+' 참여':'처음부터 함께';
const seatM=uid=>(trip(curTrip)?.members||[]).find(x=>x.uid===uid);
function openSeatPick(newUid){
  const t=trip(curTrip),m=seatM(newUid),list=seatChoices(t,m);if(!list.length)return;
  openSheet(`<div class="grab"></div><div class="lh"><h3>${esc(memberName(m))}님이 전에 쓰던 자리는 어디인가요?</h3><p>새로 가입해서 명단에 두 번 보일 때 하나로 합쳐요.</p>
    <div class="mlist">${list.map(x=>`<button class="mrow" onclick="openSeatConfirm('${TravelCore.jsText(x.uid)}','${TravelCore.jsText(newUid)}')">${seatFace(x)}<span class="mtx"><b>${esc(memberName(x))}</b><em>${esc(seatDay(x))}</em></span>${svg('i-right','mch')}</button>`).join('')}</div>
    <button class="lnk" onclick="openMembers()">여기에 없어요</button></div>`);
}
function openSeatConfirm(oldUid,newUid){
  const a=seatM(oldUid),b=seatM(newUid);if(!a||!b)return;
  const one=(m,l)=>`<div>${seatFace(m)}<b>${esc(memberName(m))}</b><small>${l}<br>${esc(seatDay(m))}</small></div>`;
  openSheet(`<div class="grab"></div><div class="lh"><h3>두 사람이 같은 사람인가요?</h3><div class="seat2">${one(a,'예전 자리')}${svg('i-right','ic')}${one(b,'새 계정')}</div>
    <p>예전 자리의 의견과 투표가 새 계정으로 옮겨져요. 사진은 그대로 남아요. <b>예전 계정으로는 이 여행을 볼 수 없게 돼요.</b></p><p><b>되돌릴 수 없으니 본인에게 먼저 물어보세요.</b></p><p class="lh-msg bad" id="seatMsg" role="alert"></p>
    <button class="btn brand" id="seatBtn" onclick="doSeat('${TravelCore.jsText(oldUid)}','${TravelCore.jsText(newUid)}')">같은 사람이에요, 이어 주기</button><button class="btn ghost" onclick="openMembers()">취소</button></div>`);
}
async function doSeat(oldUid,newUid){
  const b=$('seatBtn'),t=trip(curTrip),name=memberName(seatM(newUid));if(b.disabled)return;
  if(releaseState.pending||releaseState.failed.size){$('seatMsg').textContent='아직 저장 중인 내용이 있어요. 저장이 끝난 뒤 다시 눌러 주세요.';return;}
  b.disabled=true;b.textContent='이어 주는 중…';
  try{await window.FB.linkSeat(t.id,oldUid,newUid);}
  catch(e){if(sheetIsCurrent(b)){b.disabled=false;b.textContent='같은 사람이에요, 이어 주기';$('seatMsg').textContent='이어 주지 못했어요. 바뀐 것은 없어요. 다시 해 주세요.';}return;}
  /* 바뀐 명단이 도착할 때까지 잠깐 기다렸다가 보여 줍니다 */
  for(let i=0;i<20&&seatM(oldUid);i++)await new Promise(r=>setTimeout(r,100));
  if(!sheetIsCurrent(b))return;
  openMembers();toast(`${name}님 자리를 이었어요. 함께 가는 사람 ${memberCount(trip(t.id))-(seatM(oldUid)?1:0)}명`);
}

/* 로그인이 확인되면 이메일을 이 기기에만 기억하고, 홈 화면 앱은 저장 내용을 지우지 말아 달라고 휴대폰에 요청합니다 */
const authedBeforeSignin=window.onAuthed;
window.onAuthed=function(user,profile){
  authedBeforeSignin(user,profile);
  if(user.email)devSet(LAST_MAIL,user.email);
  if(isStandaloneApp()&&navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
};
paintLoginHint();
