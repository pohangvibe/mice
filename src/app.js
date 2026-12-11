(function(){
// ============================================================
// Pohang Vibe · MICE edition
// STEP 00 행사 진입(자동 입력) → 01 취향 → 02 코스(저녁 / 다음 날) → 03 스탬프 → 04 혜택
// 장소: 기존 사이트 데이터 + 저녁용 장소(카카오맵, 2026-12-10 확인)
// ============================================================
const J=id=>JSON.parse(document.getElementById(id).textContent);
const A=J('d-assets'), PLACES=J('d-places').places, FOOD=J('d-food'), TYPES=J('d-types'), Q1=J('d-q1'), PAIRS=J('d-pairs');
const base=Object.assign(Object.fromEntries(PLACES.map(p=>[p.id,p])),FOOD);
const app=document.getElementById('app'); const $=id=>document.getElementById(id);
const track=(name,params)=>{ try{ if(typeof window.gtag==='function') window.gtag('event',name,params||{}); }catch(e){} };
const url=k=>A[k]?`url('${A[k]}')`:'none';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CURSOR='<svg class="cur" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0h1v1h1v1h1v1h1v1h1v1h1v1H5v1h1v1H5v1H4V9H3V8H2v1H1v1H0z" fill="#1d2747"/><path d="M1 2h1v1h1v1h1v1h1v1h1v1H4v1H3V7H2v1H1z" fill="#fff"/></svg>';
const MAIN_SITE='https://pohangvibe.github.io/', SITE_URL='https://pohangvibe.github.io/mice/';

// ---------- language ----------
let LANG=(()=>{ try{ const m=location.search.match(/[?&]lang=(ko|en)/); if(m) return m[1]; const s=localStorage.getItem('pvm-lang'); if(s) return s; }catch(e){}
  return /^ko/i.test(navigator.language||'')?'ko':'en'; })();
const L=(en,ko)=>LANG==='ko'?ko:en;
const tx=o=>o==null?'':(typeof o==='string'?o:(o[LANG]||o.en));
const won=n=>LANG==='ko'?`${n.toLocaleString('ko-KR')}원`:`₩${n.toLocaleString('en-US')}`;
document.documentElement.lang=LANG;

// ---------- time ----------
const hm=t=>{t=((t%1440)+1440)%1440; return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');};
const DOW={en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ko:['일','월','화','수','목','금','토']};
const dayInfo=iso=>{ const [y,m,d]=iso.split('-').map(Number); const dt=new Date(y,m-1,d); return {iso,dow:dt.getDay(),month:m,day:d}; };
const isoOf=dt=>`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
const addDays=(iso,n)=>{ const [y,m,d]=iso.split('-').map(Number); return isoOf(new Date(y,m-1,d+n)); };
const dayLabel=iso=>{ const d=dayInfo(iso); return `${d.month}/${d.day} (${DOW[LANG][d.dow]})`; };
const SUNSET=[0,1060,1090,1115,1140,1165,1185,1185,1160,1120,1080,1050,1040]; // 월별 대략 일몰 시각(분)
const summer=mo=>mo>=4&&mo<=10;

// ---------- 행사장·숙소·역 ----------
const PTS={
  stay:{lat:36.0249,lng:129.3676,emoji:'🏨',name:{en:'Stay Hotel Pohang',ko:'포항 스테이호텔'}},
  lahan:{lat:36.0616,lng:129.3786,zone:'Y',emoji:'🏨',name:{en:'Lahan Hotel Pohang',ko:'라한호텔 포항'}},
  poscointl:{lat:36.0133,lng:129.3213,emoji:'🏛',name:{en:'POSCO International Center',ko:'포스코국제관'}},
  station:{lat:36.0712,lng:129.3406,zone:'S',emoji:'🚉',name:{en:'Pohang Station (KTX)',ko:'포항역 (KTX)'}},
  terminal:{lat:36.0132,lng:129.3501,emoji:'🚌',name:{en:'Pohang Bus Terminal',ko:'포항 시외버스터미널'}}
};
const HOTELS=['stay','lahan'], ENDS=['station','terminal'];

// ---------- 행사 (주최사가 등록하는 정보 → QR로 자동 입력) ----------
const EVENTS={
  hackathon:{name:{en:'2026 Pohang MICE Startup Hackathon',ko:'2026 포항 MICE 창업 해커톤'},real:true,venue:'stay',hotel:'stay',
    sched:{en:'Fri 12/11 16:30 – Sat 12/12 12:00 · Stay Hotel Pohang',ko:'12/11(금) 16:30 – 12/12(토) 12:00 · 포항 스테이호텔'},
    evening:{date:'2026-12-11',from:1080,until:1320,note:{en:'The hackathon runs overnight, so set this to any free time you get.',ko:'밤샘 일정이라, 자유 시간이 생기면 그 시간에 맞춰 조정하세요.'}},
    nextday:{date:'2026-12-12',from:720,start:'stay',until:1080,recommended:true,note:{en:'Dismissal at 12:00 on Saturday. Look around before your train home.',ko:'토요일 12:00 해산. 돌아가는 기차 전까지 둘러보세요.'}}},
  conference:{name:{en:'Pohang International Smart Materials Conference',ko:'포항 국제 스마트소재 학술대회'},real:false,venue:'poscointl',hotel:'lahan',
    sched:{en:'Wed 3/10 – Fri 3/12/2027 · sessions end 17:30 · POSCO International Center',ko:'2027. 3/10(수) – 3/12(금) · 매일 17:30 종료 · 포스코국제관'},
    evening:{date:'2027-03-10',from:1080,until:1320,recommended:true,note:{en:'Sessions end at 17:30 every day.',ko:'세션은 매일 17:30에 끝나요.'}},
    nextday:{date:'2027-03-13',from:660,start:'lahan',until:1020,note:{en:'The conference ends on Friday. Stay Saturday and look around after check-out.',ko:'금요일에 끝나는 행사예요. 토요일 체크아웃 후 둘러보고 돌아가세요.'}}}
};
const EVENT_ID=(()=>{ const m=location.search.match(/[?&]event=([a-z0-9-]+)/i); return m&&EVENTS[m[1].toLowerCase()]?m[1].toLowerCase():'hackathon'; })(); // 기본: 2026 포항 MICE 창업 해커톤

// ---------- 장소 ----------
// kind: sight | food | bar | cafe · v=[바다,맛,이야기,자연] 취향 점수(0~2) · win=[[입장 가능 시각, 마지막 입장·주문]] (분, 자정 이후는 +1440)
const K=(id,o)=>Object.assign({id},o);
const ALLDAY=()=>[[0,1800]];
const VENUES=[
  // 명소 (기존 사이트 데이터)
  K('yeongildae',{kind:'sight',stay:50,night:true,mood:'any',zone:'Y',win:ALLDAY,ko:{why:'바다 위 누각 영일정과 포스코 제철소 야경을 함께 볼 수 있는 도심 해변입니다.',hours:'24시간'}}),
  K('spacewalk',{kind:'sight',stay:50,mood:'lively',zone:'Y',win:d=>{const we=d.dow===0||d.dow===6; return [[600,(summer(d.month)?(we?1260:1200):(we?1080:1020))-50]];},closed:d=>d.dow===1&&d.day<=7,
    ko:{why:'롤러코스터 모양의 333m 철제 산책로로, 영일만이 한눈에 내려다보입니다.',hours:'11–3월 평일 10:00–17:00, 주말 ~18:00 / 4–10월 평일 ~20:00, 주말 ~21:00 · 매월 첫째 월요일 휴무'}}),
  K('steel-art',{kind:'sight',stay:50,mood:'calm',zone:'Y',win:d=>[[600,(summer(d.month)?1140:1080)-50]],closed:d=>d.dow===1,ko:{why:'철강 도시 포항의 정체성을 담은 현대미술관으로, 스페이스워크에서 걸어갈 수 있습니다.',hours:'10:00–18:00 (4–10월 ~19:00) · 월요일 휴관'}}),
  K('jukdo',{kind:'sight',stay:50,mood:'lively',zone:'D',win:()=>[[480,1230]],ko:{why:'포항 최대의 수산시장으로 물회, 대게, 회를 맛볼 수 있습니다.',hours:'08:00–22:00 (저녁엔 일찍 닫는 가게가 많음)'}}),
  K('canal',{kind:'sight',stay:40,night:true,mood:'calm',zone:'D',win:ALLDAY,ko:{why:'형산강과 옛 항구를 잇는 1.3km 운하로, 물길을 따라 산책로가 이어집니다.',hours:'산책로 상시 개방 · 크루즈 약 10:20–16:50'}}),
  K('warship',{kind:'sight',stay:40,mood:'any',zone:'D',win:()=>[[540,1040]],ko:{why:'운하에 정박한 1,200톤급 퇴역 초계함으로, 갑판과 선실, 함교를 둘러볼 수 있습니다.',hours:'09:00–18:00'}}),
  K('railforest',{kind:'sight',stay:40,night:true,mood:'calm',zone:'R',win:ALLDAY,ko:{why:'옛 철길을 4.3km 도심 숲길로 바꾼 곳으로, 공사 중 터져 나온 천연가스 불꽃이 지금도 타오릅니다.',hours:'상시 개방'}}),
  K('homigot',{kind:'sight',stay:45,mood:'any',day:true,win:ALLDAY,ko:{why:'한반도에서 해가 가장 먼저 뜨는 곳으로, 바다 위 \'상생의 손\' 조형물이 상징입니다.',hours:'24시간'}}),
  K('lighthouse-museum',{kind:'sight',stay:50,mood:'calm',day:true,win:()=>[[540,1050]],closed:d=>d.dow===1,ko:{why:'호미곶에 있는 국내 유일의 등대 박물관입니다.',hours:'09:00–18:00 (입장 17:30까지) · 월요일 휴관'}}),
  K('guryongpo-street',{kind:'sight',stay:50,mood:'any',day:true,win:()=>[[540,1080]],ko:{why:'1920년대 일본인 가옥이 남아 있는 거리로, 드라마 \'동백꽃 필 무렵\' 촬영지입니다.',hours:'상시 개방 (가게는 대체로 18시 전후 마감)'}}),
  K('guryongpo-port',{kind:'sight',stay:30,mood:'lively',day:true,win:ALLDAY,ko:{why:'대게와 과메기로 유명한 동해안의 큰 어항입니다.',hours:'상시 개방'}}),
  K('jusangjeolli',{kind:'sight',stay:30,mood:'calm',day:true,win:ALLDAY,ko:{why:'바닷가에 부채꼴로 펼쳐진 주상절리입니다.',hours:'상시 개방'}}),
  K('gwamegi',{kind:'sight',stay:40,mood:'calm',day:true,win:()=>[[540,1050]],closed:d=>d.dow===1,ko:{why:'포항 겨울 별미 과메기의 역사와 만드는 법을 보여 주는 박물관입니다.',hours:'09:00–18:00 · 월요일 휴관'}}),
  K('yeonorang',{kind:'sight',stay:60,mood:'calm',day:true,win:ALLDAY,ko:{why:'연오랑세오녀 설화를 테마로 한 바닷가 공원입니다.',hours:'공원 상시 개방 · 귀비고 10:00–18:00 (월요일 휴관)'}}),
  K('damupo',{kind:'sight',stay:40,mood:'calm',day:true,win:()=>[[540,1080]],ko:{why:'흰 벽과 바다가 어우러진 작은 해안 마을로, 해녀 체험이 가능합니다.',hours:'09:00–18:00'}}),
  K('igari',{kind:'sight',stay:40,mood:'any',day:true,win:d=>[[540,(d.month>=6&&d.month<=8?1200:1080)-40]],ko:{why:'닻 모양의 바다 위 전망대입니다.',hours:'09:00–18:00 (6–8월 ~20:00)'}}),
  K('naeyeonsan',{kind:'sight',stay:120,mood:'calm',day:true,win:d=>[[480,SUNSET[d.month]-120]],ko:{why:'보경사 옆 계곡을 따라 폭포가 이어지는 산입니다.',hours:'상시 개방 (해 지기 전 하산 권장)'}}),
  K('yeonsan-spa',{kind:'sight',stay:90,mood:'calm',day:true,win:()=>[[330,1200]],ko:{why:'내연산 아래의 온천 공원입니다.',hours:'05:30–21:00 (입장 20:00까지)'}}),
  K('robolife',{kind:'sight',stay:50,mood:'any',day:true,win:()=>[[600,990]],closed:d=>d.dow===0||d.dow===1,ko:{why:'로봇 기술을 직접 보고 체험하는 박물관입니다.',hours:'10:00–18:00 (매표 16:30까지) · 일·월요일 휴관'}}),
  K('gongjin-market',{kind:'sight',stay:45,mood:'lively',day:true,win:()=>[[540,780]],closed:d=>![1,6,11,16,21,26].includes(d.day),ko:{why:'끝자리 1·6일에 열리는 바닷가 오일장입니다.',hours:'장날(1·6·11·16·21·26일) 오전'}}),
  // 명소 (새로 추가)
  K('songdo',{kind:'sight',stay:30,night:true,mood:'calm',v:[2,0,0,1],win:ALLDAY,lat:36.0345,lng:129.3808,isNew:true,kakao:'8125413',art:'ic_wave',
    name:{en:'Songdo Beach',ko:'송도해수욕장'},why:{en:'A quiet city beach next to the canal, with the steelworks lights across the water at night. Rated 4.3 on Kakao Map (43).',ko:'포항운하 옆의 조용한 도심 해변으로, 밤에는 바다 건너 제철소 불빛이 보입니다. 카카오맵 4.3점(43건).'},
    hours:{en:'Open all the time',ko:'상시 개방'}}),
  // 식당 (기존)
  K('f-hwanyeo',{kind:'food',meal:'LD',food:['seafood'],zone:'Y',mood:'any',win:()=>[[660,900],[960,1170]],ko:{menu:'물회',why:'설머리 물회 거리의 대표 물회집입니다.',hours:'09:30–19:30 (브레이크 15:00–16:00)'}}),
  K('f-mukdori',{kind:'food',meal:'LD',food:['seafood'],zone:'Y',mood:'lively',group:true,drink:true,win:()=>[[600,1500]],ko:{menu:'대게·해산물 세트',why:'영일대 해변 근처 해산물 식당. 카카오맵 4.5점(144건).',hours:'10:00–05:00'}}),
  K('f-pogal',{kind:'food',meal:'LD',food:['meat'],zone:'Y',mood:'lively',group:true,drink:true,win:()=>[[690,1440]],ko:{menu:'갈비',why:'영일대 해변 근처 갈빗집. 카카오맵 4.0점(318건).',hours:'11:30–01:00'}}),
  K('f-suhyang',{kind:'food',meal:'LD',food:['seafood','market'],zone:'D',mood:'any',win:()=>[[630,1170]],closed:d=>d.dow===3,ko:{menu:'물회',why:'죽도시장 안 횟집. 카카오맵 4.3점(141건).',hours:'10:30–20:00 · 수요일 휴무'}}),
  K('f-yeonggwang',{kind:'food',meal:'LD',food:['seafood','market'],zone:'D',mood:'lively',group:true,drink:true,win:()=>[[600,1260]],ko:{menu:'대게 (세트는 보통 2인 이상)',why:'죽도시장의 대게·회 전문점. 카카오맵 4.0점(56건).',hours:'10:00–22:00'}}),
  K('f-janggi',{kind:'food',meal:'LD',food:['market','familiar'],zone:'D',mood:'calm',win:()=>[[480,840],[900,1110]],closed:d=>d.dow===1,ko:{menu:'소고기 곰탕',why:'죽도시장 근처의 65년 된 곰탕집입니다.',hours:'08:00–19:00 (브레이크 14:00–15:00) · 월요일 휴무'}}),
  K('f-daehwa',{kind:'food',meal:'L',food:['market'],zone:'D',mood:'any',win:()=>[[360,930]],closed:d=>d.dow===0,ko:{menu:'보리밥',why:'죽도시장 안 아침 일찍 여는 밥집. 카카오맵 4.2점(107건).',hours:'06:00–16:00 · 일요일 휴무'}}),
  K('f-sushimura',{kind:'food',meal:'LD',food:['seafood','familiar'],zone:'R',mood:'calm',win:()=>[[720,840],[1070,1230]],closed:d=>d.dow===0,ko:{menu:'초밥 세트',why:'철길숲 근처 초밥집. 카카오맵 4.2점(64건).',hours:'12:00–21:00 (브레이크 14:00–17:50) · 일요일 휴무'}}),
  K('f-biryong',{kind:'food',meal:'LD',food:['familiar'],zone:'R',mood:'any',win:()=>[[660,930],[990,1230]],ko:{menu:'통오징어 짬뽕',why:'철길숲 근처 중식당. 카카오맵 3.5점(42건).',hours:'11:00–21:00 (브레이크 15:30–16:30)'}}),
  K('f-crabmart',{kind:'food',meal:'LD',food:['seafood'],day:true,mood:'lively',win:()=>[[540,1200]],ko:{menu:'대게',why:'구룡포 대게 식당입니다.',hours:'09:00–20:30'}}),
  K('f-daecheon',{kind:'food',meal:'L',food:['seafood','market'],day:true,mood:'any',win:()=>[[510,1110]],ko:{menu:'모리국수',why:'구룡포의 모리국수 식당입니다.',hours:'08:30–19:00'}}),
  K('f-deungsan',{kind:'food',meal:'L',food:['familiar'],day:true,mood:'calm',win:()=>[[600,1170]],ko:{menu:'산채비빔밥',why:'보경사 입구의 식당입니다.',hours:'10:00–20:00'}}),
  // 식당 (새로 추가)
  K('n-ydhoe',{kind:'food',meal:'LD',food:['seafood'],zone:'Y',mood:'calm',drink:true,isNew:true,lat:36.0643,lng:129.3867,kakao:'1591329014',win:()=>[[630,1230]],art:'m_mulhoe',
    name:{en:'Yeongildae Hoetjip',ko:'영일대횟집'},menu:{en:'Sashimi and mulhoe',ko:'회·물회'},rating:'4.5 (48)',hours:{en:'10:30–21:30',ko:'10:30–21:30'},
    why:{en:'A raw-fish restaurant on the Yeongildae coastal road. Rated 4.5 on Kakao Map (48).',ko:'영일대 해안도로의 횟집. 카카오맵 4.5점(48건).'}}),
  K('n-kkotdwaeji',{kind:'food',meal:'D',food:['meat'],zone:'Y',mood:'lively',group:true,drink:true,isNew:true,lat:36.0591,lng:129.3776,kakao:'959388742',win:()=>[[960,1515]],art:'m_galbi',
    name:{en:'Kkotdwaeji Sikdang',ko:'꽃돼지식당'},menu:{en:'Korean BBQ pork',ko:'돼지고기 구이'},rating:'4.2 (20)',hours:{en:'16:00–02:00, last order 01:15',ko:'16:00–02:00, 라스트오더 01:15'},
    why:{en:'A busy BBQ place near Yeongildae, good for a group dinner with drinks. Rated 4.2 on Kakao Map (20).',ko:'영일대 근처 고깃집으로, 동료들과 술 한잔 곁들인 저녁에 좋습니다. 카카오맵 4.2점(20건).'}}),
  K('n-cocomaguro',{kind:'food',meal:'D',food:['seafood'],zone:'Y',mood:'calm',drink:true,isNew:true,lat:36.0573,lng:129.3769,kakao:'1910308371',win:()=>[[1050,1380]],art:'m_sushi',
    name:{en:'Coco Maguro',ko:'코코마구로'},menu:{en:'Tuna sashimi',ko:'참치회'},rating:'4.6 (10)',hours:{en:'17:30–24:00',ko:'17:30–24:00'},
    why:{en:'A quiet tuna sashimi bar near Yeongildae. Rated 4.6 on Kakao Map (10).',ko:'영일대 근처의 조용한 참치횟집. 카카오맵 4.6점(10건).'}}),
  K('n-heojeongwoo',{kind:'food',meal:'D',food:['meat'],mood:'lively',group:true,drink:true,isNew:true,lat:36.0289,lng:129.3709,kakao:'1660541819',win:()=>[[960,1290]],art:'m_galbi',
    name:{en:'Heo Jeong-u Charcoal Grill',ko:'허정우의 숯불이야기'},menu:{en:'Charcoal-grilled meat',ko:'숯불고기'},rating:'4.6 (34)',hours:{en:'16:00–23:00, last order 21:30',ko:'16:00–23:00, 라스트오더 21:30'},
    why:{en:'A charcoal grill in Haedo-dong, a short walk from Stay Hotel. Rated 4.6 on Kakao Map (34).',ko:'스테이호텔에서 가까운 해도동 숯불구이집. 카카오맵 4.6점(34건).'}}),
  K('n-musoe',{kind:'food',meal:'D',food:['meat'],mood:'lively',group:true,drink:true,isNew:true,lat:36.0274,lng:129.3720,kakao:'1876384712',win:()=>[[960,1380]],art:'m_galbi',
    name:{en:'Jinjja Musoe Samgyeop',ko:'진짜무쇠삼겹 포항해도점'},menu:{en:'Pork belly on an iron plate',ko:'무쇠판 삼겹살'},rating:'4.4 (8)',hours:{en:'16:00–24:00',ko:'16:00–24:00'},
    why:{en:'A pork belly place near Stay Hotel with 200+ blog reviews.',ko:'스테이호텔 근처 삼겹살집으로, 블로그 리뷰가 200건이 넘습니다.'}}),
  K('n-jangryong',{kind:'food',meal:'LD',food:['familiar'],mood:'calm',isNew:true,lat:36.0134,lng:129.3721,kakao:'11959562',win:()=>[[660,1260]],art:'m_hansik',
    name:{en:'Jangryong Eel House',ko:'장룡민물장어나라'},menu:{en:'Grilled freshwater eel',ko:'민물장어구이'},rating:'4.8 (80)',hours:{en:'11:00–22:00',ko:'11:00–22:00'},
    why:{en:'A grilled eel restaurant south of Haedo-dong. Rated 4.8 on Kakao Map (80).',ko:'해도동 남쪽의 장어구이집. 카카오맵 4.8점(80건).'}}),
  K('n-haedong',{kind:'food',meal:'LD',food:['familiar'],mood:'any',isNew:true,lat:36.0214,lng:129.3699,kakao:'16238622',win:()=>[[630,920],[990,1110]],art:'m_jjamppong',
    name:{en:'Haedong Banjeom',ko:'해동반점'},menu:{en:'Chinese-Korean dishes',ko:'중화요리'},rating:'4.3 (28)',hours:{en:'10:30–19:00 (break 15:20–16:30), last order 18:30',ko:'10:30–19:00 (브레이크 15:20–16:30), 라스트오더 18:30'},
    why:{en:'A Chinese-Korean restaurant near Stay Hotel. Rated 4.3 on Kakao Map (28).',ko:'스테이호텔 근처 중식당. 카카오맵 4.3점(28건).'}}),
  // 술집 (새로 추가)
  K('n-hewa',{kind:'bar',mood:'calm',zone:'Y',isNew:true,lat:36.0547,lng:129.3763,kakao:'1518653520',win:()=>[[1080,1500]],art:'ic_drink',
    name:{en:'Hewa Dining & Izakaya',ko:'헤와다이닝&이자카야'},menu:{en:'Japanese small plates and sake',ko:'일본식 안주와 사케'},rating:'4.8 (64)',hours:{en:'18:00–02:00',ko:'18:00–02:00'},
    why:{en:'A calm izakaya by Yeongildae Beach, good for quiet talk. Rated 4.8 on Kakao Map (64).',ko:'영일대 해변의 조용한 이자카야로, 차분히 이야기하기 좋습니다. 카카오맵 4.8점(64건).'}}),
  K('n-minam',{kind:'bar',mood:'lively',group:true,zone:'Y',isNew:true,lat:36.0587,lng:129.3776,kakao:'1457620262',win:()=>[[1020,1440]],art:'ic_stall',
    name:{en:'Yeongildae Minam Pocha',ko:'영일대미남포차'},menu:{en:'Korean pub food and soju',ko:'포차 안주와 소주'},rating:'3.9 (37)',hours:{en:'10:00–01:00',ko:'10:00–01:00'},
    why:{en:'A lively indoor pojangmacha by the beach with 750 blog reviews, a classic Korean night out with a group.',ko:'블로그 리뷰 750건의 해변 앞 실내포차로, 동료들과 왁자지껄한 한국식 2차에 딱입니다.'}}),
  K('n-italybrew',{kind:'bar',mood:'lively',group:true,zone:'Y',isNew:true,lat:36.0616,lng:129.3786,kakao:'441282178',win:()=>[[1020,1440]],art:'ic_drink',
    name:{en:'Italy Brewery (Duho)',ko:'이태리양조장 포항두호점'},menu:{en:'Craft beer and pizza',ko:'수제맥주와 피자'},rating:'4.5 (8)',hours:{en:'17:00–01:00',ko:'17:00–01:00'},
    why:{en:'A craft beer pub on the ground floor of Lahan Hotel. Easy for groups and foreign guests.',ko:'라한호텔 1층의 수제맥주집으로, 단체나 외국인 손님도 편하게 갈 수 있습니다.'}}),
  K('n-yongyong',{kind:'bar',mood:'lively',group:true,zone:'Y',isNew:true,lat:36.0559,lng:129.3765,kakao:'86411379',win:()=>[[1020,1500]],art:'ic_drink',
    name:{en:'Yongyong Seonsaeng',ko:'용용선생 포항영일대점'},menu:{en:'Chinese-style dishes and drinks',ko:'중식 요리주점'},rating:'4.0 (11)',hours:{en:'17:00–02:00, last order 01:00',ko:'17:00–02:00, 라스트오더 01:00'},
    why:{en:'A busy pub with Chinese-style dishes, popular for after-work groups.',ko:'중식 안주가 나오는 요리주점으로, 퇴근 후 단체 모임이 많습니다.'}}),
  K('n-mybin',{kind:'bar',mood:'calm',zone:'Y',isNew:true,lat:36.0609,lng:129.3787,kakao:'626479893',win:()=>[[1080,1620]],art:'ic_drink',
    name:{en:'Mybin Cocktail Bar',ko:'마이빈'},menu:{en:'Cocktails',ko:'칵테일'},rating:'4.2 (18)',hours:{en:'18:00–03:00',ko:'18:00–03:00'},
    why:{en:'A 6th-floor cocktail bar near Yeongildae for a quiet last drink. Rated 4.2 on Kakao Map (18).',ko:'영일대 근처 6층의 칵테일바로, 조용히 마지막 한잔하기 좋습니다. 카카오맵 4.2점(18건).'}}),
  K('n-samjak',{kind:'bar',mood:'lively',group:true,isNew:true,lat:36.0254,lng:129.3666,kakao:'27172422',win:()=>[[990,1410]],art:'ic_stall',
    name:{en:'Samjak Geori Pocha',ko:'삽작거리 실내포차'},menu:{en:'Korean pub food and soju',ko:'포차 안주와 소주'},rating:'4.8 (4)',hours:{en:'16:30–24:00',ko:'16:30–24:00'},
    why:{en:'A small neighborhood pocha next to Stay Hotel. Few reviews yet, but the closest option.',ko:'스테이호텔 바로 옆 동네 포차. 리뷰는 적지만 가장 가까운 곳입니다.'}}),
  // 카페 (기존 + 새로 추가)
  K('f-obremen',{kind:'cafe',ocean:true,zone:'Y',mood:'any',win:()=>[[600,1320]],ko:{menu:'디저트·커피',why:'환호공원 근처 해안도로의 디저트 카페. 카카오맵 4.0점(172건).',hours:'10:00–22:30'}}),
  K('f-ohuae',{kind:'cafe',ocean:true,zone:'Y',mood:'calm',win:()=>[[660,1290]],closed:d=>d.dow===1,ko:{menu:'커피',why:'설머리 물회 거리 해안도로의 카페. 카카오맵 4.2점(47건).',hours:'11:00–22:00 · 월요일 휴무'}}),
  K('f-simin',{kind:'cafe',zone:'D',mood:'any',win:()=>[[540,1290]],ko:{menu:'옛날 빵',why:'죽도시장 근처의 오래된 빵집. 카카오맵 3.9점(142건).',hours:'09:00–22:00'}}),
  K('f-deporch',{kind:'cafe',zone:'R',mood:'calm',win:()=>[[600,1290]],ko:{menu:'커피',why:'철길숲 근처 카페. 카카오맵 4.2점(33건).',hours:'10:00–22:00'}}),
  K('f-cape-lounge',{kind:'cafe',ocean:true,day:true,mood:'calm',win:()=>[[540,1170]],ko:{menu:'커피',why:'호미곶 바다 앞 카페입니다.',hours:'09:00–20:00'}}),
  K('f-kkamellia',{kind:'cafe',day:true,mood:'any',win:()=>[[570,1110]],ko:{menu:'동백 디저트',why:'구룡포 일본인 가옥 거리의 카페입니다.',hours:'09:30–19:00'}}),
  K('n-heyan',{kind:'cafe',ocean:true,zone:'Y',mood:'any',isNew:true,lat:36.0649,lng:129.3863,kakao:'464239111',win:()=>[[600,1410]],art:'m_dessert',
    name:{en:'Heyan',ko:'헤이안'},menu:{en:'Desserts with a sea view',ko:'바다 전망 디저트'},rating:'3.9 (165)',hours:{en:'10:00–24:00',ko:'10:00–24:00'},
    why:{en:'A four-floor dessert café on the coastal road, open until midnight.',ko:'해안도로의 4층짜리 디저트 카페로, 자정까지 엽니다.'}}),
  K('n-frank',{kind:'cafe',ocean:true,zone:'Y',mood:'calm',isNew:true,lat:36.0643,lng:129.3869,kakao:'1589874103',win:()=>[[660,1290]],art:'m_coffee',
    name:{en:'Frank Coffee Bar',ko:'프랭크커핀바'},menu:{en:'Specialty coffee',ko:'스페셜티 커피'},rating:'4.7 (29)',hours:{en:'11:00–22:00, last order 21:30',ko:'11:00–22:00, 라스트오더 21:30'},
    why:{en:'A coffee bar on the Yeongildae coastal road. Rated 4.7 on Kakao Map (29).',ko:'영일대 해안도로의 커피바. 카카오맵 4.7점(29건).'}}),
  K('n-sandy',{kind:'cafe',zone:'Y',mood:'calm',isNew:true,lat:36.0653,lng:129.3839,kakao:'890535594',win:()=>[[660,1290]],art:'m_coffee',
    name:{en:'Sandy Lake Yeongildae',ko:'샌디레이크영일대'},menu:{en:'Coffee',ko:'커피'},rating:'4.7 (23)',hours:{en:'11:00–22:00',ko:'11:00–22:00'},
    why:{en:'A quiet coffee shop near Hwanho Park. Rated 4.7 on Kakao Map (23).',ko:'환호공원 근처의 조용한 커피숍. 카카오맵 4.7점(23건).'}}),
  K('n-twosome',{kind:'cafe',zone:'Y',mood:'any',isNew:true,lat:36.0574,lng:129.3769,kakao:'17929262',win:()=>[[600,1470]],art:'m_dessert',
    name:{en:'A Twosome Place Yeongildae',ko:'투썸플레이스 포항영일대점'},menu:{en:'Coffee and cake',ko:'커피와 케이크'},rating:'4.4 (19)',hours:{en:'10:00–01:00',ko:'10:00–01:00'},
    why:{en:'A chain café on the beach road, open until 1 a.m.',ko:'해변 도로의 프랜차이즈 카페로, 새벽 1시까지 엽니다.'}})
];
const V=Object.fromEntries(VENUES.map(v=>[v.id,v]));
for(const v of VENUES){ const b=base[v.id]; if(b){ v.lat=b.lat; v.lng=b.lng; v.b=b; if(!v.v&&Q1[v.id]) v.v=Q1[v.id]; if(b.art&&!v.art) v.art='m_'+b.art; }
  if(!v.v) v.v=[0,0,0,0]; if(A['p_'+v.id]) v.art='p_'+v.id; }
V.yeongildae.art='yeongildae_hd';
// 제휴 매장 (시연용 예시)
// Vibe Pass 가맹점: 실제 가게, 혜택은 해커톤 시연용 가상 예시 (실제 매장과 협의 전)
const PERKS={
 'f-obremen':['Free drink upgrade with any cake','케이크 주문 시 음료 1,000원 할인'],'f-ohuae':['Free size-up','음료 사이즈 업 무료'],
 'f-simin':['10% off bread over ₩10,000','빵 1만 원 이상 구매 시 10% 할인'],'f-deporch':['₩1,000 off an Americano','아메리카노 1,000원 할인'],
 'n-heyan':['10% off desserts','디저트 10% 할인'],'n-frank':['Free cookie with hand-drip coffee','핸드드립 주문 시 쿠키 증정'],'n-sandy':['Free size-up','음료 사이즈 업 무료'],
 'f-hwanyeo':['Free soft drink with mulhoe','물회 주문 시 음료수 1병 증정'],'f-mukdori':['10% off the snow crab set','대게 세트 10% 할인'],
 'f-pogal':['Free naengmyeon for groups of 4+','4인 이상 방문 시 냉면 1그릇 증정'],'f-suhyang':['Free rice with mulhoe','물회 주문 시 공깃밥 무료'],
 'f-yeonggwang':['5% off the snow crab set','대게 세트 5% 할인'],'f-janggi':['Free size-up on gomtang','곰탕 특 사이즈 업 무료'],
 'f-sushimura':['10% off the lunch set','런치 세트 10% 할인'],'n-ydhoe':['Free spicy fish stew with sashimi','회 주문 시 매운탕 무료'],
 'n-kkotdwaeji':['Free soft drink with 3+ servings','3인분 이상 주문 시 음료 1병 증정'],'n-heojeongwoo':['10% off for event guests','행사 참가자 10% 할인'],
 'n-musoe':['Free fried rice for one','볶음밥 1인분 무료'],
 'n-hewa':['First highball 1+1','첫 잔 하이볼 1+1'],'n-minam':['Free side dish for groups of 4+','4인 이상 안주 1개 서비스'],
 'n-italybrew':['First craft beer 1+1','수제맥주 첫 잔 1+1'],'n-mybin':['₩2,000 off a signature cocktail','시그니처 칵테일 2,000원 할인'],'n-samjak':['10% off food','안주 10% 할인'],
 'r-thanks':['Free Pohang postcard over ₩10,000','1만 원 이상 구매 시 포항 엽서 증정'],'r-pinky':['10% off','전 품목 10% 할인'],
 'r-smile':['Free sticker over ₩5,000','5천 원 이상 구매 시 스티커 증정'],'r-fromus':['10% off crafts','공예 소품 10% 할인'],
 'r-yacht':['10% off the tour','탑승료 10% 할인'],'r-photoism':['One extra print','촬영 시 사진 1장 추가 인화'],'r-oi':['15% off the class','클래스 15% 할인'],
 'r-byeorim':['10% off the class','체험비 10% 할인'],'r-maple':['10% off the class','클래스 10% 할인'],'r-potrijou':['10% off the class','체험비 10% 할인']};
const PARTNER=new Set(Object.keys(PERKS));
const PERK={food:{en:'10% off for event guests',ko:'행사 참가자 10% 할인'},bar:{en:'First drink 1+1 for event guests',ko:'행사 참가자 첫 잔 1+1'},cafe:{en:'Free size-up for event guests',ko:'행사 참가자 사이즈 업 무료'}};
const KONAME={yeongildae:'영일대해수욕장',jukdo:'죽도시장'};
// Vibe Pass 전용 제휴 업체 (쇼핑·체험)
const EXTRA=[ // 실제 가게(카카오맵 확인, 2026-12) · 쇼핑·체험 제휴처. 혜택 내용만 시연용 가상
 K('r-thanks',{kind:'shop',pspot:true,emoji:'🛍',stay:25,mood:'calm',zone:'Y',lat:36.0678,lng:129.3909,kakao:'206808130',v:[2,0,2,1],win:()=>[[720,1140]],area:{en:'Hwanho Park',ko:'환호공원 앞'},rating:'4.0 (6)',
   name:{en:'Thanks a Lot',ko:'땡스얼랏'},menu:{en:'Pohang-themed goods',ko:'포항 테마 굿즈와 소품'},hours:{en:'Daily 12:00–19:00',ko:'매일 12:00–19:00'},
   why:{en:'A goods shop right by Hwanho Park, with souvenirs inspired by Pohang landmarks.',ko:'환호공원 바로 앞의 소품숍으로, 포항 명소를 모티브로 한 굿즈와 잡화를 팝니다.'}}),
 K('r-pinky',{kind:'shop',pspot:true,emoji:'🎀',stay:25,mood:'lively',zone:'Y',lat:36.0591,lng:129.3757,kakao:'1838620511',v:[1,0,2,2],win:()=>[[780,1200]],closed:d=>d.dow===1,area:{en:'Duho-dong, near Yeongildae',ko:'영일대 근처 두호동'},rating:'5.0 (12)',
   name:{en:'Pinky Pinky',ko:'핑키핑키'},menu:{en:'Cute goods and accessories',ko:'아기자기한 소품과 액세서리'},hours:{en:'Tue–Sun 13:00–20:00 · closed Mon',ko:'화–일 13:00–20:00 · 월요일 휴무'},
   why:{en:'A small, colorful goods shop a short walk from Yeongildae Beach.',ko:'영일대 해변에서 걸어갈 수 있는 아기자기한 소품숍입니다.'}}),
 K('r-smile',{kind:'shop',pspot:true,emoji:'🧸',stay:20,mood:'calm',zone:'Y',lat:36.0688,lng:129.3950,kq:'스마일슈퍼마켓 포항 환호동',v:[1,0,1,2],win:()=>[[780,1140]],area:{en:'Hwanho-dong',ko:'환호동'},
   name:{en:'Smile Supermarket',ko:'스마일슈퍼마켓'},menu:{en:'Goods and small gifts',ko:'소품과 작은 선물'},hours:{en:'Daily 13:00–19:00',ko:'매일 13:00–19:00'},
   why:{en:'A tiny goods shop near Hwanho Park, easy to pair with Space Walk.',ko:'환호공원 근처의 작은 소품 가게로, 스페이스워크와 함께 들르기 좋습니다.'}}),
 K('r-fromus',{kind:'shop',pspot:true,emoji:'🧶',stay:30,mood:'calm',zone:'D',lat:36.0376,lng:129.3648,kq:'프롬어스 포항 중앙상가',v:[1,0,3,1],win:()=>[[720,1080]],area:{en:'Old town · Jungang shopping street',ko:'원도심 중앙상가'},
   name:{en:'From Us',ko:'프롬어스'},menu:{en:'Handmade crafts',ko:'공예 소품'},hours:{en:'Daily 12:00–18:00',ko:'매일 12:00–18:00'},
   why:{en:'A craft studio and shop in the old-town shopping street.',ko:'원도심 중앙상가 골목의 공예 공방 겸 소품 가게입니다.'}}),
 K('r-yacht',{kind:'exp',pspot:true,emoji:'⛵',stay:60,mood:'lively',zone:'Y',group:true,ocean:true,lat:36.0624,lng:129.3896,kq:'박선장 요트투어',v:[3,0,0,3],win:()=>[[600,1320]],area:{en:'Duho Marina, Yeongildae',ko:'영일대 두호 요트계류장'},rating:'4.7 (14)',
   name:{en:'Captain Park Yacht Tour',ko:'박선장 요트투어'},menu:{en:'Yacht tour of Yeongil Bay (booking advised)',ko:'영일만 요트 투어 (예약 권장)'},hours:{en:'Daily 10:00–22:00',ko:'매일 10:00–22:00'},
   why:{en:'A yacht tour around Yeongil Bay from Duho Marina, lovely at sunset. Rated 4.7 on Kakao Map (14).',ko:'두호 요트계류장에서 출발해 영일만을 도는 요트 투어로, 해 질 무렵이 특히 좋습니다. 카카오맵 4.7점(14건).'}}),
 K('r-photoism',{kind:'exp',pspot:true,art:'ic_camera',stay:20,mood:'lively',zone:'Y',group:true,lat:36.0591,lng:129.3790,kq:'포토이즘박스 영일대점',v:[2,0,1,2],win:()=>[[0,1440]],area:{en:'Yeongildae coastal road',ko:'영일대 해안로'},
   name:{en:'Photoism Box Yeongildae',ko:'포토이즘박스 영일대점'},menu:{en:'Self photo booth, 4 cuts',ko:'셀프 즉석 사진 4컷'},hours:{en:'Open 24 hours',ko:'24시간'},
   why:{en:'A 24-hour self photo booth on the beach road. Take a strip with the people you met.',ko:'해변 도로의 24시간 셀프 사진관이에요. 행사에서 만난 사람들과 한 장 남기기 좋아요.'}}),
 K('r-oi',{kind:'exp',pspot:true,emoji:'🎨',stay:60,mood:'calm',zone:'D',lat:36.0390,lng:129.3671,kq:'스튜디오오이 포항',v:[1,0,3,1],win:()=>[[600,1080]],area:{en:'Old town, Jungang-ro',ko:'원도심 중앙로'},
   name:{en:'Studio Oi',ko:'스튜디오오이'},menu:{en:'Art and craft one-day class (booking needed)',ko:'미술·공예 원데이 클래스 (예약 필요)'},hours:{en:'Daily 10:00–18:00',ko:'매일 10:00–18:00'},
   why:{en:'An art and craft studio in the old town, known for its one-day classes.',ko:'원도심의 미술·공예 공방으로, 원데이 클래스로 알려진 곳입니다.'}}),
 K('r-byeorim',{kind:'exp',pspot:true,emoji:'💍',stay:60,mood:'calm',zone:'Y',lat:36.0619,lng:129.3780,kq:'벼림금속공방',v:[1,0,2,2],win:()=>[[600,1140]],area:{en:'Duho-dong, near Yeongildae',ko:'영일대 근처 두호동'},
   name:{en:'Byeorim Metal Craft',ko:'벼림금속공방'},menu:{en:'Metal craft class (booking needed)',ko:'금속 공예 체험 (예약 필요)'},hours:{en:'Daily 10:00–19:00',ko:'매일 10:00–19:00'},
   why:{en:'A metal craft studio near Yeongildae where you make a small piece to take home.',ko:'영일대 근처의 금속 공예 공방으로, 작은 작품을 직접 만들어 가져갈 수 있어요.'}}),
 K('r-maple',{kind:'exp',pspot:true,emoji:'🍁',stay:60,mood:'lively',zone:'Y',group:true,lat:36.0661,lng:129.3839,kq:'메이플핸즈 스튜디오 포항',v:[1,0,2,1],win:()=>[[600,1200]],area:{en:'Duho-dong, near Yeongildae',ko:'영일대 근처 두호동'},
   name:{en:'Maple Hands Studio',ko:'메이플핸즈 스튜디오'},menu:{en:'Craft one-day class (booking needed)',ko:'공예 원데이 클래스 (예약 필요)'},hours:{en:'Daily 10:00–20:00',ko:'매일 10:00–20:00'},
   why:{en:'A craft studio near Yeongildae, fun to try with a group.',ko:'영일대 근처의 공예 스튜디오로, 여럿이 함께 체험하기 좋아요.'}}),
 K('r-potrijou',{kind:'exp',pspot:true,emoji:'🏺',stay:60,mood:'calm',lat:36.0683,lng:129.3727,kq:'포트리쥬 포항',v:[1,0,2,2],win:()=>[[540,1200]],area:{en:'Duho-dong, west of Yeongildae',ko:'두호동 (영일대 서쪽)'},
   name:{en:'Potrijou Pottery',ko:'포트리쥬'},menu:{en:'Pottery class (booking needed)',ko:'도자기 체험 (예약 필요)'},hours:{en:'Daily 09:00–20:00',ko:'매일 09:00–20:00'},
   why:{en:'A pottery studio in Duho-dong. Make your own cup or plate in Pohang.',ko:'두호동의 도자기 공방으로, 포항에서 나만의 컵이나 접시를 만들어 볼 수 있어요.'}})
];
for(const v of EXTRA){ if(!v.v) v.v=[0,0,0,0]; if(!v.area) v.area=v.zone==='Y'?{en:'Yeongildae',ko:'영일대'}:v.zone==='D'?{en:'Jukdo Market · old town',ko:'죽도시장 · 원도심'}:{en:'Near the venue',ko:'행사장 근처'}; VENUES.push(v); V[v.id]=v; }
const isPartner=id=>PARTNER.has(id)&&!!V[id];
const perkOf=id=>PERKS[id]?{en:PERKS[id][0],ko:PERKS[id][1]}:PERK[V[id].kind];
const PASS_IDS=[...PARTNER].filter(id=>V[id]);
const catOf=v=>v.kind==='bar'?'food':v.kind;
const vname=id=>{ const v=V[id]; if(v.name) return tx(v.name); return LANG==='ko'?(KONAME[id]||v.b.nameKo||v.b.name):v.b.name; };
const vmenu=id=>{ const v=V[id]; if(v.menu) return tx(v.menu); return LANG==='ko'&&v.ko&&v.ko.menu?v.ko.menu:(v.b&&v.b.menu)||''; };

// ---------- 이동 ----------
const ptOf=id=>PTS[id]||V[id];
const zoneOf=id=>(PTS[id]||V[id]||{}).zone||null;
const hv=(a,b)=>{const R=6371,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lng-a.lng)*r; const x=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2; return 2*R*Math.asin(Math.sqrt(x));};
const BUS={'D-Y':{line:'207',ride:18,fare:1200},'D-R':{line:'207',ride:26,fare:1200},'R-Y':{line:'207',ride:31,fare:1200},'S-Y':{line:'9000',ride:21,fare:1600},'D-S':{line:'305',ride:29,fare:1200}};
const ZSTOP={Y:'Woobang Beach Town',D:'Jungang Shopping Street',R:'Daejam Intersection',S:'Pohang Station'};
const STOPKO={'Daejam Intersection':'대잠사거리','Guryongpo Japanese House Street':'구룡포일본인가옥거리','Jukdo Fish Market':'죽도어시장','Jukdo Market':'죽도시장','Jungang Shopping Street':'중앙상가',"Pohang St. Mary's Hospital":'포항성모병원','Pohang Station':'포항역','Pohang Steelyard':'포항스틸야드','Supsil':'숲실','Woobang Beach Town':'우방비치타운','Yeongildae Beach':'영일대해수욕장'};
const memo={};
function leg(a,b,mode){ const k=a+'>'+b+'>'+mode; if(memo[k]) return memo[k];
  const pa=ptOf(a), pb=ptOf(b), d=hv(pa,pb), taxiMin=Math.round(6+1.67*d), taxiFare=Math.round((3550+1375*d)/100)*100; let r;
  if(d<=1.2) r={kind:'walk',min:Math.max(2,Math.round(d*1300/70)),fare:0,dist:Math.max(50,Math.round(d*130)*10)};
  else if(mode!=='bus') r={kind:'taxi',min:taxiMin,fare:taxiFare};
  else { const p=PAIRS[a+'>'+b]; let m;
    if(p&&(m=p[1].match(/^Bus (.+?) · (\d+) min \((.+?) → (.+?)\) · ₩([\d,]+)$/))) r={kind:'bus',min:p[0],line:m[1].replace(/Bus /g,''),from:m[3],to:m[4],fare:+m[5].replace(/,/g,''),taxiMin,taxiFare};
    else { const za=zoneOf(a), zb=zoneOf(b), z=za&&zb&&za!==zb?BUS[[za,zb].sort().join('-')]:null;
      if(z) r={kind:'bus',min:z.ride+12,line:z.line,from:ZSTOP[za],to:ZSTOP[zb],fare:z.fare,taxiMin,taxiFare};
      else r={kind:'busx',min:Math.round(taxiMin*2+12),fare:1500,taxiMin,taxiFare}; } }
  return memo[k]=r; }
const stopName=s=>LANG==='ko'?(STOPKO[s]||s):s;
function legText(m){ if(m.kind==='walk') return L(`🚶 Walk ${m.min} min · ${m.dist} m`,`🚶 도보 ${m.min}분 · ${m.dist}m`);
  if(m.kind==='taxi') return L(`🚕 Taxi ${m.min} min · about ${won(m.fare)}`,`🚕 택시 ${m.min}분 · 약 ${won(m.fare)}`);
  if(m.kind==='bus') return L(`🚌 Bus ${m.line} · ${m.min} min incl. walking (${stopName(m.from)} → ${stopName(m.to)}) · ${won(m.fare)} — or taxi ${m.taxiMin} min, about ${won(m.taxiFare)}`,
    `🚌 ${m.line}번 버스 · 도보 포함 ${m.min}분 (${stopName(m.from)} → ${stopName(m.to)}) · ${won(m.fare)} — 택시는 ${m.taxiMin}분, 약 ${won(m.taxiFare)}`);
  return L(`🚌 Bus about ${m.min} min — or taxi ${m.taxiMin} min, about ${won(m.taxiFare)}`,`🚌 버스 약 ${m.min}분 — 택시는 ${m.taxiMin}분, 약 ${won(m.taxiFare)}`); }

// ---------- 코스 계산 ----------
// T(취향): {vibe:0~3, mood:'calm'|'lively', company:'solo'|'group', drink:bool, food:'seafood'|'meat'|'market'|'light'}
// ---------- 6가지 여행 유형 ----------
// w: 기존 장소 취향 점수(바다·맛·이야기·자연)에 주는 가중치, pace: 명소 수 조정
const TYPE6=[
 {id:'recharger',emoji:'🌿',art:'c_coastal_dreamer',w:[1,0,0,.8],pace:-1,name:{en:'The Recharger',ko:'재충전형'},short:{en:'sea & rest',ko:'바다·휴식'},
  tag:{en:'You recharge by the sea and in quiet ocean-view cafés.',ko:'바다와 오션뷰 카페에서 쉬며 에너지를 다시 채워요.'},why:{en:'sea views and places to rest',ko:'바다가 보이는 곳과 쉴 곳'}},
 {id:'foodie',emoji:'🍜',art:'c_local_taste_hunter',w:[0,1,0,0],pace:0,name:{en:'The Local Foodie',ko:'로컬 미식형'},short:{en:'local taste',ko:'로컬 맛'},
  tag:{en:'Local food and markets are the heart of your trip.',ko:'지역 음식과 전통시장이 여행의 중심이에요.'},why:{en:'places to taste Pohang',ko:'포항의 맛을 즐길 곳'}},
 {id:'innovator',emoji:'💡',art:'c_k_culture_explorer',w:[0,0,1,0],pace:0,name:{en:'The Innovator',ko:'영감 탐구형'},short:{en:'science & history',ko:'과학·역사'},
  tag:{en:'You find ideas in Pohang’s science, industry and history.',ko:'포항의 과학기술·산업·역사에서 영감을 찾아요.'},why:{en:'places with Pohang’s science, industry and history',ko:'포항의 과학·산업·역사를 만나는 곳'}},
 {id:'explorer',emoji:'🧭',art:'c_sunrise_chaser',w:[.6,.3,.6,.4],pace:1,name:{en:'The Explorer',ko:'도시 탐험형'},short:{en:'landmark',ko:'랜드마크'},
  tag:{en:'You want to see every landmark you can.',ko:'랜드마크와 명소를 하나라도 더 가 보고 싶어요.'},why:{en:'must-see landmarks',ko:'꼭 가 볼 랜드마크'}},
 {id:'connector',emoji:'🤝',art:'c_guide_smiling',w:[.4,.6,.3,0],pace:0,name:{en:'The Connector',ko:'인연 교류형'},short:{en:'good together',ko:'함께하기'},
  tag:{en:'Time with the people you met at the event matters most.',ko:'행사에서 만난 사람들과 함께하는 시간이 가장 소중해요.'},why:{en:'places to enjoy together',ko:'여럿이 함께 즐기기 좋은 곳'}},
 {id:'collector',emoji:'📸',art:'c_guide_excited',w:[.6,.2,.5,.3],pace:0,name:{en:'The Collector',ko:'추억 수집형'},short:{en:'photos & goods',ko:'사진·굿즈'},
  tag:{en:'You keep Pohang with photos, cozy spots and local goods.',ko:'사진과 감성 공간, 지역 굿즈로 포항을 오래 기억해요.'},why:{en:'spots for photos and keepsakes',ko:'사진과 기념품을 남길 곳'}}];
// 스탬프 리워드: 매장 비용 부담 없이 운영 가능한 구성
const TIERS=[[1,{en:'First explorer digital badge',ko:'첫 탐험 디지털 배지'}],[3,{en:'Extra discount at partner shops',ko:'제휴 매장 추가 할인 혜택'}],[5,{en:'Pohang explorer certificate & next-visit perks',ko:'포항 탐험 인증서 및 재방문 혜택'}]];
const LOCK='<svg class="c-lock-ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>';
const tierList=n=>`<div class="c-card c-rwd">${TIERS.map(([k,w])=>`<div class="${n>=k?'on':'off'}"><div><b>${L(`${k} stamp${k>1?'s':''}`,`스탬프 ${k}개`)}</b><span>${esc(tx(w))}</span></div>${n>=k?`<em>${L('Unlocked','획득')}</em>`:`<i aria-label="${L('Locked','잠김')}">${LOCK}</i>`}</div>`).join('')}</div>`;
// 예상 소비(1인, 대략): 교통비와 따로 보여 준다. 무료 명소는 0원
const SPEND_ID={'r-yacht':30000,'r-photoism':5000,'r-oi':35000,'r-byeorim':40000,'r-maple':35000,'r-potrijou':35000,'yeonsan-spa':9000,'f-yeonggwang':40000,'f-mukdori':35000,'n-cocomaguro':40000,'n-jangryong':35000};
const spendOf=v=>SPEND_ID[v.id]??(v.kind==='food'?((v.food||[]).includes('seafood')?25000:(v.food||[]).includes('meat')?20000:12000):v.kind==='cafe'?7000:v.kind==='bar'?20000:v.kind==='shop'?10000:v.kind==='exp'?30000:0);
const hoursOf=v=>v.hours?tx(v.hours):(LANG==='ko'&&v.ko&&v.ko.hours)||(v.b?[v.b.hours,v.b.closed].filter(Boolean).join(' · '):'');
const getUsed=()=>{ try{ return JSON.parse(localStorage.getItem('pvm-used')||'[]'); }catch(e){ return []; } };
const setUsed=a=>{ try{ localStorage.setItem('pvm-used',JSON.stringify(a)); }catch(e){} };
const typeOf=T=>TYPE6[T.type]||TYPE6[0];
const isSpot=v=>v.kind==='sight'||v.kind==='shop'||v.kind==='exp'; // 코스에서 '명소' 칸을 차지하는 곳
const TB={ // 유형별로 꼭 넣고 싶은 장소
 recharger:{songdo:6,yeongildae:6,railforest:4,'yeonsan-spa':8,'r-yacht':10,'f-ohuae':6,'n-sandy':5,'n-frank':4},
 foodie:{jukdo:16,'gongjin-market':10,'guryongpo-port':8,gwamegi:8,'f-simin':6,'f-janggi':6,'f-suhyang':5,'f-yeonggwang':4},
 innovator:{railforest:10,canal:8,'steel-art':16,warship:14,robolife:14,'lighthouse-museum':10,'guryongpo-street':8,'r-oi':12,'r-fromus':8,'r-potrijou':5},
 explorer:{spacewalk:16,yeongildae:10,homigot:10,canal:5,warship:4,jukdo:4,igari:6},
 connector:{'r-yacht':12,'r-maple':12,'r-photoism':10,'n-minam':8,'n-italybrew':8,'f-mukdori':5,spacewalk:4,jukdo:4},
 collector:{'r-photoism':14,'r-thanks':14,'r-potrijou':12,'r-byeorim':12,'r-pinky':10,'r-smile':6,spacewalk:8,damupo:8,canal:6,yeongildae:4,'n-heyan':6}};
function typeBonus(v,T,eve){ const t=typeOf(T).id; let b=(TB[t]&&TB[t][v.id])||0;
  if(t==='recharger'){ if(v.ocean) b+=6; if(v.mood==='calm') b+=3; }
  else if(t==='foodie'){ if(v.kind==='food'&&(v.food||[]).some(f=>f==='seafood'||f==='market')) b+=6; }
  else if(t==='explorer'){ if(v.kind==='sight') b+=3; if(v.mood==='lively') b+=3; }
  else if(t==='connector'){ if(v.group) b+=6; if(v.kind==='bar'&&v.mood==='lively') b+=6; if(v.mood==='lively') b+=2; }
  else if(t==='collector'){ if(v.night&&eve) b+=6; if(v.kind==='shop') b+=6; if(v.ocean) b+=2; }
  return b; }
const tdot=(v,T)=>{ const w=typeOf(T).w; return (v.v||[]).reduce((a,x,i)=>a+(x||0)*(w[i]||0),0); };
function vscore(v,T,mode,arr,d){ let s=0; const eve=mode==='eve';
  if(v.kind==='sight'){ s=tdot(v,T)*12+(v.v.some(x=>x>0)?2:0); if(v.mood===T.mood) s+=4; if(eve&&v.night&&arr>=SUNSET[d.month]) s+=5; }
  else if(v.kind==='food'){ s=8; const f=v.food||[];
    if(f.includes(T.food)) s+=14; if(T.food==='light'&&(f.includes('familiar')||v.mood==='calm')) s+=8;
    if(T.company!=='solo'&&v.group) s+=5; if(T.drink&&v.drink&&eve) s+=3; if(v.mood===T.mood) s+=3; }
  else if(v.kind==='bar'){ s=12; if(v.mood===T.mood) s+=12; if(T.company!=='solo'&&v.group) s+=6; if(T.company==='solo'&&v.mood==='calm') s+=4; }
  else if(v.kind==='shop'||v.kind==='exp'){ s=tdot(v,T)*6+(v.mood===T.mood?3:0)+(T.company!=='solo'&&v.group?3:0); }
  else { s=6+(T.food==='light'?10:0)+(!T.drink&&eve?8:0)+(v.mood===T.mood?3:0); }
  s+=typeBonus(v,T,eve);
  return s; }
const stayOf=(v,o)=>{ const ext=o.T&&o.T.mood==='calm'&&o.mode!=='eve', k=v.kind; // 느긋하게 고른 다음 날 코스는 더 오래 머문다
  return k==='sight'?v.stay+(ext?20:0):k==='food'?60:k==='bar'?75:k==='cafe'?(ext?50:35):(v.stay||30); };
function plan(o){ // o:{mode:'eve'|'day', date, start, end, from, until, travel, T}
  const d=dayInfo(o.date), T=o.T, eve=o.mode==='eve', tEnd=o.until-(eve?10:20), hours=(o.until-o.from)/60;
  const ok=v=>!(v.closed&&v.closed(d));
  const dist=v=>Math.min(hv(ptOf(o.start),v),hv(ptOf(o.end),v));
  const pre=(list,n,fictMax=99)=>{ let f=0; const r=list.filter(ok).map(v=>({v,s:vscore(v,T,o.mode,eve?1200:720,d)-dist(v)*(eve?3:0.8)})).sort((a,b)=>b.s-a.s).filter(x=>!x.v.pspot||f++<fictMax);
    const top=r.slice(0,n); if(!isSpot(list[0]||{})) for(const x of r.slice(n).filter(x=>!isPartner(x.v.id)).slice(0,2)) top.push(x); return top.map(x=>x.v); }; // 식당·카페·술집은 제휴가 아닌 곳도 2곳씩 후보에 넣어 둔다 // 제휴 쇼핑·체험은 후보에 2곳까지 (명소가 밀려나지 않게)
  const dinnerToo=!eve&&o.until>=1170; // 다음 날이라도 저녁까지 머무르면 저녁 식사도 넣는다
  let items;
  if(eve) items=[...pre(VENUES.filter(v=>isSpot(v)&&!v.day),7,2),...pre(VENUES.filter(v=>v.kind==='food'&&!v.day&&/D/.test(v.meal)),6),
    ...(T.drink?pre(VENUES.filter(v=>v.kind==='bar'),4):pre(VENUES.filter(v=>v.kind==='cafe'&&!v.day),4))];
  else { items=[...pre(VENUES.filter(isSpot),8,2),...pre(VENUES.filter(v=>v.kind==='food'&&/L/.test(v.meal)),4),...pre(VENUES.filter(v=>v.kind==='cafe'),3)];
    if(dinnerToo) for(const v of pre(VENUES.filter(v=>v.kind==='food'&&/D/.test(v.meal)&&!v.day),3)) if(!items.includes(v)) items.push(v); }
  items.sort((a,b)=>vscore(b,T,o.mode,eve?1200:720,d)-vscore(a,T,o.mode,eve?1200:720,d)); // 좋은 코스를 먼저 찾아 가지치기가 잘 되게
  const slow=T.mood==='calm'; // STAGE 03: 한두 곳에서 느긋하게 ↔ 여러 곳을 알차게
  const base=eve?(hours<=3?1:hours<=4.5?2:3):(hours<=3.5?2:hours<=5?3:4);
  const maxS=Math.max(1,(eve?base:base-(slow?1:0)+(!slow&&hours>5.5?1:0))+typeOf(T).pace); // 재충전형은 하나 적게, 도시 탐험형은 하나 많게 // 저녁은 시간이 짧아 명소 수는 그대로, 다음 날만 속도에 따라 조절
  const wantX=eve?(T.drink?40:15):(T.food==='light'||!T.drink?10:0); // 술/카페 취향인데 빠지면 감점
  const needMeal=eve?o.from<=1230:(o.from<=780&&o.until>=840);
  // 코스 구성 기준 (COURSE_RULE): ① 관광지가 중심 — 저녁 1곳 이상, 다음 날 2곳 이상(명소 칸이 3개 이상일 때)
  //   ② 제휴 매장은 식당·카페·쇼핑·체험을 통틀어 코스당 최대 2곳 ③ 제휴 쇼핑·체험은 1곳까지, 관광지 수를 넘지 않게
  const minSight=eve?1:(maxS>=3?2:1), maxPT=2, maxP=1;
  let best=null;
  // meal: 1=점심(다음 날) 또는 저녁(오늘 저녁), 2=다음 날 저녁
  // 가지치기용 상한: 남은 칸을 가장 높은 점수로 채워도 지금 최고 코스를 못 넘으면 더 보지 않는다
  const top=k=>Math.max(0,...items.filter(v=>v.kind===k||(k==='x'&&(v.kind==='bar'||v.kind==='cafe'))).map(v=>vscore(v,T,o.mode,1440,d)));
  const mxS=Math.max(0,...items.filter(isSpot).map(v=>vscore(v,T,o.mode,1440,d)))+4, mxF=top('food'), mxX=top('x'), nMeals=dinnerToo?2:1;
  const dfs=(prev,t,used,stops,sc,trav,wait,nS,meal,hasX,nP,nPT,nSi)=>{
    const hasF=!!(meal&1);
    if(best&&sc+nS*4-trav*0.7+(maxS-nS)*mxS+(nMeals-((meal&1)+(meal>>1&1)))*mxF+(hasX?0:mxX)<best.score) return;
    if(stops.length){ const back=leg(prev,o.end,o.travel), end=t+back.min;
      if(end<=tEnd){ const tot=sc+nS*4-(trav+back.min)*0.7-wait*0.3-Math.max(0,tEnd-end-(slow?90:45))*(eve?0.1:0.3)-(needMeal&&!hasF?80:0)-(dinnerToo&&!(meal&2)?40:0)-(hasX?0:wantX)-Math.max(0,minSight-nSi)*120-(nP>nSi?120:0); // 기준 미달이면 크게 감점
        if(!best||tot>best.score) best={stops:stops.slice(),back,end,score:tot}; } }
    for(const v of items){ if(used.has(v.id)) continue; const k=v.kind, x=k==='bar'||k==='cafe';
      const spot=isSpot(v); if(spot&&nS>=maxS) continue; if(v.pspot&&nP>=maxP) continue; if(isPartner(v.id)&&nPT>=maxPT) continue; if(x&&hasX) continue; if(x&&needMeal&&!hasF) continue;
      const m=leg(prev,v.id,o.travel); let arr=t+m.min, w=0, bit=0;
      if(k==='food'){ if(eve){ if(hasF||arr>1290) continue; bit=1; }
        else if(arr>=660&&arr<=840&&!hasF&&/L/.test(v.meal)) bit=1;           // 다음 날 점심: 11:00~14:00 도착
        else if(dinnerToo&&arr>=1050&&!(meal&2)&&/D/.test(v.meal)) bit=2;      // 다음 날 저녁: 17:30 이후
        else continue; }
      let fit=false; for(const [a,b] of v.win(d)){ if(arr<a&&a-arr<=20){ w=a-arr; arr=a; fit=true; break; } if(arr>=a&&arr<=b){ fit=true; break; } } if(!fit) continue;
      const lv=arr+stayOf(v,o);
      if(lv+leg(v.id,o.end,o.travel).min>tEnd) continue;
      used.add(v.id); stops.push({id:v.id,arr,lv,leg:m,dinner:bit===2});
      dfs(v.id,lv,used,stops,sc+vscore(v,T,o.mode,arr,d),trav+m.min,wait+w,nS+(spot?1:0),meal|bit,hasX||x,nP+(v.pspot?1:0),nPT+(isPartner(v.id)?1:0),nSi+(k==='sight'?1:0));
      stops.pop(); used.delete(v.id); } };
  dfs(o.start,o.from,new Set(),[],0,0,0,0,0,false,0,0,0);
  return best&&stretch(best,o,d,eve); }

// 남는 시간 채우기: 코스가 일찍 끝나면 남는 시간을 장소별 머무는 시간에 나눠 종료 시각에 맞춘다
// (명소·카페·체험 우선, 한 곳당 최대 60분 · 원래 머무는 시간의 1.5배까지, 영업시간·식사 시간대 안에서만)
function stretch(best,o,d,eve){ const target=o.until-(eve?15:30); let slack=target-best.end; if(slack<15) return best;
  const st=best.stops.map(s=>({...s})), order=st.map((s,i)=>i).sort((a,b)=>{ const p=k=>k==='sight'||k==='exp'?0:k==='cafe'||k==='shop'?1:k==='bar'?2:3; return p(V[st[a].id].kind)-p(V[st[b].id].kind); });
  const fits=(s,arr)=>{ const v=V[s.id]; if(v.kind==='food'){ if(eve&&arr>1290) return false; if(!eve&&!s.dinner&&arr>840) return false; }
    return v.win(d).some(([a,b])=>arr>=a&&arr<=b); };
  for(let round=0;round<2&&slack>=10;round++) for(const i of order){ if(slack<10) break; const s=st[i], v=V[s.id], base=s.lv-s.arr;
    const room=v.win(d).find(([a,b])=>s.arr>=a&&s.arr<=b), close=room?room[1]+(v.kind==='sight'?60:20):s.lv; // 마지막 입장 뒤로는 조금만 더 머문다
    let ext=Math.min(slack,Math.round(Math.min(60,base*0.5)/(round+1)),Math.max(0,close-s.lv)); ext=Math.floor(ext/5)*5; if(ext<5) continue;
    // 뒤 장소들이 영업시간·식사 시간대를 지키는지 확인 (대기 시간이 있으면 그만큼 흡수)
    let ok=true, shift=ext; for(let j=i+1;j<st.length&&shift>0;j++){ const n=st[j], w=Math.max(0,n.arr-(st[j-1].lv+n.leg.min)); shift=Math.max(0,shift-w); if(shift&&!fits(n,n.arr+shift)){ ok=false; break; } }
    if(!ok) continue;
    s.lv+=ext; for(let j=i+1;j<st.length;j++){ const n=st[j], arr=Math.max(n.arr,st[j-1].lv+n.leg.min), dt=arr-n.arr; n.arr+=dt; n.lv+=dt; }
    const end=st[st.length-1].lv+best.back.min; slack=target-end; }
  const end=st[st.length-1].lv+best.back.min; return end<=o.until-(eve?10:20)?{...best,stops:st,end}:best; }

// 편집한 코스: 고른 순서대로 실제 이동시간·영업시간·머무는 시간을 다시 계산
function route(o,ids){ const d=dayInfo(o.date), eve=o.mode==='eve', tEnd=o.until-(eve?10:20);
  let t=o.from, prev=o.start; const stops=[], closed=[];
  for(const id of ids){ const v=V[id], m=leg(prev,id,o.travel); let arr=t+m.min, ok=!(v.closed&&v.closed(d));
    if(ok){ ok=false; for(const [a,b] of (v.win?v.win(d):[[0,1800]])){ if(arr<a){ arr=a; ok=true; break; } if(arr<=b){ ok=true; break; } } }
    if(!ok) closed.push(id);
    const lv=arr+stayOf(v,o); stops.push({id,arr,lv,leg:m,dinner:!eve&&v.kind==='food'&&arr>=1050}); t=lv; prev=id; }
  const back=leg(prev,o.end,o.travel), end=t+back.min;
  return {stops,back,end,tEnd,over:Math.max(0,end-tEnd),closed,custom:true}; }
// 새 장소는 전체 시간이 가장 적게 늘어나는 자리에 끼워 넣는다
function bestInsert(o,ids,id){ let best=null; for(let i=0;i<=ids.length;i++){ const c=[...ids.slice(0,i),id,...ids.slice(i)], r=route(o,c), sc=r.end+r.closed.length*600; if(!best||sc<best.sc) best={c,sc}; } return best.c; }

// ---------- 상태 ----------
let S={event:EVENT_ID,T:null,custom:null,mode:null,date:null,start:null,end:null,from:null,until:null,travel:'taxi'};
function presets(mode){ const e=EVENTS[S.event];
  if(mode==='eve'){ const p=e?e.evening:{date:isoOf(new Date()),from:1080,until:1320}; return {date:p.date,start:e?e.venue:'stay',end:e?e.hotel:'stay',from:p.from,until:p.until}; }
  const p=e?e.nextday:{date:addDays(isoOf(new Date()),1),from:660,until:1020,start:'stay'}; return {date:p.date,start:p.start,end:'station',from:p.from,until:p.until}; }
const encT=T=>`${T.type}${T.mood[0]}${T.company[0]}${T.drink?1:0}${{seafood:'s',meat:'m',market:'k',light:'l'}[T.food]}`;
const decT=s=>{ const m=(s||'').match(/^([0-5])([cl])([sgmt])([01])([smkl])$/); if(!m) return null;
  return {type:+m[1],mood:m[2]==='c'?'calm':'lively',company:{s:'solo',m:'met',t:'team',g:'team'}[m[3]],drink:m[4]==='1',food:{s:'seafood',m:'meat',k:'market',l:'light'}[m[5]]}; };
const enc=()=>`#t=${encT(S.T)}&m=${S.mode}&d=${S.date}&s=${S.start}&e=${S.end}&f=${S.from}&u=${S.until}&v=${S.travel}${S.custom?'&c='+S.custom.join('.'):''}`;
function dec(h){ const q=Object.fromEntries(h.replace(/^#/,'').split('&').map(x=>x.split('='))); const T=decT(q.t);
  if(!T||!/^(eve|day)$/.test(q.m)||!/^\d{4}-\d\d-\d\d$/.test(q.d||'')||!PTS[q.s]||!PTS[q.e]||!(+q.f>0)||!(+q.u>+q.f)) return null;
  return {T,mode:q.m,date:q.d,start:q.s,end:q.e,from:+q.f,until:+q.u,travel:q.v==='bus'?'bus':'taxi',custom:q.c!=null?q.c.split('.').filter(id=>V[id]):null}; }
const qs=()=>{ const p=[]; if(S.event) p.push('event='+S.event); p.push('lang='+LANG); return '?'+p.join('&'); };

// ---------- 소리 ----------
const SND=(()=>{let ctx=null,master=null,bus=null,on=true,timer=null,step=0,next=0;
  try{on=localStorage.getItem('pv-sound')!=='off'}catch(e){}
  const init=()=>{if(ctx) return; const C=window.AudioContext||window.webkitAudioContext; if(!C) return; ctx=new C(); master=ctx.createGain(); master.gain.value=on?1:0; master.connect(ctx.destination);
    bus=ctx.createGain(); bus.gain.value=.2; const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2200; bus.connect(lp); lp.connect(master);};
  const N=n=>440*Math.pow(2,(n-69)/12);
  const tone=(f,t,d,type='square',v=.035)=>{const o=ctx.createOscillator(),g=ctx.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(master); o.start(t); o.stop(t+d+.02);};
  const voice=(f,t,d,v)=>{const o=ctx.createOscillator(),g=ctx.createGain(); o.type='triangle'; o.frequency.setValueAtTime(f,t); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+d+.1); o.connect(g); g.connect(bus); o.start(t); o.stop(t+d+.15);};
  const E=60/92/2, CH=[[45,48,52],[41,45,48],[48,52,55],[43,47,50]], MEL=[76,0,74,72,69,0,72,0,74,0,76,79,77,76,72,74];
  const tick=()=>{ while(next<ctx.currentTime+.3){ const i=step%64, c=CH[Math.floor(i/16)%4], m=MEL[i%16]; if(m&&i%2===0) voice(N(m),next,E*1.8,.08); voice(N([c[0]-12,c[0],c[2]-12,c[0]][i%4]),next,E*.85,.06); next+=E; step++; } };
  const startMusic=()=>{init(); if(!ctx) return; if(ctx.state!=='running'&&ctx.resume) ctx.resume(); if(timer) return; next=ctx.currentTime+.08; timer=setInterval(tick,60); tick();};
  const unlock=()=>{ try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch(e){} init(); if(!ctx) return; if(ctx.state!=='running'&&ctx.resume) ctx.resume(); if(on) startMusic();
    if(ctx.state==='running') ['touchend','click','keydown'].forEach(ev=>document.removeEventListener(ev,unlock,true)); };
  ['touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,unlock,true));
  const fx={click:()=>{tone(N(84),ctx.currentTime,.06,'square',.05);},pick:()=>{const t=ctx.currentTime; tone(N(76),t,.07); tone(N(83),t+.06,.1);},
    back:()=>{const t=ctx.currentTime; tone(N(79),t,.06); tone(N(72),t+.05,.09);},open:()=>{const t=ctx.currentTime; tone(N(88),t,.05,'triangle',.08); tone(N(91),t+.04,.08,'triangle',.08);},
    result:()=>{const t=ctx.currentTime; [72,76,79,84].forEach((n,k)=>tone(N(n),t+k*.09,.18)); tone(N(88),t+.38,.45,'square',.05);},
    stamp:()=>{const t=ctx.currentTime; tone(N(60),t,.08,'square',.08); tone(N(84),t+.07,.12,'triangle',.08); tone(N(91),t+.16,.2,'triangle',.06);}};
  const play=k=>{init(); if(!ctx||!on) return; if(ctx.state!=='running'&&ctx.resume) ctx.resume(); fx[k]&&fx[k]();};
  const btn=document.createElement('button'); btn.className='snd'; btn.type='button';
  const paint=()=>{btn.innerHTML=on?'♪ ON':'♪ OFF'; btn.setAttribute('aria-pressed',String(on)); btn.setAttribute('aria-label',on?'Turn sound off':'Turn sound on');};
  btn.onclick=()=>{on=!on; try{localStorage.setItem('pv-sound',on?'on':'off')}catch(e){} if(master) master.gain.setTargetAtTime(on?1:0,ctx.currentTime,.03); if(on){startMusic();play('click');} paint();};
  paint(); document.body.appendChild(btn); document.addEventListener('visibilitychange',()=>{if(!ctx) return; document.hidden?ctx.suspend():(on&&ctx.resume());});
  return {play,startMusic};})();
const langBtn=document.createElement('button'); langBtn.className='snd lang'; langBtn.type='button';
const paintLang=()=>{langBtn.textContent=LANG==='ko'?'EN':'한국어';};
let rerender=()=>renderStart();
langBtn.onclick=()=>{ LANG=LANG==='ko'?'en':'ko'; try{localStorage.setItem('pvm-lang',LANG)}catch(e){} document.documentElement.lang=LANG; paintLang(); SND.play('click'); rerender(); };
paintLang(); document.body.appendChild(langBtn);
function fitAll(){ for(const el of app.querySelectorAll('.fit')){ el.style.fontSize=''; let fs=parseFloat(getComputedStyle(el).fontSize), box=el.parentElement;
  const limit=()=>el.classList.contains('st-go')?box.clientWidth*0.92:box.clientWidth-4; const nw=getComputedStyle(el).whiteSpace==='nowrap';
  while(fs>8&&(el.scrollWidth>el.clientWidth+1||(nw&&el.getBoundingClientRect().width>limit()))){fs-=0.5;el.style.fontSize=fs+'px';} } }
addEventListener('resize',()=>{if(app.querySelector('.fit')) fitAll();});
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{if(app.querySelector('.fit')) fitAll();});
const steps=n=>`<ol class="steps" aria-label="Steps">${['PLAN','VIBE','EXPLORE','STAMPS','BENEFITS'].map((w,i)=>`<li class="${i===n?'on':i<n?'done':''}"${i===n?' aria-current="step"':''}><b>0${i}</b>${w}</li>`).join('')}</ol>`;
const evBadge=()=>{ const e=EVENTS[S.event]; return e?`<p class="evt">🎫 <b>${esc(tx(e.name))}</b>${e.real?'':` <i class="fic">${L('fictional example','가상 예시')}</i>`}<small>${esc(tx(e.sched))}</small></p>`:''; };

// ---------- STEP 00: 시작·행사 ----------
const I={
 back:'<svg viewBox="0 0 16 16" width="22" height="22" shape-rendering="crispEdges" fill="currentColor"><path d="M9 2h2v2H9zM7 4h2v2H7zM5 6h2v4H5zM7 10h2v2H7zM9 12h2v2H9z"/></svg>',
 chev:'<svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" fill="currentColor"><path d="M5 2h2v2H5zM7 4h2v2H7zM9 6h2v4H9zM7 10h2v2H7zM5 12h2v2H5z"/></svg>',
 sndOn:'<svg viewBox="0 0 16 16" width="22" height="22" shape-rendering="crispEdges" fill="currentColor"><path d="M1 6h3v4H1zM4 5h2v6H4zM6 3h2v10H6zM10 6h1v4h-1zM12 4h1v1h-1zM13 5h1v6h-1zM12 11h1v1h-1z"/></svg>',
 sndOff:'<svg viewBox="0 0 16 16" width="22" height="22" shape-rendering="crispEdges" fill="currentColor"><path d="M1 6h3v4H1zM4 5h2v6H4zM6 3h2v10H6zM10 5h2v2h-2zM14 5h2v2h-2zM12 7h2v2h-2zM10 9h2v2h-2zM14 9h2v2h-2z"/></svg>',
 x:'<svg viewBox="0 0 16 16" width="18" height="18" shape-rendering="crispEdges" fill="currentColor"><path d="M2 2h3v3H2zM5 5h2v2H5zM7 7h2v2H7zM9 5h2v2H9zM11 2h3v3h-3zM5 9h2v2H5zM2 11h3v3H2zM9 9h2v2H9zM11 11h3v3h-3z"/></svg>',
 check:'<svg viewBox="0 0 16 16" width="14" height="14" shape-rendering="crispEdges" fill="currentColor"><path d="M12 3h2v2h-2zM10 5h2v2h-2zM8 7h2v2H8zM6 9h2v2H6zM4 11h2v2H4zM2 7h2v2H2zM4 9h2v2H4z"/></svg>'};
Object.assign(I,{
 up:'<svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" fill="currentColor"><path d="M7 2h2v2h2v2h2v2H9v6H7V8H3V6h2V4h2z"/></svg>',
 dn:'<svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" fill="currentColor"><path d="M7 2h2v6h4v2h-2v2H9v2H7v-2H5v-2H3V8h4z"/></svg>'});
const NI={home:'<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M7 1h2v1h1v1h1v1h1v1h1v1h1v2h-1v7H9v-4H7v4H3V8H2V6h1V5h1V4h1V3h1V2h1z"/></svg>',
 journey:'<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill-rule="evenodd" d="M5 1h6v1h1v1h1v5h-1v2h-1v2h-1v2H9v1H7v-1H6v-2H5v-2H4V8H3V3h1V2h1zm2 3v3h2V4z"/></svg>',
 pass:'<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill-rule="evenodd" d="M1 3h14v4h-1v2h1v4H1V9h1V7H1zm9 1v1h1V4zm0 3v2h1V7zm0 4v1h1v-1z"/></svg>',
 passport:'<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill-rule="evenodd" d="M3 1h10v14H3zm2 2v1h6V3zm1 3v1H5v3h1v1h4v-1h1V7h-1V6z"/></svg>'};
const nav=cur=>`<nav class="c-nav" aria-label="${L('Main menu','메인 메뉴')}">${[['home',L('Home','홈')],['journey',L('Journey','여행 코스')],['pass','Vibe Pass'],['passport',L('Passport','패스포트')]].map(([k,w])=>`<button type="button" data-nav="${k}" class="${cur===k?'on':''}"${cur===k?' aria-current="page"':''}>${NI[k]}<span>${w}</span></button>`).join('')}</nav>`;
const goNav=k=>{ SND.play('click'); track('nav',{to:k}); if(k==='home') (S.T?renderHome():renderStart()); else if(k==='journey') (S.T?renderCourse(true):renderSetup(true)); else if(k==='pass') renderPass(); else renderPassport(); window.scrollTo({top:0}); };
const sndIsOn=()=>!/OFF/.test((document.querySelector('.snd:not(.lang)')||{}).textContent||'');
const FLOW=[['🗓',{en:'Set your time',ko:'일정 정하기'},{en:'Tonight or the day after, and where you leave from',ko:'오늘 저녁인지 다음 날인지, 어디서 출발하는지'}],
  ['💬',{en:'Take the vibe test',ko:'취향 테스트 하기'},{en:'6 questions find your travel type, then a few course settings',ko:'6문항으로 여행 유형을 찾고, 일행·속도·식사를 골라요'}],
  ['🗺',{en:'Get your course',ko:'맞춤 코스 받기'},{en:'Built for your type and free time, and you can edit it',ko:'내 유형과 남는 시간에 맞춘 코스, 직접 고칠 수도 있어요'}],
  ['🎁',{en:'Collect stamps',ko:'스탬프 모으기'},{en:'Visit places and unlock perks',ko:'방문하면 혜택이 열려요'}]];
const evRow=(e,id,attr)=>`<button class="c-row-btn" ${attr}><span class="c-tile">${e?(e.real?'🎫':'🧪'):'✏️'}</span><span class="c-rt"><b>${e?esc(tx(e.name)):L('Another event','다른 행사')}${e&&!e.real?` <em class="c-fic">${L('Example','예시')}</em>`:''}</b><small>${e?esc(tx(e.sched)):L('I will set the time and place myself','시간과 장소를 직접 정할게요')}</small></span><span class="c-chev">${I.chev}</span></button>`;
// 첫 화면: 앱 온보딩. 위는 포항에 막 도착한 픽셀 장면(간판에 WELCOME TO POHANG), 아래는 올라온 시트에 제목·시작 버튼
function renderStart(){ rerender=renderStart; const e=EVENTS[S.event];
  app.innerHTML=`<section class="cl c-start has-nav">${topbar(false,'')}
    <div class="c-scn" aria-hidden="true">
      <div class="c-scn-art" style="background-image:${url('bg_start')}"><span class="c-sg-a">✦ WELCOME TO ✦</span><span class="c-sg-b">POHANG</span></div>
      <span class="c-scn-trav" style="background-image:${url('c_back_view')}"></span>
    </div>
    <div class="c-st-sheet">
      ${e?`<p class="c-ticket"><span>🎫</span><b>${esc(tx(e.name))}</b></p>`:''}
      <h1 class="c-display">${L('After the event,<br>take a trip in <em>Pohang</em>','행사 끝나고,<br><em>포항</em> 여행 떠나볼까요?')}</h1>
      <p class="c-lead">${L('A quick vibe test finds your travel type, then we build a course for your free time.','취향 테스트로 내 여행 유형을 찾고, 남는 시간에 딱 맞는 코스를 짜 드려요.')}</p>
      <button class="c-btn" id="go">${e?L('Start my trip','포항 여행 시작'):L('Choose my event','내 행사 고르기')}</button>
      <button class="c-st-about" id="ab">${L('How it works','어떻게 이용하나요?')}</button>
    </div>${nav('home')}</section>`;
  $('go').onclick=()=>{SND.play('click');SND.startMusic();track('start',{event:S.event||'none'}); e?renderSetup(true):renderEvents();};
  $('ab').onclick=()=>{ SND.play('open'); const ov=document.createElement('div'); ov.className='c-ov';
    ov.innerHTML=`<div class="c-sheet c-about" role="dialog" aria-modal="true" aria-labelledby="abt"><div class="c-shbody">
      <h2 id="abt">${L('How it works','이렇게 진행돼요')}</h2>
      <ol class="c-steps">${FLOW.map(([ic,t,d])=>`<li><span class="c-tile">${ic}</span><span class="c-rt"><b>${esc(tx(t))}</b><small>${esc(tx(d))}</small></span></li>`).join('')}</ol></div>
      <div class="c-shbtns one"><button class="c-btn" id="abx">${L('Got it','알겠어요')}</button></div></div>`;
    const close=()=>{SND.play('back');ov.remove();document.body.classList.remove('c-lock');};
    ov.onclick=ev=>{if(ev.target===ov)close()}; ov.querySelector('#abx').onclick=close;
    document.body.appendChild(ov); document.body.classList.add('c-lock'); ov.querySelector('#abx').focus(); };
  window.scrollTo({top:0}); }
function renderEvents(){ rerender=renderEvents;
  app.innerHTML=`<section class="cl">${topbar(true,'')}
    <div class="c-body">
      <div class="c-intro"><h1 class="c-h1">${L('Which event are you here for?','어떤 행사에 오셨나요?')}</h1>
      <p class="c-lead">${L('We fill in the venue, dates and hotel for you. At a real event, scanning the QR does this.','장소·일정·숙소를 자동으로 채워 드려요. 실제 행사에선 QR만 찍으면 돼요.')}</p></div>
      <div class="c-group">${Object.entries(EVENTS).map(([id,e])=>evRow(e,id,`data-e="${id}"`)).join('')}${evRow(null,'','data-e=""')}</div>
    </div></section>`;
  $('cbk').onclick=()=>{SND.play('back');renderStart();};
  app.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{ S.event=b.dataset.e||null; SND.play('pick'); track('event_pick',{event:S.event||'none'}); renderSetup(true); });
  window.scrollTo({top:0}); }

// ---------- STEP 01: Discover Your Vibe ----------
// 취향 테스트 = ① 여행 유형 찾기 6문항 + ② 코스 맞춤 조건
// ① 선택지 하나가 유형 하나에 1점. 6문항 × 4지선다로 6개 유형이 각각 정확히 4번씩 나와 공평하다.
//    가장 점수가 높은 유형이 결과, 동점이면 먼저 고른 답의 유형.
// ② 일행·속도·식사·뒤풀이는 유형 점수 없이 코스 계산에만 쓴다.
const O=(v,e,ko,en,sko,sen)=>({v,e,t:{en,ko},s:{en:sen,ko:sko}});
const QS=[
  {key:'t1',part:'type',scene:'bg_coast',text:{en:'The event just ended! What do you want to do first?',ko:'행사가 끝났다! 가장 먼저 하고 싶은 건?'},opts:[
    O('recharger','🌊','바닷가에 앉아 아무 생각 없이 쉬기','Sit by the sea and switch off','파도 소리만 들으며','Just the sound of waves'),
    O('foodie','🦀','포항에서만 먹을 수 있는 음식 찾아가기','Go find food only Pohang has','물회, 대게, 과메기','Mulhoe, snow crab, gwamegi'),
    O('explorer','🗺','지도를 켜고 유명한 곳부터 가 보기','Open the map and hit the famous spots','스페이스워크부터!','Space Walk first!'),
    O('connector','🤝','오늘 만난 사람들에게 “같이 가요” 하기','Ask the people I met to come along','함께라서 더 즐겁게','More fun together')]},
  {key:'t2',part:'type',scene:'bg_start',text:{en:'What do you always pack for a trip?',ko:'여행 가방에 꼭 챙기는 것은?'},opts:[
    O('explorer','👟','오래 걸어도 편한 운동화','Comfortable sneakers','어디든 걸어서 가요','I walk everywhere'),
    O('connector','📇','명함과 SNS 계정','Business cards and my socials','새로 만날 사람들을 위해','For the people I will meet'),
    O('innovator','📓','떠오른 생각을 적을 메모장','A notebook for ideas','영감은 언제 올지 몰라요','Ideas can come anytime'),
    O('collector','📷','카메라나 필름 카메라','A camera','모든 순간을 사진으로','Every moment is a photo')]},
  {key:'t3',part:'type',scene:'bg_market',text:{en:'Where do you lose track of time when traveling?',ko:'여행지에서 시간 가는 줄 모르는 곳은?'},opts:[
    O('recharger','☕','파도 소리 들리는 오션뷰 카페','An ocean-view café','창밖으로 바다가 보이는 곳','The sea right outside the window'),
    O('foodie','🍢','먹거리 가득한 전통시장','A traditional market','구경하다 하나씩 사 먹기','Snacking as I wander'),
    O('innovator','🏭','도시의 역사와 기술을 보여 주는 전시관','A science or history museum','철강 도시의 이야기','The story of the steel city'),
    O('collector','🛍','예쁜 소품이 가득한 작은 가게','A small shop full of goods','기념품 고르는 재미','The fun of picking souvenirs')]},
  {key:'t4',part:'type',scene:'bg_ocean',text:{en:'Two free hours just opened up! What now?',ko:'일정 사이에 2시간이 비었다! 뭘 할까?'},opts:[
    O('foodie','🍜','소문난 맛집이라면 줄 서도 OK','Queue for a famous restaurant','맛있다면 기다릴 수 있어요','Worth the wait'),
    O('explorer','🎢','근처 명소 한 곳 더 들르기','Squeeze in one more landmark','하나라도 더 보고 싶어요','One more spot!'),
    O('connector','🧑‍🍳','사람들과 함께 원데이 클래스','A one-day class with others','같이 만들고 맛보기','Make and taste together'),
    O('innovator','🔬','산업 현장이나 박물관 둘러보기','Visit an industry site or museum','몰랐던 걸 알아 가는 재미','Learning something new')]},
  {key:'t5',part:'type',scene:'bg_coast',text:{en:'What stays with you longest after a trip?',ko:'여행에서 돌아와 가장 오래 남는 것은?'},opts:[
    O('recharger','🍃','푹 쉬고 와서 개운해진 몸과 마음','A rested body and mind','다시 일할 힘이 생겨요','Ready to go again'),
    O('explorer','🏁','“여기도 가 봤다!” 정복한 명소 목록','A list of places I conquered','지도에 찍힌 발자국','Footprints on the map'),
    O('innovator','💡','새로 알게 된 이야기와 아이디어','New stories and ideas','일에도 쓸 수 있는 영감','Inspiration for work'),
    O('collector','🖼','사진첩과 기념품','Photos and souvenirs','꺼내 볼 때마다 생각나요','I relive it every time')]},
  {key:'t6',part:'type',scene:'bg_ocean',text:{en:'The one photo you post from Pohang?',ko:'SNS에 올릴 포항 사진 딱 한 장은?'},opts:[
    O('recharger','🌇','노을 지는 바다','The sea at sunset','잔잔하고 따뜻한 풍경','Calm and golden'),
    O('foodie','🥢','한상 가득 차린 포항 음식','A table full of local food','대게, 물회, 과메기','Snow crab, mulhoe, gwamegi'),
    O('connector','👯','새 친구들과 찍은 단체 사진','A group photo with new friends','모두 한 프레임에','Everyone in one frame'),
    O('collector','🎞','감성 가득한 레트로 사진관 사진','A retro photo-booth shot','나만의 포항 기념사진','My own Pohang keepsake')]},
  {key:'company',part:'course',scene:'bg_start',text:{en:'Who are you going with?',ko:'누구와 함께 가나요?'},opts:[
    O('solo','🎧','혼자','Just me','혼자서도 편한 곳으로','Places easy to enjoy alone'),
    O('met','🤝','행사에서 만난 사람들과','People I met at the event','이야기 나누기 좋은 곳으로','Places easy to talk in'),
    O('team','👥','함께 온 팀·동료와','My team or colleagues','여럿이 가기 좋은 곳으로','Places for a group')]},
  {key:'mood',part:'course',scene:'bg_coast',text:{en:'How packed should the course be?',ko:'코스는 어떤 속도가 좋아요?'},opts:[
    O('calm','🐢','한두 곳에서 느긋하게','Slow, one or two places','적게 가고 오래 머물기','Fewer stops, more time'),
    O('lively','⚡','여러 곳을 알차게','Packed, as many as I can','많이 보고 활기차게','More stops, more energy')]},
  {key:'food',part:'course',scene:'bg_market',text:{eve:{en:'What would you like for dinner?',ko:'저녁은 뭘 먹을까요?'},day:{en:'What would you like for lunch?',ko:'점심은 뭘 먹을까요?'}},opts:[
    O('seafood','🐟','싱싱한 해산물','Fresh seafood','물회, 대게, 회','Mulhoe, snow crab, sashimi'),
    O('meat','🥩','고기 구이','Korean BBQ','삼겹살, 갈비','Pork belly, ribs'),
    O('market','🍲','현지인이 가는 시장 맛집','Where locals eat','곰탕, 모리국수','Gomtang, mori-guksu'),
    O('light','🥗','가볍게 먹고 카페로','Something light','간단한 식사와 커피','A simple meal and coffee')]},
  {key:'drink',part:'course',eveOnly:true,scene:'bg_coast',text:{en:'An after-party drink?',ko:'네트워킹 뒤풀이, 한잔할까요?'},opts:[
    O(true,'🍻','좋아요, 한잔해요','Yes, a drink sounds good','포차, 수제 맥주, 바','Pocha, craft beer, bars'),
    O(false,'🍰','술 대신 카페와 디저트','Café and dessert instead','차분하게 이야기하기','A calm place to talk')]}
];
const typeScores=a=>{ const sc={}; for(const q of QS) if(q.part==='type'&&a[q.key]) sc[a[q.key]]=(sc[a[q.key]]||0)+1; return sc; };
// 동점인 유형들 (먼저 고른 답 순서, 보너스 질문은 최대 4개)
const tiedOf=a=>{ const sc=typeScores(a), mx=Math.max(0,...Object.values(sc)); return [...new Set(QS.filter(q=>q.part==='type').map(q=>a[q.key]).filter(v=>v&&sc[v]===mx))]; };
// 1순위: 점수가 가장 높은 유형 · 동점이면 보너스 질문(tb)에서 고른 유형 · 보너스 답이 없으면 먼저 고른 답의 유형
function calcType(a){ const tied=tiedOf(a), pick=a.tb&&tied.includes(a.tb)?a.tb:tied[0]; const i=TYPE6.findIndex(t=>t.id===pick); return i<0?0:i; }
const TIEQ={recharger:['🌊','파도 소리 들으며 아무것도 안 하기','Do nothing but listen to the waves'],foodie:['🦀','현지인 맛집에서 배부르게 먹기','Eat my fill where locals eat'],
  innovator:['💡','포항의 산업·역사 이야기 듣기','Hear Pohang’s story of steel and history'],explorer:['🧭','유명한 명소 하나라도 더 가기','See one more famous spot'],
  connector:['🤝','새로 만난 사람들과 함께 다니기','Go around with new friends'],collector:['📸','사진과 기념품 잔뜩 남기기','Take home lots of photos and keepsakes']};
// 동점일 때만 나오는 보너스 질문
function renderTie(next){ rerender=()=>renderTie(next); const all=tiedOf(ans), tied=all.slice(0,4), sc=typeScores(ans), n=qList().length;
  app.innerHTML=`<section class="cl">${topbar(true,'')}
    <div class="c-prog"><i style="width:${(next-0.5)/n*100}%"></i></div>
    <div class="c-body">
      <div class="c-intro"><p class="c-eyebrow c-stage">BONUS STAGE <em class="c-part type">${L('Tie-break','동점 결정전')}</em></p>
      <h1 class="c-h1">${L('It’s a tie! If you could do just one thing today?','동점이에요! 오늘 딱 하나만 할 수 있다면?')}</h1>
      <p class="c-lead">${L(`${all.length} types are tied at ${sc[tied[0]]} point${sc[tied[0]]>1?'s':''}.${all.length>4?' Here are the 4 you picked first.':''} Your pick decides your type.`,`${all.length}개 유형이 ${sc[tied[0]]}점으로 같아요.${all.length>4?' 먼저 고른 4개 중에서':' 여기서'} 고른 쪽이 내 유형이 돼요.`)}</p></div>
      <div class="c-opts" role="radiogroup">${tied.map(id=>{ const t=TYPE6.find(x=>x.id===id), q=TIEQ[id], on=ans.tb===id; return `<button class="c-opt${on?' on':''}" role="radio" aria-checked="${on}" data-tb="${id}"><span class="c-tile">${q[0]}</span><span class="c-rt"><b>${esc(L(q[2],q[1]))}</b><small>${esc(LANG==='ko'?t.name.ko:t.name.en)}</small></span></button>`; }).join('')}</div>
    </div></section>`;
  $('cbk').onclick=()=>{ SND.play('back'); renderQ(next-1); };
  let busy=false; app.querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>{ if(busy) return; busy=true; ans.tb=b.dataset.tb; SND.play('pick'); b.classList.add('on'); track('quiz_tiebreak',{tied:tied.join(','),pick:ans.tb}); setTimeout(()=>renderReveal(next),300); });
  window.scrollTo({top:0}); }
const afterType=next=>tiedOf(ans).length>1?renderTie(next):renderReveal(next);
let ans={};
const qList=()=>QS.filter(q=>!q.eveOnly||S.mode==='eve');
const qText=q=>tx(q.text[S.mode]||q.text);
// 유형 6문항을 마치면: 여행 유형 결과 + 점수 → 코스 조건으로
function renderReveal(next){ rerender=()=>renderReveal(next); const t=TYPE6[calcType(ans)], sc=typeScores(ans), rest=qList().length-next, eve=S.mode==='eve';
  const fav=Object.entries(TB[t.id]).sort((a,b)=>b[1]-a[1]).map(([id])=>id).filter(id=>V[id]&&!(eve&&V[id].day)).slice(0,3);
  const nmT=x=>LANG==='ko'?x.name.ko:x.name.en;
  app.innerHTML=`<section class="cl">${topbar(true,'')}
    <div class="c-prog"><i style="width:${next/qList().length*100}%"></i></div>
    <div class="c-body c-reveal">
      <p class="c-clear">STAGE CLEAR!</p>
      <div class="c-rv-av" style="background-image:${url(t.art)}" aria-hidden="true"></div>
      <div class="c-rv-t"><p class="c-eyebrow">${L('Your travel type is','당신의 여행 유형은')}</p><h1>${t.emoji} ${esc(nmT(t))}</h1>${LANG==='ko'?`<p class="c-rv-en">${t.name.en}</p>`:''}<p class="c-lead">${esc(tx(t.tag))}</p></div>
      <div class="c-card c-scores"><p class="c-glabel">${L('Type scores','유형 점수')}<small>${L('1 point per answer · max 4','답 하나당 1점 · 최대 4점')}</small></p>
        ${TYPE6.map(x=>`<div class="c-sc${x.id===t.id?' on':''}"><span>${x.emoji} ${esc(nmT(x))}</span><i><b style="width:${(sc[x.id]||0)/4*100}%"></b></i><em>${sc[x.id]||0}</em></div>`).join('')}${tiedOf(ans).length>1?`<p class="c-tienote">🎲 ${L(`Tie at ${sc[t.id]} points, decided by your bonus pick.`,`${sc[t.id]}점 동점이라 보너스 질문에서 고른 유형으로 정했어요.`)}</p>`:''}</div>
      ${fav.length?`<div class="c-card c-likes"><p class="c-glabel">${L('Places you will love in Pohang','이 유형이 좋아할 포항')}</p><p>${fav.map(id=>esc(vname(id))).join(' · ')}</p></div>`:''}
      <p class="c-note">${L(`${rest} quick questions left to fit the course to your time and company.`,`이제 ${rest}가지만 더 알려 주면 ${t.name.ko}에 맞춘 코스를 짜 드려요.`)}</p>
    </div>
    <div class="c-cta"><button class="c-btn" id="rvn">${L('Next: course settings','다음: 코스 맞춤 조건')}</button></div></section>`;
  $('cbk').onclick=()=>{ SND.play('back'); tiedOf(ans).length>1?renderTie(next):renderQ(next-1); };
  $('rvn').onclick=()=>{ SND.play('click'); renderQ(next); };
  track('vibe_type',{type:t.id,mode:S.mode}); SND.play('result'); window.scrollTo({top:0}); }
function renderQ(i){ rerender=()=>renderQ(i); const QL=qList(), q=QL[i], n=QL.length;
  app.innerHTML=`<section class="cl">${topbar(true,'')}
    <div class="c-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i+1}"><i style="width:${(i+1)/n*100}%"></i></div>
    <div class="c-body">
      <div class="c-intro"><p class="c-eyebrow c-stage">STAGE ${String(i+1).padStart(2,'0')} <span>/ ${String(n).padStart(2,'0')}</span><em class="c-part ${q.part}">${q.part==='type'?L('Find my type','여행 유형 찾기'):L('Course settings','코스 맞춤 조건')}</em></p>
      <h1 class="c-h1">${esc(qText(q)).replace(/\n/g,' ')}</h1></div>
      <div class="c-scene" style="background-image:${url(q.scene)}" aria-hidden="true"></div>
      <div class="c-opts" role="radiogroup">${q.opts.map((o,k)=>{ const on=ans[q.key]===o.v; return `<button class="c-opt${on?' on':''}" role="radio" aria-checked="${on}" data-k="${k}"><span class="c-tile">${o.e}</span><span class="c-rt"><b>${esc(tx(o.t))}</b><small>${esc(tx(o.s))}</small></span><span class="c-radio">${I.check}</span></button>`;}).join('')}</div>
    </div></section>`;
  $('cbk').onclick=()=>{SND.play('back'); i?(q.part!=='type'&&QL[i-1].part==='type'?renderReveal(i):renderQ(i-1)):renderSetup(false);};
  let busy=false;
  app.querySelectorAll('.c-opt').forEach(b=>b.onclick=()=>{ if(busy) return; busy=true; ans[q.key]=q.opts[+b.dataset.k].v; if(q.part==='type') delete ans.tb; SND.play('pick');
    app.querySelectorAll('.c-opt').forEach(x=>{x.classList.toggle('on',x===b); x.setAttribute('aria-checked',String(x===b));});
    track('quiz_answer',{q:q.key,a:String(ans[q.key])});
    setTimeout(()=>{ if(q.part==='type'&&QL[i+1]&&QL[i+1].part!=='type') afterType(i+1); else if(i+1<n) renderQ(i+1); else { S.T={company:ans.company,mood:ans.mood,food:ans.food,drink:S.mode==='eve'&&!!ans.drink,type:ans.t1!=null?calcType(ans):(ans.type||0)}; SND.play('result'); renderCourse(true); } }, matchMedia('(prefers-reduced-motion: reduce)').matches?0:260); });
  window.scrollTo({top:0}); }
const chipsOf=T=>[T.mood==='calm'?L('Slow','느긋하게'):L('Packed','알차게'),{solo:L('Solo','혼자'),met:L('New friends','새인연과'),team:L('With my team','동료와')}[T.company],...(S.mode==='eve'?[T.drink?L('A drink','술 한잔'):L('No drinks','술 없이')]:[]),
  {seafood:L('Seafood','해산물'),meat:L('BBQ','고기'),market:L('Market food','시장 음식'),light:L('Simple meal','가볍게')}[T.food]];
const jo=(w,a,b)=>{ const c=String(w).trim().charCodeAt(String(w).trim().length-1); return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b; }; // 받침에 따라 을/를
const mtitle=T=>{ const t=typeOf(T); return `${t.emoji} ${LANG==='ko'?t.name.ko:t.name.en}`; };
const FOODW={seafood:{en:'seafood',ko:'해산물'},meat:{en:'Korean BBQ',ko:'고기 구이'},market:{en:'market food',ko:'시장 맛집'},light:{en:'something light',ko:'가벼운 식사'}};
function pointsOf(r){ if(!r) return []; const T=S.T, eve=S.mode==='eve', st=r.stops.map(s=>({...s,v:V[s.id]}));
  const sights=st.filter(x=>isSpot(x.v)), ty=typeOf(T), tf=x=>typeBonus(x.v,T,eve)>=8, fs=st.filter(x=>isSpot(x.v)&&tf(x)), fc=st.filter(x=>x.v.kind==='cafe'&&tf(x)), fit=fs.length?fs:fc.length?fc:st.filter(x=>(x.v.kind==='bar'||x.v.kind==='food')&&tf(x)); // 식당·술집은 아래 줄에서 따로 설명
  const menu=x=>vmenu(x.id).replace(/\s*\(.*?\)/g,'');
  const food=st.find(x=>x.v.kind==='food'), bar=st.find(x=>x.v.kind==='bar'), cafe=st.find(x=>x.v.kind==='cafe');
  const nm=x=>esc(vname(x.id)), list=a=>a.map(nm).join(', ');
  const out=[];
  if(!fit.length) out.push([ty.emoji,L(`Most places ${ty.name.en} loves are closed at this time. See the ${eve?'day-after':'evening'} course for more.`,`${ty.name.ko}이 좋아할 곳은 이 시간에 문을 닫는 곳이 많아요. ${eve?'다음 날':'오늘 저녁'} 코스에서 더 만나 보세요.`)]);
  if(fit.length) out.push([ty.emoji,L(`As ${ty.name.en}, you get ${fit.length} ${tx(ty.why)}: ${list(fit)}.`,`${ty.name.ko}이라 ${tx(ty.why)} ${fit.length}곳을 넣었어요: ${list(fit)}.`)]);
  const CO={solo:L('Easy to enjoy alone','혼자서도 편하게 즐길 수 있는 곳'),met:L('Easy to talk with people you just met','처음 만난 사람들과도 이야기 나누기 좋은 곳'),team:L('Room for the whole group','여럿이 함께 가기 좋은 곳')}[T.company];
  const PA=T.mood==='calm'?L(`only ${sights.length} stop${sights.length===1?'':'s'} so you can linger`,`둘러볼 곳은 ${sights.length}곳만 넣고 한 곳에 오래 머물도록 여유 있게 짰어요`):(sights.length<=1?L(`${sights.length} stop, as much as your free time allows`,`자유시간에 맞춰 둘러볼 곳 ${sights.length}곳을 넣었어요`):L(`${sights.length} stops packed into your free time`,`둘러볼 곳 ${sights.length}곳을 자유시간 안에 알차게 넣었어요`));
  out.push([T.company==='solo'?'🎧':T.company==='met'?'🤝':'👥',L(`${CO}: ${PA}.`,`${CO} 위주로, ${PA}.`)]);
  const ate=food&&(V[food.id].food||[]).includes(T.food);
  if(food&&!ate) out.push(['🍽',L(`No ${tx(FOODW[T.food])} place fits this time and route, so ${eve?'dinner':'lunch'} is at ${nm(food)} (${esc(menu(food))}).`,`이 시간·동선에 맞는 ${tx(FOODW[T.food])} 식당이 없어서 ${eve?'저녁':'점심'}은 ${nm(food)}에서 ${esc(menu(food))}${jo(menu(food),'을','를')} 먹어요.`)]);
  if(ate) out.push(['🍽',L(`You picked ${tx(FOODW[T.food])}: ${eve?'dinner':'lunch'} at ${nm(food)} (${esc(menu(food))}).`,`${tx(FOODW[T.food])}${jo(tx(FOODW[T.food]),'을','를')} 골라서 ${eve?'저녁':'점심'}은 ${nm(food)}에서 ${esc(menu(food))}${jo(menu(food),'을','를')} 먹어요.`)]);
  if(eve&&T.drink&&bar&&!fit.includes(bar)) out.push(['🍻',L(`After-party drink at ${nm(bar)}.`,`네트워킹 뒤풀이는 ${nm(bar)}에서 한잔해요.`)]);
  else if(cafe&&!fit.includes(cafe)) out.push(['☕',L(`Wrap up with a coffee at ${nm(cafe)}.`,`마무리는 ${nm(cafe)}에서 커피 한잔.`)]);
  const nSi=st.filter(x=>x.v.kind==='sight').length, nPt=st.filter(x=>isPartner(x.id)).length;
  out.push(['📐',L(`Course rule: built around ${nSi} sight${nSi>1?'s':''}, with partner shops capped at 2 (${nPt} here).`,`코스 기준: 관광지 ${nSi}곳을 중심으로 짜고, 제휴 매장은 최대 2곳까지만 넣어요 (이번 코스 ${nPt}곳).`)]);
  return out; }

// ---------- 깔끔한 화면 공통 (일정·코스·스탬프·혜택) ----------
// 퀴즈와 시작 화면은 레트로 게임 느낌을 유지하고, 정보를 보는 화면은 카드형으로 단순하게 보여 준다.
document.body.classList.add('clean');
const PLACE_OPTS=()=>{ const e=EVENTS[S.event], eve=S.mode==='eve', uniq=a=>[...new Set(a)];
  return { start:uniq([...(eve&&e?[e.venue]:[]),...HOTELS,...(!eve&&e?[e.venue]:[]),S.start]), end:uniq([...(eve?HOTELS:ENDS),S.end]),
    date:uniq([presets(S.mode).date,S.date,...[1,2].map(n=>addDays(presets(S.mode).date,n))]).sort(),
    from:uniq([...(eve?[1020,1080,1140,1200,1260]:[600,660,720,780,840]),S.from]).sort((a,b)=>a-b),
    until:uniq([...(eve?[1260,1320,1380,1440]:[900,960,1020,1080,1140,1200]),S.until]).filter(u=>u>S.from+60).sort((a,b)=>a-b) }; };
function formRows(){ const eve=S.mode==='eve', o=PLACE_OPTS();
  const sel=(k,list,lab)=>`<select data-k="${k}">${list.map(v=>`<option value="${v}"${String(S[k])===String(v)?' selected':''}>${esc(lab(v))}</option>`).join('')}</select>`;
  const pn=id=>tx(PTS[id].name);
  const row=(label,ctl)=>`<label class="c-row"><span>${label}</span>${ctl}</label>`;
  return `<div class="c-card c-form">
    ${row(L('Date','날짜'),sel('date',o.date,dayLabel))}
    ${row(eve?L('Leave from','출발 장소'):L('Start from','출발 장소'),sel('start',o.start,pn))}
    ${row(eve?L('Leave at','출발 시각'):L('Start at (after check-out)','출발 시각 (체크아웃 후)'),sel('from',o.from,hm))}
    ${row(eve?L('Back to','돌아갈 곳'):L('Leave Pohang from','돌아가는 곳'),sel('end',o.end,pn))}
    ${row(eve?L('Back by','돌아갈 시각'):L('Train / bus at','기차·버스 시각'),sel('until',o.until,hm))}
    <div class="c-row"><span>${L('Getting around','이동 방법')}</span><div class="c-seg sm">${[['taxi',L('Taxi','택시')],['bus',L('Bus','버스')]].map(([v,w])=>`<button type="button" data-travel="${v}" class="${S.travel===v?'on':''}" aria-pressed="${S.travel===v}">${w}</button>`).join('')}</div></div>
  </div>`; }
function bindForm(after){
  app.querySelectorAll('.c-form select').forEach(el=>el.onchange=()=>{ const k=el.dataset.k; S[k]=(k==='from'||k==='until')?+el.value:el.value; if(S.until<=S.from+60) S.until=S.from+180; SND.play('pick'); track('adjust',{k}); after(); });
  app.querySelectorAll('[data-travel]').forEach(b=>b.onclick=()=>{ S.travel=b.dataset.travel; SND.play('pick'); track('adjust',{k:'travel'}); after(); }); }
const topbar=(back,title)=>(document.body.classList.add('clean'),'')+`<header class="c-top">${back?`<button class="c-ib" id="cbk" aria-label="${L('Back','뒤로')}">${I.back}</button>`:`<span class="c-logo"><i aria-hidden="true"></i>Pohang Vibe</span>`}<b class="c-ttl">${title}</b><span class="c-acts"><button type="button" class="c-txtbtn" data-act="lang">${LANG==='ko'?'EN':'한국어'}</button><button type="button" class="c-ib" data-act="snd" aria-label="${L('Sound','소리')}" aria-pressed="${sndIsOn()}">${sndIsOn()?I.sndOn:I.sndOff}</button></span></header>`;
app.addEventListener('click',ev=>{ const n=ev.target.closest('[data-nav]'); if(n){ goNav(n.dataset.nav); return; } const b=ev.target.closest('[data-act]'); if(!b) return;
  if(b.dataset.act==='lang') langBtn.click(); else { document.querySelector('.snd:not(.lang)').click(); b.innerHTML=sndIsOn()?I.sndOn:I.sndOff; b.setAttribute('aria-pressed',String(sndIsOn())); } });
const evLine=()=>{ const e=EVENTS[S.event]; return e?`<p class="c-eyebrow">${esc(tx(e.name))}</p>`:''; };

// ---------- STEP 00: 언제·어디서 (행사 정보로 미리 채움) ----------
function renderSetup(fresh){ rerender=()=>renderSetup(false); const e=EVENTS[S.event];
  if(fresh||!S.mode){ const m=S.mode||(e&&e.nextday.recommended?'day':'eve'); Object.assign(S,{mode:m},presets(m)); }
  app.innerHTML=`<section class="cl">${topbar(true,'')}
    <div class="c-body">
      <div class="c-intro">${evLine()}<h1 class="c-h1">${L('When are you free?','언제 둘러볼까요?')}</h1></div>
      <div class="c-modes">${['eve','day'].map(m=>{ const p=presets(m), cfg=e?(m==='eve'?e.evening:e.nextday):null, on=S.mode===m;
        return `<button class="c-mode${on?' on':''}" data-m="${m}" aria-pressed="${on}"><span class="c-tile">${m==='eve'?'🌙':'☀️'}</span><span class="c-radio">${I.check}</span>
          <b>${m==='eve'?L('Tonight','오늘 저녁'):L('The day after','다음 날')}</b><small>${m==='eve'?L('after the event','행사 끝나고'):L('before going home','돌아가기 전')}</small>
          <small class="c-t">${dayLabel(p.date)} ${hm(p.from)}–${hm(p.until)}</small>${cfg&&cfg.recommended?`<i>${L('Recommended','추천')}</i>`:''}</button>`; }).join('')}</div>
      ${e?`<p class="c-note">${esc(tx(S.mode==='eve'?e.evening.note:e.nextday.note))}</p>`:''}
      <div class="c-group"><p class="c-glabel">${L('Time and places','시간과 장소')}${e?`<small>${L('Filled in from your event','행사 정보로 채웠어요')}</small>`:''}</p>
      ${formRows()}</div>
    </div>
    <div class="c-cta"><button class="c-btn" id="nx">${L('Next','다음')}</button></div></section>`;
  app.querySelectorAll('.c-mode').forEach(b=>b.onclick=()=>{ SND.play('pick'); Object.assign(S,{mode:b.dataset.m},presets(b.dataset.m)); track('mode',{mode:S.mode,event:S.event||'none'}); renderSetup(false); });
  bindForm(()=>renderSetup(false));
  $('nx').onclick=()=>{ SND.play('click'); track('setup_done',{mode:S.mode,event:S.event||'none'}); ans={}; renderQ(0); };
  $('cbk').onclick=()=>{ SND.play('back'); renderStart(); };
  if(fresh) window.scrollTo({top:0}); }

// ---------- STEP 02~04 ----------
const stampKey=()=>'pvm-stamps-'+(S.event||'none');
const getStamps=()=>{ try{ return JSON.parse(localStorage.getItem(stampKey())||'[]').filter(id=>V[id]); }catch(e){ return []; } };
const setStamps=a=>{ try{ localStorage.setItem(stampKey(),JSON.stringify(a)); }catch(e){} };
let tab='course', adjustOpen=false;
function renderCourse(fresh){ rerender=()=>renderCourse(false); if(fresh){ adjustOpen=false; editing=false; }
  try{history.replaceState(null,'',qs()+enc()); localStorage.setItem('pvm-last',enc());}catch(e){}
  const {r,switched}=currentRoute();
  const t=typeOf(S.T), eve=S.mode==='eve';
  const fare=r?r.stops.reduce((a,s)=>a+s.leg.fare,0)+r.back.fare:0, spend=r?Math.round(r.stops.reduce((a,s)=>a+spendOf(V[s.id]),0)/1000)*1000:0;
  const heroArt=r?(r.stops.map(s=>V[s.id]).find(v=>v.kind==='sight'&&/^p_|yeongildae_hd/.test(v.art||''))||{}).art:null;
  const body=courseBody(r,switched);
  app.innerHTML=`<section class="cl has-nav">${topbar(true,eve?L('Tonight’s course','오늘 저녁 코스'):L('Day-after course','다음 날 코스'))}
    <div class="c-body">
      <div class="c-hero" style="background-image:${url(heroArt||'bg_coast')}"><div class="c-hero-in">
        <span class="c-av" style="background-image:${url(t.art)}" aria-hidden="true"></span>
        <div><p class="c-heyebrow">${L('My travel type','나의 여행 유형')}</p><h1>${esc(mtitle(S.T))} ${L('course','맞춤 코스')}</h1><p class="c-htag">${esc(tx(t.tag))}</p>
        <p class="c-hash">${chipsOf(S.T).map(c=>'#'+esc(c.replace(/\s+(.)/g,(m,ch)=>ch.toUpperCase()))).join(' ')}</p></div></div>
        <span class="c-badge">${dayLabel(S.date)} ${hm(S.from)}–${r?hm(r.end):hm(S.until)}</span></div>
      ${r?`<div class="c-stats"><div><small>${L('Stops','방문')}</small><b>${r.stops.length}${L('','곳')}</b></div><div><small>${L('Total time','총 소요')}</small><b>${Math.round((r.end-S.from)/6)/10}${L('h','시간')}</b></div><div><small>${L('Transport','교통비')}</small><b>${won(fare)}</b></div><div><small>${L('Spending','예상 소비')}</small><b>${L('~','약 ')}${won(spend)}</b></div></div><p class="c-statnote">${L('Spending is a rough per-person estimate for food, drinks, shops and experiences. Transport is shown separately.','예상 소비는 식사·음료·쇼핑·체험의 1인 기준 대략적인 금액이에요. 교통비는 따로 계산했어요.')}</p>`:''}
      ${r&&!editing&&!S.custom?`<div class="c-card c-points"><p class="c-glabel">${L('Why this course fits you','나에게 맞춘 포인트')}</p><ul>${pointsOf(r).map(([ic,t])=>`<li><span>${ic}</span><p>${t}</p></li>`).join('')}</ul></div>`:''}
      ${r?`<div class="c-edbar"><b>${editing?L('Editing my course','코스 편집 중'):S.custom?L('My custom journey','나만의 코스'):L('Recommended course','추천 코스')}</b>${editing?'':`<button class="c-mini sub" id="ed">✏️ ${L('Edit course','코스 편집')}</button>`}</div>`:''}
      ${body}
      <div class="c-links"><button id="re">${L('Retake the test','취향 다시 고르기')}</button><button id="sw">${eve?L('See the day-after course','다음 날 코스 보기'):L('See tonight’s course','오늘 저녁 코스 보기')}</button><button id="ag">${L('Start over','처음으로')}</button></div>
    </div>
    <div class="c-cta">${editing?`<button class="c-btn" id="edn">${L('Done editing','편집 완료')}</button>`:`<button class="c-btn" id="sh">${L('Share this course','코스 공유하기')}</button>`}<p class="toast" id="toast" role="status"></p></div>${nav('journey')}</section>`;
  bindCourse(r);
  if(fresh) window.scrollTo({top:0}); }
function whyLine(v){ const T=S.T, out=[];
  if(typeBonus(v,T,S.mode==='eve')>=8||(v.kind==='sight'&&tdot(v,T)>=2)) out.push(`${typeOf(T).emoji} ${tx(typeOf(T).short)}`);
  if(v.mood===T.mood) out.push(T.mood==='calm'?L('quiet','한적함'):L('lively','활기참'));
  if(T.company!=='solo'&&v.group) out.push(T.company==='met'?L('easy to talk','대화하기 좋음'):L('good for groups','단체 OK')); if(T.company==='solo'&&v.mood==='calm'&&v.kind!=='sight') out.push(L('fine alone','혼자도 편함'));
  if(v.kind==='food'&&(v.food||[]).includes(T.food)) out.push(L(`your pick: ${tx(FOODW[T.food])}`,`고른 메뉴: ${tx(FOODW[T.food])}`));
  if(v.ocean) out.push(L('sea view','바다 전망'));
  if(S.mode==='eve'&&v.night) out.push(L('night view','야경'));
  return out.length?`<span class="c-why">${out.map(esc).join(' · ')}</span>`:''; }
function courseBody(r,switched){ const eve=S.mode==='eve';
  const adjust=`<div class="c-card c-adj"><button class="c-adj-h" id="adj" aria-expanded="${adjustOpen}"><span>${dayLabel(S.date)} · ${hm(S.from)}–${hm(S.until)}<small>${esc(tx(PTS[S.start].name))} → ${esc(tx(PTS[S.end].name))} · ${S.travel==='bus'?L('bus','버스'):L('taxi','택시')}</small></span><em>${adjustOpen?L('Close','닫기'):L('Change','변경')}</em></button>${adjustOpen?formRows():''}</div>`;
  if(editing&&r) return adjust+editBody(r);
  if(!r) return adjust+`<p class="c-empty">${L('This time is too short for a good course from here. Try leaving earlier or staying longer.','이 시간으로는 알맞은 코스를 만들기 어려워요. 더 일찍 출발하거나 시간을 늘려 보세요.')}</p>`;
  const TAG={shop:L('Shopping','쇼핑'),exp:L('Experience','체험'),sight:L('Sight','명소'),food:eve?L('Dinner','저녁'):L('Lunch','점심'),bar:L('Drinks','한잔'),cafe:L('Café','카페')};
  const st=PTS[S.start], en=PTS[S.end], early=S.until-r.end;
  const move=m=>`<li class="c-move">${esc(legText(m).replace(/ — .*$/,''))}</li>`;
  return `${adjust}
    ${r.custom&&(r.over||r.closed.length)?`<p class="c-note warn">${r.over?L(`This course runs ${r.over} min over your free time.`,`이 코스는 여행 가능 시간을 ${r.over}분 넘겨요.`):L('Some places are closed at this time.','이 시간에 문을 닫는 곳이 있어요.')}</p>`:''}
    ${switched?`<p class="c-note">${L('The bus takes too long for this time, so this course uses taxis.','이 시간에는 버스로 다니기 어려워서 택시 코스로 바꿨어요.')}</p>`:''}
    <ol class="c-tl">
      <li class="c-end"><b>${hm(S.from)}</b><span>${esc(tx(st.name))} ${L('· start','출발')}</span></li>
      ${r.stops.map((s,i)=>{ const v=V[s.id]; return `${move(s.leg)}<li class="c-stop"><button data-p="${s.id}">
        <span class="c-n">${i+1}</span><span class="c-th" style="background-image:${url(v.art||'ic_wave')}" aria-hidden="true"></span>
        <span class="c-tx"><small>${hm(s.arr)} · ${s.dinner?L('Dinner','저녁'):TAG[v.kind]}${v.kind!=='sight'?' · '+esc(vmenu(s.id)):''}</small>
        <b>${esc(vname(s.id))}${isPartner(s.id)?` <i class="c-pt">${L('Partner','제휴')}</i>`:''}</b>${whyLine(v)}</span><span class="c-chev" aria-hidden="true">${I.chev}</span></button></li>`;}).join('')}
      ${move(r.back)}
      <li class="c-end"><b>${hm(r.end)}</b><span>${esc(tx(en.name))} ${eve?L(`· ${early} min to spare`,`도착 · ${early}분 여유`):L(`· ${hm(S.until)} departure`,`도착 · ${hm(S.until)} 출발`)}</span></li></ol>
    ${!eve&&early>90?`<p class="c-note">${L(`You arrive ${early} min early. Rest at a café nearby, or start later.`,`${early}분 일찍 도착해요. 근처 카페에서 쉬거나 출발 시각을 늦춰 보세요.`)}</p>`:''}`; }
const SKINS=[{e:'🧢',n:{en:'Seagull cap',ko:'갈매기 모자'}},{e:'🧣',n:{en:'Gwamegi scarf',ko:'과메기 목도리'}},{e:'🕶',n:{en:'Steelworks shades',ko:'제철소 선글라스'}},{e:'🦀',n:{en:'Snow crab badge',ko:'대게 배지'}},{e:'🎒',n:{en:'Yeongildae backpack',ko:'영일대 배낭'}}];
function stampBody(r){ const got=getStamps(), ids=r?r.stops.map(s=>s.id):[];
  return `<p class="c-lead">${L('Scan the QR at each place to collect a stamp.','방문한 곳에서 QR을 찍으면 스탬프가 쌓여요.')}</p>
    <div class="c-stamps">${ids.map(id=>{ const on=got.includes(id); return `<div class="c-st${on?' on':''}"><span style="background-image:${url(V[id].art||'ic_wave')}" aria-hidden="true"></span>
      <b>${esc(vname(id))}</b>${on?`<small>✓ ${L('Stamped','적립')}</small>`:`<button class="scan" data-id="${id}">${L('Scan QR','QR 찍기')}</button>`}</div>`;}).join('')}</div>
    <div class="c-card c-char"><span class="c-av lg" style="background-image:${url(typeOf(S.T).art)}" aria-hidden="true"></span>
      <div><b>${L('My character','내 캐릭터')} <small>${got.length}/${SKINS.length}</small></b><p>${SKINS.map((s,i)=>`<em class="${i<got.length?'on':''}" title="${esc(tx(s.n))}">${i<got.length?s.e:'·'}</em>`).join('')}</p></div></div>`; }
function benefitBody(r){ const got=getStamps().length, ids=r?r.stops.map(s=>s.id).filter(id=>isPartner(id)):[];
  return `<h2 class="c-h2">${L('Partner perks in your course','내 코스의 제휴 혜택')}</h2>
    ${ids.length?`<div class="c-card c-list">${ids.map(id=>`<div><b>${esc(vname(id))}</b><span>${esc(tx(PERK[V[id].kind]))}</span></div>`).join('')}</div>`:`<p class="c-fine">${L('No partner places in this course yet.','이번 코스에는 제휴 매장이 없어요.')}</p>`}
    <button class="c-btn sub" id="pk">${L('Show my guest code','참가자 코드 보기')}</button><p class="c-code" id="pkc" hidden></p>
    <h2 class="c-h2">${L('Stamp rewards','스탬프 리워드')}</h2>
    ${tierList(got)}
    <h2 class="c-h2">${S.mode==='eve'?L('Stay one more day?','하루 더 머물러 볼까요?'):L('Stay another night?','하룻밤 더 머물까요?')}</h2>
    <div class="c-card c-list"><div><b>${L('Partner hotel','제휴 숙소')}</b><span>${L('15% off an extra night','1박 연장 15% 할인')}</span></div></div>`; }
function bindCourse(r){
  app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{ tab=b.dataset.tab; SND.play('click'); track('tab',{tab}); renderCourse(false); });
  app.querySelectorAll('.c-stop [data-p]').forEach(b=>b.onclick=()=>openPlace(b.dataset.p));
  if($('adj')) $('adj').onclick=()=>{ adjustOpen=!adjustOpen; SND.play('click'); renderCourse(false); };
  bindForm(()=>{ adjustOpen=true; renderCourse(false); });
  app.querySelectorAll('.scan').forEach(b=>b.onclick=()=>{ const a=getStamps(); if(!a.includes(b.dataset.id)) a.push(b.dataset.id); setStamps(a); SND.play('stamp'); track('stamp',{item_id:b.dataset.id,event:S.event||'none'}); renderCourse(false); });
  if($('rs')) $('rs').onclick=()=>{ setStamps([]); SND.play('back'); renderCourse(false); };
  if($('pk')) $('pk').onclick=()=>{ SND.play('result'); const c=$('pkc'); c.innerHTML=`<b>PV-${(S.event||'GUEST').slice(0,4).toUpperCase()}-${Math.floor(1000+Math.random()*9000)}</b><small>${L('Show this at partner places','제휴 매장에서 보여 주세요')}</small>`; c.hidden=false; track('guest_code',{event:S.event||'none'}); };
  $('cbk').onclick=()=>{ SND.play('back'); renderSetup(false); };
  if($('ed')) $('ed').onclick=()=>{ SND.play('click'); startCustom(); editing=true; track('edit_start'); renderCourse(false); };
  if($('edn')) $('edn').onclick=()=>{ SND.play('result'); editing=false; track('edit_done',{n:S.custom.length}); renderCourse(false); window.scrollTo({top:0}); };
  const mv=(i,j)=>{ const c=S.custom; [c[i],c[j]]=[c[j],c[i]]; SND.play('pick'); renderCourse(false); };
  app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>mv(+b.dataset.up,+b.dataset.up-1));
  app.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>mv(+b.dataset.dn,+b.dataset.dn+1));
  app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ const id=S.custom.splice(+b.dataset.del,1)[0]; SND.play('back'); track('course_remove',{item_id:id}); renderCourse(false); });
  app.querySelectorAll('[data-ad]').forEach(b=>b.onclick=()=>{ const id=b.dataset.ad; S.custom=bestInsert(S,S.custom,id); SND.play('stamp'); track('course_add',{item_id:id,from:'edit',partner:isPartner(id)}); renderCourse(false); });
  app.querySelectorAll('[data-ac]').forEach(b=>b.onclick=()=>{ addTab=b.dataset.ac; SND.play('click'); renderCourse(false); });
  app.querySelectorAll('.c-erow [data-p]').forEach(b=>b.onclick=()=>openPlace(b.dataset.p));
  if($('rst')) $('rst').onclick=()=>{ S.custom=null; startCustom(); SND.play('back'); track('edit_reset'); renderCourse(false); };
  $('re').onclick=()=>{ SND.play('click'); ans={}; S.custom=null; renderQ(0); };
  $('sw').onclick=()=>{ SND.play('click'); S.custom=null; const m=S.mode==='eve'?'day':'eve'; Object.assign(S,{mode:m},presets(m)); track('mode',{mode:m,event:S.event||'none'});
    if(m==='eve'&&!('drink' in ans)){ ans={...S.T}; delete ans.drink; renderQ(qList().findIndex(q=>q.key==='drink')); } // 다음 날 테스트에선 술 질문을 안 했으므로 그것만 묻는다
    else renderCourse(true); };
  $('ag').onclick=startOver;
  if($('sh')) $('sh').onclick=async()=>{ SND.play('click'); const link=SITE_URL+qs()+enc(); const text=L('My Pohang course: ','나의 포항 코스: ')+(r?r.stops.map(s=>vname(s.id)).join(' → '):'');
    track('share',{event:S.event||'none'});
    if(navigator.share){ try{ await navigator.share({title:"What's Your Pohang Vibe? · Event guests",text,url:link}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
    try{ await navigator.clipboard.writeText(text+'\n'+link); $('toast').textContent=L('Link copied!','링크를 복사했어요!'); }catch(e){ $('toast').textContent=link; } }; }

// ---------- 코스 편집 ----------
let editing=false, addTab='rec';
function currentRoute(){ if(S.custom) return {r:route(S,S.custom),switched:false};
  let r=plan(S), switched=false; if(S.travel==='bus'){ const rt=plan({...S,travel:'taxi'}); if(rt&&(!r||rt.score-r.score>40)){ r=rt; switched=true; } } // 버스로 식사·핵심 장소를 못 넣으면 택시 코스로
  return {r,switched}; }
const startCustom=()=>{ if(!S.custom){ const {r,switched}=currentRoute(); if(switched) S.travel='taxi'; S.custom=r?r.stops.map(s=>s.id):[]; } };
const startOver=()=>{ SND.play('click'); try{ history.replaceState(null,'',location.pathname+location.search); localStorage.removeItem('pvm-last'); }catch(e){} ans={}; S.T=null; S.custom=null; renderStart(); };
const KINDL=()=>({sight:L('Sight','명소'),food:L('Restaurant','식당'),bar:L('Bar','술집'),cafe:L('Café','카페'),shop:L('Shopping','쇼핑'),exp:L('Experience','체험')});
const thumb=(v,cls)=>!v.art?`<span class="c-th c-emo ${cls||''}" aria-hidden="true">${v.emoji||'📍'}</span>`:`<span class="c-th ${cls||''}" style="background-image:${url(v.art)}" aria-hidden="true"></span>`;
function editBody(r){ const d=dayInfo(S.date), eve=S.mode==='eve', ids=r.stops.map(s=>s.id), KD=KINDL();
  const avail=r.tEnd-S.from, used=r.end-S.from, over=r.over, pct=Math.max(4,Math.min(100,Math.round(used/avail*100)));
  const rows=r.stops.map((s,i)=>{ const v=V[s.id], cl=r.closed.includes(s.id);
    return `<li class="c-erow${cl?' bad':''}"><span class="c-n">${i+1}</span><button class="c-tx" data-p="${s.id}"><b>${esc(vname(s.id))}</b><small>${hm(s.arr)} · ${s.lv-s.arr}${L(' min','분')} · ${KD[v.kind]}${isPartner(s.id)?' · '+L('Partner','제휴'):''}${cl?' · '+L('closed then','이 시간엔 문 닫음'):''}</small></button>
      <span class="c-ectl"><button data-up="${i}" ${i?'':'disabled'} aria-label="${L('Move up','위로')}">${I.up}</button><button data-dn="${i}" ${i<ids.length-1?'':'disabled'} aria-label="${L('Move down','아래로')}">${I.dn}</button><button class="del" data-del="${i}" aria-label="${L('Remove','빼기')}">${I.x}</button></span></li>`; }).join('');
  const pts=[S.start,S.end,...ids].map(ptOf), near=v=>Math.min(...pts.map(p=>hv(p,v)));
  const openIn=v=>!(v.closed&&v.closed(d))&&(v.win?v.win(d):[[0,1800]]).some(([a,b])=>a<S.until-40&&b>S.from+20);
  const pool=VENUES.filter(v=>!ids.includes(v.id)&&v.lat&&openIn(v)&&!(eve&&v.day)&&(eve||v.kind!=='bar'||S.until>=1140)&&(addTab==='partner'?isPartner(v.id):addTab==='sight'?v.kind==='sight':true));
  const cands=pool.map(v=>({v,dist:near(v),sc:vscore(v,S.T,S.mode,S.from+120,d)+(isPartner(v.id)?4:0)})).map(x=>({...x,sc:x.sc-x.dist*4})).sort((a,b)=>b.sc-a.sc).slice(0,8);
  const msg=over?L(`${over} min over. Remove a place or stay later.`,`${over}분 넘쳐요. 장소를 빼거나 돌아갈 시각을 늦춰 보세요.`)
    :r.closed.length?L('Some places are closed at that time. Try another order.','그 시간에 문을 닫는 곳이 있어요. 순서를 바꿔 보세요.')
    :L(`Fits your free time · ${avail-used} min to spare`,`여행 가능 시간 안에 들어와요 · ${avail-used}분 여유`);
  return `<div class="c-card c-tbar${over||r.closed.length?' bad':''}">
      <div class="c-tnums"><span><small>${L('Free time','여행 가능 시간')}</small><b>${avail}${L(' min','분')}</b></span><span><small>${L('Course time','예상 코스 소요')}</small><b>${used}${L(' min','분')}</b></span></div>
      <div class="c-meter"><i style="width:${pct}%"></i></div><p>${msg}</p></div>
    ${ids.length?`<ol class="c-elist">${rows}</ol>`:`<p class="c-empty">${L('Your course is empty. Add places below.','코스가 비었어요. 아래에서 장소를 추가해 보세요.')}</p>`}
    <h2 class="c-h2">${L('Add another place','다른 장소 추가하기')}</h2>
    <div class="c-chips sm">${[['rec',L('For you','추천')],['partner',L('Partners','제휴 업체')],['sight',L('Sights','명소')]].map(([k,w])=>`<button type="button" data-ac="${k}" class="${addTab===k?'on':''}" aria-pressed="${addTab===k}">${w}</button>`).join('')}</div>
    ${cands.length?`<ul class="c-addlist">${cands.map(({v,dist})=>`<li>${thumb(v,'sm')}<span class="c-tx"><b>${esc(vname(v.id))}</b><small>${stayOf(v,S)}${L(' min','분')} · ${isPartner(v.id)?L('Partner','제휴 업체'):KD[v.kind]} · ${L(`${dist.toFixed(1)} km away`,`${dist.toFixed(1)}km`)}</small></span><button class="c-mini sub" data-ad="${v.id}">+ ${L('Add','추가')}</button></li>`).join('')}</ul>`:`<p class="c-empty">${L('Nothing else open at this time.','이 시간에 더 갈 수 있는 곳이 없어요.')}</p>`}
    <button class="c-btn sub" id="rst">${L('Reset to the recommended course','추천 코스로 되돌리기')}</button>`; }

// ---------- 홈: 나의 여행 유형 ----------
function renderHome(){ if(!S.T) return renderStart(); rerender=renderHome; const t=typeOf(S.T), {r}=currentRoute();
  app.innerHTML=`<section class="cl has-nav">${topbar(false,'')}
    <div class="c-body">
      <div class="c-me"><span class="c-av xl" style="background-image:${url(t.art)}" aria-hidden="true"></span>
        <p class="c-eyebrow">${L('My travel type','나의 여행 유형')}</p><h1 class="c-h1">${esc(mtitle(S.T))}</h1>
        <p class="c-tag">${esc(tx(t.tag))}</p>
        <p class="c-hash">${chipsOf(S.T).map(c=>'#'+esc(c.replace(/\s+(.)/g,(m,ch)=>ch.toUpperCase()))).join(' ')}</p></div>
      <div class="c-stats"><div><small>${L('Course','코스')}</small><b>${r?r.stops.length:0}${L('','곳')}</b></div><div><small>${L('Stamps','스탬프')}</small><b>${getStamps().length}${L('','개')}</b></div><div><small>${L('Coupons','쿠폰')}</small><b>${getCoupons().length}${L('','장')}</b></div></div>
      <div class="c-home-links">
        <button class="c-card c-hl" data-nav="journey"><span class="c-tile">🗺</span><span class="c-rt"><b>${L('My Journey','내 여행 코스')}</b><small>${r&&r.stops.length?r.stops.slice(0,3).map(s=>esc(vname(s.id))).join(' · '):L('Plan a course','코스 만들기')}</small></span><span class="c-chev" aria-hidden="true">${I.chev}</span></button>
        <button class="c-card c-hl" data-nav="pass"><span class="c-tile">🎟</span><span class="c-rt"><b>Vibe Pass</b><small>${L(`${PASS_IDS.length} local perks for event guests`,`행사 참가자 전용 로컬 혜택 ${PASS_IDS.length}곳`)}</small></span><span class="c-chev" aria-hidden="true">${I.chev}</span></button>
        <button class="c-card c-hl" data-nav="passport"><span class="c-tile">📮</span><span class="c-rt"><b>${L('Passport','패스포트')}</b><small>${L('Stamps and rewards','방문 스탬프와 리워드')}</small></span><span class="c-chev" aria-hidden="true">${I.chev}</span></button>
      </div>
      <div class="c-links"><button id="re">${L('Retake the test','취향 다시 테스트')}</button><button id="ag">${L('Start over','처음으로')}</button><button id="adm">📊 ${L('Organizer dashboard','주최자 대시보드')}</button></div>
    </div>${nav('home')}</section>`;
  $('re').onclick=()=>{ SND.play('click'); ans={}; S.custom=null; renderQ(0); };
  $('ag').onclick=startOver; $('adm').onclick=openAdmin; }

// ---------- Vibe Pass: 행사 참가자 전용 전체 제휴 혜택 ----------
let passCat='all', passFit=false;
const getCoupons=()=>{ try{ return JSON.parse(localStorage.getItem('pvm-coupons')||'[]').filter(isPartner); }catch(e){ return []; } };
const setCoupons=a=>{ try{ localStorage.setItem('pvm-coupons',JSON.stringify(a)); }catch(e){} };
function fitScore(v,T){ if(!T) return 0; let s=0;
  s+=typeBonus(v,T,S.mode==='eve')/3;
  if(v.kind==='food'){ if((v.food||[]).includes(T.food)) s+=3; }
  else if(v.kind==='bar') s+=T.drink?3:0;
  else if(v.kind==='cafe'){ if(T.food==='light'||!T.drink) s+=2; }
  else s+=tdot(v,T);
  if(v.mood===T.mood) s+=1; if(T.company!=='solo'&&v.group) s+=1; return s; }
const FITMIN=3, fits=v=>!!S.T&&fitScore(v,S.T)>=FITMIN;
const evVenue=()=>{ const e=EVENTS[S.event]; return e?e.venue:'stay'; };
const distTxt=id=>{ const m=leg(evVenue(),id,'taxi'); return m.kind==='walk'?L(`${m.min} min walk`,`도보 ${m.min}분`):L(`${hv(ptOf(evVenue()),V[id]).toFixed(1)} km`,`${hv(ptOf(evVenue()),V[id]).toFixed(1)}km`); };
const CATL=()=>({cafe:L('Café','카페'),food:L('Food & drinks','맛집'),shop:L('Shopping','쇼핑'),exp:L('Experience','체험')});
function renderPass(){ rerender=renderPass; const T=S.T, cps=getCoupons(), e=EVENTS[S.event], CL=CATL();
  const inC=new Set(T?((currentRoute().r||{stops:[]}).stops.map(s=>s.id)):[]);
  let list=PASS_IDS.map(id=>V[id]).filter(v=>passCat==='all'||catOf(v)===passCat).map(v=>({v,f:fits(v),d:hv(ptOf(evVenue()),v)}));
  if(T&&passFit) list=list.filter(x=>x.f);
  list.sort((a,b)=>(b.f-a.f)||a.d-b.d); // 취향에 맞는 곳을 먼저, 그다음 가까운 순
  const used=getUsed(); const card=({v,f})=>{ const id=v.id, got=cps.includes(id);
    return `<li class="c-pcard"><button class="c-pmain" data-p="${id}">${thumb(v)}
      <span class="c-tx"><small>${CL[catOf(v)]} · ${L('from the venue','행사장에서')} ${distTxt(id)}</small><b>${esc(vname(id))}</b><small class="c-menu">${esc(vmenu(id))}</small>${hoursOf(v)?`<small class="c-hrs">🕒 ${esc(hoursOf(v))}</small>`:''}<em class="c-perk">${esc(tx(perkOf(id)))}</em>${f?`<i class="c-fit">${typeOf(T).emoji} ${L('Fits my type','내 유형 추천')}</i>`:''}</span></button>
      <div class="c-pacts"><button class="c-mini${got?' on':''}" data-cp="${id}">${used.includes(id)?L('Used','사용 완료'):got?L('View coupon','쿠폰 보기'):L('Get coupon','쿠폰 받기')}</button>${T?(inC.has(id)?`<span class="c-mini ghost">✓ ${L('In my course','코스에 있음')}</span>`:`<button class="c-mini sub" data-add="${id}">+ ${L('Add to course','코스에 추가')}</button>`):''}</div></li>`; };
  app.innerHTML=`<section class="cl has-nav">${topbar(false,'')}
    <div class="c-body">
      <div class="c-passhero"><p class="c-px">POHANG VIBE · MICE EDITION</p><h1>VIBE PASS</h1><p>${L('Local perks just for event guests','행사 참가자만을 위한 포항 로컬 혜택')}</p>
        <i class="c-passtag">MICE SPECIAL PASS</i>
        <p class="c-demo">${L('Real local shops · perks are demo examples, not yet agreed with the shops','실제 포항 가게 · 혜택은 시연용 예시로, 아직 매장과 협의 전이에요')}</p>
        <div class="c-passfoot"><span>${e?esc(tx(e.name)):''}</span><b>${L(`${PASS_IDS.length} places · ${cps.length} coupon${cps.length===1?'':'s'}`,`가맹점 ${PASS_IDS.length}곳 · 내 쿠폰 ${cps.length}장`)}</b></div></div>
      <ol class="c-howto"><li><b>1</b>${L('Pick a place','가게 고르기')}</li><li><b>2</b>${L('Get the coupon','쿠폰 받기')}</li><li><b>3</b>${L('Show it at the counter','계산할 때 보여 주기')}</li></ol>
      <div class="c-chips" role="tablist">${[['all',L('All','전체')],...Object.entries(CL)].map(([k,w])=>`<button type="button" role="tab" aria-selected="${passCat===k}" class="${passCat===k?'on':''}" data-cat="${k}">${w}</button>`).join('')}</div>
      <label class="c-toggle${T?'':' off'}"><input type="checkbox" id="pf"${T&&passFit?' checked':''}${T?'':' disabled'}><span class="c-sw" aria-hidden="true"></span><span>${T?L(`Only perks for ${typeOf(T).name.en}`,`${typeOf(T).name.ko}에 맞는 혜택만 보기`):L('Only perks that fit my type','내 유형에 맞는 혜택만 보기')}${T?'':`<small>${L('Take the vibe test to turn this on','취향 테스트를 하면 켤 수 있어요')}</small>`}</span></label>
      ${list.length?`<ul class="c-plist">${list.map(card).join('')}</ul>`:`<p class="c-empty">${L('No perks match. Try another category.','조건에 맞는 혜택이 없어요. 다른 카테고리를 골라 보세요.')}</p>`}
      ${T?'':`<button class="c-btn sub" data-nav="journey">${L('Find my vibe and get a course','취향 테스트하고 코스 받기')}</button>`}
    </div>${nav('pass')}</section>`;
  app.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{ passCat=b.dataset.cat; SND.play('click'); track('pass_cat',{cat:passCat}); renderPass(); });
  if($('pf')) $('pf').onchange=ev=>{ passFit=ev.target.checked; SND.play('pick'); track('pass_fit',{on:passFit}); renderPass(); };
  app.querySelectorAll('.c-pmain').forEach(b=>b.onclick=()=>openPlace(b.dataset.p));
  app.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>openCoupon(b.dataset.cp));
  app.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{ const id=b.dataset.add; startCustom(); if(!S.custom.includes(id)) S.custom=bestInsert(S,S.custom,id);
    SND.play('stamp'); track('course_add',{item_id:id,from:'pass',fit:fits(V[id])}); renderCourse(true); editing=true; renderCourse(false); window.scrollTo({top:0}); }); }
function openCoupon(id){ const v=V[id], a=getCoupons(), isNew=!a.includes(id), e=EVENTS[S.event];
  if(isNew){ a.push(id); setCoupons(a); track('coupon',{item_id:id,cat:catOf(v),fit:fits(v),event:S.event||'none'}); }
  SND.play(isNew?'result':'open');
  const code='PV-'+(S.event||'GUEST').slice(0,4).toUpperCase()+'-'+(1000+[...id].reduce((h,c)=>(h*31+c.charCodeAt(0))%9000,7));
  const ov=document.createElement('div'); ov.className='c-ov';
  const draw=()=>{ const st=getStamps().includes(id), used=getUsed().includes(id);
    ov.innerHTML=`<div class="c-sheet c-coupon" role="dialog" aria-modal="true" aria-labelledby="cpt"><div class="c-shbody">
      <button class="c-ib c-cpclose" id="cpx" aria-label="${L('Close','닫기')}">${I.x}</button>
      <p class="c-eyebrow">VIBE PASS · ${CATL()[catOf(v)]}</p><h2 id="cpt">${esc(vname(id))}</h2>
      <div class="c-cpbox${used?' used':''}"><b>${esc(tx(perkOf(id)))}</b><span class="c-cpcode">${used?L('USED','사용 완료'):code}</span><small>${L('Demo coupon for the hackathon. Not valid at the shop yet.','해커톤 시연용 쿠폰이에요. 아직 매장에서 사용할 수 없어요.')}</small></div>
      <ul class="c-terms"><li>${L('One use per event guest','행사 참가자 1인 1회 사용')}</li><li>${L('Cannot be combined with other discounts','다른 할인과 중복 사용 불가')}</li>${e?`<li>${L('Valid until','사용 기한')} ${dayLabel(e.nextday.date)} · ${esc(tx(e.name))}</li>`:''}<li>${L('Show this screen before paying; staff confirm it','결제 전에 이 화면을 보여 주면 직원이 확인해요')}</li></ul>
      <div class="c-verify"><div class="${st?'on':''}"><b>${st?'✓ ':''}${L('Visit check','방문 인증')}</b><small>${L('Scan the QR at the shop','매장 QR을 찍으면 스탬프')}</small></div><div class="${used?'on':''}"><b>${used?'✓ ':''}${L('Purchase check','구매 인증')}</b><small>${L('Staff confirm the coupon','직원이 쿠폰 사용을 확인')}</small></div></div></div>
      <div class="c-shbtns"><button class="c-btn sub" id="cps"${st?' disabled':''}>${st?'✓ '+L('Stamped','스탬프 받음'):L('Get stamp','방문 스탬프')}</button><button class="c-btn" id="cpu"${used?' disabled':''}>${used?'✓ '+L('Used','사용 완료'):L('Use coupon','쿠폰 사용하기')}</button></div></div>`;
    ov.querySelector('#cpx').onclick=close;
    const stamp=from=>{ const s2=getStamps(); if(!s2.includes(id)){ s2.push(id); setStamps(s2); track('stamp',{item_id:id,from,fit:fits(v),event:S.event||'none'}); } };
    ov.querySelector('#cps').onclick=()=>{ stamp('pass'); SND.play('stamp'); draw(); };
    ov.querySelector('#cpu').onclick=()=>{ if(!confirm(L('Demo: has the staff confirmed? A used coupon cannot be used again.','시연: 직원이 확인했나요? 사용 처리한 쿠폰은 다시 쓸 수 없어요.'))) return;
      const u=getUsed(); if(!u.includes(id)){ u.push(id); setUsed(u); track('coupon_use',{item_id:id,cat:catOf(v),event:S.event||'none'}); } stamp('purchase'); SND.play('stamp'); draw(); }; };
  const close=()=>{ SND.play('back'); ov.remove(); document.body.classList.remove('c-lock'); document.removeEventListener('keydown',key); rerender(); }, key=ev=>{ if(ev.key==='Escape') close(); };
  draw(); ov.onclick=ev=>{ if(ev.target===ov) close(); }; document.addEventListener('keydown',key);
  document.body.appendChild(ov); document.body.classList.add('c-lock'); ov.querySelector('#cpx').focus(); }

// ---------- Passport: 방문 기록 ----------
function renderPassport(){ rerender=renderPassport; const got=getStamps(), ids=S.T?((currentRoute().r||{stops:[]}).stops.map(s=>s.id)):[];
  const free=got.filter(id=>!ids.includes(id)&&V[id]), done=ids.filter(id=>got.includes(id)).length;
  const tile=id=>{ const on=got.includes(id), v=V[id]; return `<div class="c-st${on?' on':''}">${!v.art?`<span class="emo">${v.emoji||'📍'}</span>`:`<span style="background-image:${url(v.art)}"></span>`}<b>${esc(vname(id))}</b>${on?`<small>✓ ${L('Stamped','적립')}</small>`:`<button class="scan" data-id="${id}">${L('Scan QR','QR 찍기')}</button>`}</div>`; };
  app.innerHTML=`<section class="cl has-nav">${topbar(false,'')}
    <div class="c-body">
      <div class="c-intro"><p class="c-eyebrow c-stage">VIBE PASSPORT</p><h1 class="c-h1">${L('My visit log','나의 방문 기록')}</h1></div>
      <div class="c-card c-char"><span class="c-av lg" style="background-image:${url(S.T?typeOf(S.T).art:'c_back_view')}" aria-hidden="true"></span>
        <div><b>${L('Character skins','캐릭터 스킨')} <small>${Math.min(got.length,SKINS.length)}/${SKINS.length}</small></b><p>${SKINS.map((s,i)=>`<em class="${i<got.length?'on':''}" title="${esc(tx(s.n))}">${i<got.length?s.e:'·'}</em>`).join('')}</p></div></div>
      <h2 class="c-h2">${L('Course missions','추천 미션')}${ids.length?`<small>${done}/${ids.length}</small>`:''}</h2>
      ${ids.length?`<div class="c-stamps">${ids.map(tile).join('')}</div>`:`<p class="c-empty">${L('Take the vibe test to get missions.','취향 테스트를 하면 추천 미션이 생겨요.')}</p>`}
      <h2 class="c-h2">${L('Stamps from outside my course','코스 밖에서 모은 스탬프')}${free.length?`<small>${L(`${free.length} place${free.length>1?'s':''}`,`${free.length}곳`)}</small>`:''}</h2>
      <p class="c-lead c-freehint">${free.length?L('Stamps from an earlier course or other Vibe Pass places. They all count toward your rewards.','이전 코스나 다른 Vibe Pass 가맹점에서 받은 스탬프예요. 모두 리워드에 합산돼요.'):L('Not in your course? Scan the QR at any Vibe Pass place and the stamp still counts toward your rewards.','코스에 없는 곳이어도 Vibe Pass 가맹점에서 QR을 찍으면 스탬프가 리워드에 합산돼요.')}</p>
      ${free.length?`<div class="c-stamps">${free.map(tile).join('')}</div>`:''}
      <button class="c-btn sub" data-nav="pass">${L('Browse Vibe Pass places','Vibe Pass 가맹점 보기')}</button>
      <h2 class="c-h2">${L('Stamp rewards','스탬프 리워드')}</h2>
      ${tierList(got.length)}
    </div>${nav('passport')}</section>`;
  app.querySelectorAll('.scan').forEach(b=>b.onclick=()=>{ const a=getStamps(), id=b.dataset.id; if(!a.includes(id)) a.push(id); setStamps(a); SND.play('stamp');
    track('stamp',{item_id:id,from:'passport',in_course:ids.includes(id),fit:V[id]?fits(V[id]):false,event:S.event||'none'}); renderPassport(); }); }

// ---------- 장소 상세 ----------
const IC={clock:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M5 1h6v1h2v2h1v8h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2zm1 2v1H4v8h2v1h4v-1h2V4h-2V3zm1 1h2v4h2v2H7z"/></svg>',
 sun:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M7 0h2v2H7zM7 14h2v2H7zM0 7h2v2H0zM14 7h2v2h-2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z"/></svg>',
 chat:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M2 2h12v9H8l-3 3v-3H2zm1 1v7h3v2l2-2h5V3zm2 3h6v1H5z"/></svg>',
 tip:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M6 1h4v1h1v1h1v5h-1v1h-1v2H6V9H5V8H4V3h1V2h1zm0 11h4v1H6zm1 2h2v1H7z"/></svg>'};
const PHRASE={bar:{ko:'여기 추천 메뉴가 뭐예요?',romanized:'Yeogi chucheon menyuga mwoyeyo?',en:'What do you recommend here?'},cafe:{ko:'여기서 먹고 갈게요',romanized:'Yeogiseo meokgo galgeyo',en:'For here, please'},
  meat:{ko:'2인분 주세요',romanized:'I-inbun juseyo',en:'Two servings, please'},seafood:{ko:'오늘 뭐가 제일 신선해요?',romanized:'Oneul mwoga jeil sinseonhaeyo?',en:"What's freshest today?"},
  familiar:{ko:'이거 하나 주세요',romanized:'Igeo hana juseyo',en:'One of these, please'},sight:{ko:'바다 쪽으로 어떻게 가요?',romanized:'Bada jjogeuro eotteoke gayo?',en:'How do I get to the beach?'}};
function openPlace(id){ const v=V[id], b=v.b||{}, ko=LANG==='ko'; SND.play('open'); track('place_open',{item_id:id});
  const why=v.why?tx(v.why):(ko&&v.ko&&v.ko.why)||b.why, hours=v.hours?tx(v.hours):(ko&&v.ko&&v.ko.hours)||[b.hours,b.closed].filter(Boolean).join(' · ');
  const phrase=b.koreanPhrase||PHRASE[v.kind==='food'?((v.food||[])[0]==='meat'?'meat':(v.food||[]).includes('seafood')?'seafood':'familiar'):v.kind];
  const photo=(b.photos||[])[0], q=encodeURIComponent(v.kq||b.mapQuery||b.nameKo||(v.name&&v.name.ko)||'');
  const kakao=v.kakao?`https://place.map.kakao.com/${v.kakao}`:(b.kakaoUrl||('https://map.kakao.com/?q='+q));
  const rating=v.rating||(b.rating&&String(b.rating).match(/[\d.]+ \(\d+\)/)||[''])[0]||(typeof b.rating==='string'?b.rating:'');
  const row=(ic,label,val)=>val?`<div class="c-irow"><span class="c-iic">${ic}</span><div><small>${label}</small><p>${val}</p></div></div>`:'';
  const rt=String(rating||'').match(/([\d.]+) on Kakao Map \((\d[\d,]*) reviews?\)/); const rateTxt=rt?L(`${rt[1]} · ${rt[2]} reviews`,`${rt[1]}점 · 리뷰 ${rt[2]}개`):rating;
  const KIND={shop:L('Shopping','쇼핑'),exp:L('Experience','체험'),sight:L('Sight','명소'),food:L('Restaurant','식당'),bar:L('Bar','술집'),cafe:L('Café','카페')};
  const ov=document.createElement('div'); ov.className='c-ov';
  ov.innerHTML=`<div class="c-sheet" role="dialog" aria-modal="true" aria-labelledby="mt">
    <div class="c-shimg${photo?'':' art'}" style="background-image:${photo?`url('${photo.src}')`:url(v.art||'ic_wave')}"><button class="c-ib c-close" aria-label="${L('Close','닫기')}">${I.x}</button></div>
    ${photo?`<p class="c-cap">${esc(photo.credit)} · ${esc(photo.license)}</p>`:''}
    <div class="c-shbody">
      <p class="c-eyebrow">${KIND[v.kind]||''}${isPartner(id)?` <em class="c-pt">${L('Partner','제휴')}</em>`:''}</p>
      <h2 id="mt">${esc(vname(id))}</h2><p class="c-alt">${esc(ko?(v.name?v.name.en:b.name):(v.name?v.name.ko:b.nameKo))}</p>
      ${why?`<p class="c-desc">${esc(why)}</p>`:''}
      <div class="c-info">
        ${v.kind!=='sight'?row('🍽',L('What to order','추천 메뉴'),esc(vmenu(id))):''}
        ${row('⭐',L('Kakao Map rating','카카오맵 평점'),esc(rateTxt))}
        ${row('🕒',L('Hours','영업시간'),esc(hours))}
        ${v.area?row('📍',L('Area','위치'),esc(tx(v.area))):''}
        ${isPartner(id)?row('🎟','Vibe Pass',`<b class="c-perk">${esc(tx(perkOf(id)))}</b>`):''}
      </div>
      ${phrase&&!ko?`<div class="c-phrase"><small>${L('Useful Korean','이럴 때 이렇게 말해요')}</small><b>“${esc(phrase.ko)}”</b><span>${esc(phrase.romanized)} · ${esc(phrase.en)}</span></div>`:''}
    </div>
    ${isPartner(id)?`<div class="c-shbtns"><a class="c-btn sub" href="${kakao}" target="_blank" rel="noopener">${L('Kakao Map','카카오맵')}</a><button class="c-btn" id="mcp">${L('Get coupon','쿠폰 받기')}</button></div>`:`<div class="c-shbtns"><a class="c-btn sub" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${L('Naver Map','네이버 지도')}</a><a class="c-btn" href="${kakao}" target="_blank" rel="noopener">${L('Open in Kakao Map','카카오맵에서 보기')}</a></div>`}</div>`;
  const close=()=>{SND.play('back');ov.remove();document.body.classList.remove('c-lock');document.removeEventListener('keydown',key)}, key=ev=>{if(ev.key==='Escape')close()};
  ov.onclick=ev=>{if(ev.target===ov)close()}; ov.querySelector('.c-close').onclick=close; document.addEventListener('keydown',key);
  document.body.appendChild(ov); document.body.classList.add('c-lock'); ov.querySelector('.c-close').focus();
  if(isPartner(id)) ov.querySelector('#mcp').onclick=()=>{ close(); openCoupon(id); }; }

// ---------- QR 코드 (바이트 모드 · 오류정정 L · 버전 1~6, 외부 라이브러리 없이) ----------
const QR=(()=>{ const EC=[0,7,10,15,20,26,18], BLK=[0,1,1,1,1,1,2], CAP=[0,19,34,55,80,108,136], AL=[0,0,18,22,26,30,34];
  const mul=(x,y)=>{ let z=0; for(let i=7;i>=0;i--){ z=(z<<1)^((z>>>7)*0x11D); z^=((y>>>i)&1)*x; } return z&255; };
  const div=n=>{ const r=new Array(n).fill(0); r[n-1]=1; let root=1; for(let i=0;i<n;i++){ for(let j=0;j<n;j++){ r[j]=mul(r[j],root); if(j+1<n) r[j]^=r[j+1]; } root=mul(root,2); } return r; };
  const rem=(data,d)=>{ const r=new Array(d.length).fill(0); for(const b of data){ const f=b^r.shift(); r.push(0); d.forEach((c,i)=>r[i]^=mul(c,f)); } return r; };
  return text=>{ const bytes=[...new TextEncoder().encode(text)]; let v=1; while(v<=6&&bytes.length+2>CAP[v]) v++; if(v>6) return null;
    const bits=[]; const put=(val,n)=>{ for(let i=n-1;i>=0;i--) bits.push((val>>>i)&1); };
    put(4,4); put(bytes.length,8); bytes.forEach(b=>put(b,8)); const capBits=CAP[v]*8; put(0,Math.min(4,capBits-bits.length)); while(bits.length%8) bits.push(0);
    const data=[]; for(let i=0;i<bits.length;i+=8) data.push(parseInt(bits.slice(i,i+8).join(''),2)); for(let p=0;data.length<CAP[v];p++) data.push(p%2?0x11:0xEC);
    const nb=BLK[v], bl=CAP[v]/nb, dv=div(EC[v]), blocks=[]; for(let i=0;i<nb;i++){ const d=data.slice(i*bl,(i+1)*bl); blocks.push([d,rem(d,dv)]); }
    const cw=[]; for(let i=0;i<bl;i++) blocks.forEach(b=>cw.push(b[0][i])); for(let i=0;i<EC[v];i++) blocks.forEach(b=>cw.push(b[1][i]));
    const n=v*4+17, M=[...Array(n)].map(()=>new Array(n).fill(0)), F=[...Array(n)].map(()=>new Array(n).fill(false));
    const set=(x,y,d)=>{ M[y][x]=d?1:0; F[y][x]=true; };
    const finder=(cx,cy)=>{ for(let dy=-4;dy<=4;dy++) for(let dx=-4;dx<=4;dx++){ const x=cx+dx,y=cy+dy; if(x<0||y<0||x>=n||y>=n) continue; const d=Math.max(Math.abs(dx),Math.abs(dy)); set(x,y,d!==2&&d!==4); } };
    for(let i=0;i<n;i++){ set(6,i,i%2===0); set(i,6,i%2===0); }
    finder(3,3); finder(n-4,3); finder(3,n-4);
    if(v>1){ const a=AL[v]; for(const [cx,cy] of [[a,a],[6,a],[a,6]]){ if(cx===6&&cy===6) continue; if(cx===6||cy===6) continue; for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) set(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1); } }
    const fmt=mask=>{ const dd=(1<<3)|mask; let r=dd; for(let i=0;i<10;i++) r=(r<<1)^((r>>>9)*0x537); const b=((dd<<10)|r)^0x5412, g=i=>(b>>>i)&1;
      for(let i=0;i<=5;i++) set(8,i,g(i)); set(8,7,g(6)); set(8,8,g(7)); set(7,8,g(8)); for(let i=9;i<15;i++) set(14-i,8,g(i));
      for(let i=0;i<8;i++) set(n-1-i,8,g(i)); for(let i=8;i<15;i++) set(8,n-15+i,g(i)); set(8,n-8,1); };
    fmt(0);
    let k=0; const all=cw.flatMap(c=>[7,6,5,4,3,2,1,0].map(i=>(c>>>i)&1));
    for(let right=n-1;right>=1;right-=2){ if(right===6) right=5; for(let vert=0;vert<n;vert++) for(let j=0;j<2;j++){ const x=right-j, up=((right+1)&2)===0, y=up?n-1-vert:vert;
      if(!F[y][x]){ M[y][x]=k<all.length?all[k]:0; k++; } } }
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(!F[y][x]&&(x+y)%2===0) M[y][x]^=1;
    return M; }; })();
const qrSvg=(text,px=4)=>{ const M=QR(text); if(!M) return ''; const n=M.length, q=4, s=n+q*2; let d='';
  M.forEach((row,y)=>row.forEach((c,x)=>{ if(c) d+=`M${x+q} ${y+q}h1v1h-1z`; }));
  return `<svg class="c-qr" viewBox="0 0 ${s} ${s}" width="${s*px}" height="${s*px}" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#1c2340"/></svg>`; };

// ---------- 주최자용 대시보드 (B2B 시연, 수치는 모두 가상) ----------
const BASE_URL='https://pohangvibe.github.io/mice/';
const DEMO={hackathon:{guests:500,test:380,course:342,visitors:214,visits:620,coupons:184,spend:4600000,nextday:82,eve:296,cat:{cafe:58,food:76,shop:22,exp:28},types:[17,19,13,18,20,13],top:['f-mukdori','n-italybrew','r-photoism','n-heyan','r-yacht']},
  conference:{guests:1200,test:840,course:770,visitors:452,visits:1310,coupons:395,spend:9800000,nextday:236,eve:604,cat:{cafe:131,food:164,shop:47,exp:53},types:[15,18,21,16,17,13],top:['f-mukdori','n-hewa','n-frank','r-thanks','f-hwanyeo']}};
let admEv='hackathon';
function renderAdmin(){ rerender=renderAdmin; const e=EVENTS[admEv], D=DEMO[admEv], ko=LANG==='ko', num=x=>x.toLocaleString(ko?'ko-KR':'en-US');
  const pct=x=>Math.round(x*100)+'%', man=ko?`${Math.round(D.spend/10000).toLocaleString('ko-KR')}만원`:`₩${(D.spend/1e6).toFixed(1)}M`;
  const kpi=[[L('Event guests','행사 참가자'),num(D.guests)+L('','명')],[L('Vibe test rate','취향 테스트 참여율'),pct(D.test/D.guests)],[L('Local visit check-ins','지역 방문 인증'),num(D.visits)+L('','건')],
    [L('Coupons used','쿠폰 사용'),num(D.coupons)+L('','건')],[L('Linked local spending','확인된 연계 소비액'),man],[L('Stayed the next day','다음 날 관광 선택'),num(D.nextday)+L('','명')]];
  const funnel=[[L('Opened the event QR','행사 QR 접속'),D.guests],[L('Finished the vibe test','취향 테스트 완료'),D.test],[L('Made a course','코스 생성'),D.course],[L('Checked in at a place','방문 인증'),D.visitors],[L('Used a coupon','쿠폰 사용'),D.coupons]];
  const CL=CATL(), mxC=Math.max(...Object.values(D.cat)), drafts=(()=>{ try{ return JSON.parse(localStorage.getItem('pvm-drafts')||'[]'); }catch(x){ return []; } })();
  const url=BASE_URL+'?event='+admEv;
  app.innerHTML=`<section class="cl c-adm">${topbar(true,L('Dashboard','대시보드'))}
    <div class="c-body">
      <div class="c-admhero"><p class="c-px">POHANG VIBE BUSINESS</p><h1>${L('MICE tourism results','MICE 관광 성과 분석')}</h1>
        <div class="c-chips c-admev">${Object.keys(DEMO).map(k=>`<button class="${k===admEv?'on':''}" data-ev="${k}">${esc(tx(EVENTS[k].name))}</button>`).join('')}</div>
        <p class="c-demo">${L('All numbers are made-up demo data for the dashboard prototype.','모든 수치는 관리자 페이지 시연을 위한 가상 데이터예요.')}</p></div>
      <div class="c-kpis">${kpi.map(([k,v])=>`<div class="c-card"><small>${k}</small><b>${v}</b></div>`).join('')}</div>
      <h2 class="c-h2">${L('Guest journey','참가자 이용 흐름')}</h2>
      <div class="c-card c-funnel">${funnel.map(([k,v])=>`<div><span>${k}</span><i><b style="width:${v/D.guests*100}%"></b></i><em>${num(v)}</em></div>`).join('')}
        <p>${L(`Evening ${num(D.eve)} · next day ${num(D.nextday)} guests chose a course`,`당일 저녁 ${num(D.eve)}명 · 다음 날 ${num(D.nextday)}명이 코스를 선택했어요`)}</p></div>
      <h2 class="c-h2">${L('Coupon use by category','상권별 쿠폰 사용 현황')}</h2>
      <div class="c-card c-bars">${Object.entries(D.cat).map(([k,v])=>`<div><i><b style="height:${v/mxC*100}%"><em>${v}</em></b></i><span>${CL[k]}</span></div>`).join('')}</div>
      <h2 class="c-h2">${L('Guest travel types','참가자 여행 유형')}</h2>
      <div class="c-card c-scores">${TYPE6.map((t,i)=>`<div class="c-sc"><span>${t.emoji} ${esc(ko?t.name.ko:t.name.en)}</span><i><b style="width:${D.types[i]/25*100}%"></b></i><em>${D.types[i]}%</em></div>`).join('')}</div>
      <h2 class="c-h2">${L('Top partner places','인기 제휴 매장')}</h2>
      <ol class="c-card c-rank">${D.top.map((id,i)=>`<li><b>${i+1}</b><span>${esc(vname(id))}<small>${CL[catOf(V[id])]}</small></span><em>${num(Math.round(D.coupons*[.16,.12,.1,.08,.07][i]))}${L(' uses','건')}</em></li>`).join('')}</ol>
      <h2 class="c-h2">${L('Event QR','행사 전용 QR')}</h2>
      <div class="c-card c-qrbox">${qrSvg(url,3)}<div><b>${esc(tx(e.name))}</b><small>${esc(tx(e.sched))}</small><code>${esc(url)}</code><p>${L('Guests who scan this get the event schedule, venue and hotel filled in automatically.','참가자가 찍으면 행사 일정·행사장·숙소가 자동으로 입력돼요.')}</p><button class="c-mini sub" id="cpu">${L('Copy link','링크 복사')}</button></div></div>
      <h2 class="c-h2">${L('Register a new event','새 행사 등록')}</h2>
      <form class="c-card c-form c-admform" id="nf">
        <label>${L('Event name','행사명')}<input id="nfn" required maxlength="40" placeholder="${L('e.g. Pohang Battery Forum','예: 포항 배터리 포럼')}"></label>
        <label>${L('Last day and end time','마지막 날 · 종료 시각')}<input id="nfd" type="datetime-local" required></label>
        <label>${L('Venue','행사장')}<select id="nfv">${['stay','poscointl','lahan'].filter(k=>PTS[k]).map(k=>`<option value="${k}">${esc(tx(PTS[k].name||{en:k,ko:k}))}</option>`).join('')}</select></label>
        <button class="c-btn" type="submit">${L('Request event QR','행사 QR 발급 요청')}</button>
        <p class="c-note">${L('Demo: requests are saved on this device only. In service, the QR is issued once the operations team approves.','시연용: 이 기기에만 저장돼요. 실제 서비스에서는 운영팀 승인 후 전용 QR이 발급돼요.')}</p></form>
      ${drafts.length?`<ul class="c-card c-list">${drafts.map(d=>`<li><b>${esc(d.n)}</b><span>${esc(d.d.replace('T',' '))}</span><em>${L('Under review','검토 중')}</em></li>`).join('')}</ul>`:''}
    </div></section>`;
  $('cbk').onclick=()=>{ SND.play('back'); history.replaceState(null,'',location.pathname+location.search.replace(/[?&]view=admin/,'').replace(/^&/,'?')); S.T?renderHome():renderStart(); };
  app.querySelectorAll('[data-ev]').forEach(b=>b.onclick=()=>{ admEv=b.dataset.ev; SND.play('click'); renderAdmin(); });
  $('cpu').onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText(url).then(()=>{ $('cpu').textContent='✓ '+L('Copied','복사됨'); }); };
  $('nf').onsubmit=ev=>{ ev.preventDefault(); const n=$('nfn').value.trim(), d=$('nfd').value; if(!n||!d) return; drafts.unshift({n,d,v:$('nfv').value}); try{ localStorage.setItem('pvm-drafts',JSON.stringify(drafts.slice(0,5))); }catch(x){} SND.play('result'); track('admin_event_request',{}); renderAdmin(); };
  window.scrollTo({top:0}); }
const openAdmin=()=>{ SND.play('click'); track('admin_open',{}); try{ history.replaceState(null,'',location.pathname+(location.search.includes('view=admin')?location.search:(location.search?location.search+'&':'?')+'view=admin')); }catch(x){} renderAdmin(); };

// ---------- 시작 ----------
const s0=dec(location.hash); let s1=null; if(!s0){ try{ s1=dec(localStorage.getItem('pvm-last')||''); }catch(e){} }
if(/[?&]view=admin/.test(location.search)) renderAdmin(); else if(s0){ Object.assign(S,s0); renderCourse(true); } else if(s1){ Object.assign(S,s1); renderHome(); } else renderStart();
window.__pvm={plan,S,V,VENUES,EVENTS,PTS,presets,leg,vscore,QS,calcType,TYPE6,typeBonus,pointsOf,currentRoute,QR,qrSvg,isPartner};
})();
