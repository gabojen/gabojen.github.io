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
  /* 예전 계정 자리 잇기 (v12.11.0): 예전 계정 번호가 남은 곳(만든 사람·의견·투표·AI 횟수)을 새 계정으로 바꾸고 명단에서 예전 자리를 비웁니다.
     계정 번호는 겹칠 수 없는 긴 글자라 '똑같은 값'만 바꾸면 일정 글은 건드리지 않습니다 */
  function linkSeat(trip, oldUid, newUid, meUid) {
    if (trip.owner !== meUid) throw new Error('여행을 만든 사람만 할 수 있어요.');
    if (oldUid === newUid || oldUid === trip.owner || !trip.memberUids.includes(oldUid) || !trip.memberUids.includes(newUid)) throw new Error('두 사람을 다시 골라 주세요.');
    const swap = v => {
      if (v === oldUid) return newUid;
      if (Array.isArray(v)) { const both = v.includes(oldUid) && v.includes(newUid); return (both ? v.filter(x => x !== oldUid) : v).map(swap); }
      if (!record(v) || (v.ref && v.uid === oldUid)) return v;   // 사진 보관소의 원본은 올린 계정만 지울 수 있어 그대로 둡니다
      const out = {};
      for (const [k, x] of Object.entries(v)) { const key = k === oldUid ? newUid : k, y = swap(x); out[key] = key in out && typeof y === 'number' ? out[key] + y : y; }
      return out;
    };
    const {members, memberUids, ...rest} = clone(trip);
    return {...swap(rest), members: members.filter(m => m.uid !== oldUid), memberUids: memberUids.filter(u => u !== oldUid)};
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
    /* 고장마다 그림이 따로 있습니다 (v12.8.0) */
    jeju:['제주','서귀포','한라산','오름','협재','월정','애월','함덕','중문','표선','우도','마라도','성산일출봉','성산읍'],
    busan:['부산','해운대','광안리','광안대교','송정해수욕장','기장'],
    south:['여수','통영','거제','남해','완도','진도','신안','목포','고흥','거문도','홍도','외도','한려수도','보길도','청산도','경남 고성','고성 공룡','상족암'],
    heritage:['경주','전주','안동','공주','부여','하회마을','한옥마을','불국사','수원화성','수원 화성','화성행궁'],
    gangneung:['강릉','정동진','경포','주문진','안목해변','오죽헌'],
    sokcho:['속초','양양','고성','울산바위','낙산사','낙산해','하조대','죽도해변','화진포','아바이마을'],
    lake:['춘천','충주','제천','단양','화천','양구','남이섬','청평','소양강','의림지','청풍호','대청호','두물머리','가평','양평'],
    sea:['동해','삼척','울진','영덕','포항','서해','태안','안면도','보령','대천','변산','울릉','독도','강화도','을왕리','바다','해변','해수욕','바닷가','등대','크루즈','선유도'],
    mount:['설악','지리산','태백','계룡산','북한산','소백산','덕유산','오대산','치악산','내장산','등산','둘레길','트레킹','숲','계곡','캠핑','글램핑','차박','수목원','휴양림','인제','정선','평창']
  };
  /* 내륙 큰 도시 — 산·바다·다른 고장 이름이 함께 있으면('대구 팔공산') 그쪽이 먼저입니다 */
  const CITY_WORDS = ['대전','대구','광주','청주','천안','세종','울산','수원','원주','창원','구미','진주'];
  /* 고장 이름처럼 보이지만 아닌 낱말은 찾기 전에 지웁니다 */
  const NOT_TOWN = /대구(탕|전|찜|뽈)|생대구|천안문|세종(문화|대|호텔)|홍제천|강화천문|원주민|구미호|상수원|[가-힣]+에서\s?출발/g;
  /* '산'으로 끝나지만 산이 아닌 고장 */
  const SAN_TOWNS = ['울산','군산','부산','안산','서산','논산','아산','익산','경산','양산','오산','용산','마산','예산','괴산','금산','일산','원산','둔산'];
  /* 제목은 사람 이름·말버릇이 섞여 있어 헷갈리는 낱말을 뺍니다 ('세부 일정', '테니스', '서울에서 출발') */
  const TITLE_SKIP = ['서울','세부','니스','파리','로마','발리','오름','동해','인제','진도','외도','해외','우도','기장','공주','부여','중문','남해','고성','대전','진주'];
  const season = ds => { const m=Number(String(ds||'').slice(5,7)); return !m||m===12||m<=2?'winter':m<=5?'spring':m<=8?'summer':'autumn'; };
  function firstPlaceKind(value, isTitle, skip=[]) {
    const s=String(value||'').replace(NOT_TOWN,' '); let kind='', at=Infinity;
    for (const [k,words] of Object.entries(SCENE_WORDS)) if (!skip.includes(k)) for (const w of words) {
      if (isTitle && TITLE_SKIP.includes(w)) continue;
      const i=s.indexOf(w); if (i<0||i>=at) continue;
      if (w==='니스' && /[가-힣]/.test(s[i-1]||'')) continue;
      kind=k; at=i;
    }
    for (const m of s.matchAll(/[가-힣]{1,}산(?=$|[\s·,./()]|국립공원|에서|으로|에)/g)) {
      if (m.index<at && !SAN_TOWNS.some(t=>m[0].endsWith(t))) { if (isTitle&&/(우|예|정|계|생|재|유)산$/.test(m[0])) continue; kind='mount'; at=m.index; }
    }
    if (!kind && CITY_WORDS.some(w=>s.includes(w) && !(isTitle&&TITLE_SKIP.includes(w)))) return 'city';
    return kind;
  }
  /* 스탬프용 — 고장 이름이 앞에 있어도 산 이름이 있으면 산입니다('단양 소백산'). 풍경 그림이 늘어도 받은 스탬프가 바뀌지 않게 */
  const isMountPlace = place => firstPlaceKind(place,false,['jeju','busan','south','heritage','gangneung','sokcho','lake'])==='mount';
  function pickScene(place, title, start) {
    const se=season(start), kind=firstPlaceKind(place,false)||firstPlaceKind(title,true);
    if (kind==='abroadSea') return 'sea-summer';
    if (kind==='abroad') return 'abroad';
    if (kind==='seoul') return 'seoul-spring';
    if (['heritage','lake','city'].includes(kind)) return kind;
    if (['sea','jeju','busan','south','gangneung','sokcho'].includes(kind)) return kind+(se==='spring'||se==='summer'?'-summer':'-winter');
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
  /* ── 타고 가는 일정 (v12.7.0) ─────────────────────────────
     "제주 → 부산"을 도착 도시의 시청 지도로 보여 주면 길찾기도 거리도 틀립니다. 두 곳과 시각을 나눠 읽습니다. */
  const AIRPORTS={'제주':['제주공항','제주국제공항'],'부산':['김해공항','김해국제공항'],'김해':['김해공항','김해국제공항'],'김포':['김포공항','김포국제공항'],'인천':['인천공항','인천국제공항'],
    '대구':['대구공항','대구국제공항'],'광주':['광주공항','광주공항'],'청주':['청주공항','청주국제공항'],'여수':['여수공항','여수공항'],'울산':['울산공항','울산공항'],'포항':['포항경주공항','포항경주공항'],'포항경주':['포항경주공항','포항경주공항'],
    '사천':['사천공항','사천공항'],'진주':['사천공항','사천공항'],'양양':['양양공항','양양국제공항'],'무안':['무안공항','무안국제공항'],'군산':['군산공항','군산공항'],'원주':['원주공항','원주공항']};
  const airportKey=s=>String(s||'').replace(/\s+/g,'').replace(/(국제|국내)?공항.*$/,'').replace(/\(.*$/,'');
  /* 서울은 김포인지 인천인지 알 수 없으므로 고르지 않습니다 */
  function airportOf(name){
    const k=airportKey(name), a=AIRPORTS[k];
    if(a)return {label:a[0],place:a[1],home:true};
    if(k==='서울')return {label:'서울',place:'',home:true,ask:true};
    return {label:String(name||'').trim(),place:/공항/.test(name||'')?String(name).trim():'',home:false};
  }
  const mins=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?+m[1]*60+ +m[2]:NaN;};
  const hhmm=t=>{const m=/(\d{1,2}):(\d{2})/.exec(String(t||''));return m&&+m[1]<24&&+m[2]<60?m[1].padStart(2,'0')+':'+m[2]:'';};
  function rideOf(it){
    if(!it||it.cat!=='transport')return null;
    const m=/^\s*(.{1,40}?)\s*(?:→|➝|⇒|->|–|—)\s*(.{1,60}?)\s*$/.exec(String(it.title||''));if(!m)return null;
    const from=m[1].trim(), to=m[2].replace(/\s*\([^()]*\)\s*$/,'').replace(/\s+[A-Z][A-Z0-9]\s?\d{2,4}$/,'').trim();
    if(!from||!to||from==='출발'||to==='도착'||/→|➝|⇒|->/.test(to))return null;
    const sub=String(it.sub||''), resv=(/예약번호\s*:?\s*([A-Za-z0-9][A-Za-z0-9-]*)/.exec(sub)||[])[1]||'', arr=hhmm((/도착\s*(\d{1,2}:\d{2})/.exec(sub)||[])[1]);
    const A=airportOf(from), B=airportOf(to);
    let kind=it.way||transportKind(it.title,sub,it.place);
    if(kind==='route'&&A.home&&B.home){
      if(/^(?=.*[A-Za-z])[A-Za-z0-9]{6}$/.test(resv))kind='plane';          /* 항공 예약번호는 영문이 섞인 여섯 자리입니다 */
      else if(!/^제주/.test(from)&&!/^제주/.test(to))return null;            /* 직접 운전해 가는 길일 수 있어 지도를 남깁니다 */
    }else if(kind==='route')return null;
    if(kind==='car')return null;
    const plane=kind==='plane', st=x=>/(역|터미널|항|공항|정류장|선착장)$/.test(x.replace(/\s*\(.*$/,''))?x:'';
    const gap=mins(arr)-mins(it.time), rest=sub.split(/\s*·\s*/).filter(x=>x&&!/^예약번호\s*:?\s*[A-Za-z0-9-]+$/.test(x)&&!/^도착\s*\d{1,2}:\d{2}$/.test(x)).join(' · ');
    return {kind,from:plane?A.label:from,to:plane?B.label:to,dep:it.time,arr,resv,rest,
      mins:gap>0&&(!plane||(A.home&&B.home))?gap:0, askStart:plane&&!!A.ask,
      startPlace:plane?A.place:st(from), endPlace:plane?B.place:(st(to)||String(it.place||'').trim()||to)};
  }
  /* 일정이 끝나는 시각 — 비는 시간과 '빠듯해요'는 출발이 아니라 여기서부터 셉니다 */
  function itemEnd(it){
    const r=rideOf(it), e=hhmm(r?r.arr:it&&it.tour&&it.tour.drop);
    return e&&mins(e)>mins(it.time)?e:(it&&it.time)||'';
  }
  /* ── 여행사 투어 (v12.7.0) — AI 가 읽은 값을 저장할 모양으로. 없는 값은 비워 두고 지어내지 않습니다 */
  function cleanTour(j){
    const s=(v,n)=>String(v==null||typeof v==='object'?'':v).replace(/\s+/g,' ').trim().slice(0,n), num=(v,max)=>{const n=Math.round(+v);return n>0&&n<=max?n:0;};
    const list=v=>Array.isArray(v)?v.filter(record):[];
    /* 내리는 시각은 근거 줄이 있을 때만 받습니다 — 캡처에서 잘린 18:30 을 AI 가 18:20 으로 지어낸 일이 있습니다 (2026-12-22) */
    const lines=j&&Array.isArray(j.drops)?j.drops.map(v=>s(v,120)).join(' | '):null;
    const seen=t=>{if(!t||lines===null)return t;const [h,m]=t.split(':').map(Number),mm=String(m).padStart(2,'0');return new RegExp('(^|\\D)0?('+h+'|'+(h%12||12)+')\\s*(:\\s*'+mm+'(?!\\d)|시\\s*'+(m?'0?'+m+'\\s*분'+(m===30?'|시\\s*반':''):'(?!\\s*\\d)')+')').test(lines)?t:'';};
    const meet=list(j&&j.meet).map(m=>({place:s(m.place,80).replace(/^(KTX|SRT)\s+/i,''),time:hhmm(m.time),drop:seen(hhmm(m.drop))})).filter(m=>m.place).slice(0,8);
    return {name:s(j&&j.name,100).replace(/^(\[[^\]]*\]\s*)+/,'').replace(/\s*·\s*/g,', '),meet,early:num(j&&j.early,120),
      course:list(j&&j.course).map(c=>({name:s(c.name,60),min:num(c.min,1440)})).filter(c=>c.name).slice(0,15),meal:s(j&&j.meal,40),tel:s(j&&j.tel,40)};
  }
  /* 붙여넣은 것이 링크 하나뿐인지, 투어 상품 글인지 */
  function pasteKind(text){
    const t=String(text||'').trim(), url=safeURL((/https?:\/\/[^\s<>"']+/.exec(t)||[])[0]||''), rest=t.replace(/https?:\/\/[^\s<>"']+/g,' ').trim();
    if(url&&rest.length<40)return {kind:'link',url};
    const tour=rest.length>300&&/투어/.test(rest)&&/만나는|미팅|집결|픽업|하차/.test(rest)&&/코스|소요|일정/.test(rest);
    return {kind:tour?'tour':'text',url};
  }
  /* ── 장소 이름 판정 (v12.6.0) ─────────────────────────────
     카카오 검색은 모르는 이름에도 '비슷한 1등'을 돌려줍니다. "할머니댁"을 적으면 가평의 다른 숙소가 나왔습니다.
     그래서 이름이 확실히 맞을 때만 받아들이고, 아니면 '모름'(null)으로 둡니다. 틀린 지도보다 없는 지도가 낫습니다. */
  const FAMILY='(?:외?할머니|외?할아버지|친?할머니|할머님|할아버님|시?부모님|시?어머니|시?아버지|장모님|장인어른|엄마|아빠|이모|고모|삼촌|외삼촌|큰아빠|작은아빠|언니|누나|오빠|형|동생|친구|지인|사돈|선배|후배)';
  const OWN_PLACE=new RegExp('^(?:'+FAMILY+'(?:님)?(?:네|의)?(?:집|댁|네|산소|아파트|사무실)?|(?:우리|저희|내|외가|외갓|친정|시|큰|작은|처갓|본)(?:집|댁)|(?:우리|저희|할머니|할아버지|부모님)(?:집|댁)(?:앞|옆|뒤|근처).*|집|집(?:앞|근처).*|외가|친가|본가|처가|친정|시댁|처갓댁|회사|직장|사무실|학교|유치원|어린이집|숙소|펜션|호텔|리조트|콘도|민박|게스트하우스|에어비앤비|캠핑장|글램핑장?|식당|맛집|카페|렌터카|렌트카|주차장|편의점|마트|병원|약국|공항|역|터미널|휴게소|산소|묘소|선산|만나는곳|집결지|미정)$');
  const squash=s=>String(s||'').toLowerCase().replace(/[\s·.,_\-()\[\]'"]/g,'');
  const alias=s=>squash(s).replace(/해수욕장/g,'해변').replace(/국제공항/g,'공항').replace(/제(?=\d)/g,'').replace(/여객터미널/g,'터미널');
  const REGION_WORD=/^(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(?:특별자치도|특별자치시|특별시|광역시|도|시)?$|^[가-힣]{1,5}(?:도|시|군|구|읍|면|동|리)$/;
  /* 우리끼리만 아는 이름인지. "서울 우리집", "경포 숙소"처럼 앞에 지역이 붙어도 알아봅니다 */
  function isOwnPlace(q){
    const w=String(q||'').trim().split(/\s+/).filter(Boolean); if(!w.length)return false;
    for(let i=0;i<w.length;i++){
      const tail=w.slice(i).join('');
      if(OWN_PLACE.test(tail)&&(i===0||w.slice(0,i).join('').length<=8))return true;
    }
    return false;
  }
  /* 일정 제목에서 장소로 찾아볼 말만 남깁니다. "부산역 도착" → "부산역", "점심" → ""(찾지 않음) */
  const DOING=/^(?:체크인|체크아웃|입실|퇴실|도착|출발|집합|산책|일출|일몰|노을|야경|구경|관람|방문|투어|탐방|서핑|수영|물놀이|등산|저녁|점심|아침|조식|중식|석식|식사|간식|야식|저녁식사|점심식사|아침식사|반납|대여|인수|픽업|예약|휴식|숙박|투숙|연박|이동|귀가|쇼핑|장보기|가기|보기|타기|먹기|들르기|[0-9]+박)$/;
  const NOT_PLACE=/^(?:브런치|디저트|커피|티타임|회식|회의|낮잠|온천|찜질방|사우나|노래방|영화|공연|전시|축제|자유시간|자유일정|준비|정리|생일파티|가족사진|사진찍기|기념품|선물|뷔페|돼지국밥|국밥|흑돼지|고기|삼겹살|갈비|회|초밥|횟집|칼국수|막국수|냉면|치킨|피자|빵집|베이커리|술|맥주|와인|시장|해변|바다|바닷가|계곡|공원|박물관|미술관|수족관|놀이공원|키즈카페|놀이터)$/;
  function titlePlace(title){
    let w=String(title||'').replace(/[\[\](){}<>~!?.,/|+&]|[^\S ]/g,' ').trim().split(/\s+/).filter(Boolean);
    while(w.length&&DOING.test(w[w.length-1]))w.pop();
    if(w.length)w[w.length-1]=w[w.length-1].replace(/(.{2,})(?:에서|까지)$/,'$1');
    const q=w.join(' ');
    if(q.length<2||q.length>40||isOwnPlace(q)||NOT_PLACE.test(w.join('')))return '';
    return q;
  }
  /* "부산 해운대"·"협재"처럼 바닷가로 알려진 이름은 구청·마을 한가운데가 아니라 그 해수욕장입니다 (v12.9.1).
     시·군·읍 이름("속초"·"주문진")은 그 고장 전체를 뜻하므로 그대로 둡니다. 다른 지역의 같은 이름은 여행 지역 것만 고릅니다 */
  const tripWords=region=>String(region||'').split(/[\s,·/]+/).map(alias).filter(x=>x.length>=2);
  const inRegion=(addr,region)=>tripWords(region).some(x=>alias(addr).includes(x));
  const AREA=/(?:구|면|동|리)$/;
  function beachOf(q,list,addrHit,opt){
    const o=opt||{}, last=alias(String(q||'').trim().split(/\s+/).pop());
    if(o.picked||last.length<2||/\d/.test(q)||(addrHit&&!AREA.test(addrHit.addr||'')))return null;
    const c=(list||[]).filter(r=>alias(r.name)===last+'해변'), area=addrHit?alias(String(addrHit.addr).split(' ').slice(0,2).join('')):'';
    return c.find(r=>inRegion(r.addr,o.region))||(area&&!o.title&&c.find(r=>alias(r.addr).includes(area)))||null;
  }
  /* 첫 검색에 해수욕장이 안 나올 때 한 번 더 찾아볼 말. 구·면·동·리로 읽힌 이름에만 */
  function beachQuery(q,list,addrHit,opt){
    const last=String(q||'').trim().split(/\s+/).pop();
    if(!addrHit||(opt||{}).picked||/\d/.test(q)||!AREA.test(addrHit.addr||'')||/(?:구|읍|면|동|해변|해수욕장)$/.test(last)||(list||[]).some(r=>alias(r.name)===alias(last)+'해변'))return '';
    return q+' 해수욕장';
  }
  /* "서면"·"미포"·"동성로"처럼 동네를 부르는 이름 (v12.9.3). 여행 지역 밖으로 잡혔거나 못 찾았을 때만 여행 지역을 붙여 다시 찾습니다.
     다른 도시 이름("김포"·"대전")은 정말 그곳일 수 있어 그대로 둡니다. 돌려주는 말이 비어 있으면 다시 찾지 않습니다 */
  function nearQuery(q,match,addrHit,opt){
    const o=opt||{}, near=tripWords(o.region), n=alias(q), first=String(o.region||'').trim().split(/[\s,·/]+/)[0];
    if(!near.length||first.length<2||o.picked||n.length<2||/\d/.test(q)||isOwnPlace(q)||near.some(x=>n.includes(x)))return '';
    if(match?inRegion(match.addr,o.region):o.title&&!addrHit)return '';
    if(addrHit&&(!/\s/.test(addrHit.addr)||/(?:시|군|도)$/.test(addrHit.addr)))return '';
    return first+' '+q;
  }
  /* 다시 찾은 것에서 고르기: 그 지역의 주소가 있으면 그곳, 없으면 그 이름이 붙은 곳들이 1.2km 안에 모여 있는 자리(역이 있으면 역) */
  function nearPlace(q,addrs,list,opt){
    const o=opt||{}, n=alias(q), a=(addrs||[]).find(x=>inRegion(x.addr,o.region)&&alias(String(x.addr).split(' ').pop()).startsWith(n));
    if(a)return a;
    const c=(list||[]).filter(r=>alias(r.name).includes(n)&&inRegion(r.addr,o.region));
    if(c.some(r=>alias(r.cat)===n)||c.filter(r=>alias(r.name).startsWith(n)&&/점$/.test(r.name)).length*2>c.length)return null;   /* 체인점 */
    const around=r=>c.filter(x=>distanceKm(r,x)<=1.2), best=c.reduce((m,r)=>{const g=around(r);return g.length>m.g.length?{r,g}:m;},{r:null,g:[]});
    if(best.g.length<4||best.g.length<c.length*.6)return null;
    const at=best.g.find(r=>alias(r.name).startsWith(n+'역'))||best.r;
    return {name:q,addr:String(at.addr).split(' ').slice(0,3).join(' '),lat:at.lat,lng:at.lng};
  }
  /* list: [{name,addr,lat,lng}] 검색 순서대로 · addrHit: 주소 검색 결과 또는 null · opt.region: 여행 지역 · opt.picked: 목록에서 직접 고른 이름 */
  function matchPlace(q,list,addrHit,opt){
    const o=opt||{}, n=alias(q); if(!n)return null;
    if(addrHit&&/\d/.test(q))return addrHit;                      /* 번지까지 적은 주소는 주소가 가장 정확 */
    if(!o.picked&&isOwnPlace(q))return null;
    const words=String(q).trim().split(/\s+/).map(alias).filter(Boolean);
    const ok=(list||[]).map(r=>{
      const name=alias(r.name), addr=alias(r.addr);
      if(name===n)return {r,exact:true};
      /* 적은 말 안에 장소 이름이 통째로 들어 있으면 그곳("조선호텔 그랜드조선 부산" 안의 그랜드조선 부산, "성산일출봉 일출") */
      if(words.length>1&&name.length>=4&&n.includes(name)&&!isOwnPlace(r.name)&&!REGION_WORD.test(r.name))return {r,exact:true,part:name.length};
      if(o.title&&words.length<2)return null;                      /* 제목이 한 낱말이면 이름이 똑같을 때만 */
      let left=name, hit=0;
      for(const x of words){
        if(left.includes(x)){left=left.replace(x,'|');hit++;}
        else if(!addr.includes(x.replace(/(?:특별자치도|특별시|광역시)$/,'').replace(/(강원|경기|제주)도$/,'$1')))return null;
      }
      if(!hit)return null;
      const head=left.split('|')[0];                               /* 이름 앞에 모르는 말이 붙으면 다른 곳("하율이네"할머니댁) */
      if(head&&!addr.includes(head))return null;
      return {r,exact:false};
    }).filter(Boolean);
    const full=ok.filter(x=>x.exact&&!x.part), top=Math.max(0,...ok.map(x=>x.part||0));
    if(!full.some(x=>!tripWords(o.region).length||inRegion(x.r.addr,o.region))){const b=beachOf(q,list,addrHit,o); if(b)return b;}
    const exact=full.length?full:ok.filter(x=>x.part&&x.part===top), pool=(exact.length?exact:ok).map(x=>x.r);
    const tail=/주차장|정류장|충전소|주유소|교차로|삼거리|사거리|출구|화장실/;
    if(o.title){                                                   /* 제목은 장소가 아닐 수 있어 여행 지역 밖이면 이름이 길고 똑같을 때만 */
      if(!pool.length)return null;
      const near=String(o.region||'').split(/[\s,·/]+/).map(alias).filter(x=>x.length>=2);
      if(!near.some(x=>alias(pool[0].addr).includes(x))&&!(exact.length&&alias(pool[0].name).length>=5))return null;
    }
    if(!exact.length&&addrHit)return addrHit;                     /* "강릉"·"주문진"처럼 지역 이름이면 그 지역 가운데 */
    const main=tail.test(q)?pool:(pool.filter(r=>!tail.test(r.name)).length?pool.filter(r=>!tail.test(r.name)):pool);
    if(main.length){
      const far=main.some(r=>Math.abs(r.lat-main[0].lat)>.25||Math.abs(r.lng-main[0].lng)>.3);
      if(!far)return main[0];
      const near=String(o.region||'').split(/[\s,·/]+/).map(alias).filter(x=>x.length>=2);
      const here=main.filter(r=>near.some(x=>alias(r.addr).includes(x)));   /* 이름이 같은 곳이 여러 지역에 있으면 여행 지역 것만 */
      return exact.length&&here.length?here[0]:addrHit&&inRegion(addrHit.addr,o.region)?addrHit:null;               /* 가게 이름만 적어 지점이 여럿이면 고르지 않습니다 */
    }
    return addrHit||null;
  }
  return { rideOf, itemEnd, cleanTour, pasteKind, isOwnPlace, matchPlace, beachQuery, nearQuery, nearPlace, inRegion, titlePlace, pickScene, transportKind, firstPlaceKind, isMountPlace, normalizeTrend, clone, merge, validDate, dateRange, safeURL, safeImage, jsText, validateTrip, normalizePlans, normalizeNews, placeTheme, discoveryFor, distanceKm, validateRec, REC_REGIONS, REC_CATS, removeAuthoredContent, linkSeat, planConflicts };
});
