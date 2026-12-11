/* 같이체크
   이 파일에는 가족 정보가 없습니다. 이름, 시간표, 알림장, 체크는 비공개 데이터 저장소에 있고,
   기기를 연결하기 전에는 아래 예시 내용만 보입니다. */
(function(){
'use strict';

/* ---------- 고정 값 ---------- */
/* 아이 색: 강조색, 옅은 바탕, 진한 글자, 오늘 판 바탕, 판 안 구분선, 판 테두리, 판 위 흐린 글자, 판 위 강조 글자 */
var PALETTE={
  pink:['#C92F78','#FCE7F1','#8F1F54','#B0276A','#D06A9C','#8F1F54','#FAD4E5','#FFE7A0'],
  navy:['#2A3F8F','#E6EAF7','#1B2A66','#1F2E6B','#4A5A9C','#152052','#C5CEEC','#F3D46B'],
  blue:['#2B6CD4','#E6EEFB','#1D4E9E','#1F4E9E','#5580C4','#173B78','#CFDDF5','#F3D46B'],
  orange:['#B8560A','#FBEDE0','#8A3F05','#9A4708','#C4803F','#77360A','#F6DCC3','#FFE7A0'],
  green:['#2F7D4F','#E3F2E8','#1F5A37','#1F4B3D','#3F6C5C','#163A2F','#B7CABF','#F3D46B'],
  purple:['#7A4BC9','#EFE8FB','#553392','#55339A','#8A6CC4','#3F2575','#DDD0F4','#F3D46B']};
var COLOR_NAME={pink:'분홍',navy:'남색',blue:'파랑',orange:'주황',green:'초록',purple:'보라'};
var FILES={family:'family.json',notices:'notices.json',state:'state.json'};
/* 동네를 정하기 전에 보이는 예시 날씨 */
var WEATHER={
  0:{sky:'cloud',label:'흐림',low:0,high:6,tip:'바람이 차가워요. 목도리',umbrella:false},
  1:{sky:'sun',label:'맑음',low:-3,high:5,tip:'두꺼운 겉옷과 장갑',umbrella:false},
  2:{sky:'sun',label:'맑음',low:-1,high:7,tip:'두꺼운 겉옷과 장갑',umbrella:false},
  3:{sky:'rain',label:'오후에 비',low:2,high:8,tip:'우산을 챙겨요',umbrella:true},
  4:{sky:'cloud',label:'구름 많음',low:0,high:6,tip:'겉옷을 꼭 입어요',umbrella:false},
  5:{sky:'snow',label:'눈',low:-4,high:1,tip:'미끄럽지 않은 신발과 장갑',umbrella:true},
  6:{sky:'sun',label:'맑음',low:-5,high:2,tip:'따뜻하게 입어요',umbrella:false}
};
/* 날짜가 고정된 공휴일만. 설날, 추석, 대체공휴일은 캘린더 연동 때 받습니다 */
var HOLIDAYS={'01-01':'신정','03-01':'삼일절','05-05':'어린이날','06-06':'현충일','08-15':'광복절','10-03':'개천절','10-09':'한글날','12-25':'성탄절'};
/* 펫은 달마다 새로 골라 키움. 한 달 안에 어른이 될 수 있도록 단계 문턱을 정함 */
var STAGE_AT=[0,3,10,20,32],STAGE_NAME=['알','알에서 나오는 중','아기','어린이','어른'],
  PET_NAME={dog:'강아지',tiger:'호랑이',cat:'고양이',rabbit:'토끼',bear:'곰',panda:'판다',fox:'여우',hamster:'햄스터',chick:'병아리',lion:'사자'},PET_ORDER=['dog','tiger','cat','rabbit','bear','panda','fox','hamster','chick','lion'];
var SAME={};

/* ---------- 도구 ---------- */
var DOW=['일','월','화','수','목','금','토'];
var WD={'일':0,'월':1,'화':2,'수':3,'목':4,'금':5,'토':6};
function $(s){return document.querySelector(s);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function t12(t){var p=t.split(':');return ((+p[0])%12||12)+':'+p[1];}
function ap(t){return +t.split(':')[0]<12?'오전':'오후';}
function t12ap(t){return ap(t)+' '+t12(t);}
/* 시간 칸: 기기 시계 창 대신 앱 안의 시계 모양 고르기 창(확인·취소 단추 있음). 화면에 시간 칸이 생기면 자동으로 바꿔요 */
function upTimes(root){
  (root||document).querySelectorAll('input[type="time"]').forEach(function(x){
    var bt=document.createElement('button'),lab=x.getAttribute('aria-label')||'',v=/^\d\d:\d\d$/.test(x.value)?x.value:'';
    [].forEach.call(x.attributes,function(a){if(['type','value','min','max','step','aria-label'].indexOf(a.name)<0)bt.setAttribute(a.name,a.value);});
    bt.type='button';bt.className=(x.className?x.className+' ':'')+'tpick';bt.value=v;
    bt.setAttribute('data-act','tp-open');bt.setAttribute('data-blank',/끝/.test(lab)?'끝 시각':'시작 시각');bt.setAttribute('data-lab',lab);
    tpShow(bt);x.parentNode.replaceChild(bt,x);
  });
}
function tpShow(bt){var v=bt.value;bt.textContent=v?t12ap(v):bt.getAttribute('data-blank');bt.classList.toggle('is-empty',!v);bt.setAttribute('aria-label',bt.getAttribute('data-lab')+': '+(v?t12ap(v):'비어 있음'));}
if(window.MutationObserver)new MutationObserver(function(ms){for(var i=0;i<ms.length;i++)if(ms[i].addedNodes.length){upTimes();return;}}).observe(document.documentElement,{childList:true,subtree:true});
/* 기간 상자를 누르면 뜨는 날짜 고르기 창 */
/* 당겨서 새로고침: 맨 위에서 아래로 당겼다 놓으면 짧게는 가족 내용만, 길게는 앱 전체를 새로 받아요(아이폰 홈 화면 앱용) */
(function(){
  var y0=null,dy=0,el=null,SHORT=70,LONG=170;
  function bar(){if(!el){el=document.createElement('div');el.className='ptr';el.setAttribute('aria-hidden','true');document.body.appendChild(el);}return el;}
  function show(d){var b=bar(),h=Math.min(d,LONG+40);b.style.transform='translate(-50%,'+(h-56)+'px)';b.style.opacity=Math.min(1,d/SHORT);
    b.textContent=d>=LONG?'놓으면 앱 전체 새로고침':(d>=SHORT?'놓으면 가족 내용 새로 받기 · 더 당기면 전체':'당겨서 새로 받기');b.classList.toggle('is-long',d>=LONG);b.classList.toggle('is-ready',d>=SHORT);}
  function hide(){if(el){el.style.transform='translate(-50%,-60px)';el.style.opacity=0;}}
  document.addEventListener('touchstart',function(e){
    y0=null;dy=0;
    if(e.touches.length!==1||window.scrollY>0||state.modal||TP||DP)return;
    if(e.target.closest&&e.target.closest('.wheel,.modal,.tp-wrap,input,textarea,select,[data-drag]'))return;
    y0=e.touches[0].clientY;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(y0==null)return;
    var d=e.touches[0].clientY-y0;
    if(d<=0||window.scrollY>0){dy=0;hide();return;}
    dy=d*0.6;show(dy);
  },{passive:true});
  document.addEventListener('touchend',function(){
    if(y0==null)return;var d=dy;y0=null;dy=0;hide();
    if(d>=LONG){toast('앱 전체를 새로고침해요.');
      (window.caches?caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x);}));}):Promise.resolve())
        .then(function(){setTimeout(function(){location.reload();},300);},function(){location.reload();});}
    else if(d>=SHORT){
      if(!GH.cfg){renderAll(true);toast('새로 받았어요.');return;}
      syncNow().then(function(){renderAll(true);toast(GH.status==='auth'?'구글 연결이 끝났어요. 화면을 한 번 눌러 다시 연결해 주세요.':'가족 내용을 새로 받았어요.');},function(){toast('새로 받지 못했어요. 인터넷 연결을 확인해 주세요.');});
    }
  },{passive:true});
})();
var DP=null;
function dpOpen(which){
  var r=state.rngNow||{from:ymd(today()),to:''},cur=which==='to'?(r.to||r.from):r.from;
  DP={which:which,from:r.from,to:r.to,pick:cur,cal:cur.slice(0,7)};
  var o=document.getElementById('dp');if(!o){o=document.createElement('div');o.id='dp';o.className='tp-wrap';document.body.appendChild(o);}
  o.hidden=false;dpDraw();var ok=document.getElementById('dp-ok');if(ok)ok.focus();
}
function dpDraw(){
  var o=document.getElementById('dp'),p=DP.cal.split('-'),y=+p[0],mo=+p[1]-1,first=new Date(y,mo,1),n=new Date(y,mo+1,0).getDate(),t0=ymd(today()),h='';
  for(var i=0;i<first.getDay();i++)h+='<span></span>';
  for(var d=1;d<=n;d++){var k=ymd(new Date(y,mo,d)),dis=DP.which==='to'&&k<DP.from,inr=DP.which==='to'&&k>DP.from&&k<DP.pick;
    h+='<button type="button" class="gc-d'+(k===DP.pick?' on':'')+(inr?' in':'')+(k===t0?' is-today':'')+'" data-act="dp-pick" data-v="'+k+'"'+(dis?' disabled':'')+' aria-pressed="'+(k===DP.pick)+'">'+d+'</button>';}
  var pk=fromYmd(DP.pick);
  o.innerHTML='<div class="tp-box dp-box" role="dialog" aria-modal="true" aria-label="'+(DP.which==='to'?'끝 날':'시작 날')+' 고르기">'
    +'<p class="tp-title">'+(DP.which==='to'?'끝 날':'시작 날')+' 고르기</p><p class="dp-sel">'+fmtMD(pk)+'('+DOW[pk.getDay()]+')</p>'
    +'<div class="gc-top"><button type="button" class="gc-mv" data-act="dp-mv" data-v="-1" aria-label="이전 달">‹</button><b>'+y+'년 '+(mo+1)+'월</b><button type="button" class="gc-mv" data-act="dp-mv" data-v="1" aria-label="다음 달">›</button></div>'
    +'<div class="gc-grid">'+DOW.map(function(w){return '<span class="gc-w">'+w+'</span>';}).join('')+h+'</div>'
    +'<div class="row-btns end">'+(DP.which==='to'?'<button type="button" class="btn" data-act="dp-one">하루로</button>':'')+'<button type="button" class="btn" data-act="dp-cancel">취소</button><button type="button" class="btn btn-primary" data-act="dp-ok" id="dp-ok">확인</button></div></div>';
}
function dpClose(){var o=document.getElementById('dp');if(o){o.hidden=true;o.innerHTML='';}var w=DP&&DP.which;DP=null;var b=document.getElementById(w==='to'?'ev-to-box':'ev-from-box');if(b)b.focus();}
function dpApply(from,to){
  var f=fromYmd(from);dpClose();
  state.rng={from:from,to:to&&to>from?to:''};state.selDay=from;state.month=new Date(f.getFullYear(),f.getMonth(),1);renderAll(true);
  var b=document.getElementById('ev-from-box');if(b)b.scrollIntoView({block:'nearest'});
}
document.addEventListener('click',function(e){
  var o=document.getElementById('dp');
  if(DP&&o&&e.target===o){dpClose();return;}
  var b=e.target.closest&&e.target.closest('[data-act^="dp-"]');if(!b)return;
  e.stopPropagation();
  var a=b.getAttribute('data-act'),v=b.getAttribute('data-v');
  if(a==='dp-open'){dpOpen(b.getAttribute('data-which'));return;}
  if(!DP)return;
  if(a==='dp-pick'){DP.pick=v;dpDraw();}
  else if(a==='dp-mv'){var q=DP.cal.split('-');DP.cal=ymd(new Date(+q[0],+q[1]-1+(+v),1)).slice(0,7);dpDraw();}
  else if(a==='dp-cancel')dpClose();
  else if(a==='dp-one')dpApply(DP.from,'');
  else if(a==='dp-ok'){if(DP.which==='to')dpApply(DP.from,DP.pick);else dpApply(DP.pick,DP.to&&DP.to>DP.pick?DP.to:'');}
},true);
document.addEventListener('keydown',function(e){if(DP&&e.key==='Escape'){e.stopImmediatePropagation();dpClose();}},true);
var TP=null;
function tpOpen(bt){
  var v=bt.value;
  if(!v){var st=bt.parentNode.querySelector('.tpick:not(.is-empty)');v=st&&st!==bt?st.value:'';
    if(v){var mm=toMin(v)+60;v=('0'+Math.min(23,Math.floor(mm/60))).slice(-2)+':'+('0'+mm%60).slice(-2);}else v='15:00';}
  var p=v.split(':');TP={el:bt,h:+p[0],m:+p[1],mode:'h'};
  var o=document.getElementById('tp');if(!o){o=document.createElement('div');o.id='tp';o.className='tp-wrap';document.body.appendChild(o);}
  o.hidden=false;tpDraw();var ok=document.getElementById('tp-ok');if(ok)ok.focus();
}
function tpDraw(){
  var o=document.getElementById('tp'),mode=TP.mode,face='',ang,inner=false,i,a;
  function btn(val,lab,r,deg,on,cls){a=(deg-90)*Math.PI/180;return '<button type="button" class="tp-n'+(cls||'')+(on?' on':'')+'" data-act="tp-pick" data-v="'+val+'" style="left:'+(50+r*Math.cos(a)).toFixed(2)+'%;top:'+(50+r*Math.sin(a)).toFixed(2)+'%" aria-pressed="'+on+'">'+lab+'</button>';}
  if(mode==='h'){
    /* 바깥 줄 1~12시, 안쪽 줄 13~00시 */
    for(i=1;i<=12;i++)face+=btn(i,i,40,i*30,TP.h===i);
    for(i=1;i<=12;i++){var hv=i===12?0:i+12;face+=btn(hv,i===12?'00':hv,26,i*30,TP.h===hv,' is-in');}
    inner=TP.h===0||TP.h>12;ang=((TP.h%12)||12)*30;
  }else{
    for(i=1;i<=12;i++){var mv=(i%12)*5;face+=btn(mv,('0'+mv).slice(-2),40,i*30,mv===TP.m);}
    ang=(Math.round(TP.m/5)%12||12)*30;
  }
  var cur=('0'+TP.h).slice(-2)+':'+('0'+TP.m).slice(-2);
  o.innerHTML='<div class="tp-box" role="dialog" aria-modal="true" aria-label="'+esc(TP.el.getAttribute('data-lab')||'시각 고르기')+'">'
    +'<p class="tp-title">'+esc(TP.el.getAttribute('data-blank'))+' 고르기</p>'
    +'<div class="tp-top"><span class="tp-ap1">'+ap(cur)+'</span>'
    +'<span class="tp-big"><button type="button" data-act="tp-mode" data-v="h" aria-pressed="'+(mode==='h')+'">'+TP.h+'</button>:<button type="button" data-act="tp-mode" data-v="m" aria-pressed="'+(mode==='m')+'">'+('0'+TP.m).slice(-2)+'</button></span></div>'
    +'<div class="tp-face"><i class="tp-hand'+(inner?' is-in':'')+'" style="transform:rotate('+ang+'deg)"></i><i class="tp-dot"></i>'+face+'</div>'
    +'<p class="tp-hint">'+(mode==='h'?'바깥 줄은 1~12시, 안쪽 줄은 13~00시예요. 시를 누르면 분으로 넘어가요.':'분을 누른 뒤 "확인"을 눌러요. 시를 바꾸려면 "시 다시 고르기"나 위의 시 숫자를 눌러요.')+'</p>'
    +(mode==='m'?'<p class="tp-backrow"><button type="button" class="btn btn-sm tp-back" data-act="tp-mode" data-v="h" id="tp-back">‹ 시 다시 고르기</button></p>':'')+'<div class="row-btns end tp-btns"><button type="button" class="btn tp-clear" data-act="tp-clear">'+(/끝/.test(TP.el.getAttribute('data-blank'))?'끝 시각 없음':(TP.el.id==='ev-t'?'하루 종일로':'시간 지우기'))+'</button><button type="button" class="btn" data-act="tp-cancel">취소</button><button type="button" class="btn btn-primary" data-act="tp-ok" id="tp-ok">확인</button></div></div>';
}
function tpClose(){var o=document.getElementById('tp');if(o){o.hidden=true;o.innerHTML='';}var el=TP&&TP.el;TP=null;if(el&&document.body.contains(el))el.focus();}
function tpSet(v){var el=TP.el;el.value=v;tpShow(el);tpClose();el.dispatchEvent(new Event('change',{bubbles:true}));}
document.addEventListener('click',function(e){
  var o=document.getElementById('tp');
  if(TP&&o&&e.target===o){tpClose();return;}
  var b=e.target.closest&&e.target.closest('[data-act^="tp-"]');if(!b)return;
  var a=b.getAttribute('data-act'),v=b.getAttribute('data-v');
  e.stopPropagation();
  if(a==='tp-open'){tpOpen(b);return;}
  if(!TP)return;
  if(a==='tp-pick'){if(TP.mode==='h'){TP.h=+v;TP.mode='m';}else TP.m=+v;tpDraw();}
  else if(a==='tp-mode'){TP.mode=v;tpDraw();}
  else if(a==='tp-cancel')tpClose();
  else if(a==='tp-clear')tpSet('');
  else if(a==='tp-ok')tpSet(('0'+TP.h).slice(-2)+':'+('0'+TP.m).slice(-2));
},true);
document.addEventListener('keydown',function(e){if(TP&&e.key==='Escape'){e.stopImmediatePropagation();tpClose();}},true);
function toMin(t){var p=t.split(':');return (+p[0])*60+(+p[1]);}
function addDays(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x;}
function ymd(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function fromYmd(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function fmtMD(d){return (d.getMonth()+1)+'월 '+d.getDate()+'일';}
function fmtFull(d){return fmtMD(d)+' '+DOW[d.getDay()]+'요일';}
function fmtDotY(d){return '<span class="nb-yr">'+d.getFullYear()+'.</span>'+('0'+(d.getMonth()+1)).slice(-2)+'.'+('0'+d.getDate()).slice(-2)+'.('+DOW[d.getDay()]+')';}
function fmtDot(d){return d.getFullYear()+'.'+('0'+(d.getMonth()+1)).slice(-2)+'.'+('0'+d.getDate()).slice(-2)+'.('+DOW[d.getDay()]+')';}
function hhmm(d){return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);}
function today(){return new Date();}
function holiday(d){return HOLIDAYS[ymd(d).slice(5)]||'';}
function isSchool(d){var w=d.getDay();return w>=1&&w<=5&&!holiday(d);}
function nextSchool(d){var x=addDays(d,1);while(!isSchool(x))x=addDays(x,1);return x;}
function prevSchool(d){var x=addDays(d,-1);while(!isSchool(x))x=addDays(x,-1);return x;}
function nextWeekday(base,wd){for(var i=0;i<7;i++){var x=addDays(base,i);if(x.getDay()===wd)return x;}return base;}
function uniq(list){var seen={},out=[];list.forEach(function(i){if(!seen[i.text]){seen[i.text]=1;out.push(i);}});return out;}
function clone(o){return JSON.parse(JSON.stringify(o));}
function pinHash(pin){var s='fb1:'+pin,h=0x811c9dc5;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return ('0000000'+h.toString(16)).slice(-8);}
var ICONS={
  sun:'<circle cx="12" cy="12" r="4.2"></circle><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"></path>',
  cloud:'<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5a4 4 0 0 1-.5 8z"></path>',
  rain:'<path d="M7 15a4.2 4.2 0 0 1-.5-8.37A5.6 5.6 0 0 1 17.3 7.7 3.7 3.7 0 0 1 17 15z"></path><path d="M8.5 18l-1 3M12.5 18l-1 3M16.5 18l-1 3"></path>',
  snow:'<path d="M7 15a4.2 4.2 0 0 1-.5-8.37A5.6 5.6 0 0 1 17.3 7.7 3.7 3.7 0 0 1 17 15z"></path><path d="M8 19.5h.01M12 21h.01M16 19.5h.01M12 18h.01"></path>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>',
  unlock:'<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 7.6-1.8"></path>',
  gear:'<circle cx="12" cy="12" r="2.8"></circle><circle cx="12" cy="12" r="6.4"></circle><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M5.4 18.6l2.1-2.1M16.5 7.5l2.1-2.1"></path>',
  left:'<path d="M15 6l-6 6 6 6"></path>',
  right:'<path d="M9 6l6 6-6 6"></path>'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[name]+'</svg>';}
var GRIP='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>';
/* 접히는 칸 제목 바로 옆의 작은 삼각형: 눌러서 펼친다는 표시 */
var TRI='<span class="tri" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2 4h8l-4 5z" fill="currentColor"/></svg></span>';
var CHEV='<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>';

/* ---------- 펫 그림: 알, 알에서 나오는 중, 아기, 어린이, 어른 ---------- */
var PETC={
  dog:{body:'#F2D2A2',dark:'#B9793D',belly:'#FFF6E6',line:'#3A2A1E',egg:'#FBF1DE',rim:'#E3CFA8'},
  tiger:{body:'#F5A23B',dark:'#3B2A1A',belly:'#FFF3DD',line:'#3B2A1A',egg:'#FBD9A0',rim:'#E9B872'},
  cat:{body:'#C9CDD3',dark:'#6F7680',belly:'#FFFFFF',line:'#2E3238',egg:'#EEF0F3',rim:'#C9CDD3',ear:'pointy',tail:'thin',mark:'cat'},
  rabbit:{body:'#FFFFFF',dark:'#E7C9CF',belly:'#FFF1F3',line:'#3A2E30',egg:'#FFF4F6',rim:'#EBCFD5',ear:'long',tail:'puff'},
  bear:{body:'#A8754A',dark:'#6E4628',belly:'#E8C9A4',line:'#2E1E12',egg:'#EBD6BE',rim:'#C9A47E',ear:'round',tail:'short'},
  panda:{body:'#FFFFFF',dark:'#2C2C2C',belly:'#FFFFFF',line:'#2C2C2C',egg:'#F4F4F2',rim:'#CFCFCB',ear:'round',tail:'short',mark:'panda'},
  fox:{body:'#E8823A',dark:'#5A3420',belly:'#FFF6EC',line:'#2E1C12',egg:'#F9DCC3',rim:'#E9A876',ear:'pointy',tail:'bushy',mark:'fox'},
  hamster:{body:'#F1C88F',dark:'#C98F4E',belly:'#FFF8EC',line:'#3A2A1E',egg:'#FBEBD2',rim:'#E8CB9E',ear:'small',tail:'puff',mark:'cheeks'},
  chick:{body:'#FFD84D',dark:'#F29A2E',belly:'#FFF1A8',line:'#3A2A1E',egg:'#FFF6D6',rim:'#EBD38A'},
  lion:{body:'#EDB55A',dark:'#B8642A',belly:'#FFF1D6',line:'#3A2414',egg:'#F8E2BC',rim:'#DDB47A'}
};
/* 강아지와 호랑이 말고는 귀, 꼬리, 무늬를 골라 끼워서 그림 */
function petEars(c){
  var s='';
  if(c.ear==='pointy')s+='<path d="M-35 -100L-27 -135L-8 -119Z" fill="'+c.body+'"/><path d="M35 -100L27 -135L8 -119Z" fill="'+c.body+'"/><path d="M-29 -108L-25 -125L-15 -117Z" fill="#F4B8C0"/><path d="M29 -108L25 -125L15 -117Z" fill="#F4B8C0"/>';
  else if(c.ear==='long')s+='<ellipse cx="-14" cy="-134" rx="9" ry="27" transform="rotate(-8 -14 -134)" fill="'+c.body+'" stroke="'+c.rim+'" stroke-width="1.5"/><ellipse cx="14" cy="-134" rx="9" ry="27" transform="rotate(8 14 -134)" fill="'+c.body+'" stroke="'+c.rim+'" stroke-width="1.5"/><ellipse cx="-14" cy="-132" rx="4" ry="19" transform="rotate(-8 -14 -132)" fill="#F4B8C0"/><ellipse cx="14" cy="-132" rx="4" ry="19" transform="rotate(8 14 -132)" fill="#F4B8C0"/>';
  else if(c.ear==='round')s+='<circle cx="-27" cy="-116" r="12" fill="'+(c.mark==='panda'?c.dark:c.body)+'"/><circle cx="27" cy="-116" r="12" fill="'+(c.mark==='panda'?c.dark:c.body)+'"/>'+(c.mark==='panda'?'':'<circle cx="-27" cy="-115" r="6" fill="'+c.belly+'"/><circle cx="27" cy="-115" r="6" fill="'+c.belly+'"/>');
  else if(c.ear==='small')s+='<circle cx="-27" cy="-113" r="9" fill="'+c.dark+'"/><circle cx="27" cy="-113" r="9" fill="'+c.dark+'"/><circle cx="-27" cy="-112" r="5" fill="#F4B8C0"/><circle cx="27" cy="-112" r="5" fill="#F4B8C0"/>';
  return s;
}
function petHead(k,adult){
  var c=PETC[k],s='';
  /* 병아리: 머리 깃털, 부리 */
  if(k==='chick'){
    s+='<path d="M-6 -122q2 -12 8 -14M2 -122q5 -10 12 -10" stroke="'+c.dark+'" stroke-width="4" stroke-linecap="round" fill="none"/>'
      +'<circle cx="0" cy="-88" r="34" fill="'+c.body+'"/>'
      +(adult?'<path d="M-8 -121q4 -14 8 -4q4 -12 8 -2q6 -8 6 4z" fill="#E2463A"/>':'')
      +'<circle cx="-13" cy="-94" r="4.5" fill="'+c.line+'"/><circle cx="13" cy="-94" r="4.5" fill="'+c.line+'"/><circle cx="-11.5" cy="-95.5" r="1.4" fill="#fff"/><circle cx="14.5" cy="-95.5" r="1.4" fill="#fff"/>'
      +'<path d="M-9 -82l9 -6 9 6 -9 7z" fill="'+c.dark+'"/><path d="M-9 -82h18" stroke="#C4761E" stroke-width="1.2"/>'
      +'<circle cx="-23" cy="-80" r="5" fill="#F2A0A0" opacity=".55"/><circle cx="23" cy="-80" r="5" fill="#F2A0A0" opacity=".55"/>';
    return s;
  }
  /* 사자: 머리 둘레 갈기 */
  if(k==='lion'){
    var r=adult?46:42,pts='';
    for(var i=0;i<16;i++){var a=i/16*Math.PI*2;pts+='<circle cx="'+(Math.cos(a)*r*0.82).toFixed(1)+'" cy="'+(-88+Math.sin(a)*r*0.82).toFixed(1)+'" r="'+(r*0.3).toFixed(1)+'" fill="'+c.dark+'"/>';}
    s+=pts+'<circle cx="-24" cy="-114" r="9" fill="'+c.body+'"/><circle cx="24" cy="-114" r="9" fill="'+c.body+'"/><circle cx="-24" cy="-113" r="4.5" fill="#F6CF95"/><circle cx="24" cy="-113" r="4.5" fill="#F6CF95"/>'
      +'<circle cx="0" cy="-88" r="34" fill="'+c.body+'"/><ellipse cx="0" cy="-76" rx="17" ry="12" fill="'+c.belly+'"/>'
      +'<circle cx="-14" cy="-94" r="4.5" fill="'+c.line+'"/><circle cx="14" cy="-94" r="4.5" fill="'+c.line+'"/><circle cx="-12.5" cy="-95.5" r="1.4" fill="#fff"/><circle cx="15.5" cy="-95.5" r="1.4" fill="#fff"/>'
      +'<path d="M-5 -83h10l-5 5z" fill="'+c.line+'"/><path d="M-6 -73q6 6 12 0" stroke="'+c.line+'" stroke-width="2" stroke-linecap="round" fill="none"/>'
      +'<circle cx="-24" cy="-79" r="5" fill="#F2A0A0" opacity=".5"/><circle cx="24" cy="-79" r="5" fill="#F2A0A0" opacity=".5"/>';
    return s;
  }
  if(c.ear){
    s+=petEars(c)+'<circle cx="0" cy="-88" r="36" fill="'+c.body+'"'+(c.body==='#FFFFFF'?' stroke="'+c.rim+'" stroke-width="1.5"':'')+'/>';
    if(c.mark==='cat')s+='<path d="M0 -123v9M-9 -121l2 8M9 -121l-2 8" stroke="'+c.dark+'" stroke-width="3.5" stroke-linecap="round" fill="none"/>';
    if(c.mark==='fox')s+='<path d="M-36 -86Q-20 -60 0 -66Q20 -60 36 -86Q30 -60 0 -54Q-30 -60 -36 -86Z" fill="'+c.belly+'"/>';
    if(c.mark==='panda')s+='<ellipse cx="-15" cy="-92" rx="10" ry="12" transform="rotate(25 -15 -92)" fill="'+c.dark+'"/><ellipse cx="15" cy="-92" rx="10" ry="12" transform="rotate(-25 15 -92)" fill="'+c.dark+'"/>';
    s+='<ellipse cx="0" cy="-76" rx="17" ry="12" fill="'+c.belly+'"/>';
    if(c.mark==='cheeks')s+='<circle cx="-24" cy="-76" r="11" fill="'+c.belly+'"/><circle cx="24" cy="-76" r="11" fill="'+c.belly+'"/>';
    var eye=c.mark==='panda'?'#fff':c.line;
    s+='<circle cx="-14" cy="-94" r="4.5" fill="'+eye+'"/><circle cx="14" cy="-94" r="4.5" fill="'+eye+'"/>'
      +(c.mark==='panda'?'<circle cx="-14" cy="-94" r="2.6" fill="'+c.line+'"/><circle cx="14" cy="-94" r="2.6" fill="'+c.line+'"/>':'<circle cx="-12.5" cy="-95.5" r="1.4" fill="#fff"/><circle cx="15.5" cy="-95.5" r="1.4" fill="#fff"/>')
      +'<ellipse cx="0" cy="-81" rx="5" ry="3.5" fill="'+(k==='rabbit'||k==='hamster'?'#E58C9A':c.line)+'"/><path d="M-6 -74q6 6 12 0" stroke="'+c.line+'" stroke-width="2" stroke-linecap="round" fill="none"/>'
      +'<circle cx="-24" cy="-79" r="5" fill="#F2A0A0" opacity=".55"/><circle cx="24" cy="-79" r="5" fill="#F2A0A0" opacity=".55"/>';
    if(c.mark==='cat'||k==='rabbit')s+='<path d="M-19 -80h-13M-19 -75l-12 3M19 -80h13M19 -75l12 3" stroke="'+c.line+'" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>';
    return s;
  }
  if(k==='dog'){
    s+='<ellipse cx="-33" cy="-92" rx="13" ry="23" transform="rotate(18 -33 -92)" fill="'+c.dark+'"/><ellipse cx="33" cy="-92" rx="13" ry="23" transform="rotate(-18 33 -92)" fill="'+c.dark+'"/>'
      +'<circle cx="0" cy="-88" r="36" fill="'+c.body+'"/><ellipse cx="14" cy="-96" rx="11" ry="12" fill="#DDAE72"/>';
  }else{
    s+='<circle cx="-26" cy="-118" r="12" fill="'+c.body+'"/><circle cx="26" cy="-118" r="12" fill="'+c.body+'"/><circle cx="-26" cy="-117" r="6" fill="#FFD9A8"/><circle cx="26" cy="-117" r="6" fill="#FFD9A8"/>'
      +'<circle cx="0" cy="-88" r="36" fill="'+c.body+'"/>'
      +'<path d="M0 -123v11M-11 -120l3 10M11 -120l-3 10M-35 -92l9 2M-36 -83h9M35 -92l-9 2M36 -83h-9" stroke="'+c.dark+'" stroke-width="4" stroke-linecap="round" fill="none"/>';
  }
  s+='<ellipse cx="0" cy="-76" rx="17" ry="12" fill="'+c.belly+'"/>'
    +'<circle cx="-14" cy="-94" r="4.5" fill="'+c.line+'"/><circle cx="14" cy="-94" r="4.5" fill="'+c.line+'"/><circle cx="-12.5" cy="-95.5" r="1.4" fill="#fff"/><circle cx="15.5" cy="-95.5" r="1.4" fill="#fff"/>'
    +'<ellipse cx="0" cy="-81" rx="5" ry="3.5" fill="'+c.line+'"/><path d="M-6 -74q6 6 12 0" stroke="'+c.line+'" stroke-width="2" stroke-linecap="round" fill="none"/>'
    +'<circle cx="-24" cy="-79" r="5" fill="#F2A0A0" opacity=".55"/><circle cx="24" cy="-79" r="5" fill="#F2A0A0" opacity=".55"/>';
  if(adult&&k==='tiger')s+='<path d="M-19 -78h-13M-19 -73l-12 3M19 -78h13M19 -73l12 3" stroke="'+c.line+'" stroke-width="1.2" stroke-linecap="round"/>';
  return s;
}
function petBody(k,adult){
  var c=PETC[k],s='';
  var scarf='<path d="M-24 -57q24 11 48 0" stroke="#D2362D" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="0" cy="-49" r="5" fill="#F3D46B"/>';
  if(k==='chick'){
    s+='<path d="M-14 -4v6M-18 4h8M14 -4v6M10 4h8" stroke="'+c.dark+'" stroke-width="3.5" stroke-linecap="round"/>'
      +'<ellipse cx="0" cy="-34" rx="36" ry="32" fill="'+c.body+'"/><ellipse cx="0" cy="-28" rx="21" ry="20" fill="'+c.belly+'"/>'
      +'<ellipse cx="-34" cy="-38" rx="9" ry="16" transform="rotate(25 -34 -38)" fill="#F7C531"/><ellipse cx="34" cy="-38" rx="9" ry="16" transform="rotate(-25 34 -38)" fill="#F7C531"/>';
    return s+(adult?scarf:'');
  }
  if(k==='lion'){
    s+='<path d="M32 -24q28 2 26 -26" stroke="'+c.body+'" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="58" cy="-52" r="8" fill="'+c.dark+'"/>'
      +'<ellipse cx="0" cy="-34" rx="38" ry="33" fill="'+c.body+'"/><ellipse cx="0" cy="-27" rx="22" ry="23" fill="'+c.belly+'"/>'
      +'<ellipse cx="-17" cy="-4" rx="12" ry="7" fill="'+c.body+'"/><ellipse cx="17" cy="-4" rx="12" ry="7" fill="'+c.body+'"/>';
    return s+(adult?scarf:'');
  }
  if(c.ear){
    var edge=c.body==='#FFFFFF'?' stroke="'+c.rim+'" stroke-width="1.5"':'';
    if(c.tail==='thin')s+='<path d="M30 -24q30 0 26 -30q-2 -12 8 -14" stroke="'+c.body+'" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M60 -66q4 -2 6 -1" stroke="'+c.dark+'" stroke-width="8" stroke-linecap="round"/>';
    else if(c.tail==='bushy')s+='<ellipse cx="44" cy="-34" rx="14" ry="27" transform="rotate(35 44 -34)" fill="'+c.body+'"/><ellipse cx="56" cy="-52" rx="7" ry="10" transform="rotate(35 56 -52)" fill="'+c.belly+'"/>';
    else if(c.tail==='puff')s+='<circle cx="34" cy="-18" r="10" fill="'+c.belly+'" stroke="'+c.rim+'" stroke-width="1.5"/>';
    else if(c.tail==='short')s+='<circle cx="35" cy="-22" r="8" fill="'+(c.mark==='panda'?c.dark:c.body)+'"/>';
    s+='<ellipse cx="0" cy="-34" rx="38" ry="33" fill="'+c.body+'"'+edge+'/>';
    if(c.mark==='panda')s+='<ellipse cx="-30" cy="-40" rx="10" ry="17" transform="rotate(20 -30 -40)" fill="'+c.dark+'"/><ellipse cx="30" cy="-40" rx="10" ry="17" transform="rotate(-20 30 -40)" fill="'+c.dark+'"/>';
    if(c.mark==='cat')s+='<path d="M-36 -42q8 1 11 6M36 -42q-8 1 -11 6" stroke="'+c.dark+'" stroke-width="3.5" stroke-linecap="round" fill="none"/>';
    var foot=c.mark==='panda'?c.dark:c.body;
    s+='<ellipse cx="0" cy="-27" rx="22" ry="23" fill="'+c.belly+'"/><ellipse cx="-17" cy="-4" rx="12" ry="7" fill="'+foot+'"'+edge+'/><ellipse cx="17" cy="-4" rx="12" ry="7" fill="'+foot+'"'+edge+'/>';
    if(adult)s+='<path d="M-24 -57q24 11 48 0" stroke="#D2362D" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="0" cy="-49" r="5" fill="#F3D46B"/>';
    return s;
  }
  if(k==='dog')s+='<path d="M32 -28q26 -4 22 -34" stroke="'+c.dark+'" stroke-width="10" stroke-linecap="round" fill="none"/>';
  else s+='<path d="M32 -26q30 -2 24 -38" stroke="'+c.body+'" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M51 -40l9 -2M54 -52l8 2" stroke="'+c.dark+'" stroke-width="4" stroke-linecap="round"/>';
  s+='<ellipse cx="0" cy="-34" rx="38" ry="33" fill="'+c.body+'"/>';
  if(k==='tiger')s+='<path d="M-36 -44q8 1 11 7M-37 -30q8 0 11 5M36 -44q-8 1 -11 7M37 -30q-8 0 -11 5" stroke="'+c.dark+'" stroke-width="4" stroke-linecap="round" fill="none"/>';
  s+='<ellipse cx="0" cy="-27" rx="22" ry="23" fill="'+c.belly+'"/><ellipse cx="-17" cy="-4" rx="12" ry="7" fill="'+c.body+'"/><ellipse cx="17" cy="-4" rx="12" ry="7" fill="'+c.body+'"/>';
  if(adult&&k==='dog')s+='<path d="M-24 -57q24 11 48 0" stroke="#D2362D" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="0" cy="-49" r="5" fill="#F3D46B"/>';
  return s;
}
function petSVG(k,stage){
  if(!PETC[k])k='dog';
  var c=PETC[k],inner='<ellipse cx="0" cy="0" rx="46" ry="7" fill="#000" opacity=".08"/>';
  if(stage===0){
    inner+='<ellipse cx="0" cy="-50" rx="38" ry="50" fill="'+c.egg+'" stroke="'+c.rim+'" stroke-width="2"/>'
      +(k==='chick'?'':k==='dog'||k==='lion'||c.ear?'<circle cx="-14" cy="-68" r="8" fill="'+(c.ear?c.dark:'#B9793D')+'" opacity=".75"/><circle cx="14" cy="-42" r="10" fill="'+(c.ear?c.dark:'#B9793D')+'" opacity=".75"/><circle cx="-12" cy="-24" r="6" fill="'+(c.ear?c.dark:'#B9793D')+'" opacity=".75"/>'
        :'<path d="M-30 -66q12 4 17 14M-34 -40q12 2 17 10M30 -62q-12 4 -17 14M33 -36q-12 2 -17 10" stroke="#3B2A1A" stroke-width="5" stroke-linecap="round" fill="none"/>');
  }else if(stage===1){
    inner+='<g transform="translate(0,30) scale(.8)">'+petHead(k,false)+'</g>'
      +'<path d="M-40 -36l10 10 10 -10 10 10 10 -10 10 10 10 -10 10 10 10 -10Q44 4 0 4Q-44 4 -40 -36Z" fill="'+c.egg+'" stroke="'+c.rim+'" stroke-width="2" stroke-linejoin="round"/>';
  }else{
    inner+='<g transform="scale('+[0,0,.66,.84,1][stage]+')">'+petBody(k,stage===4)+petHead(k,stage===4)+'</g>';
  }
  return '<svg viewBox="-70 -140 140 150" role="img" aria-label="'+PET_NAME[k]+', '+STAGE_NAME[stage]+'">'+inner+'</svg>';
}
function stickerSVG(k){
  if(PETC[k]&&PETC[k].ear){var c=PETC[k];return '<svg viewBox="-46 -148 92 92" aria-hidden="true"><circle cx="0" cy="-102" r="45" fill="'+c.egg+'" stroke="'+c.rim+'"/><g transform="translate(0,-102) scale(.78) translate(0,92)">'+petHead(k,false)+'</g></svg>';}
  if(k==='tiger')return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#F5A23B"/><path d="M12 2.5v4.5M7.6 3.8l1.4 3.8M16.4 3.8l-1.4 3.8" stroke="#3B2A1A" stroke-width="1.6" stroke-linecap="round"/><circle cx="8.5" cy="12" r="1.3" fill="#3B2A1A"/><circle cx="15.5" cy="12" r="1.3" fill="#3B2A1A"/><ellipse cx="12" cy="16" rx="3.6" ry="2.6" fill="#FFF3DD"/><ellipse cx="12" cy="15" rx="1.2" ry=".9" fill="#3B2A1A"/></svg>';
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#FBF1DE" stroke="#B9793D"/><ellipse cx="12" cy="15" rx="4.5" ry="3.6" fill="#B9793D"/><circle cx="7" cy="11.2" r="1.9" fill="#B9793D"/><circle cx="10.2" cy="8" r="1.9" fill="#B9793D"/><circle cx="13.8" cy="8" r="1.9" fill="#B9793D"/><circle cx="17" cy="11.2" r="1.9" fill="#B9793D"/></svg>';
}

/* ---------- 알림장 글 읽기: 줄별로 나누고 요일, 기한, 종류를 알아냅니다 ---------- */
function seqSplit(t){
  var idx=[],from=0,n=1;
  while(n<40){
    var m=new RegExp('(^|[^0-9])'+n+'\\s*[.)](?![0-9])').exec(t.slice(from));
    if(!m)break;
    var p=from+m.index+m[1].length;
    idx.push(p);from=p+String(n).length+1;n++;
  }
  if(idx.length<2)return [t];
  return idx.map(function(p,i){return t.slice(p,i+1<idx.length?idx[i+1]:t.length).trim();});
}
function supplyNames(text){
  var s=text.replace(/^내일\s*/,''),m=s.match(/준비물\s*[:：]\s*(.+)$/);
  if(m)s=m[1];
  else s=s.replace(/\s*(을|를)?\s*(꼭\s*)?(가져오|가져옵|가져와|챙겨|챙기|지참).*$/,'');
  s=s.replace(/^.*?(시간|수업)에\s*/,'');
  var out=s.split(/\s*[,、]\s*/).map(function(x){return x.trim();}).filter(Boolean);
  return out.length?out:[text];
}
function parseItem(raw,base){
  var text=raw,date=null,due=null,m;
  if((m=text.match(/^[\(\[（<]\s*([월화수목금토일])(?:요일)?\s*[\)\]）>]\s*/))){date=nextWeekday(base,WD[m[1]]);text=text.slice(m[0].length);}
  else if((m=text.match(/^[\(\[（]\s*(\d{1,2})\s*[\/.]\s*(\d{1,2})[^\)\]）]*[\)\]）]\s*/))){date=new Date(base.getFullYear(),+m[1]-1,+m[2]);text=text.slice(m[0].length);}
  else if((m=text.match(/^(\d{1,2})월\s*(\d{1,2})일(?:\s*\(?[월화수목금토일]\)?)?\s*[:：]?\s*/))){date=new Date(base.getFullYear(),+m[1]-1,+m[2]);text=text.slice(m[0].length);}
  else if(/^내일/.test(text))date=nextSchool(base);
  if((m=text.match(/([월화수목금토일])요일\s*까지/)))due=nextWeekday(base,WD[m[1]]);
  else if(/내일\s*까지/.test(text))due=nextSchool(base);
  else if((m=text.match(/(\d{1,2})일\s*까지/)))due=new Date(base.getFullYear(),base.getMonth(),+m[1]);
  var bring=/(가져오|가져옵|가져와|준비물|챙겨|챙기|지참)/.test(text);
  var hw=/(쓰기|풀기|풀어|읽기|읽고|적기|적어|해오기|해 오기|외우|연습|숙제|복습|예습|완성|조사|일기|독서|낭독)/.test(text);
  var guide=/(어요|아요|해요|합시다|주세요|않기|조심|안전)[.!~\s]*$/.test(text);
  var later=date&&ymd(date)!==ymd(base),kind;
  if(bring){kind='supply';if(!date)date=nextSchool(base);}
  else if(later)kind='note';
  else if(due||hw)kind='todo';
  else if(guide)kind='info';
  else kind='todo';
  return {raw:raw,text:text.trim(),kind:kind,date:date?ymd(date):null,due:due?ymd(due):null};
}
/* 꼭지형 안내장(■ 등으로 시작하는 제목 줄 + 설명 문단): 꼭지마다 한 묶음으로 보고 날짜, 핵심 항목(장소·의상 등), 준비물만 뽑아요 */
var SEC_RE=/^[■□◆◇▶▷►●○★☆◎◈▣♣♠♥◐◑]\s*/;
var SUP_WORDS=['실내화 주머니','실내화 가방','실내화','물통','텀블러','개인컵','체육복','우산','우비','수저세트','수저','양치세트','앞치마','토시','리코더','멜로디언','줄넘기','색연필','크레파스','사인펜','가위','딱풀','공책','필통','모자','장갑','목도리','마스크','여벌옷','수건','돗자리','도시락','간식','수영복','수모','물안경','악보','이름표','독서록'];
var SUP_SAME={'실내화 가방':'실내화 주머니'};
function noEmoji(s){return String(s).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu,'').replace(/\s{2,}/g,' ').trim();}
function secDate(mo,d,base){var x=new Date(base.getFullYear(),mo-1,d);if((x-base)/864e5<-120)x=new Date(base.getFullYear()+1,mo-1,d);return x;}
function secHead(head,base){
  var m=head.match(/(\d{1,2})\s*[\/.]\s*(\d{1,2})\s*(?:\([^)]*\))?\s*(?:[~∼\-–]\s*(?:(\d{1,2})\s*[\/.]\s*)?(\d{1,2})\s*(?:\([^)]*\))?)?/)
    ||head.match(/(\d{1,2})월\s*(\d{1,2})일\s*(?:\([^)]*\))?\s*(?:[~∼\-–]\s*(?:(\d{1,2})월\s*)?(\d{1,2})일\s*(?:\([^)]*\))?)?/);
  if(!m)return {title:noEmoji(head)};
  var a=secDate(+m[1],+m[2],base),b=m[4]?secDate(+(m[3]||m[1]),+m[4],base):null;
  if(b&&b<a)b=null;
  return {from:a,to:b,title:noEmoji(head.replace(m[0],'')).replace(/^[\s:：\-–]+/,'')};
}
function secItems(head,body,base){
  var h=secHead(head,base),kv=[],stars=[],sup=[],keySup=[];
  body.forEach(function(l){
    var t=noEmoji(l.replace(/^[-•·]\s*/,'')),m=t.match(/^\[?\s*([가-힣A-Za-z ]{1,8}?)\s*(?:안내)?\s*[:：]\s*(.+?)\]?$/);
    if(m&&!/[.!?]$/.test(m[1])){var k=m[1].trim(),v=m[2].trim();if(/^(의상|복장|준비물|지참물|준비)$/.test(k))keySup.push(k==='준비물'||k==='지참물'||k==='준비'?v:k+': '+v);else kv.push(k+': '+v);return;}
    if(/^[*※]/.test(t)){stars.push(t.replace(/^[*※]\s*/,'').replace(/\s*(입니다|합니다|드립니다|됩니다)[.!]*$/,'').replace(/[.!]+$/,''));}
  });
  body.join(' ').split(/(?<=[.!?])\s+|\n/).forEach(function(sen){
    if(!/(담아|보내|가져|챙겨|챙기|지참|준비|넣어|들고)/.test(sen))return;
    var hits=[];
    SUP_WORDS.forEach(function(w){var re=new RegExp(w.replace(/ /g,'\\s*')+'(?![가-힣])|'+w.replace(/ /g,'\\s*')+'(?=[와과을를이가은는도에랑만으])','g'),x;while((x=re.exec(sen))){hits.push({i:x.index,w:SUP_SAME[w]||w,len:w.length});}});
    hits.sort(function(p,q){return p.i-q.i||q.len-p.len;});
    var cover=-1;hits.forEach(function(x){if(x.i<cover)return;cover=x.i+x.len;if(sup.indexOf(x.w)<0)sup.push(x.w);});
  });
  /* "실내화 주머니"가 있으면 같은 자리의 "실내화"는 따로 둬요 (실내화 자체도 챙겨야 해서) */
  var supText=keySup.concat(keySup.length?[]:[]).concat(sup).join(', ');
  var span=h.to?' ('+(h.from.getMonth()+1)+'/'+h.from.getDate()+'~'+(h.to.getMonth()+1)+'/'+h.to.getDate()+')':'';
  var text=(h.title||'안내')+span+(kv.length?' · '+kv.join(' · '):'')+(stars.length?' · '+stars.join(' · '):'');
  var raw=head+(body.length?'\n'+body.join('\n'):'');
  var items=[{raw:raw,text:text,kind:h.from?'note':'info',date:h.from?ymd(h.from):null,due:null,sec:1}];
  if(supText&&h.from){
    var d=new Date(h.from),end=h.to||h.from,n=0;
    while(d<=end&&n<7){items.push({raw:raw,text:supText,kind:'supply',date:ymd(d),due:null,sec:1});d=addDays(d,1);n++;}
  }
  return items;
}
function parseNotice(text,base){
  var found=null,lines=String(text).replace(/\r/g,'').split('\n').map(function(l){return l.trim();}).filter(Boolean);
  lines=lines.filter(function(l){
    var m=l.match(/^(\d{1,2})월\s*(\d{1,2})일\s*(?:\(?[월화수목금토일]\)?(?:요일)?)?\s*(알림장)?$/);
    if(m){found=new Date(base.getFullYear(),+m[1]-1,+m[2]);return false;}
    if(/^(알림장|하이톡 공유|오늘의 안전 수칙)$/.test(l))return false;
    if(l.length<14&&/선생님$/.test(l))return false;
    return true;
  });
  if(found)base=found;
  /* 꼭지형 안내장이면 꼭지마다 묶어요 */
  if(lines.some(function(l){return SEC_RE.test(l);})){
    var pre=[],secs=[],cur=null;
    lines.forEach(function(l){if(SEC_RE.test(l)){cur={head:l.replace(SEC_RE,''),body:[]};secs.push(cur);}else if(cur)cur.body.push(l);else pre.push(l);});
    var out=[];
    if(pre.length)out=parseNotice(pre.join('\n'),base).items;
    secs.forEach(function(sc){out=out.concat(secItems(sc.head,sc.body,base));});
    return {date:found?ymd(found):null,items:out};
  }
  if(lines.length===1)lines=seqSplit(lines[0]);
  var items=lines.map(function(l){return l.replace(/^\s*(?:\d{1,2}\s*[.)]|[①-⑳]|[-•·*])\s*/,'').trim();}).filter(Boolean).map(function(l){return parseItem(l,base);});
  return {date:found?ymd(found):null,items:items};
}
function kindLabel(it){
  if(it.kind==='todo')return it.due?DOW[fromYmd(it.due).getDay()]+'요일까지':'할 일';
  if(it.kind==='note')return DOW[fromYmd(it.date).getDay()]+'요일';
  if(it.kind==='supply')return DOW[fromYmd(it.date).getDay()]+'요일 준비물';
  return '안내';
}

/* ---------- 연결 전에 보이는 예시 ---------- */
function demoDB(){
  var d=today();
  function plan(dismiss,after,home,sup,prog){
    var items=[{t:'08:40',end:dismiss,kind:'school',title:'등교',nowTitle:'학교',hideEnd:true,note:'수업'},{t:dismiss,kind:'school',title:'하교'}].concat(after);
    items.push({t:home,kind:'home',title:'집 도착'});
    return {supplies:sup||[],program:prog||null,items:items};
  }
  var eng=[{t:'15:40',kind:'move',title:'영어학원 가는 길',note:'학원 버스'},{t:'16:00',end:'17:30',kind:'academy',title:'영어학원'}];
  var piano=[{t:'15:30',end:'16:20',kind:'academy',title:'피아노'}];
  var art={t:'14:00',end:'15:20',kind:'after',title:'방과후 미술',note:'미술실'};
  var care={t:'13:00',end:'16:30',kind:'care',title:'돌봄교실'};
  var swim=[{t:'16:30',kind:'move',title:'수영장 가는 길',note:'셔틀버스'},{t:'16:40',end:'17:40',kind:'academy',title:'수영'}];
  var sa=['수학 문제집','독서 20분'],sb=['한글 쓰기','독서 15분'];
  var family={version:1,pin:pinHash('0000'),
    kids:[{id:'a',name:'첫째',grade:'3학년',color:'pink'},{id:'b',name:'둘째',grade:'1학년',color:'navy'}],
    daily:{a:['물통','실내화'],b:['물통']},
    days:{
      a:{1:plan('13:50',[art].concat(eng),'17:50',['체육복'],{title:'미술',start:'14:00',place:'미술실'}),2:plan('14:40',piano,'16:40',['리코더']),3:plan('13:50',eng,'17:50'),4:plan('14:40',piano,'16:40'),5:plan('13:50',eng,'17:50')},
      b:{1:plan('12:50',[care].concat(swim),'17:50',['실내화 주머니']),2:plan('12:50',[care],'16:40'),3:plan('12:50',[care].concat(swim),'17:50'),4:plan('12:50',[care],'16:40'),5:plan('12:50',[care].concat(swim),'17:50')}
    },
    study:{a:{1:sa,2:sa,3:sa,4:sa,5:sa,6:['일기'],0:['독서 20분']},b:{1:sb,2:sb,3:sb,4:sb,5:sb}},
    subjects:{'수학':'#E2C21F','독서':'#4BA3E3','한글':'#4CAF50','일기':'#E05252'},
    info:[{id:'d1',kind:'학교',who:'a',title:'초등학교',lines:'담임 선생님: \n교무실 전화: '},{id:'d2',kind:'학원',who:'',title:'학원',lines:'선생님: \n연락처: \n시간: '}],
    rewards:{a:{pet:'dog'},b:{pet:'tiger'}},
    calendar:[{id:'c1',d:ymd(new Date(d.getFullYear(),d.getMonth(),12)),t:'가족 모임'},
      {id:'c2',d:ymd(new Date(d.getFullYear(),d.getMonth(),19)),t:'치과 검진',who:'b'},
      {id:'c3',d:ymd(new Date(d.getFullYear(),d.getMonth(),30)),end:ymd(new Date(d.getFullYear(),d.getMonth()+1,24)),t:'방학',who:'a'},
      {id:'c4',d:ymd(new Date(d.getFullYear(),d.getMonth()+1,5)),end:ymd(new Date(d.getFullYear(),d.getMonth()+1,9)),t:'가족 여행'},
      {id:'c5',d:ymd(new Date(d.getFullYear(),d.getMonth()+3,2)),t:'새 학기 시작'}]
  };
  var nd=isSchool(d)?d:prevSchool(d),notices={a:{},b:{}};
  notices.a[ymd(nd)]=parseNotice('1. 수학익힘 46~47쪽 풀기\n2.(금)받아쓰기 시험\n3. 내일 리코더 가져오기\n4. 계단에서 뛰지 않아요',nd).items;
  var lm=ymd(new Date(d.getFullYear(),d.getMonth()-1,1)).slice(0,7),lm2=ymd(new Date(d.getFullYear(),d.getMonth()-2,1)).slice(0,7),hist={a:{},b:{}};
  hist.a[lm]={pet:'rabbit',points:34};hist.a[lm2]={pet:'cat',points:22};hist.b[lm]={pet:'bear',points:15};
  var st={growth:{a:{},b:{}},checks:{},rewards:{a:{points:12,stickers:{},care:{},ok:{},month:ymd(d).slice(0,7),history:hist.a},b:{points:4,stickers:{},care:{},ok:{},month:ymd(d).slice(0,7),history:hist.b}}};
  st.growth.a[ymd(d)]={h:128.8,w:25.5};st.growth.b[ymd(d)]={h:123.7,w:24.0};
  /* 이번 달에 지나간 평일에는 스티커가 찍혀 있는 모습 */
  for(var x=new Date(d.getFullYear(),d.getMonth(),1),i=0;ymd(x)<ymd(d);x=addDays(x,1)){
    if(!isSchool(x))continue;
    st.rewards.a.stickers[ymd(x)]=st.rewards.a.ok[ymd(x)]=1;
    if(i++%2===0)st.rewards.b.stickers[ymd(x)]=st.rewards.b.ok[ymd(x)]=1;
  }
  return {family:family,notices:notices,state:st};
}
function emptyFile(file){return file==='notices'?{}:{checks:{},rewards:{}};}

/* ---------- 저장: 이 기기, 그리고 비공개 데이터 저장소 ---------- */
var store={
  get:function(k,f){try{var v=localStorage.getItem(k);return v==null?f:JSON.parse(v);}catch(e){return f;}},
  set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}},
  del:function(k){try{localStorage.removeItem(k);}catch(e){}}
};
/* APP_VER: 내부 배포 번호(index.html의 app.js?v= 숫자와 같게, 배포마다 1씩 올림)
   APP_V: 화면 오른쪽 아래에 보이는 버전. 큰변화.기능추가.수정 (수정 1.0.1, 새 기능 1.1.0, 큰 개편 2.0.0) */
var APP_VER='104',APP_V='2.2.4';
var GH={cfg:store.get('fb.gh',null),sha:{},etag:{},busy:false,status:'',last:null};
var OPS=GH.cfg?store.get('fb.ops',[]):[];
var DB=(GH.cfg&&store.get('fb.db',null))||demoDB();
/* 이 기기의 용도(아이용, 홈 화면 보기 전용)와 부모 화면 자동 잠금 시간. 기기마다 따로 저장합니다 */
var ROLE=store.get('fb.role','kid'),LOCK_SET=store.get('fb.lock',null);
/* 아이용은 아이 화면, 부모용과 보기용은 잠겨 있을 때 보기 전용 화면. 부모용은 따로 정하지 않으면 자동으로 잠기지 않습니다 */
function baseMode(){return ROLE==='kid'?'kid':'view';}
function lockMin(){return LOCK_SET!=null?LOCK_SET:(ROLE==='parent'?0:5);}
function stillOpen(){var at=store.get('fb.unlocked',0),m=lockMin();return !!at&&(m===0||Date.now()-at<m*60000);}
var KEEP=(function(){try{return JSON.parse(sessionStorage.getItem('fb.keep'))||{};}catch(e){return {};}})();
var state={mode:stillOpen()?'parent':baseMode(),view:KEEP.view||'home',kid:store.get('fb.kid','a'),pkid:KEEP.pkid||'both',fakeMin:null,fakeStage:null,open:{},month:null,year:null,selDay:null,
  draft:null,modal:null,acc:{},ynote:{},weekOff:0,dayDate:KEEP.day||null,editInfo:null,editCard:null,delArm:null,images:{},happy:null,justDone:null,noFamily:false,dirty:false,real:!!(GH.cfg&&store.get('fb.db',null))};
function persist(){if(GH.cfg){store.set('fb.db',DB);store.set('fb.ops',OPS);}}

function prog(d,kid){d.rewards=d.rewards||{};var r=d.rewards[kid]=d.rewards[kid]||{};r.points=r.points||0;r.stickers=r.stickers||{};r.care=r.care||{};r.ok=r.ok||{};return r;}
function pruneChecks(d){var limit=ymd(addDays(today(),-62));Object.keys(d.checks).forEach(function(k){var m=k.match(/\d{4}-\d{2}-\d{2}/);if(m&&m[0]<limit)delete d.checks[k];});}
/* 바꾼 내용 한 건을 어떤 바탕 위에든 다시 적용할 수 있게 적어 둡니다. 여러 기기가 동시에 써도 서로 덮어쓰지 않습니다 */
function applyOp(d,op){
  var t=op.type,r,i;
  if(t==='check'){d.checks=d.checks||{};if(op.on)d.checks[op.key]=1;else delete d.checks[op.key];pruneChecks(d);}
  else if(t==='confirm'){
    r=prog(d,op.kid);
    if(op.on){r.ok[op.day]=1;r.stickers[op.day]=1;}
    else if(!(r.care[op.day]&&r.care[op.day].food)){delete r.ok[op.day];delete r.stickers[op.day];}
  }
  else if(t==='care'){r=prog(d,op.kid);if(!r.month)r.month=op.day.slice(0,7);r.care[op.day]=r.care[op.day]||{};if(!r.care[op.day][op.care]){r.care[op.day][op.care]=1;r.points++;}}
  else if(t==='pet-set'){r=prog(d,op.kid);r.pet=op.pet;}
  /* 키·몸무게 기록. 날짜마다 하나, 같은 날짜는 덮어씀 */
  else if(t==='growth'){d.growth=d.growth||{};var gk=d.growth[op.kid]=d.growth[op.kid]||{};if(op.del)delete gk[op.day];else gk[op.day]={h:op.h,w:op.w};}
  else if(t==='pet-new'){
    /* 지난달 펫은 앨범에 넣고, 새 펫은 알부터 */
    r=prog(d,op.kid);
    if(op.v2){
      /* 다 자란 펫만 보냅니다. 다른 기기가 같은 일을 먼저 했으면(점수가 0으로 돌아와 있음) 건너뜁니다 */
      if(stageOf(r.points||0)<STAGE_AT.length-1)return;
      r.history=r.history||{};
      var hk=r.month||op.month,hn=2;
      while(r.history[hk])hk=(r.month||op.month)+'-'+(hn++);
      r.history[hk]={pet:r.pet||op.prev,points:r.points};
      r.pet=op.pet;r.points=0;r.month=op.month;
    }else{
      if(r.month===op.month)return;
      if(r.month){r.history=r.history||{};r.history[r.month]={pet:r.pet||op.prev,points:r.points};}
      r.pet=op.pet;r.points=0;r.month=op.month;
    }
  }
  else if(t==='notice'){d[op.kid]=d[op.kid]||{};d[op.kid][op.day]=op.items;}
  else if(t==='info-save'){d.info=d.info||[];for(i=0;i<d.info.length;i++)if(d.info[i].id===op.card.id)break;d.info[i]=op.card;}
  else if(t==='info-order'){
    var pos={};op.ids.forEach(function(id,k){pos[id]=k;});
    d.info=(d.info||[]).map(function(c,k){return {c:c,k:pos[c.id]!==undefined?pos[c.id]:1000+k};}).sort(function(a,b2){return a.k-b2.k;}).map(function(x){return x.c;});
  }
  else if(t==='info-del'){d.info=(d.info||[]).filter(function(c){return c.id!==op.id;});}
  else if(t==='kid'){(d.kids||[]).forEach(function(k){if(k.id===op.id)k[op.field]=op.value;});}
  /* 아이 추가·지우기. 가족 파일(family)·알림장(notices)·기록(state)에 따로 적용 */
  else if(t==='family-set'){Object.keys(op.fields).forEach(function(k){d[k]=op.fields[k];});}
  else if(t==='kid-add'){d.kids=d.kids||[];if(!d.kids.some(function(k){return k.id===op.kid.id;})&&d.kids.length<MAX_KIDS)d.kids.push(op.kid);}
  else if(t==='kid-del-f'){
    var id=op.id;d.kids=(d.kids||[]).filter(function(k){return k.id!==id;});
    ['days','study','chores','daily','changes','tweaks','rewards'].forEach(function(f){if(d[f])delete d[f][id];});
    (d.info||[]).forEach(function(c){if(c.who===id)c.who='';});
    d.calendar=(d.calendar||[]).filter(function(e){return e.who!==id;});
    if(d.common)d.common=d.common.map(function(c){c.kids=c.kids.filter(function(k){return k!==id;});return c;}).filter(function(c){return c.kids.length;});
    if(d.roles)Object.keys(d.roles).forEach(function(k){if(d.roles[k]===id)delete d.roles[k];});
  }
  else if(t==='kid-del-n'){delete d[op.id];}
  else if(t==='kid-del-s'){if(d.rewards)delete d.rewards[op.id];if(d.growth)delete d.growth[op.id];Object.keys(d.checks||{}).forEach(function(k){if(k.indexOf(op.id+'|')===0)delete d.checks[k];});}
  else if(t==='reward'){d.rewards=d.rewards||{};d.rewards[op.kid]=d.rewards[op.kid]||{};d.rewards[op.kid][op.field]=op.value;}
  else if(t==='pin'){d.pin=op.hash;d.lock={type:'pin'};}
  else if(t==='pattern'){d.lock={type:'pattern',hash:op.hash};}
  else if(t==='tweak'){
    d.tweaks=d.tweaks||{};
    var tk=d.tweaks[op.kid]=d.tweaks[op.kid]||{},td=tk[op.day]=tk[op.day]||{},lim=ymd(addDays(today(),-62));
    if(op.skip.length||op.add.length)td[op.kind]={skip:op.skip,add:op.add};else delete td[op.kind];
    if(!Object.keys(td).length)delete tk[op.day];
    Object.keys(tk).forEach(function(k){if(k<lim)delete tk[k];});
  }
  else if(t==='links'){d.links=op.list;}
  else if(t==='common'){if(op.list.length)d.common=op.list;else delete d.common;}
  else if(t==='base-day'){d.days=d.days||{};d.days[op.kid]=d.days[op.kid]||{};if(op.def)d.days[op.kid][op.w]=op.def;else delete d.days[op.kid][op.w];}
  else if(t==='base-study'){d.study=d.study||{};d.study[op.kid]=d.study[op.kid]||{};if(op.list.length)d.study[op.kid][op.w]=op.list;else delete d.study[op.kid][op.w];}
  else if(t==='base-chores'){d.chores=d.chores||{};d.chores[op.kid]=d.chores[op.kid]||{};if(op.list.length)d.chores[op.kid][op.w]=op.list;else delete d.chores[op.kid][op.w];}
  else if(t==='base-daily'){d.daily=d.daily||{};d.daily[op.kid]=op.list;}
  else if(t==='cal-add'){d.calendar=d.calendar||[];d.calendar.push(op.ev);}
  else if(t==='cal-del'){d.calendar=(d.calendar||[]).filter(function(e){return e.id!==op.id;});}
  else if(t==='place'){if(op.place)d.place=op.place;else delete d.place;}
  else if(t==='member'){d.members=d.members||{};if(!d.members[op.key])d.members[op.key]=1;}
  else if(t==='member-role'){d.roles=d.roles||{};if(op.role)d.roles[op.key]=op.role;else delete d.roles[op.key];}
}
function commit(file,op){
  /* 가족 내용을 구글 드라이브로 옮긴 뒤에는 GitHub로 연결된 기기에서 고치지 않게 함(고쳐도 드라이브에 안 감) */
  if(state.moved&&GH.cfg&&!isDrive()){toast('가족 내용이 구글 드라이브로 옮겨졌어요. 위의 "구글로 연결"을 먼저 눌러 주세요.');renderAll(true);return;}
  applyOp(DB[file],op);
  if(GH.cfg&&!state.noFamily){OPS.push({file:file,op:op});persist();pump();}
}

function b64enc(str){var bytes=new TextEncoder().encode(str),bin='';for(var i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);return btoa(bin);}
function b64dec(b64){var bin=atob(b64.replace(/\s/g,'')),bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder().decode(bytes);}
function ghHeaders(extra){var h={Authorization:'Bearer '+GH.cfg.token,Accept:'application/vnd.github+json'};Object.keys(extra||{}).forEach(function(k){h[k]=extra[k];});return h;}
function ghError(r){var e=new Error('GitHub '+r.status);e.status=r.status;e.auth=r.status===401;e.denied=r.status===403;return e;}
function ghUrl(path){return 'https://api.github.com/repos/'+GH.cfg.repo+'/contents/'+path;}
function ghRepo(){
  return fetch('https://api.github.com/repos/'+GH.cfg.repo,{headers:ghHeaders(),cache:'no-store'}).then(function(r){if(!r.ok)throw ghError(r);return r.json();});
}
function ghGet(path,force){
  if(GH.cfg&&GH.cfg.kind==='fire')return fGet(path);
  if(GH.cfg&&GH.cfg.kind==='drive')return dGet(path,force);
  var extra={};
  if(!force&&GH.etag[path])extra['If-None-Match']=GH.etag[path];
  return fetch(ghUrl(path),{headers:ghHeaders(extra),cache:'no-store'}).then(function(r){
    if(r.status===304)return SAME;
    if(r.status===404){delete GH.sha[path];delete GH.etag[path];return null;}
    if(!r.ok)throw ghError(r);
    var tag=r.headers.get('ETag');
    return r.json().then(function(j){GH.sha[path]=j.sha;if(tag)GH.etag[path]=tag;return JSON.parse(b64dec(j.content));});
  });
}
function ghPut(path,data,msg){
  if(GH.cfg&&GH.cfg.kind==='fire')return fPut(path,data);
  if(GH.cfg&&GH.cfg.kind==='drive')return dPut(path,data);
  var body={message:msg,content:b64enc(JSON.stringify(data,null,1))};
  if(GH.sha[path])body.sha=GH.sha[path];
  return fetch(ghUrl(path),{method:'PUT',headers:ghHeaders({'Content-Type':'application/json'}),body:JSON.stringify(body)}).then(function(r){
    if(r.status===409||r.status===422){var e=ghError(r);e.conflict=true;throw e;}
    if(!r.ok)throw ghError(r);
    return r.json().then(function(j){GH.sha[path]=j.content.sha;delete GH.etag[path];});
  });
}
function setStatus(s){GH.status=s;renderSync();if(s==='ok')noteMember();}
function fail(err){setStatus(err&&err.auth?(isFire()?'fauth':'auth'):(err&&err.denied?'denied':'offline'));}
/* 쌓인 변경을 보냅니다: 최신 내용을 받아 그 위에 적용해서 저장하고, 겹치면 다시 받아 한 번 더 */
function pump(){
  if(GH.busy||!GH.cfg||!OPS.length)return;
  if(isDrive()&&!(GTOK&&GTOK.exp>Date.now())){setStatus('auth');return;}
  if(isFire()&&!fbUser){setStatus(fbReady?'fauth':'');fbLoad().then(function(u){if(u){GH.status='ok';fListen();pump();}else setStatus('fauth');},function(){setStatus('offline');});return;}
  GH.busy=true;
  var file=OPS[0].file,tries=0;
  if(isFire()){
    var fb0=OPS.filter(function(o){return o.file===file;});
    fPump(file,fb0).then(function(data){
      OPS=OPS.filter(function(o){return fb0.indexOf(o)<0;});
      OPS.forEach(function(o){if(o.file===file)applyOp(data,o.op);});
      DB[file]=data;GH.last=new Date();persist();GH.busy=false;setStatus('ok');softRender();pump();
    },function(err){GH.busy=false;fail(err);});
    return;
  }
  function attempt(){
    var batch=OPS.filter(function(o){return o.file===file;});
    return ghGet(FILES[file],true).then(function(remote){
      var data=remote||emptyFile(file);
      batch.forEach(function(o){applyOp(data,o.op);});
      return ghPut(FILES[file],data,'같이체크: '+batch.length+'건 반영').then(function(){
        OPS=OPS.filter(function(o){return batch.indexOf(o)<0;});
        OPS.forEach(function(o){if(o.file===file)applyOp(data,o.op);});
        DB[file]=data;GH.last=new Date();persist();
      });
    }).catch(function(err){
      if(err.conflict&&tries++<3)return attempt();
      throw err;
    });
  }
  attempt().then(function(){GH.busy=false;setStatus('ok');softRender();pump();},function(err){GH.busy=false;fail(err);});
}
/* 다른 기기에서 바뀐 내용을 받아 옵니다 */
function syncNow(){
  if(!GH.cfg||GH.busy)return Promise.resolve();
  if(isDrive()&&!(GTOK&&GTOK.exp>Date.now())){setStatus('auth');return Promise.resolve();}
  if(isFire()&&!fbUser){return fbLoad().then(function(u){if(u){GH.status='ok';fListen();return syncNow();}setStatus('fauth');},function(){setStatus('offline');});}
  GH.busy=true;
  var changed=false;
  return ['family','notices','state'].reduce(function(p,file){
    return p.then(function(){return ghGet(FILES[file]);}).then(function(remote){
      if(remote===SAME)return;
      if(file==='family'){
        if(remote&&remote.movedTo&&!isDrive()&&!state.moved){state.moved=remote.movedTo;changed=true;}
        var was=state.noFamily;state.noFamily=remote===null;
        if(was!==state.noFamily)changed=true;
        if(remote===null)return;
      }
      if(state.noFamily||OPS.some(function(o){return o.file===file;}))return;
      DB[file]=remote||emptyFile(file);state.real=true;changed=true;
    });
  },Promise.resolve()).then(function(){
    GH.busy=false;GH.last=new Date();persist();setStatus('ok');
    if(changed)softRender();
    pump();
  },function(err){GH.busy=false;fail(err);});
}
function connect(repo,token){
  var old=GH.cfg;
  GH.cfg={repo:repo,token:token};GH.sha={};GH.etag={};
  return ghRepo().then(function(info){
    if(info.permissions&&info.permissions.push===false){var e=new Error('read only');e.readonly=true;throw e;}
    return Promise.all([ghGet(FILES.family,true),ghGet(FILES.notices,true),ghGet(FILES.state,true)]);
  }).then(function(r){
    store.set('fb.gh',GH.cfg);OPS=[];
    state.noFamily=r[0]===null;
    if(r[0]){DB={family:r[0],notices:r[1]||emptyFile('notices'),state:r[2]||emptyFile('state')};state.real=true;}
    GH.last=new Date();GH.status='ok';persist();
  },function(err){GH.cfg=old;throw err;});
}
function importData(obj){
  var family=obj.family||obj,notices=obj.notices||{};
  if(!family||!family.kids||!family.days)return Promise.reject(new Error('shape'));
  Object.keys(obj.noticesRaw||{}).forEach(function(kid){
    notices[kid]=notices[kid]||{};
    Object.keys(obj.noticesRaw[kid]).forEach(function(day){notices[kid][day]=parseNotice(obj.noticesRaw[kid][day],fromYmd(day)).items;});
  });
  return ghPut(FILES.family,family,'같이체크: 가족 데이터 넣기').then(function(){
    return ghPut(FILES.notices,notices,'같이체크: 알림장 넣기');
  }).then(function(){
    DB={family:family,notices:notices,state:DB.state&&state.real?DB.state:emptyFile('state')};
    state.noFamily=false;state.real=true;GH.last=new Date();GH.status='ok';persist();
  });
}
/* ---------- 구글 드라이브에 저장 (다른 가족용) ----------
   가족 내용 전체를 그 집 대표자의 드라이브에 파일 하나로 둡니다. 앱이 만든 파일만 다루는 권한(drive.file)만 씁니다.
   로그인 열쇠(접근 토큰)는 이 기기에만, 한 시간쯤 쓸 수 있고 지나면 "다시 연결"을 눌러요. */
var G_CLIENT='186106360929-s3jl4g6qqf85kstq9iis4es9p27jlrqn.apps.googleusercontent.com';
var G_SCOPE='https://www.googleapis.com/auth/drive.file';
var G_NAME='같이체크 가족 데이터 (지우지 마세요).json';
var G_API='https://www.googleapis.com/drive/v3/files';
var GTOK=store.get('fb.gtok',null),gisReady=null,gtc=null,gWait=null;
function isDrive(){return !!(GH.cfg&&GH.cfg.kind==='drive');}
/* ---------- 우리 가족 전용: Firebase 실시간 저장 ----------
   일반 사용자는 구글 드라이브를 쓰고, 이 방식은 가족 전용 링크(?fire)로 연 기기에만 보여요.
   Firebase 로그인은 기기에 계속 유지되어 1시간마다 끊기지 않고, 바뀐 내용은 다른 기기에 바로 반영돼요.
   읽기·쓰기 허용은 Firebase 데이터베이스 규칙에 적은 가족 구글 계정만 돼요. 아래 설정값은 공개돼도 괜찮은 값이에요. */
var FB_CFG={apiKey:'AIzaSyDKXVU4QXIHs8j1pKr_sCeVY_YmU564MCE',authDomain:'family-board-0.firebaseapp.com',databaseURL:'https://family-board-0-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'family-board-0',storageBucket:'family-board-0.firebasestorage.app',messagingSenderId:'144924296553',appId:'1:144924296553:web:aee49e9bd2f310d20129f8'};
var FB_FAM='main',FB_SDK='https://www.gstatic.com/firebasejs/10.12.2/';
var fbReady=null,fbUser=null,fbListening=false;
if(/[?&]fire\b/.test(location.search))store.set('fb.fireok',1);
function isFire(){return !!(GH.cfg&&GH.cfg.kind==='fire');}
function fireOk(){return !!FB_CFG;}
function fireSeen(){return isFire()||!!store.get('fb.fireok',0);}
function fbScript(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){no(new Error('script'));};document.head.appendChild(s);});}
function fbLoad(){
  if(fbReady)return fbReady;
  fbReady=fbScript(FB_SDK+'firebase-app-compat.js').then(function(){return Promise.all([fbScript(FB_SDK+'firebase-auth-compat.js'),fbScript(FB_SDK+'firebase-database-compat.js')]);}).then(function(){
    if(!firebase.apps.length)firebase.initializeApp(FB_CFG);
    return new Promise(function(ok){var first=true;firebase.auth().onAuthStateChanged(function(u){fbUser=u;if(u&&u.email)store.set('fb.ghint',u.email.toLowerCase());if(first){first=false;ok(u);}else if(isFire()){if(u){GH.status='ok';fListen();syncNow();}else setStatus('fauth');}});});
  });
  fbReady.catch(function(){fbReady=null;});
  return fbReady;
}
function fbPre(){try{fbLoad().catch(function(){});gLoad().catch(function(){});}catch(e){}}
document.addEventListener('toggle',function(e){if(e.target&&e.target.classList&&e.target.classList.contains('fire-more')&&e.target.open)fbPre();},true);
function isStandalone(){return !!(navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));}
function fbLogin(){
  return fbLoad().then(function(u){
    if(u)return u;
    var p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
    if(isStandalone()){
      /* 홈 화면 앱(특히 아이폰)은 Firebase 팝업이 멈추기 쉬워서, 구글 로그인 창으로 받은 열쇠를 Firebase에 넘겨요 */
      return gLoad().then(function(){return new Promise(function(ok,no){
        var tc=google.accounts.oauth2.initTokenClient({client_id:G_CLIENT,scope:'openid email profile',
          callback:function(r){if(r&&r.access_token)ok(r.access_token);else{var e=new Error('google');e.code='google/'+((r&&r.error)||'fail');no(e);}},
          error_callback:function(r){var e=new Error('google');e.code='google/'+((r&&r.type)||'closed');no(e);}});
        var o={prompt:'select_account'},h=store.get('fb.ghint','');if(h){o.hint=h;o.prompt='';}
        tc.requestAccessToken(o);
      });}).then(function(tok){
        return firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(null,tok));
      }).then(function(r){fbUser=r.user;return r.user;});
    }
    return firebase.auth().signInWithPopup(p).then(function(r){fbUser=r.user;return r.user;},function(err){
      if(err&&(err.code==='auth/popup-blocked'||err.code==='auth/operation-not-supported-in-this-environment'))return firebase.auth().signInWithRedirect(p).then(function(){return null;});
      throw err;
    });
  });
}
function fRef(path){return firebase.database().ref('families/'+FB_FAM+'/'+String(path).replace(/\.json$/,''));}
function fErr(err){var e=new Error('firebase');e.denied=/permission/i.test(String(err&&(err.code||err.message)));e.auth=!fbUser;return e;}
function fGet(path){
  if(!fbUser)return Promise.reject(Object.assign(new Error('fauth'),{auth:true}));
  return fRef(path).get().then(function(s){var v=s.val();return v==null?null:JSON.parse(v);},function(err){throw fErr(err);});
}
function fPut(path,data){
  if(!fbUser)return Promise.reject(Object.assign(new Error('fauth'),{auth:true}));
  return fRef(path).set(JSON.stringify(data)).catch(function(err){throw fErr(err);});
}
/* 쌓인 변경을 한 번에(겹침 없이) 반영 */
function fPump(file,batch){
  var out=null;
  return fRef(FILES[file]).transaction(function(cur){
    var data=cur?JSON.parse(cur):emptyFile(file);
    batch.forEach(function(o){applyOp(data,o.op);});
    out=data;return JSON.stringify(data);
  }).then(function(r){if(!r.committed)throw new Error('not committed');return out;},function(err){throw fErr(err);});
}
/* 다른 기기에서 바뀐 내용을 바로 받기 */
function fListen(){
  if(fbListening||!isFire()||!fbUser)return;
  fbListening=true;
  ['family','notices','state'].forEach(function(file){
    fRef(FILES[file]).on('value',function(snap){
      var v=snap.val();
      if(OPS.some(function(o){return o.file===file;}))return;
      if(file==='family'){var was=state.noFamily;state.noFamily=v==null;if(v==null){if(!was)softRender();return;}}
      if(state.noFamily)return;
      DB[file]=v==null?emptyFile(file):JSON.parse(v);state.real=true;GH.last=new Date();persist();
      if(GH.status!=='ok')setStatus('ok');
      softRender();
    },function(err){fbListening=false;fail(fErr(err));});
  });
}
function fStop(){if(!fbListening)return;fbListening=false;try{['family','notices','state'].forEach(function(f){fRef(FILES[f]).off();});}catch(e){}}
/* Firebase로 연결: 이미 가족 내용이 있으면 받아 오고, 없으면 지금 이 기기의 내용을 옮겨 넣어요 */
function fbConnect(moveNow){
  return fbLogin().then(function(u){
    if(!u)return 'redirect';
    var old=GH.cfg;GH.cfg={kind:'fire',fam:FB_FAM};
    return fGet(FILES.family).then(function(fam){
      if(fam&&!moveNow){
        return Promise.all([fGet(FILES.notices),fGet(FILES.state)]).then(function(r){DB={family:fam,notices:r[0]||emptyFile('notices'),state:r[1]||emptyFile('state')};return 'joined';});
      }
      if(!state.real){if(fam)return 'joined';GH.cfg=old;var e=new Error('empty');e.empty=true;throw e;}
      return fPut(FILES.family,DB.family).then(function(){return fPut(FILES.notices,DB.notices||emptyFile('notices'));}).then(function(){return fPut(FILES.state,DB.state||emptyFile('state'));}).then(function(){return 'moved';});
    }).then(function(how){
      store.set('fb.gh',GH.cfg);OPS=[];state.noFamily=false;state.real=true;GH.last=new Date();GH.status='ok';persist();fListen();return how;
    },function(err){GH.cfg=old;throw err;});
  });
}
function fbWhy(err){
  var c=String((err&&err.code)||(err&&err.message)||'');
  var m='연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
  if(/popup-closed|cancelled/.test(c))m='로그인 창을 닫았어요. 다시 눌러 주세요.';
  else if(/invalid-credential|invalid-idp|invalid-oauth/.test(c))m='구글 로그인은 됐지만 Firebase가 허용하지 않았어요. 관리자(DAZZ)가 Firebase 설정에서 로그인 허용 목록을 확인해야 해요.';
  else if(/google\/popup_failed_to_open/.test(c))m='로그인 창이 열리지 못했어요. 잠시 기다렸다가 버튼을 한 번 더 눌러 주세요. 계속 안 되면 아이폰 설정 → 앱 → Safari(또는 Chrome)에서 팝업 차단을 꺼 주세요.';
  else if(/google\/(popup_closed|closed)/.test(c))m='로그인 창을 닫았어요. 다시 눌러 주세요.';
  else if(/popup-blocked/.test(c))m='로그인 창이 막혔어요. 크롬이나 사파리 주소창에서 직접 열어 다시 눌러 주세요.';
  else if(/unauthorized-domain/.test(c))m='이 주소는 로그인이 허용되지 않았어요. (승인된 도메인 확인 필요)';
  else if(/network/.test(c))m='인터넷이 불안정해요. 잠시 뒤 다시 눌러 주세요.';
  else if(/operation-not-supported|web-storage-unsupported/.test(c))m='이 화면에서는 구글 로그인이 막혀요. 크롬이나 사파리에서 주소로 직접 열어 눌러 주세요.';
  else if(/permission/i.test(c))m='이 구글 계정은 우리 가족 목록에 없어요.';
  var em=(window.firebase&&firebase.apps.length&&firebase.auth().currentUser&&firebase.auth().currentUser.email)||'';
  return m+(c?' (오류: '+c.replace(/^auth\//,'').slice(0,40)+(em?' · '+em:'')+')':'');
}
function fbCard(){
  if(!fireOk())return '';
  if(fireSeen())fbPre();
  var h='<div class="form g-start fire-box"><h3 class="sub">우리 가족 전용 연결 (Firebase)</h3>';
  if(isFire()){
    h+='<p class="conn-state">'+(fbUser?esc(fbUser.email)+' 계정으로 연결되어 있어요. 로그인이 계속 유지되고, 바뀐 내용은 다른 기기에 바로 반영돼요.':'로그인이 풀렸어요. 다시 연결해 주세요.')+'</p>'
      +'<div class="row-btns" style="margin-top:0">'+(fbUser?'':'<button type="button" class="btn btn-sm btn-primary" data-act="fb-connect">다시 연결</button>')
      +'<button type="button" class="btn btn-sm" data-act="gh-sync">지금 새로 받기</button><button type="button" class="btn btn-sm" data-act="fb-off">'+(state.delArm==='fb'?'정말 끊기':'이 기기 연결 끊기')+'</button></div>';
  }else{
    h+='<p class="hint" style="margin:0">가족 구글 계정으로 로그인하면 이 기기는 Firebase로 저장해요. 로그인이 끊기지 않고, 다른 기기에 바로 반영돼요.</p>'
      +'<div class="row-btns" style="margin-top:0"><button type="button" class="btn btn-primary" data-act="fb-connect" id="fb-connect">Firebase로 연결</button>'
      +(state.real&&GH.cfg?'<button type="button" class="btn" data-act="fb-move" id="fb-move">'+(state.delArm==='fbmove'?'정말 옮기기 (Firebase 내용을 덮어써요)':'지금 내용을 Firebase로 옮기기')+'</button>':'')+'</div>'
      +'<p class="hint">처음 한 번은 지금 쓰는 기기에서 "지금 내용을 Firebase로 옮기기"를 눌러 주세요. 다른 기기는 "Firebase로 연결"만 누르면 돼요.</p>';
  }
  h+='<p class="err" id="fb-err" role="alert"></p></div>';
  return fireSeen()?h:'<details class="fire-more"><summary>우리 가족이세요? (가족 전용 연결)</summary>'+h+'</details>';
}

function gLoad(){
  if(gisReady)return gisReady;
  gisReady=new Promise(function(ok,no){
    if(window.google&&google.accounts&&google.accounts.oauth2)return ok();
    var sc=document.createElement('script');sc.src='https://accounts.google.com/gsi/client';sc.async=true;
    sc.onload=function(){ok();};sc.onerror=function(){gisReady=null;no(new Error('gis'));};
    document.head.appendChild(sc);
  });
  return gisReady;
}
/* 구글 로그인 창을 띄워 열쇠를 받음. 버튼을 누른 순간에 불러야 창이 막히지 않음 */
function gSignIn(hint){
  return gLoad().then(function(){
    return new Promise(function(ok,no){
      gWait={ok:ok,no:no};
      if(!gtc)gtc=google.accounts.oauth2.initTokenClient({client_id:G_CLIENT,scope:G_SCOPE,
        callback:function(r){var w=gWait;gWait=null;if(!w)return;if(r&&r.access_token){GTOK={t:r.access_token,exp:Date.now()+(r.expires_in||3600)*1000-120000};store.set('fb.gtok',GTOK);store.set('fb.gok',true);w.ok(GTOK);gRemember();}else{var e=new Error('google');e.google=r&&r.error;w.no(e);}},
        error_callback:function(r){var w=gWait;gWait=null;if(!w)return;var e=new Error('google');e.google=r&&r.type;w.no(e);}});
      var o={prompt:gKnown()?'':'consent'};hint=hint||store.get('fb.ghint','');if(hint)o.hint=hint;
      gtc.requestAccessToken(o);
    });
  });
}
function gToken(){
  if(GTOK&&GTOK.exp>Date.now())return Promise.resolve(GTOK.t);
  var e=new Error('expired');e.auth=true;e.expired=true;return Promise.reject(e);
}
function gFetch(url,opt){
  return gToken().then(function(t){
    opt=opt||{};opt.headers=opt.headers||{};opt.headers.Authorization='Bearer '+t;opt.cache='no-store';
    return fetch(url,opt);
  }).then(function(r){
    if(r.status===401){GTOK=null;store.del('fb.gtok');var e=new Error('drive 401');e.auth=true;throw e;}
    if(r.status===403||r.status===404){var e2=new Error('drive '+r.status);e2.status=r.status;e2.denied=r.status===403;e2.missing=r.status===404;throw e2;}
    if(!r.ok){var e3=new Error('drive '+r.status);e3.status=r.status;throw e3;}
    return r;
  });
}
/* 로그인 풀림을 덜 불편하게: 한 번 로그인한 계정을 기억해 두었다가, 열쇠가 곧 끝나거나 끝난 뒤 화면을 처음 누를 때
   조용히 다시 받아요(이미 허락한 계정이면 창이 잠깐 떴다 바로 닫혀요). 실패하면 5분 동안은 다시 시도하지 않고 기존 "다시 연결" 안내를 써요. */
function gRemember(){
  fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{headers:{Authorization:'Bearer '+GTOK.t},cache:'no-store'})
    .then(function(r){return r.ok?r.json():null;}).then(function(j){if(j&&j.user&&j.user.emailAddress){store.set('fb.ghint',j.user.emailAddress);noteMember();applyMyRole();}}).catch(function(){});
}
/* 이 기기가 이미 구글 드라이브에 연결된 적이 있으면(옛 버전에서 연결한 기기 포함) 자동으로 다시 연결해요 */
function gKnown(){return store.get('fb.gok',false)||isDrive();}
var gRenewAt=0;
function gAutoRenew(e){
  if(!isDrive()||gWait||!gKnown())return;
  if(e&&e.target&&e.target.closest&&e.target.closest('[data-act^="g-"]'))return;
  var left=GTOK?GTOK.exp-Date.now():-1;
  if(left>300000)return;
  var now=Date.now();if(now-gRenewAt<15000)return;
  gRenewAt=now;
  gSignIn().then(function(){GH.status='ok';renderSync();return syncNow();}).then(function(){pump();softRender();},function(){gRenewAt=0;});
}
/* 구글 로그인 도구를 미리 받아 둬요. 누르는 순간 바로 창을 열어야 막히지 않아요 */
if(isDrive()&&gKnown())setTimeout(function(){gLoad().catch(function(){});},1500);
document.addEventListener('click',gAutoRenew,true);
document.addEventListener('touchend',gAutoRenew,true);
/* 파일 선택 창(구글 Picker): 다른 사람이 만든 가족 파일은 사용자가 한 번 골라야 앱이 열 수 있어요(구글 규칙).
   키는 이 사이트 주소에서 Picker에만 쓰도록 제한해 두었어요. */
var G_KEY='AIzaSyCKCsk7Hly9At_wcsAMI7SuFW8NsIV_ogQ',G_APPID='186106360929',pickReady=null;
function pLoad(){
  if(pickReady)return pickReady;
  pickReady=new Promise(function(ok,no){
    function fail(){pickReady=null;no(new Error('picker'));}
    function go(){gapi.load('picker',{callback:ok,onerror:fail});}
    if(window.gapi&&gapi.load)return go();
    var sc=document.createElement('script');sc.src='https://apis.google.com/js/api.js';sc.async=true;sc.onload=go;sc.onerror=fail;
    document.head.appendChild(sc);
  });
  return pickReady;
}
function gPick(fileId){
  return pLoad().then(gToken).then(function(tok){
    return new Promise(function(ok,no){
      var P=google.picker;
      var view=new P.DocsView(P.ViewId.DOCS).setMimeTypes('application/json').setIncludeFolders(false).setMode(P.DocsViewMode.LIST);
      if(fileId&&view.setFileIds)view.setFileIds(fileId);else view.setQuery('같이체크 가족 데이터');
      new P.PickerBuilder().addView(view).setOAuthToken(tok).setDeveloperKey(G_KEY).setAppId(G_APPID).setOrigin(location.protocol+'//'+location.host).setLocale('ko')
        .enableFeature(P.Feature.NAV_HIDDEN).setTitle('같이체크 가족 파일을 눌러 고른 뒤 "선택"을 눌러 주세요')
        .setCallback(function(d){
          if(d.action===P.Action.PICKED&&d.docs&&d.docs[0])ok(d.docs[0].id);
          else if(d.action===P.Action.CANCEL){var e=new Error('pick');e.cancel=true;no(e);}
        }).build().setVisible(true);
    });
  });
}
/* 초대받은 가족 파일 열기: 로그인 → (초대 주소의 파일을 바로 열어 보고) 안 열리면 파일 선택 창 → 연결 */
function joinFlow(code){
  return gSignIn().then(function(){
    var first=code?driveJoin(code):Promise.reject({missing:true});
    return first.catch(function(e){
      if(!(e&&(e.missing||e.denied)))throw e;
      return gPick(code).then(function(id){return driveJoin(id);});
    });
  }).then(function(){state.joinCode='';noteMember();applyMyRole();});
}
var DKEY={'family.json':'family','notices.json':'notices','state.json':'state'};
function dMeta(fresh){
  if(!fresh&&GH.meta&&Date.now()-GH.metaAt<3000)return Promise.resolve(GH.meta);
  return gFetch(G_API+'/'+GH.cfg.fileId+'?fields=version,modifiedTime&supportsAllDrives=true').then(function(r){return r.json();}).then(function(m){GH.meta=m;GH.metaAt=Date.now();return m;});
}
function dDoc(fresh){
  return dMeta(fresh).then(function(m){
    if(GH.doc&&GH.docVer===m.version)return GH.doc;
    return gFetch(G_API+'/'+GH.cfg.fileId+'?alt=media&supportsAllDrives=true').then(function(r){return r.json();}).then(function(doc){GH.doc=doc||{};GH.docVer=m.version;GH.seen={};return GH.doc;});
  });
}
function dGet(path,force){
  var key=DKEY[path];
  return dDoc(force).then(function(doc){
    if(!force&&GH.seen&&GH.seen[key]===GH.docVer)return SAME;
    GH.seen=GH.seen||{};GH.seen[key]=GH.docVer;
    return doc[key]===undefined?null:clone(doc[key]);
  });
}
/* 받은 뒤에 다른 기기가 먼저 저장했으면 겹침으로 알려서, 다시 받아 그 위에 적용하게 함 */
function dPut(path,data){
  var key=DKEY[path];
  return dMeta(true).then(function(m){
    if(GH.docVer&&m.version!==GH.docVer){var e=new Error('drive conflict');e.conflict=true;GH.doc=null;throw e;}
    var doc=clone(GH.doc||{});doc[key]=data;doc.app='같이체크';doc.v=1;
    return gFetch('https://www.googleapis.com/upload/drive/v3/files/'+GH.cfg.fileId+'?uploadType=media&fields=version&supportsAllDrives=true',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(doc)})
      .then(function(r){return r.json();}).then(function(j){GH.doc=doc;GH.docVer=j.version;GH.meta={version:j.version};GH.metaAt=Date.now();GH.seen=GH.seen||{};GH.seen[key]=j.version;});
  });
}
/* 처음 쓰는 집: 예시 일정을 뺀 빈 가족 파일 */
function starterDoc(){
  var f=clone(demoDB().family);
  f.days={};f.study={};f.daily={};f.calendar=[];f.info=[];delete f.place;
  return {app:'같이체크',v:1,family:f,notices:{},state:{checks:{},rewards:{}}};
}
function dUse(fileId,doc,ver){
  GH.cfg={kind:'drive',fileId:fileId};GH.doc=doc;GH.docVer=ver;GH.seen={};GH.meta=null;
  store.set('fb.gh',GH.cfg);OPS=[];
  DB={family:doc.family,notices:doc.notices||{},state:doc.state||emptyFile('state')};
  state.noFamily=!doc.family;state.real=!!doc.family;GH.last=new Date();GH.status='ok';persist();
}
/* 내 드라이브에서 같이체크 파일을 찾고, 없으면 새로 만듦 */
function driveStart(){
  var cfg0=GH.cfg;GH.cfg={kind:'drive',fileId:''};
  var q=encodeURIComponent("name='"+G_NAME.replace(/'/g,"\\'")+"' and trashed=false");
  return gFetch(G_API+'?q='+q+'&fields=files(id,version,ownedByMe)&orderBy=createdTime&pageSize=5').then(function(r){return r.json();}).then(function(j){
    var mine=(j.files||[]).filter(function(f){return f.ownedByMe;})[0]||(j.files||[])[0];
    if(mine){GH.cfg.fileId=mine.id;return gFetch(G_API+'/'+mine.id+'?alt=media').then(function(r){return r.json();}).then(function(doc){dUse(mine.id,doc,mine.version);return 'found';});}
    var doc=starterDoc(),bd='same-'+Date.now();
    var body='--'+bd+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name:G_NAME,mimeType:'application/json',description:'같이체크 앱의 가족 내용입니다. 지우면 앱의 내용이 사라져요.'})
      +'\r\n--'+bd+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify(doc)+'\r\n--'+bd+'--';
    return gFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,version',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+bd},body:body})
      .then(function(r){return r.json();}).then(function(f){dUse(f.id,doc,f.version);return 'new';});
  }).catch(function(e){GH.cfg=cfg0;throw e;});
}
/* 초대받은 가족: 받은 초대 코드(파일 번호)로 바로 열어 봄 */
function driveJoin(fileId){
  var cfg0=GH.cfg;GH.cfg={kind:'drive',fileId:fileId};
  return gFetch(G_API+'/'+fileId+'?fields=version,name&supportsAllDrives=true').then(function(r){return r.json();}).then(function(m){
    return gFetch(G_API+'/'+fileId+'?alt=media&supportsAllDrives=true').then(function(r){return r.json();}).then(function(doc){
      if(!doc||doc.app!=='같이체크'){var e=new Error('shape');e.shape=true;throw e;}
      dUse(fileId,doc,m.version);
    });
  }).catch(function(e){GH.cfg=cfg0;throw e;});
}
/* GitHub에서 쓰던 가족 내용을 그대로 드라이브로 옮김. GitHub 쪽은 지우지 않고 백업으로 두고, 옮겼다는 표시만 남김 */
function driveMove(){
  if(!GH.cfg||isDrive())return Promise.reject(new Error('state'));
  if(OPS.length){var e0=new Error('pending');e0.pending=true;return Promise.reject(e0);}
  var gh=GH.cfg,doc={app:'같이체크',v:1,family:clone(DB.family),notices:clone(DB.notices),state:clone(DB.state)},fileId,ver;
  delete doc.family.movedTo;
  GH.cfg={kind:'drive',fileId:''};
  var q=encodeURIComponent("name='"+G_NAME.replace(/'/g,"\\'")+"' and trashed=false");
  return gFetch(G_API+'?q='+q+'&fields=files(id,ownedByMe)&orderBy=createdTime&pageSize=5').then(function(r){return r.json();}).then(function(j){
    var mine=(j.files||[]).filter(function(f){return f.ownedByMe;})[0];
    if(mine)return gFetch('https://www.googleapis.com/upload/drive/v3/files/'+mine.id+'?uploadType=media&fields=id,version',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(doc)}).then(function(r){return r.json();});
    var bd='same-'+Date.now(),body='--'+bd+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name:G_NAME,mimeType:'application/json',description:'같이체크 앱의 가족 내용입니다. 지우면 앱의 내용이 사라져요.'})
      +'\r\n--'+bd+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify(doc)+'\r\n--'+bd+'--';
    return gFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,version',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+bd},body:body}).then(function(r){return r.json();});
  }).then(function(f){
    fileId=f.id;ver=f.version;
    /* GitHub의 가족 파일에 옮긴 곳 표시: 다른 기기가 보고 드라이브로 연결하라고 알려 줌 */
    GH.cfg=gh;
    return ghGet(FILES.family,true).then(function(fam0){fam0=fam0||clone(DB.family);fam0.movedTo={kind:'drive',fileId:fileId,at:ymd(today())};return ghPut(FILES.family,fam0,'같이체크: 구글 드라이브로 옮김');});
  }).then(function(){
    store.set('fb.ghBackup',{repo:gh.repo});dUse(fileId,doc,ver);state.moved=null;
  }).catch(function(e){if(!isDrive())GH.cfg=gh;throw e;});
}
/* 가족 초대: 배우자나 아이 계정에 이 파일을 쓸 수 있게 나눔 */
function driveInvite(email){
  return gFetch(G_API+'/'+GH.cfg.fileId+'/permissions?sendNotificationEmail=false&supportsAllDrives=true',
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'user',role:'writer',emailAddress:email})});
}
/* 가족 목록: 초대받은 계정이 처음 연결에 성공하면 "접속 확인" 표시를 가족 파일에 한 번만 남겨요(시각과 기기는 남기지 않아요) */
function noteMember(){
  var em=(store.get('fb.ghint','')||'').toLowerCase();
  if(!em||!(isDrive()||isFire())||state.noFamily||!DB.state)return;
  if(DB.state.members&&DB.state.members[em])return;
  commit('state',{type:'member',key:em});
}
function loadPerms(){
  if(!isDrive()||state.permsBusy||!(GTOK&&GTOK.exp>Date.now()))return;
  state.permsBusy=true;
  gFetch(G_API+'/'+GH.cfg.fileId+'/permissions?fields=permissions(id,emailAddress,role,displayName)&supportsAllDrives=true')
    .then(function(r){return r.json();})
    .then(function(j){state.perms=j.permissions||[];state.permsErr='';},function(){state.permsErr='가족 목록을 불러오지 못했어요. 구글 연결을 확인해 주세요.';})
    .then(function(){state.permsBusy=false;renderAll(true);});
}
/* 가족 목록: 집 대표 → 부모 → 아이 순서. 같이체크 안의 역할(부모/어느 아이)은 집 대표가 정해요.
   구글 드라이브 권한은 모두 '편집 가능'이어야 해요(아이도 체크 기록을 저장하니까). 고치는 것은 부모 잠금(PIN·패턴)이 막아요. */
function roleOf(em){return ((fam().roles||{})[String(em||'').toLowerCase()])||'';}
function roleName(r){if(r==='parent')return '부모';var k=r&&kids().filter(function(x){return x.id===r;})[0];return k?'아이 · '+k.name:'역할 미정';}
function roleRank(p){if(p.role==='owner')return 0;var r=roleOf(p.emailAddress);if(r==='parent')return 1;var ix=kids().map(function(k){return k.id;}).indexOf(r);return ix>=0?2+ix:9;}
function roleSelect(key,cur,id){
  return '<select class="g-role" '+(id?'id="'+id+'" ':'')+(key?'data-mrole="'+esc(key)+'" ':'')+'aria-label="같이체크에서의 역할">'
    +[['parent','부모']].concat(kids().map(function(k){return [k.id,'아이 · '+k.name];})).concat(key?[['','역할 미정']]:[])
      .map(function(o){return '<option value="'+o[0]+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select>';
}
function memberList(){
  var me=(store.get('fb.ghint','')||'').toLowerCase(),mem=(DB.state&&DB.state.members)||{};
  var h='<div class="g-members"><h3 class="sub">가족 목록</h3>';
  if(state.perms===undefined&&!state.permsErr){setTimeout(loadPerms,0);return h+'<p class="hint">불러오는 중이에요.</p></div>';}
  if(!state.perms)return h+'<p class="err" role="alert">'+esc(state.permsErr||'')+'</p><div class="row-btns"><button type="button" class="btn btn-sm" data-act="g-perms">다시 불러오기</button></div></div>';
  var owner=!me||state.perms.some(function(p){return p.role==='owner'&&(p.emailAddress||'').toLowerCase()===me;});
  var list=state.perms.slice().sort(function(a,b){return roleRank(a)-roleRank(b);});
  h+='<ul class="g-mlist">';
  list.forEach(function(p){
    var em=p.emailAddress||'',key=em.toLowerCase(),rec=mem[key],isOwner=p.role==='owner',r=roleOf(em);
    var st=isOwner?'':(rec?'접속 확인':'초대 대기 (아직 접속 안 함)');
    h+='<li><div><span class="g-badge'+(isOwner?' is-owner':(r==='parent'?' is-parent':(r?' is-kid':'')))+'">'+(isOwner?'집 대표':esc(roleName(r)))+'</span> <b>'+esc(p.displayName||em)+'</b> <span class="g-em">'+esc(em)+'</span>'
      +(st?'<br><span class="g-st'+(rec?' on':'')+'">'+st+'</span>':'')+'</div>';
    if(owner&&!isOwner)h+='<div class="g-acts">'+roleSelect(key,r)+'<button type="button" class="btn btn-sm" data-act="g-uninvite" data-id="'+esc(p.id)+'">'+(state.delArm==='perm:'+p.id?'정말 취소':'초대 취소')+'</button></div>';
    h+='</li>';
  });
  return h+'</ul><p class="hint">역할은 같이체크 안에서만 쓰여요. "아이"로 정한 계정은 처음 연결할 때 그 아이 화면(아이용)으로 열리고, 설정은 부모 잠금(PIN·패턴)을 알아야 들어갈 수 있어요. 구글 드라이브에서는 아이도 체크 기록을 저장해야 해서 모두 "편집자"로 보여요.</p><div class="row-btns"><button type="button" class="btn btn-sm" data-act="g-perms">새로 불러오기</button></div></div>';
}
/* 처음 연결한 기기: 집 대표가 정해 둔 역할대로 이 기기 화면(부모용/아이용, 어느 아이)을 맞춰요. 이미 정한 기기는 그대로 */
function applyMyRole(){
  var em=(store.get('fb.ghint','')||'').toLowerCase();
  if(!em||store.get('fb.role',null)!==null)return;
  var r=roleOf(em);if(!r)return;
  if(r==='parent'){ROLE='parent';store.set('fb.role','parent');}
  else{ROLE='kid';store.set('fb.role','kid');state.kid=r;store.set('fb.kid',r);}
  armLock();renderAll(true);
}
var qrReady=null;
function drawQR(){
  if(!qrReady)qrReady=new Promise(function(ok,no){if(window.qrcode)return ok();var sc=document.createElement('script');sc.src='qrcode.js?v=1';sc.onload=ok;sc.onerror=function(){qrReady=null;no();};document.head.appendChild(sc);});
  qrReady.then(function(){var el=$('#g-qr');if(!el)return;var q=qrcode(0,'M');q.addData(inviteLink());q.make();el.innerHTML=q.createSvgTag({cellSize:5,margin:2,scalable:true});},function(){var el=$('#g-qr');if(el)el.textContent='QR 코드를 그리지 못했어요.';});
}
function inviteLink(){return location.origin+location.pathname+'#join='+(GH.cfg&&GH.cfg.fileId||'');}
function driveError(err){
  if(err&&err.message==='gis')return '구글 로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.';
  if(err&&err.cancel)return '가족 파일을 고르지 않았어요. 다시 눌러 "같이체크 가족 데이터" 파일을 골라 주세요.';
  if(err&&err.message==='picker')return '파일 고르는 창을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
  if(err&&err.google==='popup_closed'||err&&err.google==='access_denied')return '구글 로그인을 마치지 않았어요. 다시 눌러 주세요.';
  if(err&&err.google==='popup_failed_to_open')return '로그인 창이 막혔어요. 브라우저의 팝업 차단을 풀고 다시 눌러 주세요.';
  if(err&&err.google)return '구글 로그인이 되지 않았어요. 시험 사용자로 등록된 계정인지 확인해 주세요.';
  if(err&&err.shape)return '같이체크 가족 파일이 아니에요. 받은 초대 코드를 다시 확인해 주세요.';
  if(err&&(err.missing||err.denied))return '이 구글 계정으로는 가족 파일을 열 수 없어요. 가족에게 초대받은 구글 계정으로 로그인했는지, 초대가 되어 있는지 확인해 주세요.';
  if(err&&err.auth)return '구글 연결이 끝났어요. 다시 연결해 주세요.';
  return '연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
}

function disconnect(){
  store.del('fb.gh');store.del('fb.db');store.del('fb.ops');store.del('fb.wx');store.del('fb.gtok');WX=null;GTOK=null;
  GH.cfg=null;GH.sha={};GH.etag={};GH.doc=null;GH.docVer=null;GH.meta=null;GH.seen={};GH.status='';OPS=[];DB=demoDB();state.noFamily=false;state.real=false;
}

/* ---------- 날씨: 동네를 정하면 그 위치의 예보를 Open-Meteo에서 받아 옵니다 ---------- */
var WMO={0:['sun','맑음'],1:['sun','대체로 맑음'],2:['cloud','구름 조금'],3:['cloud','흐림'],45:['cloud','안개'],48:['cloud','안개'],
  51:['rain','약한 이슬비'],53:['rain','이슬비'],55:['rain','이슬비'],56:['rain','어는 이슬비'],57:['rain','어는 이슬비'],
  61:['rain','약한 비'],63:['rain','비'],65:['rain','강한 비'],66:['rain','어는 비'],67:['rain','어는 비'],
  71:['snow','약한 눈'],73:['snow','눈'],75:['snow','많은 눈'],77:['snow','싸락눈'],
  80:['rain','소나기'],81:['rain','소나기'],82:['rain','강한 소나기'],85:['snow','눈'],86:['snow','많은 눈'],
  95:['rain','천둥번개'],96:['rain','천둥번개와 우박'],97:['rain','강한 천둥번개'],99:['rain','천둥번개와 우박']};
var WX=store.get('fb.wx',null),wxBusy=false,wxFail=false,wxNext=0;
function place(){var p=DB.family.place;return p&&typeof p.lat==='number'&&typeof p.lon==='number'?p:null;}
function wxKey(p){return p.lat.toFixed(2)+','+p.lon.toFixed(2);}
function clothes(lo,hi){
  if(hi>=28)return '더워요. 얇은 옷과 물';
  if(hi>=23)return '반팔이 좋아요';
  if(hi>=17)return '얇은 겉옷';
  if(hi>=10)return '겉옷을 챙겨요';
  if(lo<=-8)return '아주 추워요. 목도리와 장갑';
  if(hi>=5)return '두꺼운 겉옷';
  return '두꺼운 겉옷과 장갑';
}
function weatherFor(date){
  var p=place();
  if(!p){
    if(state.real)return {none:'동네를 정하면 날씨가 나와요'};
    var s=WEATHER[date.getDay()];
    return {sky:s.sky,label:s.label,low:s.low,high:s.high,tip:s.tip,umbrella:s.umbrella,sample:true};
  }
  var ok=WX&&WX.key===wxKey(p),d=ok?WX.days[ymd(date)]:null;
  if(!d)return {none:ok?'아직 예보가 없는 날이에요':(wxFail?'날씨를 받지 못했어요':'날씨를 받는 중이에요')};
  var m=WMO[d.code]||['cloud','흐림'],wet=d.code>=51,snow=m[0]==='snow',maybe=!wet&&d.pop!=null&&d.pop>=60;
  return {sky:maybe?'rain':m[0],label:m[1]+(maybe?', 비 올 수 있음':''),low:d.lo,high:d.hi,pop:d.pop,umbrella:wet||maybe,
    tip:(snow?'눈이 와요. ':(wet||maybe?'우산을 챙겨요. ':''))+clothes(d.lo,d.hi)};
}
function wxLoad(force){
  var p=place(),now=Date.now();
  if(!p||wxBusy)return;
  var key=wxKey(p),fresh=WX&&WX.key===key&&now-WX.at<3600000&&WX.days[ymd(today())];
  if(!force&&(fresh||now<wxNext))return;
  wxBusy=true;
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+p.lat.toFixed(2)+'&longitude='+p.lon.toFixed(2)
    +'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&current=temperature_2m,weather_code&timezone=auto&forecast_days=10').then(function(r){
    if(!r.ok)throw new Error('weather '+r.status);
    return r.json();
  }).then(function(j){
    var d=j.daily||{},days={};
    (d.time||[]).forEach(function(day,i){
      function num(a){return a&&typeof a[i]==='number'?a[i]:null;}
      var hi=num(d.temperature_2m_max),lo=num(d.temperature_2m_min),code=num(d.weather_code);
      if(hi==null||lo==null||code==null)return;
      days[day]={code:code,hi:Math.round(hi)||0,lo:Math.round(lo)||0,pop:num(d.precipitation_probability_max)};
    });
    if(!Object.keys(days).length)throw new Error('weather empty');
    var cur=j.current||{};
    WX={key:key,at:Date.now(),days:days,now:typeof cur.temperature_2m==='number'&&typeof cur.weather_code==='number'?{t:Math.round(cur.temperature_2m)||0,code:cur.weather_code}:null};store.set('fb.wx',WX);
    wxBusy=false;wxFail=false;wxNext=0;softRender();
  }).catch(function(){
    wxBusy=false;wxFail=true;wxNext=Date.now()+300000;
    if(!(WX&&WX.key===key))softRender();
  });
}
function setPlace(pl){
  commit('family',{type:'place',place:pl});
  wxFail=false;wxNext=0;state.places=null;
  renderAll();
}
/* 동네 찾기: 한글 주소를 잘 아는 OpenStreetMap에서 먼저 찾고, 안 되면 날씨 서비스의 지명 검색으로 한 낱말씩 찾습니다 */
function getJSON(url){return fetch(url).then(function(r){if(!r.ok)throw new Error('search '+r.status);return r.json();});}
function placeFromOSM(q){
  return getJSON('https://nominatim.openstreetmap.org/search?q='+encodeURIComponent(q)+'&format=jsonv2&countrycodes=kr&accept-language=ko&limit=8').then(function(list){
    return (Array.isArray(list)?list:[]).map(function(x){
      var lat=parseFloat(x.lat),lon=parseFloat(x.lon);
      var parts=String(x.display_name||x.name||'').split(',').map(function(t){return t.trim();}).filter(function(t){return t&&!/^[\d-]+$/.test(t)&&t!=='대한민국';}).reverse();
      if(isNaN(lat)||isNaN(lon)||!parts.length)return null;
      return {full:parts.join(' '),name:parts.slice(-2).join(' '),lat:+lat.toFixed(2),lon:+lon.toFixed(2)};
    }).filter(Boolean);
  });
}
function placeFromWeather(word){
  return getJSON('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(word)+'&count=8&language=ko&countryCode=KR').then(function(j){
    return (j.results||[]).filter(function(x){return typeof x.latitude==='number'&&typeof x.longitude==='number';}).map(function(x){
      var parts=[];
      [x.admin1,x.admin2,x.admin3,x.name].forEach(function(n){if(n&&parts.indexOf(n)<0)parts.push(n);});
      return {full:parts.join(' '),name:parts.slice(-2).join(' '),lat:+x.latitude.toFixed(2),lon:+x.longitude.toFixed(2)};
    });
  });
}
function findPlace(q){
  var words=q.split(/[\s,]+/).filter(function(w){return w.length>1;});
  function tidy(list){
    var seen={},out=[];
    list.forEach(function(x){var k=x.full+'|'+x.lat+'|'+x.lon;if(!seen[k]){seen[k]=1;out.push(x);}});
    function score(x){return words.filter(function(w){return x.full.indexOf(w)>=0;}).length;}
    return out.sort(function(a,b){return score(b)-score(a);}).slice(0,8);
  }
  function byWords(){
    /* 뒤 낱말(동)부터 찾고, 없으면 앞 낱말(구, 시)로 */
    var order=words.slice().reverse(),failed=0;
    return order.reduce(function(p,w){
      return p.then(function(found){
        if(found.length)return found;
        return placeFromWeather(w).catch(function(){failed++;return [];});
      });
    },Promise.resolve([])).then(function(found){
      if(!found.length&&failed===order.length)throw new Error('search failed');
      return tidy(found);
    });
  }
  return placeFromOSM(q).then(function(list){return list.length?tidy(list):byWords();},byWords);
}

/* ---------- 데이터 읽기 ---------- */
function fam(){return DB.family;}
function kids(){return fam().kids;}
var MAX_KIDS=4,KID_IDS=['a','b','c','d'];
/* 일정 종류. 하교 시각은 학교·유치원, 방과후, 돌봄 중 가장 늦게 끝나는 시각으로 계산해요 */
var KIND_OPTS=[['school','학교·유치원'],['after','방과후'],['care','돌봄'],['academy','학원'],['move','이동'],['home','하원·집'],['etc','기타']];
/* 아이가 셋 이상이면 "모두", 둘이면 "둘 다" */
function allLabel(){return kids().length>2?'모두':'둘 다';}
function freeKidId(){var used=kids().map(function(k){return k.id;});return KID_IDS.filter(function(x){return used.indexOf(x)<0;})[0]||('k'+Date.now().toString(36));}
function freeColor(){var used=kids().map(function(k){return k.color;});return Object.keys(COLOR_NAME).filter(function(c){return used.indexOf(c)<0;})[0]||'green';}
function addKid(name,grade){
  if(kids().length>=MAX_KIDS)return null;
  var k={id:freeKidId(),name:name||('아이'+(kids().length+1)),grade:grade||'',color:freeColor()};
  commit('family',{type:'kid-add',kid:k});return k;
}
function delKid(id){
  if(kids().length<=1)return;
  commit('family',{type:'kid-del-f',id:id});commit('notices',{type:'kid-del-n',id:id});commit('state',{type:'kid-del-s',id:id});
  if(state.kid===id){state.kid=kids()[0].id;store.set('fb.kid',state.kid);}
  if(state.pkid===id)state.pkid='both';
}
function kidOf(id){return kids().filter(function(k){return k.id===id;})[0]||kids()[0];}
function daily(kid){return (fam().daily||{})[kid]||[];}
function rawDef(kid,w){return ((fam().days||{})[kid]||{})[w]||null;}
/* 요일 일정 = 그 아이 요일 일정 + 공통 일정 */
function dayDef(kid,w){
  var base=rawDef(kid,w),cm=(fam().common||[]).length?commonFor(kid,w):[];
  if(!cm.length)return base;
  var d=base?clone(base):{supplies:[],items:[]};
  d.items=(d.items||[]).concat(cm).sort(function(p,q){return toMin(p.t)-toMin(q.t);});
  return d;
}
function studyList(kid,w){return (((fam().study||{})[kid]||{})[w]||[]).map(function(s){return typeof s==='string'?{t:s,opt:false}:s;});}
function choreList(kid,w){return (((fam().chores||{})[kid]||{})[w]||[]).slice();}
function studyNames(kid,w){return studyList(kid,w).map(function(s){return s.opt?'('+s.t+')':s.t;}).join(', ');}
function subjColor(name){var S=fam().subjects||{};for(var k in S){if(name.indexOf(k)===0)return S[k];}return '';}
function curMonth(){return ymd(today()).slice(0,7);}
/* 지난달에 키우던 펫이 있고 이번 달 펫을 아직 안 골랐으면 고르기부터 */
/* 달이 바뀌어도 펫은 그대로. 어른(마지막 단계)까지 다 키우면 다음 친구를 고릅니다 */
function needPick(r){return stageOf(r.points||0)>=STAGE_AT.length-1;}
function checked(key){return !!(DB.state.checks||{})[key];}
function rw(kid){
  var s=(fam().rewards||{})[kid]||{},p=prog(DB.state,kid);
  var pet=PETC[p.pet]?p.pet:(PETC[s.pet]?s.pet:'dog');
  return {pet:pet,points:p.points,stickers:p.stickers,care:p.care,ok:p.ok,month:p.month||'',history:p.history||{}};
}
function nowMin(){if(state.fakeMin!=null)return state.fakeMin;var d=new Date();return d.getHours()*60+d.getMinutes();}
function kidsInView(){return state.mode==='kid'?[state.kid]:(state.pkid==='both'?kids().map(function(k){return k.id;}):[state.pkid]);}
function eachItem(kid,fn){
  var all=DB.notices[kid]||{};
  Object.keys(all).sort().forEach(function(day){all[day].forEach(function(it){fn(day,it);});});
}
/* 이 날만 고친 내용: 뺄 것과 더할 것 */
function tweakOf(kid,date,kind){var x=(((fam().tweaks||{})[kid]||{})[ymd(date)]||{})[kind]||{};return {skip:x.skip||[],add:x.add||[]};}
function itemKey(it){return it.t+' '+it.title;}
function dayPlan(kid,date){
  var def=holiday(date)?null:dayDef(kid,date.getDay()),tw=tweakOf(kid,date,'day');
  var ch=(((fam().changes||{})[kid]||{})[ymd(date)])||{};
  var items=((def&&def.items)||[]).map(function(a){
    var x={},c=ch[a.title];
    Object.keys(a).forEach(function(k){x[k]=a[k];});
    if(c){Object.keys(c).forEach(function(k){if(k!=='note'&&k!=='cancel')x[k]=c[k];});if(c.cancel)x.cancel=c.note||'휴강';else x.changed=c.note||'변경';}
    if(tw.skip.indexOf(itemKey(a))>=0)x.cancel='이 날은 쉼';
    return x;
  });
  tw.add.forEach(function(a){if(a&&a.t&&a.title)items.push({t:a.t,end:a.end||'',kind:'etc',title:a.title,note:a.note||'',changed:'이 날만'});});
  items.sort(function(p,q){return toMin(p.t)-toMin(q.t);});
  var live=items.filter(function(i){return !i.cancel;});
  if(!live.length)return null;
  return {def:def||{supplies:[]},items:items,first:live[0].t,last:live[live.length-1].t};
}
function nextPlan(kid,d){
  var x=d;
  for(var i=0;i<21;i++){x=addDays(x,1);var p=dayPlan(kid,x);if(p)return {date:x,plan:p};}
  return null;
}
function timing(items,m){
  var live=items.filter(function(i){return !i.cancel;}),cur=null,next=null;
  live.forEach(function(it,i){
    var s=toMin(it.t),e=it.end?toMin(it.end):(live[i+1]?toMin(live[i+1].t):s+1);
    it._end=e;
    if(m>=s&&m<e)cur=it;
    if(s>m&&!next)next=it;
  });
  return {cur:cur,next:next,first:live[0],last:live[live.length-1]};
}
function eventsOn(date,ks,withAdds){
  var t=ymd(date),out=[],h=holiday(date);
  if(h)out.push({kind:'hol',text:h});
  (fam().calendar||[]).forEach(function(e){
    if(t<e.d||t>(e.end||e.d))return;
    if(e.who&&ks.indexOf(e.who)<0)return;
    out.push({kind:'cal',text:e.t,who:e.who||'',start:t===e.d,id:e.id||'',range:e.end&&e.end>e.d?fmtMD(fromYmd(e.d))+' ~ '+fmtMD(fromYmd(e.end)):''});
  });
  /* 오늘·내일의 "내용수정"으로 그날만 넣은 일정도 달력 칸에 보여요. 두 아이에게 같은 시각·이름이면 하나로 */
  var adds={};
  if(withAdds)ks.forEach(function(kid){
    tweakOf(kid,date,'day').add.forEach(function(a){
      if(!a||!a.t||!a.title)return;
      var k=a.t+'|'+a.title;
      if(adds[k]){adds[k].who='';return;}
      adds[k]={kind:'add',text:t12(a.t)+' '+a.title,who:kid,min:toMin(a.t)};
    });
  });
  Object.keys(adds).map(function(k){return adds[k];}).sort(function(p,q){return p.min-q.min;}).forEach(function(x){out.push(x);});
  /* 같은 날 알림장 항목이 여러 날 알림장에 똑같이 적혀 있으면 한 번만, 부모가 숨긴 항목은 빼요 */
  ks.forEach(function(kid){
    var seen={},hide={};tweakOf(kid,date,'note').skip.forEach(function(x){hide[noteKey(x)]=1;});
    eachItem(kid,function(day,it){
      if(it.kind!=='note'||it.date!==t)return;
      var k=noteKey(it.text);if(!k||seen[k]||hide[k])return;seen[k]=1;
      out.push({kind:'note',text:it.text,who:kid});
    });
  });
  return out;
}
function noteKey(x){return String(x||'').replace(/[\s.,·!?~]/g,'').toLowerCase();}
/* 알림장에서 온 '알아둘 것' 목록. 부모 화면에서는 항목마다 숨기기 단추가 나와요 */
function notesUl(kid,date,notes,cls){
  var par=state.mode==='parent',t=ymd(date);
  return '<ul class="notes'+(cls?' '+cls:'')+'">'+notes.map(function(x){
    return '<li class="is-hot">'+esc(x)+(par?' <button type="button" class="note-x" data-act="note-hide" data-kid="'+kid+'" data-day="'+t+'" data-text="'+esc(x)+'" aria-label="'+esc(x)+' 숨기기" title="이 날 화면에서 숨기기">×</button>':'')+'</li>';
  }).join('')+'</ul>';
}
function notesFor(kid,date){return eventsOn(date,[kid]).filter(function(e){return e.kind!=='hol';}).map(function(e){return e.text;});}
function extraSupplies(kid,date,raw){
  var t=ymd(date),def=holiday(date)?null:dayDef(kid,date.getDay()),list=[],tw=tweakOf(kid,date,'prep');
  eachItem(kid,function(day,it){if(it.kind==='supply'&&it.date===t)supplyNames(it.text).forEach(function(n){list.push({text:n,src:'알림장',hot:true});});});
  ((def&&def.supplies)||[]).forEach(function(n){list.push({text:n,src:DOW[date.getDay()]+'요일',hot:true});});
  if(raw)return uniq(list);
  tw.add.forEach(function(n){list.unshift({text:n,src:'이 날만',hot:true});});
  return uniq(list).filter(function(i){return tw.skip.indexOf(i.text)<0;});
}
function suppliesFor(kid,date,raw){
  var skip=raw?[]:tweakOf(kid,date,'prep').skip;
  /* 매일 챙기는 것은 학교나 유치원에 가는 날에만 */
  return uniq(extraSupplies(kid,date,raw).concat(isSchool(date)?daily(kid).map(function(n){return {text:n,src:'매일'};}):[])).filter(function(i){return skip.indexOf(i.text)<0;});
}
function todoItems(kid,d,raw){
  var t=ymd(d),hwDay=ymd(isSchool(d)?d:prevSchool(d)),list=[];
  eachItem(kid,function(day,it){
    if(it.kind!=='todo')return;
    if(it.due){
      if(day<=t&&it.due>=t)list.push({text:it.text,src:it.due===t?'오늘까지':DOW[fromYmd(it.due).getDay()]+'요일까지',hot:true,key:kid+'|todo|'+day+'|'+it.text});
    }else if(day===hwDay)list.push({text:it.text,src:'알림장',key:kid+'|todo|'+day+'|'+it.text});
  });
  studyList(kid,d.getDay()).forEach(function(s){list.push({text:s.t,src:s.opt?'선택':'계획표',study:true,opt:s.opt,key:kid+'|todo|'+t+'|study|'+s.t});});
  choreList(kid,d.getDay()).forEach(function(x){list.push({text:x,src:'할 일',key:kid+'|todo|'+t+'|chore|'+x});});
  if(raw)return uniq(list);
  var tw=tweakOf(kid,d,'todo');
  list=uniq(list).filter(function(i){return tw.skip.indexOf(i.text)<0;});
  tw.add.forEach(function(x){list.push({text:x,src:'이 날만',hot:true,key:kid+'|todo|'+t+'|add|'+x});});
  return uniq(list);
}
function todoState(kid,d){
  var items=todoItems(kid,d||today()),need=items.filter(function(i){return !i.opt;}),done=need.filter(function(i){return checked(i.key);}).length;
  return {items:items,need:need.length,done:done,all:need.length>0&&done===need.length};
}
function nowNext(kid){
  var d=today(),m=nowMin(),plan=dayPlan(kid,d),o={sub:''},np=nextPlan(kid,d);
  var tomorrow=np?(addDays(d,1).getTime()===np.date.getTime()?'내일 ':DOW[np.date.getDay()]+'요일 ')+t12ap(np.plan.first)+' '+np.plan.items[0].title:'일정 없음';
  if(!plan){o.rest=true;o.text='오늘은 쉬는 날';o.next=tomorrow;return o;}
  var tm=timing(plan.items,m);
  if(tm.cur){o.text=tm.cur.nowTitle||tm.cur.title;if(tm.cur.end)o.sub=t12ap(tm.cur.end)+'까지';}
  else if(m<toMin(tm.first.t))o.text='나갈 준비';
  else if(m>=tm.last._end)o.text='오늘 일정 끝';
  else o.text='다음 일정 기다리는 중';
  if(tm.next){o.nextTime=t12ap(tm.next.t);o.next=tm.next.title;}else o.next=tomorrow;
  o.plan=plan;o.tm=tm;
  return o;
}
function prepItems(kid,n,w){
  var t=ymd(n),items=suppliesFor(kid,n);
  w=w||weatherFor(n);
  if(w.umbrella&&tweakOf(kid,n,'prep').skip.indexOf('우산')<0)items.unshift({text:'우산',src:'날씨',hot:true});
  items=uniq(items);
  items.forEach(function(it){it.key=kid+'|prep|'+t+'|'+it.text;});
  return items;
}
function prepInfo(kid){
  var d=today(),m=nowMin(),morning=isSchool(d)&&!!dayPlan(kid,d)&&m<540,np=nextPlan(kid,d),n=morning?d:(np?np.date:nextSchool(d)),t=ymd(n),w=weatherFor(n);
  var items=prepItems(kid,n,w);
  var plan=dayPlan(kid,n),plain=[];
  if(plan){
    plain.push(plan.first+' '+plan.items[0].title);
    if(plan.def.program)plain.push('방과후 '+plan.def.program.title+' '+plan.def.program.start+', '+plan.def.program.place);
  }
  return {date:n,items:items,done:items.filter(function(i){return checked(i.key);}).length,hot:notesFor(kid,n),plain:plain,weather:w,
    title:morning?'나가기 전 준비':(addDays(d,1).getTime()===n.getTime()?'내일 준비':DOW[n.getDay()]+'요일 준비'),
    tag:morning?'':(m>=1080?'지금 챙길 시간':'')};
}
function stageOf(points){var s=0;for(var i=0;i<STAGE_AT.length;i++)if(points>=STAGE_AT[i])s=i;return s;}
/* 칭찬 스티커 판은 달마다 새로 시작하고, 목표는 그 달의 평일 수입니다 */
function monthGoal(d){
  var n=0;
  for(var x=new Date(d.getFullYear(),d.getMonth(),1);x.getMonth()===d.getMonth();x=addDays(x,1))if(isSchool(x))n++;
  return n;
}
function stickerCount(r,d){var pre=ymd(d).slice(0,7);return Object.keys(r.stickers).filter(function(k){return k.slice(0,7)===pre;}).length;}
/* 하루의 순서: 아이가 다 체크하면 물, 부모가 확인하면 먹이와 스티커 */
function dayReward(kid){
  var r=rw(kid),t=ymd(today()),s=todoState(kid),care=r.care[t]||{},ok=!!r.ok[t];
  var pick=needPick(r);
  return {r:r,day:t,all:s.all,ok:ok,care:care,pick:pick,canWater:!pick&&(s.all||ok)&&!care.water,canFood:!pick&&ok&&!care.food};
}

/* ---------- 그리기: 위쪽 ---------- */
function kidStyle(){
  function vars(id,p,kid){
    return '[data-kid="'+id+'"]{--kid:'+kid[0]+';--kid-tint:'+kid[1]+';--kid-ink:'+kid[2]+';--board:'+p[3]+';--board-line:'+p[4]+';--board-edge:'+p[5]+';--chalk-soft:'+p[6]+';--chalk-yellow:'+p[7]+'}';
  }
  $('#kid-style').textContent=vars('both',PALETTE.green,['#2F6B57','#E4EFEA','#1F4B3D'])+'\n'+kids().map(function(k){
    var p=PALETTE[k.color]||PALETTE.green;
    return vars(k.id,p,p);
  }).join('\n');
}
/* 설정 화면: 정보(학교·학원 정보), 일정(매주 반복되는 내용), 설정(기기와 가족 설정) 세 갈래 */
var INFO_TABS=[['info','정보'],['plan','일정'],['set','설정']],DRAG=null;
/* 설정 안의 갈래: 가족·아이 / 연결·초대 / 화면·잠금. 연결 전이거나 연결이 풀렸으면 연결·초대부터 */
var SET_TABS=[['kids','가족·아이'],['conn','연결·초대'],['screen','화면·잠금']];
function setTabNow(){
  if(!GH.cfg||state.noFamily||GH.status==='auth'||GH.status==='denied')return state.setTab==='screen'||state.setTab==='kids'?state.setTab:'conn';
  return state.setTab||'kids';
}
function enterInfo(tab){
  if(state.view!=='info')state.backView=state.view;
  state.view='info';
  /* 연결 전에는 기기 연결이 있는 설정 갈래부터, 연결한 뒤에는 정보부터 */
  state.infoTab=tab||(GH.cfg?'info':'set');
  if(!GH.cfg||state.noFamily||GH.status==='auth'||GH.status==='denied')state.setTab='conn';
}
function leaveInfo(){state.view=state.backView&&state.backView!=='info'?state.backView:'home';}
function renderTop(){
  if(!kids().some(function(k){return k.id===state.kid;}))state.kid=kids()[0].id;
  if(state.pkid!=='both'&&!kids().some(function(k){return k.id===state.pkid;}))state.pkid='both';
  var app=$('#app'),parent=state.mode==='parent',multi=state.mode!=='kid',cur=multi?state.pkid:state.kid;
  app.setAttribute('data-kid',cur);app.setAttribute('data-mode',state.mode);
  var who=(multi&&kids().length>1?[['both',allLabel()]]:[]).concat(kids().map(function(k){return [k.id,k.name];}));
  if(multi&&kids().length===1&&state.pkid==='both')cur=kids()[0].id;
  $('#who').setAttribute('aria-label',state.view==='info'?'설정 갈래':'누구 것을 볼까요');
  if(state.view==='info')$('#who').innerHTML=INFO_TABS.map(function(w){
    return '<button type="button" data-act="info-tab" data-tab="'+w[0]+'" id="info-tab-'+w[0]+'" data-kid="both" aria-pressed="'+(w[0]===(state.infoTab||'info'))+'"><span class="nm">'+w[1]+'</span></button>';
  }).join('');
  else $('#who').innerHTML=who.map(function(w){
    return '<button type="button" data-act="who" data-who="'+w[0]+'" id="who-'+w[0]+'" data-kid="'+w[0]+'" aria-pressed="'+(w[0]===cur)+'">'+(w[0]==='both'?'':'<span class="kid-dot"></span>')+'<span class="nm">'+esc(w[1])+'</span></button>';
  }).join('');
  var tabs=[['yday','어제'],['home','오늘·내일'],['week','주간'],['month','월간'],['year','연간']],yd=ymd(addDays(today(),-1));
  $('#tabs').innerHTML=tabs.map(function(t){
    var on=t[0]==='yday'?(state.view==='day'&&state.dayDate===yd):(t[0]===state.view||(t[0]==='week'&&state.view==='day'&&state.dayDate!==yd));
    return '<button type="button" data-act="tab" data-view="'+t[0]+'" id="tab-'+t[0]+'" aria-pressed="'+on+'">'+t[1]+'</button>';
  }).join('');
  $('#tabs').hidden=state.view==='info';
  var lb=$('#lock-btn'),sb=$('#parent-btn');
  lb.innerHTML=icon(parent?'unlock':'lock')+'<span class="lock-role">'+{kid:'아이용',parent:'부모용',home:'보기용'}[ROLE]+'</span>';
  lb.setAttribute('aria-label',parent?'잠그기':'잠금 풀기');lb.setAttribute('title',parent?'잠그기':'잠금 풀기');
  sb.innerHTML=icon('gear')+'<span class="set-txt">설정</span>';sb.setAttribute('aria-label',state.view==='info'?'설정 닫기':'설정');sb.setAttribute('aria-pressed',String(state.view==='info'));
  renderNow();
  try{sessionStorage.setItem('fb.keep',JSON.stringify({view:state.view==='info'?'home':state.view,pkid:state.pkid,day:state.dayDate}));}catch(e){}
}
/* 맨 윗줄 가운데: 현재 시각, 날짜, 현재 날씨 */
var WXLINK=store.get('fb.wxlink','');
function wxLink(){
  var p=place();
  if(WXLINK==='naver')return 'https://weather.naver.com/';
  if(WXLINK==='kma')return 'https://www.weather.go.kr/w/index.do';
  if(WXLINK==='google')return 'https://www.google.com/search?q='+encodeURIComponent((p?p.name+' ':'')+'날씨');
  return /^https?:\/\//.test(WXLINK)?WXLINK:'';
}
/* 맨 위 날짜를 누르면 열 곳 (기기마다). 구글 캘린더는 휴대폰에서 앱으로 열리도록 기기에 맞는 주소를 씁니다 */
var DATELINK=store.get('fb.datelink',''),DATEVIEW=store.get('fb.dateview','month'),MAPLINK=store.get('fb.maplink','naver');
/* 주소를 누르면 여는 지도. 안드로이드는 지도 앱을 바로 부르고, 앱이 없으면 웹 지도로. 그 밖에는 웹 지도 주소(앱이 그 주소를 맡으면 앱으로 열림) */
function mapLink(q){
  var e=encodeURIComponent(q),web={naver:'https://map.naver.com/p/search/'+e,kakao:'https://map.kakao.com/link/search/'+e,google:'https://www.google.com/maps/search/?api=1&query='+e},w=web[MAPLINK]||web.naver;
  if(!isAndroid())return w;
  var back=';S.browser_fallback_url='+encodeURIComponent(w)+';end';
  if(MAPLINK==='kakao')return 'intent://search?q='+e+'#Intent;scheme=kakaomap;package=net.daum.android.map'+back;
  if(MAPLINK==='google')return 'intent://www.google.com/maps/search/?api=1&query='+e+'#Intent;scheme=https;package=com.google.android.apps.maps'+back;
  return 'intent://search?query='+e+'&appname='+encodeURIComponent(location.origin+location.pathname)+'#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap'+back;
}
function webUrl(u){
  u=String(u||'').trim();
  if(u&&!/^[a-z][a-z0-9+.\-]*:/i.test(u)&&/^[^\s\/]+\.[^\s]+$/.test(u))u='https://'+u;
  return /^https?:\/\/[^\s]+$/i.test(u)?u:'';
}
/* 안드로이드의 브라우저는 앱이 브라우저에 열어 둔 화면만 띄울 수 있는데, 구글 캘린더 앱은 일정 링크만 열어 두어서
   달력 화면은 웹으로 엽니다. 앱을 꼭 열려면 Play 스토어의 앱 화면을 거쳐 "열기"를 누르는 길이 있습니다. */
function isAndroid(){return /Android/i.test(navigator.userAgent);}
function isIOS(){return /iPhone|iPad|iPod/i.test(navigator.userAgent);}
function dateLink(){
  var web='https://calendar.google.com/calendar/u/0/r/'+({month:'month',week:'week',day:'day',agenda:'agenda'}[DATEVIEW]||'month');
  if(DATELINK==='gcal')return isIOS()?'googlecalendar://':web;
  if(DATELINK==='gstore'){
    if(isAndroid())return 'intent://details?id=com.google.android.calendar#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url='+encodeURIComponent('https://play.google.com/store/apps/details?id=com.google.android.calendar')+';end';
    return isIOS()?'googlecalendar://':web;
  }
  return /^https?:\/\//.test(DATELINK)?DATELINK:'';
}
/* ---------- 타이머: 맨 위 시계를 누르면 이 기기에서 도는 타이머. 화면이 켜져 있는 동안 끝나면 소리와 진동 ---------- */
var TIMER=store.get('fb.timer',null),tmTick=null,tmRing=null,tmCtx=null,tmWake=null;
var CLOCK_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
var TM_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="7"/><path d="M12 14V10M10 3h4M12 3v4"/></svg>';
function tmLeft(){return !TIMER?0:(TIMER.paused?TIMER.left:Math.max(0,TIMER.end-Date.now()));}
function tmFmt(ms){var x=Math.ceil(ms/1000),hh=Math.floor(x/3600),mm=Math.floor(x%3600/60),ss=x%60;return (hh?hh+':'+('0'+mm).slice(-2):mm)+':'+('0'+ss).slice(-2);}
function tmName(ms){var x=Math.round(ms/1000),mm=Math.floor(x/60),ss=x%60;return (mm?mm+'분':'')+(ss||!mm?(mm?' ':'')+ss+'초':'');}
function tmText(){return !TIMER?'':(TIMER.done?'끝':tmFmt(tmLeft())+(TIMER.paused?' 멈춤':''));}
function tmSave(){if(TIMER)store.set('fb.timer',TIMER);else store.del('fb.timer');}
function tmAudio(){
  try{var A=window.AudioContext||window.webkitAudioContext;if(!A)return null;if(!tmCtx)tmCtx=new A();if(tmCtx.state==='suspended')tmCtx.resume();return tmCtx;}catch(e){return null;}
}
function tmBeep(){
  var c=tmAudio();if(!c)return;
  try{
    var t0=c.currentTime;
    [0,0.2,0.4].forEach(function(d){
      var o=c.createOscillator(),g=c.createGain();
      o.type='sine';o.frequency.value=880;
      g.gain.setValueAtTime(0.0001,t0+d);g.gain.exponentialRampToValueAtTime(0.4,t0+d+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t0+d+0.16);
      o.connect(g);g.connect(c.destination);o.start(t0+d);o.stop(t0+d+0.18);
    });
  }catch(e){}
}
function tmRingOn(){
  var n=0;
  tmBeep();
  try{if(navigator.vibrate)navigator.vibrate([300,150,300,150,300]);}catch(e){}
  clearInterval(tmRing);
  tmRing=setInterval(function(){n++;if(!TIMER||!TIMER.done||n>20){clearInterval(tmRing);return;}tmBeep();},1500);
}
function tmWakeOn(){
  try{if(navigator.wakeLock&&!tmWake&&!document.hidden)navigator.wakeLock.request('screen').then(function(w){tmWake=w;w.addEventListener('release',function(){tmWake=null;});}).catch(function(){});}catch(e){}
}
function tmWakeOff(){try{if(tmWake)tmWake.release();}catch(e){}tmWake=null;}
function tmShow(){
  /* 창이 열려 있으면 창을, 아니면 맨 위를 다시 그림. 창이 닫힐 때 맨 위 줄 배치를 다시 맞춤 */
  if(state.modal&&state.modal.type==='timer'){$('#modal-box').innerHTML=timerModal();state.dirty=true;renderNow();topRows();}
  else if(state.modal){state.dirty=true;renderNow();topRows();}
  else renderAll(true);
}
function tmUpdate(){
  if(!TIMER){clearInterval(tmTick);tmTick=null;return;}
  if(!TIMER.paused&&!TIMER.done&&tmLeft()<=0){
    TIMER.done=true;tmSave();tmRingOn();tmWakeOff();
    if(!state.modal)openModal({type:'timer'});
    tmShow();return;
  }
  var a=document.getElementById('timer-chip-t'),b2=document.getElementById('timer-big');
  if(a)a.textContent=tmText();
  if(b2)b2.textContent=TIMER.done?'0:00':tmFmt(tmLeft());
}
function tmRun(){clearInterval(tmTick);tmTick=setInterval(tmUpdate,250);if(TIMER&&!TIMER.done&&!TIMER.paused)tmWakeOn();}
function tmStart(ms){
  ms=Math.max(1000,Math.min(86400000,Math.round(ms)));
  tmAudio();clearInterval(tmRing);
  TIMER={total:ms,end:Date.now()+ms,left:ms,paused:false,done:false};tmSave();store.set('fb.timer.last',ms);
  tmRun();tmShow();
}
function tmStop(){TIMER=null;tmSave();clearInterval(tmRing);clearInterval(tmTick);tmTick=null;tmWakeOff();}
function timerModal(){
  var h='<div class="sheet-head"><h2 id="modal-title">타이머</h2><span class="sheet-meta">이 기기에서만 돌아요</span></div>';
  if(TIMER&&TIMER.done)return h+'<p class="tm-big is-done" id="timer-big">0:00</p><p class="tm-msg">'+tmName(TIMER.total)+' 타이머가 끝났어요.</p>'
    +'<div class="row-btns end"><button type="button" class="btn" data-act="tm-again" id="tm-again">'+tmName(TIMER.total)+' 한 번 더</button><button type="button" class="btn btn-primary" data-act="tm-ok" id="tm-ok">확인</button></div>';
  if(TIMER)return h+'<p class="tm-big'+(TIMER.paused?' is-paused':'')+'" id="timer-big" aria-live="off">'+tmFmt(tmLeft())+'</p><p class="tm-msg">'+tmName(TIMER.total)+' 타이머'+(TIMER.paused?', 멈춰 있어요':'')+'</p>'
    +'<div class="row-btns tm-btns"><button type="button" class="btn" data-act="tm-add" id="tm-add">1분 더</button><button type="button" class="btn" data-act="tm-pause" id="tm-pause">'+(TIMER.paused?'계속':'잠깐 멈춤')+'</button><button type="button" class="btn" data-act="tm-stop" id="tm-stop">그만두기</button></div>'
    +'<div class="row-btns end"><button type="button" class="btn btn-primary" data-act="modal-close" id="modal-close">닫기</button></div><p class="hint">닫아도 계속 돌아가고, 맨 위 시계 옆에 남은 시간이 보여요.</p>';
  var last=store.get('fb.timer.last',600000),lm=Math.floor(last/60000),ls=Math.round(last%60000/1000);
  return h+'<div class="tm-presets">'+[3,5,10,15,20,30].map(function(n){return '<button type="button" class="btn" data-act="tm-preset" data-min="'+n+'" id="tm-p-'+n+'">'+n+'분</button>';}).join('')+'</div>'
    +'<div class="form"><div class="tm-custom"><span class="tm-lab">원하는 시간</span><input type="number" id="tm-min" inputmode="numeric" min="0" max="600" value="'+lm+'" aria-label="분"><span>분</span><input type="number" id="tm-sec" inputmode="numeric" min="0" max="59" value="'+ls+'" aria-label="초"><span>초</span><button type="button" class="btn btn-primary" data-act="tm-start" id="tm-start">시작</button></div>'
    +'<p class="err" id="tm-err" role="alert"></p></div>'
    +'<div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">닫기</button></div><p class="hint">끝나면 소리와 진동으로 알려요. 화면이 켜져 있고 같이체크가 떠 있을 때만 알릴 수 있어요.</p>';
}

/* ---------- 앱 바로가기 ----------
   안드로이드: 앱이 그 웹 주소를 받도록 되어 있으면 앱이 바로 열리고, 아니면 브라우저가 Play 스토어의 앱 화면으로 보냄(거기서 "열기").
   아이폰: 앱마다 다른 전용 주소를 알 수 없어 App Store의 앱 화면을 엶(거기서 "열기"). 그 밖의 기기: 웹 사이트. */
var APPS={
  hiclass:{name:'하이클래스',short:'Hi',pkg:'com.iscreammedia.app.hiclass.android',ios:'1472488819',web:'https://www.hiclass.net/'},
  ealimi:{name:'e알리미',short:'e',pkg:'com.ewut.allealimi',ios:'899929551',web:'https://www.ealimi.com/'}
};
function links(){var l=fam().links;return Array.isArray(l)?l:[{app:'hiclass'},{app:'ealimi'}];}
function linkName(l){return l.app&&APPS[l.app]?APPS[l.app].name:(l.name||'바로가기');}
function safeLink(u){
  u=String(u||'').trim();
  var m=u.match(/^([a-z][a-z0-9+.\-]*):\/\//i);
  return !m||/^(javascript|data|vbscript|file|blob|about)$/i.test(m[1])?'':u;
}
function linkUrl(l){
  var a=l.app&&APPS[l.app];
  if(!a)return safeLink(l.url);
  if(isAndroid())return 'intent://'+a.web.replace(/^https:\/\//,'')+'#Intent;scheme=https;package='+a.pkg+';end';
  if(isIOS())return 'itms-apps://apps.apple.com/app/id'+a.ios;
  return a.web;
}
function linkShort(l){return l.app&&APPS[l.app]?APPS[l.app].short:String(l.name||'').trim().slice(0,2)||'앱';}
function linkChips(kid){
  if(state.mode!=='parent')return '';
  var h=links().map(function(l,i){
    return l.kid&&l.kid!==kid?'':'<button type="button" class="btn quick-btn" data-act="app-open" data-i="'+i+'" aria-label="'+esc(linkName(l))+' 열기" title="'+esc(linkName(l))+' 열기">'+esc(linkShort(l))+'</button>';
  }).join('');
  return h?'<span class="quick">'+h+'</span>':'';
}
/* 주소 찾기: 카카오(다음) 우편번호 서비스를 누를 때만 불러와서 편집 칸 아래에 띄움 */
function loadPostcode(done){
  if(window.daum&&window.daum.Postcode){done(true);return;}
  var sc=document.createElement('script'),fin=false,end=function(ok){if(fin)return;fin=true;done(ok);};
  sc.src='https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  sc.onload=function(){end(!!(window.daum&&window.daum.Postcode));};
  sc.onerror=function(){sc.remove();end(false);};
  setTimeout(function(){end(!!(window.daum&&window.daum.Postcode));},8000);
  document.head.appendChild(sc);
}
function addrFind(){
  var box=$('#addr-layer');if(!box)return;
  if(!box.hidden){box.hidden=true;box.innerHTML='';return;}
  box.hidden=false;box.innerHTML='<p class="hint">주소 찾기를 불러오는 중이에요.</p>';
  loadPostcode(function(ok){
    var bx=$('#addr-layer');if(!bx||bx.hidden)return;
    if(!ok){bx.innerHTML='<p class="err">주소 찾기를 불러오지 못했어요. 주소를 직접 적어 주세요.</p>';return;}
    bx.innerHTML='';
    try{
      new window.daum.Postcode({width:'100%',height:'100%',oncomplete:function(data){
        var a=data.roadAddress||data.jibunAddress||data.address||'';
        if(data.buildingName)a+=' ('+data.buildingName+')';
        var inp=$('#info-addr'),b2=$('#addr-layer');
        if(inp){inp.value=a;inp.focus();}
        if(b2){b2.hidden=true;b2.innerHTML='';}
      }}).embed(bx,{autoClose:false});
    }catch(err){bx.innerHTML='<p class="err">주소 찾기를 열지 못했어요. 주소를 직접 적어 주세요.</p>';}
  });
}
function openLink(url){if(/^https?:/.test(url))window.open(url,'_blank','noopener');else window.location.href=url;}
function renderNow(){
  var d=today(),m=nowMin(),w=weatherFor(d),p=place(),cur=p&&WX&&WX.key===wxKey(p)&&WX.now&&Date.now()-WX.at<5400000?WX.now:null,wx;
  if(w.none)wx=esc(p?w.none:'날씨 설정 전');
  else if(cur){var k=WMO[cur.code]||['cloud','흐림'];wx=icon(k[0])+'<span class="nb-now">지금</span> <b>'+cur.t+'°</b> <span class="nb-lab">'+k[1]+'</span><span class="nb-range">'+w.low+'° / '+w.high+'°</span>';}
  else wx=icon(w.sky)+'<span class="nb-lab">'+esc(w.label)+'</span><span class="nb-range">'+w.low+'° / '+w.high+'°</span>'+(w.sample?'<span class="sample">예시</span>':'');
  var h=Math.floor(m/60),link=wxLink();
  var dfull=d.getFullYear()+'년 '+fmtFull(d);
  $('#nowbar').innerHTML=(dateLink()?'<button type="button" class="nb-date is-link" data-act="date-open" id="date-open" aria-label="'+dfull+', 캘린더 열기">'+fmtDotY(d)+'</button>':'<span class="nb-date" aria-label="'+dfull+'">'+fmtDotY(d)+'</span>')
    +'<button type="button" class="nb-time" data-act="timer-open" id="timer-open" aria-label="'+(h<12?'오전':'오후')+' '+(h%12||12)+'시 '+(m%60)+'분. 타이머 열기" title="타이머">'+CLOCK_ICON+'<span class="nb-clock"><small>'+(h<12?'오전':'오후')+'</small> '+(h%12||12)+':'+('0'+m%60).slice(-2)+'</span></button>'
    +(TIMER?'<button type="button" class="nb-timer'+(TIMER.done?' is-done':'')+'" data-act="timer-open" id="timer-chip" aria-label="타이머">'+TM_ICON+'<span id="timer-chip-t">'+tmText()+'</span></button>':'')
    +(link?'<button type="button" class="nb-wx is-link" data-act="wx-open" id="wx-open" aria-label="날씨 자세히 보기">'+wx+'</button>':'<span class="nb-wx">'+wx+'</span>');
}
function renderSync(){
  var el=$('#sync'),b=$('#banner'),text,bad=false,note='';
  if(!GH.cfg){text='예시 화면';note='예시 화면이에요. 설정(PIN 0000)에서 기기를 연결하면 우리 가족 내용이 보여요.';}
  else if(GH.status==='auth'&&isDrive()){text='구글 연결이 끝났어요.';bad=true;note='구글 로그인은 약 1시간마다 새로 받아야 해요. 화면을 아무 곳이나 한 번 누르면 다시 연결돼요. 안 되면 옆의 "구글 다시 연결"을 눌러 주세요.'+(OPS.length?' 보낼 것 '+OPS.length+'건은 연결되면 보내요.':'');}
  else if(GH.status==='fauth'&&isFire()){text='로그인이 풀렸어요.';bad=true;note='fire';}
  else if(GH.status==='denied'&&isFire()){text='이 계정은 쓸 수 없어요.';bad=true;note='이 구글 계정은 우리 가족 목록에 없어요. 설정에서 가족 계정으로 다시 연결해 주세요.';}
  else if(GH.status==='auth'){text='접근 키가 맞지 않아요.';bad=true;note='접근 키가 맞지 않거나 기한이 지났어요. 설정에서 다시 연결해 주세요.';}
  else if(GH.status==='denied'&&isDrive()){text='가족 파일을 열 수 없어요.';bad=true;note='이 구글 계정으로는 가족 파일을 열 수 없어요. 파일이 지워졌거나 초대가 취소됐을 수 있어요.';}
  else if(GH.status==='denied'){text='이 접근 키로는 저장할 수 없어요.';bad=true;note='이 접근 키에 데이터 저장소를 읽고 쓰는 권한이 없어요. 권한을 확인하고 설정에서 다시 연결해 주세요.';}
  else if(GH.status==='offline'){text='연결이 끊겼어요. 마지막으로 받은 내용이에요.'+(OPS.length?' 보낼 것 '+OPS.length+'건':'');bad=true;}
  else text=(isFire()?'실시간 연결됨':'연결됨')+(OPS.length?', 보내는 중 '+OPS.length+'건':'');
  if(state.moved&&GH.cfg&&!isDrive()){text='구글 드라이브로 옮겨졌어요.';bad=true;note='가족 내용을 구글 드라이브로 옮겼어요. 이 기기도 이어서 쓰려면 초대받은 구글 계정으로 연결해 주세요. 그 전까지는 보기만 돼요.';}
  if(GH.cfg&&state.noFamily)note='데이터 저장소에 가족 데이터가 아직 없어서 예시가 보여요. 설정에서 가족 데이터 파일을 넣어 주세요.';
  el.textContent=text;el.classList.toggle('is-bad',bad);$('#ver').textContent='v.'+APP_V;
  b.textContent=note;b.hidden=!note;
  if(note&&state.moved&&GH.cfg&&!isDrive())b.insertAdjacentHTML('beforeend',' <button type="button" class="btn btn-sm btn-primary" data-act="g-moved" id="g-moved">구글로 연결</button>');
  /* 구글 연결이 끊겼을 때: 짧은 안내와 눈에 띄는 "지금 다시 연결" 버튼 */
  b.classList.toggle('is-rc',!!(note&&((GH.status==='auth'&&isDrive())||note==='fire')));
  if(note==='fire'){b.hidden=false;b.innerHTML='<div class="rc" role="alert"><span class="rc-ico" aria-hidden="true">⟳</span><div class="rc-tx"><b>로그인이 풀렸어요</b><span>가족 구글 계정으로 한 번만 다시 로그인해 주세요.</span></div><button type="button" class="rc-btn" data-act="fb-connect"><span>지금</span> <span>다시 연결</span></button></div>';}
  if(note&&GH.status==='auth'&&isDrive())b.innerHTML='<div class="rc" role="alert"><span class="rc-ico" aria-hidden="true">⟳</span><div class="rc-tx"><b>구글 연결이 끊겼어요</b><span>1시간마다 한 번 다시 연결해야 해요.'+(OPS.length?' 보낼 것 '+OPS.length+'건 대기 중.':'')+'</span></div><button type="button" class="rc-btn" data-act="g-again" id="g-again"><span>지금</span> <span>다시 연결</span></button></div>';
  /* 처음 연 기기와 초대 링크로 연 기기에는 PIN 없이 바로 누를 수 있는 버튼을 보여 줘요 */
  var invitedHere=state.joinCode&&!(isDrive()&&GH.cfg.fileId===state.joinCode);
  if(invitedHere){
    b.textContent='가족에게 초대받았어요. 아래 버튼을 누르고 초대받은 구글 계정으로 로그인한 뒤, 뜨는 창에서 "같이체크 가족 데이터" 파일을 골라 주세요.';b.hidden=false;
    b.insertAdjacentHTML('beforeend',' <button type="button" class="btn btn-sm btn-primary" data-act="g-join-now">초대받은 가족 파일 열기</button>');
  }else if(!GH.cfg){
    b.textContent='예시 화면이에요. 처음이면 "구글로 시작하기", 가족에게 초대받았으면 "초대받은 가족 파일 찾기"를 눌러 주세요.';b.hidden=false;
    b.insertAdjacentHTML('beforeend',' <button type="button" class="btn btn-sm btn-primary" data-act="g-start">구글로 시작하기</button> <button type="button" class="btn btn-sm" data-act="g-find">초대받은 가족 파일 찾기</button>');
  }
}

/* ---------- 그리기: 오늘·내일 ---------- */
function readOnly(){return state.mode==='view';}
function tempsHTML(w){
  return '<span class="temps">'+w.low+'° / '+w.high+'°</span>'+(w.pop!=null&&w.pop>=30?'<span class="temps">비·눈 확률 '+w.pop+'%</span>':'')+(w.sample?'<span class="sample">예시</span>':'');
}
function weatherHTML(w){
  if(w.none)return '<div class="weather"><div class="weather-tip">'+esc(w.none)+'</div></div>';
  return '<div class="weather">'+icon(w.sky)+'<div>'+esc(w.label)+tempsHTML(w)+'</div><div class="weather-tip">'+esc(w.tip)+'</div></div>';
}
/* 하루의 어느 때인지에 따라 가장 크게 보일 칸이 달라집니다.
   아침: 오늘 준비, 낮: 오늘 일정, 저녁: 오늘 할 일, 밤(할 일을 다 했거나 늦은 시간): 내일 준비 */
function phaseOf(kid){
  var d=today(),m=nowMin(),plan=dayPlan(kid,d),s=todoState(kid,d),done=!s.need||s.all||!!rw(kid).ok[ymd(d)];
  if(!plan)return done||m>=1140?'night':'rest';
  if(m<540&&isSchool(d))return 'morning';
  if(m<toMin(plan.last))return 'day';
  return done||m>=1230?'night':'evening';
}
var FOCUS={morning:['prep'],day:['day'],evening:['todo','prep'],night:['prep'],rest:['todo','prep']};
/* 아침에는 나갈 준비에 필요한 것만: 어제 알림장과 나가기 전 준비, 오늘 일정, 오늘 할 일. 내일 일정과 오늘 알림장은 빼요 */
/* 학교에 있는 시간에는 오늘 것만: 다음 날 준비와 다음 날 일정은 하교한 뒤부터 보여요 */
/* 칸 순서는 시간대가 바뀌어도 같게: 오늘 일정, 알림장, 오늘의 할 일, 준비. 아침(9시 전)만 나갈 준비를 맨 앞에 둠.
   하교 전에는 준비(다음 날 준비와 다음 날 일정)를 숨기고, 어제 알림장은 칸 위에 접어서 따로 둠 */
function preOut(kid){return !!kid&&phaseOf(kid)==='day'&&nowMin()<schoolOut(kid);}
function panelOrder(ph,kid){
  if(ph==='morning')return ['prep','day','todo'];
  if(preOut(kid))return ['day','notice','todo'];
  return ['day','notice','todo','prep'];
}
/* 하교 시각: 오늘 일정 중 학교·유치원, 방과후, 돌봄 칸이 가장 늦게 끝나는 시각. 그런 칸이 없으면 오늘 일정의 마지막 시각 */
function schoolOut(kid){
  var plan=dayPlan(kid,today());if(!plan)return 0;
  var out=-1;(plan.items||[]).forEach(function(it){if(it.kind==='school'||it.kind==='after'||it.kind==='care')out=Math.max(out,toMin(it.end||it.t));});
  return out>=0?out:toMin(plan.last);
}
/* 칸 제목 앞의 작은 그림: 어떤 칸인지 한눈에 */
var SEC_ICO={
  day:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"></rect><path d="M3.5 10h17M8 3v4M16 3v4"></path><circle cx="12" cy="15" r="1.6" fill="currentColor" stroke="none"></circle>',
  next:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"></rect><path d="M3.5 10h17M8 3v4M16 3v4M10 13.5l3 2-3 2"></path>',
  notice:'<rect x="5" y="4" width="14" height="17" rx="2"></rect><path d="M9 4V3h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4"></path>',
  todo:'<rect x="4" y="4" width="16" height="16" rx="3"></rect><path d="M8 12.2l2.8 2.8L16.5 9"></path>',
  prep:'<path d="M7 8V6.5A2.5 2.5 0 0 1 9.5 4h5A2.5 2.5 0 0 1 17 6.5V8"></path><rect x="4.5" y="8" width="15" height="12.5" rx="3"></rect><path d="M9 13h6"></path>',
  tprep:'<path d="M7 8V6.5A2.5 2.5 0 0 1 9.5 4h5A2.5 2.5 0 0 1 17 6.5V8"></path><rect x="4.5" y="8" width="15" height="12.5" rx="3"></rect><path d="M9 14.2l2.2 2.2L15.5 12"></path>'
};
function secIco(k){return SEC_ICO[k]?'<span class="sec-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+SEC_ICO[k]+'</svg></span>':'';}
function head(id,title,meta,tag){
  return '<div class="sheet-head"><h2 id="'+id+'">'+secIco(id.split('-title-')[0])+title+(tag?'<span class="tag-time">'+tag+'</span>':'')+'</h2><span class="sheet-meta">'+(meta||'')+'</span></div>';
}
/* 준비물 그림: 이름에 든 낱말로 그림 글자를 고름. 위에서부터 먼저 맞는 것을 쓰고, 맞는 것이 없으면 작은 점 */
/*SUPPLY-ICONS*/
var SUPPLY_ICONS=[
  [/우산|우비|우의/,'☂️'],[/장화/,'🥾'],
  [/우유갑|우유팩|페트병|재활용|빈병|요구르트병|휴지심/,'♻️'],[/상자|박스/,'📦'],
  [/도시락/,'🍱'],[/식판/,'🍽️'],[/수저|숟가락|젓가락|포크/,'🥄'],[/물통|물병|텀블러|컵/,'🥤'],
  [/간식|과자/,'🍪'],[/우유/,'🥛'],[/음료|주스/,'🧃'],
  [/양치|칫솔|치약/,'🪥'],[/손수건|휴지|물티슈|티슈/,'🧻'],[/수건|비누|손세정/,'🧼'],[/선크림|로션|핸드크림/,'🧴'],
  [/마스크/,'😷'],[/상비약|감기약|약봉투|^약$|밴드|연고/,'💊'],[/체온|온도계/,'🌡️'],
  [/실내화|운동화|신발|슬리퍼/,'👟'],[/양말/,'🧦'],
  [/수영|수모|수경|래쉬가드|래시가드/,'🏊'],[/도복/,'🥋'],
  [/외투|잠바|점퍼|겉옷|패딩/,'🧥'],[/장갑/,'🧤'],[/목도리/,'🧣'],[/모자/,'🧢'],[/선글라스/,'🕶️'],[/안경/,'👓'],[/이름표|명찰/,'🏷️'],[/바지/,'👖'],
  [/체육복|여벌|티셔츠|조끼|옷/,'👕'],[/앞치마/,'🍳'],
  [/버스|교통카드/,'🚌'],[/지갑/,'👛'],[/카드/,'💳'],[/돈|현금|용돈|회비|참가비/,'💰'],[/열쇠/,'🔑'],
  [/가방|에코백|주머니/,'🎒'],
  [/신청서|동의서|안내장|통신문|회신|서류|설문|확인서|서명/,'📝'],
  [/색연필|크레파스|사인펜|네임펜|매직|형광펜/,'🖍️'],[/물감|팔레트|붓|클레이|찰흙|점토/,'🎨'],
  [/색종이|도화지|스케치북|신문지|골판지|한지|종이/,'📄'],[/가위/,'✂️'],[/딱풀|물풀|목공풀|^풀$|테이프/,'📎'],
  [/줄자|삼각자|각도기|컴퍼스|^자$/,'📏'],
  [/노트북|크롬북/,'💻'],[/공책|노트|일기|알림장|수첩|독서록|받아쓰기/,'📓'],
  [/필통|연필|지우개|샤프/,'✏️'],[/볼펜|펜$/,'🖊️'],
  [/교과서|익힘|문제집|학습지|프린트|도서|책/,'📚'],
  [/리코더|단소|오카리나|실로폰|멜로디언|캐스터네츠|탬버린|소고|악기|우쿨렐레|바이올린/,'🎵'],
  [/줄넘기/,'🏃'],[/배드민턴|라켓|셔틀콕/,'🏸'],[/야구|글러브/,'⚾'],[/축구|농구|피구|배구|탱탱볼|공$/,'⚽'],
  [/이어폰|헤드셋|헤드폰/,'🎧'],[/충전기|보조배터리/,'🔌'],[/태블릿|패드/,'📱'],[/휴대폰|핸드폰/,'📱'],
  [/돗자리/,'🧺'],[/이불|낮잠|베개/,'🛏️'],[/화분|씨앗|모종|식물/,'🌱'],[/사진/,'🖼️'],[/장난감|인형|보드게임/,'🧸'],
  [/비닐|봉지|봉투/,'🛍️'],[/머리끈|머리띠|빗$/,'🎀'],[/시계/,'⌚']
];
function supplyIcon(text){
  var t=String(text||'').replace(/\s+/g,'');
  for(var i=0;i<SUPPLY_ICONS.length;i++)if(SUPPLY_ICONS[i][0].test(t))return SUPPLY_ICONS[i][1];
  return '';
}
/*END-SUPPLY-ICONS*/
function supplyIco(text){var e=supplyIcon(text);return '<span class="ico'+(e?'':' is-none')+'" aria-hidden="true">'+e+'</span>';}
function checkRow(id,item){
  var todo=/\|todo\|/.test(item.key||''),c=item.study?subjColor(item.text):'',ico=/\|prep\|/.test(item.key||'')?supplyIco(item.text):'';
  /* 할 일은 모두 앞에 점을 붙여 줄을 맞춤. 과목은 과목 색, 그 밖은 회색 */
  if(todo&&!c)c='#B8C2BC';
  var wide=todo&&(item.hot||item.text.length>7);
  return '<li'+(wide?' class="is-wide"':'')+'><label class="check" for="'+id+'"><input type="checkbox" id="'+id+'" data-key="'+esc(item.key)+'"'+(checked(item.key)?' checked':'')+(readOnly()?' disabled':'')+'><span class="box" aria-hidden="true"></span><span class="txt'+(item.hot?' is-hot-txt':'')+'">'+(c?'<span class="subj" style="background:'+c+'"></span>':'')+ico+esc(item.text)+'</span><span class="src'+(item.hot?' is-hot':'')+'">'+esc(item.src)+'</span></label></li>';
}
/* 칸 속 내용: 아이 화면의 칸과 "둘 다" 카드가 같이 씁니다 */
function apGroups(parts,tag,cls){
  var out='',cur='',buf='';
  function flush(){if(buf)out+='<div class="ap-group is-'+(cur==='오전'?'am':'pm')+'"><span class="ap-label">'+cur+'</span><'+tag+' class="'+cls+'">'+buf+'</'+tag+'></div>';buf='';}
  parts.forEach(function(x){if(x.h!==cur){flush();cur=x.h;}buf+=x.html;});
  flush();
  return out;
}
function tlRows(items,nn,m){
  return apGroups(items.map(function(it){
    var cls='',tags='',note=[];
    if(it.kind==='move')cls+=' is-move';
    if(it.cancel){cls+=' is-cancel';tags+='<span class="mini">'+esc(it.cancel)+'</span>';}
    else{
      if(it.changed)tags+='<span class="mini">'+esc(it.changed)+'</span>';
      if(nn&&nn.tm.cur===it){cls+=' is-now';tags='<span class="now-tag">지금</span>'+tags;}
      else if(nn&&it._end<=m)cls+=' is-past';
      if(it.end&&!it.hideEnd)note.push((ap(it.end)!==ap(it.t)?ap(it.end)+' ':'')+t12(it.end)+'까지');
      if(it.note)note.push(it.note);
    }
    return {h:ap(it.t),html:'<li class="'+cls.trim()+'"><span class="tl-time">'+t12(it.t)+'</span><span><span class="tl-title">'+esc(it.title)+'</span>'+tags+(note.length?'<span class="tl-note">'+esc(note.join(', '))+'</span>':'')+'</span></li>'};
  }),'ol','tl');
}
function span12(plan){return plan.first===plan.last?t12ap(plan.first):t12ap(plan.first)+' ~ '+t12ap(plan.last);}
/* 오늘 일정과 알림장은 한 칸을 나눠 씁니다. 일정 중에는 일정이, 끝난 뒤에는 알림장이 펼쳐지고, 하나를 펼치면 다른 하나는 접힙니다 */
/* 오늘 일정과 알림장은 따로 접고 펼쳐요. 알림장은 기본으로 펼침, 오늘 일정은 일정이 끝나면 기본으로 접힘 */
function secOpen(kid,sec){
  var k=kid+'|'+sec;if(state.closed&&k in state.closed)return !state.closed[k];
  if(sec==='day'){var plan=dayPlan(kid,today());return !!plan&&nowMin()<toMin(plan.last);}
  return true;
}
function accOpen(kid){
  if(state.acc[kid])return state.acc[kid];
  var plan=dayPlan(kid,today());
  return plan&&nowMin()<toMin(plan.last)?'day':'notice';
}
function accHead(kid,sec,title,meta,open,extra){
  return '<div class="acc-row'+(open?' is-open':'')+'" data-act="acc" data-kid="'+kid+'" data-sec="'+sec+'"><h2 class="acc-h"><button type="button" class="acc-btn" data-act="acc" data-kid="'+kid+'" data-sec="'+sec+'" id="acc-'+sec+'-'+kid+'" aria-expanded="'+open+'"><span class="acc-title" id="'+sec+'-title-'+kid+'">'+secIco(sec)+title+'</span>'+TRI+'</button></h2>'
    +(extra?'<span class="acc-extra">'+extra+'</span>':'')+'<span class="sheet-meta">'+meta+'</span></div>';
}
/* 부모 화면의 "고치기": 칸 제목 줄 오른쪽에 작게 붙여 칸 높이를 늘리지 않음. row는 접히는 칸(오늘 일정)처럼 제목 줄에 못 넣을 때 */
function tweakBtn(kid,date,kind,row){
  if(state.mode!=='parent')return '';
  var name={day:'일정',todo:'할 일',prep:'준비물'}[kind];
  var b='<button type="button" class="btn btn-sm tw-btn" data-act="tweak" data-kid="'+kid+'" data-day="'+ymd(date)+'" data-kind="'+kind+'" id="tw-'+kind+'-'+kid+'-'+ymd(date)+'" aria-label="'+fmtMD(date)+' '+name+', 이 날만 내용수정">'+'내용수정</button>';
  return row?'<div class="tw-row">'+b+'</div>':' '+b;
}
function secDay(kid){
  var d=today(),nn=nowNext(kid),notes=notesFor(kid,d),open=secOpen(kid,'day');
  var h=accHead(kid,'day','오늘 일정',nn.plan?span12(nn.plan):(holiday(d)||'쉬는 날'),open);
  if(notes.length)h+=notesUl(kid,d,notes,'is-today');
  if(!open)return h+'<p class="acc-sum">'+(nn.rest?'오늘은 쉬는 날이에요.':'지금 '+esc(nn.text)+(nn.sub?' '+nn.sub:''))+'</p>';
  if(nn.rest)return h+'<p class="empty">오늘은 정해진 일정이 없어요.</p>'+tweakBtn(kid,d,'day',true);
  return h+tlRows(nn.plan.items,nn,nowMin())+tweakBtn(kid,d,'day',true);
}
function nextLabel(date){return addDays(today(),1).getTime()===date.getTime()?'내일':DOW[date.getDay()]+'요일';}
/* 다음 날 일정(접힘): 제목을 누르면 펼쳐져요. 펼친 상태는 화면이 다시 그려져도 유지돼요 */
function nextFold(kid){
  var np=nextPlan(kid,today()),key='next-'+kid,open=!!(state.fold&&state.fold[key]);
  var sum=np?esc(nextLabel(np.date))+' 일정 <span class="sheet-meta">'+fmtMD(np.date)+', '+span12(np.plan)+'</span>':'다음 날 일정 <span class="sheet-meta">정해진 일정이 없어요</span>';
  return '<details class="next-fold" data-fold="'+key+'"'+(open?' open':'')+'><summary>'+sum+'</summary>'
    +(np?'<div class="next-body">'+tlRows(np.plan.items,null,0)+tweakBtn(kid,np.date,'day')+'</div>':'')+'</details>';
}
document.addEventListener('toggle',function(e){var d=e.target;if(d&&d.getAttribute&&d.getAttribute('data-fold')){state.fold=state.fold||{};state.fold[d.getAttribute('data-fold')]=d.open;}},true);
function secNext(kid){
  var np=nextPlan(kid,today());
  if(!np)return head('next-title-'+kid,'내일 일정','')+'<p class="empty">정해진 일정이 없어요.</p>';
  return head('next-title-'+kid,nextLabel(np.date)+' 일정',fmtMD(np.date)+', '+span12(np.plan)+tweakBtn(kid,np.date,'day'))+tlRows(np.plan.items,null,0);
}
function confirmHTML(kid){
  var q=dayReward(kid),y=addDays(today(),-1),ty=ymd(y),h='<div class="confirm">';
  if(q.ok)h+='<span class="confirm-ok">확인했어요. 오늘 스티커 1개</span>'+(q.care.food?'':'<button type="button" class="btn btn-sm" data-act="confirm" data-kid="'+kid+'" data-day="'+q.day+'" data-on="0" id="unconfirm-'+kid+'">확인 취소</button>');
  else h+='<button type="button" class="btn btn-sm btn-primary" data-act="confirm" data-kid="'+kid+'" data-day="'+q.day+'" data-on="1" id="confirm-'+kid+'"'+(q.all?'':' disabled')+'>다 한 것 확인했어요</button>'+(q.all?'':'<span class="confirm-note">할 일이 모두 체크되면 누를 수 있어요</span>');
  /* 어제 것을 잘못 눌렀을 때 되돌리기. 어제 먹이까지 준 날은 펫이 이미 자랐으므로 그대로 */
  if(q.r.ok[ty]&&!(q.r.care[ty]&&q.r.care[ty].food))h+='<button type="button" class="btn btn-sm" data-act="confirm" data-kid="'+kid+'" data-day="'+ty+'" data-on="0" id="unconfirm-y-'+kid+'">어제 스티커 취소</button>';
  if(!q.r.ok[ty]&&todoState(kid,y).all)h+='<button type="button" class="btn btn-sm" data-act="confirm" data-kid="'+kid+'" data-day="'+ty+'" data-on="1" id="confirm-y-'+kid+'">어제 것도 확인 (스티커만)</button>';
  return h+'</div>';
}
function secTodo(kid){
  var s=todoState(kid),q=dayReward(kid),line='';
  if(q.ok)line='<div class="done-line'+(state.justDone===kid?' pop':'')+'"><span>부모님이 확인했어요. 칭찬 스티커를 받았어요.</span><span class="stamp" role="img" aria-label="참 잘했어요 도장">참<br>잘했어요</span></div>';
  else if(s.all)line='<div class="done-line"><span>다 했어요. 물을 줄 수 있어요. 부모님이 확인하면 스티커를 받아요.</span></div>';
  return head('todo-title-'+kid,'오늘의 할 일',(s.need?s.done+' / '+s.need+' 완료':'')+tweakBtn(kid,today(),'todo'))
    +(s.items.length?'<ul class="checks two" data-group="todo" data-kid="'+kid+'">'+s.items.map(function(it,i){return checkRow('chk-'+kid+'-todo-'+i,it);}).join('')+'</ul>':'<p class="empty">오늘 할 일이 아직 없어요.</p>')
    +line+(state.mode==='parent'?confirmHTML(kid):'');
}
/* 오늘 일정이 진행 중일 때(학교·학원에 있는 동안)는 오늘 챙긴 것을 칸 맨 위에 */
function tprepTop(kid){var d=today(),plan=dayPlan(kid,d);return !!plan&&isSchool(d)&&nowMin()>=540&&nowMin()<toMin(plan.last);}
function secPrep(kid){
  var p=prepInfo(kid),w=p.weather,when=ymd(p.date)===ymd(today())?'오늘':nextLabel(p.date),isToday=ymd(p.date)===ymd(today());
  return head('prep-title-'+kid,p.title,(isToday?'':fmtMD(p.date)+' '+DOW[p.date.getDay()]+', ')+p.done+' / '+p.items.length+' 챙김'+tweakBtn(kid,p.date,'prep'),p.tag)
    +(w.none?'<p class="hint wx-none">'+esc(w.none)+'</p>':'<div class="prep-weather">'+icon(w.sky)+'<span><b class="wx-day">'+when+' 날씨</b> '+esc(w.label)+tempsHTML(w)+'</span></div>')
    +(p.items.length?'<ul class="checks cols" data-group="prep" data-kid="'+kid+'">'+p.items.map(function(it,i){return checkRow('chk-'+kid+'-prep-'+i,it);}).join('')+'</ul>':'<p class="empty">따로 챙길 것이 없어요.</p>')
    +(p.hot.length?'<h3 class="sub">알아둘 것</h3>'+notesUl(kid,p.date,p.hot,''):'')
    ;
}
/* 등교한 뒤에는 준비 칸이 다음 날로 넘어가므로, 오늘 챙긴 것은 접어서 아래에 둠. 펼치면 다시 체크할 수 있음 */
function todayPrepHTML(kid,top){
  var d=today(),items=isSchool(d)&&dayPlan(kid,d)?prepItems(kid,d):[];
  if(!items.length)return '';
  var open=!!(state.tprep||{})[kid],done=items.filter(function(i){return checked(i.key);}),miss=items.filter(function(i){return !checked(i.key);});
  var h='<div class="ynote tprep'+(top?' is-top':'')+'"><button type="button" class="acc-btn" data-act="tprep" data-kid="'+kid+'" id="tprep-'+kid+'" aria-expanded="'+open+'"><span class="ynote-title">'+secIco('tprep')+'오늘 챙긴 것</span>'+TRI+'<span class="sheet-meta">'+done.length+' / '+items.length+' 챙김</span></button>';
  if(open)return h+'<ul class="checks cols" data-group="tprep" data-kid="'+kid+'">'+items.map(function(it,i){return checkRow('chk-'+kid+'-tprep-'+i,it);}).join('')+'</ul></div>';
  return h+(miss.length?'<p class="ynote-keys"><span class="tp-lab">안 챙긴 것</span>'+miss.map(function(it){return '<span class="is-hot">'+esc(it.text)+'</span>';}).join('')+'</p>':'<p class="ynote-keys"><span class="tp-lab">다 챙겼어요</span></p>')+'</div>';
}
/* 따로 박스로 보이는 칸: 아침의 어제 알림장, 낮의 오늘 챙긴 것 */
function secYnote(kid){return ymd(prepInfo(kid).date)===ymd(today())?prevNoticeHTML(kid):'';}
function secTprep(kid){return tprepTop(kid)?todayPrepHTML(kid,true):'';}
function prevNoticeHTML(kid){
  var d=today(),pd=prevSchool(d),items=(DB.notices[kid]||{})[ymd(pd)],open=!!state.ynote[kid];
  if(!items||!items.length)return '';
  var label=addDays(d,-1).getTime()===pd.getTime()?'어제':DOW[pd.getDay()]+'요일';
  var h='<div class="ynote"><button type="button" class="acc-btn" data-act="ynote" data-kid="'+kid+'" id="ynote-'+kid+'" aria-expanded="'+open+'"><span class="ynote-title">'+secIco('notice')+label+' 알림장</span>'+TRI+'<span class="sheet-meta">'+fmtMD(pd)+', '+items.length+'줄</span></button>';
  if(open)return h+'<ol class="note-lines is-small">'+items.map(function(it){return '<li><span class="line">'+esc(it.raw)+'</span></li>';}).join('')+'</ol></div>';
  return h+'</div>';
}
/* 보여 줄 알림장: 오늘(쉬는 날이면 가장 최근 등교일) 것. 없으면 비어 있다고 보고 붙여넣기를 먼저 권합니다 */
function noticeDay(){var d=today();return ymd(isSchool(d)?d:prevSchool(d));}
function noticeNow(kid){var day=noticeDay(),items=(DB.notices[kid]||{})[day];return items&&items.length?{day:day,items:items}:null;}
function secNotice(kid){
  var n=noticeNow(kid),open=secOpen(kid,'notice'),parent=state.mode==='parent';
  var h=accHead(kid,'notice','알림장',n?fmtMD(fromYmd(n.day))+', '+n.items.length+'줄':'아직 없음',open,linkChips(kid));
  if(!open)return h;
  if(n)return h+'<ol class="note-lines is-small">'+n.items.map(function(it){return '<li><span class="line">'+esc(it.raw)+'</span></li>';}).join('')+'</ol>'
    +'<div class="row-btns"><button type="button" class="btn btn-sm" data-act="note" data-kid="'+kid+'" id="note-btn-'+kid+'">'+(parent?'알림장 고치기':'크게 보기')+'</button></div>';
  return h+'<p class="empty">'+fmtMD(fromYmd(noticeDay()))+' 알림장이 아직 없어요.</p>'
    +'<div class="row-btns"><button type="button" class="btn btn-sm'+(parent?' btn-primary':'')+'" data-act="note" data-kid="'+kid+'" id="note-btn-'+kid+'">'+(parent?'알림장 붙여넣기':'지난 알림장 보기')+'</button></div>';
}
function panel(kid,name,cls){
  function box(h,cls){return h?'<div class="sbox'+(cls?' '+cls:'')+'">'+h+'</div>':'';}
  /* 알림장은 오늘 일정 다음 칸. 하교 뒤에는 다음 날 준비 아래에 다음 날 일정을 접어 둬요 */
  var body={day:function(k){return box(secTprep(k),'is-tprep')+box(secDay(k));},
    todo:secTodo,
    notice:function(k){return box(secNotice(k));},prep:function(k){var y=secYnote(k),after=phaseOf(k)!=='morning';return (y?box(y,'is-ynote')+box(secPrep(k)):(after?box(secPrep(k)):secPrep(k)))+(after?box(nextFold(k),'is-fold'):'');},next:secNext}[name](kid);
  return '<section class="sheet '+cls+'" data-panel="'+name+'" aria-labelledby="'+name+'-title-'+kid+'">'+body+'</section>';
}
function petPickHTML(kid,r){
  var off=readOnly(),prev=PET_NAME[r.pet]||'강아지';
  return '<div class="pet-pick"><div class="pet-art">'+petSVG(r.pet,4)+'</div><p class="pet-say">'+prev+'가 다 자랐어요! 다음에 키울 친구를 골라요. '+prev+'는 앨범에 들어가요.</p>'
    +(off?'<p class="hint">아이 기기나 부모 화면에서 고를 수 있어요.</p>':'')
    +'<div class="pet-opts" role="group" aria-label="이번 달에 키울 친구">'+PET_ORDER.map(function(k){
      return '<button type="button" class="pet-opt" data-act="pet-pick" data-kid="'+kid+'" data-pet="'+k+'" id="pet-pick-'+kid+'-'+k+'"'+(off?' disabled':'')+'>'+petSVG(k,3)+'<span>'+PET_NAME[k]+'</span></button>';
    }).join('')+'</div></div>';
}
function albumBtn(kid,r){
  var n=Object.keys(r.history).length;
  return '<button type="button" class="btn btn-sm pet-album" data-act="sticker-log" data-kid="'+kid+'" id="sticker-log-'+kid+'">월별 스티커</button>'
    +(n?'<button type="button" class="btn btn-sm pet-album" data-act="album" data-kid="'+kid+'" id="album-'+kid+'">지난 친구들 '+n+'</button>':'');
}
/* 칭찬 스티커는 달마다 새로 시작하고, 지난 달 결과는 여기서 달별로 봅니다 */
/* ---------- 키·몸무게 기록 창. 넣기·고치기·지우기는 부모용 화면에서만 ---------- */
var GW={h:{min:40,max:200,u:'cm'},w:{min:5,max:150,u:'kg'}};
function dotDay(t){return t.replace(/-/g,'.')+'.';}
function parseDay(v){
  var m=String(v).trim().match(/^(?:(\d{2,4})\D+)?(\d{1,2})\D+(\d{1,2})\D*$/),d=today();if(!m)return null;
  var y=m[1]?(+m[1]<100?2000+(+m[1]):+m[1]):d.getFullYear(),x=new Date(y,+m[2]-1,+m[3]);
  return x.getMonth()===+m[2]-1&&x<=d?ymd(x):null;
}
function gCal(m){
  var p=m.cal.split('-'),y=+p[0],mo=+p[1]-1,first=new Date(y,mo,1),n=new Date(y,mo+1,0).getDate(),t=ymd(today()),h='';
  for(var i=0;i<first.getDay();i++)h+='<span></span>';
  for(var dd=1;dd<=n;dd++){var k=ymd(new Date(y,mo,dd));h+='<button type="button" class="gc-d'+(k===m.day?' on':'')+(k===t?' is-today':'')+'" data-act="g-day" data-day="'+k+'"'+(k>t?' disabled':'')+' aria-pressed="'+(k===m.day)+'">'+dd+'</button>';}
  return '<div class="gc-top"><button type="button" class="gc-mv" data-act="g-cal" data-step="-1" aria-label="이전 달">‹</button><b>'+y+'년 '+(mo+1)+'월</b><button type="button" class="gc-mv" data-act="g-cal" data-step="1" aria-label="다음 달"'+(m.cal>=t.slice(0,7)?' disabled':'')+'>›</button></div>'
    +'<div class="gc-grid">'+DOW.map(function(w){return '<span class="gc-w">'+w+'</span>';}).join('')+h+'</div>';
}
function gWheel(k){
  var c=GW[k],h='',n=Math.round((c.max-c.min)*10);
  for(var i=0;i<=n;i++)h+='<div class="wh-i" data-act="g-wv" data-w="'+k+'" data-i="'+i+'">'+n1(c.min+i/10)+'</div>';
  return '<div class="wheel" id="wheel-'+k+'" data-w="'+k+'" aria-hidden="true"><div class="wh-pad"></div>'+h+'<div class="wh-pad"></div></div>';
}
function growthModal(m){
  var kid=m.kid,par=state.mode==='parent',phone=$('#app').getAttribute('data-form')==='phone',ro=phone?' readonly':'',g=growData(kid),days=Object.keys(g).sort().reverse(),L=growLast(kid),nm=esc(kidOf(kid).name);
  if(m.day==null){m.day=ymd(today());m.cal=m.day.slice(0,7);m.h=L?L.h:120;m.w=L?L.w:25;m.open='';}
  var h='<div class="sheet-head"><h2 id="modal-title">'+nm+' 키·몸무게</h2><button type="button" class="btn btn-sm" data-act="modal-close" id="modal-close">닫기</button></div>';
  if(par){
    h+='<div class="gform" data-open="'+m.open+'">'
      +'<div class="gf gf-day"><label for="g-day">날짜</label><div class="gf-in"><input id="g-day" type="text" inputmode="numeric" autocomplete="off" value="'+dotDay(m.day)+'" data-act="g-open" data-p="day"'+ro+'><button type="button" class="gf-tog" data-act="g-open" data-p="day" aria-label="달력 열기">▾</button></div><div class="gp gp-day" id="g-cal">'+gCal(m)+'</div></div>'
      +['h','w'].map(function(k){return '<div class="gf gf-'+k+'"><label for="g-'+k+'">'+(k==='h'?'키':'몸무게')+' ('+GW[k].u+')</label><div class="gf-in"><input id="g-'+k+'" type="text" inputmode="decimal" autocomplete="off" value="'+n1(m[k])+'" data-act="g-open" data-p="'+k+'"'+ro+'><button type="button" class="gf-tog" data-act="g-open" data-p="'+k+'" aria-label="숫자 고르기 열기">▾</button></div><div class="gp gp-'+k+'">'+gWheel(k)+'</div></div>';}).join('')
      +'</div><p class="hint g-hint">'+(phone?'칸을 누르면 달력이나 숫자 고르기가 열리고, 한 번 더 누르면 바로 적을 수 있어요. 숫자는 위아래로 밀어서 맞춰요.':'날짜는 달력에서 누르고, 숫자는 위아래로 밀어서 맞춰요. 칸에 바로 적어도 돼요.')+' 처음에는 오늘 날짜와 마지막 기록이 들어 있어요.</p>'
      +'<p class="err" id="g-err" role="alert"></p><div class="row-btns end"><button type="button" class="btn btn-primary" data-act="g-save" id="g-save">'+(g[m.day]?'이 날짜 기록 바꾸기':'저장')+'</button></div>';
  }
  h+='<h3 class="sub g-sub">기록 <span class="sheet-meta">최근이 위</span></h3>';
  if(!days.length)h+='<p class="hint">아직 기록이 없어요.'+(par?'':' 부모용 화면에서 넣을 수 있어요.')+'</p>';
  else h+='<table class="gtab"><thead><tr><th scope="col">날짜</th><th scope="col">키</th><th scope="col">몸무게</th><th scope="col" class="g-diff">지난번보다</th>'+(par?'<th scope="col"><span class="sr">고치기</span></th>':'')+'</tr></thead><tbody>'
    +days.map(function(dk,i){
      var r=g[dk],o=g[days[i+1]],df=o?((r.h-o.h>=0?'+':'')+n1(r.h-o.h)+'cm / '+(r.w-o.w>=0?'+':'')+n1(r.w-o.w)+'kg'):'첫 기록';
      return '<tr'+(i===0?' class="is-last"':'')+'><td>'+dotDay(dk)+'</td><td>'+n1(r.h)+'cm</td><td>'+n1(r.w)+'kg</td><td class="g-diff">'+df+'</td>'
        +(par?'<td class="g-act"><button type="button" class="btn btn-sm" data-act="g-edit" data-day="'+dk+'">고치기</button> <button type="button" class="btn btn-sm'+(m.arm===dk?' btn-danger':'')+'" data-act="g-del" data-day="'+dk+'">'+(m.arm===dk?'정말 지우기':'지우기')+'</button></td>':'')+'</tr>';
    }).join('')+'</tbody></table>';
  if(!par&&days.length)h+='<p class="hint">기록은 부모용 화면에서 넣고 고칠 수 있어요.</p>';
  return h;
}
/* 숫자 고르기: 가운데 줄에 멈춘 숫자가 칸에 들어가요 */
function gIH(el){var it=el.querySelector('.wh-i');return it?it.getBoundingClientRect().height:0;}
function gSet(k,v,scroll){
  var c=GW[k],m=state.modal,el=document.getElementById('wheel-'+k);
  v=Math.min(c.max,Math.max(c.min,Math.round(v*10)/10));m[k]=v;
  if(!el)return;
  var i=Math.round((v-c.min)*10),old=el.querySelector('.wh-i.on');if(old)old.classList.remove('on');
  var it=el.querySelector('[data-i="'+i+'"]');if(it)it.classList.add('on');
  if(scroll){var ih=gIH(el);if(ih){el._prog=true;el.scrollTop=i*ih;}}
}
function gWheels(){
  ['h','w'].forEach(function(k){
    var el=document.getElementById('wheel-'+k);if(!el)return;
    gSet(k,state.modal[k],true);
    var tm;
    el.addEventListener('scroll',function(){
      clearTimeout(tm);tm=setTimeout(function(){
        if(el._prog){el._prog=false;return;}
        var ih=gIH(el);if(!ih)return;
        var v=GW[k].min+Math.round(el.scrollTop/ih)/10,inp=document.getElementById('g-'+k);
        gSet(k,v,false);if(inp&&state.modal.typing!==k)inp.value=n1(state.modal[k]);
      },90);
    },{passive:true});
  });
}
function gRedraw(){var y=$('#modal-box').scrollTop;$('#modal-box').innerHTML=growthModal(state.modal);gWheels();$('#modal-box').scrollTop=y;}
function stickerModal(kid){
  var r=rw(kid),cur=curMonth(),seen={};
  Object.keys(r.stickers).forEach(function(k){seen[k.slice(0,7)]=1;});seen[cur]=1;
  var months=Object.keys(seen).sort().reverse();
  return '<div class="sheet-head"><h2 id="modal-title">'+esc(kidOf(kid).name)+'의 월별 칭찬 스티커</h2><span class="sheet-meta">달마다 새로 시작해요</span></div>'
    +'<div class="stick-log">'+months.map(function(mo){
      var p=mo.split('-'),y=+p[0],m=+p[1],goal=monthGoal(new Date(y,m-1,1)),n=Object.keys(r.stickers).filter(function(k){return k.slice(0,7)===mo;}).length,slots='';
      for(var i=0;i<goal;i++)slots+='<span class="slot'+(i<n?' on':'')+'">'+(i<n?stickerSVG(r.pet):'')+'</span>';
      return '<section class="stick-mo"><h3 class="sub">'+y+'년 '+m+'월'+(mo===cur?' (이번 달)':'')+'<span class="sheet-meta">'+n+' / '+goal+'개</span>'+(n>=goal&&goal>0?'<span class="sticker-done">다 모았어요!</span>':'')+'</h3><div class="stickers">'+slots+'</div></section>';
    }).join('')+'</div>'
    +'<div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">닫기</button></div>';
}
function albumModal(kid){
  var r=rw(kid),months=Object.keys(r.history).sort().reverse();
  return '<div class="sheet-head"><h2 id="modal-title">'+esc(kidOf(kid).name)+'의 지난 친구들</h2><span class="sheet-meta">'+months.length+'마리</span></div>'
    +'<div class="album">'+months.map(function(mo){
      var h=r.history[mo],st=stageOf(h.points||0),p=mo.split('-');
      return '<figure class="album-card"><div class="album-art">'+petSVG(h.pet,st)+'</div><figcaption><b>'+p[0]+'년 '+(+p[1])+'월에 시작</b><span>'+(PET_NAME[h.pet]||'강아지')+', '+STAGE_NAME[st]+'</span><span class="sheet-meta">돌봐 준 횟수 '+(h.points||0)+'번</span></figcaption></figure>';
    }).join('')+'</div>'
    +'<div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">닫기</button></div>';
}
function petPanel(kid){
  var q=dayReward(kid),r=q.r,d=today(),real=stageOf(r.points),st=state.fakeStage!=null?state.fakeStage:real,egg=st<2,off=readOnly();
  var goal=monthGoal(d),count=Math.min(goal,stickerCount(r,d));
  var slots='';
  for(var i=0;i<goal;i++)slots+='<span class="slot'+(i<count?' on':'')+'">'+(i<count?stickerSVG(r.pet):'')+'</span>';
  var stick='<div class="pet-stick"><h3 class="sub">'+(d.getMonth()+1)+'월 칭찬 스티커 '+count+' / '+goal+'</h3><div class="stickers">'+slots+'</div>'
    +(count>=goal?'<p class="gift">이번 달 스티커를 다 모았어요!</p>':'')+'</div>';
  if(q.pick)return '<section class="sheet p-pet" id="pet-'+kid+'" data-panel="pet" aria-label="내 친구와 칭찬 스티커"><div class="pet-row is-pick">'+petPickHTML(kid,r)+'<div class="pet-side">'+stick+albumBtn(kid,r)+'</div></div></section>';
  var pct=real>=4?100:Math.round((r.points-STAGE_AT[real])/(STAGE_AT[real+1]-STAGE_AT[real])*100),say;
  if(q.canWater)say=egg?'알을 쓰다듬어 주세요.':'목이 말라요. 물 주세요!';
  else if(q.canFood)say=egg?'따뜻하게 품어 주세요.':'배고파요. 밥 주세요!';
  else if(q.care.water&&q.care.food)say='오늘도 고마워요!';
  else if(q.care.water)say=egg?'부모님이 확인해 주시면 품어 줄 수 있어요.':'부모님이 확인해 주시면 밥을 먹을 수 있어요.';
  else say=egg?'할 일을 다 하면 알을 쓰다듬어 줄 수 있어요.':'할 일을 다 하면 물을 줄 수 있어요.';
  return '<section class="sheet p-pet" id="pet-'+kid+'" data-panel="pet" aria-label="내 친구와 칭찬 스티커"><div class="pet-row">'
    +'<div class="pet-art'+(state.happy===kid?' is-happy':'')+'">'+petSVG(r.pet,st)+'</div>'
    +'<div class="pet-info"><p class="pet-say">'+say+'</p><div class="bar" role="img" aria-label="다음 모습까지 '+pct+'퍼센트"><i style="width:'+pct+'%"></i></div>'
    +'<p class="pet-next"><span class="sheet-meta">'+(PET_NAME[r.pet]||'강아지')+', '+STAGE_NAME[st]+'</span> '+(real>=4?'다 자랐어요.':'다음 모습까지 '+(STAGE_AT[real+1]-r.points)+'번 더')+'</p>'
    +'<div class="care"><button type="button" class="btn btn-sm" data-act="care" data-care="water" data-kid="'+kid+'" id="care-water-'+kid+'"'+(q.canWater&&!off?'':' disabled')+'>'+(egg?'쓰다듬어 주기':'물 주기')+'</button>'
    +'<button type="button" class="btn btn-sm" data-act="care" data-care="food" data-kid="'+kid+'" id="care-food-'+kid+'"'+(q.canFood&&!off?'':' disabled')+'>'+(egg?'품어 주기':'먹이 주기')+'</button></div></div>'
    +'<div class="pet-side">'+stick+albumBtn(kid,r)+'</div></div></section>';
}
/* 이름 줄: 이름, 키·몸무게 버튼, 지금·다음. 화면 폭에 맞춰 fitHeads가 한 줄/두 줄을 정해요 */
function growData(kid){return ((DB.state.growth||{})[kid])||{};}
function growLast(kid){var g=growData(kid),ks=Object.keys(g).sort(),k=ks[ks.length-1];return k?{day:k,h:g[k].h,w:g[k].w}:null;}
function n1(v){return (Math.round(v*10)/10).toFixed(1);}
function decSplit(v,u){var s=n1(v).split('.');return '<span class="gi">'+s[0]+'</span><span class="gd">.'+s[1]+u+'</span>';}
function growBtn(kid){
  var L=growLast(kid),nm=esc(kidOf(kid).name);
  if(!L)return '<button type="button" class="grow-btn is-empty" data-act="growth" data-kid="'+kid+'" id="grow-'+kid+'" aria-label="'+nm+' 키와 몸무게 기록">키/몸무게</button>';
  return '<button type="button" class="grow-btn" data-act="growth" data-kid="'+kid+'" id="grow-'+kid+'" aria-label="'+nm+' 키 '+n1(L.h)+'센티미터, 몸무게 '+n1(L.w)+'킬로그램, 기록 보기"><span class="g1">'+n1(L.h)+'cm / '+n1(L.w)+'kg</span><span class="g2" aria-hidden="true">'+decSplit(L.h,'cm')+decSplit(L.w,'kg')+'</span></button>';
}
function kidHead(kid){
  var nn=nowNext(kid);
  return '<div class="kh"><div class="kh-l"><h2 id="kc-'+kid+'" class="kc-name">'+esc(kidOf(kid).name)+'</h2>'+growBtn(kid)+'</div>'
    +'<div class="kh-r"><p class="kh-now"><b>지금</b><span>'+esc(nn.text)+(nn.sub?' '+nn.sub:'')+'</span></p><p class="kh-next"><b>다음</b><span>'+(nn.nextTime?nn.nextTime+' ':'')+esc(nn.next)+'</span></p></div></div>';
}
/* "둘 다" 화면: 칸 순서는 그대로, 각 칸을 좌우 중 먼저 비는 쪽 바로 아래에 붙여 빈 공간을 줄여요(벽돌 쌓기) */
function packKc(){
  document.querySelectorAll('.kc-body').forEach(function(b){
    b.classList.remove('mason');[].forEach.call(b.children,function(c){c.style.gridRowEnd='';});
    if(getComputedStyle(b).gridTemplateColumns.split(' ').length<2)return;
    b.classList.add('measure');
    var gap=parseFloat(getComputedStyle(b).rowGap)||8,hs=[].map.call(b.children,function(c){return c.getBoundingClientRect().height;});
    b.classList.remove('measure');b.classList.add('mason');
    [].forEach.call(b.children,function(c,i){c.style.gridRowEnd='span '+Math.max(1,Math.ceil((hs[i]+gap)/4));});
  });
}
function fitHeads(){packKc();
  var phone=$('#app').getAttribute('data-form')==='phone';
  function over(h){h.classList.add('measure');var o=h.scrollWidth>h.clientWidth+1;h.classList.remove('measure');return o;}
  document.querySelectorAll('.kh').forEach(function(h){
    h.className='kh'+(phone?' b2 n2':'');
    if(!phone&&over(h))h.classList.add('n2');
    if(over(h))h.classList.add('wrap');
  });
}
function homeKid(kid){
  var ph=phaseOf(kid),f=FOCUS[ph],order=panelOrder(ph,kid),yn=ph!=='morning'&&preOut(kid)?prevNoticeHTML(kid):'';
  return '<div class="home" data-kid="'+kid+'" data-phase="'+ph+'" data-focus="'+f.join(' ')+'"><section class="kid-strip" aria-labelledby="kc-'+kid+'">'+kidHead(kid)+'</section>'+(yn?'<div class="yn-top">'+yn+'</div>':'')+'<div class="panels" data-n="'+order.length+'" style="--cols:'+order.map(function(n){return f.indexOf(n)>=0?'minmax(0,1.2fr)':'minmax(0,1fr)';}).join(' ')+'">'
    +order.map(function(n){return panel(kid,n,'p-'+n+(f.indexOf(n)>=0?' is-focus':''));}).join('')+petPanel(kid)+'</div></div>';
}
/* "둘 다" 화면: 두 아이를 나란히. 순서는 오늘 일정, 오늘 할 일, 내일 준비, 알림장, 내일 일정 */
function chips(items,tm){
  var half='';
  return '<p class="wk-chips">'+items.filter(function(it){return it.kind!=='move';}).map(function(it){
    var sep='';
    if(ap(it.t)!==half){half=ap(it.t);sep='<span class="wk-ap">'+half+'</span>';}
    return sep+'<span class="wk-chip'+(tm&&tm.cur===it?' is-now':'')+'"><b>'+t12(it.t)+'</b> '+esc(it.title)+'</span>';
  }).join('')+'</p>';
}
function chipsNext(kid){
  var np=nextPlan(kid,today());
  if(!np)return head('next-title-'+kid,'내일 일정','')+'<p class="empty">정해진 일정이 없어요.</p>';
  return head('next-title-'+kid,nextLabel(np.date)+' 일정',fmtMD(np.date))
    +chips(np.plan.items,null);
}
function kidCard(kid){
  var k=kidOf(kid),nn=nowNext(kid),ph=phaseOf(kid),pre=ph!=='morning'&&preOut(kid),f=FOCUS[ph].concat(ph==='morning'?['ynote','tprep']:['tprep']),r=rw(kid),d=today(),
    order=ph==='morning'?['ynote','prep','day','todo']:(pre?['ynote2','tprep','day','notice','todo']:['tprep','day','notice','todo','prep','next']);
  var S={ynote:secYnote,ynote2:prevNoticeHTML,tprep:secTprep,day:secDay,todo:secTodo,prep:secPrep,notice:secNotice,next:chipsNext};
  /* 분류마다 옅은 테두리 박스, 지금 시간대에 볼 칸들은 진한 테두리 하나로 묶음 */
  var secs=order.map(function(n){var h=S[n](kid);return h?{n:n,f:f.indexOf(n)>=0&&FOCUS[ph].length>0,h:'<div class="kc-sec" data-panel="'+n+'">'+h+'</div>'}:null;}).filter(Boolean),body='',grp='';
  secs.forEach(function(x,i){
    if(x.f){grp+=x.h;if(!(secs[i+1]&&secs[i+1].f)){body+='<div class="kc-focus">'+grp+'</div>';grp='';}}
    else body+=x.h;
  });
  return '<section class="sheet is-accent kc" data-kid="'+kid+'" data-phase="'+ph+'" aria-labelledby="kc-'+kid+'"><div class="sheet-head kc-head">'+kidHead(kid)+'</div>'
    +'<div class="kc-body">'+body+'</div>'
    +'<div class="kc-foot"><p class="kc-reward">'+(d.getMonth()+1)+'월 칭찬 스티커 '+Math.min(monthGoal(d),stickerCount(r,d))+' / '+monthGoal(d)+' · '+(PET_NAME[r.pet]||'강아지')+' '+STAGE_NAME[stageOf(r.points)]+'</p>'
    +'<div class="row-btns"><button type="button" class="btn btn-sm" data-act="detail" data-kid="'+kid+'" id="detail-'+kid+'">'+esc(k.name)+'만 보기</button></div></div></section>';
}
function bothView(ks){
  return '<div class="both"><div class="duo">'+ks.map(kidCard).join('')+'</div></div>';
}

/* ---------- 그리기: 주간 ---------- */
function weekMonday(){
  var d=today(),w=d.getDay(),mon=w===0||w===6?addDays(d,w===6?2:1):addDays(d,1-w);
  return addDays(mon,7*state.weekOff);
}
function weekTitle(mon){
  var d=today(),w=d.getDay(),weekend=w===0||w===6,off=state.weekOff+(weekend?1:0);
  return off===0?'이번 주':(off===1?'다음 주':(off===-1?'지난주':fmtMD(mon)+' 주'));
}
function weekNav(){
  return '<span class="wk-nav"><button type="button" class="icon-btn" data-act="week-move" data-step="-1" id="week-prev" aria-label="이전 주">'+icon('left')+'</button>'
    +'<button type="button" class="btn btn-sm" data-act="week-move" data-step="0" id="week-now"'+(state.weekOff===0?' disabled':'')+'>이번 주로</button>'
    +'<button type="button" class="icon-btn" data-act="week-move" data-step="1" id="week-next" aria-label="다음 주">'+icon('right')+'</button></span>';
}
/* 지난 날과 오늘: 할 일을 얼마나 했는지, 스티커를 받았는지 */
function doneLine(kid,day){
  var t=ymd(day),t0=ymd(today());
  if(t>t0||t<ymd(addDays(today(),-60)))return '';
  var s=todoState(kid,day),got=!!rw(kid).stickers[t];
  if(!s.need&&!got)return '';
  return '<p class="wk-done'+(got?' is-got':'')+'">할 일 '+s.done+' / '+s.need+(got?' · 스티커':'')+'</p>';
}
function openDayBtn(day,label){return '<button type="button" class="btn btn-sm wk-open" data-act="open-day" data-day="'+ymd(day)+'" id="open-'+ymd(day)+'">'+(label||'이 날 보기')+'</button>';}
function weekSheet(kid){
  var d=today(),m=nowMin(),both=kidsInView().length>1;
  var mon=weekMonday(),t0=ymd(d),cols=[],body='',weekend=d.getDay()===0||d.getDay()===6;
  for(var i=0;i<5;i++){
    var day=addDays(mon,i),plan=dayPlan(kid,day),isToday=ymd(day)===t0,key=kid+i;
    var open=state.open[key]!=null?state.open[key]:(isToday||((weekend||state.weekOff!==0)&&i===0));
    var tm=isToday&&plan?timing(plan.items,m):null,evs=eventsOn(day,[kid]),sup=extraSupplies(kid,day),twd=tweakOf(kid,day,'todo'),chores=choreList(kid,day.getDay()).filter(function(x){return twd.skip.indexOf(x)<0;}),study=(plan?studyList(kid,day.getDay()):[]).filter(function(x){return twd.skip.indexOf(x.t)<0;}).concat(twd.add.map(function(x){return {t:x,opt:false};}));
    cols.push(isToday?'minmax(0,1.5fr)':'minmax(0,1fr)');
    var rows=!plan?'<ul class="wk-rows"><li class="wk-row"><span class="wk-what">'+esc(holiday(day)||'일정 없음')+'</span></li></ul>':apGroups(plan.items.filter(function(it){return isToday||it.kind!=='move';}).map(function(it){
      var cls='wk-row',tags='';
      if(it.kind==='move')cls+=' is-move';
      if(it.cancel){cls+=' is-cancel';tags+='<span class="mini">'+esc(it.cancel)+'</span>';}
      else if(it.changed)tags+='<span class="mini">'+(it.changed==='이 날만'?'이 날만':'변경')+'</span>';
      if(isToday&&!it.cancel){
        if(tm.cur===it){cls+=' is-now';tags='<span class="now-tag">지금</span>'+tags;}
        else if(it._end<=m)cls+=' is-past';
      }
      var note=[];
      if(it.end&&!it.hideEnd)note.push((ap(it.end)!==ap(it.t)?ap(it.end)+' ':'')+t12(it.end)+'까지');
      if(isToday&&it.note)note.push(it.note);
      return {h:ap(it.t),html:'<li class="'+cls+'"><span class="wk-time">'+t12(it.t)+'</span><span class="wk-what">'+esc(it.title)+tags+'</span>'+(note.length?'<span class="wk-note">'+esc(note.join(', '))+'</span>':'')+'</li>'};
    }),'ul','wk-rows');
    var notes=evs.filter(function(e){return e.kind!=='hol';});
    body+='<article class="day'+(isToday?' is-today':'')+'"'+(open?' data-open':'')+'><h3><button type="button" class="day-head" data-act="day" data-key="'+key+'" id="day-head-'+key+'" aria-expanded="'+open+'" aria-controls="day-body-'+key+'">'
      +'<span class="dow'+(holiday(day)?' is-red':'')+'">'+DOW[day.getDay()]+'</span><span class="dom">'+(day.getMonth()+1)+'/'+day.getDate()+'</span>'+(isToday?'<span class="today-tag">오늘</span>':'')
      +'<span class="span">'+(plan?span12(plan):'쉬는 날')+'</span>'+CHEV+'</button></h3>'
      +'<div class="day-body" id="day-body-'+key+'"><div class="wk-main">'+rows+'</div><div class="wk-side">'
      +(sup.length?'<div class="wk-sec"><h4>준비물</h4><p class="chips-light">'+sup.map(function(s){return '<span class="is-hot">'+supplyIco(s.text)+esc(s.text)+'</span>';}).join('')+'</p></div>':'')
      +(notes.length?'<div class="wk-sec"><h4>알아둘 것</h4><ul class="wk-notes">'+notes.map(function(e){return '<li class="'+(e.kind==='cal'?'is-cal':'')+'">'+esc(e.text)+'</li>';}).join('')+'</ul></div>':'')
      +(study.length?'<div class="wk-sec"><h4>공부</h4><p class="wk-study">'+study.map(function(s){var c=subjColor(s.t);return '<span'+(s.opt?' class="is-opt"':'')+'>'+(c?'<i class="subj" style="background:'+c+'"></i>':'')+esc(s.t)+'</span>';}).join('')+'</p></div>':'')
      +(chores.length?'<div class="wk-sec"><h4>할 일</h4><p class="wk-study">'+chores.map(function(x){return '<span>'+esc(x)+'</span>';}).join('')+'</p></div>':'')
      +doneLine(kid,day)+openDayBtn(day)+'</div></div></article>';
  }
  var wk=weekendHTML([kid],mon);
  return '<section class="sheet week" data-kid="'+kid+'" aria-labelledby="week-title-'+kid+'"><div class="sheet-head"><h2 id="week-title-'+kid+'">'+(both?esc(kidOf(kid).name)+' ':'')+weekTitle(mon)+weekNav()+'</h2><span class="sheet-meta">'+fmtMD(mon)+' ~ '+fmtMD(addDays(mon,4))+', 매일 챙기는 것: '+esc(daily(kid).join(', '))+'</span></div>'
    +'<div class="week-grid" style="--cols:'+cols.join(' ')+'">'+body+'</div>'+wk+'</section>';
}
/* 주말: 캘린더에 적은 약속과 일정, 공부 */
function weekendHTML(ks,mon){
  return '<div class="week-end">'+[5,6].map(function(n){
    var day=addDays(mon,n),hol=holiday(day);
    var evs=eventsOn(day,ks).filter(function(e){return e.kind!=='hol';}).map(function(e){return '<span class="wk2-note'+(e.kind==='cal'?' is-cal':'')+'">'+esc(e.text)+(e.who&&ks.length>1?' ('+esc(kidOf(e.who).name)+')':'')+'</span>';}).join('');
    var study=ks.map(function(kid){var st=studyNames(kid,day.getDay());var ch=choreList(kid,day.getDay()).join(', '),who=ks.length>1?esc(kidOf(kid).name)+' ':'';return (st?'<span class="wkend-study">'+who+'공부: '+esc(st)+'</span>':'')+(ch?'<span class="wkend-study">'+who+'할 일: '+esc(ch)+'</span>':'');}).join('');
    var plans=ks.map(function(kid){var pl=dayPlan(kid,day);return pl?pl.items.filter(function(it){return !it.cancel;}).map(function(it){return '<span class="wk2-note is-plan">'+t12ap(it.t)+' '+esc(it.title)+(ks.length>1?' ('+esc(kidOf(kid).name)+')':'')+'</span>';}).join(''):'';}).join('');
    return '<div class="wkend-day"><b class="'+(n===6||hol?'is-red':'is-sat')+'">'+DOW[day.getDay()]+' '+(day.getMonth()+1)+'/'+day.getDate()+(hol?' '+esc(hol):'')+'</b>'+plans+(evs||(plans?'':'<span class="wkend-none">약속 없음</span>'))+study+openDayBtn(day,'보기')+'</div>';
  }).join('')+'</div>';
}
function weekBoth(ks){
  var d=today(),m=nowMin(),mon=weekMonday(),t0=ymd(d);
  var h='<div class="wk2-h"></div>'+ks.map(function(kid){return '<div class="wk2-h" data-kid="'+kid+'">'+esc(kidOf(kid).name)+'</div>';}).join('');
  for(var i=0;i<5;i++){
    var day=addDays(mon,i),isToday=ymd(day)===t0;
    h+='<div class="wk2-day'+(isToday?' is-today':'')+'"><span class="dow'+(holiday(day)?' is-red':'')+'">'+DOW[day.getDay()]+'</span><span class="dom">'+(day.getMonth()+1)+'/'+day.getDate()+'</span>'+(isToday?'<span class="today-tag">오늘</span>':'')+openDayBtn(day,'보기')+'</div>';
    h+=ks.map(function(kid){
      var plan=dayPlan(kid,day),tm=isToday&&plan?timing(plan.items,m):null,sup=extraSupplies(kid,day),notes=eventsOn(day,[kid]).filter(function(e){return e.kind!=='hol';}),study=plan?studyList(kid,day.getDay()):[];
      var c='<div class="wk2-cell'+(isToday?' is-today':'')+'" data-kid="'+kid+'" data-name="'+esc(kidOf(kid).name)+'">';
      c+=plan?chips(plan.items,tm):'<p class="empty">'+esc(holiday(day)||'일정 없음')+'</p>';
      if(sup.length||notes.length)c+='<p class="wk2-line">'+sup.map(function(x){return '<span class="wk2-sup">'+esc(x.text)+'</span>';}).join('')+notes.map(function(e){return '<span class="wk2-note'+(e.kind==='cal'?' is-cal':'')+'">'+esc(e.text)+'</span>';}).join('')+'</p>';
      if(study.length)c+='<p class="wk-study">'+study.map(function(x){var col=subjColor(x.t);return '<span'+(x.opt?' class="is-opt"':'')+'>'+(col?'<i class="subj" style="background:'+col+'"></i>':'')+esc(x.t)+'</span>';}).join('')+'</p>';
      var ch2=choreList(kid,day.getDay());
      if(ch2.length)c+='<p class="wk-study is-chore">'+ch2.map(function(x){return '<span>'+esc(x)+'</span>';}).join('')+'</p>';
      return c+doneLine(kid,day)+'</div>';
    }).join('');
  }
  return '<section class="sheet week wk2" aria-labelledby="week-title-both"><div class="sheet-head"><h2 id="week-title-both">'+weekTitle(mon)+weekNav()+'</h2><span class="sheet-meta">'+fmtMD(mon)+' ~ '+fmtMD(addDays(mon,4))+'</span></div>'
    +'<div class="wk2-grid" style="--n:'+ks.length+'">'+h+'</div>'+weekendHTML(ks,mon)+'</section>';
}
/* 하루 보기: 어제 메뉴와, 주간에서 고른 날. 그날의 일정, 할 일, 준비물, 알림장 */
function daySecs(kid,date){
  var t=ymd(date),plan=dayPlan(kid,date),off=readOnly(),parent=state.mode==='parent';
  var todo=todoItems(kid,date),need=todo.filter(function(i){return !i.opt;}),done=need.filter(function(i){return checked(i.key);}).length;
  var sup=suppliesFor(kid,date).map(function(it){it.key=kid+'|prep|'+t+'|'+it.text;return it;}),notes=notesFor(kid,date),n=(DB.notices[kid]||{})[t],r=rw(kid);
  return [
    head('d-day-'+kid,'일정',(plan?span12(plan):(holiday(date)||'쉬는 날'))+tweakBtn(kid,date,'day'))+(notes.length?notesUl(kid,date,notes,'is-today'):'')
      +(plan?tlRows(plan.items,null,0):'<p class="empty">정해진 일정이 없는 날이에요.</p>'),
    head('d-todo-'+kid,'할 일',(need.length?done+' / '+need.length+' 완료'+(r.stickers[t]?' · 스티커':''):'')+tweakBtn(kid,date,'todo'))
      +(todo.length?'<ul class="checks two" data-group="day" data-kid="'+kid+'">'+todo.map(function(it,i){return checkRow('chk-'+kid+'-dtodo-'+i,it);}).join('')+'</ul>':'<p class="empty">할 일이 없는 날이에요.</p>'),
    head('d-prep-'+kid,'준비물',sup.filter(function(i){return checked(i.key);}).length+' / '+sup.length+' 챙김'+tweakBtn(kid,date,'prep'))
      +(sup.length?'<ul class="checks cols" data-group="day" data-kid="'+kid+'">'+sup.map(function(it,i){return checkRow('chk-'+kid+'-dprep-'+i,it);}).join('')+'</ul>':'<p class="empty">따로 챙길 것이 없는 날이에요.</p>'),
    head('d-note-'+kid,'알림장',n&&n.length?n.length+'줄':'없음')
      +(n&&n.length?'<ol class="note-lines is-small">'+n.map(function(it){return '<li><span class="line">'+esc(it.raw)+'</span></li>';}).join('')+'</ol>':'<p class="empty">이 날 알림장은 없어요.</p>')
      +(parent&&isSchool(date)&&t<=ymd(today())?'<div class="row-btns"><button type="button" class="btn btn-sm" data-act="note" data-kid="'+kid+'" data-day="'+t+'" id="note-btn-'+kid+'">'+(n&&n.length?'알림장 고치기':'알림장 붙여넣기')+'</button></div>':'')
  ];
}
function dayView(ks){
  var date=fromYmd(state.dayDate),d=today(),diff=Math.round((date-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/86400000);
  var rel=diff===0?'오늘':(diff===-1?'어제':(diff===1?'내일':(diff<0?-diff+'일 전':diff+'일 뒤')));
  var h='<div class="dayv"><div class="sheet dayv-bar"><button type="button" class="icon-btn" data-act="day-move" data-step="-1" id="day-prev" aria-label="전날">'+icon('left')+'</button>'
    +'<h2 class="cal-title" id="dayv-title">'+fmtFull(date)+' <small>'+rel+'</small></h2>'
    +'<button type="button" class="icon-btn" data-act="day-move" data-step="1" id="day-next" aria-label="다음 날">'+icon('right')+'</button>'
    +'<button type="button" class="btn btn-sm" data-act="day-back" id="day-back">주간으로</button></div>';
  if(ks.length===1)h+='<div class="panels dayv-panels" data-kid="'+ks[0]+'">'+daySecs(ks[0],date).map(function(x){return '<section class="sheet">'+x+'</section>';}).join('')+'</div>';
  else h+='<div class="duo">'+ks.map(function(kid){
    return '<section class="sheet is-accent kc" data-kid="'+kid+'"><div class="sheet-head kc-head"><h2 class="kc-name">'+esc(kidOf(kid).name)+'</h2></div><div class="kc-body">'+daySecs(kid,date).map(function(x){return '<div class="kc-sec">'+x+'</div>';}).join('')+'</div></section>';
  }).join('')+'</div>';
  return h+'</div>';
}

/* ---------- 그리기: 월간, 연간 ---------- */
function evClass(e){return e.kind==='cal'||e.kind==='add'?'ev-cal':(e.kind==='hol'?'ev-hol':'ev-note');}
function whoTag(e,ks){return e.who&&ks.length>1?' data-kid="'+e.who+'"':'';}
function dayDetail(date,ks){
  var evs=eventsOn(date,ks),parent=state.mode==='parent',t=ymd(date);
  var h='<section class="sheet detail" aria-labelledby="detail-title"><div class="sheet-head"><h2 id="detail-title">'+fmtFull(date)+'</h2></div>';
  h+=evs.length?'<ul class="detail-list">'+evs.map(function(e){
    var tag=e.kind==='cal'?'일정':(e.kind==='hol'?'공휴일':'알림장');
    return '<li'+whoTag(e,ks)+'><span class="ev-tag '+evClass(e)+'">'+tag+'</span><span>'+esc(e.text)+(e.who&&ks.length>1?' ('+esc(kidOf(e.who).name)+')':'')+(e.range?' <span class="ev-range">'+esc(e.range)+'</span>':'')+'</span>'
      +(parent&&e.id?'<button type="button" class="btn btn-sm" data-act="cal-del" data-id="'+esc(e.id)+'" aria-label="'+esc(e.text)+' 지우기">지우기</button>':'')+'</li>';
  }).join('')+'</ul>':'';
  /* 행사도 아이 일정도 없는 날만 한 줄로 알려요 */
  var anyPlan=ks.some(function(k){return !!dayPlan(k,date);});
  if(!evs.length&&!anyPlan)h+='<p class="empty day-none">일정 없는 날</p>';
  ks.forEach(function(kid){
    var plan=dayPlan(kid,date),sup=extraSupplies(kid,date),st=studyNames(kid,date.getDay());
    h+='<div class="kid-block" data-kid="'+kid+'"><h3>'+esc(kidOf(kid).name)+(!plan&&(anyPlan||evs.length)?'<span class="kb-none">일정 없음</span>':'')+tweakBtn(kid,date,'day')+'</h3>';
    if(plan)h+=chips(plan.items,null);
    if(sup.length)h+='<p class="day-supply">준비물: '+sup.map(function(s){return supplyIco(s.text)+esc(s.text);}).join(', ')+'</p>';
    if(st)h+='<p class="day-study">공부: '+esc(st)+'</p>';
    var chd=choreList(kid,date.getDay()).join(', ');
    if(chd)h+='<p class="day-study">할 일: '+esc(chd)+'</p>';
    h+='</div>';
  });
  if(parent)h+='<form class="form ev-form" id="ev-form" data-day="'+t+'"><h3 class="sub ev-head"><span aria-hidden="true">＋</span> 일정 추가</h3><div class="ev-grid">'
    +'<div><label for="ev-title">일정 이름</label><input type="text" id="ev-title" autocomplete="off" placeholder="예: 겨울방학"></div>'
    +(function(){var r=state.rngNow&&state.rngNow.from===t?state.rngNow:{from:t,to:''},a=fromYmd(r.from),z=r.to?fromYmd(r.to):null;
      function md(d){return fmtMD(d)+'('+DOW[d.getDay()]+')';}
      return '<div class="ev-period"><span class="ev-lab">기간 <span class="ev-n" id="ev-rng" aria-live="polite">'+(z?(Math.round((z-a)/864e5)+1)+'일':'하루')+'</span></span><span class="ev-tt ev-days">'
        +'<button type="button" class="dbox" data-act="dp-open" data-which="from" id="ev-from-box"><small>시작 날</small><b>'+md(a)+'</b></button><span aria-hidden="true">~</span>'
        +'<button type="button" class="dbox'+(z?'':' is-empty')+'" data-act="dp-open" data-which="to" id="ev-to-box"><small>끝 날</small><b>'+(z?md(z):'하루')+'</b></button></span>'
        +'<input type="hidden" id="ev-from" value="'+r.from+'"><input type="hidden" id="ev-end" value="'+(r.to||'')+'">'
        +'<p class="hint ev-hint">왼쪽 달력에서 시작 날, 끝 날을 차례로 누르거나, 위 상자를 눌러 날짜를 골라요.'+(z?' <button type="button" class="btn btn-sm" data-act="rng-one" id="rng-one">하루로</button>':'')+'</p></div>';})()
    +'<div class="ev-time"><label for="ev-t">시간 (비우면 하루 종일)</label><span class="ev-tt"><input type="time" id="ev-t" aria-label="시작 시각"><span aria-hidden="true">~</span><input type="time" id="ev-tend" aria-label="끝나는 시각 (비워도 돼요)"></span></div>'
    +'<div><label for="ev-who">누구</label><select id="ev-who"><option value="">공통</option>'+kids().map(function(k){return '<option value="'+k.id+'">'+esc(k.name)+'</option>';}).join('')+'</select></div>'
    +'<div class="cg-btn"><button type="submit" class="btn btn-primary" id="ev-add">추가</button></div></div><p class="err" id="ev-err" role="alert"></p></form>';
  return h+'</section>';
}
var LEGEND='<div class="legend"><span><i style="background:#DCEBE4"></i>일정</span><span><i style="background:#FBE3E1"></i>공휴일</span><span><i style="background:var(--kid-tint)"></i>알림장</span></div>';
function monthView(ks){
  var d=today(),first=state.month||new Date(d.getFullYear(),d.getMonth(),1),t0=ymd(d);
  var sel=state.selDay&&(state.selDay.slice(0,7)===ymd(first).slice(0,7)||(state.rng&&state.rng.from===state.selDay))?state.selDay:(t0.slice(0,7)===ymd(first).slice(0,7)?t0:ymd(first));
  /* 기간 고르기: 처음 누른 날이 시작, 두 번째로 누른 (더 뒤의) 날이 끝, 또 누르면 새로 시작 */
  var rg=state.rng&&state.rng.from===sel?state.rng:{from:sel,to:''};state.rngNow=rg;
  var start=addDays(first,-first.getDay()),last=new Date(first.getFullYear(),first.getMonth()+1,0),weeks=Math.ceil((first.getDay()+last.getDate())/7),cells='';
  for(var i=0;i<weeks*7;i++){
    var day=addDays(start,i),t=ymd(day),out=day.getMonth()!==first.getMonth(),evs=eventsOn(day,ks,true),red=day.getDay()===0||holiday(day);
    var inr=rg.to&&t>=rg.from&&t<=rg.to;
    cells+='<button type="button" class="cal-cell'+(out?' is-out':'')+(t===t0?' is-today':'')+(inr?' in-rng'+(t===rg.from?' rng-s':'')+(t===rg.to?' rng-e':''):'')+'" data-act="cal-day" data-day="'+t+'" id="cal-'+t+'" aria-pressed="'+(t===sel||t===rg.to)+'" aria-label="'+fmtFull(day)+(evs.length?', 일정 '+evs.length+'개':'')+'">'
      +'<span class="cal-num'+(red?' is-red':'')+'">'+day.getDate()+'</span><span class="cal-evs">'
      +evs.slice(0,3).map(function(e){return '<span class="cal-ev '+evClass(e)+'"'+whoTag(e,ks)+'>'+(e.kind!=='cal'||e.start||day.getDay()===0||day.getDate()===1?esc(e.text):'&nbsp;')+'</span>';}).join('')
      +(evs.length>3?'<span class="cal-more">외 '+(evs.length-3)+'개</span>':'')+'</span></button>';
  }
  return '<div class="month-wrap"><section class="sheet cal-sheet" aria-labelledby="cal-title"><div class="cal-bar">'
    +'<button type="button" class="icon-btn" data-act="cal-move" data-step="-1" id="cal-prev" aria-label="이전 달">'+icon('left')+'</button>'
    +'<h2 class="cal-title" id="cal-title">'+first.getFullYear()+'년 '+(first.getMonth()+1)+'월</h2>'
    +'<button type="button" class="icon-btn" data-act="cal-move" data-step="1" id="cal-next" aria-label="다음 달">'+icon('right')+'</button>'
    +'<button type="button" class="btn btn-sm" data-act="cal-today" id="cal-today">이번 달</button>'+LEGEND+'</div>'
    +'<div class="cal" style="--weeks:'+weeks+'">'+DOW.map(function(x,i){return '<div class="cal-dow'+(i===0?' is-red':'')+'">'+x+'</div>';}).join('')+cells+'</div></section>'
    +dayDetail(fromYmd(sel),ks)+'</div>';
}
/* 연달력: 열두 달을 한 장에. 여러 날 일정은 띠, 하루 일정은 점, 공휴일은 빨간 숫자 */
function evColor(e,soft){
  if(e.who){var p=PALETTE[kidOf(e.who).color]||PALETTE.green;return soft?p[1]:p[0];}
  return soft?'#F7E6AE':'#2F6B57';
}
function yearView(ks){
  var d=today(),y=state.year||d.getFullYear(),t0=ymd(d),months='';
  var evs=(fam().calendar||[]).filter(function(e){return !e.who||ks.indexOf(e.who)>=0;});
  var ranges=evs.filter(function(e){return e.end&&e.end>e.d;}),singles=evs.filter(function(e){return !(e.end&&e.end>e.d);});
  for(var m=0;m<12;m++){
    var pre=y+'-'+('0'+(m+1)).slice(-2),first=new Date(y,m,1),n=new Date(y,m+1,0).getDate(),cells='',keys=[],count=0;
    for(var b=0;b<first.getDay();b++)cells+='<i class="yd is-blank"></i>';
    for(var day=1;day<=n;day++){
      var t=pre+'-'+('0'+day).slice(-2),date=new Date(y,m,day),hol=holiday(date),cls='yd',style='',dot='';
      var rg=ranges.filter(function(e){return t>=e.d&&t<=e.end;})[0],sg=singles.filter(function(e){return e.d===t;});
      if(date.getDay()===0||hol)cls+=' is-red';
      else if(date.getDay()===6)cls+=' is-sat';
      if(t===t0)cls+=' is-today';
      if(rg){cls+=' in'+(t===rg.d||date.getDay()===0||day===1?' in-s':'')+(t===rg.end||date.getDay()===6||day===n?' in-e':'');style=' style="--band:'+evColor(rg,true)+'"';}
      if(sg.length)dot='<b class="ydot" style="background:'+evColor(sg[0],false)+'"></b>';
      cells+='<i class="'+cls+'"'+style+'>'+day+dot+'</i>';
    }
    Object.keys(HOLIDAYS).forEach(function(k){if(k.slice(0,2)===pre.slice(5))keys.push({day:+k.slice(3),text:HOLIDAYS[k],color:'#D2362D'});});
    evs.forEach(function(e){
      if(e.d.slice(0,7)===pre)keys.push({day:+e.d.slice(8),text:e.t,color:evColor(e,false)});
      else if(e.end&&e.d<pre+'-01'&&e.end>=pre+'-01')keys.push({day:0,text:e.t,color:evColor(e,false)});
    });
    keys.sort(function(p,q){return p.day-q.day;});count=keys.length;
    months+='<button type="button" class="ym'+(y===d.getFullYear()&&m===d.getMonth()?' is-now':'')+'" data-act="year-month" data-month="'+pre+'" id="mcard-'+pre+'" aria-label="'+(m+1)+'월'+(count?', 일정 '+count+'개':'')+'">'
      +'<span class="ym-title">'+(m+1)+'월</span><span class="ym-days">'+DOW.map(function(x,i){return '<i class="yd is-dow'+(i===0?' is-red':(i===6?' is-sat':''))+'">'+x+'</i>';}).join('')+cells+'</span>'
      +'<span class="ym-keys">'+keys.slice(0,3).map(function(k){return '<span class="ym-key"><i style="background:'+k.color+'"></i>'+esc(k.text)+'</span>';}).join('')+(count>3?'<span class="ym-key is-more">외 '+(count-3)+'개</span>':'')+'</span></button>';
  }
  return '<section class="sheet year" aria-labelledby="year-title"><div class="cal-bar">'
    +'<button type="button" class="icon-btn" data-act="year-move" data-step="-1" id="year-prev" aria-label="이전 해">'+icon('left')+'</button>'
    +'<h2 class="cal-title" id="year-title">'+y+'년</h2>'
    +'<button type="button" class="icon-btn" data-act="year-move" data-step="1" id="year-next" aria-label="다음 해">'+icon('right')+'</button>'
    +'<div class="legend"><span><i class="lg-band"></i>여러 날 일정</span><span><i class="lg-dot"></i>하루 일정</span><span class="is-red">빨간 숫자는 공휴일</span><span>달을 누르면 월간으로</span></div></div>'
    +'<div class="ygrid">'+months+'</div></section>';
}

/* ---------- 그리기: 부모 정보 ---------- */
function whoName(w){return w?kidOf(w).name:'공통';}
/* 글 속 전화번호를 누르면 전화가 걸리게: 0으로 시작하는 번호(휴대폰, 지역번호), +82, 15xx·16xx·18xx 대표번호 */
/*TEL*/
var TEL_RE=/(^|[^\d+\-])(\+82[-\s]?\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}|\(?0\d{1,2}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}|1[5-9]\d{2}[-\s]?\d{4})(?![\d\-])/g;
function linkTel(text){
  var out='',last=0,m;
  text=String(text);TEL_RE.lastIndex=0;
  while((m=TEL_RE.exec(text))){
    var at=m.index+m[1].length;
    out+=esc(text.slice(last,at))+'<a class="tel" href="tel:'+m[2].replace(/[^\d+]/g,'')+'">'+esc(m[2])+'</a>';
    last=at+m[2].length;
  }
  return out+esc(text.slice(last));
}
/* 글 속 웹 주소와 전화번호를 누를 수 있게 */
function linkText(text){
  var out='',last=0,m,re=/https?:\/\/[^\s<>"']+/g;
  text=String(text);
  while((m=re.exec(text))){
    var u=m[0].replace(/[.,)]+$/,'');
    out+=linkTel(text.slice(last,m.index))+'<a class="tel" href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(u.replace(/^https?:\/\//,''))+'</a>';
    last=m.index+u.length;re.lastIndex=last;
  }
  return out+linkTel(text.slice(last));
}
function mapBtn(q){return '<button type="button" class="addr-link" data-act="map-open" data-q="'+esc(q)+'" title="지도에서 보기">'+esc(q)+'</button>';}
/*END-TEL*/
function infoCard(c){
  if(state.editInfo===c.id)return infoForm(state.editCard||c);
  var rows=(c.lines||'').split('\n').filter(function(l){return l.trim();}).map(function(l){
    var i=l.indexOf(':'),k=i<0?'':l.slice(0,i).trim(),v=i<0?l.trim():l.slice(i+1).trim();
    return '<dt>'+esc(k)+'</dt><dd'+(v?'':' class="none"')+'>'+(v?(/주소/.test(k)?mapBtn(v):linkText(v)):'아직 안 적음')+'</dd>';
  }).join('');
  var site=webUrl(c.url),top=(c.addr?'<dt>주소</dt><dd>'+mapBtn(c.addr)+'</dd>':'')+(site?'<dt>홈페이지</dt><dd><a class="tel" href="'+esc(site)+'" target="_blank" rel="noopener">'+esc(site.replace(/^https?:\/\//,'').replace(/\/$/,''))+'</a></dd>':'');
  /* 학교와 유치원 카드에는 알림 앱 바로가기 */
  var apps=/^(학교|유치원)$/.test(c.kind)?linkChips(c.who||''):'';
  var grip=!state.editInfo&&!state.editCard&&(fam().info||[]).length>1?'<button type="button" class="drag-h" data-drag="'+c.id+'" id="drag-'+c.id+'" aria-label="'+esc(c.title)+' 순서 옮기기. 끌거나 화살표 키로 옮겨요." title="끌어서 순서 바꾸기">'+GRIP+'</button>':'';
  return '<section class="sheet is-accent" data-kid="'+(c.who||'both')+'" data-card="'+c.id+'" aria-labelledby="info-h-'+c.id+'"><div class="sheet-head"><h2 id="info-h-'+c.id+'">'+esc(c.title)+'</h2><span class="head-end"><span class="sheet-meta">'+esc(c.kind)+', '+esc(whoName(c.who))+'</span>'+grip+'</span></div>'
    +'<dl class="kv">'+top+rows+'</dl>'+(state.images[c.id]?'<img class="info-img" src="'+state.images[c.id]+'" alt="올려 둔 캡처">':'')
    +'<div class="row-btns info-foot">'+apps+'<button type="button" class="btn btn-sm" data-act="info-edit" data-id="'+c.id+'" id="info-edit-'+c.id+'">수정</button></div></section>';
}
function infoForm(c){
  function opts(list,cur){return list.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>';}).join('');}
  return '<section class="sheet is-accent" data-kid="'+(c.who||'both')+'" aria-label="정보 고치기"><div class="form">'
    +'<label for="info-title">이름</label><input type="text" id="info-title" value="'+esc(c.title)+'">'
    +'<div class="two"><div><label for="info-kind">종류</label><select id="info-kind">'+opts(['학교','돌봄','방과후','유치원','학원','기타'].map(function(x){return [x,x];}),c.kind)+'</select></div>'
    +'<div><label for="info-who">누구</label><select id="info-who">'+opts([['','공통']].concat(kids().map(function(k){return [k.id,k.name];})),c.who)+'</select></div></div>'
    +'<label for="info-addr">주소</label><div class="addr-row"><input type="text" id="info-addr" autocomplete="off" placeholder="직접 적거나 주소 찾기로 넣어요" value="'+esc(c.addr||'')+'"><button type="button" class="btn" data-act="addr-find" id="addr-find">주소 찾기</button></div>'
    +'<div class="addr-layer" id="addr-layer" hidden></div>'
    +'<label for="info-url">홈페이지 주소</label><input type="text" id="info-url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://" value="'+esc(c.url||'')+'">'
    +'<p class="err" id="info-err" role="alert"></p>'
    +'<label for="info-lines">내용. 한 줄에 하나씩 "항목: 내용"으로 적어요</label><textarea id="info-lines">'+esc(c.lines)+'</textarea>'
    +'<label for="info-file">캡처 올리기</label><input type="file" id="info-file" accept="image/*">'
    +'<p class="hint">캡처는 지금은 이 기기에서 화면을 닫기 전까지만 보여요. 저장하고 글자를 읽어 주는 기능은 다음에 넣어요.</p></div>'
    +'<div class="row-btns end"><button type="button" class="btn btn-sm" data-act="info-del" data-id="'+c.id+'" id="info-del">'+(state.delArm===c.id?'정말 지우기':'지우기')+'</button>'
    +'<button type="button" class="btn btn-sm" data-act="info-cancel" id="info-cancel">취소</button><button type="button" class="btn btn-sm btn-primary" data-act="info-save" data-id="'+c.id+'" id="info-save">저장</button></div></section>';
}
/* 일정 편집. 두 아이 같이 보기를 켜면 둘째 편집 칸(state.ed2, 칸 이름 끝에 2)이 하나 더 생김 */
function edLoad(e){
  e=e||state.ed;var def=rawDef(e.kid,e.w)||{};
  e.items=(def.items||[]).map(function(a){return {t:a.t,end:a.end||'',title:a.title,note:a.note||'',move:a.kind==='move',kind:a.kind||'etc',orig:a};});
  e.supplies=(def.supplies||[]).join(', ');
  e.study=studyList(e.kid,e.w).map(function(x){return x.opt?'('+x.t+')':x.t;}).join(', ');
  e.chores=choreList(e.kid,e.w).join(', ');
  e.daily=daily(e.kid).join(', ');
  e.dirty=false;
}
function edPx(el){return el&&el.getAttribute&&el.getAttribute('data-px')==='2'?'2':'';}
function edOf(px){return px==='2'?state.ed2:state.ed;}
function edBoth(){return !!(state.ed&&state.ed.both&&kids().length>1&&window.innerWidth>=900);}
function edDirty(){return !!(state.ed&&state.ed.dirty)||!!(edBoth()&&state.ed2&&state.ed2.dirty);}
function edBody(e,px){
  var P=' data-px="'+px+'"',cm=commonFor(e.kid,e.w);
  return '<div class="ed-grid"><div class="ed-main"><h3 class="sub">'+DOW[e.w]+'요일 일정 (시작, 끝, 이름, 설명, 종류)</h3>'
    +(cm.length?'<div class="ed-common"><span class="ed-common-h">공통 일정에서 오는 것</span>'+cm.map(function(c){return '<span class="ed-common-i"><b>'+t12ap(c.t)+'</b> '+esc(c.title)+'</span>';}).join('')+'<button type="button" class="btn btn-sm" data-act="cm-go">공통 일정에서 고치기</button></div>':'')
    +e.items.map(function(r,i){
      return '<div class="ed-row"><input type="time" data-ed="t"'+P+' data-i="'+i+'" value="'+esc(r.t)+'" aria-label="시작 시각"><input type="time" data-ed="end"'+P+' data-i="'+i+'" value="'+esc(r.end)+'" aria-label="끝나는 시각">'
        +'<input type="text" data-ed="title"'+P+' data-i="'+i+'" value="'+esc(r.title)+'" placeholder="무엇" aria-label="일정 이름"><input type="text" data-ed="note"'+P+' data-i="'+i+'" value="'+esc(r.note)+'" placeholder="설명" aria-label="설명">'
        +'<select class="ed-kind" data-ed="kind"'+P+' data-i="'+i+'" aria-label="종류">'+KIND_OPTS.map(function(o){return '<option value="'+o[0]+'"'+((r.kind||'etc')===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>'
        +'<button type="button" class="btn btn-sm" data-act="ed-del"'+P+' data-i="'+i+'" aria-label="'+esc(r.title||'빈 줄')+' 지우기">지우기</button></div>';
    }).join('')+(e.items.length||cm.length?'':'<p class="empty">정해진 일정이 없는 요일이에요.</p>')
    +'<div><button type="button" class="btn btn-sm" data-act="ed-add"'+P+' id="ed-add'+px+'">일정 한 줄 추가</button></div></div>'
    +'<div class="ed-side form"><div class="ed-f"><label for="ed-supplies'+px+'">'+DOW[e.w]+'요일에만 챙길 준비물 (쉼표로 구분)</label><input type="text" id="ed-supplies'+px+'"'+P+' data-edf="supplies" autocomplete="off" value="'+esc(e.supplies)+'"></div>'
    +'<div class="ed-f"><label for="ed-study'+px+'">'+DOW[e.w]+'요일 공부 (쉼표로 구분, 선택 과목은 괄호로: (받아쓰기))</label><input type="text" id="ed-study'+px+'"'+P+' data-edf="study" autocomplete="off" value="'+esc(e.study)+'"></div>'
    +'<div class="ed-f"><label for="ed-chores'+px+'">'+DOW[e.w]+'요일 할 일 (공부 말고, 쉼표로 구분: 방 정리)</label><input type="text" id="ed-chores'+px+'"'+P+' data-edf="chores" autocomplete="off" value="'+esc(e.chores)+'"></div>'
    +'<div class="ed-f"><label for="ed-daily'+px+'">매일 챙기는 준비물 (모든 요일 공통)</label><input type="text" id="ed-daily'+px+'"'+P+' data-edf="daily" autocomplete="off" value="'+esc(e.daily)+'"></div>'
    +'<p class="err" id="ed-err'+px+'" role="alert"></p><div class="row-btns end" style="margin-top:0"><button type="button" class="btn" data-act="ed-reset"'+P+' id="ed-reset'+px+'">수정 취소</button><button type="button" class="btn btn-primary" data-act="ed-save"'+P+' id="ed-save'+px+'">변경사항 저장</button></div>'
    +'</div></div>';
}
function baseCard(){
  if(!state.ed||!kids().some(function(k){return k.id===state.ed.kid;})){state.ed={kid:kids()[0].id,w:1};edLoad();}
  else if(!state.ed.dirty)edLoad();
  var e=state.ed,both=edBoth();
  if(both){
    var others=kids().filter(function(k){return k.id!==e.kid;}),k2=(state.edPair&&others.some(function(k){return k.id===state.edPair;}))?state.edPair:others[0].id;
    if(!state.ed2||state.ed2.kid!==k2||state.ed2.w!==e.w){state.ed2={kid:k2,w:e.w};edLoad(state.ed2);}
    else if(!state.ed2.dirty)edLoad(state.ed2);
  }
  var canBoth=kids().length>1&&window.innerWidth>=900;
  var h='<section class="sheet" data-kid="'+(both?'both':e.kid)+'" aria-labelledby="base-title"><div class="sheet-head"><h2 id="base-title">매주 반복되는 일정, 준비물, 공부</h2><span class="sheet-meta">하루만 바꿀 때는 그 칸 제목 옆의 "내용수정"</span></div><div class="form">'
    +'<div class="ed-pick">'+(both&&kids().length<3?'':'<div class="seg ed-kids" role="group" aria-label="누구 것을 고칠지">'+kids().map(function(k){
        return '<button type="button" data-act="ed-kid" data-kid="'+k.id+'" id="ed-kid-'+k.id+'" aria-pressed="'+(k.id===e.kid)+'"><span class="kid-dot"></span><span class="nm">'+esc(k.name)+'</span></button>';
      }).join('')+'</div>')
    +'<div class="seg ed-days" role="group" aria-label="요일" data-kid="'+(both?'both':e.kid)+'">'+[1,2,3,4,5,6,0].map(function(w){
        return '<button type="button" data-act="ed-w" data-w="'+w+'" id="ed-w-'+w+'" aria-pressed="'+(w===e.w)+'" aria-label="'+DOW[w]+'요일"'+(w===6?' class="is-sat"':(w===0?' class="is-sun"':''))+'>'+DOW[w]+'</button>';
      }).join('')+'</div>'
    +(canBoth?'<label class="check is-setting ed-both" for="ed-both"><input type="checkbox" id="ed-both"'+(both?' checked':'')+'><span class="box" aria-hidden="true"></span><span class="txt">'+(kids().length>2?'다른 아이와 같이 보기':'두 아이 같이 보기')+'</span></label>'
      +(both&&kids().length>2?'<select id="ed-pair" aria-label="같이 볼 아이">'+kids().filter(function(k){return k.id!==e.kid;}).map(function(k){return '<option value="'+k.id+'"'+(state.ed2&&state.ed2.kid===k.id?' selected':'')+'>'+esc(k.name)+'</option>';}).join('')+'</select>':''):'')+'</div>';
  if(both)h+=[[e,''],[state.ed2,'2']].map(function(x){var k=kidOf(x[0].kid);return '<div class="ed-kidbox" data-kid="'+k.id+'"><h3 class="ed-kidname"><span class="kid-dot"></span>'+esc(k.name)+'</h3>'+edBody(x[0],x[1])+'</div>';}).join('');
  else h+=edBody(e,'');
  return h+'<p class="hint">저장하면 모든 주에 적용돼요(지난 주 화면에도 새 내용으로 보여요). 주말에 적은 일정은 그 날 화면과 주간의 주말 칸에 나와요. 여러 요일이나 여러 아이가 똑같이 하는 일정은 아래 "공통 일정"에 한 번만 적어 두면 돼요.</p></div></section>'+commonCard();
}
function edGo(kid,w){state.ed.kid=kid;state.ed.w=w;edLoad();if(state.ed2){state.ed2.w=w;edLoad(state.ed2);}renderAll();}
/* 고치던 내용을 저장. 잘못 적은 곳이 있으면 알려 주고 false */
function edSave(px){
  px=px||'';
  var e2=edOf(px),bad='',items=[];
  e2.items.forEach(function(r){
    if(!r.t&&!r.title)return;
    if(!/^\d{2}:\d{2}$/.test(r.t)||!r.title.trim()){bad='일정마다 시작 시각과 이름을 적어 주세요.';return;}
    if(r.end&&r.end<=r.t){bad='끝나는 시각이 시작 시각보다 늦어야 해요: '+r.title;return;}
    var it={};
    if(r.orig)Object.keys(r.orig).forEach(function(k){it[k]=r.orig[k];});
    it.t=r.t;it.title=r.title.trim();
    it.kind=r.kind||(r.move?'move':'etc');
    if(r.end)it.end=r.end;else delete it.end;
    if(r.note.trim())it.note=r.note.trim();else delete it.note;
    if(r.orig&&r.orig.title!==it.title)delete it.nowTitle;
    items.push(it);
  });
  if(bad){var er=$('#ed-err'+px);if(er){er.textContent=bad;er.scrollIntoView({block:'center'});}return false;}
  items.sort(function(p,q){return toMin(p.t)-toMin(q.t);});
  var split=function(v){return String(v||'').split(/[,、]/).map(function(x){return x.trim();}).filter(Boolean);},sup=split(e2.supplies);
  var old=rawDef(e2.kid,e2.w)||{},def=clone(old),prog=old.program||null;
  if(prog){
    var pr=e2.items.filter(function(r){return r.orig&&r.orig.t===prog.start&&r.t&&r.title;})[0];
    prog=pr?clone(prog):null;if(prog)prog.start=pr.t;
  }
  def.supplies=sup;def.items=items;def.program=prog;
  commit('family',{type:'base-day',kid:e2.kid,w:e2.w,def:items.length||sup.length?def:null});
  commit('family',{type:'base-study',kid:e2.kid,w:e2.w,list:split(e2.study).map(function(x){var mm=x.match(/^\((.+)\)$/);return mm?{t:mm[1].trim(),opt:true}:x;})});
  commit('family',{type:'base-chores',kid:e2.kid,w:e2.w,list:split(e2.chores)});
  commit('family',{type:'base-daily',kid:e2.kid,list:split(e2.daily)});
  edLoad(e2);renderAll();toast(kidOf(e2.kid).name+' '+DOW[e2.w]+'요일 내용을 저장했어요.');
  return true;
}
function edAskModal(){
  var e=state.ed,names=[e].concat(edBoth()&&state.ed2&&state.ed2.dirty?[state.ed2]:[]).filter(function(x){return x.dirty;}).map(function(x){return kidOf(x.kid).name;}).join(', ');
  return '<div class="sheet-head"><h2 id="modal-title">저장하지 않은 변경사항이 있어요</h2></div>'
    +'<p style="margin:.2rem 0 .7rem">'+esc(names)+' '+DOW[e.w]+'요일 내용을 고치던 중이에요. 저장하고 옮길까요?</p>'
    +'<div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">계속 고치기</button><button type="button" class="btn" data-act="ed-ask-drop" id="ed-ask-drop">저장 안 함</button><button type="button" class="btn btn-primary" data-act="ed-ask-save" id="ed-ask-save">저장하고 이동</button></div>';
}
/* ---------- 공통 일정: 여러 아이, 여러 요일에 똑같이 들어가는 일정을 한 곳에서 ---------- */
function commonList(){return fam().common||[];}
function commonFor(kid,w){
  return commonList().filter(function(c){return c.kids.indexOf(kid)>=0&&c.days.indexOf(w)>=0;}).map(function(c){
    var it={t:c.t,title:c.title,kind:c.kind||(c.move?'move':'etc'),common:c.id};if(c.end)it.end=c.end;if(c.note)it.note=c.note;return it;
  });
}
function cmLoad(){state.cm={items:clone(commonList()),dirty:false};}
var WEEK_ORDER=[1,2,3,4,5,6,0];
function commonCard(){
  if(!state.cm||!state.cm.dirty)cmLoad();
  var e=state.cm,ks=kids();
  var h='<section class="sheet" id="cm-card" aria-labelledby="cm-title"><div class="sheet-head"><h2 id="cm-title">공통 일정</h2><span class="sheet-meta">여러 요일이나 여러 아이에게 똑같이 들어가는 일정</span></div><div class="form">';
  h+=e.items.map(function(c,i){
    return '<div class="cm-row"><div class="ed-row cm-main"><input type="time" data-cm="t" data-i="'+i+'" value="'+esc(c.t)+'" aria-label="시작 시각"><input type="time" data-cm="end" data-i="'+i+'" value="'+esc(c.end||'')+'" aria-label="끝나는 시각">'
      +'<input type="text" data-cm="title" data-i="'+i+'" value="'+esc(c.title)+'" placeholder="무엇" aria-label="일정 이름"><input type="text" data-cm="note" data-i="'+i+'" value="'+esc(c.note||'')+'" placeholder="설명" aria-label="설명">'
      +'<label class="ed-move"><input type="checkbox" data-cm="move" data-i="'+i+'"'+(c.move?' checked':'')+'>이동</label>'
      +'<button type="button" class="btn btn-sm" data-act="cm-del" data-i="'+i+'" aria-label="'+esc(c.title||'빈 줄')+' 지우기">지우기</button></div>'
      +'<div class="cm-pick"><div class="seg cm-kids" role="group" aria-label="누구">'+ks.map(function(k){return '<button type="button" data-act="cm-kid" data-i="'+i+'" data-kid="'+k.id+'" aria-pressed="'+(c.kids.indexOf(k.id)>=0)+'"><span class="kid-dot"></span>'+esc(k.name)+'</button>';}).join('')+'</div>'
      +'<div class="seg cm-days" role="group" aria-label="요일">'+WEEK_ORDER.map(function(w){return '<button type="button" data-act="cm-day" data-i="'+i+'" data-w="'+w+'" aria-pressed="'+(c.days.indexOf(w)>=0)+'"'+(w===6?' class="is-sat"':(w===0?' class="is-sun"':''))+'>'+DOW[w]+'</button>';}).join('')+'</div>'
      +'<button type="button" class="btn btn-sm" data-act="cm-weekdays" data-i="'+i+'">평일</button><button type="button" class="btn btn-sm" data-act="cm-alldays" data-i="'+i+'">매일</button></div></div>';
  }).join('')+(e.items.length?'':'<p class="empty">아직 공통 일정이 없어요. 예: 아이들 모두 평일 7:30 "집에서 출발"</p>');
  h+='<div><button type="button" class="btn btn-sm" data-act="cm-add" id="cm-add">공통 일정 추가</button></div>'
    +'<p class="err" id="cm-err" role="alert"></p><div class="row-btns end" style="margin-top:0"><button type="button" class="btn" data-act="cm-reset" id="cm-reset">수정 취소</button><button type="button" class="btn btn-primary" data-act="cm-save" id="cm-save">변경사항 저장</button></div>'
    +'<p class="hint">여기서 한 번 고치면 고른 아이와 요일에 모두 바뀌어요. 요일별 편집에서는 "공통 일정에서 오는 것"으로 보이고, 하루만 빼고 싶으면 그 날 칸의 "내용수정"에서 빼면 돼요.</p></div></section>';
  return h;
}
function cmSave(){
  var bad='',list=[];
  state.cm.items.forEach(function(c){
    if(!c.t&&!c.title)return;
    if(!/^\d{2}:\d{2}$/.test(c.t)||!String(c.title).trim()){bad='공통 일정마다 시작 시각과 이름을 적어 주세요.';return;}
    if(c.end&&c.end<=c.t){bad='끝나는 시각이 시작 시각보다 늦어야 해요: '+c.title;return;}
    if(!c.kids.length||!c.days.length){bad='"'+c.title+'"에 아이와 요일을 하나 이상 골라 주세요.';return;}
    var x={id:c.id||('cm'+Date.now().toString(36)+list.length),t:c.t,title:String(c.title).trim(),kids:c.kids.slice(),days:c.days.slice().sort()};
    if(c.end)x.end=c.end;if(c.note&&String(c.note).trim())x.note=String(c.note).trim();if(c.move)x.move=true;
    list.push(x);
  });
  if(bad){var er=$('#cm-err');if(er){er.textContent=bad;er.scrollIntoView({block:'center'});}return false;}
  list.sort(function(p,q){return toMin(p.t)-toMin(q.t);});
  commit('family',{type:'common',list:list});
  cmLoad();renderAll();toast('공통 일정을 저장했어요.');
  return true;
}
function lkLoad(){state.lk={items:clone(links()),dirty:false};}
function linksCard(){
  if(!state.lk||!state.lk.dirty)lkLoad();
  var e=state.lk,ks=kids();
  function opts(list,cur){return list.map(function(o){return '<option value="'+o[0]+'"'+(String(o[0])===String(cur)?' selected':'')+'>'+esc(o[1])+'</option>';}).join('');}
  var h='<section class="sheet" aria-labelledby="lk-title"><div class="sheet-head"><h2 id="lk-title">앱 바로가기</h2><span class="sheet-meta">부모 화면의 알림장 제목 옆에 작은 단추로 나와요</span></div><div class="form">';
  h+=e.items.map(function(l,i){
    var who='<select data-lk="kid" data-i="'+i+'" aria-label="누구 칸에 보일지">'+opts([['','모두']].concat(ks.map(function(k){return [k.id,k.name+'만'];})),l.kid||'')+'</select>';
    var tail=who+'<button type="button" class="btn btn-sm" data-act="lk-test" data-i="'+i+'">열어 보기</button><button type="button" class="btn btn-sm" data-act="lk-del" data-i="'+i+'" aria-label="'+esc(linkName(l))+' 지우기">지우기</button>';
    if(l.app&&APPS[l.app])return '<div class="lk-row"><b class="lk-name">'+esc(APPS[l.app].name)+'</b>'+tail+'</div>';
    return '<div class="lk-row is-url"><input type="text" data-lk="name" data-i="'+i+'" value="'+esc(l.name||'')+'" placeholder="이름" aria-label="바로가기 이름" autocomplete="off"><input type="url" data-lk="url" data-i="'+i+'" value="'+esc(l.url||'')+'" placeholder="https://" aria-label="여는 주소" autocomplete="off">'+tail+'</div>';
  }).join('')+(e.items.length?'':'<p class="empty">바로가기가 없어요.</p>');
  h+='<div class="row-btns" style="margin-top:0">'+Object.keys(APPS).filter(function(k){return !e.items.some(function(l){return l.app===k;});}).map(function(k){
    return '<button type="button" class="btn btn-sm" data-act="lk-add" data-app="'+k+'">'+esc(APPS[k].name)+' 추가</button>';
  }).join('')+'<button type="button" class="btn btn-sm" data-act="lk-add" data-app="" id="lk-add-url">주소로 직접 추가</button></div>'
    +'<p class="err" id="lk-err" role="alert"></p><div class="row-btns end" style="margin-top:0"><button type="button" class="btn" data-act="lk-reset" id="lk-reset">수정 취소</button><button type="button" class="btn btn-primary" data-act="lk-save" id="lk-save">변경사항 저장</button></div>'
    +'<p class="hint">'+(isAndroid()?'이 기기에서는 앱을 바로 열어 보고, 앱이 웹에서 여는 것을 받지 않으면 Play 스토어의 그 앱 화면이 떠요. 거기서 "열기"를 누르면 앱이 열려요.':(isIOS()?'이 기기에서는 App Store의 그 앱 화면이 떠요. 거기서 "열기"를 누르면 앱이 열려요.':'컴퓨터에서는 웹 사이트가 열려요. 휴대폰과 태블릿에서는 앱이나 스토어의 그 앱 화면이 열려요.'))+' 아이 화면에는 나오지 않아요.</p></div></section>';
  return h;
}
function placeCard(){
  var p=place(),w=p?weatherFor(today()):null;
  var h='<section class="sheet" aria-labelledby="place-title"><div class="sheet-head"><h2 id="place-title">우리 동네 날씨</h2><span class="sheet-meta">'+(p?'정해 둠':'아직 안 정함')+'</span></div>';
  h+=p?'<p class="place-now"><b>지금 정해진 곳</b> <span id="place-name">'+esc(p.full||p.name)+'</span> <span class="place-geo">(위도 '+p.lat.toFixed(2)+', 경도 '+p.lon.toFixed(2)+')</span></p>'
      +'<p class="conn-state">오늘 날씨: '+(w.none?esc(w.none):esc(w.label)+' '+w.low+'° / '+w.high+'°')+'. 연결된 모든 기기가 이곳 날씨를 받아요.</p>'
    :'<p class="conn-state">동네를 정하면 그곳의 실제 날씨가 나와요.</p>';
  h+='<form class="form" id="place-form"><div class="conn-grid"><div><label for="place-q">동네 이름으로 찾기</label><input type="text" id="place-q" autocomplete="off" placeholder="예: 강남구 역삼동"></div>'
    +'<div class="cg-btn"><button type="submit" class="btn" id="place-find">찾기</button></div>'
    +'<div class="cg-btn"><button type="button" class="btn" data-act="place-here" id="place-here">지금 이 기기 위치로 정하기</button></div></div>'
    +'<ul class="place-list" id="place-list">'+placeList()+'</ul><p class="err" id="place-err" role="alert"></p>'
    +'<p class="hint">찾을 때는 적은 동네 이름이나 위치만 지도 서비스(OpenStreetMap)에 보내고, 날씨 서비스에는 동네 위치만 약 1km 단위로 보내요. 아이 이름이나 일정은 보내지 않아요.</p></form>';
  if(p)h+='<div class="row-btns end"><button type="button" class="btn btn-sm" data-act="place-clear" id="place-clear">동네 지우기</button></div>';
  return h+'</section>';
}
function placeList(){
  return (state.places||[]).map(function(x,i){return '<li><button type="button" class="btn" data-act="place-pick" data-i="'+i+'" id="place-pick-'+i+'">'+esc(x.full)+'</button></li>';}).join('');
}
/* 이 기기 화면: 앱으로 설치하지 못하는 기기에서도 주소창 없이 쓰도록 전체 화면을 켭니다 */
var FULL=store.get('fb.full',false);
function standalone(){return window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;}
function fullEl(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function canFull(){var el=document.documentElement;return !!(el.requestFullscreen||el.webkitRequestFullscreen);}
function goFull(){
  var el=document.documentElement,fn=el.requestFullscreen||el.webkitRequestFullscreen;
  if(!fn||fullEl()||standalone())return;
  try{var p=fn.call(el,{navigationUI:'hide'});if(p&&p.catch)p.catch(function(){});}catch(x){}
}
function screenCard(){
  function opts(list,cur){return list.map(function(o){return '<option value="'+o[0]+'"'+(String(o[0])===String(cur)?' selected':'')+'>'+o[1]+'</option>';}).join('');}
  var h='<section class="sheet" aria-labelledby="screen-title"><div class="sheet-head"><h2 id="screen-title">이 기기 화면</h2><span class="sheet-meta">'+(standalone()?'앱으로 여는 중':(FULL?'전체 화면 켬':'브라우저로 여는 중'))+'</span></div>'
    +'<div class="form"><div class="conn-grid"><div><label for="role-set">이 기기의 쓰임</label><select id="role-set">'+opts([['kid','아이용 (자기 것을 보고 체크)'],['parent','부모용 (아이들 모두 보고 고치기)'],['home','보기용 (거실 태블릿, 보기 전용)']],ROLE)+'</select></div>'
    +'<div><label for="lock-set">부모 화면 자동 잠금</label><select id="lock-set">'+opts([[0,'잠그지 않음'],[5,'5분 동안 안 쓰면'],[15,'15분 동안 안 쓰면'],[60,'1시간 동안 안 쓰면']],lockMin())+'</select></div></div>'
    +'<div class="conn-grid"><div><label for="wx-link">맨 위 날씨를 누르면 열 곳</label><select id="wx-link">'+opts([['','열지 않음'],['naver','네이버 날씨'],['kma','기상청 날씨누리'],['google','구글 날씨 검색'],['custom','주소를 직접 정하기']],/^https?:/.test(WXLINK)?'custom':WXLINK)+'</select></div>'
    +(/^https?:/.test(WXLINK)||WXLINK==='custom'?'<div><label for="wx-url">열 주소</label><input type="text" id="wx-url" autocomplete="off" inputmode="url" placeholder="https://" value="'+esc(/^https?:/.test(WXLINK)?WXLINK:'')+'"></div>':'')+'</div>'
    +'<div class="conn-grid"><div><label for="date-link">맨 위 날짜를 누르면 열 곳</label><select id="date-link">'+opts([['','열지 않음'],['gcal',isIOS()?'구글 캘린더 앱':'구글 캘린더 (웹 화면)']].concat(isAndroid()?[['gstore','구글 캘린더 앱 (Play 스토어 화면을 거쳐서)']]:[]).concat([['custom','주소를 직접 정하기']]),/^https?:/.test(DATELINK)?'custom':DATELINK)+'</select></div>'
    +(DATELINK==='gcal'&&!isIOS()?'<div><label for="date-view">구글 캘린더를 열 때 보기</label><select id="date-view">'+opts([['month','월'],['week','주'],['day','일'],['agenda','일정 목록']],DATEVIEW)+'</select></div>':'')
    +(/^https?:/.test(DATELINK)||DATELINK==='custom'?'<div><label for="date-url">열 주소</label><input type="text" id="date-url" autocomplete="off" inputmode="url" placeholder="https://" value="'+esc(/^https?:/.test(DATELINK)?DATELINK:'')+'"></div>':'')+'</div>'
    +'<div class="conn-grid"><div><label for="map-link">정보의 주소를 누르면 열 지도</label><select id="map-link">'+opts([['naver','네이버 지도'],['kakao','카카오맵'],['google','구글 지도']],MAPLINK)+'</select></div></div>'
    +'<p class="hint">웹 화면이라 기기에 깔린 앱 목록을 볼 수는 없어요. 고른 곳의 주소를 열고, 그 주소를 맡는 앱이 깔려 있으면 기기가 앱으로 열어 줘요.'
      +(isAndroid()?' 안드로이드의 구글 캘린더 앱은 달력 화면을 웹에서 바로 열 수 없게 되어 있어서 웹 화면으로 열려요. 앱으로 가려면 "Play 스토어 화면을 거쳐서"를 고르고, 열린 화면에서 "열기"를 한 번 더 눌러요.':'')+'</p>'
    +'<p class="hint">아이용은 아이 화면으로 열려요. 부모용은 자물쇠를 한 번 풀면 새로 고쳐도 그대로이고, 자물쇠 단추를 누르면 보기 전용으로 잠겨요. 보기용은 아이들 내용을 한 번에 보거나 한 명씩 볼 수 있고 체크는 바뀌지 않아요.</p></div>';
  if(standalone())return h+'<p class="conn-state">앱으로 열려 있어서 주소창 없이 보여요.</p></section>';
  h+='<p class="conn-state">브라우저 메뉴의 "앱 설치"나 "홈 화면에 추가"로 설치하면 주소창 없이 앱처럼 열려요.</p>';
  if(canFull())h+='<label class="check is-setting" for="full-toggle"><input type="checkbox" id="full-toggle"'+(FULL?' checked':'')+'><span class="box" aria-hidden="true"></span><span class="txt">설치가 안 되는 기기: 전체 화면으로 쓰기</span></label>'
    +'<p class="hint">켜 두면 화면을 처음 누를 때 주소창이 사라져요. 뒤로 가기를 누르면 다시 나오고, 화면을 누르면 다시 사라져요. 이 기기에만 적용돼요.</p>';
  else h+='<p class="hint">아이폰과 아이패드는 사파리의 공유 단추에서 "홈 화면에 추가"를 누르면 앱처럼 열려요.</p>';
  return h+'</section>';
}
function connCard(){
  var h='<section class="sheet" aria-labelledby="conn-title"><div class="sheet-head"><h2 id="conn-title">기기 연결</h2><span class="sheet-meta">'+(GH.cfg?(isFire()?'Firebase':isDrive()?'구글 드라이브':'GitHub')+'에 연결됨':'연결 전')+'</span></div>';
  h+='<p class="conn-state">앱 버전 v.'+APP_V+' <button type="button" class="btn btn-sm" data-act="ver-check" id="ver-check">최신 버전 확인</button></p>';
  h+=fbCard();
  if(isFire())return h+'</section>';
  if(isDrive()){
    var live=GTOK&&GTOK.exp>Date.now();
    h+='<p class="conn-state">가족 내용이 구글 드라이브의 "'+esc(G_NAME)+'" 파일에 저장돼요. '+(live?'지금 연결되어 있어요.':'구글 연결이 끝났어요. 다시 연결해 주세요.')+'</p>';
    h+='<div class="row-btns">'+(live?'':'<button type="button" class="btn btn-sm btn-primary" data-act="g-again" id="g-again2">구글 다시 연결</button>')
      +'<button type="button" class="btn btn-sm" data-act="gh-sync" id="gh-sync">지금 새로 받기</button><a class="btn btn-sm" href="https://drive.google.com/file/d/'+esc(GH.cfg.fileId)+'/view" target="_blank" rel="noopener">드라이브에서 파일 보기</a>'
      +'<button type="button" class="btn btn-sm" data-act="gh-off" id="gh-off">'+(state.delArm==='gh'?'정말 끊기':'이 기기 연결 끊기')+'</button></div>';
    h+='<form class="form" id="g-invite"><h3 class="sub">가족 초대</h3><p class="hint" style="margin:0 0 .4rem">1단계: 함께 쓸 가족의 구글 계정을 넣고 "초대하기"를 눌러요. 2단계: 아래 초대 링크를 그 가족에게 보내요.</p><div class="conn-grid"><div><label for="g-email">가족의 구글 계정 (예: 배우자, 아이 태블릿 계정)</label><input type="email" id="g-email" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="이름@gmail.com"></div><div><label for="g-role-new">이 사람은</label>'+roleSelect('',state.inviteRole||'parent','g-role-new')+'</div>'
      +'<div class="cg-btn"><button type="submit" class="btn" id="g-invite-btn">초대하기</button></div></div><p class="err" id="g-err" role="alert"></p>'
      +(state.invited?'<p class="conn-state ok-note"><b>'+esc(state.invited)+'</b> 계정을 초대했어요. 이제 아래 초대 링크를 보내 주세요.</p>':'')
      +'</form>';
    h+='<div class="form g-share"><h3 class="sub">초대 링크 보내기</h3>'
      +'<p class="g-link" id="g-link">'+esc(inviteLink())+'</p>'
      +'<div class="row-btns" style="margin-top:0">'+(navigator.share?'<button type="button" class="btn btn-sm btn-primary" data-act="g-share">공유하기 (카톡·문자·메일)</button>':'')
      +'<button type="button" class="btn btn-sm'+(navigator.share?'':' btn-primary')+'" data-act="g-copy" id="g-copy">링크 복사</button>'
      +'<button type="button" class="btn btn-sm" data-act="g-qr">'+(state.showQR?'QR 코드 닫기':'QR 코드 보기')+'</button></div>'
      +(state.showQR?'<div class="g-qr" id="g-qr" aria-label="초대 링크 QR 코드"></div><p class="hint">가족이 옆에 있으면 휴대폰 카메라로 이 QR 코드를 비추게 하세요.</p>':'')
      +'<p class="hint">링크를 받은 가족은 링크를 눌러 초대받은 구글 계정으로 로그인하고, 뜨는 창에서 "같이체크 가족 데이터" 파일을 골라 "선택"을 누르면 끝나요. 링크가 없어도 같이체크를 열고 "초대받은 가족 파일 찾기"를 눌러도 돼요.</p></div>';
    h+=memberList();
    return h+'</section>';
  }
  if(GH.cfg){
    h+='<p class="conn-state">데이터 저장소: '+esc(GH.cfg.repo)+'</p>';
    if(state.noFamily)h+='<div class="form"><p style="margin:0">저장소에 가족 데이터가 아직 없어요. 받은 가족 데이터 파일을 골라 넣어 주세요.</p><label for="gh-import">가족 데이터 파일 (.json)</label><input type="file" id="gh-import" accept=".json,application/json"><p class="err" id="gh-err" role="alert"></p></div>';
    if(!state.noFamily)h+='<div class="form g-start"><h3 class="sub">구글 드라이브로 옮기기</h3><p class="hint" style="margin:0">지금 쓰는 내용(일정, 알림장, 체크, 스티커, 펫)을 그대로 이 구글 계정의 드라이브로 옮기고, 이 기기는 드라이브로 이어서 써요. GitHub의 내용은 지우지 않고 백업으로 남겨 둬요. 다른 기기에는 "구글로 연결" 안내가 떠요.</p>'
      +'<div class="row-btns" style="margin-top:0"><button type="button" class="btn btn-primary" data-act="g-move" id="g-move">'+(state.delArm==='move'?'정말 옮기기':'구글 드라이브로 옮기기')+'</button></div><p class="err" id="g-start-err" role="alert"></p></div>';
    h+='<div class="row-btns"><button type="button" class="btn btn-sm" data-act="gh-sync" id="gh-sync">지금 새로 받기</button><button type="button" class="btn btn-sm" data-act="gh-off" id="gh-off">'+(state.delArm==='gh'?'정말 끊기':'이 기기 연결 끊기')+'</button></div>';
  }else{
    h+='<form class="form" id="gh-form"><div class="conn-grid"><div><label for="gh-repo">데이터 저장소 (계정이름/저장소이름)</label><input type="text" id="gh-repo" autocomplete="off" autocapitalize="off" spellcheck="false"></div>'
      +'<div><label for="gh-token">접근 키</label><input type="password" id="gh-token" autocomplete="off"></div><div class="cg-btn"><button type="submit" class="btn btn-primary" id="gh-connect">연결</button></div></div>'
      +'<p class="err" id="gh-err" role="alert"></p><p class="hint">비공개 데이터 저장소의 이름과, 그 저장소만 읽고 쓸 수 있는 접근 키를 넣어요. 키는 이 기기에만 저장돼요.</p></form>';
    h+='<div class="form g-start"><h3 class="sub">또는 구글 드라이브로 연결</h3>'
      +'<p class="hint" style="margin:0">구글 계정으로 로그인하면 가족 내용을 그 계정의 드라이브에 파일 하나로 저장해요. 다른 기기와 가족 계정도 같은 파일을 함께 써요.</p>'
      +'<div class="row-btns" style="margin-top:0"><button type="button" class="btn btn-primary" data-act="g-start" id="g-start">구글로 시작하기 (우리 집 파일 만들기)</button></div>'
      +'<h3 class="sub">가족에게 초대받았나요?</h3><div class="row-btns" style="margin-top:0"><button type="button" class="btn btn-primary" data-act="g-find" id="g-find">초대받은 가족 파일 찾기</button></div>'
      +'<details class="g-code-box"'+(state.joinCode?' open':'')+'><summary>초대 코드가 있으면</summary><div class="conn-grid"><div><label for="g-join">초대 코드</label><input type="text" id="g-join" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(state.joinCode||'')+'"></div><div class="cg-btn"><button type="button" class="btn" data-act="g-join" id="g-join-btn">초대 코드로 열기</button></div></div></details>'
      +'<p class="err" id="g-start-err" role="alert"></p></div>';
  }
  return h+'</section>';
}
/* 설정의 펫 둘러보기: 모든 펫을 알부터 어른까지 한눈에. 아이 화면은 바뀌지 않아요 */
function petGallery(){
  return '<section class="sheet" aria-labelledby="pg-title"><div class="sheet-head"><h2 id="pg-title">펫 둘러보기</h2><span class="sheet-meta">펫 '+PET_ORDER.length+'종, 알부터 어른까지</span></div>'
    +'<div class="pg">'+PET_ORDER.map(function(k){
      return '<div class="pg-pet"><h3 class="sub">'+esc(PET_NAME[k]||k)+'</h3><div class="pg-stages">'+STAGE_NAME.map(function(n,i){
        return '<figure class="pg-st"><div class="pg-art">'+petSVG(k,i)+'</div><figcaption>'+esc(n)+'</figcaption></figure>';
      }).join('')+'</div></div>';
    }).join('')+'</div></section>';
}
function infoView(){
  var tab=state.infoTab||'info',cards=fam().info||[];
  if(tab==='plan')return '<p class="hint plan-top">일정을 직접 적지 않고 AI로 한 번에 넣으려면 <button type="button" class="linkbtn" data-act="go-ai">맨 아래 "AI로 한 번에 입력"</button>으로 가세요.</p>'+baseCard()+aiCard();
  if(tab==='info'){
    var wide=window.innerWidth>=600,fresh=state.editCard&&state.editCard.fresh?infoForm(state.editCard):'',body;
    state.infoWide=wide;
    if(!wide)body='<div class="info-grid">'+cards.map(infoCard).join('')+fresh+'</div>';
    else{
      var groups=kids().map(function(k){return {who:k.id,name:k.name};}).concat([{who:'',name:'공통'}]),seen={};
      groups.forEach(function(g){g.cards=cards.filter(function(c){return (c.who||'')===g.who;});g.cards.forEach(function(c){seen[c.id]=1;});});
      groups[groups.length-1].cards=groups[groups.length-1].cards.concat(cards.filter(function(c){return !seen[c.id];}));
      body='<div class="info-cols">'+groups.filter(function(g){return g.cards.length;}).map(function(g){
        return '<section class="info-col" style="--n:'+g.cards.length+'" data-kid="'+(g.who||'both')+'" aria-labelledby="info-col-'+(g.who||'all')+'"><h3 class="info-col-h" id="info-col-'+(g.who||'all')+'">'+(g.who?'<span class="kid-dot"></span>':'')+esc(g.name)+'<span class="info-col-n">'+g.cards.length+'</span></h3><div class="info-grid is-col">'+g.cards.map(infoCard).join('')+'</div></section>';
      }).join('')+'</div>'+(fresh?'<div class="info-grid">'+fresh+'</div>':'');
    }
    return (cards.length||state.editCard?'':'<p class="empty">아직 적어 둔 정보가 없어요. 학교, 학원, 연락처를 적어 두면 여기서 바로 볼 수 있어요.</p>')
      +body+'<div class="row-btns" style="margin-top:0;align-items:center"><button type="button" class="btn" data-act="info-add" id="info-add">새 정보 추가</button>'+(cards.length>1?'<span class="hint" style="margin:0">카드 오른쪽 위 손잡이를 끌면 '+(wide?'같은 묶음 안에서 ':'')+'순서를 바꿀 수 있어요.</span>':'')+'</div>'+aiCard();
  }
  var h='',now=today(),goal=monthGoal(now);
  var rwc='<section class="sheet" aria-labelledby="rw-title"><div class="sheet-head"><h2 id="rw-title">아이별 색, 칭찬 스티커, 펫</h2><span class="sheet-meta">이번 달 목표 '+goal+'개 (평일 수)</span></div>'
    +kids().map(function(k){
      var r=rw(k.id);
      return '<div class="rw-row form" data-kid="'+k.id+'"><div class="rw-name">'+esc(k.name)+' '+Math.min(goal,stickerCount(r,now))+' / '+goal+'</div>'
        +'<div><label for="kid-name-'+k.id+'">이름</label><input type="text" id="kid-name-'+k.id+'" data-kidset="name" data-kid="'+k.id+'" value="'+esc(k.name)+'" autocomplete="off" maxlength="12"></div>'
        +'<div><label for="kid-grade-'+k.id+'">학년·나이</label><input type="text" id="kid-grade-'+k.id+'" data-kidset="grade" data-kid="'+k.id+'" value="'+esc(k.grade||'')+'" autocomplete="off" maxlength="10" placeholder="예: 2학년, 7살"></div>'
        +'<div><label for="kid-color-'+k.id+'">색</label><select id="kid-color-'+k.id+'" data-kidset="color" data-kid="'+k.id+'">'+Object.keys(COLOR_NAME).map(function(c){return '<option value="'+c+'"'+(c===k.color?' selected':'')+'>'+COLOR_NAME[c]+'</option>';}).join('')+'</select></div>'
        +'<div><label for="rw-pet-'+k.id+'">펫</label><select id="rw-pet-'+k.id+'" data-rw="pet" data-kid="'+k.id+'">'+PET_ORDER.map(function(p){return '<option value="'+p+'"'+(r.pet===p?' selected':'')+'>'+PET_NAME[p]+'</option>';}).join('')+'</select></div>'
        +(kids().length>1?'<div class="cg-btn"><button type="button" class="btn btn-sm" data-act="kid-del" data-kid="'+k.id+'">'+(state.delArm==='kid:'+k.id?'정말 지우기 (기록도 모두 지워져요)':'이 아이 지우기')+'</button></div>':'')+'</div>';
    }).join('')
    +(kids().length<MAX_KIDS?'<form class="form kid-add" id="kid-add"><div class="conn-grid"><div><label for="kid-add-name">새 아이 이름</label><input type="text" id="kid-add-name" maxlength="12" autocomplete="off"></div><div><label for="kid-add-grade">학년·나이</label><input type="text" id="kid-add-grade" maxlength="10" autocomplete="off" placeholder="예: 5살"></div><div class="cg-btn"><button type="submit" class="btn">아이 추가</button></div></div><p class="hint">아이는 '+MAX_KIDS+'명까지 넣을 수 있어요. 색은 겹치지 않게 정해지고, 위에서 바꿀 수 있어요.</p></form>':'<p class="hint">아이는 '+MAX_KIDS+'명까지 넣을 수 있어요.</p>')
    +'<p class="hint">아이가 할 일을 다 체크하면 물을 줄 수 있고, 부모가 확인하면 먹이를 줄 수 있으면서 스티커가 1개 찍혀요. 스티커 판은 달마다 새로 시작해요. 새 달이 되면 아이가 키울 친구를 새로 고르고, 지난달 친구는 "지난 친구들" 앨범에 남아요. 여기서 펫을 바꾸면 이번 달 친구만 바뀌고 자란 정도는 그대로예요.</p></section>';
  var pinc='<section class="sheet" aria-labelledby="pinc-title"><div class="sheet-head"><h2 id="pinc-title">부모 잠금 방식</h2><span class="sheet-meta">지금: '+(lockType()==='pattern'?'패턴':'PIN 네 자리')+'</span></div>'
    +'<form class="form" id="pin-change"><div class="conn-grid"><div><label for="pin-new">PIN으로 정하기 (숫자 네 자리)</label><input type="password" id="pin-new" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></div>'
    +'<div class="cg-btn"><button type="submit" class="btn" id="pin-save">이 PIN으로 바꾸기</button></div><div class="cg-btn"><button type="button" class="btn" data-act="pat-set" id="pat-set">패턴으로 정하기</button></div></div>'
    +'<p class="err" id="pin-new-err" role="alert"></p><p class="hint">'+(GH.cfg&&!state.noFamily?'바꾸면 연결된 모든 기기에 똑같이 적용돼요.':'예시 화면에서는 새로 고치면 처음 PIN(0000)으로 돌아가요.')+'</p></form></section>';
  var stab=setTabNow();
  h+='<div class="set-tabs" role="group" aria-label="설정 갈래">'+SET_TABS.map(function(t){return '<button type="button" class="btn" data-act="set-tab" data-tab="'+t[0]+'" id="set-tab-'+t[0]+'" aria-pressed="'+(t[0]===stab)+'">'+t[1]+'</button>';}).join('')+'</div>';
  if(stab==='kids')h+=rwc+petGallery();
  else if(stab==='conn')h+=connCard();
  else h+=screenCard()+pinc+placeCard()+linksCard()+'<p class="hint credit-line">날씨 예보는 <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>에서 받아 와요.</p>';
  return h;
}

/* ---------- 처음 시작 안내와 AI로 한 번에 입력 ---------- */
var DAY_KEYS={mon:1,tue:2,wed:3,thu:4,fri:5,sat:6,sun:0},DAY_KO=['일','월','화','수','목','금','토'];
var KIND_KEYS=KIND_OPTS.map(function(o){return o[0];});
var INFO_KIND_OK=['학교','돌봄','방과후','유치원','학원','기타'];
/* 처음 시작: 아이 수 → 이름·학년 → 입력 방법 */
function setupModal(m){
  var h='<div class="sheet-head"><h2 id="modal-title">같이체크 시작하기</h2><span class="sheet-meta">'+m.step+' / 3</span></div>';
  if(m.step===1)return h+'<p>아이가 몇 명인가요?</p><div class="row-btns setup-n">'+[1,2,3,4].map(function(n){return '<button type="button" class="btn btn-primary" data-act="setup-n" data-n="'+n+'">'+n+'명</button>';}).join('')+'</div><p class="hint">나중에 설정에서 아이를 더하거나 뺄 수 있어요.</p>';
  if(m.step===2)return h+'<form class="form" id="setup-names"><p style="margin:0 0 .4rem">아이 이름과 학년(또는 나이)을 적어 주세요.</p>'
    +Array.apply(null,{length:m.n}).map(function(_,i){return '<div class="conn-grid"><div><label for="su-name-'+i+'">'+(i+1)+'번째 아이 이름</label><input type="text" id="su-name-'+i+'" maxlength="12" autocomplete="off" required></div><div><label for="su-grade-'+i+'">학년·나이</label><input type="text" id="su-grade-'+i+'" maxlength="10" autocomplete="off" placeholder="예: 2학년, 7살"></div></div>';}).join('')
    +'<div class="row-btns end"><button type="button" class="btn" data-act="setup-back">이전</button><button type="submit" class="btn btn-primary">다음</button></div></form>';
  return h+'<p>일정과 정보를 어떻게 채울까요?</p><div class="setup-pick">'
    +'<button type="button" class="btn btn-primary" data-act="setup-ai"><b>AI로 한 번에 입력</b><span>시간표 사진이나 엑셀을 내가 쓰는 AI(ChatGPT, 제미나이, 클로드 등)에 주면 정리해 줘요</span></button>'
    +'<button type="button" class="btn" data-act="setup-manual"><b>직접 하나씩 입력</b><span>설정의 "일정", "정보" 탭에서 칸마다 적어요</span></button></div>';
}
function applySetup(list){
  var cur=kids().slice();
  list.forEach(function(x,i){
    if(cur[i]){commit('family',{type:'kid',id:cur[i].id,field:'name',value:x.name});commit('family',{type:'kid',id:cur[i].id,field:'grade',value:x.grade});}
    else addKid(x.name,x.grade);
  });
  cur.slice(list.length).forEach(function(k){delKid(k.id);});
}
/* AI에게 줄 안내문: 우리 집 아이 이름이 미리 들어가요 */
function aiPrompt(){
  var ks=kids().map(function(k){return k.name+(k.grade?'('+k.grade+')':'');}).join(', ');
  return [
'너는 가족 일정 앱 "같이체크"에 넣을 자료를 정리해 주는 도우미야. 아래 순서대로 진행해 줘.',
'',
'[우리 집 아이] '+kids().length+'명: '+ks,
'',
'1. 먼저 나에게 아래 정보를 달라고 짧게 안내해 줘. 사진(시간표, 방과후 안내문, 학원 시간표), 엑셀, 말로 설명한 것 모두 받을 수 있다고 알려 줘.',
'   - 아이마다 요일별 일정: 학교·유치원 등교와 하교, 방과후, 돌봄, 학원, 이동, 귀가 시각',
'   - 요일별로 챙길 준비물, 매일 챙길 준비물',
'   - 요일별 공부(예: 수학, 독서)와 공부 말고 할 일',
'   - 학교·유치원·학원 연락처와 주소',
'2. 자료를 받으면 빠지거나 헷갈리는 것만 짧게 다시 물어봐. 모르는 내용은 지어내지 말고 빼 줘.',
'3. 다 모이면 설명 없이 아래 형식의 JSON 하나만, 코드 블록 하나로 출력해 줘. 그래야 내가 복사 단추로 한 번에 복사할 수 있어.',
'',
'형식 규칙',
'- 시각은 24시간 "HH:MM" (예: "07:50", "15:30"). 끝나는 시각이 없으면 "end"를 빼.',
'- 요일 키: mon, tue, wed, thu, fri, sat, sun',
'- kind(종류)는 다음 중 하나: school(학교·유치원 수업), after(방과후), care(돌봄), academy(학원), move(이동), home(귀가·하원), etc(기타)',
'- 아이 이름은 위 [우리 집 아이]의 이름을 그대로 써. 아이는 최대 4명. 이름 칸에는 한 명씩만 써("지우, 서준"처럼 붙여 쓰지 마). 여러 아이가 함께 하는 일정은 common의 kids에 이름을 하나씩 넣고, 정보 카드가 아이들 모두의 것이면 who를 빈 칸("")으로 둬.',
'- 정보 카드 kind는 학교, 유치원, 돌봄, 방과후, 학원, 기타 중 하나. lines는 "항목: 내용" 모양의 줄 목록.',
'- 여러 요일이나 여러 아이에게 똑같은 일정(예: 평일 07:30 집에서 출발)은 common에 한 번만 적어.',
'',
'```json',
'{',
'  "app": "같이체크",',
'  "kids": [{"name": "아이이름", "grade": "2학년"}],',
'  "week": {',
'    "아이이름": {',
'      "mon": {',
'        "items": [',
'          {"start": "07:50", "end": "13:00", "kind": "school", "title": "등교", "note": "아침돌봄 후 수업"},',
'          {"start": "13:00", "end": "14:25", "kind": "after", "title": "방과후 생명과학", "note": "과학2실"},',
'          {"start": "15:30", "kind": "move", "title": "태권도 가는 길"}',
'        ],',
'        "supplies": ["체육복"],',
'        "study": ["수학", "독서"],',
'        "chores": ["방 정리"]',
'      }',
'    }',
'  },',
'  "daily": {"아이이름": ["물통", "수저세트"]},',
'  "common": [{"start": "07:30", "kind": "move", "title": "집에서 출발", "kids": ["아이이름"], "days": ["mon", "tue", "wed", "thu", "fri"]}],',
'  "info": [{"kind": "학교", "title": "○○초등학교", "who": "아이이름", "lines": ["담임 선생님: 김○○", "교무실 전화: 02-000-0000"], "address": "", "url": ""}]',
'}',
'```'].join('\n');
}
function hhmm(x){x=String(x||'').trim();var m=x.match(/^(\d{1,2}):(\d{2})$/);if(!m)return '';var h=+m[1],mi=+m[2];if(h>23||mi>59)return '';return ('0'+h).slice(-2)+':'+m[2];}
/* 붙여넣은 글에서 JSON을 찾아 읽고, 앱에 넣을 모양으로 바꿔요. 문제는 errs(못 넣음), warns(고쳐서 넣음)에 */
function parseImport(text){
  var res={errs:[],warns:[],kidsNew:[],map:{},days:{},study:{},chores:{},daily:{},common:null,info:[],summary:[]};
  var a=text.indexOf('{'),b=text.lastIndexOf('}'),j;
  if(a<0||b<a){res.errs.push('AI가 준 결과를 찾지 못했어요. 코드 블록 안의 내용을 통째로 붙여넣어 주세요.');return res;}
  try{j=JSON.parse(text.slice(a,b+1).replace(/[“”]/g,'"').replace(/,\s*([}\]])/g,'$1'));}catch(e){res.errs.push('결과 모양이 맞지 않아요. AI에게 "JSON 형식 그대로 다시 출력해 줘"라고 한 뒤 다시 붙여넣어 주세요.');return res;}
  /* 아이 이름 맞추기: "지우, 서준"·"둘 다"처럼 여러 명을 한 칸에 쓴 것은 나눠 읽고,
     앱에 없는 이름은 아직 결과에 안 나온 앱의 아이(예: 첫째, 둘째)에 순서대로 이름을 바꿔 붙여요. 남으면 새 아이로 더해요 */
  var have=kids().map(function(k){return {id:k.id,name:k.name};}),ALL='*';
  res.renames=[];
  function splitNames(raw){
    var t=String(raw||'').trim();if(!t)return [];
    if(/^(둘\s*다|모두|전체|다|아이들|both|all)$/i.test(t))return [ALL];
    return t.split(/\s*(?:,|，|·|\/|&|\+|와|과|랑|및|그리고)\s*/).map(function(x){return x.replace(/(이|가|는|은|이는)$/,'').trim();}).filter(Boolean);
  }
  var names=[];function note(raw){splitNames(raw).forEach(function(n){if(n!==ALL&&names.indexOf(n)<0)names.push(n);});}
  (j.kids||[]).forEach(function(k){note(k.name);});Object.keys(j.week||{}).forEach(note);Object.keys(j.daily||{}).forEach(note);
  (j.common||[]).forEach(function(c){(c.kids||[]).forEach(note);});
  var unknown=names.filter(function(n){return !have.some(function(k){return k.name===n;});});
  var spare=have.filter(function(k){return names.indexOf(k.name)<0;});
  unknown.forEach(function(n){
    var sp=spare.shift();
    if(sp){res.map[n]=sp.id;res.renames.push({id:sp.id,from:sp.name,to:n});return;}
    if(have.length+res.kidsNew.length>=MAX_KIDS){res.errs.push('아이 "'+n+'"를 넣을 자리가 없어요. 아이는 '+MAX_KIDS+'명까지만 넣을 수 있어요.');res.map[n]=null;return;}
    res.kidsNew.push({name:n,grade:''});res.map[n]='new:'+n;
  });
  have.forEach(function(k){if(!(k.name in res.map))res.map[k.name]=k.id;});
  function kidIds(raw){
    var ns=splitNames(raw);if(ns.indexOf(ALL)>=0)return have.map(function(k){return k.id;}).concat(res.kidsNew.map(function(k){return 'new:'+k.name;}));
    return ns.map(function(n){return res.map[n];}).filter(Boolean);
  }
  function kidId(raw){var ids=kidIds(raw);return ids.length===1?ids[0]:null;}
  (j.kids||[]).forEach(function(k){
    var ids=kidIds(k.name);if(ids.length!==1||!k.grade)return;
    var nk=res.kidsNew.filter(function(x){return 'new:'+x.name===ids[0];})[0];if(nk)nk.grade=String(k.grade);
    var rn=res.renames.filter(function(r){return r.id===ids[0];})[0];if(rn)rn.grade=String(k.grade);
  });
  function items(list,where){
    var out=[];(list||[]).forEach(function(r){
      var t=hhmm(r.start||r.t),en=r.end?hhmm(r.end):'',title=String(r.title||'').trim(),kind=KIND_KEYS.indexOf(r.kind)>=0?r.kind:'etc';
      if(!t||!title){res.warns.push(where+': 시각이나 이름이 없는 줄을 뺐어요'+(title?' ('+title+')':''));return;}
      if(r.kind&&KIND_KEYS.indexOf(r.kind)<0)res.warns.push(where+' '+title+': 종류를 "기타"로 넣었어요');
      if(en&&en<=t){res.warns.push(where+' '+title+': 끝나는 시각이 시작보다 빨라서 뺐어요');en='';}
      var it={t:t,kind:kind,title:title};if(en)it.end=en;if(r.note)it.note=String(r.note).trim();
      if(kind==='school'&&en)it.hideEnd=true;
      out.push(it);
    });
    return out.sort(function(x,y){return x.t<y.t?-1:x.t>y.t?1:0;});
  }
  function list(x){return (Array.isArray(x)?x:String(x||'').split(',')).map(function(s){return String(s).trim();}).filter(Boolean);}
  Object.keys(j.week||{}).forEach(function(nm){
    kidIds(nm).forEach(function(id){
    Object.keys(j.week[nm]||{}).forEach(function(dk){
      var w=DAY_KEYS[String(dk).toLowerCase().slice(0,3)];if(w===undefined){res.warns.push(nm+': 알 수 없는 요일 "'+dk+'"은 뺐어요');return;}
      var d=j.week[nm][dk]||{},where=nm+' '+DAY_KO[w]+'요일';
      (res.days[id]=res.days[id]||{})[w]={supplies:list(d.supplies),program:null,items:items(d.items,where)};
      if(d.study)(res.study[id]=res.study[id]||{})[w]=list(d.study);
      if(d.chores)(res.chores[id]=res.chores[id]||{})[w]=list(d.chores);
    });
    });
  });
  Object.keys(j.daily||{}).forEach(function(nm){kidIds(nm).forEach(function(id){res.daily[id]=list(j.daily[nm]);});});
  if(Array.isArray(j.common)){res.common=[];j.common.forEach(function(c,i){
    var t=hhmm(c.start||c.t),title=String(c.title||'').trim(),ks=[].concat.apply([],(c.kids||[]).map(kidIds)).filter(function(x,i,a){return a.indexOf(x)===i;}),ds=(c.days||[]).map(function(x){return DAY_KEYS[String(x).toLowerCase().slice(0,3)];}).filter(function(x){return x!==undefined;});
    if(!t||!title||!ks.length||!ds.length){res.warns.push('공통 일정 '+(title||(i+1)+'번째')+': 시각·이름·아이·요일 중 빠진 것이 있어 뺐어요');return;}
    var x={id:'cm'+Date.now().toString(36)+i,t:t,title:title,kids:ks,days:ds.sort(),kind:KIND_KEYS.indexOf(c.kind)>=0?c.kind:'etc'};
    if(x.kind==='move')x.move=true;var en=c.end?hhmm(c.end):'';if(en&&en>t)x.end=en;if(c.note)x.note=String(c.note).trim();
    res.common.push(x);
  });}
  (j.info||[]).forEach(function(c,i){
    var title=String(c.title||'').trim();if(!title)return;
    var who=c.who?(kidId(c.who)||''):'';
    res.info.push({id:'i'+Date.now().toString(36)+i,title:title,kind:INFO_KIND_OK.indexOf(c.kind)>=0?c.kind:'기타',who:who||'',lines:list(c.lines).join('\n').replace(/\n/g,'\n'),addr:c.address?String(c.address):'',url:c.url?String(c.url):''});
  });
  res.info.forEach(function(c){c.lines=(Array.isArray(c.lines)?c.lines:[c.lines]).join('\n');});
  return res;
}
function kidName(id,res){if(String(id).indexOf('new:')===0)return id.slice(4);var r=res&&(res.renames||[]).filter(function(x){return x.id===id;})[0];return r?r.to:kidOf(id).name;}
/* 같은 이름의 정보 카드가 이미 있으면 AI가 채운 칸만 바꾸고, 비어 있는 칸은 기존 값을 그대로 둠 */
var INFO_LAB={kind:'분류',who:'아이',lines:'내용',addr:'주소',url:'링크'};
function infoMerge(old,c){
  var out=clone(old),ch=[];
  ['kind','who','lines','addr','url'].forEach(function(k){
    var nv=c[k];
    if(nv===''||nv==null||(k==='kind'&&nv==='기타'&&old.kind))return;
    if(String(old[k]||'')!==String(nv)){out[k]=nv;ch.push(k);}
  });
  return {card:out,ch:ch};
}
/* 미리 보기용: 일정과 정보에서 무엇이 새로 들어가고 무엇이 바뀌는지 */
function importDiff(res){
  var f=fam(),oi=f.info||[],oc=f.common||[],d={infoNew:[],infoChg:[],cmNew:[],cmChg:[]};
  res.info.forEach(function(c){var o=oi.filter(function(x){return x.title===c.title;})[0];if(!o)d.infoNew.push(c.title);else d.infoChg.push({title:c.title,ch:infoMerge(o,c).ch});});
  (res.common||[]).forEach(function(c){var o=oc.filter(function(x){return x.t===c.t&&x.title===c.title;})[0];(o?d.cmChg:d.cmNew).push(c.t+' '+c.title);});
  return d;
}
function importPreview(res){
  if(res.errs.length)return '<div class="imp-err">'+res.errs.map(function(e){return '<p>'+esc(e)+'</p>';}).join('')+'</div>';
  var h='<div class="imp-prev">';
  if((res.renames||[]).length)h+='<p><b>이름을 바꿀 아이:</b> '+res.renames.map(function(r){return esc(r.from)+' → '+esc(r.to);}).join(', ')+'</p>';
  if(res.kidsNew.length)h+='<p><b>새로 넣을 아이:</b> '+res.kidsNew.map(function(k){return esc(k.name)+(k.grade?'('+esc(k.grade)+')':'');}).join(', ')+'</p>';
  Object.keys(res.days).forEach(function(id){
    h+='<h4>'+esc(kidName(id,res))+'</h4><ul>';
    Object.keys(res.days[id]).sort(function(x,y){return ((+x||7)-(+y||7));}).forEach(function(w){
      var d=res.days[id][w];
      h+='<li><b>'+DAY_KO[w]+'</b> '+d.items.map(function(it){return esc(it.t+(it.end?'~'+it.end:'')+' '+it.title)+'<span class="imp-k">'+KIND_OPTS.filter(function(o){return o[0]===it.kind;})[0][1]+'</span>';}).join(', ')
        +(d.supplies.length?' · 준비물: '+esc(d.supplies.join(', ')):'')+((res.study[id]||{})[w]?' · 공부: '+esc(res.study[id][w].join(', ')):'')+'</li>';
    });
    h+='</ul>';
    if(res.daily[id])h+='<p>매일 준비물: '+esc(res.daily[id].join(', '))+'</p>';
  });
  var df=importDiff(res);
  if(res.common&&res.common.length)h+='<p><b>공통 일정</b> 새로 '+df.cmNew.length+'개'+(df.cmNew.length?' ('+esc(df.cmNew.join(', '))+')':'')+', 바뀌는 것 '+df.cmChg.length+'개'+(df.cmChg.length?' ('+esc(df.cmChg.join(', '))+')':'')+'</p>';
  if(res.info.length){
    h+='<p><b>정보 카드</b> 새로 '+df.infoNew.length+'개'+(df.infoNew.length?' ('+esc(df.infoNew.join(', '))+')':'')+', 바뀌는 것 '+df.infoChg.length+'개</p>';
    if(df.infoChg.length)h+='<ul>'+df.infoChg.map(function(x){return '<li>'+esc(x.title)+': '+(x.ch.length?'바뀌는 칸 '+x.ch.map(function(k){return INFO_LAB[k];}).join(', '):'바뀌는 내용 없음')+'</li>';}).join('')+'</ul>';
  }
  if(res.warns.length)h+='<div class="imp-warn"><b>확인해 주세요</b>'+res.warns.map(function(w){return '<p>'+esc(w)+'</p>';}).join('')+'</div>';
  if(!Object.keys(res.days).length&&!res.info.length&&!(res.common&&res.common.length)&&!Object.keys(res.daily).length)h+='<p>넣을 내용이 없어요.</p>';
  return h+'<p class="hint">적용하면 위에 나온 아이와 요일의 일정만 바뀌고, 나머지는 그대로예요. 정보 카드와 공통 일정은 같은 것이 있으면 AI가 채운 칸만 바꾸고, 비어 있는 칸은 지금 값을 그대로 둬요.</p></div>';
}
function applyImport(res){
  var f=fam(),snap={kids:clone(f.kids),days:clone(f.days||{}),study:clone(f.study||{}),chores:clone(f.chores||{}),daily:clone(f.daily||{}),common:clone(f.common||[]),info:clone(f.info||[])};
  store.set('fb.importUndo',{at:Date.now(),snap:snap});
  (res.renames||[]).forEach(function(r){commit('family',{type:'kid',id:r.id,field:'name',value:r.to});if(r.grade)commit('family',{type:'kid',id:r.id,field:'grade',value:r.grade});});
  res.kidsNew.forEach(function(k){var nk=addKid(k.name,k.grade);if(nk)Object.keys(res.map).forEach(function(n){if(res.map[n]==='new:'+k.name)res.map[n]=nk.id;});});
  function rid(id){return String(id).indexOf('new:')===0?res.map[id.slice(4)]:id;}
  var g=fam(),days=clone(g.days||{}),study=clone(g.study||{}),chores=clone(g.chores||{}),daily=clone(g.daily||{}),info=clone(g.info||[]);
  Object.keys(res.days).forEach(function(id){var k=rid(id);if(!k)return;days[k]=days[k]||{};Object.keys(res.days[id]).forEach(function(w){days[k][w]=res.days[id][w];});});
  Object.keys(res.study).forEach(function(id){var k=rid(id);if(!k)return;study[k]=study[k]||{};Object.keys(res.study[id]).forEach(function(w){study[k][w]=res.study[id][w];});});
  Object.keys(res.chores).forEach(function(id){var k=rid(id);if(!k)return;chores[k]=chores[k]||{};Object.keys(res.chores[id]).forEach(function(w){chores[k][w]=res.chores[id][w];});});
  Object.keys(res.daily).forEach(function(id){var k=rid(id);if(k)daily[k]=res.daily[id];});
  res.info.forEach(function(c){c.who=c.who?rid(c.who)||'':'';var i=info.map(function(x){return x.title;}).indexOf(c.title);if(i>=0)info[i]=infoMerge(info[i],c).card;else info.push(c);});
  var fields={days:days,study:study,chores:chores,daily:daily,info:info};
  if(res.common){var cm=clone(g.common||[]);res.common.forEach(function(c){c.kids=c.kids.map(rid).filter(Boolean);var i=cm.map(function(x){return x.t+'|'+x.title;}).indexOf(c.t+'|'+c.title);if(i>=0){var o=cm[i];c.id=o.id;if(!c.end&&o.end)c.end=o.end;if(!c.note&&o.note)c.note=o.note;cm[i]=c;}else cm.push(c);});fields.common=cm;}
  commit('family',{type:'family-set',fields:fields});
}
function aiCard(){
  var undo=store.get('fb.importUndo',null);
  return '<section class="sheet" id="ai-card" aria-labelledby="ai-title"><div class="sheet-head"><h2 id="ai-title">AI로 한 번에 입력</h2><span class="sheet-meta">시간표 사진, 엑셀, 말로 설명한 것을 정리해 넣어요</span></div><div class="form">'
    +'<p class="hint" style="margin:0 0 .4rem">일정 탭과 정보 탭 어디에서 넣어도 일정과 정보가 함께 반영돼요.</p>'
    +'<ol class="ai-steps"><li><button type="button" class="btn btn-primary" data-act="ai-copy">AI에게 줄 안내문 복사</button> 내가 쓰는 AI(ChatGPT, 제미나이, 클로드 등) 새 대화에 붙여넣고 보내요.</li>'
    +'<li>AI가 묻는 대로 시간표 사진·엑셀을 올리거나 말로 알려 줘요.</li>'
    +'<li>AI가 마지막에 준 결과(코드 블록)를 복사해서 아래에 붙여넣고 [미리 보기]를 눌러요.</li></ol>'
    +'<label for="ai-paste">AI가 준 결과 붙여넣기</label><textarea id="ai-paste" rows="5" placeholder="{ &quot;app&quot;: &quot;같이체크&quot;, ... }">'+esc(state.aiText||'')+'</textarea>'
    +'<div class="row-btns"><button type="button" class="btn" data-act="ai-preview">미리 보기</button>'
    +(state.aiRes&&!state.aiRes.errs.length?'<button type="button" class="btn btn-primary" data-act="ai-apply">'+(state.delArm==='ai'?'정말 적용하기':'적용하기')+'</button>':'')
    +(undo?'<button type="button" class="btn" data-act="ai-undo">'+(state.delArm==='ai-undo'?'정말 되돌리기':'마지막 적용 되돌리기')+'</button>':'')+'</div>'
    +(state.aiRes?importPreview(state.aiRes):'')
    +'<p class="hint">시간표나 연락처 사진은 내가 고른 AI 서비스로 보내져요. 적용한 뒤에는 일정 탭의 요일별 일정과 정보 카드에서 틀린 곳만 고치면 돼요.</p></div></section>';
}

/* ---------- 그리기: 큰 틀 ---------- */
function renderMain(){
  var ks=kidsInView(),v=state.view,h;
  if(v==='info'&&state.mode!=='parent')v=state.view='home';
  if(v==='day'&&!state.dayDate)v=state.view='home';
  if(v==='home')h=ks.length===1?homeKid(ks[0]):bothView(ks);
  else if(v==='week')h=ks.length>1?weekBoth(ks):weekSheet(ks[0]);
  else if(v==='day')h=dayView(ks);
  else if(v==='month')h=monthView(ks);
  else if(v==='year')h=yearView(ks);
  else h=infoView();
  $('#main').innerHTML=h;
  syncWeekButtons();
  state.justDone=null;state.dirty=false;
}
function renderProto(){
  $('#vp').textContent='화면 '+window.innerWidth+' × '+window.innerHeight;
  $('#proto-tools').hidden=state.mode!=='parent';
  var p=place(),c=$('#wx-credit');
  c.hidden=!p;
  if(p)c.textContent='날씨: '+p.name+' 기준';
}
/* 맨 윗줄이 한 줄에 안 들어가면 두 줄, 그래도 안 되면 세 줄로 */
function topRows(){
  var app=$('#app'),top=document.querySelector('.top'),nb=$('#nowbar'),tb=$('#tabs'),who=$('#who'),lb=$('#lock-btn');
  function tight(){return nb.scrollWidth>nb.clientWidth+1||tb.scrollWidth>tb.clientWidth+1;}
  /* 아이 고르기와 자물쇠가 같은 줄에서 겹치거나 맨 윗줄이 화면 폭을 넘는지 */
  function hit(){
    var a=who.getBoundingClientRect(),b=lb.getBoundingClientRect();
    return (Math.abs(a.top-b.top)<a.height&&a.right>b.left-4)||top.scrollWidth>top.clientWidth+1;
  }
  app.classList.remove('top-two','top-three','top-slim','top-slimmer','nb-compact');
  /* 타이머가 돌아 칸이 모자라면 줄을 늘리기 전에 날씨의 최저·최고 기온부터 숨김 */
  if(tight()&&TIMER){app.classList.add('nb-compact');if(tight())app.classList.remove('nb-compact');}
  if(tight()){
    app.classList.add('top-two');
    if(tight())app.classList.add('top-three');
  }
  /* 좁으면 "설정" 글자를, 그래도 좁으면 자물쇠 옆 글자도 숨기고 그림만 */
  if(hit()){
    app.classList.add('top-slim');
    if(hit())app.classList.add('top-slimmer');
  }
}
/* 글자 크기는 기기 화면에 맞는 일정한 크기로 정하고, 칸이 남는 높이를 나눠 가집니다.
   내용이 한 화면을 조금 넘을 때만 넘지 않을 만큼 줄입니다 */
function fit(){
  var root=document.documentElement,app=$('#app'),w=window.innerWidth,h=window.innerHeight;
  if(state.modal){fitHeads();return;}
  var shape=w<600?'phone':(h>w*1.08?'tall':'wide'),can=shape!=='phone'&&h>=520&&state.view!=='info';
  var base=shape==='phone'?15:Math.max(15,Math.min(19,Math.min(w,h)*0.0215));
  app.setAttribute('data-form',shape);
  /* 주간표: 넓은 가로 화면은 요일을 세로 칸으로, 세로나 좁은 화면은 요일을 가로 띠로 */
  app.setAttribute('data-week',shape==='phone'?'fold':(shape==='wide'&&w>=1000?'cols':'rows'));
  /* 오늘·내일 네 칸은 폭이 넉넉할 때만 한 줄로, 아니면 두 줄씩. "둘 다"는 한 화면에 두 아이가 나란히 */
  app.setAttribute('data-cols',shape==='phone'?1:(w>=1100?4:2));
  app.classList.toggle('is-fit',can);
  function ok(px){root.style.fontSize=px+'px';topRows();fitHeads();return root.scrollHeight<=h&&root.scrollWidth<=w;}
  if(!can||ok(base))return ok(base);
  /* 줄이더라도 기기 기준 크기의 85%까지만. 그래도 넘치면 기준 크기로 두고 아래로 넘겨 봅니다 */
  var lo=Math.max(13,base*.85),hi=base,mid;
  if(!ok(lo)){app.classList.remove('is-fit');ok(lo);return;}
  for(var i=0;i<6;i++){mid=(lo+hi)/2;if(ok(mid))lo=mid;else hi=mid;}
  ok(lo);
}
function syncWeekButtons(){
  var grid=window.matchMedia('(min-width:600px)').matches;
  document.querySelectorAll('.day').forEach(function(day){
    var btn=day.querySelector('.day-head');
    btn.setAttribute('aria-expanded',grid?'true':String(day.hasAttribute('data-open')));
    if(grid)btn.setAttribute('tabindex','-1');else btn.removeAttribute('tabindex');
  });
}
/* 화면을 다시 그려도 보던 자리를 지킵니다. 본문을 비우면 아이폰이 맨 위로 보내 버려서, 높이를 잡아 두고 그린 뒤 위치를 되돌려요.
   보는 화면(탭, 아이, 날짜)이 바뀐 경우에는 처음부터 보여 줘요 */
var VIEWKEY='';
function renderAll(keep){
  if(DRAG)return;
  var ae=keep&&document.activeElement,id=ae&&ae.id,tag=ae&&ae.tagName,mn=document.getElementById('main');
  var key=[state.view,state.infoTab,state.setTab,state.pkid,state.dayDate,state.kid,state.mode].join('|'),same=key===VIEWKEY;VIEWKEY=key;
  var y=window.pageYOffset||document.documentElement.scrollTop||0,h0=mn?mn.offsetHeight:0;
  if(mn&&same&&h0)mn.style.minHeight=h0+'px';
  kidStyle();renderTop();renderMain();renderProto();renderSync();fit();wxLoad();
  if(mn)mn.style.minHeight='';
  if(same&&y>0){var y2=window.pageYOffset||document.documentElement.scrollTop||0;if(Math.abs(y2-y)>2)window.scrollTo(0,y);}
  /* 선택창에 초점을 되돌리면 아이폰이 선택 목록을 다시 열어서, 선택창은 건드리지 않아요 */
  if(id&&tag!=='SELECT'){var el=document.getElementById(id);if(el){try{el.focus({preventScroll:true});}catch(e){el.focus();}}}
}
function typing(){var a=document.activeElement;return !!(a&&a.matches&&a.matches('input:not([type="checkbox"]),select,textarea'));}
/* 다른 기기에서 온 변경으로 다시 그릴 때는 쓰고 있는 칸을 건드리지 않습니다 */
function softRender(){
  if(DRAG)return;
  if(state.modal||state.editInfo||typing()){state.dirty=true;renderSync();return;}
  renderAll(true);
}
var toastTimer;
function toast(msg){var t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove('show');},3200);}

/* ---------- 창: 알림장, PIN ---------- */
function pasteDates(){var out=[],x=today();if(!isSchool(x))x=prevSchool(x);for(var i=0;i<5;i++){out.push(x);x=prevSchool(x);}return out;}
function noteModal(kid){
  var t=ymd(today()),all=DB.notices[kid]||{},target=state.modal.day||noticeDay(),n=all[target]&&all[target].length?{day:target,items:all[target]}:null,parent=state.mode==='parent',cur=n?n.day:null,edit=parent&&(!n||state.modal.edit);
  if(!n&&!parent){var keys=Object.keys(all).filter(function(k){return k<=t;}).sort();cur=keys.length?keys[keys.length-1]:null;}
  var h='<div class="sheet-head"><h2 id="modal-title">'+esc(kidOf(kid).name)+' 알림장</h2><span class="sheet-meta">'+(cur?fmtFull(fromYmd(cur)):fmtFull(fromYmd(target))+', 아직 없음')+'</span></div>';
  if(cur&&!edit)h+='<ol class="note-lines">'+all[cur].map(function(it){return '<li><span class="line">'+esc(it.raw)+'<span class="line-tag">'+esc(kindLabel(it))+'</span></span></li>';}).join('')+'</ol>';
  else if(!cur&&!parent)h+='<p class="empty">아직 알림장이 없어요.</p>';
  if(edit){
    var day=cur||target,dates=pasteDates().map(ymd);
    if(dates.indexOf(day)<0)dates.unshift(day);
    var chips=linkChips(kid);
    if(chips)h+='<div class="quick-row"><span class="hint">복사해 올 앱</span>'+chips+'</div>';
    h+='<div class="paste form is-first"><label for="paste-text">'+(n?'알림장을 고쳐 주세요':'하이클래스에서 복사한 글을 여기에 붙여넣으세요')+'</label><textarea id="paste-text" placeholder="1. 받아쓰기 연습&#10;2.(수)받아쓰기 시험&#10;3.독서록 목요일까지 써 오기">'+(n?esc(n.items.map(function(it,i){return (i+1)+'. '+it.raw;}).join('\n')):'')+'</textarea>'
      +'<label for="paste-date">어느 날 알림장인가요</label><select id="paste-date">'+dates.map(function(x){return '<option value="'+x+'"'+(x===day?' selected':'')+'>'+fmtFull(fromYmd(x))+(x===t?' (오늘)':'')+'</option>';}).join('')+'</select>'
      +'<p class="hint paste-check" id="paste-check" hidden>앱이 자동으로 나눈 초안이에요. 줄의 글을 눌러 바로 고치고, 날짜와 분류(할 일, 준비물, 알아둘 것, 안내만)도 바꿀 수 있어요. 필요 없는 줄은 ✕로 지워요.</p>'
      +'<ul class="paste-preview" id="paste-preview"></ul>'
      +'<p class="hint">줄마다 요일과 기한을 읽어서 할 일, 준비물, 알아둘 것으로 나눠요. 잘못 읽은 줄은 저장 전에 바꿀 수 있어요.</p></div>';
  }
  h+='<div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">닫기</button>'
    +(parent&&n&&!edit?'<button type="button" class="btn btn-primary" data-act="note-edit" id="note-edit">고치기</button>':'')
    +(edit?'<button type="button" class="btn btn-primary" data-act="paste-save" id="paste-save" disabled>이 날 알림장으로 저장</button>':'')+'</div>';
  return h;
}
function tweakBase(kid,date,kind){
  if(kind==='day')return ((!holiday(date)&&dayDef(kid,date.getDay())||{}).items||[]).map(function(a){return {key:itemKey(a),label:t12ap(a.t)+' '+a.title};});
  if(kind==='todo')return todoItems(kid,date,true).map(function(i){return {key:i.text,label:i.text};});
  var list=suppliesFor(kid,date,true);
  if(weatherFor(date).umbrella)list.unshift({text:'우산'});
  return uniq(list).map(function(i){return {key:i.text,label:i.text};});
}
function tweakModal(m){
  var date=fromYmd(m.day),name={day:'일정',todo:'할 일',prep:'준비물'}[m.kind],base=tweakBase(m.kid,date,m.kind),b=m.buf;
  var h='<div class="sheet-head"><h2 id="modal-title">'+esc(kidOf(m.kid).name)+' '+name+', 이 날만 고치기</h2><span class="sheet-meta">'+fmtFull(date)+'</span></div>'
    +'<p class="hint" style="margin:0 0 .4rem">이 날 하루만 바뀌어요. 매주 반복되는 내용은 설정의 "매주 반복되는 일정, 준비물, 공부"에서 고쳐요.</p><div class="form">';
  var hid=m.kind==='day'?tweakOf(m.kid,date,'note').skip:[];
  if(hid.length)h+='<h3 class="sub">숨긴 알림장 항목</h3><ul class="notes">'+hid.map(function(x){return '<li>'+esc(x)+' <button type="button" class="btn btn-sm" data-act="note-show" data-kid="'+m.kid+'" data-day="'+m.day+'" data-text="'+esc(x)+'">다시 보이기</button></li>';}).join('')+'</ul>';
  h+='<h3 class="sub tw-sub">이 날은 뺄 것에 체크'+(base.length>1?'<button type="button" class="btn btn-sm" data-act="tw-all" id="tw-all">'+(b.skip.length>=base.length?'모두 풀기':'모두 빼기')+'</button>':'')+'</h3>'+(base.length?'<ul class="checks tw-list">'+base.map(function(x,i){
    return '<li><label class="check is-setting" for="tw-skip-'+i+'"><input type="checkbox" id="tw-skip-'+i+'" data-skip="'+esc(x.key)+'"'+(b.skip.indexOf(x.key)>=0?' checked':'')+'><span class="box" aria-hidden="true"></span><span class="txt">'+esc(x.label)+'</span></label></li>';
  }).join('')+'</ul>':'<p class="empty">원래 정해진 것이 없는 날이에요.</p>');
  if(m.kind==='day'){
    h+='<h3 class="sub">이 날만 더할 일정</h3>'+b.add.concat([{}]).map(function(a,i){
      var del=i<b.add.length?'<button type="button" class="btn btn-sm tw-del" data-act="tw-del" data-i="'+i+'" aria-label="'+esc(a.title||'이 줄')+' 일정 지우기">지우기</button>':'';
      return '<div class="ed-row'+(del?' has-del':'')+'"><input type="time" data-tw="t" data-i="'+i+'" value="'+esc(a.t||'')+'" aria-label="시작 시각"><input type="time" data-tw="end" data-i="'+i+'" value="'+esc(a.end||'')+'" aria-label="끝나는 시각"><input type="text" data-tw="title" data-i="'+i+'" value="'+esc(a.title||'')+'" placeholder="무엇" aria-label="일정 이름"><input type="text" data-tw="note" data-i="'+i+'" value="'+esc(a.note||'')+'" placeholder="설명" aria-label="설명">'+del+'</div>';
    }).join('')+'<p class="hint">시작 시각과 이름을 적은 줄만 저장돼요. "지우기"를 누른 뒤 "저장"을 눌러야 지워져요.</p>';
  }else h+='<label for="tw-add">이 날만 더할 것 (쉼표로 여러 개)</label><input type="text" id="tw-add" autocomplete="off" value="'+esc(b.add.join(', '))+'">';
  return h+'<p class="err" id="tw-err" role="alert"></p></div><div class="row-btns end"><button type="button" class="btn tw-go" data-act="ed-open" data-kid="'+m.kid+'" data-w="'+date.getDay()+'" id="ed-open">매주 '+DOW[date.getDay()]+'요일 내용 고치기</button><button type="button" class="btn" data-act="modal-close" id="modal-close">닫기</button><button type="button" class="btn btn-primary" data-act="tweak-save" id="tweak-save">저장</button></div>';
}
function pinModal(){
  var h='<div class="sheet-head"><h2 id="modal-title">부모 확인</h2></div>';
  if(lockType()==='pattern')return h+'<p class="hint" style="margin:0 0 .4rem">패턴을 그려 주세요.</p>'+patHTML('pat-unlock')+'<p class="err" id="pat-err" role="alert"></p>'
    +'<div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">취소</button></div>';
  return h+'<form class="form" id="pin-form">'
    +'<label for="pin-input">PIN 네 자리</label><input type="password" id="pin-input" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off">'
    +'<p class="err" id="pin-err" role="alert"></p>'+(state.real?'':'<p class="hint">예시 화면의 PIN은 0000이에요.</p>')
    +'<div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">취소</button><button type="submit" class="btn btn-primary" id="pin-ok">확인</button></div></form>';
}
function patSetModal(){
  return '<div class="sheet-head"><h2 id="modal-title">패턴 정하기</h2></div><p class="hint" id="pat-step" style="margin:0 0 .4rem">새 패턴을 그려 주세요. 점을 4개 이상 이어요.</p>'+patHTML('pat-new')
    +'<p class="err" id="pat-err" role="alert"></p><div class="row-btns end"><button type="button" class="btn" data-act="modal-close" id="modal-close">취소</button></div>';
}
function openModal(m){
  state.modal=m;state.draft=null;
  if(m.type==='tweak')m.buf=clone(tweakOf(m.kid,fromYmd(m.day),m.kind));
  $('#modal-box').innerHTML=m.type==='setup'?setupModal(m):m.type==='pin'?pinModal():(m.type==='pat-set'?patSetModal():(m.type==='tweak'?tweakModal(m):(m.type==='ed-ask'?edAskModal():(m.type==='timer'?timerModal():(m.type==='album'?albumModal(m.kid):(m.type==='stickers'?stickerModal(m.kid):(m.type==='growth'?growthModal(m):noteModal(m.kid))))))));
  $('#modal-box').setAttribute('data-kid',m.kid||'both');$('#modal').setAttribute('data-type',m.type);
  $('#modal').hidden=false;if(m.type==='growth')gWheels();
  var f=$('#paste-text')||$('#modal-box input, #modal-box textarea, #modal-box button');if(f)f.focus();
}
function closeModal(){
  var m=state.modal;state.modal=null;state.draft=null;$('#modal').hidden=true;$('#modal-box').innerHTML='';
  if(state.dirty)renderAll();
  var back=m&&(m.type==='pin'?$('#lock-btn'):(m.type==='pat-set'?document.getElementById('pat-set'):(m.type==='timer'?document.getElementById('timer-open'):(m.type==='album'?document.getElementById('album-'+m.kid):(m.type==='stickers'?document.getElementById('sticker-log-'+m.kid):(m.type==='growth'?document.getElementById('grow-'+m.kid):document.getElementById('note-btn-'+m.kid)))))));if(back)back.focus();
}
function renderDraft(){
  var text=$('#paste-text').value,sel=$('#paste-date');
  if(!text.trim()){state.draft=null;$('#paste-preview').innerHTML='';$('#paste-check').hidden=true;$('#paste-save').disabled=true;return;}
  var res=parseNotice(text,fromYmd(sel.value));
  if(res.date&&sel.querySelector('option[value="'+res.date+'"]')&&sel.value!==res.date)sel.value=res.date;
  state.draft={date:sel.value,items:res.items};
  drawDraft();
}
function drawDraft(){
  var opts=[['todo','할 일'],['supply','준비물'],['note','알아둘 것'],['info','안내만']];
  $('#paste-preview').innerHTML=state.draft.items.map(function(it,i){
    var when='';
    if(it.kind==='todo'&&it.due)when=DOW[fromYmd(it.due).getDay()]+'요일까지';
    /* 줄마다 글을 바로 고치고, 알아둘 것·준비물은 날짜도 바꾸고, 필요 없는 줄은 지울 수 있어요 */
    var dated=(it.kind==='note'||it.kind==='supply')&&it.date;
    return '<li><span class="pv-main"><input type="text" class="pv-text" id="paste-text-'+i+'" data-pi="'+i+'" value="'+esc(it.text)+'" aria-label="'+(i+1)+'번 줄 내용">'
      +(dated?'<span class="pv-when"><input type="date" class="pv-date" data-di="'+i+'" value="'+it.date+'" aria-label="'+(i+1)+'번 줄 날짜"> '+DOW[fromYmd(it.date).getDay()]+'요일</span>':(when?'<span class="pv-when">'+when+'</span>':''))+'</span>'
      +'<select id="paste-kind-'+i+'" data-i="'+i+'" aria-label="'+(i+1)+'번 줄 종류">'+opts.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===it.kind?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>'
      +'<button type="button" class="pv-del" data-act="draft-del" data-i="'+i+'" aria-label="'+(i+1)+'번 줄 지우기">✕</button></li>';
  }).join('');
  $('#paste-check').hidden=!state.draft.items.length;
  $('#paste-save').disabled=!state.draft.items.length;
}

/* ---------- 동작 ---------- */
var lockTimer;
function armLock(){
  clearTimeout(lockTimer);
  if(state.mode!=='parent')return;
  store.set('fb.unlocked',Date.now());
  var m=lockMin();
  if(m>0)lockTimer=setTimeout(function(){setMode(baseMode());toast(m+'분 동안 쓰지 않아 잠갔어요.');},m*60000);
}
function setMode(mode){
  state.mode=mode;state.editInfo=null;state.editCard=null;state.delArm=null;
  if(mode!=='parent'){store.del('fb.unlocked');if(state.view==='info')state.view='home';}
  renderAll();armLock();
}
/* 부모 확인: PIN이나 패턴 */
function lockType(){var l=fam().lock;return l&&l.type==='pattern'&&l.hash?'pattern':'pin';}
function secretOK(v){return lockType()==='pattern'?pinHash('pt:'+v)===fam().lock.hash:pinHash(v)===fam().pin;}
function unlocked(){
  var go=state.modal&&state.modal.go;
  state.modal=null;$('#modal').hidden=true;
  if(go==='info')enterInfo();
  setMode('parent');
  var f=go==='info'?$('#parent-btn'):$('#lock-btn');if(f)f.focus();
}
function patHTML(id){
  var dots='';
  for(var i=0;i<9;i++)dots+='<span class="pat-dot" data-i="'+i+'"></span>';
  return '<div class="pat" id="'+id+'" role="application" aria-label="패턴을 그리는 칸. 점을 4개 이상 이어 주세요"><svg class="pat-lines" viewBox="0 0 300 300" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" points=""></polyline></svg>'+dots+'</div>';
}
var PAT=null;
function patPoint(pad,e){
  var r=pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*3,y=(e.clientY-r.top)/r.height*3,cx=Math.floor(x),cy=Math.floor(y);
  if(cx<0||cx>2||cy<0||cy>2)return -1;
  return Math.abs(x-cx-.5)<.34&&Math.abs(y-cy-.5)<.34?cy*3+cx:-1;
}
function patDraw(){
  if(!PAT)return;
  PAT.pad.querySelectorAll('.pat-dot').forEach(function(d){d.classList.toggle('on',PAT.seq.indexOf(+d.getAttribute('data-i'))>=0);});
  PAT.pad.querySelector('polyline').setAttribute('points',PAT.seq.map(function(i){return (i%3*100+50)+','+(Math.floor(i/3)*100+50);}).join(' '));
}
function patAdd(e){
  var i=patPoint(PAT.pad,e);
  if(i>=0&&PAT.seq.indexOf(i)<0){PAT.seq.push(i);patDraw();}
}
function patDone(){
  if(!PAT)return;
  var pad=PAT.pad,seq=PAT.seq.join('');PAT=null;
  var err=document.getElementById('pat-err');
  function clear(){pad.querySelectorAll('.pat-dot').forEach(function(d){d.classList.remove('on');});pad.querySelector('polyline').setAttribute('points','');}
  if(seq.length<4){clear();if(err)err.textContent='점을 4개 이상 이어 주세요.';return;}
  if(pad.id==='pat-unlock'){
    if(secretOK(seq))unlocked();else{clear();err.textContent='패턴이 맞지 않아요. 다시 그려 주세요.';}
  }else if(pad.id==='pat-new'){
    if(!state.modal.first){state.modal.first=seq;clear();$('#pat-step').textContent='확인을 위해 같은 패턴을 한 번 더 그려 주세요.';err.textContent='';}
    else if(state.modal.first!==seq){state.modal.first=null;clear();$('#pat-step').textContent='새 패턴을 그려 주세요. 점을 4개 이상 이어요.';err.textContent='두 번 그린 패턴이 달라요. 처음부터 다시 그려 주세요.';}
    else{commit('family',{type:'pattern',hash:pinHash('pt:'+seq)});closeModal();renderAll();toast('이제 패턴으로 잠금을 풀어요.');}
  }
}
document.addEventListener('pointerdown',function(e){
  var pad=e.target.closest&&e.target.closest('.pat');
  if(!pad)return;
  e.preventDefault();
  PAT={pad:pad,seq:[]};patAdd(e);
});
document.addEventListener('pointermove',function(e){if(PAT){e.preventDefault();patAdd(e);}});
document.addEventListener('pointerup',function(){patDone();});
document.addEventListener('pointercancel',function(){patDone();});
function infoById(id){return (fam().info||[]).filter(function(c){return c.id===id;})[0];}
function connError(err){
  if(err&&err.readonly)return '이 접근 키로는 저장소에 쓸 수 없어요. 내용 읽기와 쓰기 권한을 준 키인지 확인해 주세요.';
  if(err&&err.auth)return '접근 키가 맞지 않거나 기한이 지났어요.';
  if(err&&err.denied)return '이 접근 키에 이 저장소를 읽고 쓰는 권한이 없어요. 내용(Contents) 권한을 읽기와 쓰기로 준 키인지 확인해 주세요.';
  if(err&&err.status===404)return '저장소를 찾지 못했어요. 이름을 다시 확인하고, 접근 키가 이 저장소를 쓸 수 있게 만든 것인지 확인해 주세요.';
  return '연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
}

document.addEventListener('click',function(e){
  if(FULL&&!e.target.closest('select,textarea,input:not([type="checkbox"])'))goFull();
  if(e.target===$('#modal')){closeModal();return;}
  var b=e.target.closest('[data-act]');if(!b)return;
  var act=b.getAttribute('data-act'),kid=b.getAttribute('data-kid'),d=today();
  armLock();
  if(act==='who'){
    var w=b.getAttribute('data-who');
    if(state.mode!=='kid')state.pkid=w;else{state.kid=w;store.set('fb.kid',w);}
    state.open={};renderAll(true);
  }else if(act==='tab'){
    var tv=b.getAttribute('data-view');
    if(tv==='yday'){state.view='day';state.dayDate=ymd(addDays(d,-1));}else{state.view=tv;if(tv==='week')state.weekOff=0;}
    state.editInfo=null;state.editCard=null;renderAll(true);
  }else if(act==='week-move'){
    var ws=+b.getAttribute('data-step');state.weekOff=ws===0?0:state.weekOff+ws;renderAll(true);
  }else if(act==='open-day'){
    state.view='day';state.dayDate=b.getAttribute('data-day');renderAll();var dt=document.getElementById('day-back');if(dt)dt.focus();
  }else if(act==='day-move'){
    state.dayDate=ymd(addDays(fromYmd(state.dayDate),+b.getAttribute('data-step')));renderAll(true);
  }else if(act==='day-back'){
    state.view='week';renderAll();
  }else if(act==='tprep'){
    state.tprep=state.tprep||{};state.tprep[kid]=!state.tprep[kid];renderAll(true);var tb=document.getElementById('tprep-'+kid);if(tb)tb.focus();
  }else if(act==='ynote'){
    state.ynote[kid]=!state.ynote[kid];renderAll(true);
  }
  else if(act==='lock'){if(state.mode==='parent')setMode(baseMode());else openModal({type:'pin'});}
  else if(act==='settings'){
    if(state.view==='info'){leaveInfo();renderAll();}
    else if(state.mode==='parent'){enterInfo();renderAll();window.scrollTo(0,0);}
    else openModal({type:'pin',go:'info'});
  }
  else if(act==='set-tab'){
    state.setTab=b.getAttribute('data-tab');renderAll(true);
    var sb=document.getElementById('set-tab-'+state.setTab);if(sb){try{sb.focus({preventScroll:true});}catch(e){sb.focus();}}
  }
  else if(act==='info-tab'){
    state.infoTab=b.getAttribute('data-tab');renderAll();window.scrollTo(0,0);
    var tb2=document.getElementById('info-tab-'+state.infoTab);if(tb2)tb2.focus();
  }
  else if(act==='pat-set'){openModal({type:'pat-set'});}
  else if(act==='modal-close')closeModal();
  else if(act==='note')openModal({type:'note',kid:kid,day:b.getAttribute('data-day')||null});
  else if(act==='note-hide'){
    var nk=b.getAttribute('data-kid'),nd=b.getAttribute('data-day'),tw0=tweakOf(nk,fromYmd(nd),'note');
    commit('family',{type:'tweak',kid:nk,day:nd,kind:'note',skip:tw0.skip.concat([b.getAttribute('data-text')]),add:[]});
    renderAll(true);toast('이 날 화면에서 숨겼어요. 그 날 일정의 "내용수정"에서 다시 보이게 할 수 있어요.');
  }
  else if(act==='note-show'){
    var sk=b.getAttribute('data-kid'),sd=b.getAttribute('data-day'),tw1=tweakOf(sk,fromYmd(sd),'note'),txt=b.getAttribute('data-text');
    commit('family',{type:'tweak',kid:sk,day:sd,kind:'note',skip:tw1.skip.filter(function(x){return x!==txt;}),add:[]});
    closeModal();renderAll(true);toast('다시 보이게 했어요.');
  }
  else if(act==='setup-n'){state.modal.n=+b.getAttribute('data-n');state.modal.step=2;openModal(state.modal);}
  else if(act==='setup-back'){state.modal.step=1;openModal(state.modal);}
  else if(act==='setup-ai'||act==='setup-manual'){closeModal();enterInfo(act==='setup-ai'?'plan':'info');renderAll();if(act==='setup-ai'){var a0=document.getElementById('ai-card');if(a0)a0.scrollIntoView({block:'start'});else window.scrollTo(0,0);toast('"AI에게 줄 안내문 복사"부터 눌러 주세요.');}else window.scrollTo(0,0);}
  else if(act==='go-ai'){var a1=document.getElementById('ai-card');if(a1)a1.scrollIntoView({block:'start',behavior:'smooth'});}
  else if(act==='ai-copy'){var pt=aiPrompt();(navigator.clipboard?navigator.clipboard.writeText(pt):Promise.reject()).then(function(){toast('안내문을 복사했어요. AI 새 대화에 붙여넣어 주세요.');},function(){state.aiText=pt;renderAll(true);toast('복사가 안 돼서 아래 칸에 넣었어요. 직접 복사해 주세요.');});}
  else if(act==='ai-preview'){state.aiText=$('#ai-paste').value;state.aiRes=state.aiText.trim()?parseImport(state.aiText):null;state.delArm=null;renderAll(true);var ac=document.getElementById('ai-card');if(ac)ac.scrollIntoView({block:'start'});}
  else if(act==='ai-apply'){
    if(state.delArm!=='ai'){state.delArm='ai';renderAll(true);return;}
    state.delArm=null;applyImport(state.aiRes);state.aiRes=null;state.aiText='';state.ed=null;renderAll(true);toast('넣었어요. 요일별 일정에서 틀린 곳이 없는지 확인해 주세요.');
  }
  else if(act==='ai-undo'){
    if(state.delArm!=='ai-undo'){state.delArm='ai-undo';renderAll(true);return;}
    state.delArm=null;var un=store.get('fb.importUndo',null);
    if(un){var keep=un.snap.kids.map(function(k){return k.id;});kids().filter(function(k){return keep.indexOf(k.id)<0;}).forEach(function(k){delKid(k.id);});
      commit('family',{type:'family-set',fields:un.snap});store.del('fb.importUndo');}
    state.ed=null;renderAll(true);toast('적용하기 전으로 되돌렸어요.');
  }
  else if(act==='kid-del'){
    var dk=b.getAttribute('data-kid');
    if(state.delArm!=='kid:'+dk){state.delArm='kid:'+dk;renderAll(true);return;}
    state.delArm=null;var dn=kidOf(dk).name;delKid(dk);renderAll(true);toast(dn+'을(를) 지웠어요.');
  }
  else if(act==='tweak')openModal({type:'tweak',kid:kid,day:b.getAttribute('data-day'),kind:b.getAttribute('data-kind')});
  else if(act==='tweak-save'){
    var tm=state.modal,adds=[];
    if(tm.kind==='day'){
      var rowsMap={};
      document.querySelectorAll('#modal-box [data-tw]').forEach(function(x){var i=x.getAttribute('data-i');rowsMap[i]=rowsMap[i]||{};rowsMap[i][x.getAttribute('data-tw')]=x.value.trim();});
      Object.keys(rowsMap).forEach(function(i){var r=rowsMap[i];if(r.t&&r.title){var a={t:r.t,title:r.title};if(r.end&&r.end>r.t)a.end=r.end;if(r.note)a.note=r.note;adds.push(a);}});
    }else adds=$('#tw-add').value.split(/[,、]/).map(function(x){return x.trim();}).filter(Boolean);
    commit('family',{type:'tweak',kid:tm.kid,day:tm.day,kind:tm.kind,skip:tm.buf.skip.slice(),add:adds});
    closeModal();renderAll();toast(fmtMD(fromYmd(tm.day))+' 하루만 바꿨어요.');
  }
  else if(act==='tw-del'&&state.modal&&state.modal.type==='tweak'){
    var dm=state.modal,rows={};
    document.querySelectorAll('#modal-box [data-tw]').forEach(function(x){var i=x.getAttribute('data-i');rows[i]=rows[i]||{};rows[i][x.getAttribute('data-tw')]=x.value.trim();});
    var keep=[],di=+b.getAttribute('data-i');
    Object.keys(rows).sort(function(p,q){return p-q;}).forEach(function(i){var r=rows[i];if(+i===di)return;if(r.t||r.title){var a={t:r.t||'',title:r.title||''};if(r.end)a.end=r.end;if(r.note)a.note=r.note;keep.push(a);}});
    dm.buf.add=keep;$('#modal-box').innerHTML=tweakModal(dm);
    var fb=$('#modal-box [data-tw="title"]');if(fb)fb.focus();
  }
  else if(act==='tw-all'){
    var tb=state.modal.buf,all=[];
    document.querySelectorAll('#modal-box [data-skip]').forEach(function(x){all.push(x.getAttribute('data-skip'));});
    var on=tb.skip.length<all.length;
    tb.skip=on?all:[];
    document.querySelectorAll('#modal-box [data-skip]').forEach(function(x){x.checked=on;});
    b.textContent=on?'모두 풀기':'모두 빼기';
  }
  else if(act==='ed-open'){
    state.ed={kid:kid,w:+b.getAttribute('data-w')};edLoad();closeModal();enterInfo('plan');renderAll();
    var bt=$('#base-title');if(bt)bt.scrollIntoView({block:'start'});
  }
  else if(act==='ed-reset'){edLoad(edOf(edPx(b)));renderAll();}
  else if(act==='cm-go'){var cc=document.getElementById('cm-card');if(cc)cc.scrollIntoView({block:'start',behavior:'smooth'});}
  else if(act==='cm-add'){state.cm.dirty=true;state.cm.items.push({t:'',end:'',title:'',note:'',move:false,kids:kids().map(function(k){return k.id;}),days:[1,2,3,4,5]});renderAll();var cn=document.querySelector('[data-cm="t"][data-i="'+(state.cm.items.length-1)+'"]');if(cn)cn.focus();}
  else if(act==='cm-del'){state.cm.dirty=true;state.cm.items.splice(+b.getAttribute('data-i'),1);renderAll();}
  else if(act==='cm-kid'||act==='cm-day'){
    var ci=state.cm.items[+b.getAttribute('data-i')],arr=act==='cm-kid'?ci.kids:ci.days,v=act==='cm-kid'?b.getAttribute('data-kid'):+b.getAttribute('data-w'),at=arr.indexOf(v);
    if(at>=0)arr.splice(at,1);else arr.push(v);state.cm.dirty=true;renderAll();
    var again=document.querySelector('[data-act="'+act+'"][data-i="'+b.getAttribute('data-i')+'"]['+(act==='cm-kid'?'data-kid="'+v+'"':'data-w="'+v+'"')+']');if(again)again.focus();
  }
  else if(act==='cm-weekdays'||act==='cm-alldays'){state.cm.items[+b.getAttribute('data-i')].days=act==='cm-weekdays'?[1,2,3,4,5]:[1,2,3,4,5,6,0];state.cm.dirty=true;renderAll();}
  else if(act==='cm-reset'){cmLoad();renderAll();}
  else if(act==='cm-save'){cmSave();}
  else if(act==='timer-open'){openModal({type:'timer'});}
  else if(act==='tm-preset'){tmStart(+b.getAttribute('data-min')*60000);}
  else if(act==='tm-start'){
    var tmm=parseInt($('#tm-min').value,10)||0,tss=parseInt($('#tm-sec').value,10)||0,tot=tmm*60+tss;
    if(tmm<0||tss<0||tot<1||tot>86400){$('#tm-err').textContent='1초부터 24시간까지 정할 수 있어요.';return;}
    tmStart(tot*1000);
  }
  else if(act==='tm-pause'){
    if(TIMER&&!TIMER.done){
      if(TIMER.paused){TIMER.end=Date.now()+TIMER.left;TIMER.paused=false;tmAudio();}
      else{TIMER.left=tmLeft();TIMER.paused=true;tmWakeOff();}
      tmSave();tmRun();tmShow();
    }
  }
  else if(act==='tm-add'){if(TIMER&&!TIMER.done){if(TIMER.paused)TIMER.left+=60000;else TIMER.end+=60000;TIMER.total+=60000;tmSave();tmShow();}}
  else if(act==='tm-stop'){tmStop();tmShow();}
  else if(act==='tm-ok'){tmStop();closeModal();renderAll();}
  else if(act==='tm-again'){var again2=TIMER?TIMER.total:600000;tmStart(again2);}
  else if(act==='map-open'){openLink(mapLink(b.getAttribute('data-q')));}
  else if(act==='addr-find'){addrFind();}
  else if(act==='app-open'){var al=links()[+b.getAttribute('data-i')],au=al?linkUrl(al):'';if(au)openLink(au);else toast('여는 주소가 올바르지 않아요.');}
  else if(act==='lk-add'){var ak=b.getAttribute('data-app');state.lk.items.push(ak?{app:ak}:{name:'',url:''});state.lk.dirty=true;renderAll();if(!ak){var ni=document.querySelector('[data-lk="name"][data-i="'+(state.lk.items.length-1)+'"]');if(ni)ni.focus();}}
  else if(act==='lk-del'){state.lk.items.splice(+b.getAttribute('data-i'),1);state.lk.dirty=true;renderAll();}
  else if(act==='lk-reset'){lkLoad();renderAll();}
  else if(act==='lk-test'){var tu=linkUrl(state.lk.items[+b.getAttribute('data-i')]);if(tu)openLink(tu);else $('#lk-err').textContent='주소는 https:// 처럼 "://"가 들어간 모양으로 적어 주세요.';}
  else if(act==='lk-save'){
    var bad2='',out=[];
    state.lk.items.forEach(function(l){
      var o={};
      if(l.app&&APPS[l.app])o.app=l.app;
      else{
        var nm=String(l.name||'').trim(),lu=safeLink(l.url);
        if(!nm&&!String(l.url||'').trim())return;
        if(!nm){bad2='바로가기 이름을 적어 주세요.';return;}
        if(!lu){bad2='주소는 https:// 처럼 "://"가 들어간 모양으로 적어 주세요: '+nm;return;}
        o.name=nm;o.url=lu;
      }
      if(l.kid&&kids().some(function(k){return k.id===l.kid;}))o.kid=l.kid;
      out.push(o);
    });
    if(bad2){$('#lk-err').textContent=bad2;return;}
    commit('family',{type:'links',list:out});lkLoad();renderAll();toast('바로가기를 저장했어요.');
  }
  else if(act==='ed-add'){var ea=edOf(edPx(b));ea.dirty=true;ea.items.push({t:'',end:'',title:'',note:'',move:false,kind:'etc',orig:null});renderAll();var nr=document.querySelector('[data-ed="t"][data-px="'+edPx(b)+'"][data-i="'+(ea.items.length-1)+'"]');if(nr)nr.focus();}
  else if(act==='ed-del'){var ed0=edOf(edPx(b));ed0.dirty=true;ed0.items.splice(+b.getAttribute('data-i'),1);renderAll();}
  else if(act==='ed-save'){edSave(edPx(b));}
  else if(act==='ed-kid'||act==='ed-w'){
    var nk=act==='ed-kid'?kid:state.ed.kid,nw=act==='ed-w'?+b.getAttribute('data-w'):state.ed.w;
    if(nk===state.ed.kid&&nw===state.ed.w)return;
    if(edDirty())openModal({type:'ed-ask',to:{kid:nk,w:nw}});
    else{edGo(nk,nw);var nb2=document.getElementById(act==='ed-kid'?'ed-kid-'+nk:'ed-w-'+nw);if(nb2)nb2.focus();}
  }
  else if(act==='ed-ask-drop'){var to1=state.modal.to;closeModal();edGo(to1.kid,to1.w);}
  else if(act==='ed-ask-save'){var to2=state.modal.to;closeModal();var okA=!state.ed.dirty||edSave(''),okB=!(edBoth()&&state.ed2&&state.ed2.dirty)||edSave('2');if(okA&&okB)edGo(to2.kid,to2.w);}
  else if(act==='note-edit'){state.modal.edit=true;$('#modal-box').innerHTML=noteModal(state.modal.kid);renderDraft();$('#paste-text').focus();}
  else if(act==='acc'){
    var sec=b.getAttribute('data-sec');state.closed=state.closed||{};
    state.closed[kid+'|'+sec]=secOpen(kid,sec);
    renderAll();var again=document.getElementById('acc-'+sec+'-'+kid);if(again)again.focus();
  }
  else if(act==='wx-open'){var url=wxLink();if(url)openLink(url);}
  else if(act==='date-open'){var du=dateLink();if(du)openLink(du);}
  else if(act==='detail'){state.pkid=kid;renderAll();var again=document.getElementById('who-'+kid);if(again)again.focus();}
  else if(act==='pet-pick'){
    if(readOnly())return;
    var pr=rw(kid);if(!needPick(pr))return;
    commit('state',{type:'pet-new',v2:1,kid:kid,month:curMonth(),pet:b.getAttribute('data-pet'),prev:pr.pet});
    state.happy=kid;renderAll();toast(PET_NAME[b.getAttribute('data-pet')]+' 알을 받았어요.');setTimeout(function(){state.happy=null;},800);
  }
  else if(act==='album'){openModal({type:'album',kid:kid});}
  else if(act==='sticker-log'){openModal({type:'stickers',kid:kid});}
  else if(act==='growth'){openModal({type:'growth',kid:kid});}
  else if(act==='draft-del'&&state.draft){var di=+b.getAttribute('data-i');state.draft.items.splice(di,1);drawDraft();var nx=document.getElementById('paste-text-'+Math.min(di,state.draft.items.length-1));if(nx)nx.focus();else{var pt=$('#paste-text');if(pt)pt.focus();}}
  else if(act==='g-open'&&state.modal){
    var gp=b.getAttribute('data-p'),gf=document.querySelector('#modal-box .gform');
    if(!gf)return;
    var was=gf.getAttribute('data-open'),nx=b.tagName==='INPUT'?gp:(was===gp?'':gp);
    if(b.tagName==='INPUT'&&b.readOnly&&was===gp){b.readOnly=false;b.blur();b.focus();b.select();return;}
    if(b.tagName==='INPUT'&&b.readOnly)b.blur();
    state.modal.open=nx;gf.setAttribute('data-open',nx);
    if(nx==='h'||nx==='w')gSet(nx,state.modal[nx],true);
  }
  else if(act==='g-cal'&&state.modal){var gc=state.modal.cal.split('-'),gx=new Date(+gc[0],+gc[1]-1+(+b.getAttribute('data-step')),1);state.modal.cal=ymd(gx).slice(0,7);document.getElementById('g-cal').innerHTML=gCal(state.modal);}
  else if(act==='g-day'&&state.modal){
    var gm=state.modal;gm.day=b.getAttribute('data-day');$('#g-day').value=dotDay(gm.day);document.getElementById('g-cal').innerHTML=gCal(gm);
    if($('#app').getAttribute('data-form')==='phone'){gm.open='';document.querySelector('#modal-box .gform').setAttribute('data-open','');}
    $('#g-save').textContent=growData(gm.kid)[gm.day]?'이 날짜 기록 바꾸기':'저장';
  }
  else if(act==='g-wv'&&state.modal){var wk=b.getAttribute('data-w');gSet(wk,GW[wk].min+(+b.getAttribute('data-i'))/10,true);var wi=document.getElementById('g-'+wk);if(wi)wi.value=n1(state.modal[wk]);}
  else if(act==='g-edit'&&state.modal){var ge=growData(state.modal.kid)[b.getAttribute('data-day')];if(!ge)return;var gd=state.modal;gd.day=b.getAttribute('data-day');gd.cal=gd.day.slice(0,7);gd.h=ge.h;gd.w=ge.w;gd.arm=null;gRedraw();$('#modal-box').scrollTop=0;}
  else if(act==='g-del'&&state.modal){
    var gdel=b.getAttribute('data-day'),gs=state.modal;
    if(gs.arm!==gdel){gs.arm=gdel;gRedraw();return;}
    gs.arm=null;commit('state',{type:'growth',kid:gs.kid,day:gdel,del:1});state.dirty=true;gRedraw();toast(dotDay(gdel)+' 기록을 지웠어요.');
  }
  else if(act==='g-save'&&state.modal){
    var sm=state.modal,sd=parseDay($('#g-day').value),sh=parseFloat($('#g-h').value),sw=parseFloat($('#g-w').value),er=$('#g-err');
    if(!sd){er.textContent='날짜를 2026.12.05. 처럼 적어 주세요. 오늘 이후 날짜는 넣을 수 없어요.';return;}
    if(!(sh>=GW.h.min&&sh<=GW.h.max)){er.textContent='키는 '+GW.h.min+'~'+GW.h.max+'cm 사이로 적어 주세요.';return;}
    if(!(sw>=GW.w.min&&sw<=GW.w.max)){er.textContent='몸무게는 '+GW.w.min+'~'+GW.w.max+'kg 사이로 적어 주세요.';return;}
    sm.day=sd;sm.cal=sd.slice(0,7);sm.h=Math.round(sh*10)/10;sm.w=Math.round(sw*10)/10;sm.open='';sm.arm=null;
    commit('state',{type:'growth',kid:sm.kid,day:sd,h:sm.h,w:sm.w});state.dirty=true;gRedraw();toast(dotDay(sd)+' 기록을 저장했어요.');
  }

  else if(act==='care'){
    var q=dayReward(kid),c=b.getAttribute('data-care');
    if(!(c==='water'?q.canWater:q.canFood))return;
    commit('state',{type:'care',kid:kid,day:q.day,care:c});
    state.happy=kid;renderAll();
    var other=document.getElementById('care-'+(c==='food'?'water':'food')+'-'+kid);
    if(other&&!other.disabled)other.focus();
    setTimeout(function(){state.happy=null;},800);
  }else if(act==='confirm'){
    if(state.mode!=='parent')return;
    var on=b.getAttribute('data-on')==='1',cday=b.getAttribute('data-day');
    commit('state',{type:'confirm',kid:kid,day:cday,on:on});
    if(on&&cday===ymd(d))state.justDone=kid;
    renderAll(true);
    toast(on?kidOf(kid).name+'에게 칭찬 스티커를 찍었어요.':'확인을 취소했어요.');
  }else if(act==='day'){
    if(window.matchMedia('(min-width:600px)').matches)return;
    var day=b.closest('.day'),open=!day.hasAttribute('data-open');
    if(open)day.setAttribute('data-open','');else day.removeAttribute('data-open');
    state.open[b.getAttribute('data-key')]=open;b.setAttribute('aria-expanded',String(open));
  }else if(act==='cal-move'){
    var f=state.month||new Date(d.getFullYear(),d.getMonth(),1);
    state.month=new Date(f.getFullYear(),f.getMonth()+(+b.getAttribute('data-step')),1);
    /* 시작 날만 고른 상태면 다음 달로 넘어가도 기간 고르기를 이어 가요 */
    if(!(state.mode==='parent'&&state.rng&&state.rng.from&&!state.rng.to&&state.rng.from===state.selDay)){state.selDay=null;state.rng=null;}
    renderAll(true);
  }else if(act==='cal-today'){state.month=null;state.selDay=null;state.rng=null;renderAll(true);}
  else if(act==='rng-one'){state.rng=state.rngNow?{from:state.rngNow.from,to:''}:null;renderAll(true);}
  else if(act==='cal-day'){
    var day2=b.getAttribute('data-day'),f2=fromYmd(day2),rr=state.rngNow;
    if(state.mode==='parent'&&state.rng&&rr&&state.rng.from===rr.from&&!rr.to&&day2>rr.from){state.rng={from:rr.from,to:day2};}
    else{state.rng={from:day2,to:''};state.selDay=day2;}
    state.month=new Date(f2.getFullYear(),f2.getMonth(),1);renderAll(true);
  }else if(act==='year-move'){state.year=(state.year||d.getFullYear())+(+b.getAttribute('data-step'));renderAll(true);}
  else if(act==='year-month'){var p=b.getAttribute('data-month').split('-');state.month=new Date(+p[0],+p[1]-1,1);state.selDay=null;state.view='month';renderAll();$('#tab-month').focus();}
  else if(act==='info-edit'){state.editInfo=b.getAttribute('data-id');state.editCard=clone(infoById(state.editInfo));state.delArm=null;renderAll();$('#info-title').focus();}
  else if(act==='info-cancel'){state.editInfo=null;state.editCard=null;renderAll();}
  else if(act==='info-save'){
    var card={id:b.getAttribute('data-id'),title:$('#info-title').value.trim()||'이름 없음',kind:$('#info-kind').value,who:$('#info-who').value,lines:$('#info-lines').value};
    var ad=$('#info-addr').value.trim(),ur=$('#info-url').value.trim(),uo=webUrl(ur);
    if(ur&&!uo){$('#info-err').textContent='홈페이지 주소는 https://example.com 처럼 적어 주세요.';$('#info-url').focus();return;}
    if(ad)card.addr=ad;
    if(uo)card.url=uo;
    commit('family',{type:'info-save',card:card});
    state.editInfo=null;state.editCard=null;renderAll();toast('저장했어요.');
  }else if(act==='info-del'){
    var id=b.getAttribute('data-id');
    if(state.delArm!==id){state.delArm=id;b.textContent='정말 지우기';return;}
    if(infoById(id))commit('family',{type:'info-del',id:id});
    state.editInfo=null;state.editCard=null;state.delArm=null;renderAll();toast('지웠어요.');
  }else if(act==='info-add'){
    state.editCard={id:'i'+Date.now(),kind:'학원',who:'',title:'',lines:'선생님: \n연락처: \n시간: ',fresh:true};
    state.editInfo=state.editCard.id;renderAll();$('#info-title').focus();
  }else if(act==='paste-save'){
    if(!state.draft||!state.draft.items.length)return;
    var k2=state.modal.kid,when=state.draft.date;
    /* 꼭지형 줄·고친 줄은 날짜를 앞에 붙인 짧은 글로 남겨요(다시 고칠 때도 같은 날짜·종류로 읽혀요) */
    var sv=state.draft.items.filter(function(it){return String(it.text||'').trim();}).map(function(it){
      if(!(it.sec||it.edited||it.kindSet))return it;
      var o={kind:it.kind,text:it.text.trim(),date:it.date||null,due:it.due||null},md=o.date?'('+(+o.date.slice(5,7))+'/'+(+o.date.slice(8,10))+') ':'';
      o.raw=o.kind==='supply'?md+'준비물: '+o.text:(o.kind==='note'?md+o.text:o.text);
      return o;
    });
    if(!sv.length)return;
    commit('notices',{type:'notice',kid:k2,day:when,items:sv});
    closeModal();renderAll();toast(fmtFull(fromYmd(when))+' 알림장으로 저장했어요.');
  }else if(act==='cal-del'){
    commit('family',{type:'cal-del',id:b.getAttribute('data-id')});renderAll();toast('일정을 지웠어요.');
  }else if(act==='place-pick'){
    var pl=(state.places||[])[+b.getAttribute('data-i')];
    if(!pl)return;
    setPlace({name:pl.name,full:pl.full,lat:pl.lat,lon:pl.lon});toast(pl.name+'(으)로 정했어요.');
  }else if(act==='place-here'){
    var perr=$('#place-err'),label=$('#place-q').value.trim()||'우리 동네';
    if(!navigator.geolocation){perr.textContent='이 기기에서는 위치를 쓸 수 없어요. 이름으로 찾아 주세요.';return;}
    b.disabled=true;perr.textContent='위치를 확인하는 중이에요.';
    navigator.geolocation.getCurrentPosition(function(pos){
      var lat=+pos.coords.latitude.toFixed(2),lon=+pos.coords.longitude.toFixed(2),typed=$('#place-q').value.trim();
      /* 좌표가 어느 동네인지 이름을 알아 와서 같이 적어 둡니다. 못 알아 오면 적은 이름이나 "우리 동네"로 */
      getJSON('https://nominatim.openstreetmap.org/reverse?lat='+lat+'&lon='+lon+'&format=jsonv2&zoom=14&accept-language=ko').then(function(x){
        var parts=String(x&&x.display_name||'').split(',').map(function(t){return t.trim();}).filter(function(t){return t&&!/^[\d-]+$/.test(t)&&t!=='대한민국';}).reverse();
        return parts.length?{full:parts.join(' '),name:parts.slice(-2).join(' ')}:null;
      }).catch(function(){return null;}).then(function(found){
        setPlace({name:typed||(found?found.name:label),full:found?found.full:(typed||label),lat:lat,lon:lon});toast('지금 위치로 정했어요.');
      });
    },function(x){
      b.disabled=false;
      perr.textContent=x&&x.code===1?'위치 사용이 허용되지 않았어요. 브라우저에서 위치를 허용하거나 이름으로 찾아 주세요.':'위치를 알아내지 못했어요. 이름으로 찾아 주세요.';
    },{enableHighAccuracy:false,timeout:15000,maximumAge:600000});
  }else if(act==='place-clear'){
    if(state.delArm!=='place'){state.delArm='place';b.textContent='정말 지우기';return;}
    state.delArm=null;setPlace(null);toast('동네를 지웠어요.');
  }else if(act==='fb-connect'||act==='fb-move'){
    if(act==='fb-move'&&state.delArm!=='fbmove'){state.delArm='fbmove';renderAll(true);return;}
    state.delArm=null;var fe=$('#fb-err');if(fe)fe.textContent='연결하는 중이에요…';
    fbConnect(act==='fb-move').then(function(how){
      if(how==='redirect')return;
      renderAll(true);toast(how==='moved'?'지금 내용을 Firebase로 옮겼어요. 다른 기기는 "Firebase로 연결"을 눌러 주세요.':'Firebase로 연결했어요.');
    },function(err){
      var m=err&&err.empty?'Firebase에 아직 가족 내용이 없어요. 지금 쓰는 기기에서 먼저 "지금 내용을 Firebase로 옮기기"를 눌러 주세요.':(err&&err.denied?'이 구글 계정은 우리 가족 목록에 없어서 쓸 수 없어요.':fbWhy(err));
      var fe2=$('#fb-err');if(fe2)fe2.textContent=m;else toast(m);
      if(err&&err.denied&&window.firebase)firebase.auth().signOut();
    });
  }else if(act==='fb-off'){
    if(state.delArm!=='fb'){state.delArm='fb';renderAll(true);return;}
    state.delArm=null;fStop();if(window.firebase&&firebase.apps.length)firebase.auth().signOut();
    GH.cfg=null;store.set('fb.gh',null);OPS=[];store.set('fb.ops',[]);DB=demoDB();state.real=false;renderAll(true);toast('이 기기의 Firebase 연결을 끊었어요.');
  }else if(act==='g-start'||act==='g-again'){
    var gerr=$('#g-start-err');if(gerr)gerr.textContent='';
    b.disabled=true;
    gSignIn().then(function(){
      if(act==='g-again'){GH.status='ok';return syncNow();}
      return driveStart();
    }).then(function(how){
      state.delArm=null;state.joinCode='';renderAll();
      toast(act==='g-again'?'다시 연결했어요.':(how==='new'?'우리 집 파일을 만들었어요.':'연결했어요.'));if(how==='new'){if(state.mode!=='parent'){store.set('fb.unlocked',Date.now());setMode('parent');}openModal({type:'setup',step:1,n:2});}
    },function(x){b.disabled=false;var el2=$('#g-start-err');if(el2)el2.textContent=driveError(x);else toast(driveError(x));});
  }else if(act==='g-join'||act==='g-find'||act==='g-join-now'){
    var gerr2=$('#g-start-err');if(gerr2)gerr2.textContent='';
    var jc=act==='g-join'?($('#g-join').value||'').trim().replace(/^.*[#?&]join=/,'').replace(/[^\w-]/g,''):(act==='g-join-now'?state.joinCode:'');
    b.disabled=true;
    joinFlow(jc).then(function(){
      state.delArm=null;renderAll();toast('가족 파일에 연결했어요.');
    },function(x){b.disabled=false;var el4=$('#g-start-err');var m=driveError(x);if(el4)el4.textContent=m;toast(m);});
  }else if(act==='g-share'){
    navigator.share({title:'같이체크 가족 초대',text:'같이체크 가족 초대예요. 링크를 눌러 초대받은 구글 계정으로 로그인해 주세요.',url:inviteLink()}).catch(function(){});
  }else if(act==='g-qr'){
    state.showQR=!state.showQR;renderAll(true);if(state.showQR)drawQR();
  }else if(act==='g-move'){
    if(state.delArm!=='move'){state.delArm='move';b.textContent='정말 옮기기';return;}
    state.delArm=null;b.disabled=true;b.textContent='옮기는 중';
    gSignIn().then(driveMove).then(function(){renderAll();toast('구글 드라이브로 옮겼어요. 이제 아래 "가족 초대"로 가족 계정을 초대해 주세요.');},
      function(x){b.disabled=false;b.textContent='구글 드라이브로 옮기기';var el3=$('#g-start-err');var m=x&&x.pending?'아직 보내지 못한 변경이 있어요. 인터넷 연결을 확인하고 잠시 뒤 다시 눌러 주세요.':driveError(x);if(el3)el3.textContent=m;else toast(m);});
  }else if(act==='g-moved'){
    var mv=state.moved;if(!mv)return;b.disabled=true;
    gSignIn().then(function(){return driveJoin(mv.fileId);}).then(function(){state.moved=null;store.del('fb.ops');renderAll();toast('구글 드라이브로 연결했어요.');},
      function(x){b.disabled=false;toast(driveError(x));});
  }else if(act==='ver-check'){
    b.disabled=true;
    fetch('index.html?_='+Date.now(),{cache:'no-store'}).then(function(r){return r.text();}).then(function(t){
      var m=t.match(/app\.js\?v=(\d+)/);b.disabled=false;
      if(!m){toast('버전을 확인하지 못했어요.');return;}
      if(m[1]===APP_VER){toast('최신 버전이에요. (v.'+APP_V+')');return;}
      toast('새 버전을 받아요. 잠시 뒤 새로고침돼요.');
      (window.caches?caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x);}));}):Promise.resolve())
        .then(function(){return navigator.serviceWorker?navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister();});}):0;})
        .then(function(){setTimeout(function(){location.reload();},800);});
    },function(){b.disabled=false;toast('버전을 확인하지 못했어요. 인터넷 연결을 확인해 주세요.');});
  }else if(act==='g-perms'){
    state.perms=undefined;state.permsErr='';renderAll(true);
  }else if(act==='g-uninvite'){
    var pid=b.getAttribute('data-id');
    if(state.delArm!=='perm:'+pid){state.delArm='perm:'+pid;renderAll(true);return;}
    state.delArm=null;b.disabled=true;
    gFetch(G_API+'/'+GH.cfg.fileId+'/permissions/'+encodeURIComponent(pid)+'?supportsAllDrives=true',{method:'DELETE'})
      .then(function(){state.perms=undefined;state.permsErr='';toast('초대를 취소했어요.');renderAll(true);},function(){b.disabled=false;toast('초대를 취소하지 못했어요. 구글 연결을 확인해 주세요.');});
  }else if(act==='g-copy'){
    var link=inviteLink();
    (navigator.clipboard?navigator.clipboard.writeText(link):Promise.reject()).then(function(){toast('초대 링크를 복사했어요. 메신저나 메일에 붙여넣어 보내 주세요.');},function(){toast(link);});
  }else if(act==='gh-sync'){syncNow().then(function(){renderAll();toast(GH.status==='ok'?'새로 받았어요.':'받지 못했어요. 연결을 확인해 주세요.');});}
  else if(act==='gh-off'){
    if(state.delArm!=='gh'){state.delArm='gh';b.textContent='정말 끊기';return;}
    disconnect();state.delArm=null;renderAll();toast('이 기기의 연결을 끊었어요.');
  }
});

document.addEventListener('submit',function(e){
  var id=e.target.id;
  if(id==='pin-form'){
    e.preventDefault();
    if(secretOK($('#pin-input').value))unlocked();
    else{$('#pin-err').textContent='PIN이 맞지 않아요. 다시 넣어 주세요.';$('#pin-input').value='';$('#pin-input').focus();}
  }else if(id==='gh-form'){
    e.preventDefault();
    var repo=$('#gh-repo').value.trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/+$/,''),token=$('#gh-token').value.trim(),err=$('#gh-err'),btn=$('#gh-connect');
    if(!/^[\w.-]+\/[\w.-]+$/.test(repo)){err.textContent='저장소는 계정이름/저장소이름 꼴로 적어 주세요.';return;}
    if(!token){err.textContent='접근 키를 넣어 주세요.';return;}
    err.textContent='';btn.disabled=true;btn.textContent='연결하는 중';
    connect(repo,token).then(function(){state.delArm=null;renderAll();toast(state.noFamily?'연결했어요. 이제 가족 데이터 파일을 넣어 주세요.':'연결했어요.');},
      function(x){btn.disabled=false;btn.textContent='연결';err.textContent=connError(x);});
  }else if(id==='setup-names'){
    e.preventDefault();var lst=[];for(var si=0;si<state.modal.n;si++){var nm=$('#su-name-'+si).value.trim();if(!nm){$('#su-name-'+si).focus();return;}lst.push({name:nm,grade:$('#su-grade-'+si).value.trim()});}
    applySetup(lst);state.modal.step=3;openModal(state.modal);renderAll(true);
  }else if(id==='kid-add'){
    e.preventDefault();
    var kn=$('#kid-add-name').value.trim();if(!kn){$('#kid-add-name').focus();return;}
    var nk=addKid(kn,$('#kid-add-grade').value.trim());renderAll(true);toast(nk?kn+'을(를) 추가했어요. "일정" 탭에서 일정을 넣어 주세요.':'아이는 '+MAX_KIDS+'명까지 넣을 수 있어요.');
  }else if(id==='g-invite'){
    e.preventDefault();
    var em=$('#g-email').value.trim(),ge=$('#g-err'),gb=$('#g-invite-btn');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ge.textContent='구글 계정 이메일 주소를 적어 주세요.';return;}
    ge.textContent='';gb.disabled=true;
    var nr=($('#g-role-new')||{}).value||'parent';state.inviteRole=nr;
    driveInvite(em).then(function(){commit('family',{type:'member-role',key:em.toLowerCase(),role:nr});gb.disabled=false;$('#g-email').value='';state.invited=em;state.perms=undefined;state.permsErr='';renderAll();toast(em+' 계정을 초대했어요. 아래 초대 링크를 보내 주세요.');},function(x){gb.disabled=false;ge.textContent=x&&x.auth?'구글 연결이 끝났어요. 다시 연결하고 초대해 주세요.':'초대하지 못했어요. 주소를 확인하고 다시 눌러 주세요.';});
  }else if(id==='ev-form'){
    e.preventDefault();
    var title=$('#ev-title').value.trim(),from=$('#ev-from').value||e.target.getAttribute('data-day'),to=$('#ev-end').value,ev;
    if(!title){$('#ev-err').textContent='일정 이름을 적어 주세요.';return;}
    if(to&&to<from){$('#ev-err').textContent='끝나는 날이 시작하는 날보다 빨라요.';return;}
    var et=$('#ev-t').value,ete=$('#ev-tend').value;
    if(!et&&ete){$('#ev-err').textContent='시작 시각도 골라 주세요.';return;}
    if(et){
      /* 시간이 있는 일정은 그날 일정(오늘·내일, 주간)에 끼워 넣어요. 공통이면 모든 아이에게 */
      var who=$('#ev-who').value,ids=who?[who]:kids().map(function(k){return k.id;}),last=to&&to>from?to:from,n=0;
      if(ete&&ete<=et){$('#ev-err').textContent='끝나는 시각이 시작보다 늦어야 해요.';return;}
      if((fromYmd(last)-fromYmd(from))/864e5>61){$('#ev-err').textContent='시간이 있는 일정은 두 달까지만 한 번에 넣을 수 있어요.';return;}
      for(var dd=fromYmd(from);ymd(dd)<=last;dd=addDays(dd,1)){
        ids.forEach(function(k){var cur=tweakOf(k,dd,'day'),na={t:et,title:title};if(ete)na.end=ete;
          commit('family',{type:'tweak',kid:k,day:ymd(dd),kind:'day',skip:cur.skip.slice(),add:cur.add.concat([na])});n++;});
      }
      state.rng=null;renderAll();toast('"'+t12ap(et)+' '+title+'" 일정을 넣었어요.');return;
    }
    ev={id:'e'+Date.now(),d:from,t:title};
    if(to&&to>from)ev.end=to;
    if($('#ev-who').value)ev.who=$('#ev-who').value;
    commit('family',{type:'cal-add',ev:ev});state.rng=null;renderAll();toast('일정을 넣었어요.');
  }else if(id==='place-form'){
    e.preventDefault();
    var q=$('#place-q').value.trim(),pe=$('#place-err'),fb=$('#place-find');
    if(!q){pe.textContent='동네 이름을 적어 주세요.';return;}
    pe.textContent='찾는 중이에요.';fb.disabled=true;
    findPlace(q).then(function(list){
      fb.disabled=false;state.places=list;
      $('#place-list').innerHTML=placeList();
      pe.textContent=list.length?'':'찾지 못했어요. 구 이름만 적어서 다시 찾거나, 지금 이 기기 위치로 정해 주세요.';
    },function(){fb.disabled=false;pe.textContent='찾지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';});
  }else if(id==='pin-change'){
    e.preventDefault();
    var v=$('#pin-new').value;
    if(!/^\d{4}$/.test(v)){$('#pin-new-err').textContent='숫자 네 자리로 넣어 주세요.';return;}
    commit('family',{type:'pin',hash:pinHash(v)});renderAll();toast('이제 PIN으로 잠금을 풀어요.');
  }
});

document.addEventListener('change',function(e){
  if(e.target.id==='ev-from'){var ee=$('#ev-end');if(ee){ee.min=e.target.value;if(ee.value&&ee.value<e.target.value)ee.value='';}return;}
  var gid=e.target.id;
  if(state.modal&&state.modal.type==='growth'&&(gid==='g-h'||gid==='g-w')){state.modal.typing=null;var gv=parseFloat(e.target.value),gk=gid.slice(2);if(gv>=GW[gk].min&&gv<=GW[gk].max){gSet(gk,gv,true);e.target.value=n1(state.modal[gk]);$('#g-err').textContent='';}else $('#g-err').textContent=(gk==='h'?'키는 '+GW.h.min+'~'+GW.h.max+'cm':'몸무게는 '+GW.w.min+'~'+GW.w.max+'kg')+' 사이로 적어 주세요.';return;}
  if(state.modal&&state.modal.type==='growth'&&gid==='g-day'){var gday=parseDay(e.target.value);if(gday){var gm2=state.modal;gm2.day=gday;gm2.cal=gday.slice(0,7);e.target.value=dotDay(gday);document.getElementById('g-cal').innerHTML=gCal(gm2);$('#g-save').textContent=growData(gm2.kid)[gday]?'이 날짜 기록 바꾸기':'저장';$('#g-err').textContent='';}else $('#g-err').textContent='날짜를 2026.12.05. 처럼 적어 주세요. 오늘 이후 날짜는 넣을 수 없어요.';return;}
  if(e.target&&e.target.getAttribute&&e.target.getAttribute('data-mrole')!==null&&e.target.hasAttribute('data-mrole')){
    commit('family',{type:'member-role',key:e.target.getAttribute('data-mrole'),role:e.target.value});renderAll(true);toast('역할을 바꿨어요.');return;
  }
  var el=e.target;armLock();
  if(el.matches('input[type="checkbox"][data-key]')){
    var group=el.closest('.checks'),kid=group.getAttribute('data-kid');
    commit('state',{type:'check',key:el.getAttribute('data-key'),on:el.checked});
    renderAll(true);
  }else if(el.hasAttribute('data-skip')&&state.modal&&state.modal.buf){
    var sk=state.modal.buf.skip,kv=el.getAttribute('data-skip'),ix=sk.indexOf(kv);
    if(el.checked&&ix<0)sk.push(kv);else if(!el.checked&&ix>=0)sk.splice(ix,1);
  }else if(el.getAttribute('data-lk')==='kid'){
    state.lk.items[+el.getAttribute('data-i')].kid=el.value;state.lk.dirty=true;
  }else if(el.id==='ed-both'){
    if(edDirty()){el.checked=!el.checked;toast('고치던 내용을 먼저 저장하거나 수정 취소를 눌러 주세요.');return;}
    state.ed.both=el.checked;state.ed2=null;renderAll();var eb=$('#ed-both');if(eb)eb.focus();
  }else if(el.id==='ed-pair'){
    state.edPair=el.value;state.ed2=null;renderAll();
  }else if(el.getAttribute('data-cm')==='move'){
    state.cm.items[+el.getAttribute('data-i')].move=el.checked;state.cm.dirty=true;
  }else if(el.getAttribute('data-ed')==='kind'){
    var em=edOf(edPx(el)),ri=em.items[+el.getAttribute('data-i')];ri.kind=el.value;ri.move=el.value==='move';em.dirty=true;
  }else if(el.id==='date-link'){
    DATELINK=el.value;if(DATELINK)store.set('fb.datelink',DATELINK);else store.del('fb.datelink');renderAll(true);
  }else if(el.id==='map-link'){
    MAPLINK=el.value;store.set('fb.maplink',MAPLINK);
  }else if(el.id==='date-view'){
    DATEVIEW=el.value;store.set('fb.dateview',DATEVIEW);renderAll(true);
  }else if(el.id==='date-url'){
    var du2=el.value.trim();DATELINK=/^https?:\/\//.test(du2)?du2:'custom';store.set('fb.datelink',DATELINK);renderAll(true);
  }else if(el.id==='wx-link'){
    WXLINK=el.value;if(WXLINK)store.set('fb.wxlink',WXLINK);else store.del('fb.wxlink');renderAll(true);
  }else if(el.id==='wx-url'){
    var u=el.value.trim();WXLINK=/^https?:\/\//.test(u)?u:'custom';store.set('fb.wxlink',WXLINK);renderAll(true);
  }else if(el.id==='role-set'){
    ROLE=el.value;store.set('fb.role',ROLE);armLock();renderAll(true);toast({kid:'잠그면 아이 화면으로 열려요.',parent:'부모용으로 정했어요. 자물쇠 단추를 누를 때만 잠겨요.',home:'잠그면 보기 전용 화면으로 열려요.'}[ROLE]);
  }else if(el.id==='lock-set'){
    LOCK_SET=+el.value;store.set('fb.lock',LOCK_SET);armLock();renderAll(true);
  }else if(el.id==='full-toggle'){
    FULL=el.checked;
    if(FULL){store.set('fb.full',true);goFull();}
    else{store.del('fb.full');if(fullEl()){var out=document.exitFullscreen||document.webkitExitFullscreen;if(out)out.call(document);}}
    renderAll(true);
  }else if(el.id==='time-preview'){state.fakeMin=el.value===''?null:+el.value;renderAll();}
  else if(el.id==='paste-date'){if($('#paste-text').value.trim()){state.draft={date:el.value,items:parseNotice($('#paste-text').value,fromYmd(el.value)).items};drawDraft();}}
  else if(el.matches('input[data-di]')&&state.draft){
    var dit=state.draft.items[+el.getAttribute('data-di')];if(dit&&el.value){dit.date=el.value;drawDraft();}
  }else if(el.matches('select[data-i]')&&state.draft){
    var it=state.draft.items[+el.getAttribute('data-i')];
    it.kind=el.value;it.kindSet=1;
    if((it.kind==='supply'||it.kind==='note')&&!it.date)it.date=ymd(nextSchool(fromYmd(state.draft.date)));
    drawDraft();
    var again=document.getElementById(el.id);if(again)again.focus();
  }else if(el.hasAttribute('data-rw')){
    if(el.getAttribute('data-rw')==='pet')commit('state',{type:'pet-set',kid:el.getAttribute('data-kid'),pet:el.value});
    else commit('family',{type:'reward',kid:el.getAttribute('data-kid'),field:el.getAttribute('data-rw'),value:el.value});
    renderAll(true);
  }else if(el.hasAttribute('data-kidset')){
    if(el.getAttribute('data-kidset')==='name'){el.value=el.value.trim();if(!el.value){renderAll(true);return;}}
    commit('family',{type:'kid',id:el.getAttribute('data-kid'),field:el.getAttribute('data-kidset'),value:el.value});renderAll(true);
  }else if(el.id==='info-file'&&el.files&&el.files[0]){
    var reader=new FileReader(),cid=state.editInfo;
    reader.onload=function(){state.images[cid]=reader.result;toast('캡처를 붙였어요. 저장을 누르면 카드에 보여요.');};
    reader.readAsDataURL(el.files[0]);
  }else if(el.id==='gh-import'&&el.files&&el.files[0]){
    var rd=new FileReader(),err=$('#gh-err');
    rd.onload=function(){
      var obj;
      try{obj=JSON.parse(rd.result);}catch(x){err.textContent='파일을 읽지 못했어요. 받은 가족 데이터 파일이 맞는지 확인해 주세요.';return;}
      err.textContent='넣는 중이에요.';
      importData(obj).then(function(){renderAll();toast('가족 데이터를 넣었어요.');},function(x){err.textContent=x&&x.message==='shape'?'가족 데이터 파일이 아니에요. 받은 파일을 다시 골라 주세요.':connError(x);});
    };
    rd.readAsText(el.files[0]);
  }
});
document.addEventListener('input',function(e){
  if(e.target.matches&&e.target.matches('input[data-pi]')&&state.draft){var pit=state.draft.items[+e.target.getAttribute('data-pi')];if(pit){pit.text=e.target.value;pit.edited=1;}return;}
  if(state.modal&&state.modal.type==='growth'&&(e.target.id==='g-h'||e.target.id==='g-w')){state.modal.typing=e.target.id.slice(2);return;}
  var el=e.target,f=el.getAttribute&&el.getAttribute('data-ed'),lf=el.getAttribute&&el.getAttribute('data-lk');
  if(el.id==='paste-text')renderDraft();
  else if((lf==='name'||lf==='url')&&state.lk){state.lk.items[+el.getAttribute('data-i')][lf]=el.value;state.lk.dirty=true;}
  else if(f&&f!=='move'&&state.ed){var ei=edOf(edPx(el));ei.items[+el.getAttribute('data-i')][f]=el.value;ei.dirty=true;}
  else if(state.ed&&el.getAttribute&&el.getAttribute('data-edf')){var ef=edOf(edPx(el));ef[el.getAttribute('data-edf')]=el.value;ef.dirty=true;}
  else if(state.cm&&el.getAttribute&&el.getAttribute('data-cm')&&el.getAttribute('data-cm')!=='move'){state.cm.items[+el.getAttribute('data-i')][el.getAttribute('data-cm')]=el.value;state.cm.dirty=true;}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&state.modal)closeModal();});

/* ---------- 정보 카드 순서 바꾸기: 손잡이를 끌거나, 손잡이에서 화살표 키 ---------- */
function gridIds(grid){return [].map.call(grid.querySelectorAll('[data-card]'),function(x){return x.getAttribute('data-card');});}
/* 한 묶음의 새 순서를 전체 순서의 그 묶음 자리들에 차례로 끼워 넣음 */
function mergeOrder(ids){
  var set={},k=0;ids.forEach(function(id){set[id]=1;});
  return (fam().info||[]).map(function(c){return set[c.id]?ids[k++]:c.id;});
}
function dragOver(x,y){
  var el=document.elementFromPoint(x,y),t=el&&el.closest?el.closest('[data-card]'):null;
  if(!t||t===DRAG.card||t.parentNode!==DRAG.grid)return;
  var cards=[].slice.call(DRAG.grid.querySelectorAll('[data-card]'));
  DRAG.grid.insertBefore(DRAG.card,cards.indexOf(t)>cards.indexOf(DRAG.card)?t.nextSibling:t);
}
/* 화면 위아래 끝 가까이로 끌면 저절로 넘김 */
function dragTick(){
  if(!DRAG)return;
  var y=DRAG.y,h=window.innerHeight,step=y<72?-Math.ceil((72-y)/5):(y>h-72?Math.ceil((y-(h-72))/5):0);
  if(step){window.scrollBy(0,step);dragOver(DRAG.x,DRAG.y);}
  DRAG.raf=requestAnimationFrame(dragTick);
}
function dragEnd(save){
  if(!DRAG)return;
  var g=DRAG,now=gridIds(g.grid);
  DRAG=null;cancelAnimationFrame(g.raf);
  $('#app').classList.remove('is-dragging');
  if(save&&now.join('|')!==g.start.join('|')){commit('family',{type:'info-order',ids:mergeOrder(now)});toast('순서를 바꿨어요.');}
  renderAll();
  var hb=document.getElementById('drag-'+g.id);if(hb)hb.focus();
}
document.addEventListener('pointerdown',function(e){
  var hnd=e.target.closest&&e.target.closest('[data-drag]'),card=hnd&&hnd.closest('[data-card]');
  if(!card||e.button>0||DRAG)return;
  e.preventDefault();
  DRAG={id:hnd.getAttribute('data-drag'),card:card,grid:card.parentNode,start:gridIds(card.parentNode),x:e.clientX,y:e.clientY,pid:e.pointerId};
  card.classList.add('is-drag');$('#app').classList.add('is-dragging');
  DRAG.raf=requestAnimationFrame(dragTick);
});
document.addEventListener('pointermove',function(e){
  if(!DRAG||e.pointerId!==DRAG.pid)return;
  e.preventDefault();DRAG.x=e.clientX;DRAG.y=e.clientY;dragOver(e.clientX,e.clientY);
});
document.addEventListener('pointerup',function(e){if(DRAG&&e.pointerId===DRAG.pid)dragEnd(true);});
document.addEventListener('pointercancel',function(e){if(DRAG&&e.pointerId===DRAG.pid)dragEnd(false);});
document.addEventListener('keydown',function(e){
  var hnd=e.target.closest&&e.target.closest('[data-drag]'),step=/^Arrow(Up|Left)$/.test(e.key)?-1:(/^Arrow(Down|Right)$/.test(e.key)?1:0);
  if(!hnd||!step||DRAG)return;
  e.preventDefault();
  var kc=hnd.closest('[data-card]'),ids=kc?gridIds(kc.parentNode):[],id=hnd.getAttribute('data-drag'),i=ids.indexOf(id),j=i+step;
  if(i<0||j<0||j>=ids.length)return;
  ids.splice(i,1);ids.splice(j,0,id);
  commit('family',{type:'info-order',ids:mergeOrder(ids)});renderAll();
  var hb=document.getElementById('drag-'+id);if(hb)hb.focus();
});

var resizeTimer,ticks=0;
window.addEventListener('resize',function(){clearTimeout(resizeTimer);resizeTimer=setTimeout(function(){
  if(state.view==='info'&&(state.infoTab||'info')==='info'&&state.infoWide!==(window.innerWidth>=600)&&!state.editInfo&&!typing()&&!DRAG){renderAll();return;}
  renderProto();syncWeekButtons();fit();},120);});
window.addEventListener('online',function(){syncNow();});
document.addEventListener('visibilitychange',function(){if(!document.hidden){syncNow();if(TIMER&&!TIMER.done&&!TIMER.paused)tmWakeOn();tmUpdate();}});
if(TIMER)tmRun();
setInterval(function(){
  ticks++;
  renderNow();
  if(GH.cfg&&!document.hidden&&ticks%2===0)syncNow();
  if(state.modal||state.editInfo||typing())return;
  if(state.dirty||(state.fakeMin==null&&(state.view==='home'||state.view==='week')))renderAll(true);
},30000);

(function(){var m=location.hash.match(/join=([\w-]+)/);if(m){state.joinCode=m[1];history.replaceState(null,'',location.pathname+location.search);}})();
renderAll();
if(GH.cfg){GH.status='ok';syncNow();}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){fit();});
armLock();
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='127.0.0.1'||location.hostname==='localhost')){
  navigator.serviceWorker.register('sw.js').catch(function(){});
}
})();
