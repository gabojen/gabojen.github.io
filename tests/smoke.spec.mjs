/* 화면 시험(연기 시험) — 실제 index.html 을 폰 크기 브라우저로 열고, Firebase 대신 가짜 저장소를 끼워 주요 흐름을 돌립니다.
   하나라도 실패하면 배포가 멈춥니다. 실행: cd tests && npm run smoke */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const NEWS = readFileSync(path.join(here, 'fixtures/news.json'), 'utf8');

const TRIP = (id, title, start, end, items, extra = {}) => ({ id, title, place: '강원 속초', groupType: '가족', status: 'active', start, end,
  days: [{ date: start, items }, { date: end, items: [] }], members: [{ uid: 'u1', n: '연', nm: '연세아빠' }], memberUids: ['u1'], owner: 'u1', pack: [], proposals: [], ...extra });
const ITEM = (id, cat, time, title, place = '') => ({ _id: id, cat, time, title, place, sub: '', by: '연세아빠', createdBy: 'u1', comments: [] });

/* 글꼴·지도·움직임 파일은 바깥 주소에서 옵니다. 평소에는 그대로 받고, 6초 동안 응답이 없는 주소만 건너뜁니다.
   한 곳이 답하지 않으면 페이지가 끝까지 열리지 않아 앱과 상관없이 모든 시험이 60초씩 실패했습니다 (2026-12-22 배포). Firebase 는 건너뛰지 않습니다. */
const DEAD = new Set();
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|dapi\.kakao\.com)\//, async r => {
    const host = new URL(r.request().url()).host;
    if (DEAD.has(host)) return r.abort();
    try { await r.fulfill({ response: await r.fetch({ timeout: 6000 }) }); }
    catch (e) {
      // 시험이 끝나 화면이 닫히며 끊긴 것은 세지 않습니다
      if (!page.isClosed() && /timeout|timed out/i.test(String(e))) { DEAD.add(host); console.log('바깥 주소 응답 없음, 건너뜀:', host); }
      await r.abort().catch(() => {});
    }
  });
});

/* 앱을 열고 로그인한 상태를 흉내 냅니다. 저장은 window.__saved 에 쌓이고, 실패를 흉내 내려면 window.__fail=true */
async function boot(page, { trips = [], recs = [] } = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/news/latest.json*', r => r.fulfill({ status: 200, contentType: 'application/json', body: NEWS }));
  await page.route('**/news/trend.json*', r => r.fulfill({ status: 404, body: 'nf' }));
  await page.goto('/index.html?test=1');
  await page.waitForFunction(() => window.FB && typeof window.FB.saveTrip === 'function', null, { timeout: 30000 });
  await page.evaluate(({ trips, recs }) => {
    window.__saved = []; window.__fail = false; window.__deleted = []; window.__recs = [];
    ME = { uid: 'u1', name: '연세아빠', email: 't@t', photo: '', verified: true };
    TRIPS = trips; TRIPS_READY = true; kakaoReady = false;
    Object.assign(window.FB, {
      saveTrip: async t => { if (window.__fail) { const e = new Error('시험용 실패'); e.code = 'permission-denied'; throw e; } window.__saved.push(JSON.parse(JSON.stringify(t))); return t; },
      deleteTrip: async id => { window.__deleted.push(id); TRIPS = TRIPS.filter(t => t.id !== id); },
      watchPhotos: () => {}, reloadTrips: () => {}, listRecs: async () => recs, myRecs: async () => [], myVotes: async () => [],
      addRec: async (r, tid, photos) => { window.__recs.push({ r, tid, photos }); return 'n1'; },
      listPicks: async () => [], placeStats: async () => ({}), bumpPlace: async () => {},
      checkAppCheck: async () => ({ ok: true, msg: 'ok' }),
    });
    hideSplash(); document.getElementById('nav').classList.remove('hidden'); document.getElementById('topbar').classList.remove('hidden');
  }, { trips, recs });
  return errors;
}
const wait = (page, ms) => page.waitForTimeout(ms);
const openLogin = async page => { await page.goto('/index.html?test=0'); await page.waitForFunction(() => window.FB && FB.saveTrip && !document.getElementById('aEmail').readOnly); };

test('로그인 화면이 오류 없이 뜨고 버전 표기가 일치한다', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?test=0');
  await expect(page.locator('#login.active')).toBeVisible();
  const v = await page.evaluate(() => ({ app: APP_VERSION, cfg: GABOJEN_RELEASE.version }));
  expect(v.app).toContain(v.cfg);
  expect(errors).toEqual([]);
});

test('가입 보호: 일회용 메일·별칭·봇 칸·기기 한도', async ({ page }) => {
  await page.goto('/index.html?test=2');
  const r = await page.evaluate(() => {
    try { localStorage.removeItem('gbj_signups'); } catch (_) {}
    authMode('signup'); signupTabAt = Date.now() - 5000;
    const out = { ok: signupGuard('leo@example.com'), temp: signupGuard('a@mailinator.com'), alias: signupGuard('leo+1@example.com') };
    document.getElementById('aWebsite').value = 'x'; out.bot = signupGuard('leo@example.com'); document.getElementById('aWebsite').value = '';
    noteSignup(); noteSignup(); noteSignup(); out.limit = signupGuard('leo@example.com'); try { localStorage.removeItem('gbj_signups'); } catch (_) {}
    return out;
  });
  expect(r.ok).toBe(''); expect(r.temp).toContain('일회용'); expect(r.alias).toContain('별칭'); expect(r.bot).not.toBe(''); expect(r.limit).toContain('기기');
});

test('일정 추가: 분류 버튼으로 고르고 저장하면 목록에 보이고 저장이 호출된다', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변')])] });
  await page.evaluate(() => { openTrip('t1'); openAddItem(0); });
  await expect(page.locator('#ovc .cat-pick .cp')).toHaveCount(6);
  await page.locator('#ovc .cat-pick .cp[data-cat="stay"]').click();
  expect(await page.evaluate(() => document.getElementById('aCat').value)).toBe('stay');
  await page.fill('#aTitle', '속초 호텔');
  await page.evaluate(() => saveAddItem());
  await wait(page, 500);
  const r = await page.evaluate(() => ({ saved: window.__saved.length, items: trip('t1').days[0].items.map(i => i.cat + ':' + i.title), savedCats: window.__saved[0].days[0].items.map(i => i.cat) }));
  expect(r.saved).toBe(1); expect(r.items).toContain('stay:속초 호텔'); expect(r.savedCats).toContain('stay');
  expect(errors).toEqual([]);
});

test('일정 추가 실패 시 저장된 척하지 않는다: 아직 저장 안 됨 표시가 붙고 새로 받아도 남는다 (보이기만 하고 사라지는 일 방지)', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변')])] });
  await page.evaluate(() => { openTrip('t1'); openAddItem(0); window.__fail = true; });
  await page.fill('#aTitle', '실패할 일정');
  await page.evaluate(() => saveAddItem());
  await wait(page, 500);
  await expect(page.locator('#detail .stop', { hasText: '실패할 일정' })).toContainText('아직 저장 안 됨');
  await page.evaluate(() => { const t = TravelCore.clone(TRIPS); t[0].days[0].items = t[0].days[0].items.filter(i => i.title !== '실패할 일정'); onTrips(t); });
  await expect(page.locator('#detail .stop', { hasText: '실패할 일정' }), '서버 사본이 내려와도 조용히 사라지지 않음').toContainText('아직 저장 안 됨');
  /* 연결이 끊긴 채 누르면 창을 닫지 않습니다 */
  await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { value: false, configurable: true }); openAddItem(0); $('aTitle').value = '끊긴 일정'; return saveAddItem(); });
  expect(await page.evaluate(() => $('ov').classList.contains('on') && !trip('t1').days[0].items.some(i => i.title === '끊긴 일정'))).toBe(true);
});

test('중복 확인 팝업: 취소하면 저장 없음, 사본이 바뀐 뒤 "그래도 추가"해도 최신 사본에 저장된다', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변', '속초')])] });
  await page.evaluate(() => { openTrip('t1'); openAddItem(0); });
  await page.fill('#aTitle', '속초 해변'); await page.evaluate(() => { document.getElementById('aMore').open = true; }); await page.fill('#aPlace', '속초');
  await page.evaluate(() => { document.getElementById('aTime').value = '10:00'; return saveAddItem(); });
  await wait(page, 300);
  expect(await page.evaluate(() => document.getElementById('ovc').innerText)).toContain('이미 같은 일정');
  await page.evaluate(() => closeOv());
  await wait(page, 300);
  expect(await page.evaluate(() => window.__saved.length)).toBe(0);
  // 다시 열어 팝업까지 간 뒤, 서버 사본이 바뀐 상황(남이 x 추가)을 흉내
  await page.evaluate(() => { openAddItem(0); });
  await page.fill('#aTitle', '속초 해변'); await page.evaluate(() => { document.getElementById('aMore').open = true; }); await page.fill('#aPlace', '속초');
  await page.evaluate(() => { document.getElementById('aTime').value = '10:00'; return saveAddItem(); });
  await wait(page, 300);
  await page.evaluate(() => {
    const fresh = JSON.parse(JSON.stringify(TRIPS[0])); fresh.days[0].items.push({ _id: 'x', cat: 'plan', time: '09:00', title: '다른 회원 일정', place: '', sub: '', by: 'y', createdBy: 'u2', comments: [] }); TRIPS = [fresh];
    return dupOneGo();
  });
  await wait(page, 500);
  const saved = await page.evaluate(() => window.__saved[0].days[0].items.map(i => i.title));
  expect(saved).toContain('다른 회원 일정'); expect(saved.filter(t => t === '속초 해변').length).toBe(2);
});

test('일정 삭제: 취소하면 유지, 삭제하면 저장되고 목록에서 사라진다', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변'), ITEM('b', 'stay', '15:00', '속초 호텔')])] });
  await page.evaluate(() => { openTrip('t1'); delItem('b'); });
  await wait(page, 300);
  await page.evaluate(() => closeOv());
  expect(await page.evaluate(() => trip('t1').days[0].items.length)).toBe(2);
  await page.evaluate(() => { delItem('b'); });
  await wait(page, 300);
  await page.evaluate(() => doDelItem('b'));
  await wait(page, 500);
  const r = await page.evaluate(() => ({ left: trip('t1').days[0].items.map(i => i._id), saved: window.__saved.length, savedIds: window.__saved[0].days[0].items.map(i => i._id) }));
  expect(r.left).toEqual(['a']); expect(r.saved).toBe(1); expect(r.savedIds).toEqual(['a']);
});

test('여행 추천: 분위기 타일·코스·회원 추천이 그려지고 타일을 눌러도 아래 상자가 밀리지 않는다', async ({ page }) => {
  const errors = await boot(page, { trips: [], recs: [{ id: 'r1', region: '강원', title: '영금정', note: '일출이 예뻐요. 주차는 근처 공영주차장.', cat: 'plan', month: 8, createdAt: '2026-09-01', mine: false, helpful: 1, thumbs: [], photoIds: [] }] });
  await page.evaluate(() => { switchTab('go'); });
  await page.waitForFunction(() => NEWS_STATE === 'ok' && RECS_STATE === 'ok');
  await page.evaluate(() => goPick('강원'));
  await wait(page, 400);
  await expect(page.locator('#go .mood-tiles .mood')).toHaveCount(4);
  await expect(page.locator('#go .course-card')).toHaveCount(1);
  await expect(page.locator('#go .rec-card')).toHaveCount(1);
  const shift = await page.evaluate(async () => { const g = document.getElementById('go'); g.scrollTop = 0; const b = g.querySelector('.region-picker').getBoundingClientRect().top; g.querySelector('.mood-tiles .mood').click(); await new Promise(r => setTimeout(r, 300)); return Math.round(g.querySelector('.region-picker').getBoundingClientRect().top - b); });
  expect(shift).toBe(0);
  expect(await page.evaluate(() => { const g = document.getElementById('go'); return g.scrollWidth > g.clientWidth; })).toBe(false);
  expect(errors).toEqual([]);
});

test('붐빔 정보: 장소끼리 등급이 아니라 그 장소의 평일·주말 비교로 보인다', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => switchTab('go'));
  await page.waitForFunction(() => NEWS_STATE === 'ok');
  await page.evaluate(() => goPick('강원'));
  await page.waitForTimeout(400);
  const chips = await page.locator('#go .sig').allInnerTexts();
  expect(chips).toContain('주말에 붐벼요'); expect(chips).toContain('요일 차이 적어요');
  expect(chips.join(' ')).not.toContain('붐빔 예상');
  await page.evaluate(() => openSpot('강원', NEWS.spots['강원'][0].id));
  await page.waitForTimeout(400);
  const t = await page.locator('#ovc').innerText();
  expect(t).toContain('주말이 평일보다 약 40% 더 붐벼요'); expect(t).toContain('11/7(토)'); expect(t).toContain('다른 장소와 붐빔 정도를 비교하는 숫자는 아니에요');
  expect(errors).toEqual([]);
});

test('회원 추천 올리기: 연락처는 거부, 정상 글은 검수 대기로 올라간다', async ({ page }) => {
  await boot(page, { trips: [TRIP('t0', '지난 여행', '2026-08-20', '2026-08-21', [ITEM('a', 'plan', '11:00', '속초 해변', '속초해수욕장')])] });
  await page.evaluate(() => openRecCompose('t0', 'a'));
  await wait(page, 400);
  await page.fill('#recNote', '연락은 010-1234-5678');
  await page.check('#recAgree');
  await page.evaluate(() => submitRec());
  await wait(page, 300);
  expect(await page.evaluate(() => window.__recs.length)).toBe(0);
  await page.fill('#recNote', '오후 다섯 시쯤 가면 사람이 적고 노을이 예뻐요.');
  await page.evaluate(() => submitRec());
  await wait(page, 800);
  const r = await page.evaluate(() => window.__recs[0]);
  expect(r.r.title).toBe('속초 해변'); expect(r.r.region).toBe('강원'); expect(r.tid).toBe('t0');
});

test('AI 사용 한도: 5회를 다 쓰면 호출 전에 막힌다', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [], { aiUse: { u1: 5 } })] });
  const r = await page.evaluate(() => { curTrip = 't1'; try { aiQuotaCheck(); return 'ok'; } catch (e) { return e.code; } });
  expect(r).toBe('travel/quota');
});
test('AI 사용 한도: 관리자만 제한이 없고, 로그아웃하면 다시 5회 (v12.9.2)', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [], { aiUse: { u1: 5, u2: 2 } })] });
  const r = await page.evaluate(() => {
    curTrip = 't1'; const tryIt = () => { try { aiQuotaCheck(); return 'ok'; } catch (e) { return e.code; } }, note = () => { const d = document.createElement('div'); d.innerHTML = aiQuotaNote(); return d.textContent.trim(); };
    const o = { user: tryIt(), userNote: note() }; IS_ADMIN = true; o.admin = tryIt(); o.adminNote = note(); for (let i = 0; i < 9; i++) aiQuotaConsume(); o.count = JSON.stringify(TRIPS[0].aiUse); o.after = tryIt();
    IS_ADMIN = false; o.back = tryIt(); ME = { ...ME, uid: 'u2' }; o.other = tryIt(); for (let i = 0; i < 3; i++) aiQuotaConsume(); o.otherEnd = tryIt(); IS_ADMIN = true; onSignedOut(); o.out = IS_ADMIN; return o;
  });
  expect(r).toEqual({ user: 'travel/quota', userNote: '이 여행에서 남은 AI 사용 0/5회 · 일정은 직접 추가할 수 있어요', admin: 'ok', adminNote: '관리자는 AI를 횟수 제한 없이 쓸 수 있어요', count: '{"u1":5,"u2":2}', after: 'ok', back: 'travel/quota', other: 'ok', otherEnd: 'travel/quota', out: false });
  expect(errors).toEqual([]);
});

test('여행책(추억)에서도 ⋯ 메뉴로 여행을 지울 수 있다', async ({ page }) => {
  await boot(page, { trips: [TRIP('t9', '지난 여행', '2026-08-20', '2026-08-21', [ITEM('a', 'plan', '11:00', '속초 해변')])] });
  await page.evaluate(() => { openAlbum('t9'); });
  await wait(page, 600);
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('moreBtn')).display)).toBe('flex');
  await page.evaluate(() => openTripMenu());
  await wait(page, 300);
  await expect(page.locator('#ovc button', { hasText: '이 여행 삭제' })).toBeVisible();
});

test('운영 현황 회원 목록: 열 제목(가입일·여행·마지막 접속)이 보이고, 내 여행 수를 프로필에 적는다', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', []), TRIP('t0', '지난 여행', '2026-08-20', '2026-08-21', [])] });
  const n = await page.evaluate(async () => { const got = []; window.FB.syncTripCount = async n => got.push(n); window.onTrips(TRIPS); return got; });
  expect(n).toEqual([2]);
  await page.evaluate(() => { window.__admMembers = [{ email: 'ye12345@kakaocorp.com', joined: '2026-09-30', seen: new Date().toISOString().slice(0, 10), trips: 2 }]; openAdminMembers(); });
  const head = await page.locator('#ovc .admhead').innerText();
  expect(head).toContain('가입일'); expect(head).toContain('마지막 접속');
  expect(await page.locator('#ovc .admlist .admrow').first().innerText()).toContain('2개');
});

test('첫 사용 흐름: 여행지·날짜 2칸으로 만들면 제목이 자동으로 붙고, 대표 명소 채우기 → 동행 초대 권유가 이어진다', async ({ page }) => {
  const errors = await boot(page, { trips: [] });
  await page.evaluate(() => { switchTab('today'); });
  await page.waitForTimeout(300);
  expect(await page.locator('#today .post img.art').evaluate(im => im.complete && im.naturalWidth > 0 ? 1 : 0)).toBe(1);
  expect(await page.locator('#today').innerText()).toContain('여행지와 날짜 고르기');
  await page.evaluate(() => openCreateTrip());
  await page.waitForTimeout(300);
  expect(await page.locator('#cStudent').count()).toBe(0);
  expect(await page.locator('#cTitle').isVisible()).toBe(false);
  await page.fill('#cPlace', '속초');
  await page.evaluate(() => { document.getElementById('cStart').value = '2026-11-20'; document.getElementById('cEnd').value = '2026-11-21'; return saveCreateTrip(); });
  await page.waitForTimeout(500);
  const made = await page.evaluate(() => ({ title: TRIPS[0].title, student: window.__saved[0].hasStudent, group: TRIPS[0].groupType }));
  expect(made.title).toBe('속초 11/20~21'); expect(made.student).toBe(false);
  await page.waitForSelector('#ovc .fill-row', { timeout: 8000 });
  const rows = await page.locator('#ovc .fill-row').count(); expect(rows).toBeGreaterThanOrEqual(3);
  expect(await page.locator('#ovc').innerText()).toContain('강원 대표 명소로 채워 볼까요');
  await page.evaluate(() => applyFirstFill());
  await page.waitForTimeout(600);
  const items = await page.evaluate(() => TRIPS[0].days.reduce((n, d) => n + d.items.length, 0));
  expect(items).toBe(Math.min(6, rows));
  expect(await page.locator('#ovc').innerText()).toContain('함께 갈 사람을 불러 볼까요');
  expect(errors).toEqual([]);
});

test('일정 추가: 선택 화면 없이 바로 입력 칸이 열리고, 예약 문자·사진은 버튼으로, 시간은 마지막 일정 2시간 뒤', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변')])] });
  await page.evaluate(() => { openTrip('t1'); });
  await page.waitForTimeout(300);
  await page.locator('#navAdd').click();
  await page.waitForTimeout(300);
  expect(await page.locator('#ovc').innerText()).not.toContain('무엇을 추가할까요');
  expect(await page.locator('#aTitle').isVisible()).toBe(true);
  expect(await page.locator('#ovc .add-alt .chip-btn').count()).toBe(2);
  expect(await page.evaluate(() => document.getElementById('aTime').value)).toBe('12:00');
  expect(await page.locator('#aPlace').isVisible()).toBe(false);
  await page.fill('#aTitle', '흑돼지 저녁');
  await page.evaluate(() => saveAddItem());
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => trip('t1').days[0].items.map(i => i.title))).toContain('흑돼지 저녁');
});

test('여행 중 홈: 머리글이 "오늘은 어디로 갈까요?"가 되고, 오늘 일정이 다 지나면 내일 첫 일정을 보여 준다 (레드팀)', async ({ page }) => {
  const ymd = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = new Date(); const y = new Date(today); y.setDate(today.getDate() - 1); const tm = new Date(today); tm.setDate(today.getDate() + 1);
  const trips = [TRIP('t1', '제주 여행', ymd(y), ymd(tm), [ITEM('a', 'plan', '00:30', '어제 일정')])];
  trips[0].days = [{ date: ymd(y), items: [ITEM('a', 'plan', '09:00', '어제 일정')] }, { date: ymd(today), items: [ITEM('b', 'plan', '00:01', '오늘 새벽 일정')] }, { date: ymd(tm), items: [] }];
  await boot(page, { trips });
  await page.evaluate(() => switchTab('today')); await page.waitForTimeout(400);
  const t = await page.locator('#today').innerText();
  expect(t).toContain('오늘은 어디로 갈까요?'); expect(t).toContain('여행 2일째');
  expect(t).not.toContain('아직 비어 있는 여행');
  expect(t).toContain('오늘 일정은 모두 마쳤어요'); expect(t).toContain('내일 일정은 아직 비어 있어요');
  /* 내일에 일정이 있으면 그 일정이 '다가오는 일정'으로 바로 보인다 */
  await page.evaluate(tmd => { TRIPS[0].days[2].items.push({ _id: 'c', cat: 'plan', time: '10:00', title: '내일 성산일출봉', place: '성산', sub: '', by: '연', createdBy: 'u1', comments: [] }); renderToday(); }, ymd(tm));
  await page.waitForTimeout(200);
  expect(await page.locator('#today').innerText()).toContain('내일 성산일출봉');
});

test('여행 정보 고치기: 자동 제목이면 날짜를 바꿀 때 제목도 따라 바뀌고, 직접 지은 제목은 그대로다', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '제주 11/20~21', '2026-11-20', '2026-11-21', []), TRIP('t2', '우리 가을 여행', '2026-11-20', '2026-11-21', [])] });
  await page.evaluate(() => { TRIPS[0].place = '제주'; TRIPS[1].place = '제주'; });
  const r = await page.evaluate(async () => {
    curTrip = 't1'; await applyEditTrip({ title: '제주 11/20~21', place: '제주', group: '가족', student: false, start: '2026-11-21', end: '2026-11-23' });
    curTrip = 't2'; await applyEditTrip({ title: '우리 가을 여행', place: '제주', group: '가족', student: false, start: '2026-11-21', end: '2026-11-23' });
    return [trip('t1').title, trip('t2').title];
  });
  expect(r[0]).toBe('제주 11/21~23'); expect(r[1]).toBe('우리 가을 여행');
});

test('화면 가로 넘침 없음 (홈·내 여행·일정·추억)', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변')]), TRIP('t0', '지난 여행', '2026-08-20', '2026-08-21', [ITEM('b', 'plan', '11:00', '설악산')])] });
  for (const tab of ['today', 'trips', 'history']) {
    await page.evaluate(t => switchTab(t), tab);
    await wait(page, 400);
    expect(await page.evaluate(() => { const s = document.querySelector('.screen.active'); return s.scrollWidth - s.clientWidth; }), tab).toBeLessThanOrEqual(1);
  }
  await page.evaluate(() => openTrip('t1'));
  await wait(page, 400);
  expect(await page.evaluate(() => { const s = document.querySelector('.screen.active'); return s.scrollWidth - s.clientWidth; })).toBeLessThanOrEqual(1);
});

test('모양: 시트는 서서히 닫히고, 호칭은 가려지지 않고, 추천 칩은 잘리지 않고, 카드와 단추는 떨어져 있다 (v12.4.6)', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '강릉 여행', '2027-01-08', '2027-01-10', [])] });
  await page.evaluate(() => { TRIPS[0].members = ['연세아빠', '연세엄마', '할아버지', '할머니', '연세', '연세동생'].map((nm, i) => ({ uid: 'u' + (i + 1), n: nm[0], nm })); switchTab('trips'); });
  await page.waitForTimeout(300);
  const covered = await page.evaluate(() => { const a = [...document.querySelectorAll('#trips .avatars span')]; return a.slice(0, -1).map((s, i) => { const g = document.createRange(); g.selectNodeContents(s); return Math.max(0, g.getBoundingClientRect().right - a[i + 1].getBoundingClientRect().left); }); });
  expect(covered.length).toBe(4); expect(Math.max(...covered)).toBe(0);
  await page.evaluate(() => { openTrip('t1'); openAddItem(0); }); await page.waitForTimeout(600);
  const fade = await page.evaluate(() => new Promise(res => { const ov = document.getElementById('ov'); const v = []; const t0 = performance.now(); closeOv(); const f = () => { if (getComputedStyle(ov).display !== 'none') v.push(+getComputedStyle(ov).opacity); performance.now() - t0 < 400 ? requestAnimationFrame(f) : res({ v, end: getComputedStyle(ov).display }); }; requestAnimationFrame(f); }));
  expect(fade.v.some(x => x > 0.1 && x < 0.95)).toBe(true); expect(fade.end).toBe('none');
  await page.evaluate(() => switchTab('trips')); await page.waitForTimeout(400);
  expect(await page.evaluate(() => { const g = document.querySelector('#trips .photo'), w = document.querySelector('#trips .who .avatars'); return w.getBoundingClientRect().top - g.getBoundingClientRect().bottom; })).toBeGreaterThanOrEqual(6);
  await page.evaluate(() => switchTab('go')); await page.waitForFunction(() => NEWS_STATE === 'ok');
  await page.evaluate(() => goPick('강원')); await page.waitForTimeout(400);
  const chips = await page.evaluate(() => { const w = document.querySelector('#go .go-themes'); return w ? [...w.children].map(c => c.getBoundingClientRect().right - w.getBoundingClientRect().right) : []; });
  expect(chips.length).toBeGreaterThan(0); expect(Math.max(...chips)).toBeLessThanOrEqual(0.5);
});

/* ── 「길」 디자인 (v12.5.0) ── */
test('길: 메뉴바 핀은 지금 화면에 서고, 가운데 단추는 화면에 맞는 일을 하고, 저장 상태는 평소에 보이지 않는다', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변')])] });
  for (const [tab, name] of [['today', '홈'], ['trips', '내 여행'], ['history', '추억'], ['go', '여행 추천']]) {
    await page.locator(`.nav button[data-tab="${tab}"]`).click(); await wait(page, 600);
    const gap = await page.evaluate(() => { const c = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }; return Math.abs(c(document.querySelector('.nav button.on')) - c(document.querySelector('#navInd svg'))); });
    expect(gap, name).toBeLessThan(2);
  }
  expect(await page.locator('#navAddText').innerText()).toBe('새 여행');
  await page.evaluate(() => openTrip('t1')); await wait(page, 300);
  expect(await page.locator('#navAddText').innerText()).toBe('일정 추가');
  expect(await page.locator('#syncStatus').isVisible()).toBe(false);
  /* 실패하면 [다시 저장]이 나오고, 그래도 안 되면 내려받기·버리기를 고르는 창이 열립니다 */
  await page.evaluate(() => { FB.retryTrip = async () => { throw new Error('x'); }; releaseState.failed.set('t1', { local: TRIPS[0] }); refreshConnection(); });
  await expect(page.locator('#syncStatus')).toContainText('앱을 닫으면 사라져요');
  await page.locator('#syncStatus button').click(); await wait(page, 300);
  expect(await page.locator('#ovc').innerText()).toContain('저장하지 못한 변경');
  expect(errors).toEqual([]);
});
test('길: 상세에서 날짜·분류·펼치기·후보·준비물이 모두 살아 있고, 펼친 일정에서 ⋯ 메뉴까지 갈 수 있다', async ({ page }) => {
  const t = TRIP('t1', '가을 여행', '2026-11-10', '2026-11-11', [ITEM('a', 'plan', '10:00', '속초 해변'), ITEM('b', 'transport', '20:00', '속초역에서 KTX')], { pack: [{ title: '우산', done: false }], proposals: [{ name: '낙산사', place: '양양', votes: [] }] });
  const errors = await boot(page, { trips: [t] });
  await page.evaluate(() => openTrip('t1')); await wait(page, 300);
  expect(await page.locator('#detail .stop').count()).toBe(2);
  expect(await page.locator('#detail .stop[data-id="b"] .mk use').getAttribute('href')).toBe('#i-train');
  await page.locator('#detail .flt button', { hasText: '교통편' }).click(); expect(await page.locator('#detail .stop').count()).toBe(1);
  await page.locator('#detail .flt button', { hasText: '전체' }).click();
  await page.locator('#detail .stop[data-id="a"] .rh').click(); await wait(page, 400);
  await page.locator('#detail .stop[data-id="a"] .cbtn[aria-label="더보기"]').click(); await wait(page, 300);
  expect(await page.locator('#ov').evaluate(o => o.classList.contains('on'))).toBe(true);
  await page.evaluate(() => closeOv()); await wait(page, 400);
  await page.locator('#detail .days button').nth(2).click(); await wait(page, 500);
  expect(await page.locator('#detail').innerText()).toContain('아직 비어 있어요');
  await page.locator('#detail .days button').first().click();
  await page.locator('#detail .line .txt').click(); await wait(page, 300);
  expect(await page.locator('#detail .line').innerText()).toContain('1표');
  await page.locator('#detail .pk').click(); await wait(page, 300);
  expect(await page.evaluate(() => trip('t1').pack[0].done)).toBe(true);
  expect(errors).toEqual([]);
});
test('길: 여행 기간 1일·6일·14일, 긴 지명에서도 넘치지 않고 풍경 그림이 뜬다 (밝은·어두운 화면)', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '여행', '2026-11-10', '2026-11-10', [])] });
  for (const [n, place, dark] of [[1, '서울', false], [6, '지리산 둘레길·남원 그리고 하동 화개장터', false], [14, '오사카', true], [3, '다낭', true]]) {
    await page.setViewportSize({ width: 320, height: 640 });
    const r = await page.evaluate(async ([n, place, dark]) => { applyTheme(dark ? 'dark' : 'light');
      const t = TRIPS[0]; t.place = place; t.start = '2027-01-08'; t.days = Array.from({ length: n }, (_, i) => ({ date: new Date(Date.UTC(2027, 0, 8 + i)).toISOString().slice(0, 10), items: [] })); t.end = t.days[n - 1].date;
      const out = []; for (const go of [() => switchTab('today'), () => openTrip('t1')]) { go(); await new Promise(r => setTimeout(r, 500)); const s = document.querySelector('.screen.active'), im = s.querySelector('img.art'); await im.decode(); out.push(s.scrollWidth - s.clientWidth, im.naturalWidth > 0 ? 0 : 99); } return out; }, [n, place, dark]);
    expect(Math.max(...r), n + '일 ' + place).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});
test('길: 새 여행·일정 추가의 주요 버튼이 늘 화면 안에 있고, 여행 중에는 오늘부터 열리고, 펼친 단추 줄이 갈라지지 않는다 (독립 검수)', async ({ page }) => {
  const ymd = n => { const d = new Date(); d.setDate(d.getDate() + n); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const t = TRIP('t1', '가을 여행', ymd(-2), ymd(1), [ITEM('a', 'transport', '10:00', '속초 가기')]);
  t.days = [-2, -1, 0, 1].map(n => ({ date: ymd(n), items: [ITEM('d' + (n + 2), 'transport', '23:59', '이동 ' + n)] }));
  const errors = await boot(page, { trips: [t] });
  for (const [w, h] of [[390, 844], [320, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const f of ['openCreateTrip()', 'openAddItem(0)']) {
      await page.evaluate(f => { curTrip = 't1'; eval(f); }, f); await wait(page, 500);
      const r = await page.evaluate(() => { const b = [...document.querySelectorAll('#ovc .btn.brand')].pop().getBoundingClientRect(); return innerHeight - b.bottom; });
      expect(r, f + ' ' + w).toBeGreaterThanOrEqual(0); await page.evaluate(() => closeOv()); await wait(page, 350);
    }
    await page.evaluate(() => openTrip('t1')); await wait(page, 400);
    expect(await page.locator('#detail .days button.on').getAttribute('aria-label')).toBe(await page.evaluate(d => dayLong(d), ymd(0)));
    expect(await page.locator('#detail .stop.open').count(), '날짜를 고르면 펼쳐져 있음').toBe(1);
    const tops = await page.evaluate(() => [...document.querySelectorAll('#detail .cbar .cbtn')].map(b => Math.round(b.getBoundingClientRect().top)));
    expect(new Set(tops).size, '단추 줄 ' + w).toBe(1);
  }
  expect(errors).toEqual([]);
});
test('길: 날짜를 고르면 일정마다 지도가 바로 보이고, 지도를 누르면 길찾기가 나온다 (v12.5.0 에서 접혔던 것 되돌림)', async ({ page }) => {
  const t = TRIP('t1', '강릉', '2099-01-09', '2099-01-10', [{ ...ITEM('a', 'plan', '11:30', '점심'), place: '주문진', map: true }, { ...ITEM('b', 'plan', '14:00', '오죽헌'), place: '오죽헌', map: true }]);
  const errors = await boot(page, { trips: [t] });
  await page.evaluate(() => openTrip('t1')); await wait(page, 400);
  expect(await page.locator('#detail .stop.open').count(), '[전체]는 접힌 목록').toBe(0);
  await page.evaluate(() => selDay(0)); await wait(page, 500);
  for (const m of await page.locator('#detail .stop .map').all()) expect((await m.boundingBox()).height).toBeGreaterThan(80);
  expect(await page.locator('#detail .stop .map').count()).toBe(2);
  await page.evaluate(() => expandAllDays(false)); await wait(page, 300);
  expect(await page.locator('#detail .stop.open').count(), '모두 접기').toBe(0);
  await page.evaluate(() => expandAllDays(true)); await wait(page, 500);
  await page.locator('#detail .stop .map').first().click(); await wait(page, 400);
  await expect(page.locator('.modal button', { hasText: '길찾기' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('관리 메뉴: 내 계정·여행 관리의 항목이 하나도 빠지지 않고, 누를 자리가 44px 이상이고, 넘치지 않는다', async ({ page }) => {
  const t = TRIP('t1', '가을 여행', '2099-11-10', '2099-11-11', []); t.hasStudent = true;
  const errors = await boot(page, { trips: [t] });
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.evaluate(() => { IS_ADMIN = true; ME.verified = false; openAccount(); }); await wait(page, 400);
    for (const n of ['프로필 수정', '메일 인증하기', '초대코드로 여행 참여', '내 추천 관리', '내 여행 데이터 내려받기', '밝게', '어둡게', '자동', '비밀번호 변경', '사용법 다시 보기', '문의 · 신고', '저장 진단', '운영 현황', '사진 보관소 점검', '로그아웃', '이용약관', '개인정보 처리방침', '회원 탈퇴'])
      expect(await page.locator('#ovc .acct button', { hasText: n }).count(), n).toBe(1);
    expect(await page.locator('#ovc .acct').innerText()).toContain('v12.');
    const bad = () => page.evaluate(() => [...document.querySelectorAll('#ovc .acct button')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.right > innerWidth; }).map(b => b.innerText));
    expect(await bad()).toEqual([]);
    await page.evaluate(() => { closeOv(); openTrip('t1'); openTripMenu(); }); await wait(page, 400);
    for (const n of ['여행 정보 고치기', 'AI로 일정 짜기', '멤버 초대', '체험학습 신청서 만들기', '체험학습 보고서 만들기', '내 계정', '이 여행'])
      expect(await page.locator('#ovc .acct button', { hasText: n }).count(), n).toBeGreaterThan(0);
    expect(await bad()).toEqual([]); await page.evaluate(() => closeOv()); await wait(page, 300);
  }
  expect(errors).toEqual([]);
});
test('지도 위 [길찾기]: 지도가 그려진 뒤에도 남아 있고, 한 번에 길찾기로 가며 지도 창은 열리지 않는다', async ({ page }) => {
  const t = TRIP('t1', '강릉', '2099-01-09', '2099-01-10', [{ ...ITEM('a', 'plan', '11:30', '점심'), place: '주문진 수산시장 회센터 앞 공영주차장 2층 입구', map: true }]);
  const errors = await boot(page, { trips: [t] });
  await page.evaluate(() => {
    window.__routes = []; kakaoRoute = p => window.__routes.push(p); kakaoReady = true;
    geocode = async p => ({ name: p, lat: 37.8, lng: 128.9 });
    window.kakao = { maps: { LatLng: function () {}, Marker: function () {}, Map: function (box) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;z-index:1;background:#cde'; box.appendChild(d); } } };
    openTrip('t1'); selDay(0);
  }); await wait(page, 700);
  const m = page.locator('#detail .map');
  expect(await m.getAttribute('data-done')).toBe('1');
  const [l, g] = [await m.locator('.lbl').boundingBox(), await m.locator('.go').boundingBox()];
  expect(g.x - (l.x + l.width), '긴 장소 이름과 안 겹침').toBeGreaterThan(4); expect(g.height).toBeGreaterThanOrEqual(43.5);
  const b = await m.boundingBox();
  expect(b.y + b.height - (l.y + l.height), '왼쪽 아래 카카오 로고 자리를 비워 둔다 (v12.5.2)').toBeGreaterThan(30);
  expect(b.x + b.width / 2 - (l.x + l.width), '긴 이름도 가운데 핀에 닿지 않는다').toBeGreaterThan(15);
  await m.locator('.go').click(); await wait(page, 200);
  expect(await page.evaluate(() => window.__routes.length)).toBe(1);
  expect(await page.locator('#bigMap').count()).toBe(0);
  expect(errors).toEqual([]);
});
test('표지: 사진이 없는 여행은 홈과 같은 풍경 그림, 올린 사진이 있으면 그 사진', async ({ page }) => {
  await boot(page, { trips: [TRIP('t1', '강릉 여행', '2099-01-09', '2099-01-10', []), TRIP('t0', '지난 여행', '2026-08-20', '2026-08-21', [])] });
  const r = await page.evaluate(() => { TRIPS[0].place = '강릉'; const a = coverArt(TRIPS[0]); applyTheme('dark'); const d = coverArt(TRIPS[0]); applyTheme('light'); TRIPS[0].cover = { key: 'k', u: 'covers/sea1.webp' }; return { key: tripScene(TRIPS[0]), a, d, own: coverArt(TRIPS[0]) }; });
  expect(r.a).toContain(`assets/scenes/${r.key}.svg`); expect(r.d).toContain(`${r.key}-dark.svg`); expect(r.own.startsWith("url('covers/sea1.webp')")).toBe(true);
});
test('풍경: 고장이 다르면 그림이 다르고, 같은 고장이 또 나오면 보이는 자리가 다르다 (v12.9.0)', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const T = (id, place, start, end) => ({ ...TRIP(id, place + ' 여행', start, end, []), place });
  await boot(page, { trips: [T('a', '제주', '2099-01-02', '2099-01-03'), T('b', '부산 해운대', '2099-01-10', '2099-01-12'), T('c', '여수', '2099-01-20', '2099-01-21'), T('d', '강릉', '2099-01-25', '2099-01-26'), T('e', '경주', '2099-02-01', '2099-02-02'), T('f', '제주', '2099-02-10', '2099-02-12'), T('g', '제주 서귀포', '2099-02-20', '2099-02-22'), T('h', '속초', '2099-02-23', '2099-02-24'), T('i', '춘천', '2099-02-25', '2099-02-26'), T('j', '대전', '2099-02-27', '2099-02-28')] });
  await page.evaluate(() => switchTab('trips')); await wait(page, 300);
  const L = await page.locator('#trips .photo').evaluateAll(a => a.map(e => { const c = getComputedStyle(e); return [/scenes\/([a-z-]+)\.svg/.exec(c.backgroundImage)[1], c.backgroundSize.split(',')[0], c.backgroundPosition.split(',')[0], c.transform].join(' '); }));
  expect(L.length).toBe(10); expect(new Set(L).size, L.join(' / ')).toBe(10); expect(new Set(L.map(x => x.split(' ')[0])).size).toBe(8);
  for (const k of await page.evaluate(() => TRIPS.map(tripScene))) expect(await page.evaluate(k => !!(ROAD_SKY[k] && ROAD_SKY_DARK[k]), k), k).toBe(true);
  expect(errors).toEqual([]);
});
test('길: 오늘 일정이 끝난 저녁에는 내일 일정이라고 날짜와 함께 보이고, 접기 기억이 날짜 화면의 지도를 숨기지 않고, 뒤로 가기가 늘 보인다 (독립 검수)', async ({ page }) => {
  const ymd = n => { const d = new Date(); d.setDate(d.getDate() + n); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const t = TRIP('t1', '가을 여행', ymd(-1), ymd(1), []), it = (id, time, title) => ({ ...ITEM(id, 'plan', time, title), place: title, map: true });
  t.days = [{ date: ymd(-1), items: [it('a', '10:00', '하나')] }, { date: ymd(0), items: [] }, { date: ymd(1), items: [it('b', '09:00', '둘'), it('c', '11:00', '셋'), it('d', '18:00', '넷')] }];
  const errors = await boot(page, { trips: [t] });
  await page.evaluate(() => switchTab('today')); await wait(page, 400);
  const home = await page.locator('#today .rail .hd').first().innerText();
  expect(home).toContain('내일은 어디로 갈까요?'); expect(home).toContain(await page.evaluate(d => dayShort(d), ymd(1)));
  await page.evaluate(() => { openTrip('t1'); selAll(); expandAllDays(true); }); await wait(page, 500);
  expect(await page.locator('#detail .gapline').count(), '[전체]에서 추천받기').toBeGreaterThan(0);
  await page.evaluate(() => { document.getElementById('detail').scrollTop = 900; }); await wait(page, 200);
  for (const n of ['뒤로 가기', '여행 메뉴']) { const b = await page.locator(`#detail button[aria-label="${n}"]`).boundingBox(); expect(b.y, n).toBeGreaterThanOrEqual(0); expect(b.y, n).toBeLessThan(60); }
  await page.evaluate(() => { expandAllDays(false); selDay(2); }); await wait(page, 500);
  expect(await page.locator('#detail .stop.open .map').count()).toBe(3);
  expect(errors).toEqual([]);
});
test('PC: 풍경이 왼쪽 칸을 위아래로 채우고, 넘침이 없고, 여행책에서 빈 메뉴 칸이 남지 않는다 (v12.5.1)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = await boot(page, { trips: [TRIP('t1', '가을 여행', '2099-11-10', '2099-11-11', [ITEM('a', 'plan', '10:00', '속초 해변')]), TRIP('t0', '지난 여행', '2026-08-20', '2026-08-21', [])] });
  for (const [go, box, art] of [["switchTab('today')", '#today .post', '#today .post .art'], ["openTrip('t1')", '#detail .side', '#detail .art.wide']]) {
    for (const w of [1440, 1100, 760]) {
      await page.setViewportSize({ width: w, height: 900 }); await page.evaluate(go); await wait(page, 500);
      const r = await page.evaluate(([b, a]) => { const s = document.querySelector('.screen.active').getBoundingClientRect(), c = document.querySelector(b).getBoundingClientRect(), i = document.querySelector(a).getBoundingClientRect(); return { h: Math.abs(s.height - c.height), w: Math.abs(c.width - i.width), over: document.documentElement.scrollWidth - innerWidth }; }, [box, art]);
      expect(r.h, `${box} ${w} 높이`).toBeLessThan(3); expect(r.w, `${box} ${w} 그림 폭`).toBeLessThan(3); expect(r.over).toBeLessThanOrEqual(0);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 }); await page.evaluate(() => openAlbum('t0')); await wait(page, 500);
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.phone')).paddingLeft))).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => openTrip('t1')); await wait(page, 400);
  expect(await page.locator('#detail .art.wide').isVisible(), '휴대폰에는 PC 그림이 없음').toBe(false);
  expect(errors).toEqual([]);
});
test('바깥 주소(글꼴·지도·움직임)가 응답하지 않아도 로그인과 일정이 되고, 늦게 온 지도는 그때 채워진다 (v12.5.3)', async ({ page }) => {
  await page.route(/^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|dapi\.kakao\.com)\//, () => {});   // 끝까지 답하지 않음
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?test=1', { waitUntil: 'commit' });
  await page.waitForFunction(() => window.FB && typeof window.FB.saveTrip === 'function', null, { timeout: 20000 });
  await expect(page.locator('#login.active')).toBeVisible();
  await expect(page.locator('#splash')).toBeHidden({ timeout: 15000 });
  const t = TRIP('t1', '강릉', '2099-01-09', '2099-01-10', [{ ...ITEM('a', 'plan', '11:30', '점심', '주문진'), map: true }, { ...ITEM('b', 'plan', '14:00', '산책', '오죽헌'), map: true }]);
  await page.evaluate(t => {
    ME = { uid: 'u1', name: '연세아빠', email: 't@t', photo: '', verified: true }; TRIPS = [t]; TRIPS_READY = true;
    FB.watchPhotos = () => {}; document.getElementById('nav').classList.remove('hidden'); openTrip('t1'); selDay(0);
  }, t); await wait(page, 500);
  const before = await page.evaluate(() => ({ ready: kakaoReady, text: mapDiagText(), maps: document.querySelectorAll('#detail .map').length, done: document.querySelectorAll('#detail .map[data-done]').length }));
  expect(before).toEqual({ ready: false, text: '지도를 불러오고 있어요. 잠시만 기다려 주세요.', maps: 2, done: 0 });
  await page.evaluate(() => {
    geocode = async p => ({ name: p, lat: p === '주문진' ? 37.89 : 37.78, lng: 128.85 });
    window.kakao = { maps: { services: {}, load: f => f(), LatLng: function () {}, Marker: function () {}, Map: function () {} } }; window.__kakaoBoot();
  }); await wait(page, 500);
  const after = await page.evaluate(() => ({ ready: kakaoReady, diag: window.__kakaoDiag, done: document.querySelectorAll('#detail .map[data-done]').length, leg: (document.querySelector('#detail .leg[data-done]') || {}).textContent || '' }));
  expect(after.ready).toBe(true); expect(after.diag).toBe('ok'); expect(after.done).toBe(2); expect(after.leg).toContain('까지 약');
  expect(errors).toEqual([]);
});
/* 카카오 검색을 흉내 냅니다: 이름이 비슷하면 엉뚱한 곳이라도 돌려주는 실제 동작 그대로 */
const FAKE_KAKAO = () => {
  const P = [['그랜드조선 부산', '부산 해운대구 중동 1405-16', 35.16, 129.16], ['해동용궁사', '부산 기장군 기장읍 시랑리 416', 35.19, 129.22], ['하율이네할머니댁', '경기 가평군 설악면', 37.68, 127.49], ['오죽헌', '강원 강릉시 죽헌동', 37.78, 128.88]];
  const S = { OK: 'OK', ERROR: 'ERROR', ZERO_RESULT: 'ZERO' }; const sq = s => s.replace(/\s/g, '');
  window.kakao = { maps: { load: f => f(), LatLng: function () {}, Marker: function () {}, Map: function () {}, services: { Status: S,
    Places: function () { this.keywordSearch = (q, cb) => { const d = P.filter(x => sq(x[0]).includes(sq(q)) || sq(q).includes(sq(x[0]))).map(x => ({ place_name: x[0], address_name: x[1], road_address_name: '', category_name: '여행 > 장소', y: x[2], x: x[3] })); cb(d, d.length ? S.OK : S.ZERO_RESULT); }; },
    Geocoder: function () { this.addressSearch = (q, cb) => { const ok = /로 \d+$/.test(q); cb(ok ? [{ address_name: q, y: 35.17, x: 129.17 }] : [], ok ? S.OK : S.ZERO_RESULT); }; } } } };
  kakaoReady = true;
};
test('장소: 해운대는 구청이 아니라 해수욕장, 첫 검색에 없으면 한 번 더 찾고, 같은 동네 이름은 여행 지역 것 (v12.9.1)', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '부산 여행', '2099-01-09', '2099-01-10', [ITEM('a', 'plan', '18:00', '부산 해운대')], { place: '부산 해운대' })] });
  await page.evaluate(FAKE_KAKAO);
  const r = await page.evaluate(async () => {
    const S = kakao.maps.services, A = { '부산 해운대': ['부산 해운대구'], '부산 송정': ['부산 강서구 송정동'], '남포동': ['경남 밀양시 남포동', '부산 중구 남포동'] }, K = { '부산 해운대': [['해운대해수욕장', '부산 해운대구 우동']], '부산 송정': [['망산도', '부산 강서구 송정동']], '부산 송정 해수욕장': [['송정해수욕장', '부산 해운대구 송정동'], ['송정해수욕장 주차장', '부산 해운대구 송정동']] };
    const asked = [];
    S.Geocoder = function () { this.addressSearch = (q, cb) => cb((A[q] || []).map(n => ({ address_name: n, y: 35.1, x: 129.1 })), A[q] ? 'OK' : 'ZERO'); };
    S.Places = function () { this.keywordSearch = (q, cb) => { asked.push(q); cb((K[q] || []).map(x => ({ place_name: x[0], address_name: x[1], road_address_name: '', category_name: '여행 > 해수욕장', y: 35.158, x: 129.16 })), K[q] ? 'OK' : 'ZERO'); }; };
    const out = {}; for (const q of ['부산 해운대', '부산 송정', '남포동']) { const x = await placeLookup(q, { region: '부산' }); out[q] = x.match.name + '/' + x.match.addr; if (q === '부산 송정') out.list = x.list.map(y => y.name).join(); }
    out.asked = asked.join(); openTrip('t1'); selDay(0); await new Promise(r => setTimeout(r, 900)); out.go = (geoCache['부산 해운대'] || geoCache['해운대해수욕장'] || {}).name; return out;
  });
  expect(r['부산 해운대']).toBe('해운대해수욕장/부산 해운대구 우동'); expect(r['부산 송정']).toBe('송정해수욕장/부산 해운대구 송정동'); expect(r['남포동']).toBe('남포동/부산 중구 남포동');
  expect(r.list, '덧붙인 검색은 고를 때만 쓰고 후보 목록은 그대로').toBe('망산도'); expect(r.asked).toBe('부산 해운대,부산 송정,부산 송정 해수욕장,남포동'); expect(r.go).toBe('해운대해수욕장');
  expect(errors).toEqual([]);
});
test('로그인: 엔터로도 되고, PC 에는 Face ID 안내가 없다 (v12.10.0)', async ({ page }) => {
  await page.goto('/index.html?test=0'); await expect(page.locator('#login.active')).toBeVisible(); await page.waitForFunction(() => window.FB && FB.saveTrip && !document.getElementById('aEmail').readOnly);
  await page.evaluate(() => { window.__in = []; FB.login = async (e, p) => { __in.push([e, p.length]); throw { code: 'auth/invalid-credential' }; }; });
  await expect(page.locator('#loginHint')).toBeHidden(); await page.fill('#aEmail', 'a@example.com'); await page.fill('#aPw', 'sample-77'); await page.press('#aPw', 'Enter');
  await expect(page.locator('#authErr')).toContainText('올바르지 않'); expect(await page.evaluate(() => __in)).toEqual([['a@example.com', 9]]); expect(page.url()).not.toContain('sample');
});
test.describe('아이폰', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1' });
  test('Face ID: 로그인에 성공했을 때만 암호 저장을 부르고, 비밀번호는 밖으로 나가지 않는다 (v12.10.0)', async ({ page }) => {
    const errors = [], out = []; page.on('pageerror', e => errors.push(String(e))); page.on('request', r => { if (/sample-77/.test(r.url() + (r.postData() || '')) && !r.url().startsWith('about:')) out.push(r.url()); });
    await page.goto('/index.html?test=0'); await page.waitForFunction(() => window.FB && FB.saveTrip && !document.getElementById('aEmail').readOnly);
    await page.evaluate(() => { window.__sub = 0; const f = $('authForm'), o = f.submit.bind(f); f.submit = () => { __sub++; o(); }; window.__bad = true; FB.touch = () => {}; FB.isAdmin = async () => false;
      FB.login = async e => { if (__bad) throw { code: 'auth/invalid-credential' }; onAuthed({ uid: 'u1', email: e, displayName: '시험', emailVerified: true }, { name: '시험' }); onTrips([]); }; });
    await expect(page.locator('#loginHint')).toContainText('Face ID'); await page.fill('#aEmail', 'a@example.com'); await page.fill('#aPw', 'sample-77');
    await page.waitForTimeout(500); await expect(page.locator('#login.active')).toBeVisible();   /* 손으로 적는 동안에는 저절로 로그인하지 않습니다 */
    await page.click('#authBtn'); await expect(page.locator('#authErr')).toContainText('올바르지 않'); expect(await page.evaluate(() => __sub)).toBe(0);
    await page.evaluate(() => { __bad = false; return doAuth(true); }); await expect(page.locator('#login')).not.toHaveClass(/active/);
    expect(await page.evaluate(() => __sub)).toBe(1); await page.waitForTimeout(1700); expect(await page.evaluate(() => $('aPw').value)).toBe('');
    expect(new URL(page.url()).pathname).toBe('/index.html'); expect(out).toEqual([]); expect(errors).toEqual([]);
  });
});
test('로그인 도움: 두 번 틀리면 도움이 나오고, 비밀번호·이메일·메일 문제마다 끝까지 갈 길이 있다 (v12.11.0)', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(String(e))); await openLogin(page);
  await page.evaluate(() => { window.__r = []; FB.login = async () => { throw { code: window.__code || 'auth/invalid-credential' }; }; FB.resetPw = async e => { __r.push(e); }; window.__code = 'auth/network-request-failed'; });
  const miss = async () => { await page.fill('#aEmail', 'a@example.com'); await page.fill('#aPw', 'sample-77'); await page.click('#authBtn'); await expect(page.locator('#authErr .err')).toBeVisible(); };
  await miss(); await miss(); await expect(page.locator('#authErr .btn')).toHaveCount(0);   /* 연결 오류는 세지 않습니다 */
  await page.evaluate(() => { __code = ''; }); await miss(); await expect(page.locator('#authErr .btn')).toHaveCount(0); await miss();
  await page.click('#authErr .btn'); await expect(page.locator('#ovc h3')).toHaveText('무엇이 안 되나요?'); await page.click('#ovc >> text=비밀번호를 몰라요');
  await expect(page.locator('#lhMail')).toHaveValue('a@example.com'); await page.fill('#lhMail', '주소아님'); await page.click('#lhSend'); await expect(page.locator('#lhMsg')).toContainText('확인해'); expect(await page.evaluate(() => __r)).toEqual([]);
  await page.fill('#lhMail', 'b@example.com'); await page.click('#lhSend'); await expect(page.locator('#lhMsg')).toContainText('가입한 이메일이라면'); expect(await page.evaluate(() => __r)).toEqual(['b@example.com']);
  await page.click('#ovc >> text=메일이 안 와요'); await page.click('#ovc >> text=그래도 안 와요'); await expect(page.locator('#ovc')).toContainText('초대 링크를 다시'); await page.click('#ovc >> text=뒤로');
  await page.click('#ovc >> text=이메일도 몰라요'); await page.click('#ovc >> text=그래도 모르겠어요'); await page.locator('#ovc').getByRole('button', { name: '새로 가입하기' }).click(); await expect(page.locator('#tabSignup')).toHaveClass(/on/); await expect(page.locator('#resetLink')).toBeHidden(); expect(errors).toEqual([]);
});
test('마지막 이메일: 가려서 보여 주고, 쓰기·지우기가 된다 (v12.11.0)', async ({ page }) => {
  await openLogin(page); await expect(page.locator('#loginHint')).toBeHidden();
  await page.evaluate(() => { FB.touch = () => {}; FB.isAdmin = async () => false; onAuthed({ uid: 'u1', email: 'grandma@example.com', displayName: '시험', emailVerified: true }, { name: '시험' }); onTrips([]); onSignedOut(); });
  const h = page.locator('#loginHint'); await expect(h).toContainText('gr***'); await expect(h).not.toContainText('grandma'); await h.getByText('이 이메일 쓰기').click();
  await expect(page.locator('#aEmail')).toHaveValue('grandma@example.com'); await expect(page.locator('#aPw')).toBeFocused();
  await page.evaluate(() => authMode('signup')); await expect(h).toBeHidden(); await page.evaluate(() => authMode('login')); await h.getByText('지우기').click(); await expect(h).toBeHidden(); expect(await page.evaluate(() => localStorage.getItem('gbj_last_mail'))).toBeNull();
});
test('예전 자리 이어 주기: 만든 사람만, 먼저 들어온 사람만 고르고 한 번 더 확인한다 (v12.11.0)', async ({ page }) => {
  const M = (uid, nm, joinedAt) => ({ uid, n: nm[0], nm, joinedAt });
  const errors = await boot(page, { trips: [TRIP('t1', '가을 여행', '2027-11-10', '2027-11-11', [], { members: [M('u1', '연세아빠', '2026-10-01'), M('old', '할머니', '2026-10-02'), M('kid', '막내', '2026-12-20'), M('fresh', '할머니', '2026-12-24')], memberUids: ['u1', 'old', 'kid', 'fresh'] })] });
  await page.evaluate(() => { window.__link = []; window.__bad = true; FB.linkSeat = async (...a) => { if (__bad) throw new Error('x'); __link.push(a); const t = trip('t1'); t.members = t.members.filter(m => m.uid !== a[1]); t.memberUids = t.memberUids.filter(u => u !== a[1]); }; openTrip('t1'); openMemberProfile('old'); });
  await expect(page.locator('#ovc')).not.toContainText('이어 주기');   /* 가장 먼저 들어온 사람에게는 이어 줄 예전 자리가 없습니다 */
  await page.evaluate(() => openMemberProfile('fresh')); await page.click('#ovc >> text=예전 자리에 이어 주기'); await expect(page.locator('#ovc .mrow')).toHaveCount(2); await expect(page.locator('#ovc .mrow').first()).toContainText('할머니');
  await page.locator('#ovc .mrow').first().click(); await expect(page.locator('#ovc')).toContainText('같은 사람인가요'); await page.click('#seatBtn'); await expect(page.locator('#seatMsg')).toContainText('바뀐 것은 없어요');
  await page.evaluate(() => { __bad = false; }); await page.click('#seatBtn'); await expect(page.locator('#toast')).toContainText('함께 가는 사람 3명'); expect(await page.evaluate(() => __link)).toEqual([['t1', 'old', 'fresh']]); await expect(page.locator('#ovc .mrow')).toHaveCount(3);
  await page.evaluate(() => { trip('t1').owner = 'kid'; openMemberProfile('fresh'); }); await expect(page.locator('#ovc')).not.toContainText('이어 주기'); expect(errors).toEqual([]);
});
test.describe('카카오톡 안', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 25.8.0' });
  test('Safari 로 넘길 때 초대 주소를 지키고, 안 열리면 주소 복사를, 원하면 그대로 계속한다 (v12.11.0)', async ({ page }) => {
    await page.goto('/index.html?test=0#invite=' + 'a'.repeat(40)); await page.waitForFunction(() => window.FB && FB.saveTrip); const h = page.locator('#loginHint');
    await expect(h).toContainText('카카오톡 안'); const src = await page.evaluate(() => openOutside.toString()); expect(src).toContain('encodeURIComponent(location.href)');
    await h.getByText('Safari로 열기').click(); await expect(h).toContainText('안 열렸나요', { timeout: 5000 }); await expect(h.getByText('주소 복사')).toBeVisible(); expect(page.url()).toContain('#invite=' + 'a'.repeat(40));
    await h.getByText('여기서 계속하기').click(); await expect(h).toContainText('Face ID'); expect(await page.evaluate(() => canAddHome())).toBe(false);
  });
});
test.describe('아이폰 홈 화면', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1' });
  test('홈 화면 추가: 여행이 있는 홈에 한 줄, 괜찮아요를 누르면 다시 안 뜬다 (v12.11.0)', async ({ page }) => {
    const errors = await boot(page, { trips: [TRIP('t1', '가을 여행', '2027-11-10', '2027-11-11', [])] }); await page.evaluate(() => switchTab('today'));
    await page.click('#homeTip >> text=방법 보기'); await expect(page.locator('#ovc .lh-steps li')).toHaveCount(3); await expect(page.locator('#ovc')).toContainText('다시 로그인'); await page.click('#ovc >> text=알겠어요');
    await page.click('#homeTip >> text=괜찮아요'); await expect(page.locator('#homeTip')).toHaveCount(0); await page.evaluate(() => rerender()); await expect(page.locator('#homeTip')).toHaveCount(0);
    await page.evaluate(() => openAccount()); await expect(page.locator('#ovc')).toContainText('홈 화면에 추가하기'); expect(errors).toEqual([]);
  });
});
test('메일 인증: 보내기 전에는 보냈다고 하지 않고, 실패를 알리고, 참여와 새 여행은 인증 없이 된다 (v12.9.4)', async ({ page }) => {
  const errors = await boot(page); const code = 'a'.repeat(40);
  await page.evaluate(() => { ME.verified = false; ME.email = 'family.long.address@example.com'; window.__sent = 0; window.__ok = false; window.__err = null; window.__joined = [];
    Object.assign(window.FB, { sendVerify: async () => { if (window.__err) throw Object.assign(new Error('x'), { code: window.__err }); window.__sent++; }, refreshVerified: async () => window.__ok, joinTrip: async c => { window.__joined.push(c); } }); });
  await page.evaluate(c => { joinPrompt(); $('jCode').value = c; }, code);
  await page.click('#joinBtn'); const box = page.locator('#vfBox');
  await expect.poll(() => page.evaluate(() => __joined)).toEqual([code]);
  await page.evaluate(() => openCreateTrip()); await expect(page.locator('#ovc')).not.toContainText('인증');
  await page.evaluate(() => { TRIPS = [{ id: 't9', title: '우리', place: '부산', owner: 'u1', start: '2099-01-01', end: '2099-01-01', days: [], members: [{ uid: 'u1', n: '연' }], memberUids: ['u1'] }]; curTrip = 't9'; openShare(); TRIPS = []; });
  await expect(box).toContainText('초대하려면 메일 인증이 필요해요'); await expect(box).not.toContainText('보냈어요'); expect(await page.evaluate(() => __sent)).toBe(0);
  await page.evaluate(() => { window.__err = 'auth/network-request-failed'; }); await box.getByRole('button', { name: '인증 메일 보내기' }).click();
  await expect(box).toContainText('메일을 보내지 못했어요'); await expect(box).toContainText('인터넷 연결');
  await page.evaluate(() => { window.__err = 'auth/user-token-expired'; }); await box.getByRole('button', { name: '다시 보내기' }).click(); await expect(box).toContainText('user-token-expired');
  await page.evaluate(() => { window.__err = null; }); await box.getByRole('button', { name: '다시 보내기' }).click();
  await expect(box).toContainText('인증 메일을 보냈어요'); await expect(box).toContainText('에 보냄'); await expect(box.getByRole('button', { name: /다시 보내기/ })).toBeDisabled(); expect(await page.evaluate(() => __sent)).toBe(1);
  await box.getByRole('button', { name: '인증했어요' }).click(); await expect(box).toContainText('아직 인증되지 않았어요');
  await box.getByRole('button', { name: '주소가 틀렸어요' }).click(); await expect(box).toContainText('다른 주소로 다시 가입할까요?'); await box.getByRole('button', { name: '돌아가기' }).click();
  await page.evaluate(() => { closeOv(); needVerify(); }); await expect(box).toContainText('인증 메일을 보냈어요');
  await page.evaluate(() => { window.__ok = true; document.dispatchEvent(new Event('visibilitychange')); });
  await expect(box).toBeHidden(); expect(await page.evaluate(() => ME.verified)).toBe(true); expect(errors).toEqual([]);
});
test('장소: 서면은 충남이 아니라 여행 지역 부산에서 찾고, 못 찾으면 원래 결과를 쓴다 (v12.9.3)', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '부산 여행', '2099-01-09', '2099-01-10', [ITEM('a', 'plan', '18:00', '서면 구경')], { place: '부산 해운대' })] });
  await page.evaluate(FAKE_KAKAO);
  const r = await page.evaluate(async () => {
    const S = kakao.maps.services, asked = [], A = { '서면': '충남 서천군 서면', '명동': '서울 중구 명동' }, K = { '부산 서면': ['서면시장', '서면역 부산1호선', '부산서면우체국', '서면교차로'] };
    S.Geocoder = function () { this.addressSearch = (q, cb) => { asked.push(q); cb(A[q] ? [{ address_name: A[q], y: 36.1, x: 126.6 }] : [], A[q] ? 'OK' : 'ZERO'); }; };
    S.Places = function () { this.keywordSearch = (q, cb) => cb((K[q] || []).map((n, i) => ({ place_name: n, address_name: '부산 부산진구 부전동 ' + i, road_address_name: '', category_name: '교통 > 장소', y: 35.157 + i / 1e4, x: 129.059 })), K[q] ? 'OK' : 'ZERO'); };
    const show = async q => { const x = await placeLookup(q, { region: '부산 해운대' }); return x.match && x.match.addr; }, o = { a: await show('서면'), b: await show('명동'), asked: asked.join() };
    openTrip('t1'); selDay(0); await new Promise(r => setTimeout(r, 900)); o.map = [...document.querySelectorAll('#detail .map[data-done]')].map(m => m.dataset.place).join(); return o;
  });
  expect(r).toEqual({ a: '부산 부산진구 부전동', b: '서울 중구 명동', asked: '서면,부산 서면,명동,부산 명동', map: '서면' });
  expect(errors).toEqual([]);
});
test('장소: 제목만 적어도 지도가 나오고, 우리만 아는 곳은 틀린 지도 대신 주소를 적게 한다 (v12.6.0)', async ({ page }) => {
  const t = TRIP('t1', '부산 여행', '2099-01-09', '2099-01-10', [ITEM('a', 'stay', '10:00', '조선호텔 그랜드조선 부산'), ITEM('b', 'plan', '13:00', '점심'), { ...ITEM('c', 'plan', '15:00', '할머니댁 들르기', '할머니댁'), map: true }, ITEM('d', 'plan', '18:00', '해동용궁사')], { place: '부산 해운대' });
  const errors = await boot(page, { trips: [t] });
  await page.evaluate(FAKE_KAKAO); await page.evaluate(() => { openTrip('t1'); selDay(0); }); await wait(page, 900);
  const maps = () => page.evaluate(() => [...document.querySelectorAll('#detail .map[data-done]')].map(m => m.dataset.place));
  expect(await maps()).toEqual(['그랜드조선 부산', '해동용궁사']);
  expect(await page.locator('#detail .nomap').count(), '점심과 할머니댁').toBe(2);
  expect(await page.evaluate(() => TRIPS[0].days[0].items[0].place), '찾은 이름은 저장하지 않음').toBe('');
  await page.locator('#detail .nomap button').last().click(); await wait(page, 900);
  await expect(page.locator('.psugg .own')).toContainText('그대로 쓰기');
  await page.locator('.psugg .own').click(); await page.locator('.pnote button').click();
  await page.locator('.paddr input').fill('해운대구 해운대로 264'); await wait(page, 700);
  await expect(page.locator('.pnote')).toContainText('주소를 찾았어요');
  await page.locator('.paddr input').fill(''); await wait(page, 200);
  await page.locator('.paddr input').fill('해운대구 해운대로 264'); await wait(page, 600);
  await page.locator('#eDone button, #eDone').first().click(); await wait(page, 2600);
  await page.evaluate(() => { TRIPS = [window.__saved.at(-1)]; rerender(); }); await wait(page, 700);   // 서버가 돌려준 것처럼
  const saved = await page.evaluate(() => TRIPS[0].days[0].items.find(i => i._id === 'c'));
  expect(saved.addr).toBe('해운대구 해운대로 264'); expect(saved.geo).toBeUndefined();
  expect(await maps()).toContain('할머니댁');
  await page.evaluate(() => openAddItem(0)); await page.locator('#aMore summary').click();
  await page.locator('#aPlace').fill('오죽헌'); await wait(page, 800);
  expect(await page.locator('.psugg .own').count(), '확실한 이름이면 그대로 쓰기를 권하지 않음').toBe(0);
  await page.locator('.psugg .ps').first().click(); await wait(page, 300);
  await expect(page.locator('.pnote')).toContainText('오죽헌');
  expect(errors).toEqual([]);
});
test('추억: 최근 여행책이 맨 위, 지난 책은 아래. 다른 여행의 사진은 그 여행책에서 올라간다 (v12.6.0)', async ({ page }) => {
  const old = (id, title, ym) => TRIP(id, title, ym + '-02', ym + '-03', [ITEM(id + 'a', 'plan', '10:00', '해변')]);
  const all = ['2020-01', '2020-03', '2020-05', '2020-07', '2020-09', '2021-01', '2021-03', '2021-05', '2021-07'].map((m, i) => old('p' + i, '여행 ' + i, m));
  const errors = await boot(page, { trips: all });
  await page.evaluate(() => switchTab('history')); await wait(page, 500);
  const h = page.locator('#history');
  expect(await h.evaluate(e => e.querySelector('.mb .l').firstElementChild.className)).toContain('bk');
  await expect(h.locator('.l .bk')).toContainText('여행 8'); await expect(h.locator('.l .bk')).toContainText('2021년 7월 2일–3일');
  expect(await h.locator('.shelf > button').count()).toBe(6);
  await h.getByText('2권 더 보기').click(); expect(await h.locator('.shelf > button').count()).toBe(8); await expect(h).toContainText('다녀온 여행은 여기까지예요');
  expect(await h.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  for (const x of await h.locator('.hd h3').all()) expect(Math.abs((await x.boundingBox()).x - (await h.locator('.l .bk').boundingBox()).x), '구역 제목은 책과 같은 줄').toBeLessThan(2);
  await page.evaluate(() => openAlbum('p2')); await wait(page, 400);
  expect(await page.evaluate(() => memTrip().id), '여행책에서 올리면 그 여행에').toBe('p2');
  expect(await page.locator('#album #bookFile').count()).toBe(1);
  await page.evaluate(() => { switchTab('history'); }); await wait(page, 300);
  expect(await page.evaluate(() => memTrip().id)).toBe('p8');
  await page.evaluate(() => { TRIPS = []; TRIPS_READY = true; renderHistory(); });
  await expect(h).toContainText('첫 여행 만들기');
  expect(errors).toEqual([]);
});

/* 아이폰은 모양을 지정하지 않은 날짜·시간·선택 칸을 제멋대로 넓고 높게 그립니다(30px 넘침·겹침, 2026-12-22 사진).
   크롬에서는 멀쩡해 보이므로, '기본 모양을 껐는지'와 크기를 함께 잽니다. */
test('입력칸: 모든 입력 화면에서 칸 높이가 같고, 넘치거나 겹치지 않는다 (v12.6.1)', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '여행', '2099-01-09', '2099-01-10', [ITEM('a', 'plan', '10:00', '산책')]), TRIP('t2', '지난 여행', '2020-01-09', '2020-01-10', [ITEM('b', 'plan', '10:00', '바다')], { status: 'done' })] });
  await page.evaluate(() => { openTrip('t1'); });
  const seg = { date: '2099-01-09', time: '09:15', from: '김포', to: '부산', outDate: '2099-01-10', outTime: '11:00' };
  const kinds = ['flight', 'stay', 'rentcar', 'ticket', 'etc'].map(k => [k, s => { openPhotoAdd(0); ocrKind = s.k; ocrForm([s.seg, s.seg]); }, { k, seg }]);
  const all = [['추가', () => { openAddItem(0); $('aMore').open = true; }], ['수정', () => openEditItem('a')], ['복제', () => openClone()], ['여행 수정', () => openEditTrip()], ['AI 짜기', () => openPlanWizard()], ...kinds];
  /* 이름표와 나란한 칸은 가운데에, 분류는 PC 에서도 세 개씩 (v12.6.2) */
  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await page.evaluate(() => { const d = document.createElement('div'); d.className = 'region-picker'; d.innerHTML = '<label>지역</label><select class="input"></select>'; $('detail').append(d); const r = d.getBoundingClientRect(), q = d.lastChild.getBoundingClientRect(); d.remove(); return Math.abs((q.top - r.top) - (r.bottom - q.bottom)); })).toBeLessThan(2);
  await page.evaluate(() => openAddItem(0)); await wait(page, 60);
  expect(await page.evaluate(() => new Set([...document.querySelectorAll('#ovc .cat-pick .cp')].map(b => Math.round(b.getBoundingClientRect().left))).size)).toBe(3);
  for (const width of [393, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(d => document.documentElement.classList.toggle('dark', d), width === 320); /* 어두운 화면도 함께 */
    for (const [name, open, arg] of all) {
      await page.evaluate(() => closeOv()); await page.evaluate(open, arg); await wait(page, 60);
      const bad = await page.evaluate(() => { const o = $('ovc').getBoundingClientRect(), out = [], L = [...document.querySelectorAll('#ovc :is(input,select).input')].filter(e => e.offsetHeight).map(e => [e, e.getBoundingClientRect(), getComputedStyle(e)]);
        L.forEach(([e, r, c], i) => { const n = e.id || e.className; if (c.appearance !== 'none' || c.boxSizing !== 'border-box') out.push(n + ' 기본 모양'); if (e.offsetHeight !== 48) out.push(n + ' 높이 ' + e.offsetHeight); if (parseFloat(c.fontSize) < 16) out.push(n + ' 글자 작음'); if (/date|time/.test(e.type) && c.display !== 'flex') out.push(n + ' 아이폰에서 글자가 위로 붙음'); if (e.tagName === 'SELECT' && c.backgroundRepeat !== 'no-repeat') out.push(n + ' 화살표 반복'); if (r.right > o.right - 16) out.push(n + ' 넘침');
          L.slice(i + 1).forEach(([, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(n + ' 겹침'); }); }); return out; });
      expect(bad, name + ' ' + width).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});
test('사진·직접 추가: 서버를 기다리지 않고 바로 보이고, 실패해도 사라지지 않으며, 못 읽은 값은 지어내지 않는다 (v12.6.1)', async ({ page }) => {
  const errors = await boot(page, { trips: [TRIP('t1', '여행', '2099-01-09', '2099-01-10', [])] });
  await page.evaluate(() => { openTrip('t1'); const save = FB.saveTrip; FB.saveTrip = async t => { const c = TravelCore.clone(t); await new Promise(r => setTimeout(r, 1500)); return save(c); };
    FB.readImage = async () => ({ kind: 'flight', items: [{ date: '2099-01-09', time: '', from: '출발지 미상', to: '부산', resv: 'AB12', endTime: '확인 필요' }] });
    openPhotoAdd(0); runOCR({ target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } }); });
  await expect(page.locator('#sg0t')).toHaveValue('부산');
  expect(await page.evaluate(() => ['f', 'h', 'a'].map(k => $('sg0' + k).value))).toEqual(['', '', '']);
  const go = page.locator('#ocrOut > .btn.brand');
  await go.click(); await expect(page.locator('#toast')).toContainText('출발 시각을 골라 주세요');
  await page.locator('#sg0h').fill('09:15'); await page.locator('#sg0f').fill('김포');
  await page.evaluate(() => { const b = document.querySelector('#ocrOut > .btn.brand'); b.click(); b.click(); });
  await expect(page.locator('#detail')).toContainText('김포 → 부산', { timeout: 700 });
  expect(await page.evaluate(() => window.__saved.length), '아직 저장 전인데 보임').toBe(0);
  await page.evaluate(() => { const t = TravelCore.clone(TRIPS); t[0].days[0].items = []; onTrips(t); });
  await expect(page.locator('#detail')).toContainText('김포 → 부산');
  await expect.poll(() => page.evaluate(() => window.__saved.length), { timeout: 4000 }).toBe(1);
  expect(await page.evaluate(() => window.__saved[0].days[0].items.length), '두 번 눌러도 한 건').toBe(1);
  await page.evaluate(() => { window.__fail = true; openAddItem(0); $('aTitle').value = '산책'; saveAddItem(); });
  await expect(page.locator('.unsv')).toHaveText('아직 저장 안 됨', { timeout: 4000 }); await expect(page.locator('#detail')).toContainText('산책');
  await page.evaluate(() => { window.__fail = false; return saveAgain(); });
  expect(await page.locator('.unsv').count()).toBe(0);
  expect(errors).toEqual([]);
});

test('항공편: 도시 지도 대신 두 공항과 시각이 나오고, 길찾기는 출발 공항, 비는 시간은 도착부터 (v12.7.0)', async ({ page }) => {
  const day = n => { const d = new Date(Date.now() + n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const fly = { ...ITEM('f1', 'transport', '09:15', '제주 → 부산', '부산'), sub: '예약번호 56KULG · 도착 10:30', map: true };
  const errors = await boot(page, { trips: [TRIP('trip1', '부산', day(20), day(21), [fly, { ...ITEM('h1', 'stay', '15:00', '해운대 호텔', '해운대 호텔'), map: true }, { ...ITEM('c1', 'transport', '18:00', '숙소 → 식당 (자가용)', '광안리'), map: true }])] });
  await page.evaluate(() => { openTrip('trip1'); selDay(0); window.__go = []; kakaoRoute = p => window.__go.push(p); });
  const f = page.locator('#detail .stop[data-id="f1"]');
  await expect(f.locator('.ride')).toContainText('제주공항'); await expect(f.locator('.ride')).toContainText('김해공항'); await expect(f.locator('.ride')).toContainText('1시간 15분');
  await expect(f.locator('.map')).toHaveCount(0); await expect(f.locator('.mk use')).toHaveAttribute('href', '#i-plane'); await expect(f.locator('.pl.shut')).toBeHidden();
  await expect(page.locator('#detail .stop[data-id="h1"] :is(.map,.nomap)')).toHaveCount(1); await expect(page.locator('#detail .stop[data-id="c1"] :is(.map,.nomap)')).toHaveCount(1);
  await expect(page.locator('#detail')).toContainText('4시간 30분 비어 있어요');
  const leg = page.locator('#detail .leg').first(); await expect(leg).toHaveAttribute('data-from', '김해국제공항');
  await f.locator('.go2').click(); await expect.poll(() => page.evaluate(() => window.__go)).toEqual(['제주국제공항']);
  await f.locator('.rh').click(); await expect(f.locator('.pl.shut')).toHaveText('10:30 도착');
  for (const w of [320, 393, 1440]) { await page.setViewportSize({ width: w, height: 852 }); await page.evaluate(() => { openRows = {}; renderDetail(); });
    expect(await page.evaluate(() => { const r = document.querySelector('.ride').getBoundingClientRect(); return [...document.querySelectorAll('.ride *')].filter(e => e.getBoundingClientRect().right > r.right + 1).length; }), '넘침 ' + w).toBe(0); }
  /* 틀리게 알아봤을 때 직접 고치기 */
  await page.evaluate(() => openEditItem('f1')); await page.locator('#eWay').selectOption('car'); await page.locator('#eDone .btn').click();
  await expect.poll(() => page.evaluate(() => (window.__saved.at(-1) || { days: [{ items: [{}] }] }).days[0].items[0].way)).toBe('car');
  expect(errors).toEqual([]);
});

test('투어: 링크만 넣으면 다음 할 일을 알려 주고, 상품 글을 넣으면 확인 뒤 한 줄로 들어간다 (v12.7.0)', async ({ page }) => {
  const day = n => { const d = new Date(Date.now() + n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const errors = await boot(page, { trips: [TRIP('trip1', '부산', day(20), day(21), [ITEM('p1', 'plan', '20:00', '야경')])] });
  await page.evaluate(() => { window.__kind = []; FB.readText = async (t, k) => { window.__kind.push(k); return { name: '[부산] 스카이캡슐 · 감천문화마을 투어', meet: [{ place: '부산역 1번 출구', time: '08:40', drop: '18:00' }, { place: '해운대역 5번 출구', time: '09:40', drop: '19:10' }], early: 10, course: [{ name: '스카이캡슐', min: 180 }, { name: '감천문화마을', min: 70 }], meal: '점심은 각자 먹어요', tel: '' }; };
    openTrip('trip1'); openAddItem(1); });
  await page.locator('.add-alt button', { hasText: '문자·투어 붙여넣기' }).click();
  await page.locator('#pbox').fill('https://experiences.myrealtrip.com/products/3881177');
  await expect(page.locator('#pgo')).toContainText('링크만으로는 내용을 읽을 수 없어요'); await expect(page.locator('#pgo')).not.toContainText('AI로 정리하기');
  /* 휴대폰은 캡처 여러 장으로 — 못 읽으면 다음 할 일을 알려 줍니다 */
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), shot = n => ({ name: n, mimeType: 'image/png', buffer: png });
  await page.evaluate(() => { window.__rt = FB.readText; FB.readText = async (t, k, f) => { window.__pics = [k, f.length]; return {}; }; });
  await page.locator('#tuFiles').setInputFiles([shot('a.png'), shot('b.png')]);
  await expect(page.locator('#pstat')).toContainText('투어 내용을 찾지 못했어요'); expect(await page.evaluate(() => window.__pics)).toEqual(['tour', 2]);
  await page.evaluate(() => { FB.readText = window.__rt; });
  await page.locator('#pbox').fill('부산 스카이캡슐 투어 코스 만나는 장소 하차 안내 '.repeat(20));
  await page.locator('#pgo button', { hasText: 'AI로 정리하기' }).click();
  await expect(page.locator('#ovc h3')).toHaveText('투어를 읽었어요'); expect(await page.evaluate(() => window.__kind)).toEqual(['tour']);
  await expect(page.locator('.dayp .on')).toHaveCount(1); await expect(page.locator('.meet .on')).toHaveCount(0);
  await page.locator('#tuDone .btn').click(); await expect(page.locator('#toast')).toContainText('만나는 곳을 골라 주세요'); expect(await page.evaluate(() => window.__saved.length)).toBe(0);
  await page.locator('.meet button', { hasText: '해운대역' }).click(); await page.locator('#tuDone .btn').click();
  const it = await page.evaluate(async () => { for (let i = 0; i < 40 && !window.__saved.length; i++) await new Promise(r => setTimeout(r, 50)); return window.__saved.at(-1).days[1].items[0]; });
  expect([it.cat, it.time, it.title, it.place, it.sub, it.tour.link, it.tour.course.length]).toEqual(['ticket', '09:40', '스카이캡슐, 감천문화마을 투어', '해운대역 5번 출구', '19:10에 내려요', 'https://experiences.myrealtrip.com/products/3881177', 2]);
  await page.evaluate(() => selDay(1));
  const row = page.locator('#detail .stop', { hasText: '스카이캡슐, 감천' });
  await expect(row.locator('.tm')).toContainText('투어'); await expect(row.locator('.map')).toHaveCount(1); await expect(row.locator('.crs li')).toHaveCount(2);
  await expect(row).toContainText('출발 10분 전까지 오세요'); await expect(row).toContainText('상품 보기'); await expect(row).not.toContainText('이용권');
  expect(errors).toEqual([]);
});
