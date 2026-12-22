/* Pure data helpers shared by the app and release checks. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TravelCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  // 2026-10-19: 서버(Firestore)는 필드를 알파벳순으로 돌려주고 앱은 만든 순서로 들고 있어, 순서만 다른 같은 내용을
  // '다른 구성원이 고친 것'으로 오판 → 혼자 쓰는 여행에서도 삭제가 "겹침"으로 막혔음. 키 순서와 무관하게 비교합니다.
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
    : (v !== null && typeof v === 'object') ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
    : JSON.stringify(v === undefined ? null : v);
  const equal = (a, b) => (a === undefined) === (b === undefined) && canon(a) === canon(b);
  const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  function conflict(path) {
    const error = new Error('같은 내용을 다른 구성원이 수정했습니다. 최신 내용을 확인해 주세요.');
    error.code = 'travel/conflict'; error.path = path; throw error;
  }
  // Rebase only the changes made locally onto the latest server document.
  // A concurrent edit of the same value is never silently overwritten.
  function merge(base, local, remote, path = '') {
    if (equal(local, base)) return clone(remote);
    if (equal(remote, base) || equal(local, remote)) return clone(local);
    if (record(base) && record(local) && record(remote)) {
      const out = {};
      for (const key of new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)])) {
        if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('허용되지 않는 데이터');
        const value = merge(base[key], local[key], remote[key], path + '/' + key);
        if (value !== undefined) out[key] = value;
      }
      return out;
    }
    if ([base, local, remote].every(Array.isArray)) {
      const all = [...base, ...local, ...remote];
      const key = ['_id', 'date', 'uid', 'ref'].find(k => all.length && all.every(v => record(v) && typeof v[k] === 'string') &&
        [base, local, remote].every(a => new Set(a.map(v => v[k])).size === a.length));
      if (key) {
        const maps = [base, local, remote].map(a => new Map(a.map(v => [v[key], v])));
        const order = [...new Set([...remote, ...local].map(v => v[key]))];
        return order.map(id => merge(maps[0].get(id), maps[1].get(id), maps[2].get(id), path + '/' + id))
          .filter(v => v !== undefined);
      }
      if (all.every(v => typeof v === 'string')) {
        const removed = new Set(base.filter(v => !local.includes(v) || !remote.includes(v)));
        return [...new Set([...remote, ...local])].filter(v => !removed.has(v));
      }
      // Legacy arrays without stable IDs can be safely combined when both only append.
      if (equal(local.slice(0, base.length), base) && equal(remote.slice(0, base.length), base)) {
        return clone([...remote, ...local.slice(base.length).filter(v => !remote.slice(base.length).some(r => equal(v, r)))]);
      }
    }
    return conflict(path);
  }
  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
  }
  function dateRange(start, end) {
    if (!validDate(start) || !validDate(end)) throw new Error('올바른 여행 날짜를 입력해 주세요.');
    const a = Date.parse(start + 'T00:00:00Z'), b = Date.parse(end + 'T00:00:00Z');
    const count = Math.round((b - a) / 86400000) + 1;
    if (count < 1) throw new Error('종료일은 시작일과 같거나 뒤로 선택해 주세요.');
    if (count > 90) throw new Error('여행은 시작일부터 최대 90일까지 만들 수 있어요.');
    return Array.from({ length: count }, (_, i) => new Date(a + i * 86400000).toISOString().slice(0, 10));
  }
  function safeURL(value) {
    try {
      const u = new URL(String(value || ''));
      return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : '';
    } catch (_) { return ''; }
  }
  function safeImage(value) {
    const s = String(value || '');
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
    if (/^(?:covers|hero|assets)\/[A-Za-z0-9_-]+\.(?:webp|png|jpe?g)$/i.test(s)) return s;
    const u = safeURL(s);
    return u ? u.replace(/["'()<>\\\s]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()) : '';
  }
  function jsText(value) {
    return String(value ?? '').replace(/[\\'"<>&\n\r\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  }
  function validateTrip(t) {
    if (!t || !/^[A-Za-z0-9_-]{4,80}$/.test(t.id || '')) throw new Error('여행 번호가 올바르지 않습니다.');
    const dates = dateRange(t.start, t.end);
    if (typeof t.title !== 'string' || !t.title.trim() || t.title.length > 100 || (t.place != null && typeof t.place !== 'string') || (t.place || '').length > 200) throw new Error('여행 제목은 100자, 여행지는 200자 이내로 입력해 주세요.');
    if (!Array.isArray(t.days) || !t.days.length || t.days.length > 90 || t.days.some(d => !record(d) || !dates.includes(d.date)) || new Set(t.days.map(d=>d.date)).size !== t.days.length) throw new Error('일정 날짜를 확인해 주세요.');
    const categories = new Set(['transport','stay','rentcar','ticket','plan','pack']);
    const ids = new Set();
    for (const day of t.days) {
      if (!Array.isArray(day.items) || day.items.length > 150) throw new Error('하루 일정은 150개까지 저장할 수 있어요.');
      for (const it of day.items) {
        if (!record(it) || !/^[A-Za-z0-9_-]{1,80}$/.test(it._id || '') || ids.has(it._id)) throw new Error('일정 번호가 중복되었거나 올바르지 않습니다.');
        ids.add(it._id);
        if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(it.time || '') || !categories.has(it.cat)) throw new Error('일정 시간과 분류를 확인해 주세요.');
        if (typeof it.title !== 'string' || !it.title.trim() || it.title.length > 200 || (it.sub != null && typeof it.sub !== 'string') || (it.sub || '').length > 6000) throw new Error('일정 제목은 200자, 메모는 6,000자 이내로 입력해 주세요.');
      }
    }
    if (JSON.stringify(t).length > 850000 || new TextEncoder().encode(JSON.stringify(t)).length > 900000) throw new Error('저장공간이 부족합니다. 사진을 줄인 뒤 다시 저장해 주세요.');
    return t;
  }
  function normalizePlans(value, dates) {
    if (!value || !Array.isArray(value.plans)) throw new Error('AI 응답 형식이 올바르지 않습니다. 다시 시도해 주세요.');
    return value.plans.filter(record).slice(0, 2).map(p => ({
      name: String(p.name || '추천 일정').slice(0, 20), summary: String(p.summary || '').slice(0, 100),
      days: (Array.isArray(p.days) ? p.days : []).filter(d => record(d) && dates.includes(d.date)).filter((d,i,a) => a.findIndex(x=>x.date===d.date)===i).map(d => ({date:d.date,
        items: (Array.isArray(d.items) ? d.items : []).filter(x => record(x) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.time || '') && typeof x.title === 'string' && x.title.trim()).slice(0, 15)
          .map(x => ({time:x.time,title:x.title.slice(0,80),place:String(x.place || '').slice(0,150),kind:x.kind==='ticket'?'ticket':'plan',why:String(x.why||'').slice(0,150)}))
      })).filter(d => d.items.length)
    })).filter(p => p.days.length);
  }
  // Published files and fallbacks use different schemas. Reject broken feeds so
  // the caller can load the fallback; discard individual malformed cards.
  function normalizeNews(value) {
    if (!record(value)) throw new Error('여행 정보 형식을 확인해 주세요.');
    const text = x => typeof x === 'string' ? x : '';
    const plain = (x, n) => text(x).replace(/<br\s*\/?>/gi,' · ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').replace(/(\s*·\s*)+$/,'').trim().slice(0, n);
    const card = x => record(x) && ['string','number'].includes(typeof x.id) && text(x.title).trim();
    // 2026-09-29: 이용시간·쉬는 날·주차·문의·반려동물·유모차·대표메뉴·사진 여러 장 (없으면 빈 값)
    const yn = x => x === true ? true : x === false ? false : null;
    const details = x => ({
      hours: plain(x.hours, 160), closed: plain(x.closed, 120), parking: plain(x.parking, 120), tel: plain(x.tel, 40), menu: plain(x.menu, 80),
      pet: yn(x.pet), petText: plain(x.petText, 40), stroller: yn(x.stroller), strollerText: plain(x.strollerText, 40),
      images: (Array.isArray(x.images) ? x.images : []).map(safeImage).filter(Boolean).slice(0, 4),
      // 붐빔 예상(관광공사 집중률, 2026-10-18) — 이름이 맞은 곳만 들어 있음
      crowd: record(x.crowd) && ['high','mid','low'].includes(x.crowd.lv) ? {lv:x.crowd.lv, avg:+x.crowd.avg||0,
        peak:/^\d{8}$/.test(x.crowd.peak||'')?x.crowd.peak:'', we:isFinite(+x.crowd.we)&&x.crowd.we!==null?+x.crowd.we:null, wd:isFinite(+x.crowd.wd)&&x.crowd.wd!==null?+x.crowd.wd:null} : null,
    });
    const images = x => ({...x,id:String(x.id),img:safeImage(x.img),thumb:safeImage(x.thumb),intro:plain(x.intro,200),landmark:plain(x.landmark,40),...details(x)});
    // 관광공사 여행코스: 코스 안의 장소 이름·소개만 (없어도 됨)
    const course = x => ({
      id:String(x.id), title:plain(x.title,80), intro:plain(x.intro,300), distance:plain(x.distance,40), taketime:plain(x.taketime,40),
      img:safeImage(x.img), thumb:safeImage(x.thumb), rights:plain(x.rights,10),
      spots:(Array.isArray(x.spots)?x.spots:[]).filter(s=>record(s)&&text(s.name).trim()).map(s=>({name:plain(s.name,80),intro:plain(s.intro,200)})).slice(0,12),
    });
    const courses = Object.fromEntries(Object.entries(record(value.courses)?value.courses:{}).filter(([r,a])=>r&&Array.isArray(a)).map(([r,a])=>[r,a.filter(card).map(course).filter(c=>c.spots.length)]));
    if (value.kind === 'editorial') {
      const places = (Array.isArray(value.places) ? value.places : []).filter(card).filter(p=>text(p.region).trim()).map(p=>({...p,id:String(p.id),image:safeImage(p.image),url:safeURL(p.url)}));
      if (!places.length) throw new Error('여행 아이디어가 없습니다.');
      return {...value,title:text(value.title)||'다음 여행의 작은 영감',lead:text(value.lead),places};
    }
    if (!Array.isArray(value.festivals) || !record(value.spots)) throw new Error('여행 소식을 불러오지 못했어요.');
    const ymd = x => typeof x === 'string' && /^\d{8}$/.test(x) && validDate(x.slice(0,4)+'-'+x.slice(4,6)+'-'+x.slice(6));
    const festivals = value.festivals.filter(card).filter(f=>ymd(f.start)&&ymd(f.end)&&f.end>=f.start).map(images);
    const spots = Object.fromEntries(Object.entries(value.spots).filter(([r,a])=>r&&Array.isArray(a)).map(([r,a])=>[r,a.filter(card).map(images)]));
    if (!festivals.length && !Object.values(spots).some(a=>a.length)) throw new Error('여행 소식이 없습니다.');
    return {...value,festivals,spots,courses};
  }
  const placeThemes = {'12':'관광·자연','14':'문화·전시','28':'레포츠','38':'시장·쇼핑','39':'맛집·카페'};
  function placeTheme(place) { return placeThemes[String(place.contentTypeId || '12')] || '관광·자연'; }
  // Interleave kinds so the first screen is varied, while keeping every place
  // reachable. Selection never changes the source feed or the user's trips.
  function discoveryFor(news, region, today, theme = '전체') {
    const editorial = news?.kind === 'editorial';
    // 물건 파는 곳(38 쇼핑)·숙박(32)·여행코스(25)는 '가볼 곳' 추천에 넣지 않는다.
    // 예전 파일에 섞여 있어도 화면에는 나오지 않도록 여기서 거른다. (2026-09-16)
    // 2026-10-26 레드팀: 수련관·홍보관·캠핑장·비석 같은 곳이 첫 화면에 섞여 신뢰를 깎음 → 대표 명소가 아니면 거른다 (맛집은 제외)
    const LOW_VALUE = /수련관|수련원|문화원|홍보관|캠핑장|야영장|오토캠핑|글램핑|펜션|석불|비석|공비|신도비|사당|재실|교통공원|시민회관|구민회관|체육관|체육공원|경기장|축구공원|사격|도서관|컨벤션|청소년|복지관|주민센터|연수원|학교|대학교|공단|농협|사무소|센터$|회관$/;
    // 전통시장(38)은 대표 명소로 찾은 것만 남긴다 — 자갈치·동문·남부시장은 여행 동선의 핵심 (2026-10-30)
    const excluded = p => ['32','25'].includes(String(p.contentTypeId || '')) || (String(p.contentTypeId) === '38' && !p.landmark) || (!p.landmark && String(p.contentTypeId) !== '39' && LOW_VALUE.test(String(p.title || '')));
    const source = (editorial ? (news.places || []).filter(p=>p.region===region) : (news?.spots?.[region] || [])).filter(p=>!excluded(p));
    const unique = rows => { const seen = new Set(); return rows.filter(x=>x && x.id != null && !seen.has(String(x.id)) && seen.add(String(x.id))); };
    const groups = new Map();
    for (const p of unique(source)) { const key = placeTheme(p); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(p); }
    // Give broadly useful walks and sightseeing a turn before niche facilities.
    // This is a display rule, not a popularity rating or a claim of suitability.
    const sightseeing = p => /공장|반려견|체육단지/.test(p.title)?-1:/공원|정원|식물원|수목원|숲|해수욕장|해변|오름|둘레길|호수/.test(p.title)?1:0;
    if (groups.has('관광·자연')) groups.get('관광·자연').sort((a,b)=>sightseeing(b)-sightseeing(a));
    // 소개·이용시간·사진이 있는 곳(자료가 갖춰진 곳)을 같은 종류 안에서 앞에 둔다 — 반쪽 자료가 첫 화면에 오지 않게 (2026-10-26)
    const richness = p => (p.intro?1:0)+(p.hours?1:0)+((p.images||[]).length?1:0)+(p.crowd?1:0);
    for (const a of groups.values()) a.sort((x,y)=>richness(y)-richness(x));
    // 대표 명소(landmark, 2026-10-18 — 불국사·석굴암처럼 누구나 아는 곳)는 종류 섞기 전에 맨 앞에 모두 둔다.
    const marks = [...groups.values()].flat().filter(p=>p.landmark);
    const places = marks.slice();
    const queues = [...groups.values()].map(a=>a.filter(p=>!p.landmark));
    while (queues.some(a=>a.length)) queues.forEach(a=>{if(a.length)places.push(a.shift());});
    const millis = d => Date.parse(d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)+'T00:00:00Z');
    const extended = f => millis(f.end)-millis(f.start) >= 60*86400000 ? 1 : 0;
    const festivals = unique(news?.festivals || []).filter(f=>f.region===region && f.end>=today)
      .sort((a,b)=>extended(a)-extended(b) || (a.start>today?1:0)-(b.start>today?1:0) || a.start.localeCompare(b.start) || String(a.id).localeCompare(String(b.id)));
    const courses = editorial ? [] : unique(news?.courses?.[region] || []);
    return {places:theme==='전체'?places:places.filter(p=>placeTheme(p)===theme),themes:['전체',...groups.keys()],festivals,courses,editorial,total:places.length};
  }
  // Distance helper for "near my stay" ordering. Pure: returns km or null.
  function distanceKm(a, b) {
    if (!a || !b || !Number.isFinite(+a.lat) || !Number.isFinite(+a.lng) || !Number.isFinite(+b.lat) || !Number.isFinite(+b.lng)) return null;
    const R=6371, rad=Math.PI/180, dLat=(+b.lat-+a.lat)*rad, dLng=(+b.lng-+a.lng)*rad;
    const s=Math.sin(dLat/2)**2+Math.cos(+a.lat*rad)*Math.cos(+b.lat*rad)*Math.sin(dLng/2)**2;
    return 2*R*Math.asin(Math.sqrt(s));
  }
  // Member place recommendations: what may be posted. Never includes names, contacts or links.
  const REC_REGIONS=['서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주'];
  const REC_CATS=['plan','ticket','stay'];
  const PII=/(\d[\d\-\s]{7,}\d)|@|https?:\/\/|www\.|\.(com|kr|net|org)\b|카톡|카카오톡|인스타|전화|연락/i;
  function validateRec(r) {
    if (!record(r)) throw new Error('추천 내용을 확인해 주세요.');
    const title=String(r.title||'').replace(/\s+/g,' ').trim(), note=String(r.note||'').replace(/[\r\t]/g,' ').replace(/ {2,}/g,' ').trim();
    if (!REC_REGIONS.includes(r.region)) throw new Error('지역을 골라 주세요.');
    if (!REC_CATS.includes(r.cat)) throw new Error('장소·입장권·숙소 일정만 추천할 수 있어요.');
    if (!title || title.length > 60) throw new Error('장소 이름은 1~60자로 적어 주세요.');
    if (note.length < 10 || note.length > 300) throw new Error('추천 이유를 10~300자로 적어 주세요.');
    if (PII.test(title) || PII.test(note)) throw new Error('전화번호·이메일·링크·연락 안내는 넣을 수 없어요. 장소와 이유만 적어 주세요.');
    if (!Number.isInteger(r.month) || r.month < 1 || r.month > 12) throw new Error('다녀온 달을 확인해 주세요.');
    // 2026-09-30: 사진 2장까지 — 목록용 작은 그림(thumbs)은 게시물 안에, 큰 그림은 recPhotos 문서에(photoIds)
    const thumbs = (Array.isArray(r.thumbs) ? r.thumbs : []).slice(0, 2);
    const photoIds = (Array.isArray(r.photoIds) ? r.photoIds : []).slice(0, 2);
    if (thumbs.some(t => typeof t !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(t) || t.length > 16000)) throw new Error('사진을 다시 골라 주세요. (작은 그림 만들기 실패)');
    if (photoIds.some(id => typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(id))) throw new Error('사진 정보가 올바르지 않아요.');
    if (thumbs.length !== photoIds.length) throw new Error('사진 정보가 맞지 않아요. 다시 시도해 주세요.');
    return {region:r.region, cat:r.cat, title, note, month:r.month, thumbs, photoIds};
  }
  // Only UID-attributed content can be safely removed automatically. Legacy names
  // are not identities: two members can have the same display name.
  function removeAuthoredContent(trip, uid, photoIds = []) {
    const t=clone(trip), refs=new Set(photoIds);
    const photos=list=>(list||[]).filter(p=>!p||typeof p!=='object'||(p.uid!==uid&&!refs.has(p.ref)));
    t.photos=photos(t.photos);
    t.proposals=(t.proposals||[]).filter(p=>p.createdBy!==uid).map(p=>({...p,votes:(p.votes||[]).filter(v=>v!==uid)}));
    t.days=(t.days||[]).map(d=>({...d,items:(d.items||[]).filter(i=>i.createdBy!==uid).map(i=>({...i,photos:photos(i.photos),comments:(i.comments||[]).filter(c=>c.uid!==uid)}))}));
    if(t.cover&&(t.cover.createdBy===uid||refs.has(t.cover.ref)))delete t.cover;
    return t;
  }
  const minutes=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s||'')?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
  function planConflicts(trip, plan) {
    const clashes=[];
    for(const d of plan.days||[]){
      const existing=(trip.days.find(day=>day.date===d.date)?.items||[]);
      const proposed=[];
      for(const item of d.items||[]){
        const start=minutes(item.time),end=start+60;
        // A conservative one-hour activity window plus a 15-minute travel buffer.
        // Exact duration and current route time still need user verification.
        const all=existing.concat(proposed);
        if(!Number.isFinite(start)||all.some(x=>{const a=minutes(x.time),b=Number.isFinite(minutes(x.endTime))?minutes(x.endTime):a+60;return start<b+15&&end+15>a;}))clashes.push({date:d.date,title:item.title,time:item.time});
        proposed.push(item);
      }
    }
    return clashes;
  }
  // 2030 검색 트렌드(news/trend.json, 네이버 데이터랩) — 숫자만 받아 둡니다. 없거나 깨지면 null.
  function normalizeTrend(value) {
    if (!record(value) || !record(value.items)) return null;
    const items = {};
    for (const [id, v] of Object.entries(value.items)) {
      if (!record(v) || !isFinite(+v.lv)) continue;
      items[String(id)] = {lv:+v.lv, g:v.g===null||v.g===undefined||!isFinite(+v.g)?null:+v.g, up:v.up===true};
    }
    const day = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '';
    return {items, madeAt:day(value.madeAt), ages:typeof value.ages==='string'?value.ages.slice(0,20):'19~34세',
      recent:Array.isArray(value.recent)?value.recent.map(day):[], base:Array.isArray(value.base)?value.base.map(day):[]};
  }
  /* ── 풍경 고르기 (2026-12-22, 그림 6장) ──
     여행지 이름에서 먼저 나오는 낱말로 고릅니다. 예전에는 '산'·'들' 한 글자만 있어도 산·들판이 되어
     울산·군산이 산으로, '친구들'이 들판으로 나왔습니다. 못 알아본 곳은 아무거나 고르지 않고 '언덕과 길'로 갑니다. */
  const SCENE_WORDS = {
    abroadSea:['다낭','나트랑','푸켓','발리','보라카이','세부','코타키나발루','괌','사이판','하와이','몰디브','방콕','치앙마이','태국','호치민','하노이','베트남','푸꾸옥','하롱','싱가포르','말레이시아','쿠알라룸푸르','캄보디아','앙코르','씨엠립','라오스','루앙프라방','인도네시아','필리핀','마닐라','동남아'],
    abroad:['일본','도쿄','동경','오사카','교토','후쿠오카','나고야','하코네','가마쿠라','벳푸','유후인','가나자와','다카야마','고베','히로시마','오키나와','삿포로','홋카이도','니세코','대만','타이베이','상하이','베이징','홍콩','마카오','중국','칭다오','뉴욕','시애틀','샌프란시스코','로스앤젤레스','미국','캐나다','밴쿠버','시드니','멜버른','호주','뉴질랜드','두바이','유럽','파리','런던','로마','밀라노','피렌체','베네치아','베니스','이탈리아','프랑스','스페인','바르셀로나','마드리드','독일','베를린','뮌헨','체코','프라하','오스트리아','비엔나','암스테르담','네덜란드','리스본','포르투','크로아티아','두브로브니크','그리스','아테네','산토리니','니스','영국','에든버러','스위스','알프스','인터라켄','핀란드','아이슬란드','노르웨이','스톡홀름','튀르키예','터키','이스탄불','네팔','히말라야','몽골','해외'],
    seoul:['서울'],
    sea:['제주','부산','강릉','속초','양양','동해','삼척','울진','영덕','포항','여수','통영','거제','남해','서해','태안','안면도','보령','대천','변산','완도','진도','신안','목포','울릉','독도','강화도','을왕리','해운대','경포','월정','협재','바다','해변','해수욕','바닷가','등대','크루즈','거문도','홍도','외도','선유도'],
    mount:['설악','지리산','한라산','오름','태백','계룡산','북한산','소백산','덕유산','오대산','치악산','내장산','등산','둘레길','트레킹','숲','계곡','캠핑','글램핑','차박','수목원','휴양림','가평','양평','인제','정선','평창']
  };
  /* '산'으로 끝나지만 산이 아닌 고장 */
  const SAN_TOWNS = ['울산','군산','부산','안산','서산','논산','아산','익산','경산','양산','오산','용산','마산','예산','괴산','금산','일산','원산','둔산'];
  /* 제목은 사람 이름·말버릇이 섞여 있어 헷갈리는 낱말을 뺍니다 ('세부 일정', '테니스', '서울에서 출발') */
  const TITLE_SKIP = ['서울','세부','니스','파리','로마','발리','오름','동해','인제','진도','외도','해외'];
  const season = ds => { const m=Number(String(ds||'').slice(5,7)); return !m||m===12||m<=2?'winter':m<=5?'spring':m<=8?'summer':'autumn'; };
  function firstPlaceKind(value, isTitle) {
    const s=String(value||''); let kind='', at=Infinity;
    for (const [k,words] of Object.entries(SCENE_WORDS)) for (const w of words) {
      if (isTitle && TITLE_SKIP.includes(w)) continue;
      const i=s.indexOf(w); if (i<0||i>=at) continue;
      if (w==='니스' && /[가-힣]/.test(s[i-1]||'')) continue;
      kind=k; at=i;
    }
    for (const m of s.matchAll(/[가-힣]{1,}산(?=$|[\s·,./()]|국립공원|에서|으로|에)/g)) {
      if (m.index<at && !SAN_TOWNS.some(t=>m[0].endsWith(t))) { if (isTitle&&/(우|예|정|계|생|재|유)산$/.test(m[0])) continue; kind='mount'; at=m.index; }
    }
    return kind;
  }
  function pickScene(place, title, start) {
    const se=season(start), kind=firstPlaceKind(place,false)||firstPlaceKind(title,true);
    if (kind==='abroadSea') return 'sea-summer';
    if (kind==='abroad') return 'abroad';
    if (kind==='seoul') return 'seoul-spring';
    if (kind==='sea') return se==='spring'||se==='summer'?'sea-summer':'sea-winter';
    if (kind==='mount' && se==='autumn') return 'mount-autumn';
    if (/스키|스노보드|설경|눈꽃|눈썰매/.test(String(place||'')+' '+String(title||''))) return 'hills-winter';
    return 'hills-'+se;
  }
  /* 교통편이 무엇인지 — 예전에는 자가용·기차도 모두 비행기 그림이었습니다. 알 수 없으면 '이동'으로 둡니다 */
  function transportKind(...parts) {
    const s=parts.filter(Boolean).join(' ');
    if (/KTX|SRT|ITX|기차|열차|무궁화|새마을|지하철|전철|신칸센/i.test(s)) return 'train';
    if (/비행|항공|공항|에어|탑승|\b[A-Z][A-Z0-9]\s?\d{3,4}\b/.test(s)) return 'plane';
    if (/버스|터미널/.test(s)) return 'bus';
    if (/여객선|페리|유람선|배편|승선/.test(s)) return 'ship';
    if (/자가용|자차|승용차|운전|렌트|택시|카시트|차\s?\d대|휴게소|주차/.test(s)) return 'car';
    if (/[가-힣]{2,}역(?=$|[\s·,.()→-]|에서|까지|으로|도착|출발)/.test(s) && !/(지역|구역|영역)(?=$|\s)/.test(s)) return 'train';
    return 'route';
  }
  return { pickScene, transportKind, firstPlaceKind, normalizeTrend, clone, merge, validDate, dateRange, safeURL, safeImage, jsText, validateTrip, normalizePlans, normalizeNews, placeTheme, discoveryFor, distanceKm, validateRec, REC_REGIONS, REC_CATS, removeAuthoredContent, planConflicts };
});
