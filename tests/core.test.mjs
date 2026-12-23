/* 순수 데이터 계층(release-core.js) 단위 시험 — 외부 연결 없이 node 만으로 돕니다.
   실행: node tests/core.test.mjs  (실패하면 종료 코드 1 → 배포 중단) */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const require = createRequire(import.meta.url);
const C = require(path.join(root, 'assets/release-core.js'));

let pass = 0, fail = 0;
function test(name, fn) { try { fn(); pass++; console.log('  ✓', name); } catch (e) { fail++; console.log('  ✗', name, '\n     ', e.message); } }
const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((msg || '값이 다름') + `\n      기대: ${y}\n      실제: ${x}`); };
const throws = (fn, re) => { try { fn(); } catch (e) { if (re && !re.test(e.message)) throw new Error('다른 오류: ' + e.message); return; } throw new Error('오류가 나야 하는데 통과함'); };
const it = (id, time, extra = {}) => ({ _id: id, cat: 'plan', time, title: id, place: '', sub: '', comments: [], ...extra });

console.log('release-core 단위 시험');

/* ── 3자 병합: 동시 편집에서 남의 변경이 사라지지 않는가 ── */
test('동시 추가: 내가 b, 남이 x → a, x, b 모두 남는다', () => {
  const base = { days: [{ date: '2026-11-01', items: [it('a', '10:00')] }] };
  const local = { days: [{ date: '2026-11-01', items: [it('a', '10:00'), it('b', '12:00')] }] };
  const remote = { days: [{ date: '2026-11-01', items: [it('a', '10:00'), it('x', '09:00')] }] };
  eq(C.merge(base, local, remote).days[0].items.map(i => i._id), ['a', 'x', 'b']);
});
test('내가 지운 항목은 남이 안 건드렸으면 지워진다', () => {
  const base = { days: [{ date: 'd', items: [it('a', '10:00'), it('b', '11:00')] }] };
  const local = { days: [{ date: 'd', items: [it('a', '10:00')] }] };
  eq(C.merge(base, local, base).days[0].items.map(i => i._id), ['a']);
});
test('같은 항목의 같은 값을 서로 다르게 고치면 충돌 오류', () => {
  const base = { days: [{ date: 'd', items: [it('a', '10:00')] }] };
  const local = { days: [{ date: 'd', items: [it('a', '11:00')] }] };
  const remote = { days: [{ date: 'd', items: [it('a', '12:00')] }] };
  throws(() => C.merge(base, local, remote), /다른 구성원이 수정/);
});
test('의견(comments) 동시 추가는 둘 다 남는다', () => {
  const b = { comments: [{ uid: 'u1', text: '1', at: 1 }] };
  const l = { comments: [{ uid: 'u1', text: '1', at: 1 }, { uid: 'u1', text: '2', at: 2 }] };
  const r = { comments: [{ uid: 'u1', text: '1', at: 1 }, { uid: 'u2', text: '3', at: 3 }] };
  eq(C.merge(b, l, r).comments.map(c => c.text), ['1', '3', '2']);
});
test('memberUids(문자열 배열) 동시 추가', () => {
  eq(C.merge({ m: ['a'] }, { m: ['a', 'b'] }, { m: ['a', 'c'] }).m, ['a', 'c', 'b']);
});
/* 2026-10-19 실사용 버그: 서버는 필드를 알파벳순으로 돌려주고 앱은 만든 순서로 들고 있음. 순서만 달라도 "겹침"이 됐음 */
const appOrder = { _id: 'a', cat: 'plan', time: '10:00', title: '속초', place: '', sub: '', by: '나', createdBy: 'u1', comments: [], map: false };
const serverOrder = { _id: 'a', by: '나', cat: 'plan', comments: [], createdBy: 'u1', map: false, place: '', sub: '', time: '10:00', title: '속초' };
test('필드 순서만 다른 기준본·서버본: 혼자 쓰는 여행에서 삭제가 겹침이 되지 않는다', () => {
  const base = { days: [{ date: 'd', items: [appOrder] }] }, remote = { days: [{ date: 'd', items: [serverOrder] }] };
  eq(C.merge(base, { days: [{ date: 'd', items: [] }] }, remote).days[0].items, []);
});
test('필드 순서만 다른 기준본·서버본: 수정도 겹침 없이 반영된다', () => {
  const base = { days: [{ date: 'd', items: [appOrder] }] }, remote = { days: [{ date: 'd', items: [serverOrder] }] };
  const local = { days: [{ date: 'd', items: [{ ...appOrder, time: '11:00' }] }] };
  eq(C.merge(base, local, remote).days[0].items[0].time, '11:00');
});
test('기준본에만 남은 좌표(geo)처럼 undefined 로 비운 값은 없는 것과 같게 본다', () => {
  const base = { days: [{ date: 'd', items: [{ ...serverOrder, geo: undefined }] }] }, remote = { days: [{ date: 'd', items: [serverOrder] }] };
  eq(C.merge(base, { days: [{ date: 'd', items: [] }] }, remote).days[0].items, []);
});
test('진짜 충돌은 여전히 잡는다: 내가 지운 항목을 남이 고쳤으면 겹침', () => {
  const base = { days: [{ date: 'd', items: [serverOrder] }] }, remote = { days: [{ date: 'd', items: [{ ...serverOrder, title: '남이 고침' }] }] };
  throws(() => C.merge(base, { days: [{ date: 'd', items: [] }] }, remote), /다른 구성원이 수정/);
});
test('기준본이 서버본과 같으면 내 변경이 그대로 반영된다 (기준본 없을 때의 대체 경로)', () => {
  const remote = { title: '여행', days: [{ date: 'd', items: [it('a', '10:00'), it('x', '09:00')] }] };
  const local = { title: '여행', days: [{ date: 'd', items: [it('a', '10:00'), it('x', '09:00'), it('b', '12:00')] }] };
  eq(C.merge(remote, local, remote).days[0].items.map(i => i._id), ['a', 'x', 'b']);
});

/* ── 여행 검증 ── */
test('validateTrip: 정상 여행 통과', () => {
  const t = { id: 'abcd1234', title: '여행', place: '강원', start: '2026-11-01', end: '2026-11-02', days: [{ date: '2026-11-01', items: [it('a', '10:00')] }, { date: '2026-11-02', items: [] }] };
  C.validateTrip(t);
});
test('validateTrip: 시간 형식이 틀리면 거부', () => {
  const t = { id: 'abcd1234', title: '여행', start: '2026-11-01', end: '2026-11-01', days: [{ date: '2026-11-01', items: [it('a', '9시')] }] };
  throws(() => C.validateTrip(t), /시간과 분류/);
});
test('dateRange: 90일 초과 거부, 종료일이 앞서면 거부', () => {
  throws(() => C.dateRange('2026-01-01', '2026-06-01'), /90일/);
  throws(() => C.dateRange('2026-01-02', '2026-01-01'), /종료일/);
  eq(C.dateRange('2026-01-01', '2026-01-03').length, 3);
});

/* ── 회원 추천 검증 ── */
test('validateRec: 전화번호·링크·연락 안내 거부', () => {
  const ok = { region: '강원', cat: 'plan', title: '속초 해변', note: '바다가 예쁘고 사람이 적어요', month: 8 };
  C.validateRec(ok);
  throws(() => C.validateRec({ ...ok, note: '연락주세요 010-1234-5678' }), /전화번호/);
  throws(() => C.validateRec({ ...ok, note: '여기 www.naver.com 보세요 정말 좋아요' }), /전화번호|링크/);
  throws(() => C.validateRec({ ...ok, note: '카톡 주세요 정말 좋은 곳이에요' }), /전화번호|링크|연락/);
  throws(() => C.validateRec({ ...ok, cat: 'transport' }), /장소·입장권·숙소/);
  throws(() => C.validateRec({ ...ok, note: '짧음' }), /10~300자/);
});
test('validateRec: 사진은 jpeg 작은 그림만, 사진 번호와 짝이 맞아야', () => {
  const ok = { region: '강원', cat: 'plan', title: '속초 해변', note: '바다가 예쁘고 사람이 적어요', month: 8 };
  eq(C.validateRec({ ...ok, thumbs: ['data:image/jpeg;base64,AAAA'], photoIds: ['p1'] }).photoIds, ['p1']);
  throws(() => C.validateRec({ ...ok, thumbs: ['data:image/png;base64,AAAA'], photoIds: ['p1'] }), /사진/);
  throws(() => C.validateRec({ ...ok, thumbs: ['data:image/jpeg;base64,AAAA'], photoIds: [] }), /사진 정보/);
});

/* ── 소식지 파일 ── */
const news = JSON.parse(readFileSync(path.join(here, 'fixtures/news.json'), 'utf8'));
test('normalizeNews: 시험 소식지 통과, 코스·이용시간 보존', () => {
  const n = C.normalizeNews(news);
  if (!n.courses['강원'] || n.courses['강원'][0].spots.length !== 5) throw new Error('코스 보존 실패');
  if (n.spots['강원'][0].hours !== '09:00~18:00') throw new Error('이용시간 보존 실패');
  if (n.spots['강원'][0].pet !== true) throw new Error('반려동물 판정 보존 실패');
});
test('normalizeNews: 옛 형식(코스·상세 없음)도 통과', () => {
  const n = C.normalizeNews({ festivals: [], spots: { 서울: [{ id: 1, title: 'x' }] } });
  eq(Object.keys(n.courses), []);
  eq(n.spots['서울'][0].hours, '');
});
test('discoveryFor: 쇼핑(38)·숙박(32)·코스(25) 제외, 코스 목록 반환', () => {
  const n = C.normalizeNews({ ...news, spots: { 강원: [...news.spots['강원'], { id: 's1', title: '쇼핑', contentTypeId: '38' }] } });
  const d = C.discoveryFor(n, '강원', '20261019');
  if (d.places.some(p => p.contentTypeId === '38')) throw new Error('쇼핑이 섞임');
  if (d.courses.length !== 1) throw new Error('코스 누락');
  if (d.festivals.length !== news.festivals.filter(f => f.region === '강원').length) throw new Error('축제 수 다름');
});
test('discoveryFor: 수련관·홍보관 같은 곳은 대표 명소가 아니면 거르고, 자료가 갖춰진 곳을 앞에 둔다 (레드팀 2026-10-26)', () => {
  const n = C.normalizeNews(news);
  const d = C.discoveryFor(n, '강원', '20261019');
  if (d.places.some(p => /수련관/.test(p.title))) throw new Error('청소년수련관이 걸러지지 않음');
  const first12 = d.places.filter(p => String(p.contentTypeId) === '12');
  const thinIdx = first12.findIndex(p => p.id === 'thin1');
  if (thinIdx !== first12.length - 1) throw new Error('자료 없는 장소가 맨 뒤가 아님: ' + thinIdx + '/' + first12.length);
  const food = d.places.filter(p => String(p.contentTypeId) === '39');
  if (!food.length) throw new Error('맛집이 사라짐');
  const withMark = C.discoveryFor(C.normalizeNews({ ...news, spots: { 강원: [{ id: 'm1', title: '설악산청소년수련원 전망대', contentTypeId: '12', img: 'covers/sea1.webp', landmark: '설악산' }] } }), '강원', '20261019');
  if (!withMark.places.length) throw new Error('대표 명소는 이름에 수련원이 있어도 남아야 함');
});
test('discoveryFor: 전통시장(38)은 대표 명소로 찾은 것만 남는다', () => {
  const n = C.normalizeNews({ ...news, spots: { 강원: [...news.spots['강원'], { id: 'mk1', title: '속초관광수산시장', contentTypeId: '38', img: 'covers/sea1.webp', landmark: '속초관광수산시장' }, { id: 'mk2', title: '아무 상가', contentTypeId: '38', img: 'covers/sea1.webp' }] } });
  const d = C.discoveryFor(n, '강원', '20261019');
  if (!d.places.some(p => p.id === 'mk1')) throw new Error('대표 명소 시장이 빠짐');
  if (d.places.some(p => p.id === 'mk2')) throw new Error('일반 쇼핑이 섞임');
});
test('safeImage/safeURL: 위험한 값 거부', () => {
  eq(C.safeImage('javascript:alert(1)'), '');
  eq(C.safeURL('ftp://x'), '');
  eq(C.safeImage('covers/sea1.webp'), 'covers/sea1.webp');
});
if (typeof C.normalizeTrend === 'function') test('normalizeTrend: 형식 밖 값은 null', () => {
  eq(C.normalizeTrend({}), null);
  const t = C.normalizeTrend({ items: { '1': { lv: 3, g: 1.4, up: true } }, madeAt: '2026-10-18' });
  if (!t || !t.items['1'].up) throw new Error('트렌드 항목 보존 실패');
});

test('pickScene: 여행지에 맞는 풍경 — 울산·군산은 산이 아니고, 친구들은 들판이 아니다', () => {
  const S = [['강릉 속초','','2027-01-08','gangneung-winter'],['강원 양양','','2027-07-08','sokcho-summer'],['속초','','2027-10-08','sokcho-winter'],['울산바위','','2027-01-08','sokcho-winter'],['강원 고성','','2027-01-08','sokcho-winter'],['경남 고성','','2027-01-08','south-winter'],['고성 공룡박물관','','2027-01-08','south-winter'],['단양','','2027-10-08','lake'],['가평','','2027-01-08','lake'],['대전','','2027-01-08','city'],['광주','','2027-07-08','city'],['대구 팔공산','','2027-10-08','mount-autumn'],['원주 치악산','','2027-10-08','mount-autumn'],['울산 바닷가','','2027-07-08','sea-summer'],['수원화성','','2027-07-08','heritage'],['강화천문과학관','','2027-07-08','hills-summer'],['대구탕 거리','','2027-07-08','hills-summer'],['우리집','사촌들과 물총 대전','2027-07-08','hills-summer'],['우리집','대구에서 출발하는 여행','2027-07-08','hills-summer'],['삼척','','2027-01-08','sea-winter'],['제주','','2027-07-01','jeju-summer'],['부산','','2026-10-01','busan-winter'],['부산 해운대','','2027-01-10','busan-winter'],['제주','','2027-12-10','jeju-winter'],['한라산','','2027-10-10','jeju-winter'],['여수 밤바다','','2027-04-10','south-summer'],['통영','','2027-11-10','south-winter'],['경주','','2027-10-10','heritage'],['집','우리 공주 생일 여행','2027-07-10','hills-summer'],['춘천','친구 여우도 보고','2027-07-10','lake'],['지리산 둘레길·남원','','2027-10-08','mount-autumn'],['지리산','','2027-04-08','hills-spring'],
    ['서울','','2027-04-10','seoul-spring'],['울산','','2026-10-10','city'],['군산','','2026-10-10','hills-autumn'],['전주 한옥마을','','2027-01-10','heritage'],['우리집','친구들과 하루','2027-07-10','hills-summer'],
    ['다낭','','2027-01-10','sea-summer'],['오사카','','2027-05-10','abroad'],['파리','','2027-05-10','abroad'],['설악산','','2026-10-10','mount-autumn'],['외갓집','강릉 외갓집 가기','2027-01-10','gangneung-winter'],
    ['춘천','서울에서 출발해 세부 일정 정하기','2027-04-10','lake'],['남이섬','','2027-10-10','lake'],['관악산','','2027-10-10','mount-autumn'],['테니스장','','2027-10-10','hills-autumn'],['','','','hills-winter'],['무주 스키장','','2027-03-02','hills-winter']];
  for (const [p, t, d, want] of S) { const got = C.pickScene(p, t, d); if (got !== want) throw new Error(`${p}/${t}/${d}: ${got} (기대 ${want})`); }
});
test('동네 별칭: 서면·동성로는 여행 지역에서 다시 찾고, 체인점과 다른 도시는 그대로 (v12.9.3)', () => {
  const eq = (got, want, why) => { if (got !== want) throw new Error(`${why}: ${got} (기대 ${want})`); };
  const A = addr => ({ name: 'x', addr, lat: 36, lng: 127 }), P = { region: '부산 해운대' };
  eq(C.nearQuery('서면', A('충남 서천군 서면'), A('충남 서천군 서면'), P), '부산 서면', '밖으로 잡히면 다시 찾기');
  eq(C.nearQuery('달맞이', null, null, P), '부산 달맞이', '못 찾았을 때도');
  eq(C.nearQuery('서면', null, A('충남 서천군 서면'), { ...P, title: true }), '부산 서면', '제목이어도 지명이면');
  for (const [q, m, h, o] of [['전포', A('부산 부산진구 전포동'), A('부산 부산진구 전포동'), P], ['김포', A('경기 김포시'), A('경기 김포시'), P], ['대전', A('대전'), A('대전'), P], ['서면', A('충남 서천군 서면'), A('충남 서천군 서면'), {}], ['달맞이', null, null, { ...P, title: true }], ['할머니댁', null, null, P], ['부산 서면', null, null, P], ['서면', null, null, { ...P, picked: true }]]) eq(C.nearQuery(q, m, h, o), '', '다시 찾지 않음 ' + q);
  const K = (name, lat, lng, cat = '식당', addr = '부산 부산진구 부전동 1') => ({ name, addr, cat, lat, lng }), near = [K('서면시장', 35.156, 129.058), K('부산서면우체국', 35.157, 129.059), K('서면역 부산1호선', 35.158, 129.059, '부산1호선'), K('서면교차로', 35.1575, 129.0592)];
  const s = C.nearPlace('서면', [], near, P); eq(s && [s.name, s.addr, s.lat].join(), '서면,부산 부산진구 부전동,35.158', '모여 있으면 역 자리');
  eq(C.nearPlace('동성로', [A('전남 강진군 강진읍 동성로'), { ...A('대구 중구 동성로'), lat: 35.8 }], [], { region: '대구' }).lat, 35.8, '지역의 주소가 먼저');
  eq(C.nearPlace('서면', [], near.slice(0, 3), P), null, '몇 곳 안 되면 고르지 않음');
  eq(C.nearPlace('명동', [], [K('명동칼국수', 35.1, 129.03), K('명동주차장', 35.17, 129.07), K('명동초등학교', 35.2, 129.1), K('명동빌라', 35.15, 129.11)], P), null, '흩어져 있으면 고르지 않음');
  eq(C.nearPlace('별난커피', [], [1, 2, 3, 4].map(i => K('별난커피 서면' + i + '점', 35.157, 129.059)), P), null, '체인점');
  eq(C.nearPlace('별난커피', [], [1, 2, 3, 4].map(i => K('별난커피 ' + i, 35.157, 129.059, '별난커피')), P), null, '체인점(분류 이름)');
});
test('isMountPlace: 풍경 그림이 늘어도 산 스탬프는 그대로 (v12.9.0)', () => {
  for (const p of ['고흥 팔영산','단양 소백산','춘천 삼악산','공주 태화산','대구 팔공산','원주 치악산','지리산']) if (!C.isMountPlace(p)) throw new Error('산인데 놓침: ' + p);
  for (const p of ['춘천','울산','군산','대전','단양','속초','울산바위','','부산 해운대']) if (C.isMountPlace(p)) throw new Error('산이 아닌데 산: ' + p);
});
test('transportKind: 자가용·기차·비행기·버스·배를 구분하고 모르면 이동', () => {
  const S = [['출발 (자가용)','car'],['용산역에서 남원역 (KTX)','train'],['남원역 도착','train'],['KE1201 김포 출발','plane'],['김포공항','plane'],['고속버스터미널','bus'],['울릉도 여객선','ship'],['귀가','route'],['다른 지역 이동','route']];
  for (const [x, want] of S) { const got = C.transportKind(x); if (got !== want) throw new Error(`${x}: ${got} (기대 ${want})`); }
});

test('장소 이름: 우리만 아는 이름은 찾지 않고, 확실한 이름과 주소만 받아들인다 (v12.6.0)', () => {
  for (const q of ['할머니댁','외할머니댁','할머니 집','우리집','서울 우리집','강릉 할머니댁','경포 숙소','우리집 앞 놀이터','친구네 집','이모네','시댁','회사','펜션','엄마 집','할머니 산소','제주 렌터카']) if (!C.isOwnPlace(q)) throw new Error('우리만 아는 이름인데 놓침: ' + q);
  for (const q of ['오죽헌','이모네식당','우리집막국수','강릉역','제주공항','남이섬','집현전','신라호텔 제주','서울식물원','롯데월드타워','학교앞분식']) if (C.isOwnPlace(q)) throw new Error('가게·명소인데 막음: ' + q);
  const P = (name, addr, lat = 37.8, lng = 128.9) => ({ name, addr, lat, lng });
  const name = (q, list, hit, opt) => { const m = C.matchPlace(q, list, hit || null, opt); return m ? m.name : null; };
  const is = (got, want, why) => { if (got !== want) throw new Error(`${why}: ${got} (기대 ${want})`); };
  is(name('할머니댁', [P('하율이네할머니댁', '경기 가평군 설악면')]), null, '남의 할머니댁');
  is(name('할머니댁', [P('할머니댁', '강원 강릉시')], null, { picked: true }), '할머니댁', '목록에서 직접 고른 가게');
  is(name('주문진 수산시장', [P('주문진수산시장', '강원 강릉시 주문진읍')]), '주문진수산시장', '띄어쓰기');
  is(name('경포해변', [P('경포해수욕장', '강원 강릉시')]), '경포해수욕장', '해변과 해수욕장');
  is(name('인천공항 1터미널', [P('인천국제공항 제1여객터미널', '인천 중구')]), '인천국제공항 제1여객터미널', '공항 이름');
  is(name('신라호텔 제주', [P('제주신라호텔', '제주특별자치도 서귀포시')]), '제주신라호텔', '낱말 순서');
  is(name('봉평 오일장', [P('장평오일장', '강원 평창군 용평면')]), null, '이름이 다른 시장');
  is(name('강릉', [P('경포해수욕장', '강원 강릉시')], P('강릉', '강원 강릉시')), '강릉', '지역 이름');
  is(name('강원 평창군 봉평면 기풍로 160', [P('어느 카페', '강원 평창군 봉평면 기풍로 160')], P('주소', '강원 평창군 봉평면 기풍로 160')), '주소', '번지까지 적은 주소');
  const two = [P('별난식당', '서울 강남구', 37.5, 127), P('별난식당', '강원 속초시', 38.2, 128.6)];
  is(name('별난식당', two), null, '이름이 같은 곳이 여러 지역');
  const m = C.matchPlace('별난식당', two, null, { region: '강릉 속초' }); is(m && m.addr, '강원 속초시', '여행 지역 것을 고름');
  /* 바닷가로 알려진 이름은 구청이 아니라 해수욕장 (v12.9.1) */
  const HU = P('해운대해수욕장', '부산 해운대구 우동'), GU = P('부산 해운대', '부산 해운대구'), sea = '해운대해수욕장';
  is(name('부산 해운대', [HU, P('동백섬', '부산 해운대구 우동')], GU, { region: '부산 해운대' }), sea, '해운대는 해변');
  is(name('해운대', [HU], GU), sea, '여행 지역이 비어 있어도');
  is(name('해운대', [HU], null, { title: true, region: '부산' }), sea, '제목에서 찾을 때도');
  is(name('해운대', [HU], null, { title: true, region: '제주' }), null, '제목은 여행 지역 안에서만');
  is(name('해운대구', [HU], P('구', '부산 해운대구'), { region: '부산' }), '구', '구 이름을 적으면 그대로');
  is(name('속초', [P('속초해수욕장', '강원 속초시')], P('시', '강원 속초시'), { region: '속초' }), '시', '시 이름은 그 도시');
  is(name('주문진', [P('주문진해변', '강원 강릉시 주문진읍')], P('읍', '강원 강릉시 주문진읍'), { region: '강릉' }), '읍', '읍 이름은 그 고장');
  is(name('송정', [P('송정', '서울 마포구'), P('송정해수욕장', '부산 해운대구 송정동')], P('동', '서울 성동구 송정동'), { region: '부산' }), '송정해수욕장', '같은 이름은 여행 지역 것');
  is(name('하조대', [P('하조대', '강원 양양군'), P('하조대해수욕장', '강원 양양군')], null, { region: '양양' }), '하조대', '이름이 똑같은 명소가 먼저');
  is(C.beachQuery('부산 송정', [], P('동', '부산 강서구 송정동'), {}), '부산 송정 해수욕장', '첫 검색에 없으면 한 번 더');
  is(C.beachQuery('속초', [], P('시', '강원 속초시'), {}) + C.beachQuery('성수동', [], P('동', '서울 성동구 성수동'), {}) + C.beachQuery('오죽헌', [], null, {}), '', '필요 없으면 더 찾지 않음');
  is(name('별난커피', [P('별난커피 서울점', '서울 강남구', 37.5, 127), P('별난커피 속초점', '강원 속초시', 38.2, 128.6)], null, { region: '속초' }), null, '지점이 여럿이면 고르지 않음');
});

const FLY = (title, sub = '', extra = {}) => ({ cat: 'transport', time: '09:15', title, sub, place: '', ...extra });
test('rideOf: 편명이 없어도 항공 예약번호로 비행기를 알아보고 두 공항을 나눈다 (v12.7.0)', () => {
  const r = C.rideOf(FLY('제주 → 부산', '예약번호 56KULG · 도착 10:30', { place: '부산' }));
  assert.deepEqual([r.kind, r.from, r.to, r.dep, r.arr, r.resv, r.mins, r.startPlace, r.endPlace, r.rest], ['plane', '제주공항', '김해공항', '09:15', '10:30', '56KULG', 75, '제주국제공항', '김해국제공항', '']);
  const k = C.rideOf(FLY('서울 → 제주 (KE1201)', '창가 자리')); assert.equal(k.kind, 'plane'); assert.equal(k.askStart, true); assert.equal(k.startPlace, ''); assert.equal(k.to, '제주공항'); assert.equal(k.rest, '창가 자리');
  const j = C.rideOf(FLY('인천 → 도쿄 (KE703)', '도착 11:30')); assert.equal(j.mins, 0); assert.equal(j.to, '도쿄'); assert.equal(j.endPlace, '');
});
test('rideOf: 기차·배는 곧은 선, 자동차와 알 수 없는 길은 지도를 남긴다 (v12.7.0)', () => {
  const t = C.rideOf(FLY('서울역 → 강릉역 (KTX 813)', '예약번호 82110-0123-45678 · 도착 11:13')); assert.equal(t.kind, 'train'); assert.equal(t.startPlace, '서울역'); assert.equal(t.resv, '82110-0123-45678'); assert.equal(t.mins, 118);
  assert.equal(C.rideOf(FLY('제주 → 부산', '여객선')).kind, 'ship');
  assert.equal(C.rideOf(FLY('제주 → 부산')).kind, 'route');
  for (const x of ['서울 → 강릉', '서울 → 부산', '출발 → 부산', '출발 (자가용)', '서울 → 부산 (자가용)', '귀가', '서울 → 대전 → 부산']) assert.equal(C.rideOf(FLY(x)), null, x);
  assert.equal(C.rideOf(FLY('제주 → 부산', '예약번호 56KULG', { way: 'car' })), null);
  assert.equal(C.rideOf(FLY('제주 → 부산', '', { way: 'plane' })).kind, 'plane');
  assert.equal(C.rideOf({ ...FLY('제주 → 부산'), cat: 'plan' }), null);
});
test('itemEnd: 비는 시간은 도착·내리는 시각부터 센다 (v12.7.0)', () => {
  assert.equal(C.itemEnd(FLY('제주 → 부산', '예약번호 56KULG · 도착 10:30')), '10:30');
  assert.equal(C.itemEnd(FLY('제주 → 부산', '도착 00:30')), '09:15');
  assert.equal(C.itemEnd({ cat: 'ticket', time: '09:40', title: '투어', tour: { drop: '19:10' } }), '19:10');
  assert.equal(C.itemEnd({ cat: 'plan', time: '12:00', title: '점심' }), '12:00');
});
test('cleanTour·pasteKind: AI 답을 다듬고, 링크만 있는지 투어 글인지 가린다 (v12.7.0)', () => {
  const u = C.cleanTour({ name: '[부산] 스카이캡슐 · 감천문화마을 투어', meet: [{ place: 'KTX 부산역 1번 출구', time: '08:40 출발', drop: '18:00' }, { place: '', time: '09:00' }, null], early: '10', course: [{ name: '스카이캡슐', min: '180' }, { name: '감천문화마을', min: -5 }, 'x'], meal: '점심은 각자', tel: null });
  assert.deepEqual(u, { name: '스카이캡슐, 감천문화마을 투어', meet: [{ place: '부산역 1번 출구', time: '08:40', drop: '18:00' }], early: 10, course: [{ name: '스카이캡슐', min: 180 }, { name: '감천문화마을', min: 0 }], meal: '점심은 각자', tel: '' });
  assert.deepEqual(C.cleanTour(null), { name: '', meet: [], early: 0, course: [], meal: '', tel: '' });
  assert.equal(C.pasteKind('https://experiences.myrealtrip.com/products/3881177').kind, 'link');
  assert.equal(C.pasteKind('예약번호 : SAMPLE123 입실일자 : 2026-10-03').kind, 'text');
  assert.equal(C.pasteKind('부산 투어 코스 만나는 장소 '.repeat(30)).kind, 'tour');
  assert.equal(C.pasteKind('').kind, 'text');
});

test('cleanTour: 근거 줄이 없는 내리는 시각은 버린다 — 잘린 캡처의 시각을 지어내지 않는다 (v12.7.0)', () => {
  const d = (drops, drop) => C.cleanTour({ name: '투어', drops, meet: [{ place: '서면역', time: '09:00', drop }] }).meet[0].drop;
  assert.equal(d(['18:00pm 부산역 하차', '19:10pm 해운대역 하차'], '18:20'), '');
  assert.equal(d(['18:30pm 서면역 하차'], '18:30'), '18:30'); assert.equal(d(['오후 6시 30분 서면역'], '18:30'), '18:30');
  assert.equal(d(['오후 6시 반 서면역'], '18:30'), '18:30'); assert.equal(d(['오후 6시 서면역'], '18:00'), '18:00');
  assert.equal(d(['오후 6시 30분 서면역'], '18:00'), ''); assert.equal(d([], '18:30'), ''); assert.equal(d(undefined, '18:30'), '18:30');
});

test('linkSeat: 예전 자리를 새 계정에 잇는다 — 의견·투표·횟수는 옮기고 글과 사진은 그대로 (v12.11.0)', () => {
  const t = { owner: 'boss', memberUids: ['boss', 'old', 'new'], members: [{ uid: 'boss' }, { uid: 'old', nm: '할머니' }, { uid: 'new', nm: '할머니' }], aiUse: { old: 2, new: 1 },
    proposals: [{ votes: ['old', 'new', 'boss'], createdBy: 'old' }], days: [{ items: [{ title: 'old', sub: 'old town', createdBy: 'old', photos: [{ ref: 'p', uid: 'old' }], comments: [{ uid: 'old', text: '좋아요' }] }] }] };
  t.days[0].items[0].title = 'old 카페'; const before = JSON.stringify(t), r = C.linkSeat(t, 'old', 'new', 'boss');
  assert.deepEqual(r.memberUids, ['boss', 'new']); assert.deepEqual(r.members.map(m => m.uid), ['boss', 'new']); assert.deepEqual(r.proposals[0], { votes: ['new', 'boss'], createdBy: 'new' }); assert.deepEqual(r.aiUse, { new: 3 });
  const i = r.days[0].items[0]; assert.equal(i.title, 'old 카페'); assert.equal(i.sub, 'old town'); assert.equal(i.createdBy, 'new'); assert.equal(i.photos[0].uid, 'old'); assert.equal(i.comments[0].uid, 'new'); assert.equal(JSON.stringify(t), before);
  for (const a of [['old', 'new', 'new'], ['boss', 'new', 'boss'], ['old', 'old', 'boss'], ['old', 'none', 'boss']]) assert.throws(() => C.linkSeat(t, ...a));
});

console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
