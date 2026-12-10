(function(){
// ============================================================
// Pohang Vibe for MICE — 행사 참가자용 "저녁 코스" 데모
// 기존 사이트(pohangvibe.github.io)의 장소·식당 데이터와 그림을 그대로 쓰고,
// 출발 위치·날짜·시간·취향에 맞춰 코스를 브라우저에서 바로 계산한다.
// ============================================================
const J=id=>JSON.parse(document.getElementById(id).textContent);
const A=J('d-assets'), PLACES=J('d-places').places, FOOD=J('d-food');
const placeById=Object.assign(Object.fromEntries(PLACES.map(p=>[p.id,p])),FOOD);
const app=document.getElementById('app'); const $=id=>document.getElementById(id);
const track=(name,params)=>{ try{ if(typeof window.gtag==='function') window.gtag('event',name,params||{}); }catch(e){} };
const url=k=>A[k]?`url('${A[k]}')`:(/^https:\/\//.test(k)?`url('${k}')`:'none');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CURSOR='<svg class="cur" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1H5v1h1v1H5v1H4V9H3V8H2v1H1v1H0z" fill="#1d2747"/><path d="M1 2h1v1h1v1h1v1h1v1h1v1H4v1H3V7H2v1H1z" fill="#fff"/></svg>';
const MAIN_SITE='https://pohangvibe.github.io/';
const SITE_URL='https://pohangvibe.github.io/mice/';

// ---------- language ----------
let LANG=(()=>{ try{ const m=location.search.match(/[?&]lang=(ko|en)/); if(m) return m[1]; const s=localStorage.getItem('pvm-lang'); if(s) return s; }catch(e){}
  return /^ko/i.test(navigator.language||'')?'ko':'en'; })();
const L=(en,ko)=>LANG==='ko'?ko:en;
const tx=o=>o==null?'':(typeof o==='string'?o:(o[LANG]||o.en));
const won=n=>LANG==='ko'?`${n.toLocaleString('ko-KR')}원`:`₩${n.toLocaleString('en-US')}`;
document.documentElement.lang=LANG;

// ---------- events (행사별 안내 페이지: 주소 끝 ?event=코드) ----------
const EVENTS={
  hackathon:{name:{en:'2026 Pohang MICE Startup Hackathon',ko:'2026 포항 MICE 창업 해커톤'},venue:'stayhotel',date:'2026-12-11',
    host:{en:'Handong Global University',ko:'한동대학교'}},
  sample:{name:{en:'Sample International Conference (demo)',ko:'샘플 국제학술대회 (데모)'},venue:'jigok',date:null,
    host:{en:'Sample organizer',ko:'샘플 주최사'}}
};
const EVENT_ID=(()=>{ const m=location.search.match(/[?&]event=([a-z0-9-]+)/i); return m&&EVENTS[m[1].toLowerCase()]?m[1].toLowerCase():null; })();
const EVENT=EVENT_ID?EVENTS[EVENT_ID]:null;

// ---------- start points (행사장·숙소) ----------
const STARTS=[
  {id:'stayhotel',lat:36.0249,lng:129.3676,zone:null,emoji:'🏨',name:{en:'Stay Hotel Pohang',ko:'포항 스테이호텔'},sub:{en:'Haedo-dong · near Pohang Canal',ko:'해도동 · 포항운하 근처'}},
  {id:'beach',lat:36.0565,lng:129.3790,zone:'Y',emoji:'🌊',name:{en:'Yeongildae Beach hotels',ko:'영일대 해변 숙소'},sub:{en:'Beachfront hotels and guesthouses',ko:'해변 앞 호텔·게스트하우스'}},
  {id:'jigok',lat:36.0133,lng:129.3213,zone:null,emoji:'🏛',name:{en:'POSCO International Center · POSTECH',ko:'포스코국제관 · 포스텍'},sub:{en:'Jigok-dong conference area',ko:'지곡동 학회·행사장'}},
  {id:'station',lat:36.0712,lng:129.3406,zone:'S',emoji:'🚉',name:{en:'Pohang Station (KTX)',ko:'포항역 (KTX)'},sub:{en:'If you are heading home by train',ko:'기차로 돌아가는 경우'}}
];
const startById=Object.fromEntries(STARTS.map(s=>[s.id,s]));

// ---------- evening places ----------
// zone: 버스 구간(Y=영일대, D=시내 중앙상가, R=철길숲·대잠, S=포항역). score: 취향별 점수(바다·맛·이야기·휴식)
const summer=mo=>mo>=4&&mo<=10;
const EVE={
  yeongildae:{zone:'Y',stay:50,night:true,score:{ocean:3,food:1,culture:1,relax:3},hours:()=>[0,1800],
    ko:{name:'영일대 해수욕장',why:'바다 위 누각 영일정과 포스코 제철소 야경을 함께 볼 수 있는 도심 해변입니다.',hours:'24시간 개방',cost:'무료',time:'약 50분'},
    en:{time:'About 50 min'}},
  spacewalk:{zone:'Y',stay:45,score:{ocean:3,food:0,culture:1,relax:1},
    hours:(d)=>{const we=d.dow===0||d.dow===6; return summer(d.month)?[600,we?1260:1200]:[600,we?1080:1020];},
    closed:d=>d.dow===1&&d.day<=7,
    ko:{name:'환호공원 스페이스워크',why:'롤러코스터 모양의 333m 철제 산책로로, 영일만이 한눈에 내려다보입니다.',hours:'11–3월 평일 10:00–17:00, 주말 10:00–18:00 / 4–10월 평일 10:00–20:00, 주말 10:00–21:00 · 매월 첫째 월요일 휴무',cost:'무료',time:'약 45분'},
    en:{time:'About 45 min'}},
  'steel-art':{zone:'Y',stay:45,score:{ocean:0,food:0,culture:3,relax:1},hours:d=>[600,summer(d.month)?1140:1080],closed:d=>d.dow===1,
    ko:{name:'포항시립미술관',why:'철강 도시 포항의 정체성을 담은 현대미술관으로, 스페이스워크에서 걸어갈 수 있습니다.',hours:'10:00–18:00 (11–3월), 10:00–19:00 (4–10월) · 월요일 휴관',cost:'무료 (일부 특별전 유료)',time:'약 45분'},
    en:{time:'About 45 min'}},
  jukdo:{zone:'D',stay:45,score:{ocean:1,food:3,culture:2,relax:0},hours:()=>[480,1230],
    ko:{name:'죽도시장',why:'포항 최대의 수산시장으로 물회, 대게, 회를 맛볼 수 있습니다.',hours:'08:00–22:00 (저녁에는 일찍 닫는 가게가 많음)',cost:'구경은 무료',time:'약 45분'},
    en:{time:'About 45 min',note:'Many stalls close early in the evening'}},
  canal:{zone:'D',stay:35,night:true,score:{ocean:2,food:0,culture:1,relax:2},hours:()=>[0,1800],
    ko:{name:'포항운하',why:'형산강과 옛 항구를 잇는 1.3km 운하로, 물길을 따라 산책로가 이어집니다.',hours:'산책로 상시 개방 · 크루즈는 낮에만 운항',cost:'산책 무료',time:'약 35분 산책'},
    en:{time:'About 35 min walk',hours:'Canal path open all the time · Cruises run in the daytime only',cost:'Free to walk'}},
  warship:{zone:'D',stay:40,score:{ocean:1,food:0,culture:2,relax:0},hours:()=>[540,1080],
    ko:{name:'포항함 체험관',why:'운하에 정박한 1,200톤급 퇴역 초계함으로, 갑판과 선실, 함교를 직접 둘러볼 수 있습니다.',hours:'09:00–18:00',cost:'무료',time:'약 40분'},
    en:{time:'About 40 min'}},
  railforest:{zone:'R',stay:40,night:true,score:{ocean:0,food:0,culture:2,relax:3},hours:()=>[0,1800],
    ko:{name:'철길숲 · 불의 정원',why:'옛 철길을 4.3km 도심 숲길로 바꾼 곳으로, 공사 중 터져 나온 천연가스 불꽃이 지금도 타오르고 있습니다.',hours:'상시 개방',cost:'무료',time:'약 40분'},
    en:{time:'About 40 min'}}
};
// ---------- restaurants & cafés (영업시간: 분 단위, lo = 마지막 입장/주문 기준) ----------
const FD={
  'f-hwanyeo':{zone:'Y',open:960,lo:1170,closed:[],ko:{menu:'물회',why:'설머리 물회 거리의 대표 물회집입니다.',hours:'09:30–22:00 (브레이크 15:00–16:00), 라스트오더 19:30'}},
  'f-mukdori':{zone:'Y',open:600,lo:1560,closed:[],ko:{menu:'대게·해산물 세트',why:'영일대 해변 근처 해산물 식당. 카카오맵 4.5점(리뷰 144개).',hours:'10:00–05:00'}},
  'f-pogal':{zone:'Y',open:690,lo:1440,closed:[],ko:{menu:'갈비',why:'영일대 해변 근처 갈빗집. 카카오맵 4.0점(리뷰 316개).',hours:'11:30–01:00'}},
  'f-suhyang':{zone:'D',open:630,lo:1170,closed:[3],ko:{menu:'물회',why:'죽도시장 안 횟집. 카카오맵 4.3점(리뷰 141개).',hours:'10:30–20:00, 라스트오더 19:30 · 수요일 휴무'}},
  'f-yeonggwang':{zone:'D',open:600,lo:1260,closed:[],ko:{menu:'대게 (세트는 보통 2인 이상)',why:'죽도시장의 대게·회 전문점. 카카오맵 4.0점(리뷰 56개).',hours:'10:00–22:00'}},
  'f-janggi':{zone:'D',open:900,lo:1110,closed:[1],ko:{menu:'소고기 곰탕',why:'죽도시장 근처의 65년 된 곰탕집입니다.',hours:'08:00–19:00 (브레이크 14:00–15:00) · 월요일 휴무'}},
  'f-sushimura':{zone:'R',open:1070,lo:1230,closed:[0],ko:{menu:'초밥 세트',why:'철길숲 근처 초밥집. 카카오맵 4.2점(리뷰 64개).',hours:'12:00–21:00 (브레이크 14:00–17:50), 라스트오더 20:30 · 일요일 휴무'}},
  'f-biryong':{zone:'R',open:990,lo:1230,closed:[],ko:{menu:'통오징어 짬뽕',why:'철길숲 근처 중식당. 카카오맵 3.5점(리뷰 42개).',hours:'11:00–21:00 (브레이크 15:30–16:30)'}},
  'f-obremen':{zone:'Y',open:600,lo:1320,closed:[],ko:{menu:'디저트·커피',why:'환호공원 근처 해안도로의 디저트 카페. 카카오맵 4.0점(리뷰 168개).',hours:'10:00–22:30, 라스트오더 22:00'}},
  'f-ohuae':{zone:'Y',open:660,lo:1290,closed:[1],ko:{menu:'커피',why:'설머리 물회 거리 해안도로의 카페. 카카오맵 4.1점(리뷰 44개).',hours:'11:00–22:00 · 월요일 휴무'}},
  'f-simin':{zone:'D',open:540,lo:1290,closed:[],ko:{menu:'옛날 빵',why:'죽도시장 근처의 오래된 빵집. 카카오맵 3.9점(리뷰 142개).',hours:'09:00–22:00'}},
  'f-deporch':{zone:'R',open:600,lo:1290,closed:[],ko:{menu:'커피',why:'철길숲 근처 카페. 카카오맵 4.2점(리뷰 33개).',hours:'10:00–22:00, 라스트오더 21:30'}}
};
const DINNERS=Object.keys(FD).filter(id=>FOOD[id]&&FOOD[id].kind==='food');
const CAFES=Object.keys(FD).filter(id=>FOOD[id]&&FOOD[id].kind==='cafe');
// 제휴 혜택 예시 (실제 제휴 아님 — 화면에 DEMO로 표시)
const PERK={food:{en:'Event guests: 10% off (show this screen)',ko:'행사 참가자 10% 할인 (이 화면 제시)'},cafe:{en:'Event guests: free size-up',ko:'행사 참가자 사이즈 업 무료'}};

// ---------- travel (기존 사이트의 카카오 경로 데이터로 맞춘 추정식) ----------
function hv(a,b){const R=6371,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lng-a.lng)*r;
  const x=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2; return 2*R*Math.asin(Math.sqrt(x));}
const BUS={ 'D-Y':{line:'207',ride:18,fare:1200}, 'D-R':{line:'207',ride:26,fare:1200}, 'R-Y':{line:'207',ride:31,fare:1200},
  'S-Y':{line:'9000',ride:21,fare:1600}, 'D-S':{line:'305',ride:29,fare:1200}, 'R-S':{line:'305 → 207',ride:47,fare:1200} };
const STOPNAME={Y:{en:'Woobang Beach Town',ko:'우방비치타운'},D:{en:'Jungang Shopping Street',ko:'중앙상가'},R:{en:'Daejam Intersection',ko:'대잠사거리'},S:{en:'Pohang Station',ko:'포항역'}};
const ptOf=id=>startById[id]||placeById[id];
const zoneOf=id=>startById[id]?startById[id].zone:(EVE[id]||FD[id]||{}).zone||null;
const legMemo={};
function leg(a,b,mode){ const k=a+'>'+b+'>'+mode; if(legMemo[k]) return legMemo[k];
  const pa=ptOf(a), pb=ptOf(b), d=hv(pa,pb); let r;
  const taxiMin=Math.round(6+1.67*d), taxiFare=Math.round((3550+1375*d)/100)*100;
  if(d<=1.3){ const m=Math.max(2,Math.round(d*1000*1.3/70)); r={kind:'walk',min:m,fare:0,dist:Math.round(d*1.3*100)*10}; }
  else{ const za=zoneOf(a), zb=zoneOf(b), bk=[za,zb].sort().join('-'), bus=mode==='bus'&&za&&zb&&za!==zb?BUS[bk]:null;
    if(bus){ const fwd=za<zb; r={kind:'bus',min:bus.ride+12,ride:bus.ride,line:fwd?bus.line:bus.line.split(' → ').reverse().join(' → '),fare:bus.fare,from:za,to:zb,taxiMin,taxiFare}; }
    else r={kind:'taxi',min:taxiMin,fare:taxiFare,noBus:mode==='bus'}; }
  return legMemo[k]=r; }
function legText(m){ if(!m) return '';
  if(m.kind==='walk') return L(`🚶 Walk ${m.min} min · ${m.dist} m`,`🚶 도보 ${m.min}분 · ${m.dist}m`);
  if(m.kind==='bus') return L(`🚌 Bus ${m.line} · ${m.ride} min (${STOPNAME[m.from].en} → ${STOPNAME[m.to].en}) · ${won(m.fare)} — or taxi ${m.taxiMin} min, about ${won(m.taxiFare)}`,
    `🚌 ${m.line}번 버스 · ${m.ride}분 (${STOPNAME[m.from].ko} → ${STOPNAME[m.to].ko}) · ${won(m.fare)} — 택시는 ${m.taxiMin}분, 약 ${won(m.taxiFare)}`);
  return L(`🚕 Taxi ${m.min} min · about ${won(m.fare)}${m.noBus?' (no simple bus on this stretch)':''}`,`🚕 택시 ${m.min}분 · 약 ${won(m.fare)}${m.noBus?' (편한 버스 노선 없음)':''}`); }

// ---------- time helpers ----------
const hm=t=>{t=((t%1440)+1440)%1440; return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');};
const DOW={en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ko:['일','월','화','수','목','금','토']};
function dayInfo(iso){ const [y,m,d]=iso.split('-').map(Number); const dt=new Date(y,m-1,d); return {iso,dow:dt.getDay(),month:m,day:d}; }
const isoOf=dt=>`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
function dayChoices(){ const out=[], now=new Date(); for(let i=0;i<7;i++){ const dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i); out.push(isoOf(dt)); }
  if(EVENT&&EVENT.date&&!out.includes(EVENT.date)) out.unshift(EVENT.date); return out; }
function dayLabel(iso,i){ const d=dayInfo(iso); const base=`${DOW[LANG][d.dow]} ${d.month}/${d.day}`;
  const today=isoOf(new Date()); if(iso===today) return L('Today','오늘')+` · ${base}`; return base; }

// ---------- planner ----------
function plan(o){ // o: {start, date, from, hours, interest, food, mode}
  const d=dayInfo(o.date), t0=o.from, tEnd=o.from+o.hours*60-10; // 10분은 여유로 남김
  const maxPlaces=o.hours<=2?1:o.hours===3?2:3, wantCafe=o.food==='cafe'||o.hours>=3;
  const places=Object.keys(EVE).filter(id=>!(EVE[id].closed&&EVE[id].closed(d)));
  const dinners=DINNERS.filter(id=>!FD[id].closed.includes(d.dow)), cafes=CAFES.filter(id=>!FD[id].closed.includes(d.dow));
  const sunset=summer(d.month)?1170:1050;
  let best=null; const items=[...places,...dinners,...(wantCafe?cafes:[])];
  // 깊이 우선 탐색: 시간이 넘치는 순간 가지를 자르므로 조합이 많아도 빠르다
  const dfs=(prev,t,used,stops,sc,travel,wait,nP,hasD,hasC)=>{
    if(stops.length){ const back=leg(prev,o.start,o.mode), end=t+back.min;
      if(end<=tEnd){ const tr=travel+back.min; const tot=sc+nP*4-tr*0.8-wait*0.3-Math.max(0,tEnd-end-40)*0.08-(hasD?0:60)-(o.food==='cafe'&&!hasC?30:0);
        if(!best||tot>best.score) best={stops:stops.slice(),back,end,score:tot,travel:tr}; } }
    for(const id of items){ if(used.has(id)) continue; const isP=!!EVE[id], kind=isP?null:FOOD[id].kind;
      if(isP&&nP>=maxPlaces) continue; if(kind==='food'&&hasD) continue; if(kind==='cafe'&&hasC) continue; if(kind==='cafe'&&!hasD) continue;
      const m=leg(prev,id,o.mode); let arr=t+m.min, w=0, add=0, lv;
      if(isP){ const [op,cl]=EVE[id].hours(d); if(arr<op){ if(op-arr>20) continue; w=op-arr; arr=op; } lv=arr+EVE[id].stay; if(lv>cl) continue;
        add=EVE[id].score[o.interest]*10+(EVE[id].night&&arr>=sunset?3:0); }
      else { const f=FD[id]; if(arr<f.open){ if(f.open-arr>20) continue; w=f.open-arr; arr=f.open; } if(arr>f.lo) continue; lv=arr+(kind==='food'?60:30);
        if(kind==='food'){ const tags=FOOD[id].tags||[]; add=8;
          if(o.food==='seafood'&&tags.includes('seafood')) add+=14; if(o.food==='market'&&tags.includes('market')) add+=14; if(o.food==='familiar'&&tags.includes('familiar')) add+=14;
          if(o.interest==='food'&&(tags.includes('seafood')||tags.includes('market'))) add+=5; add-=Math.abs(arr-1110)*0.04; }
        else add=(o.food==='cafe'?14:4)+((FOOD[id].tags||[]).includes('oceancafe')&&o.interest==='ocean'?3:0); }
      if(lv+leg(id,o.start,o.mode).min>tEnd) continue;
      used.add(id); stops.push({id,arr,lv,leg:m});
      dfs(id,lv,used,stops,sc+add,travel+m.min,wait+w,nP+(isP?1:0),hasD||kind==='food',hasC||kind==='cafe');
      stops.pop(); used.delete(id); } };
  dfs(o.start,t0,new Set(),[],0,0,0,0,false,false);
  return best; }

// ---------- state & URL ----------
let S={start:EVENT?EVENT.venue:'stayhotel',date:null,from:1080,hours:3,mode:'taxi',interest:null,food:null};
S.date=(EVENT&&EVENT.date&&EVENT.date>=isoOf(new Date()))?EVENT.date:isoOf(new Date());
let fromQuiz=false;
const enc=s=>`#${s.start}.${s.date}.${s.from}.${s.hours}.${s.mode}.${s.interest}.${s.food}`;
function dec(h){ const m=h.match(/^#([a-z]+)\.(\d{4}-\d{2}-\d{2})\.(\d{3,4})\.([234])\.(taxi|bus)\.(ocean|food|culture|relax)\.(seafood|market|cafe|familiar)$/); if(!m||!startById[m[1]]) return null;
  return {start:m[1],date:m[2],from:+m[3],hours:+m[4],mode:m[5],interest:m[6],food:m[7]}; }
const qsWith=()=>{ const p=[]; if(EVENT_ID) p.push('event='+EVENT_ID); p.push('lang='+LANG); return '?'+p.join('&'); };

// ---------- sound (기존 사이트와 같은 칩튠) ----------
const SND=(()=>{let ctx=null,master=null,musicBus=null,on=true,timer=null,step=0,next=0,unlocked=false;
  try{on=localStorage.getItem('pv-sound')!=='off'}catch(e){}
  const init=()=>{if(ctx) return; const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
    ctx=new C(); master=ctx.createGain(); master.gain.value=on?1:0; master.connect(ctx.destination);
    musicBus=ctx.createGain(); musicBus.gain.value=.22; const soft=ctx.createBiquadFilter(); soft.type='lowpass'; soft.frequency.value=2200; musicBus.connect(soft); soft.connect(master);};
  const tone=(f,t,d,type='square',v=.035)=>{const o=ctx.createOscillator(),g=ctx.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(master); o.start(t); o.stop(t+d+.02);};
  const N=n=>440*Math.pow(2,(n-69)/12);
  const BPM=92, E=60/BPM/2;
  const CH=[[45,48,52],[41,45,48],[48,52,55],[43,47,50],[45,48,52],[41,45,48],[38,41,45],[40,44,47]];
  const MEL=[[76,3],[74,1],[72,2],[69,2],[72,4],[74,2],[76,2],[79,3],[77,1],[76,2],[72,2],[74,8],
             [76,3],[74,1],[72,2],[76,2],[81,4],[79,2],[77,2],[76,3],[74,1],[72,2],[71,2],[69,8]];
  const LEN=64, LEADAT={}; {let p=0; for(const [n,d] of MEL){LEADAT[p]=[n,d]; p+=d;}}
  const voice=(f,t,d,{type='square',v=.05,a=.01,r=.08}={})=>{const o=ctx.createOscillator(),g=ctx.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.setValueAtTime(v*.8,t+Math.max(a,d-r)); g.gain.exponentialRampToValueAtTime(.0001,t+d+r);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t+d+r+.02);};
  const tick=()=>{ while(next<ctx.currentTime+.3){ const i=step%LEN, bar=Math.floor(i/8), pos=i%8, c=CH[bar];
      const m=LEADAT[i]; if(m) voice(N(m[0]),next,E*m[1]*.92,{type:'triangle',v:.09,a:.02,r:.12});
      voice(N([c[0]-12,c[0],c[2]-12,c[0]][pos%4]),next,E*.85,{type:'triangle',v:.07,a:.01,r:.05});
      next+=E; step++;}};
  const startMusic=()=>{init(); if(!ctx) return; if(ctx.state!=='running'&&ctx.resume) ctx.resume(); if(timer) return; step=0; next=ctx.currentTime+.08; timer=setInterval(tick,60); tick();};
  const unlock=()=>{ try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch(e){}
    init(); if(!ctx) return; if(ctx.state!=='running'&&ctx.resume) ctx.resume(); unlocked=true; if(on) startMusic();
    if(ctx.state==='running') ['touchend','click','keydown'].forEach(ev=>document.removeEventListener(ev,unlock,true)); };
  ['touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,unlock,true));
  const fx={click:()=>{const t=ctx.currentTime; tone(N(84),t,.06,'square',.05);},
    pick:()=>{const t=ctx.currentTime; tone(N(76),t,.07); tone(N(83),t+.06,.1);},
    back:()=>{const t=ctx.currentTime; tone(N(79),t,.06); tone(N(72),t+.05,.09);},
    open:()=>{const t=ctx.currentTime; tone(N(88),t,.05,'triangle',.08); tone(N(91),t+.04,.08,'triangle',.08);},
    result:()=>{const t=ctx.currentTime; [72,76,79,84].forEach((n,k)=>tone(N(n),t+k*.09,.18)); tone(N(88),t+.38,.45,'square',.05);}};
  const play=k=>{init(); if(!ctx||!on) return; if(ctx.state!=='running'&&ctx.resume) ctx.resume(); fx[k]&&fx[k]();};
  const set=v=>{on=v; try{localStorage.setItem('pv-sound',v?'on':'off')}catch(e){} if(master) master.gain.setTargetAtTime(v?1:0,ctx.currentTime,.03); if(v) startMusic(); paint();};
  const btn=document.createElement('button'); btn.className='snd'; btn.type='button';
  const paint=()=>{btn.innerHTML=on?'♪ ON':'♪ OFF'; btn.setAttribute('aria-pressed',String(on)); btn.setAttribute('aria-label',on?'Turn sound off':'Turn sound on');};
  btn.onclick=()=>{set(!on); if(on) play('click');}; paint(); document.body.appendChild(btn);
  document.addEventListener('visibilitychange',()=>{if(!ctx) return; document.hidden?ctx.suspend():(on&&ctx.resume());});
  return {play,startMusic};})();

// ---------- language button ----------
const langBtn=document.createElement('button'); langBtn.className='snd lang'; langBtn.type='button';
const paintLang=()=>{langBtn.textContent=LANG==='ko'?'EN':'한국어'; langBtn.setAttribute('aria-label',LANG==='ko'?'Switch to English':'한국어로 보기');};
langBtn.onclick=()=>{ LANG=LANG==='ko'?'en':'ko'; try{localStorage.setItem('pvm-lang',LANG)}catch(e){} document.documentElement.lang=LANG; paintLang(); SND.play('click'); rerender(); };
paintLang(); document.body.appendChild(langBtn);
let rerender=()=>renderStart();

// ---------- fit text ----------
function fitAll(){ for(const el of app.querySelectorAll('.fit')){ el.style.fontSize=''; let fs=parseFloat(getComputedStyle(el).fontSize), box=el.parentElement;
  const limit=()=>el.classList.contains('st-go')?box.clientWidth*0.92:box.clientWidth-4; const nw=getComputedStyle(el).whiteSpace==='nowrap';
  while(fs>8&&(el.scrollWidth>el.clientWidth+1||(nw&&el.getBoundingClientRect().width>limit()))){fs-=0.5;el.style.fontSize=fs+'px';} } }
addEventListener('resize',()=>{if(app.querySelector('.fit')) fitAll();});
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{if(app.querySelector('.fit')) fitAll();});

// ---------- 1. start ----------
function renderStart(){ rerender=renderStart;
  const ev=EVENT?`<p class="evt">🎫 ${esc(tx(EVENT.name))}<small>${L('Guest guide','참가자 안내')}</small></p>`:'';
  app.innerHTML=`<section class="screen start" aria-label="Pohang after the event">
    <div class="scene" style="background-image:${url('bg_start')}">
      <span class="traveler" style="background-image:${url('c_back_view')}" aria-hidden="true"></span>
      <div class="art"><div class="sign-a" aria-hidden="true"><span class="fit">✦ AFTER THE EVENT ✦</span></div>
      <h1 class="sign-b"><strong class="fit">POHANG</strong><span class="fit">YOUR EVENING, PLANNED</span></h1></div>
    </div>
    <div class="st-panel">
      ${ev}
      <p class="st-kicker" aria-hidden="true">POHANG AFTER THE EVENT</p>
      <p class="st-text">${L('Free after your event?<br>Get a Pohang evening that fits your time and gets you back on time.','행사 끝나고 시간이 있나요?<br>남은 시간에 딱 맞는 포항 저녁 코스를 알려 드려요.')}</p>
      <button class="st-go fit" id="go">&gt; ${L('PLAN MY EVENING','저녁 코스 만들기')}</button>
      <div class="st-sub"><button id="ab" aria-expanded="false">${L('ABOUT','소개')}</button><button id="lg">${L('한국어','ENGLISH')}</button></div>
    </div>
    <div class="about" id="about" hidden>
      <p>${L('Tell us where you start, when you are free and what you like. You get an evening course with walking, bus or taxi times, costs and Korean phrases, and you are back where you started on time.',
        '출발 위치, 비는 시간, 취향만 고르면 이동 방법·시간·비용과 한국어 표현까지 담긴 저녁 코스를 만들어 드려요. 끝나면 출발한 곳으로 제시간에 돌아옵니다.')}</p>
      <p>${L('Places and restaurants come from <a href="'+MAIN_SITE+'" target="_blank" rel="noopener">What\'s Your Pohang Vibe?</a> (checked Nov 2026). Travel times are estimates based on Kakao route data. Partner perks on this page are examples for the demo.',
        '장소와 식당 정보는 <a href="'+MAIN_SITE+'" target="_blank" rel="noopener">What\'s Your Pohang Vibe?</a>에서 2026년 11월에 확인한 자료입니다. 이동 시간은 카카오 경로 데이터를 바탕으로 한 추정치이며, 제휴 혜택은 시연용 예시입니다.')}</p>
      <button class="ghost" id="abx">${L('CLOSE','닫기')}</button></div>
  </section>`;
  $('go').onclick=()=>{SND.play('click');SND.startMusic();track('plan_start',{event:EVENT_ID||'none'});renderSetup();};
  $('lg').onclick=()=>langBtn.click();
  const tog=()=>{SND.play('click');$('about').hidden=!$('about').hidden;$('ab').setAttribute('aria-expanded',String(!$('about').hidden))};
  $('ab').onclick=tog; $('abx').onclick=tog; fitAll(); }

// ---------- 2. setup: where & when ----------
function renderSetup(){ rerender=renderSetup;
  const days=dayChoices(); if(!days.includes(S.date)) S.date=days[0];
  const chip=(name,val,label,on)=>`<button type="button" class="${on?'on':''}" data-k="${name}" data-v="${val}" aria-pressed="${on}">${label}</button>`;
  app.innerHTML=`<section class="screen grow" style="background-image:${url('bg_start')}" aria-label="${L('Where and when','출발 위치와 시간')}">
    <div class="q-frame"><div class="q-wrap">
      <div class="prog"><button id="bk">◀ ${L('BACK','뒤로')}</button><span class="pips"><i class="on"></i><i></i><i></i></span><span>1/3</span></div>
      <div class="dialog"><span class="avatar" style="background-image:${url('c_guide_smiling')}" aria-hidden="true"></span><p>${L('Where do you start,\nand when are you free?','어디에서 출발하고,\n언제 시간이 비나요?')}</p></div>
      <div class="setup">
        <fieldset><legend>${L('START & COME BACK TO','출발하고 돌아올 곳')}</legend>
          <div class="starts">${STARTS.map(s=>`<button type="button" class="choice sm${S.start===s.id?' picked':''}" data-start="${s.id}" aria-pressed="${S.start===s.id}">
            <span class="ic e" aria-hidden="true">${s.emoji}</span><span><b>${esc(tx(s.name))}</b><small>${esc(tx(s.sub))}${EVENT&&EVENT.venue===s.id?' · '+L('event venue','행사장'):''}</small></span></button>`).join('')}</div></fieldset>
        <fieldset><legend>${L('DAY','날짜')}</legend><div class="chips">${days.map((d,i)=>chip('date',d,esc(dayLabel(d,i)),S.date===d)).join('')}</div></fieldset>
        <fieldset><legend>${L('FREE FROM','언제부터')}</legend><div class="chips">${[1020,1080,1140,1200].map(t=>chip('from',t,hm(t),S.from===t)).join('')}</div></fieldset>
        <fieldset><legend>${L('FOR HOW LONG','얼마나')}</legend><div class="chips">${[2,3,4].map(h=>chip('hours',h,L(h+' hours',h+'시간'),S.hours===h)).join('')}</div></fieldset>
        <fieldset><legend>${L('GETTING AROUND','이동 방법')}</legend><div class="chips">${chip('mode','taxi',L('🚕 Walk + taxi','🚕 도보 + 택시'),S.mode==='taxi')}${chip('mode','bus',L('🚌 Walk + bus','🚌 도보 + 버스'),S.mode==='bus')}</div></fieldset>
        <p class="fine" id="until">${L('Back by','돌아오는 시각')} <b>${hm(S.from+S.hours*60)}</b></p>
        <button class="big next" id="nx">${L('NEXT','다음')} ▶</button>
      </div>
    </div></div></section>`;
  $('bk').onclick=()=>{SND.play('back');renderStart();};
  app.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{S.start=b.dataset.start;SND.play('pick');
    app.querySelectorAll('[data-start]').forEach(x=>{x.classList.toggle('picked',x===b);x.setAttribute('aria-pressed',String(x===b));});});
  app.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v; S[k]=(k==='from'||k==='hours')?+v:v; SND.play('pick');
    b.parentElement.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b));});
    $('until').innerHTML=`${L('Back by','돌아오는 시각')} <b>${hm(S.from+S.hours*60)}</b>`;});
  $('nx').onclick=()=>{SND.play('click');track('plan_setup',{start:S.start,from:hm(S.from),hours:S.hours,mode:S.mode});renderQ(0);};
}

// ---------- 3. taste questions ----------
const QS=[
  {key:'interest',text:{en:'What sounds best\nfor tonight?',ko:'오늘 저녁엔\n뭐가 끌리나요?'},scene:'bg_ocean',options:[
    {id:'ocean',emoji:'🌊',t:{en:'Sea and night views',ko:'바다와 야경'},s:{en:'Beach walks and city lights on the water.',ko:'해변 산책과 바다 위 도시 불빛'}},
    {id:'food',emoji:'🍲',t:{en:'Local food',ko:'현지 음식'},s:{en:'Markets and the dishes Pohang is known for.',ko:'시장과 포항 대표 음식'}},
    {id:'culture',emoji:'🏯',t:{en:'Local stories',ko:'포항 이야기'},s:{en:'Steel city history, art and old streets.',ko:'철강 도시의 역사, 미술관, 옛길'}},
    {id:'relax',emoji:'🍃',t:{en:'An easy, quiet evening',ko:'여유로운 저녁'},s:{en:'A slow walk and a café after a long day.',ko:'긴 하루 끝, 가벼운 산책과 카페'}}]},
  {key:'food',text:{en:'And for dinner?',ko:'저녁은 뭘 먹을까요?'},scene:'bg_market',options:[
    {id:'seafood',emoji:'🐟',t:{en:'Fresh seafood',ko:'싱싱한 해산물'},s:{en:'Mulhoe, snow crab, sashimi.',ko:'물회, 대게, 회'}},
    {id:'market',emoji:'🍢',t:{en:'Market food',ko:'시장 음식'},s:{en:'Eat where the locals eat.',ko:'현지인이 가는 시장 식당'}},
    {id:'familiar',emoji:'🍚',t:{en:'Something familiar',ko:'무난한 메뉴'},s:{en:'Noodles, ribs, sushi.',ko:'짬뽕, 갈비, 초밥'}},
    {id:'cafe',emoji:'☕',t:{en:'Light meal + café',ko:'가볍게 + 카페'},s:{en:'Dinner, then dessert or coffee.',ko:'식사 후 디저트나 커피'}}]}
];
function renderQ(i){ rerender=()=>renderQ(i); const q=QS[i];
  app.innerHTML=`<section class="screen grow" style="background-image:${url(q.scene)}" aria-label="${i+2}/3">
    <div class="q-frame"><div class="q-wrap">
      <div class="prog"><button id="bk">◀ ${L('BACK','뒤로')}</button><span class="pips"><i class="on"></i><i class="on"></i><i class="${i?'on':''}"></i></span><span>${i+2}/3</span></div>
      <div class="dialog"><span class="avatar" id="av" style="background-image:${url('c_guide_curious')}" aria-hidden="true"></span><p>${esc(tx(q.text))}</p></div>
      <div class="choices">${q.options.map(o=>`<button class="choice" data-o="${o.id}">
        <span class="ic e" aria-hidden="true">${o.emoji}</span><span><b>${esc(tx(o.t))}</b><small>${esc(tx(o.s))}</small></span>${CURSOR}</button>`).join('')}</div>
    </div></div></section>`;
  $('bk').onclick=()=>{SND.play('back');i?renderQ(i-1):renderSetup();};
  let busy=false;
  app.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{ if(busy) return; busy=true; S[q.key]=b.dataset.o; SND.play('pick'); b.classList.add('picked'); $('av').style.backgroundImage=url('c_guide_excited');
    setTimeout(()=>{ if(i+1<QS.length) renderQ(i+1); else { fromQuiz=true; try{history.replaceState(null,'',qsWith()+enc(S))}catch(e){} SND.play('result'); renderResult(); } }, matchMedia('(prefers-reduced-motion: reduce)').matches?0:300); });
  app.querySelector('.choice').focus({preventScroll:true}); }

// ---------- 4. result ----------
const STYLE={ocean:{en:'SEA & NIGHT LIGHTS',ko:'바다와 야경',art:'c_coastal_dreamer'},food:{en:'LOCAL TASTE NIGHT',ko:'포항 맛 탐방',art:'c_local_taste_hunter'},
  culture:{en:'STEEL CITY STORIES',ko:'철강 도시 이야기',art:'c_k_culture_explorer'},relax:{en:'SLOW EVENING',ko:'느긋한 저녁',art:'c_sunrise_chaser'}};
const THUMB={yeongildae:'yeongildae_hd'}; for(const id of Object.keys(EVE)) if(A['p_'+id]) THUMB[id]='p_'+id;
for(const [id,f] of Object.entries(FOOD)) if(f.art) THUMB[id]='m_'+f.art;
const pname=id=>LANG==='ko'?((EVE[id]&&EVE[id].ko.name)||placeById[id].nameKo||placeById[id].name):placeById[id].name;
const pmenu=id=>LANG==='ko'&&FD[id]?FD[id].ko.menu:placeById[id].menu;
// 원래 사이트의 하루 코스 키(취향 4문항 + 이동수단)로 연결
function fullDayLink(){ const q1={ocean:0,food:1,culture:2,relax:0}[S.interest], q2=S.interest==='relax'?3:0, q3={ocean:0,food:2,culture:1,relax:3}[S.interest], q4={seafood:0,market:1,cafe:2,familiar:3}[S.food];
  return `${MAIN_SITE}#${q1}${q2}${q3}${q4}-${S.mode==='bus'?'public':'taxi'}`; }

function renderResult(){ rerender=renderResult;
  let r=plan(S), switched=false; if(!r&&S.mode==='bus'){ r=plan({...S,mode:'taxi'}); switched=!!r; }
  const st=startById[S.start], sty=STYLE[S.interest], d=dayInfo(S.date), fri=d.dow===5||d.dow===6;
  { const ev={start:S.start,hours:S.hours,from:hm(S.from),mode:S.mode,interest:S.interest,food:S.food,event:EVENT_ID||'none',result_source:fromQuiz?'quiz':'link'}; track('plan_view',ev); fromQuiz=false; }
  const head=`<p class="note-h">▸ ${L('YOUR POHANG EVENING','오늘의 포항 저녁')}</p>
    ${EVENT?`<p class="evt in">🎫 ${esc(tx(EVENT.name))}<small>${L('Guest guide','참가자 안내')}</small></p>`:''}
    <div class="vibe"><span class="hero" style="background-image:${url(sty.art)}" aria-hidden="true"></span>
      <div class="vn"><h2 class="fit">${esc(LANG==='ko'?sty.ko:sty.en)}</h2>
      <p class="side2">${esc(dayLabel(S.date))} · ${hm(S.from)}–${hm(S.from+S.hours*60)}</p></div></div>`;
  if(!r){ app.innerHTML=`<section class="note" style="border-image-source:${url('note')}">${head}
      <p class="desc">${L('We could not fit a good course into this time from here. Try starting earlier, staying longer or taking a taxi.','이 출발지와 시간으로는 알맞은 코스를 만들기 어려워요. 더 일찍 출발하거나, 시간을 늘리거나, 택시를 골라 보세요.')}</p>
      <div class="acts"><button class="big" id="ch">${L('CHANGE TIME','시간 바꾸기')}</button></div></section>`;
    $('ch').onclick=()=>{SND.play('click');renderSetup();}; return; }
  const stops=r.stops, nPlaces=stops.filter(s=>EVE[s.id]).length, fare=stops.reduce((a,s)=>a+s.leg.fare,0)+r.back.fare;
  const TAG={food:L('DINNER','저녁 식사'),cafe:L('CAFÉ','카페')};
  const thumb=id=>THUMB[id]?`style="background-image:${url(THUMB[id])}"`:'';
  const note=id=>{ if(EVE[id]&&EVE[id].en.note) return L(EVE[id].en.note,'저녁에는 일찍 닫는 가게가 많아요'); if(id==='canal') return L('Walk the canal path (cruises run in the daytime only)','운하 산책로 걷기 (크루즈는 낮에만 운항)'); return ''; };
  app.innerHTML=`<section class="note" style="border-image-source:${url('note')}">${head}
    <div class="why mix"><b>${L('BUILT FOR YOUR TIME','내 시간에 맞춘 코스')}</b>${L(
      `Leave ${esc(tx(st.name))} at ${hm(S.from)} and be back by ${hm(r.end)}: ${nPlaces} place${nPlaces===1?'':'s'}, dinner${stops.some(s=>FOOD[s.id]&&FOOD[s.id].kind==='cafe')?' and a café':''}. Opening hours for ${esc(dayLabel(S.date))} are already checked.`,
      `${hm(S.from)}에 ${esc(tx(st.name))}에서 출발해 ${hm(r.end)}까지 돌아오는 코스예요. 장소 ${nPlaces}곳과 저녁 식사${stops.some(s=>FOOD[s.id]&&FOOD[s.id].kind==='cafe')?', 카페':''}가 들어 있고, ${esc(dayLabel(S.date))} 영업시간을 미리 확인했어요.`)}</div>
    ${switched?`<p class="getthere">${L('The bus takes too long for this time, so this course uses taxis.','이 시간에는 버스로 다녀오기 어려워서 택시 코스로 바꿨어요.')}</p>`:''}
    <h3 class="route-h">▸ ${L('YOUR COURSE','코스')}<small>${S.mode==='bus'&&!switched?L('Walk + bus','도보 + 버스'):L('Walk + taxi','도보 + 택시')} · ${L('tap a stop for details','눌러서 자세히 보기')}</small></h3>
    <p class="sum">${hm(S.from)} – ${hm(r.end)} · ${L('getting around','이동비')} ${L('about','약')} ${won(fare)} · ${L('entry free','입장 무료')} · ${L('meals not included','식사비 별도')}</p>
    <ol class="tl">
      <li class="tl-i"><span class="tl-t">${hm(S.from)}</span><span class="tl-c end"><span class="th" aria-hidden="true">${st.emoji}</span><span class="tl-b"><span class="nm">${esc(tx(st.name))}</span><span class="tm">${L('Start','출발')}</span></span></span></li>
      ${stops.map(s=>{ const p=placeById[s.id], kind=p.kind; return `<li class="leg"><span>${esc(legText(s.leg))}</span></li><li class="tl-i">
      <span class="tl-t">${hm(s.arr)}</span>
      <button class="tl-c" data-p="${s.id}"><span class="th" ${thumb(s.id)} aria-hidden="true"></span>
        <span class="tl-b"><span class="tgs"><span class="tg ${kind||'see'}">${TAG[kind]||L('SEE','명소')}</span></span><span class="nm">${esc(pname(s.id))}</span>
        ${kind?`<span class="tm">${esc(pmenu(s.id))}</span>`:''}${note(s.id)?`<span class="tm">${esc(note(s.id))}</span>`:''}
        ${kind?`<span class="perk"><b>${L('PARTNER PERK','제휴 혜택')}</b> ${esc(tx(PERK[kind]))} <i>${L('demo','예시')}</i></span>`:''}</span></button></li>`;}).join('')}
      <li class="leg"><span>${esc(legText(r.back))}</span></li>
      <li class="tl-i"><span class="tl-t">${hm(r.end)}</span><span class="tl-c end"><span class="th" aria-hidden="true">${st.emoji}</span><span class="tl-b"><span class="nm">${L('Back at','도착:')} ${esc(tx(st.name))}</span><span class="tm">${L(`${S.from+S.hours*60-r.end} min to spare`,`${S.from+S.hours*60-r.end}분 여유`)}</span></span></span></li></ol>
    <p class="fine">${L('Travel times and taxi fares are estimates from Kakao route data (Nov 2026); real times change with traffic. Check restaurant hours on Kakao Map before you go.','이동 시간과 택시비는 카카오 경로 데이터(2026년 11월)를 바탕으로 한 추정치이며, 실제로는 교통 상황에 따라 달라질 수 있어요. 식당 영업시간은 가기 전에 카카오맵에서 한 번 더 확인해 주세요.')}${S.mode==='bus'?' '+L('Check the next bus on Kakao Map; evening buses can be less frequent.','저녁에는 버스 간격이 길 수 있으니 카카오맵에서 다음 버스를 확인하세요.'):''}</p>

    <section class="perkbox" aria-labelledby="pkh"><h3 class="route-h" id="pkh">▸ ${L('YOUR GUEST PERKS','참가자 혜택')}<small>${L('Demo examples, not real partners yet','시연용 예시이며 실제 제휴 매장이 아닙니다')}</small></h3>
      <p class="fine">${L('Show this code at partner places in your course. Each use is counted, so partners pay only for real visits.','코스에 있는 제휴 매장에서 이 코드를 보여 주세요. 사용할 때마다 기록되어, 매장은 실제 방문이 생긴 만큼만 비용을 냅니다.')}</p>
      <button class="big alt" id="pk">${L('SHOW MY PERK CODE','혜택 코드 보기')}</button><p class="code" id="pkc" hidden></p></section>

    <section class="stay ${fri?'hot':''}" aria-labelledby="sth"><h3 class="route-h" id="sth">▸ ${fri?L('EVENT ENDS ON A FRIDAY? STAY ONE MORE DAY','금요일에 행사가 끝났다면? 하루 더 머물러 보세요'):L('ONE MORE DAY IN POHANG?','포항에서 하루 더?')}</h3>
      <p class="fine">${L('Your taste also fits a full-day course: Space Walk, Guryongpo, Homigot and more, with buses or taxis from Pohang Station.','같은 취향으로 스페이스워크, 구룡포, 호미곶 등을 도는 하루 코스도 준비되어 있어요.')}</p>
      <p class="perk"><b>${L('STAY PERK','숙박 연장 혜택')}</b> ${L('Partner hotel: 15% off a second night','제휴 숙소 1박 연장 시 15% 할인')} <i>${L('demo','예시')}</i></p>
      <div class="acts"><a class="big" id="fd" href="${fullDayLink()}" target="_blank" rel="noopener">${L('SEE MY FULL-DAY COURSE','하루 코스 보기')} ↗</a></div></section>

    <div class="acts"><button class="big" id="sh">${L('SHARE','공유하기')}</button><button class="big alt" id="ch">${L('CHANGE TIME','시간 바꾸기')}</button></div>
    <p class="toast" id="toast" role="status"></p>
    <details class="basics"><summary>${L('TRAVEL BASICS','이동 팁')}</summary><ul>
      <li>${L('Use the <b>Kakao T</b> app to call a taxi, or wave one down on main roads.','택시는 <b>카카오 T</b> 앱으로 부르거나 큰길에서 잡을 수 있어요.')}</li>
      <li>${L('Use <b>Kakao Map</b> or <b>Naver Map</b> for directions. Google Maps does not give full transit or walking routes in Korea.','길찾기는 <b>카카오맵</b>이나 <b>네이버 지도</b>를 쓰세요. 구글 지도는 한국에서 대중교통·도보 길찾기가 제한적이에요.')}</li>
      <li>${L('A transit card (T-money) works on Pohang city buses.','교통카드(티머니)로 포항 시내버스를 탈 수 있어요.')}</li></ul></details>
    <details class="basics org"><summary>${L('FOR EVENT ORGANIZERS','행사 주최사용')}</summary>
      <p>${L('Each event gets its own guide page and QR code (for badges, posters and welcome kits), with the venue and partner hotels set as start points. After the event, organizers and the city get a report on where guests went.',
        '행사마다 전용 안내 페이지와 QR(명찰·포스터·웰컴키트용)을 만들고, 행사장과 제휴 숙소를 출발지로 미리 설정합니다. 행사가 끝나면 참가자들이 어디를 방문했는지 정리한 리포트를 주최사와 지자체에 제공합니다.')}</p>
      <p class="fine">${L('Example:','예시:')} <a href="${SITE_URL}?event=hackathon">${SITE_URL.replace(/^https:\/\//,'')}?event=hackathon</a></p></details>
    <div class="acts"><button class="ghost" id="ag">${L('START OVER','처음으로')}</button></div>
  </section>`;
  app.querySelectorAll('.tl-c[data-p]').forEach(b=>b.onclick=()=>openPlace(b.dataset.p));
  fitAll();
  const say=m=>{$('toast').textContent=m};
  $('pk').onclick=()=>{ SND.play('result'); const c=$('pkc'); if(c.hidden){ const code='PV-'+(EVENT_ID?EVENT_ID.slice(0,4).toUpperCase():'GUEST')+'-'+String(Math.floor(1000+Math.random()*9000));
      c.innerHTML=`<b>${code}</b><small>${L('Valid today · demo','오늘만 유효 · 예시')}</small>`; c.hidden=false; track('perk_code',{event:EVENT_ID||'none'}); } };
  $('fd').onclick=()=>track('fullday_click',{event:EVENT_ID||'none'});
  $('ch').onclick=()=>{SND.play('click');renderSetup();};
  $('sh').onclick=async()=>{ SND.play('click'); const link=SITE_URL+qsWith()+enc(S);
    const text=L(`My Pohang evening: ${stops.map(s=>pname(s.id)).join(' → ')}`,`오늘의 포항 저녁: ${stops.map(s=>pname(s.id)).join(' → ')}`);
    track('share',{event:EVENT_ID||'none'});
    if(navigator.share){ try{ await navigator.share({title:'Pohang after the event',text,url:link}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
    try{ await navigator.clipboard.writeText(text+'\n'+link); say(L('Link copied!','링크를 복사했어요!')); }catch(e){ say(link); } };
  $('ag').onclick=()=>{SND.play('click');try{history.replaceState(null,'',location.pathname+location.search)}catch(e){} S.interest=S.food=null; renderStart();};
  window.scrollTo({top:0}); }

// ---------- place detail ----------
const IC={
 pin:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M5 1h6v1h1v1h1v5h-1v2h-1v2h-1v2H9v1H7v-1H6v-2H5v-2H4V8H3V3h1V2h1zm1 4v3h4V5z"/></svg>',
 clock:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M5 1h6v1h2v2h1v8h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2zm1 2v1H4v8h2v1h4v-1h2V4h-2V3zm1 1h2v4h2v2H7z"/></svg>',
 won:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M2 3h12v10H2zm1 2v6h10V5zm2 1h1v3h1V7h2v2h1V6h1v4H9V9H7v1H5z"/></svg>',
 sun:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M7 0h2v2H7zM7 14h2v2H7zM0 7h2v2H0zM14 7h2v2h-2zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z"/></svg>',
 cal:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M4 1h2v2h4V1h2v2h2v12H2V3h2zm-1 5v8h10V6zm2 2h2v2H5zm4 0h2v2H9z"/></svg>',
 chat:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M2 2h12v9H8l-3 3v-3H2zm1 1v7h3v2l2-2h5V3zm2 3h6v1H5z"/></svg>',
 tip:'<svg viewBox="0 0 16 16"><path fill="#1d2747" d="M6 1h4v1h1v1h1v5h-1v1h-1v2H6V9H5V8H4V3h1V2h1zm0 11h4v1H6zm1 2h2v1H7z"/></svg>'};
function openPlace(id){
  const p=placeById[id]; if(!p) return; SND.play('open'); track('place_open',{item_id:id});
  const e=EVE[id], f=FD[id], ko=LANG==='ko';
  const why=ko?((e&&e.ko.why)||(f&&f.ko.why)||p.why):p.why;
  const hours=ko?((e&&e.ko.hours)||(f&&f.ko.hours)||p.hours):((e&&e.en.hours)||[p.hours,p.closed].filter(Boolean).join(' · '));
  const cost=ko?(e&&e.ko.cost):((e&&e.en.cost)||p.cost), time=e?(ko?e.ko.time:e.en.time):null;
  const art=THUMB[id]?[THUMB[id]]:[], ph=(p.photos||[]).map(x=>x.src), g=[...art,...ph], q=encodeURIComponent(p.mapQuery||p.nameKo);
  const row=(ic,label,val)=>`<div class="row">${IC[ic]}<div><b>${label}</b>${val}</div></div>`, opt=(ic,label,v)=>v?row(ic,label,esc(v)):'';
  const ov=document.createElement('div'); ov.className='overlay';
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">
    <div class="m-top"><h2 id="mt">${esc(pname(id))}<small>${esc(ko?p.name:p.nameKo)}</small></h2><button class="x" aria-label="${L('Close','닫기')}"></button></div>
    <div class="gal${g.length>1?'':' solo'}"><div class="main" id="gm" style="background-image:${url(g[0]||'')};${p.kind?'background-size:contain;background-color:#f7edd8;background-repeat:no-repeat;image-rendering:pixelated':''}"></div>
      <div class="side">${g.length>1?g.slice(0,4).map((k,i)=>`<div role="button" tabindex="0" data-k="${k}" class="${i<art.length?'art':'ph'}${i===0?' on':''}" style="background-image:${url(k)}"></div>`).join(''):''}</div></div>
    ${ph.length?`<p class="gal-cap">📷 ${esc(p.photos[0].credit)} · ${esc(p.photos[0].license)}</p>`:''}
    <p class="m-desc">${esc(why)}</p>
    <div class="m-grid"><div class="rows">
      ${p.kind?opt('tip',L('WHAT TO ORDER','추천 메뉴'),pmenu(id))+opt('sun',L('RATING','평점'),ko?null:p.rating):opt('clock',L('TIME NEEDED','머무는 시간'),time)+opt('won',L('COST','비용'),cost)}
      ${hours?row('cal',L('HOURS','영업시간'),esc(hours)):''}
      ${p.koreanPhrase?row('chat',L('USEFUL KOREAN PHRASE','한국어 표현'),`<span class="ko">“${esc(p.koreanPhrase.ko)}”</span><span class="rm">${esc(p.koreanPhrase.romanized)} · ${esc(p.koreanPhrase.en)}</span>`):''}
    </div><div class="mapbox"><div class="map" style="background-image:${url('map')}" aria-hidden="true"></div>
      <div style="display:grid;gap:6px"><a class="mapbtn" href="${p.kakaoUrl||('https://map.kakao.com/?q='+q)}" target="_blank" rel="noopener">${L('Kakao Map','카카오맵')} ↗</a>
      <a class="mapbtn alt" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${L('Naver Map','네이버 지도')} ↗</a></div></div></div></div>`;
  const close=()=>{SND.play('back');ov.remove();document.removeEventListener('keydown',key)}, key=ev=>{if(ev.key==='Escape')close()};
  ov.onclick=ev=>{if(ev.target===ov)close()}; ov.querySelector('.x').onclick=close; document.addEventListener('keydown',key);
  ov.querySelectorAll('.side div').forEach(dv=>{const sw=()=>{ov.querySelector('#gm').style.backgroundImage=url(dv.dataset.k); ov.querySelectorAll('.side div').forEach(x=>x.classList.toggle('on',x===dv));};dv.onclick=sw;dv.onkeydown=ev=>{if(ev.key==='Enter')sw()}});
  document.body.appendChild(ov); ov.querySelector('.x').focus(); }

// ---------- boot ----------
function boot(){ const s=dec(location.hash); if(s){ Object.assign(S,s); renderResult(); } else renderStart(); }
window.addEventListener('hashchange',boot);
window.__pvm={plan,S,EVE,FD,leg}; // 검증용
boot();
})();
