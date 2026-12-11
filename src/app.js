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
const PARTNER=new Set(['n-kkotdwaeji','n-heojeongwoo','f-yeonggwang','n-hewa','n-italybrew','n-minam','f-obremen','n-frank','f-simin','f-hwanyeo']);
const PERK={food:{en:'10% off for event guests',ko:'행사 참가자 10% 할인'},bar:{en:'First drink 1+1 for event guests',ko:'행사 참가자 첫 잔 1+1'},cafe:{en:'Free size-up for event guests',ko:'행사 참가자 사이즈 업 무료'}};
const KONAME={yeongildae:'영일대해수욕장',jukdo:'죽도시장'};
// Vibe Pass 전용 제휴 업체 (쇼핑·체험)
const EXTRA=[
 K('x-pado',{kind:'shop',fict:true,emoji:'🛍',stay:25,mood:'calm',zone:'Y',lat:36.0581,lng:129.3787,v:[2,0,2,1],win:()=>[[660,1260]],area:{en:'Yeongildae',ko:'영일대'},
   name:{en:'Pado Shop',ko:'파도상점'},menu:{en:'Local goods and postcards',ko:'포항 굿즈와 엽서'},hours:{en:'11:00–21:00',ko:'11:00–21:00'},
   why:{en:'A small shop of Pohang-made goods, postcards and sea-themed gifts near Yeongildae Beach.',ko:'영일대 근처의 작은 가게로, 포항에서 만든 굿즈와 엽서, 바다 소품을 팝니다.'},
   perk:{en:'10% off + a free pixel postcard',ko:'굿즈 10% 할인 + 픽셀 엽서 증정'}}),
 K('x-gull',{kind:'shop',fict:true,emoji:'🎁',stay:25,mood:'lively',zone:'D',lat:36.0371,lng:129.3662,v:[0,3,1,0],win:()=>[[540,1200]],area:{en:'Jukdo Market',ko:'죽도시장'},
   name:{en:'Gull Gift Shop',ko:'갈매기 선물가게'},menu:{en:'Dried seafood gift sets',ko:'건어물·과메기 선물 세트'},hours:{en:'09:00–20:00',ko:'09:00–20:00'},
   why:{en:'Gift sets of Pohang dried seafood and gwamegi next to Jukdo Market, packed for travel.',ko:'죽도시장 옆에서 포항 건어물과 과메기를 여행용 선물 세트로 포장해 줍니다.'},
   perk:{en:'5% off gift sets + free packing',ko:'선물 세트 5% 할인 + 무료 포장'}}),
 K('x-pixel',{kind:'exp',fict:true,emoji:'🎨',stay:45,mood:'calm',zone:'Y',lat:36.0604,lng:129.3772,v:[1,0,3,1],win:()=>[[600,1140]],area:{en:'Yeongildae',ko:'영일대'},
   name:{en:'Pixel Postcard Studio',ko:'픽셀 엽서 공방'},menu:{en:'Make your own Pohang pixel postcard',ko:'나만의 포항 픽셀 엽서 만들기'},hours:{en:'10:00–19:00',ko:'10:00–19:00'},
   why:{en:'Draw a pixel-art postcard of Pohang in 40 minutes and send it home.',ko:'40분 동안 포항 풍경을 픽셀 아트 엽서로 그려 집으로 부칠 수 있어요.'},
   perk:{en:'15% off the class',ko:'체험비 15% 할인'}}),
 K('x-taste',{kind:'exp',fict:true,emoji:'🐟',stay:45,mood:'lively',zone:'D',group:true,lat:36.0352,lng:129.3681,v:[0,3,2,0],win:()=>[[660,1200]],area:{en:'Jukdo Market',ko:'죽도시장'},
   name:{en:'Pohang Taste Class',ko:'포항 맛 클래스'},menu:{en:'Gwamegi and mulhoe tasting',ko:'과메기·물회 맛보기'},hours:{en:'11:00–20:00',ko:'11:00–20:00'},
   why:{en:'A short class on gwamegi and mulhoe, Pohang’s winter and summer dishes, with tasting.',ko:'포항의 겨울 음식 과메기와 여름 음식 물회를 짧게 배우고 맛보는 클래스예요.'},
   perk:{en:'15% off the class',ko:'체험비 15% 할인'}}),
 K('x-stretch',{kind:'exp',fict:true,emoji:'🧘',stay:50,mood:'calm',zone:'Y',ocean:true,lat:36.0632,lng:129.3826,v:[3,0,0,3],win:()=>[[540,1080]],area:{en:'Yeongildae',ko:'영일대'},
   name:{en:'Seaview Stretch Studio',ko:'바다뷰 스트레칭 스튜디오'},menu:{en:'50-min stretch class',ko:'50분 스트레칭 클래스'},hours:{en:'09:00–18:00',ko:'09:00–18:00'},
   why:{en:'An indoor stretch class looking over Yeongil Bay, good after long sessions.',ko:'영일만이 보이는 실내 스튜디오에서 오래 앉아 있던 몸을 풀어 줍니다.'},
   perk:{en:'First class 20% off',ko:'첫 수업 20% 할인'}})];
for(const v of EXTRA){ VENUES.push(v); V[v.id]=v; }
const isPartner=id=>PARTNER.has(id)||!!(V[id]&&V[id].perk);
const perkOf=id=>V[id].perk||PERK[V[id].kind];
const PASS_IDS=[...PARTNER,...EXTRA.map(v=>v.id)].filter(id=>V[id]);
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
function vscore(v,T,mode,arr,d){ let s=0; const eve=mode==='eve';
  if(v.kind==='sight'){ s=(v.v[T.vibe]||0)*12+(v.v.some(x=>x>0)?2:0); if(v.mood===T.mood) s+=4; if(eve&&v.night&&arr>=SUNSET[d.month]) s+=5; }
  else if(v.kind==='food'){ s=8; const f=v.food||[];
    if(f.includes(T.food)) s+=14; if(T.food==='light'&&(f.includes('familiar')||v.mood==='calm')) s+=8;
    if(T.vibe===1&&(f.includes('seafood')||f.includes('market'))) s+=4;
    if(T.company!=='solo'&&v.group) s+=5; if(T.drink&&v.drink&&eve) s+=3; if(v.mood===T.mood) s+=3; }
  else if(v.kind==='bar'){ s=12; if(v.mood===T.mood) s+=12; if(T.company!=='solo'&&v.group) s+=6; if(T.company==='solo'&&v.mood==='calm') s+=4; }
  else if(v.kind==='shop'||v.kind==='exp'){ s=(v.v[T.vibe]||0)*6+(v.mood===T.mood?3:0)+(T.company!=='solo'&&v.group?3:0); }
  else { s=6+(T.food==='light'?10:0)+(!T.drink&&eve?8:0)+(v.ocean&&T.vibe===0?4:0)+(v.mood===T.mood?3:0); }
  if(isPartner(v.id)) s+=2; // 취향 점수가 비슷할 때만 순서가 바뀌는 정도
  return s; }
const stayOf=(v,o)=>{ const ext=o.T&&o.T.mood==='calm'&&o.mode!=='eve', k=v.kind; // 느긋하게 고른 다음 날 코스는 더 오래 머문다
  return k==='sight'?v.stay+(ext?20:0):k==='food'?60:k==='bar'?75:k==='cafe'?(ext?50:35):(v.stay||30); };
function plan(o){ // o:{mode:'eve'|'day', date, start, end, from, until, travel, T}
  const d=dayInfo(o.date), T=o.T, eve=o.mode==='eve', tEnd=o.until-(eve?10:20), hours=(o.until-o.from)/60;
  const ok=v=>!(v.closed&&v.closed(d));
  const dist=v=>Math.min(hv(ptOf(o.start),v),hv(ptOf(o.end),v));
  const pre=(list,n)=>list.filter(ok).map(v=>({v,s:vscore(v,T,o.mode,eve?1200:720,d)-dist(v)*(eve?3:0.8)})).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.v);
  const dinnerToo=!eve&&o.until>=1170; // 다음 날이라도 저녁까지 머무르면 저녁 식사도 넣는다
  let items;
  if(eve) items=[...pre(VENUES.filter(v=>v.kind==='sight'&&!v.day),6),...pre(VENUES.filter(v=>v.kind==='food'&&!v.day&&/D/.test(v.meal)),6),
    ...(T.drink?pre(VENUES.filter(v=>v.kind==='bar'),4):pre(VENUES.filter(v=>v.kind==='cafe'&&!v.day),4))];
  else { items=[...pre(VENUES.filter(v=>v.kind==='sight'),7),...pre(VENUES.filter(v=>v.kind==='food'&&/L/.test(v.meal)),4),...pre(VENUES.filter(v=>v.kind==='cafe'),3)];
    if(dinnerToo) for(const v of pre(VENUES.filter(v=>v.kind==='food'&&/D/.test(v.meal)&&!v.day),3)) if(!items.includes(v)) items.push(v); }
  const slow=T.mood==='calm'; // STAGE 03: 한두 곳에서 느긋하게 ↔ 여러 곳을 알차게
  const base=eve?(hours<=3?1:hours<=4.5?2:3):(hours<=3.5?2:hours<=5?3:4);
  const maxS=eve?base:Math.max(1,base-(slow?1:0)+(!slow&&hours>5.5?1:0)); // 저녁은 시간이 짧아 명소 수는 그대로, 다음 날만 속도에 따라 조절
  const wantX=eve?(T.drink?40:15):(T.food==='light'||!T.drink?10:0); // 술/카페 취향인데 빠지면 감점
  const needMeal=eve?o.from<=1230:(o.from<=780&&o.until>=840);
  let best=null;
  // meal: 1=점심(다음 날) 또는 저녁(오늘 저녁), 2=다음 날 저녁
  // 가지치기용 상한: 남은 칸을 가장 높은 점수로 채워도 지금 최고 코스를 못 넘으면 더 보지 않는다
  const top=k=>Math.max(0,...items.filter(v=>v.kind===k||(k==='x'&&(v.kind==='bar'||v.kind==='cafe'))).map(v=>vscore(v,T,o.mode,1440,d)));
  const mxS=top('sight')+4, mxF=top('food'), mxX=top('x'), nMeals=dinnerToo?2:1;
  const dfs=(prev,t,used,stops,sc,trav,wait,nS,meal,hasX)=>{
    const hasF=!!(meal&1);
    if(best&&sc+nS*4-trav*0.7+(maxS-nS)*mxS+(nMeals-((meal&1)+(meal>>1&1)))*mxF+(hasX?0:mxX)<best.score) return;
    if(stops.length){ const back=leg(prev,o.end,o.travel), end=t+back.min;
      if(end<=tEnd){ const tot=sc+nS*4-(trav+back.min)*0.7-wait*0.3-Math.max(0,tEnd-end-(slow?90:45))*(eve?0.1:0.3)-(needMeal&&!hasF?80:0)-(dinnerToo&&!(meal&2)?40:0)-(hasX?0:wantX);
        if(!best||tot>best.score) best={stops:stops.slice(),back,end,score:tot}; } }
    for(const v of items){ if(used.has(v.id)) continue; const k=v.kind, x=k==='bar'||k==='cafe';
      if(k==='sight'&&nS>=maxS) continue; if(x&&hasX) continue; if(x&&needMeal&&!hasF) continue;
      const m=leg(prev,v.id,o.travel); let arr=t+m.min, w=0, bit=0;
      if(k==='food'){ if(eve){ if(hasF||arr>1290) continue; bit=1; }
        else if(arr>=660&&arr<=840&&!hasF&&/L/.test(v.meal)) bit=1;           // 다음 날 점심: 11:00~14:00 도착
        else if(dinnerToo&&arr>=1050&&!(meal&2)&&/D/.test(v.meal)) bit=2;      // 다음 날 저녁: 17:30 이후
        else continue; }
      let fit=false; for(const [a,b] of v.win(d)){ if(arr<a&&a-arr<=20){ w=a-arr; arr=a; fit=true; break; } if(arr>=a&&arr<=b){ fit=true; break; } } if(!fit) continue;
      const lv=arr+stayOf(v,o);
      if(lv+leg(v.id,o.end,o.travel).min>tEnd) continue;
      used.add(v.id); stops.push({id:v.id,arr,lv,leg:m,dinner:bit===2});
      dfs(v.id,lv,used,stops,sc+vscore(v,T,o.mode,arr,d),trav+m.min,wait+w,nS+(k==='sight'?1:0),meal|bit,hasX||x);
      stops.pop(); used.delete(v.id); } };
  dfs(o.start,o.from,new Set(),[],0,0,0,0,0,false);
  return best; }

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
const VIBES=['coastal','taste','kculture','nature'];
let S={event:EVENT_ID,T:null,custom:null,mode:null,date:null,start:null,end:null,from:null,until:null,travel:'taxi'};
function presets(mode){ const e=EVENTS[S.event];
  if(mode==='eve'){ const p=e?e.evening:{date:isoOf(new Date()),from:1080,until:1320}; return {date:p.date,start:e?e.venue:'stay',end:e?e.hotel:'stay',from:p.from,until:p.until}; }
  const p=e?e.nextday:{date:addDays(isoOf(new Date()),1),from:660,until:1020,start:'stay'}; return {date:p.date,start:p.start,end:'station',from:p.from,until:p.until}; }
const encT=T=>`${T.vibe}${T.mood[0]}${T.company[0]}${T.drink?1:0}${{seafood:'s',meat:'m',market:'k',light:'l'}[T.food]}`;
const decT=s=>{ const m=(s||'').match(/^([0-3])([cl])([sgmt])([01])([smkl])$/); if(!m) return null;
  return {vibe:+m[1],mood:m[2]==='c'?'calm':'lively',company:{s:'solo',m:'met',t:'team',g:'team'}[m[3]],drink:m[4]==='1',food:{s:'seafood',m:'meat',k:'market',l:'light'}[m[5]]}; };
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
  ['💬',{en:'Answer 4 questions',ko:'질문 4개에 답하기'},{en:'What you like, who you are with, what to eat',ko:'좋아하는 것, 동행, 먹고 싶은 음식'}],
  ['🗺',{en:'Get your course',ko:'코스 받기'},{en:'Stops, travel times and costs, all in one',ko:'장소·이동 시간·비용을 한 번에'}],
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
      <p class="c-lead">${L('Tonight or the day after, we plan a course that fits your free time.','오늘 저녁이든 다음 날이든, 남는 시간에 딱 맞는 코스를 짜 드려요.')}</p>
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
const QS=[
  {key:'vibe',scene:'bg_ocean',text:{en:'The event is over! How do you want to spend your time in Pohang?',ko:'행사 일정을 모두 마쳤다! 포항에서 어떤 시간을 보내고 싶어?'},opts:[
    {v:0,e:'🌊',t:{en:'Recharge by the sea',ko:'바다를 바라보며 재충전'},s:{en:'Beaches, coastal walks, sea views.',ko:'해변 산책, 바다가 보이는 곳'}},
    {v:1,e:'🦀',t:{en:'Food you only get in Pohang',ko:'포항에서만 맛볼 수 있는 음식'},s:{en:'Mulhoe, snow crab, the fish market.',ko:'물회, 대게, 죽도시장'}},
    {v:2,e:'🏭',t:{en:'Pohang’s science, industry and history',ko:'포항의 과학·산업·역사 이야기'},s:{en:'The steel city, Space Walk, old streets.',ko:'철강 도시, 스페이스워크, 옛 거리'}},
    {v:3,e:'🌿',t:{en:'A quiet walk in nature',ko:'자연 속에서 조용히 산책'},s:{en:'Forest paths and calm places.',ko:'숲길과 한적한 곳'}}]},
  {key:'company',scene:'bg_start',text:{en:'Who are you going with?',ko:'누구와 함께야?'},opts:[
    {v:'solo',e:'🎧',t:{en:'Just me',ko:'혼자, 나만의 시간'},s:{en:'Easy places to enjoy alone.',ko:'혼자서도 편한 곳'}},
    {v:'met',e:'🤝',t:{en:'People I met at the event',ko:'행사에서 만난 사람들과'},s:{en:'Places that make it easy to talk.',ko:'이야기 나누기 좋은 곳'}},
    {v:'team',e:'👥',t:{en:'My team or colleagues',ko:'함께 온 팀·동료와'},s:{en:'Places that work for a group.',ko:'여럿이 가기 좋은 곳'}}]},
  {key:'mood',scene:'bg_coast',text:{en:'Free time! How do you want to use it?',ko:'자유시간이 생겼다! 어떻게 보낼까?'},opts:[
    {v:'calm',e:'🍃',t:{en:'Slowly, at one or two places',ko:'한두 곳에서 느긋하게'},s:{en:'Fewer stops, more time at each.',ko:'적게 가고, 오래 머물기'}},
    {v:'lively',e:'⚡',t:{en:'See as much as I can',ko:'여러 명소를 알차게'},s:{en:'More stops, lively places.',ko:'더 많이, 더 활기차게'}}]},
  {key:'food',scene:'bg_market',text:{eve:{en:'Dinner after the event. What sounds good?',ko:'행사 끝나고 첫 저녁, 뭘 먹을까?'},day:{en:'Lunch in Pohang. What sounds good?',ko:'포항에서의 점심, 뭘 먹을까?'}},opts:[
    {v:'seafood',e:'🐟',t:{en:'Fresh seafood',ko:'싱싱한 해산물'},s:{en:'Mulhoe, snow crab, sashimi.',ko:'물회, 대게, 회'}},
    {v:'meat',e:'🥩',t:{en:'Korean BBQ',ko:'고기 구이'},s:{en:'Grilled pork, ribs and more.',ko:'삼겹살, 갈비 등'}},
    {v:'market',e:'🍢',t:{en:'Where locals eat',ko:'현지인이 가는 시장 맛집'},s:{en:'Market restaurants.',ko:'시장 골목 식당'}},
    {v:'light',e:'🥗',t:{en:'Something light',ko:'가볍게 먹고 카페로'},s:{en:'A simple meal and a café.',ko:'간단한 식사와 카페'}}]},
  {key:'drink',eveOnly:true,scene:'bg_coast',text:{en:'An after-party drink?',ko:'네트워킹 뒤풀이, 한잔할까?'},opts:[
    {v:true,e:'🍻',t:{en:'Yes, let’s have a drink',ko:'좋아, 한잔하자'},s:{en:'Pubs, pojangmacha, cocktail bars.',ko:'호프, 포차, 칵테일바'}},
    {v:false,e:'☕',t:{en:'Café and dessert instead',ko:'술 대신 카페와 디저트'},s:{en:'A calm place to talk.',ko:'차분하게 이야기하기'}}]}
];
let ans={};
const qList=()=>QS.filter(q=>!q.eveOnly||S.mode==='eve');
const qText=q=>tx(q.text[S.mode]||q.text);
function renderQ(i){ rerender=()=>renderQ(i); const QL=qList(), q=QL[i], n=QL.length;
  app.innerHTML=`<section class="cl">${topbar(true,'')}
    <div class="c-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i+1}"><i style="width:${(i+1)/n*100}%"></i></div>
    <div class="c-body">
      <div class="c-intro"><p class="c-eyebrow c-stage">STAGE ${String(i+1).padStart(2,'0')} <span>/ ${String(n).padStart(2,'0')}</span></p>
      <h1 class="c-h1">${esc(qText(q)).replace(/\n/g,' ')}</h1></div>
      <div class="c-scene" style="background-image:${url(q.scene)}" aria-hidden="true"></div>
      <div class="c-opts" role="radiogroup">${q.opts.map((o,k)=>{ const on=ans[q.key]===o.v; return `<button class="c-opt${on?' on':''}" role="radio" aria-checked="${on}" data-k="${k}"><span class="c-tile">${o.e}</span><span class="c-rt"><b>${esc(tx(o.t))}</b><small>${esc(tx(o.s))}</small></span><span class="c-radio">${I.check}</span></button>`;}).join('')}</div>
    </div></section>`;
  $('cbk').onclick=()=>{SND.play('back'); i?renderQ(i-1):renderSetup(false);};
  let busy=false;
  app.querySelectorAll('.c-opt').forEach(b=>b.onclick=()=>{ if(busy) return; busy=true; ans[q.key]=q.opts[+b.dataset.k].v; SND.play('pick');
    app.querySelectorAll('.c-opt').forEach(x=>{x.classList.toggle('on',x===b); x.setAttribute('aria-checked',String(x===b));});
    track('quiz_answer',{q:q.key,a:String(ans[q.key])});
    setTimeout(()=>{ if(i+1<n) renderQ(i+1); else { S.T={drink:false,...ans}; if(S.mode!=='eve') S.T.drink=false; SND.play('result'); renderCourse(true); } }, matchMedia('(prefers-reduced-motion: reduce)').matches?0:260); });
  window.scrollTo({top:0}); }
const TYPEART={coastal:'c_coastal_dreamer',nature:'c_sunrise_chaser',taste:'c_local_taste_hunter',kculture:'c_k_culture_explorer'};
const TYPEKO={coastal:{name:'바다 몽상가',tag:'바다와 탁 트인 풍경, 느긋한 산책을 좋아해요.'},taste:{name:'로컬 미식가',tag:'무엇을 먹을지가 여행의 중심이에요.'},kculture:{name:'K-컬처 탐험가',tag:'화면에서 본 한국과 그 뒤의 이야기를 찾아요.'},nature:{name:'자연 탐험가',tag:'맑은 공기와 숲길, 조용한 풍경에서 쉬어요.'}};
const typeOf=T=>TYPES.find(t=>t.id===VIBES[T.vibe]);
const tname=t=>LANG==='ko'?TYPEKO[t.id].name:t.name.toUpperCase();
const chipsOf=T=>[T.mood==='calm'?L('Slow','느긋하게'):L('Packed','알차게'),{solo:L('Solo','혼자'),met:L('New friends','새인연과'),team:L('With my team','동료와')}[T.company],...(S.mode==='eve'?[T.drink?L('A drink','술 한잔'):L('No drinks','술 없이')]:[]),
  {seafood:L('Seafood','해산물'),meat:L('BBQ','고기'),market:L('Market food','시장 음식'),light:L('Simple meal','가볍게')}[T.food]];
// 맞춤 유형: 관심사 × 일행·속도
const MTYPE=[{en:'Wave Recharger',ko:'파도 충전러'},{en:'Local Taste Hunter',ko:'로컬 미식 헌터'},{en:'Insight Explorer',ko:'인사이트 탐험가'},{en:'Forest Healer',ko:'숲길 힐러'}];
const MMOD={solo:{calm:{en:'Slow & solo',ko:'혼자 느긋한'},lively:{en:'Solo & busy',ko:'혼자서도 알찬'}},met:{calm:{en:'Cozy with new friends',ko:'새 인연과 오붓한'},lively:{en:'Out with new friends',ko:'새 인연과 신나는'}},team:{calm:{en:'Easygoing team',ko:'동료와 느긋한'},lively:{en:'Full-day team',ko:'동료와 알찬'}}};
const jo=(w,a,b)=>{ const c=String(w).trim().charCodeAt(String(w).trim().length-1); return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b; }; // 받침에 따라 을/를
const mtitle=T=>LANG==='ko'?`${tx(MMOD[T.company][T.mood])} ${tx(MTYPE[T.vibe])}`:`${tx(MTYPE[T.vibe])} · ${tx(MMOD[T.company][T.mood])}`;
const VIBEWHY=[{en:'sea view to recharge',ko:'바다 보며 재충전'},{en:'Pohang food',ko:'포항 대표 맛'},{en:'science, industry & history',ko:'과학·산업·역사'},{en:'quiet nature',ko:'조용한 자연'}];
const FOODW={seafood:{en:'seafood',ko:'해산물'},meat:{en:'Korean BBQ',ko:'고기 구이'},market:{en:'market food',ko:'시장 맛집'},light:{en:'something light',ko:'가벼운 식사'}};
function pointsOf(r){ if(!r) return []; const T=S.T, eve=S.mode==='eve', st=r.stops.map(s=>({...s,v:V[s.id]}));
  const sights=st.filter(x=>x.v.kind==='sight'), fit=sights.filter(x=>(x.v.v[T.vibe]||0)>=2||(T.vibe===0&&x.v.ocean));
  const menu=x=>vmenu(x.id).replace(/\s*\(.*?\)/g,'');
  const food=st.find(x=>x.v.kind==='food'), bar=st.find(x=>x.v.kind==='bar'), cafe=st.find(x=>x.v.kind==='cafe');
  const nm=x=>esc(vname(x.id)), list=a=>a.map(nm).join(', ');
  const out=[];
  const VL=[[L('You wanted to recharge by the sea','바다를 보며 재충전하고 싶다고 해서'),L('sea-view places','바다가 보이는 곳')],[L('You came for Pohang’s food','포항에서만 맛볼 음식을 원해서'),L('food-focused stops','맛집 중심 장소')],[L('You wanted Pohang’s science, industry and history','포항의 과학·산업·역사를 보고 싶다고 해서'),L('places with Pohang’s story','포항의 이야기가 담긴 곳')],[L('You wanted a quiet walk','조용히 걷고 싶다고 해서'),L('calm nature spots','한적한 자연 속 장소')]][T.vibe];
  if(fit.length) out.push(['🎯',L(`${VL[0]}, so we added ${fit.length} ${VL[1]}: ${list(fit)}.`,`${VL[0]} ${VL[1]} ${fit.length}곳을 넣었어요: ${list(fit)}.`)]);
  else if(T.vibe!==1&&eve) out.push(['🎯',L('Most of these places close early in the evening. The day-after course has more of them.','이런 곳은 저녁에 일찍 문을 닫는 곳이 많아요. 다음 날 코스에서 더 많이 만날 수 있어요.')]);
  if(!fit.length&&T.vibe===1&&food) out.push(['🎯',L(`${VL[0]}, so the course is built around ${nm(food)}.`,`${VL[0]} ${nm(food)}${jo(vname(food.id),'을','를')} 중심으로 짰어요.`)]);
  const CO={solo:L('Easy to enjoy alone','혼자서도 편하게 즐길 수 있는 곳'),met:L('Easy to talk with people you just met','처음 만난 사람들과도 이야기 나누기 좋은 곳'),team:L('Room for the whole group','여럿이 함께 가기 좋은 곳')}[T.company];
  const PA=T.mood==='calm'?L(`only ${sights.length} sight${sights.length===1?'':'s'} so you can linger`,`명소는 ${sights.length}곳만 넣고 한 곳에 오래 머물도록 여유 있게 짰어요`):L(`${sights.length} sights packed into your free time`,`명소 ${sights.length}곳을 자유시간 안에 알차게 넣었어요`);
  out.push([T.company==='solo'?'🎧':T.company==='met'?'🤝':'👥',L(`${CO}: ${PA}.`,`${CO} 위주로, ${PA}.`)]);
  const ate=food&&(V[food.id].food||[]).includes(T.food);
  if(food&&!ate) out.push(['🍽',L(`No ${tx(FOODW[T.food])} place fits this time and route, so ${eve?'dinner':'lunch'} is at ${nm(food)} (${esc(menu(food))}).`,`이 시간·동선에 맞는 ${tx(FOODW[T.food])} 식당이 없어서 ${eve?'저녁':'점심'}은 ${nm(food)}에서 ${esc(menu(food))}${jo(menu(food),'을','를')} 먹어요.`)]);
  if(ate) out.push(['🍽',L(`You picked ${tx(FOODW[T.food])}: ${eve?'dinner':'lunch'} at ${nm(food)} (${esc(menu(food))}).`,`${tx(FOODW[T.food])}${jo(tx(FOODW[T.food]),'을','를')} 골라서 ${eve?'저녁':'점심'}은 ${nm(food)}에서 ${esc(menu(food))}${jo(menu(food),'을','를')} 먹어요.`)]);
  if(eve&&T.drink&&bar) out.push(['🍻',L(`After-party drink at ${nm(bar)}.`,`네트워킹 뒤풀이는 ${nm(bar)}에서 한잔해요.`)]);
  else if(cafe) out.push(['☕',L(`Wrap up with a coffee at ${nm(cafe)}.`,`마무리는 ${nm(cafe)}에서 커피 한잔.`)]);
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
const getStamps=()=>{ try{ return JSON.parse(localStorage.getItem(stampKey())||'[]'); }catch(e){ return []; } };
const setStamps=a=>{ try{ localStorage.setItem(stampKey(),JSON.stringify(a)); }catch(e){} };
let tab='course', adjustOpen=false;
function renderCourse(fresh){ rerender=()=>renderCourse(false); if(fresh){ adjustOpen=false; editing=false; }
  try{history.replaceState(null,'',qs()+enc()); localStorage.setItem('pvm-last',enc());}catch(e){}
  const {r,switched}=currentRoute();
  const t=typeOf(S.T), eve=S.mode==='eve';
  const fare=r?r.stops.reduce((a,s)=>a+s.leg.fare,0)+r.back.fare:0;
  const heroArt=r?(r.stops.map(s=>V[s.id]).find(v=>v.kind==='sight'&&/^p_|yeongildae_hd/.test(v.art||''))||{}).art:null;
  const body=courseBody(r,switched);
  app.innerHTML=`<section class="cl has-nav">${topbar(true,eve?L('Tonight’s course','오늘 저녁 코스'):L('Day-after course','다음 날 코스'))}
    <div class="c-body">
      <div class="c-hero" style="background-image:${url(heroArt||'bg_coast')}"><div class="c-hero-in">
        <span class="c-av" style="background-image:${url(TYPEART[t.id])}" aria-hidden="true"></span>
        <div><p class="c-heyebrow">${esc(mtitle(S.T))}</p><h1>${r?r.stops.slice(0,3).map(s=>esc(vname(s.id))).join(' · ')+(r.stops.length>3?' …':''):L('No course yet','코스 없음')}</h1>
        <p class="c-hash">${chipsOf(S.T).map(c=>'#'+esc(c.replace(/\s+/g,''))).join(' ')}</p></div></div>
        <span class="c-badge">${dayLabel(S.date)} ${hm(S.from)}–${r?hm(r.end):hm(S.until)}</span></div>
      ${r?`<div class="c-stats"><div><small>${L('Stops','방문')}</small><b>${r.stops.length}${L('','곳')}</b></div><div><small>${L('Total time','총 소요')}</small><b>${Math.round((r.end-S.from)/6)/10}${L('h','시간')}</b></div><div><small>${L('Travel cost','교통비')}</small><b>${won(fare)}</b></div></div>`:''}
      ${r&&!editing&&!S.custom?`<div class="c-card c-points"><p class="c-glabel">${L('Why this course fits you','나에게 맞춘 포인트')}</p><ul>${pointsOf(r).map(([ic,t])=>`<li><span>${ic}</span><p>${t}</p></li>`).join('')}</ul></div>`:''}
      ${r?`<div class="c-edbar"><b>${editing?L('Editing my course','코스 편집 중'):S.custom?L('My custom journey','나만의 코스'):L('Recommended course','추천 코스')}</b>${editing?'':`<button class="c-mini sub" id="ed">✏️ ${L('Edit course','코스 편집')}</button>`}</div>`:''}
      ${body}
      <div class="c-links"><button id="re">${L('Retake the test','취향 다시 고르기')}</button><button id="sw">${eve?L('See the day-after course','다음 날 코스 보기'):L('See tonight’s course','오늘 저녁 코스 보기')}</button><button id="ag">${L('Start over','처음으로')}</button></div>
    </div>
    <div class="c-cta">${editing?`<button class="c-btn" id="edn">${L('Done editing','편집 완료')}</button>`:`<button class="c-btn" id="sh">${L('Share this course','코스 공유하기')}</button>`}<p class="toast" id="toast" role="status"></p></div>${nav('journey')}</section>`;
  bindCourse(r);
  if(fresh) window.scrollTo({top:0}); }
function whyLine(v){ const T=S.T, out=[];
  if(v.kind==='sight'&&(v.v[T.vibe]||0)>=2) out.push(tx(VIBEWHY[T.vibe]));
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
    <div class="c-card c-char"><span class="c-av lg" style="background-image:${url(TYPEART[typeOf(S.T).id])}" aria-hidden="true"></span>
      <div><b>${L('My character','내 캐릭터')} <small>${got.length}/${SKINS.length}</small></b><p>${SKINS.map((s,i)=>`<em class="${i<got.length?'on':''}" title="${esc(tx(s.n))}">${i<got.length?s.e:'·'}</em>`).join('')}</p></div></div>`; }
function benefitBody(r){ const got=getStamps().length, ids=r?r.stops.map(s=>s.id).filter(id=>isPartner(id)):[];
  const tiers=[[1,{en:'Welcome drink at a partner café',ko:'제휴 카페 웰컴 음료'}],[3,{en:'Pohang local goods voucher',ko:'포항 로컬 굿즈 교환권'}],[5,{en:'Coupon pack for your next visit',ko:'재방문 쿠폰 팩'}]];
  return `<h2 class="c-h2">${L('Partner perks in your course','내 코스의 제휴 혜택')}</h2>
    ${ids.length?`<div class="c-card c-list">${ids.map(id=>`<div><b>${esc(vname(id))}</b><span>${esc(tx(PERK[V[id].kind]))}</span></div>`).join('')}</div>`:`<p class="c-fine">${L('No partner places in this course yet.','이번 코스에는 제휴 매장이 없어요.')}</p>`}
    <button class="c-btn sub" id="pk">${L('Show my guest code','참가자 코드 보기')}</button><p class="c-code" id="pkc" hidden></p>
    <h2 class="c-h2">${L('Stamp rewards','스탬프 리워드')}</h2>
    <div class="c-card c-list">${tiers.map(([n,w])=>`<div class="${got>=n?'on':'off'}"><b>${L(`${n} stamp${n>1?'s':''}`,`스탬프 ${n}개`)}</b><span>${esc(tx(w))}</span>${got>=n?`<em>${L('Unlocked','획득')}</em>`:''}</div>`).join('')}</div>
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
const thumb=(v,cls)=>v.fict||!v.art?`<span class="c-th c-emo ${cls||''}" aria-hidden="true">${v.emoji||'📍'}</span>`:`<span class="c-th ${cls||''}" style="background-image:${url(v.art)}" aria-hidden="true"></span>`;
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

// ---------- 홈: 나의 캐릭터 ----------
function renderHome(){ if(!S.T) return renderStart(); rerender=renderHome; const t=typeOf(S.T), {r}=currentRoute();
  app.innerHTML=`<section class="cl has-nav">${topbar(false,'')}
    <div class="c-body">
      <div class="c-me"><span class="c-av xl" style="background-image:${url(TYPEART[t.id])}" aria-hidden="true"></span>
        <p class="c-eyebrow">${L('My character','나의 캐릭터')}</p><h1 class="c-h1">${esc(mtitle(S.T))}</h1>
        <p class="c-hash">${chipsOf(S.T).map(c=>'#'+esc(c.replace(/\s+/g,''))).join(' ')}</p></div>
      <div class="c-stats"><div><small>${L('Course','코스')}</small><b>${r?r.stops.length:0}${L('','곳')}</b></div><div><small>${L('Stamps','스탬프')}</small><b>${getStamps().length}${L('','개')}</b></div><div><small>${L('Coupons','쿠폰')}</small><b>${getCoupons().length}${L('','장')}</b></div></div>
      <div class="c-home-links">
        <button class="c-card c-hl" data-nav="journey"><span class="c-tile">🗺</span><span class="c-rt"><b>${L('My Journey','내 여행 코스')}</b><small>${r&&r.stops.length?r.stops.slice(0,3).map(s=>esc(vname(s.id))).join(' · '):L('Plan a course','코스 만들기')}</small></span><span class="c-chev" aria-hidden="true">${I.chev}</span></button>
        <button class="c-card c-hl" data-nav="pass"><span class="c-tile">🎟</span><span class="c-rt"><b>Vibe Pass</b><small>${L(`${PASS_IDS.length} local perks for event guests`,`행사 참가자 전용 로컬 혜택 ${PASS_IDS.length}곳`)}</small></span><span class="c-chev" aria-hidden="true">${I.chev}</span></button>
        <button class="c-card c-hl" data-nav="passport"><span class="c-tile">📮</span><span class="c-rt"><b>${L('Passport','패스포트')}</b><small>${L('Stamps and rewards','방문 스탬프와 리워드')}</small></span><span class="c-chev" aria-hidden="true">${I.chev}</span></button>
      </div>
      <div class="c-links"><button id="re">${L('Retake the test','취향 다시 테스트')}</button><button id="ag">${L('Start over','처음으로')}</button></div>
    </div>${nav('home')}</section>`;
  $('re').onclick=()=>{ SND.play('click'); ans={}; S.custom=null; renderQ(0); };
  $('ag').onclick=startOver; }

// ---------- Vibe Pass: 행사 참가자 전용 전체 제휴 혜택 ----------
let passCat='all', passFit=false;
const getCoupons=()=>{ try{ return JSON.parse(localStorage.getItem('pvm-coupons')||'[]'); }catch(e){ return []; } };
const setCoupons=a=>{ try{ localStorage.setItem('pvm-coupons',JSON.stringify(a)); }catch(e){} };
function fitScore(v,T){ if(!T) return 0; let s=0;
  if(v.kind==='food'){ if((v.food||[]).includes(T.food)) s+=3; if(T.vibe===1) s+=1; }
  else if(v.kind==='bar') s+=T.drink?3:0;
  else if(v.kind==='cafe'){ if(T.food==='light'||!T.drink) s+=2; if(T.vibe===0&&v.ocean) s+=2; }
  else s+=(v.v[T.vibe]||0);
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
  const card=({v,f})=>{ const id=v.id, got=cps.includes(id);
    return `<li class="c-pcard"><button class="c-pmain" data-p="${id}">${thumb(v)}
      <span class="c-tx"><small>${CL[catOf(v)]} · ${L('from the venue','행사장에서')} ${distTxt(id)}</small><b>${esc(vname(id))}</b><small class="c-menu">${esc(vmenu(id))}</small><em class="c-perk">${esc(tx(perkOf(id)))}</em>${f?`<i class="c-fit">✦ ${L('Fits my vibe','내 취향')}</i>`:''}</span></button>
      <div class="c-pacts"><button class="c-mini${got?' on':''}" data-cp="${id}">${got?L('View coupon','쿠폰 보기'):L('Get coupon','쿠폰 받기')}</button>${T?(inC.has(id)?`<span class="c-mini ghost">✓ ${L('In my course','코스에 있음')}</span>`:`<button class="c-mini sub" data-add="${id}">+ ${L('Add to course','코스에 추가')}</button>`):''}</div></li>`; };
  app.innerHTML=`<section class="cl has-nav">${topbar(false,'')}
    <div class="c-body">
      <div class="c-passhero"><p class="c-px">POHANG VIBE · MICE EDITION</p><h1>VIBE PASS</h1><p>${L('Local perks just for event guests','행사 참가자만을 위한 포항 로컬 혜택')}</p>
        <i class="c-passtag">MICE SPECIAL PASS</i>
        <div class="c-passfoot"><span>${e?esc(tx(e.name)):''}</span><b>${L(`${PASS_IDS.length} places · ${cps.length} coupon${cps.length===1?'':'s'}`,`가맹점 ${PASS_IDS.length}곳 · 내 쿠폰 ${cps.length}장`)}</b></div></div>
      <ol class="c-howto"><li><b>1</b>${L('Pick a place','가게 고르기')}</li><li><b>2</b>${L('Get the coupon','쿠폰 받기')}</li><li><b>3</b>${L('Show it at the counter','계산할 때 보여 주기')}</li></ol>
      <div class="c-chips" role="tablist">${[['all',L('All','전체')],...Object.entries(CL)].map(([k,w])=>`<button type="button" role="tab" aria-selected="${passCat===k}" class="${passCat===k?'on':''}" data-cat="${k}">${w}</button>`).join('')}</div>
      <label class="c-toggle${T?'':' off'}"><input type="checkbox" id="pf"${T&&passFit?' checked':''}${T?'':' disabled'}><span class="c-sw" aria-hidden="true"></span><span>${L('Only perks that fit my vibe','내 취향에 맞는 혜택만 보기')}${T?'':`<small>${L('Take the vibe test to turn this on','취향 테스트를 하면 켤 수 있어요')}</small>`}</span></label>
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
  const draw=()=>{ const st=getStamps().includes(id);
    ov.innerHTML=`<div class="c-sheet c-coupon" role="dialog" aria-modal="true" aria-labelledby="cpt"><div class="c-shbody">
      <p class="c-eyebrow">VIBE PASS · ${CATL()[catOf(v)]}</p><h2 id="cpt">${esc(vname(id))}</h2>
      <div class="c-cpbox"><b>${esc(tx(perkOf(id)))}</b><span class="c-cpcode">${code}</span><small>${L('Just show this screen to the staff when you pay.','계산할 때 직원에게 이 화면만 보여 주면 할인 끝!')}${e?`<br>${L('Valid until','사용 기한')} ${dayLabel(e.nextday.date)}`:''}</small></div></div>
      <div class="c-shbtns"><button class="c-btn sub" id="cpx">${L('Close','닫기')}</button><button class="c-btn" id="cps"${st?' disabled':''}>${st?'✓ '+L('Stamped','스탬프 받음'):L('I visited · get stamp','방문 인증 · 스탬프')}</button></div></div>`;
    ov.querySelector('#cpx').onclick=close;
    ov.querySelector('#cps').onclick=()=>{ const s2=getStamps(); if(!s2.includes(id)) s2.push(id); setStamps(s2); SND.play('stamp');
      track('stamp',{item_id:id,from:'pass',fit:fits(v),event:S.event||'none'}); draw(); }; };
  const close=()=>{ SND.play('back'); ov.remove(); document.body.classList.remove('c-lock'); document.removeEventListener('keydown',key); rerender(); }, key=ev=>{ if(ev.key==='Escape') close(); };
  draw(); ov.onclick=ev=>{ if(ev.target===ov) close(); }; document.addEventListener('keydown',key);
  document.body.appendChild(ov); document.body.classList.add('c-lock'); ov.querySelector('#cpx').focus(); }

// ---------- Passport: 방문 기록 ----------
function renderPassport(){ rerender=renderPassport; const got=getStamps(), ids=S.T?((currentRoute().r||{stops:[]}).stops.map(s=>s.id)):[];
  const free=got.filter(id=>!ids.includes(id)&&V[id]), done=ids.filter(id=>got.includes(id)).length;
  const tile=id=>{ const on=got.includes(id), v=V[id]; return `<div class="c-st${on?' on':''}">${v.fict||!v.art?`<span class="emo">${v.emoji||'📍'}</span>`:`<span style="background-image:${url(v.art)}"></span>`}<b>${esc(vname(id))}</b>${on?`<small>✓ ${L('Stamped','적립')}</small>`:`<button class="scan" data-id="${id}">${L('Scan QR','QR 찍기')}</button>`}</div>`; };
  const tiers=[[1,{en:'Welcome drink at a partner café',ko:'제휴 카페 웰컴 음료'}],[3,{en:'Pohang local goods voucher',ko:'포항 로컬 굿즈 교환권'}],[5,{en:'Coupon pack for your next visit',ko:'재방문 쿠폰 팩'}]];
  app.innerHTML=`<section class="cl has-nav">${topbar(false,'')}
    <div class="c-body">
      <div class="c-intro"><p class="c-eyebrow c-stage">VIBE PASSPORT</p><h1 class="c-h1">${L('My visit log','나의 방문 기록')}</h1></div>
      <div class="c-card c-char"><span class="c-av lg" style="background-image:${url(S.T?TYPEART[typeOf(S.T).id]:'c_back_view')}" aria-hidden="true"></span>
        <div><b>${L('Character skins','캐릭터 스킨')} <small>${Math.min(got.length,SKINS.length)}/${SKINS.length}</small></b><p>${SKINS.map((s,i)=>`<em class="${i<got.length?'on':''}" title="${esc(tx(s.n))}">${i<got.length?s.e:'·'}</em>`).join('')}</p></div></div>
      <h2 class="c-h2">${L('Course missions','추천 미션')}${ids.length?`<small>${done}/${ids.length}</small>`:''}</h2>
      ${ids.length?`<div class="c-stamps">${ids.map(tile).join('')}</div>`:`<p class="c-empty">${L('Take the vibe test to get missions.','취향 테스트를 하면 추천 미션이 생겨요.')}</p>`}
      <h2 class="c-h2">${L('Free visits','자유 방문')}${free.length?`<small>${free.length}</small>`:''}</h2>
      ${free.length?`<div class="c-stamps">${free.map(tile).join('')}</div>`:''}
      <p class="c-lead">${L('Scan the QR at any Vibe Pass place to collect a stamp, even if it is not in your course.','코스에 없는 곳이어도 Vibe Pass 가맹점에서 QR을 찍으면 스탬프가 쌓여요.')}</p>
      <button class="c-btn sub" data-nav="pass">${L('Browse Vibe Pass places','Vibe Pass 가맹점 보기')}</button>
      <h2 class="c-h2">${L('Stamp rewards','스탬프 리워드')}</h2>
      <div class="c-card c-list">${tiers.map(([n,w])=>`<div class="${got.length>=n?'on':'off'}"><b>${L(`${n} stamp${n>1?'s':''}`,`스탬프 ${n}개`)}</b><span>${esc(tx(w))}</span>${got.length>=n?`<em>${L('Unlocked','획득')}</em>`:''}</div>`).join('')}</div>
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
  const photo=(b.photos||[])[0], q=encodeURIComponent(b.mapQuery||b.nameKo||(v.name&&v.name.ko)||'');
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
      ${phrase?`<div class="c-phrase"><small>${L('Useful Korean','이럴 때 이렇게 말해요')}</small><b>“${esc(phrase.ko)}”</b><span>${esc(phrase.romanized)} · ${esc(phrase.en)}</span></div>`:''}
    </div>
    ${v.fict?`<div class="c-shbtns one"><button class="c-btn" id="mcp">${L('Get coupon','쿠폰 받기')}</button></div>`:`<div class="c-shbtns"><a class="c-btn sub" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${L('Naver Map','네이버 지도')}</a><a class="c-btn" href="${kakao}" target="_blank" rel="noopener">${L('Open in Kakao Map','카카오맵에서 보기')}</a></div>`}</div>`;
  const close=()=>{SND.play('back');ov.remove();document.body.classList.remove('c-lock');document.removeEventListener('keydown',key)}, key=ev=>{if(ev.key==='Escape')close()};
  ov.onclick=ev=>{if(ev.target===ov)close()}; ov.querySelector('.c-close').onclick=close; document.addEventListener('keydown',key);
  document.body.appendChild(ov); document.body.classList.add('c-lock'); ov.querySelector('.c-close').focus();
  if(v.fict) ov.querySelector('#mcp').onclick=()=>{ close(); openCoupon(id); }; }

// ---------- 시작 ----------
const s0=dec(location.hash); let s1=null; if(!s0){ try{ s1=dec(localStorage.getItem('pvm-last')||''); }catch(e){} }
if(s0){ Object.assign(S,s0); renderCourse(true); } else if(s1){ Object.assign(S,s1); renderHome(); } else renderStart();
window.__pvm={plan,S,V,VENUES,EVENTS,PTS,presets,leg,vscore};
})();
