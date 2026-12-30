{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const COL=['#eb9a7c','#86a8e0','#74c2b2','#a78bda','#e58c9b','#dd97c6','#d9bb6c','#a5a3b8','#93bf8a','#7dbbd3'],PIE=[0,1,6,3,2,5,8,9,4,7].map(i=>COL[i]); // 파이 조각이 이웃끼리 구분되는 순서
const COL1=['#e8590c','#2f6fed','#12a594','#8e4ec6','#e5484d','#d6409f','#b58900','#7a8794','#3e9b4f','#0e8fb8'],soft=c=>COL[COL1.indexOf(c)]||c;
const mk=(id,name,color,subs,inc)=>({id,name,color,inc:!!inc,subs:subs.split(',').map((n,i)=>({id:id+i,name:n}))});
const DEF=[mk('h','주거비',COL[3],'대출상환,관리비'),mk('p','내 용돈',COL[0],'식비,카페,쇼핑,문화생활,경조사,그 외'),mk('l','생활비',COL[2],'식재료비,외식비,생활용품,의류,문화생활,경조사,그 외'),mk('w','월급',COL[1],'급여,상여금',1),mk('x','부수입',COL[8],'부업,이자·배당,환급,그 외',1)];
// 첫 버전에서 저장한 카테고리 id를 지금 것으로 읽는다
const OLD=/^(food|life|move|home|health|fun|ppl|etc|inc)$/,MAP={food0:'p0',food1:'l0',food2:'l1',food3:'p1',life0:'l2',life1:'l3',home0:'h1',fun0:'p3',fun2:'p3',ppl1:'p4',inc0:'w0',inc2:'x2'};
const mig=e=>{if(!OLD.test(e.c))return e;const n=MAP[e.s]||'';return{...e,k:e.c==='inc'?'in':'out',c:n?n[0]:'',s:n}};
// 순서대로 검사하므로 더 구체적인 말이 앞에 온다
const EMO={h:'🏠',h0:'🏦',h1:'🧾',p:'👛',p0:'🍚',p1:'☕',p2:'🛍️',p3:'🎬',p4:'💌',p5:'🐣',l:'🧺',l0:'🥕',l1:'🍕',l2:'🧻',l3:'👚',l4:'🎨',l5:'🎁',l6:'🐥',w:'💰',w0:'💵',w1:'🎉',x:'🐷',x0:'💼',x1:'🌱',x2:'💸',x3:'🍀'};
const DN=Object.fromEntries(DEF.flatMap(c=>[c,...c.subs]).map(x=>[x.id,x.name]));
// 기본 이름을 그대로 쓰는 카테고리에만 붙인다. 이름을 바꾸면 뜻이 안 맞을 수 있어 뺀다
const em=x=>x&&EMO[x.id]&&DN[x.id]===x.name?EMO[x.id]+' ':'',lb=x=>em(x)+x.name;
// 상호명 데이터(brands.js)에 없는 생활 낱말. 직접 입력할 때 쓴다
const KEY=[['h0','대출,원리금'],['l1','외식,회식,고기'],['l0','장보기,생수,우유'],['p1','빵,라떼,아메리카노'],['p0','점심,저녁,아침,밥,간식,과자,술'],['l2','휴지,세제,샴푸,생필품'],['l3','옷'],['p2','쇼핑'],['p3','책'],['p4','돌잔치'],['w1','상여,보너스'],['w0','월급,급여'],['x1','이자,배당'],['x2','환급,캐시백'],['x0','부업,알바']];
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),today=()=>iso(new Date());
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';
const short=n=>n<1e4?n.toLocaleString('ko-KR'):n<1e8?(n<1e6?Math.round(n/1e3)/10:Math.round(n/1e4))+'만':Math.round(n/1e7)/10+'억';
const dLab=d=>{const[y,m,a]=d.split('-').map(Number);return m+'월 '+a+'일 '+'일월화수목금토'[new Date(y,m-1,a).getDay()]+'요일'};
// 결제 시간. 시간을 따로 적기 전(16 버전까지)의 내역은 그날 넣은 것만 넣은 시각으로 본다
const hm=t=>{const d=new Date(t);return p2(d.getHours())+':'+p2(d.getMinutes())},okTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'')?t:'';
const tmOf=e=>okTime(e.h)||(e.t&&iso(new Date(e.t))===e.d?hm(e.t):'');
// 이른 시간부터. 시간을 모르는 내역은 뒤에 둔다
const byTime=(a,b)=>{const x=tmOf(a)||'99',y=tmOf(b)||'99';return x<y?-1:x>y?1:(a.t||0)-(b.t||0)};
const okDate=(y,m,d)=>{const x=new Date(y,m-1,d);return x.getMonth()===m-1&&x.getDate()===d?iso(x):null};
const num=s=>+s.replace(/,/g,'');
function amount(t){
  let m,last=null;const re=/(\d[\d,]*(?:\.\d+)?)(?:(만)(?:\s?(\d[\d,]*)(천)?)?|(천))?원?(?=\s|$)/g;
  while(m=re.exec(t)){let v=num(m[1])*(m[2]?1e4:m[5]?1e3:1)+(m[3]?num(m[3])*(m[4]?1e3:1):0);last={v:Math.round(v),i:m.index,n:m[0].length}}
  return last;
}
const PS=['🐣','🐰','🐻','🐱','🐶','🦊','🐼','🐹'].map(x=>[x,x]);
const FS=[['jua','주아','Jua',1],['gaegu','개구','Gaegu',1.14],['gamja','감자꽃','"Gamja Flower"',1.12],['gowun','고운돋움','"Gowun Dodum"',.96],['sys','기본 글꼴','system-ui',.96]],CS=[['violet','연보라',295],['pink','벚꽃 분홍',5],['peach','살구',55],['mint','민트',170],['sky','하늘',240]];
const ZS=[[.88,'작게'],[1,'보통'],[1.12,'크게'],[1.25,'아주 크게']];
let pref={},zoom=1,ym=today().slice(0,7),sel=null,fk='out',bud={},budOK=false,bc={},tab='cal',keep=null,raw=[],rules=[],recOK=false,rid=null,rTouch=false,cdk='out',offB=null,fc='',fs='',items=[],cats=DEF,learn={},db=null,uid=null,ready=false,catsOK=false,learnOK=false,draft=null,copy=null,off=null,timer=0,undo=null,tt=0,downloads=null;
const curDay=()=>sel||(ym===today().slice(0,7)?today():ym+'-01');
const cat=id=>cats.find(c=>c.id===id),subOf=(c,s)=>cat(c)?.subs.find(x=>x.id===s);
const path=(c,s)=>{const a=cat(c),b=subOf(c,s);return a?em(b||a)+a.name+(b?' › '+b.name:''):'미분류'};
const colr=c=>cat(c)?.color||'#b7b2c6',isIn=e=>cat(e.c)?!!cat(e.c).inc:e.k==='in';
// 반복 소득: 규칙 하나에 달별 버전을 두고, 각 달에는 계산해서 보여준다. 그 달만 고친 것은 rec- 문서로 덮는다
const REC='rec-',REP='rep-',isRep=e=>!!e.id?.startsWith(REP),isRec=e=>!!e.id?.startsWith(REC)||isRep(e),pm=k=>{const[y,m]=k.split('-').map(Number);return iso(new Date(y,m-2,1)).slice(0,7)};
const ruleAt=(x,k)=>x.from<=k&&(!x.to||k<=x.to)?x.v.filter(v=>v.from<=k).pop():null;
const dayIn=(k,d)=>{const[y,m]=k.split('-').map(Number);return k+'-'+p2(Math.min(d,new Date(y,m,0).getDate()))};
// 반복 지출: 내역 하나에 일정 하나(매주·매달·매년). 날마다 rep-규칙@날짜 라는 id로 계산해서 보여주고, 하루만 고친 것은 그 id의 문서로 덮는다
let reps=[],repOK=false;
const repOf=e=>isRep(e)?reps.find(x=>x.id===e.id.slice(4).split('@')[0]):null,occDay=e=>e.id.split('@')[1];
const dayAdd=(d,n)=>{const[y,m,a]=d.split('-').map(Number);return iso(new Date(y,m-1,a+n))};
function repDays(x,k){const[y,m]=k.split('-').map(Number),last=new Date(y,m,0).getDate();let L=[];
  if(x.f==='w')for(let i=1;i<=last;i++){if(new Date(y,m-1,i).getDay()===x.dow)L.push(k+'-'+p2(i))}
  else if(x.f==='m'||x.mon===m)L=[dayIn(k,x.day)];
  return L.filter(d=>d>=x.start&&(!x.until||d<=x.until))}
const repNext=(x,d)=>{for(let k=d.slice(0,7),i=0;i<13;i++){const n=repDays(x,k).find(y=>y>d);if(n)return n;const[y,m]=k.split('-').map(Number);k=iso(new Date(y,m,1)).slice(0,7)}return null};
const repText=x=>x.f==='w'?'매주 '+'일월화수목금토'[x.dow]+'요일':x.f==='y'?`매년 ${x.mon}월 ${x.day}일`:'매달 '+(x.day===31?'말일':x.day+'일');
function monthOf(raw,k){
  const has=new Set(raw.map(e=>e.id)),on=new Map(rules.map(x=>[REC+x.id,ruleAt(x,k)]).filter(x=>x[1])),rp=new Map(reps.flatMap(x=>repDays(x,k).map(d=>[REP+x.id+'@'+d,x])));
  const L=raw.filter(e=>!e.skip&&(!isRec(e)||on.has(e.id)||rp.has(e.id)));
  for(const[id,v]of on)if(!has.has(id))L.push({id,d:dayIn(k,v.day),a:v.a,m:v.m,c:v.c,s:v.s,k:'in',t:0});
  for(const[id,x]of rp)if(!has.has(id))L.push({id,d:id.split('@')[1],a:x.a,m:x.m,c:x.c,s:x.s,w:x.w||'',h:x.h||'',k:'out',t:x.t||0});
  return L;
}
const build=()=>{items=monthOf(raw,ym)};
async function setReps(L){await db.doc(`data/users/${uid}/repeat`).set({list:L});reps=L;build();draw()}
const newRep=(e,f)=>{const[,m,d]=e.d.split('-').map(Number);return{id:nid(),f:f==='e'?'m':f,day:f==='e'?31:d,mon:m,dow:dowOf(e.d),start:e.d,a:e.a,m:e.m,c:e.c,s:e.s,w:e.w||'',h:e.h||'',t:e.t||Date.now()}};
const endRep=(x,d)=>reps.flatMap(y=>y!==x?[y]:d<y.start?[]:[{...y,until:d}]);
// 같은 결제가 이미 있는지. 반복 지출은 결제일이 며칠 밀릴 수 있어 앞뒤 사흘까지 본다
async function dupOf(e){for(const k of new Set([dayAdd(e.d,-3),e.d,dayAdd(e.d,3)].map(d=>d.slice(0,7)))){const L=monthOf((await col(k).get()).docs.map(x=>({id:x.id,...x.data()})),k);
  const x=L.find(x=>x.a===e.a&&(x.k==='in')===(e.k==='in')&&(x.d===e.d||isRep(x)&&Math.abs(new Date(x.d)-new Date(e.d))<=3*864e5));if(x)return isRep(x)&&x.d!==e.d?'반복 지출로 이미 들어가 있는 결제 같아요.':isRep(x)?'반복 지출로 이미 들어가 있어요.':'같은 날짜에 같은 금액이 이미 있어요.'}return''}
async function setRules(L){await db.doc(`data/users/${uid}/recur`).set({list:L});rules=L;build();draw()}
const addRule=(v,from)=>setRules([...rules,{id:nid(),from,v:[{from,...v}]}]);
const toRule=async e=>{await addRule({m:e.m,a:e.a,c:e.c,s:e.s,day:+e.d.slice(8)},e.d.slice(0,7));await drop(e)};
const own=()=>cats.filter(c=>c.inc===(fk==='in'));
// 큰 카테고리 예산이 비어 있으면 세부 예산의 합
const bBig=(c,B=bud)=>B[c.id]||c.subs.reduce((a,x)=>a+(B[x.id]||0),0);
function guess(memo,inc){
  const k=memo.toLowerCase().trim();if(!k)return null;const ok=c=>cat(c)&&(!inc||cat(c).inc);
  const L=learn[k];if(L&&ok(L.c))return{c:L.c,s:L.s};
  const sh=inc?null:shopHit(memo),words=k.split(/\s+/);let top=0,hit=null;
  for(const c of cats)if(ok(c.id)){const big=k.includes(c.name.toLowerCase());
    for(const x of c.subs){const n=x.name.toLowerCase();if(n.length>1&&k.includes(n)&&(n!=='그 외'||big)&&(words.includes(n)||!(sh?.w.length>n.length))){const v=n.length*10+(big?5:0)+(c.id===fc?2:0);if(v>top){top=v;hit={c:c.id,s:x.id}}}}
    if(big&&top<9){top=9;hit={c:c.id,s:''}}}
  if(hit?.s)return hit;
  let best=null;for(const x in learn)if(x.length>1&&k.includes(x)&&ok(learn[x].c)&&(inc||shopHit(x)?.w===sh?.w)&&(!best||x.length>best.length))best=x;
  if(best&&!hit)return{c:learn[best].c,s:learn[best].s};
  if(sh){const x=kindSub(sh,hit?.c);if(x?.s||!hit)if(x)return x}
  for(const[id,w]of KEY)if(w.split(',').some(x=>x.length>1?k.includes(x):k.split(/\s+/).some(t=>t===x||t.endsWith(x)))){const c=cats.find(c=>ok(c.id)&&c.subs.some(s=>s.id===id));if(c&&(!hit||hit.c===c.id))return{c:c.id,s:id}}
  return hit;
}
const vis=()=>items.filter(e=>isIn(e)===(fk==='in')&&(fc?(fc==='?'?!cat(e.c):e.c===fc)&&(!fs||e.s===fs):true));
const add=(o,k,v)=>o[k]=(o[k]||0)+v;

// 예산 표정: 넘으면 울고, 이번 달은 날짜가 지난 만큼보다 10%p 넘게 빨리 써도 운다.
// 한 번만 나간 세부 항목(대출, 관리비 등)은 고정비로 보고 속도 계산에서 뺀다
function mood(L,B){
  const t=L.reduce((a,e)=>a+e.a,0);if(t>B)return['😭','예산을 넘었어요'];
  const now=today();if(ym!==now.slice(0,7))return['😊',ym<now.slice(0,7)?'예산을 잘 지켰어요':'아직 여유 있어요'];
  const n={};L.forEach(e=>add(n,e.c+'|'+e.s,1));const fix=L.filter(e=>n[e.c+'|'+e.s]===1||isRep(e)).reduce((a,e)=>a+e.a,0);
  const [y,m]=ym.split('-').map(Number),go=+now.slice(8)/new Date(y,m,0).getDate();
  return t-fix>(B-fix)*Math.min(1,go+.1)?['😢','쓰는 속도가 조금 빨라요']:['😊','잘 지키고 있어요'];
}
function draw(){
  const act=document.activeElement?.id,v=vis(),tot=v.reduce((a,e)=>a+e.a,0),[y,m]=ym.split('-').map(Number);
  $('mon').textContent=(y===new Date().getFullYear()?'':y+'년 ')+m+'월';
  $('total').textContent=won(tot);
  const inc=items.filter(isIn).reduce((a,e)=>a+e.a,0),out=items.filter(e=>!isIn(e)).reduce((a,e)=>a+e.a,0);
  const KN=fk==='in'?'소득':'지출',un=items.some(e=>!cat(e.c)&&isIn(e)===(fk==='in')),C=cat(fc);if(fc==='?'&&!un)fc='';
  const opt=(id,L,val)=>{const x=L.map(([v,n])=>`<option value="${esc(v)}">${esc(n)}</option>`).join('');if($(id)._h!==x){$(id)._h=x;$(id).innerHTML=x}$(id).value=val};
  $('fk').value=fk;opt('fc',[['','전체'],...own().map(c=>[c.id,lb(c)]),...(un?[['?','미분류']]:[])],fc);
  opt('fs',[['','세부 전체'],...(C?.subs||[]).map(s=>[s.id,lb(s)])],fs);$('fs').disabled=!C;
  const B=fk==='in'||fc==='?'?0:fs?bud[fs]||0:C?bBig(C):own().reduce((a,c)=>a+bBig(c),0);
  const scope=fc?(C?path(fc,fs):'미분류'):'';
  $('sub').textContent=`${m}월 ${scope?scope+' ':''}${KN}`;
  $('left').hidden=fk==='in'||fc==='?';
  const mo=B?mood(v,B):null;
  $('left').innerHTML=B?`<span class="mood"><i>${mo[0]}</i>${mo[1]}</span><b class="${tot>B?'o':''}">${tot>B?'예산 '+won(tot-B)+' 초과':won(B-tot)+' 남음'}</b><span>예산 ${won(B)}</span>`:budOK&&tab!=='bud'?`<span>${esc(scope||'이 달')} 예산이 없어요</span><button type="button" id="toBud">예산 정하기</button>`:'';
  $('gauge').hidden=!B;$('gauge').className=tot>B?'over':'';$('gauge').firstElementChild.style.width=(B?Math.min(100,tot/B*100):0)+'%';
  $('flow').textContent=`소득 ${won(inc)} · 지출 ${won(out)} · 남은 돈 ${inc<out?'-':''}${won(Math.abs(inc-out))}`;
  for(const t of['cal','list','pie','bud','inc','set'])$('t-'+t).hidden=t!==tab;
  document.querySelectorAll('#tabs button').forEach(b=>b.dataset.t===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  document.querySelector('header').hidden=tab==='set';$('drops').hidden=$('add').hidden=['bud','inc','set'].includes(tab);$('fs').hidden=tab==='pie';$('add').textContent=KN+' 입력';
  // 달력
  const by={};v.forEach(e=>(by[e.d]||=[]).push(e));
  const lead=new Date(y,m-1,1).getDay(),n=new Date(y,m,0).getDate(),S=curDay();
  let h=[...'일월화수목금토'].map(x=>`<span>${x}</span>`).join('')+'<span></span>'.repeat(lead);
  for(let i=1;i<=n;i++){const d=ym+'-'+p2(i),l=by[d]||[],g={};l.forEach(e=>add(g,cat(e.c)?e.c:'',e.a));
    const G=Object.entries(g).sort((a,b)=>b[1]-a[1]),sg=fk==='in'?'+':'-',top=G.length>4?3:4;
    h+=`<button type="button" class="day${d===today()?' today':''}" id="d-${d}" data-d="${d}" aria-pressed="${d===S}" aria-label="${dLab(d)}${G.map(([k,x])=>', '+esc(cat(k)?.name||'미분류')+' '+won(x)).join('')}"><em>${i}</em>${G.slice(0,top).map(([k,x])=>`<b style="--c:${esc(colr(k))}"><span class="f">${sg}${x.toLocaleString('ko-KR')}</span><span class="h">${sg}${x<(zoom>1?1e4:1e5)?x.toLocaleString('ko-KR'):short(x)}</span></b>`).join('')}${G.length>top?`<small>외 ${G.length-top}개</small>`:''}</button>`}
  $('cal').innerHTML=h;
  // 하루 내역
  const row=(e,p)=>`<button type="button" class="row" id="${p}${esc(e.id)}" data-e="${esc(e.id)}"><span class="dot" style="background:${esc(colr(e.c))}"></span><p>${esc(e.m||path(e.c,e.s))}<small>${tmOf(e)?tmOf(e)+' · ':''}${esc(path(e.c,e.s))}${pay.on&&way(e.w)?' · '+esc(way(e.w).name):''}${isRep(e)?' · '+repText(repOf(e)||{f:'m',day:+e.d.slice(8)})+' 반복':isRec(e)?' · 매달 반복':''}${e.d>today()?' · 예정':''}</small></p><b class="${isIn(e)?'in':''}">${isIn(e)?'+':''}${won(e.a)}</b></button>`;
  const L=v.filter(e=>e.d===S).sort(byTime),ds=L.reduce((a,e)=>a+e.a,0);
  $('dayT').textContent=dLab(S);$('dayS').textContent=ds?won(ds):'';
  const dl=p=>L.map(e=>row(e,p)).join('')||`<p class="empty">${ready?(fc?'이 카테고리의 내역이 없어요.':`아직 ${KN} 내역이 없어요.`):''}</p>`;
  $('list').innerHTML=dl('e-');if($('dd').open){$('ddT').textContent=dLab(S);$('ddS').textContent=ds?won(ds):'';$('ddL').innerHTML=dl('x-')}
  // 카테고리 합계
  const g={};items.filter(e=>isIn(e)===(fk==='in')&&(!fc||(C?e.c===fc:!C&&!cat(e.c)))).forEach(e=>add(g,C?(subOf(e.c,e.s)?e.s:'?'):cat(e.c)?e.c:'?',e.a));
  const R=(C?C.subs:fc==='?'?[]:own()).map(x=>[x.id,lb(x),g[x.id]||0,fk==='in'?0:C?bud[x.id]||0:bBig(x)]);if(g['?'])R.push(['?',C?'세부 없음':'미분류',g['?'],0]);
  const all=R.reduce((a,x)=>a+x[2],0)||1;
  $('sumT').textContent=`${m}월 ${C?C.name+' 세부':'카테고리별'} ${KN}`;
  $('sum').innerHTML=R.map(([k,n,x,b])=>`<button type="button" class="cat" data-k="${esc(k)}"><span><span>${esc(n)}</span><b>${won(x)}</b></span><span class="tr"><i style="width:${Math.min(100,x/(b||all)*100)}%;background:${x>b&&b?'var(--red)':esc(colr(C?fc:k))}"></i></span><small class="${b&&x>b?'o':''}">${b?`${mood(items.filter(e=>!isIn(e)&&(C?e.c===fc&&e.s===k:e.c===k)),b)[0]} 예산 ${won(b)} 중 ${Math.round(x/b*100)}% · ${x>b?won(x-b)+' 초과':won(b-x)+' 남음'}`:x?`전체의 ${Math.round(x/all*100)}%`:'내역 없음'}</small></button>`).join('');
  // 차트 탭: 색은 순위가 아니라 카테고리를 따라간다
  if(tab==='pie'){
    const byWay=pay.on&&fk==='out'&&pieBy==='way',wg={};if(byWay)v.forEach(e=>add(wg,way(e.w)?e.w:'?',e.a));
    $('piM').hidden=!pay.on||fk==='in';$('piM').innerHTML=[['cat','카테고리별'],['way','지출 방식별']].map(([a,b])=>`<button type="button" data-v="${a}" aria-pressed="${pieBy===a}">${b}</button>`).join('');
    const P=byWay?[...pay.list.map((x,i)=>({k:x.id,n:x.name,x:wg[x.id]||0,c:PIE[i%PIE.length]})),...(wg['?']?[{k:'?',n:'지정 안 함',x:wg['?'],c:'#b7b2c6'}]:[])].sort((a,b)=>b.x-a.x):R.map(([k,n,x])=>({k,n,x,c:k==='?'?'#b7b2c6':C?PIE[(Math.max(0,PIE.indexOf(C.color))+C.subs.findIndex(y=>y.id===k))%PIE.length]:colr(k)})).sort((a,b)=>b.x-a.x);const T=P.reduce((a,x)=>a+x.x,0),pc=x=>T?(x/T*100<1&&x?'1% 미만':Math.round(x/T*100)+'%'):'0%';
    let an=0;const pt=(f,q)=>[180+q*Math.sin(f*2*Math.PI),180-q*Math.cos(f*2*Math.PI)].map(z=>z.toFixed(1)).join(' ');
    $('piT').textContent=byWay?`${m}월 ${C?C.name+' ':fc==='?'?'미분류 ':''}지출 방식별`:`${m}월 ${C?C.name+' 세부':fc==='?'?'미분류':'큰'}${fc==='?'?'':' 카테고리별'} ${KN}`;
    $('pie').innerHTML=T?`<svg viewBox="0 0 360 360" role="img" aria-label="${esc(P.filter(x=>x.x).map(x=>x.n+' '+pc(x.x)).join(', '))}">`+P.filter(x=>x.x).map(x=>{const f=x.x/T,a=an,b=an+=f,[lx,ly]=pt((a+b)/2,f>.999?0:112).split(' ');
      return`<g><title>${esc(x.n)} ${won(x.x)}</title>`+(f>.999?`<circle cx="180" cy="180" r="172" fill="${esc(x.c)}"/>`:`<path d="M180 180L${pt(a,172)}A172 172 0 ${f>.5?1:0} 1 ${pt(b,172)}Z" fill="${esc(x.c)}"/>`)+(f>=.12?`<text x="${lx}" y="${ly-3}">${esc(x.n)}</text><text x="${lx}" y="${+ly+16}">${pc(x.x)}</text>`:f>=.05?`<text x="${lx}" y="${+ly+5}">${pc(x.x)}</text>`:'')+'</g>'}).join('')+'</svg>':`<p class="empty">${ready?'이 달에는 아직 내역이 없어요.':''}</p>`;
    $('piL').innerHTML=P.map(x=>{const t=C||byWay||x.k==='?'?'div':'button';return`<${t} class="pl${x.x?'':' z'}"${t==='button'?` type="button" data-k="${esc(x.k)}"`:''}><span class="dot" style="background:${esc(x.c)}"></span><span style="color:inherit">${esc(x.n)}</span><span>${pc(x.x)}</span><b>${won(x.x)}</b></${t}>`}).join('')+`<div class="pl sum"><span></span><span style="color:inherit;font-weight:700">합계</span><span></span><b>${won(T)}</b></div>`;
  }
  // 내역 탭
  $('lsT').textContent=`${m}월 ${fc?(C?path(fc,fs):'미분류')+' ':''}${KN} 내역 ${v.length}건`;
  $('ls').innerHTML=Object.keys(by).sort().reverse().map(d=>`<div class="dh"><span>${dLab(d)}</span><span>${won(by[d].reduce((a,e)=>a+e.a,0))}</span></div>`+[...by[d]].sort((a,b)=>byTime(b,a)).map(e=>row(e,'l-')).join('')).join('')||`<p class="empty">${ready?'이 조건에 맞는 내역이 없어요.':''}</p>`;
  // 소득 탭
  const act2=rules.map(x=>[x,ruleAt(x,ym)]).filter(x=>x[1]).sort((a,b)=>a[1].day-b[1].day),one=items.filter(e=>isIn(e)&&!isRec(e)).sort((a,b)=>a.d<b.d?1:-1);
  $('rcS').textContent=act2.length?won(act2.reduce((a,x)=>a+x[1].a,0)):'';
  $('rc').innerHTML=act2.map(([x,w])=>{const e=items.find(i=>i.id===REC+x.id),diff=!e?`${m}월은 제외`:e.a!==w.a?`${m}월만 ${won(e.a)}`:'';return`<button type="button" class="row" data-r="${esc(x.id)}"><span class="dot" style="background:${esc(colr(w.c))}"></span><p>${esc(w.m||path(w.c,w.s))}<small>매달 ${w.day===31?'말일':w.day+'일'} · ${esc(path(w.c,w.s))}${diff?' · '+diff:''}</small></p><b class="in">+${won(w.a)}</b></button>`}).join('')||`<p class="empty">${recOK?'아직 없어요. ‘소득 추가’로 월급을 한 번 넣으면 다음 달부터 자동으로 들어가요.':''}</p>`;
  $('onT').textContent=m+'월에만 들어온 소득';$('onS').textContent=one.length?won(one.reduce((a,e)=>a+e.a,0)):'';
  $('on').innerHTML=one.map(e=>row(e,'o-')).join('')||'<p class="empty">보너스나 환급처럼 한 번만 들어온 소득이 여기에 모여요.</p>';
  if(tab==='bud'&&!$('bdL').contains(document.activeElement)){bc={...bud};bdDraw()}
  $('csv').hidden=!downloads||!items.length;
  if(act&&document.activeElement?.id!==act&&$(act))$(act).focus({preventScroll:true});
}
function toast(msg,fn,lab){$('toast').lastElementChild.textContent=lab||'되돌리기';clearTimeout(tt);undo=fn||null;const b=$('toast');b.firstElementChild.textContent=msg;b.lastElementChild.hidden=!fn;b.hidden=false;tt=setTimeout(()=>b.hidden=true,fn?7000:4000)}
$('toast').lastElementChild.onclick=()=>{const f=undo;$('toast').hidden=true;f?.()};
const why=e=>e?.code==='quota_exceeded'?'저장 공간이 가득 찼어요.':'저장하지 못했어요. 연결을 확인하고 다시 해주세요.';

// 저장소: 본인만 읽는 영역에 달마다 나눠 저장
const col=k=>db.collection(`data/users/${uid}/m-${k}/items`);
const body=e=>({d:e.d,a:e.a,m:e.m,c:e.c,s:e.s,t:e.t,k:isIn(e)?'in':'out',...(e.w?{w:e.w}:{}),...(okTime(e.h)?{h:e.h}:{})});
let chain=Promise.resolve();
// 이름마다 언제(평일·주말, 낮·밤) 무엇을 골랐는지 센다. m0은 알림에 온 원래 이름
function teach(e,x){
  if(!learnOK||!cat(e.c))return;const k=e.m.toLowerCase().trim(),k0=x?.m0?.toLowerCase().trim()||k,q=(x?.ctx||ctxOf(e.d,''))+'|'+e.c+'|'+(e.s||'');let last='';
  for(const n of new Set([k,k0])){if(!n||n.length>60)continue;last=n;const o=learn[n],h={...o?.h};h[q]=(h[q]||0)+1;
    learn={...learn,[n]:{...o,c:e.c,s:e.s,a:e.a,n:(o?.n||0)+1,h,...(n===k0&&k&&k0!==k?{nm:e.m}:{})}}}
  if(!last)return;const keep1=last;
  const all=Object.entries(learn);if(all.length>400)learn=Object.fromEntries(all.sort((a,b)=>b[1].n-a[1].n).slice(0,300).concat([[keep1,learn[keep1]]]));
  habNew++;const w=learn;chain=chain.then(()=>db.doc(`data/users/${uid}/learn`).set({map:w})).catch(()=>{});
}
const drop=e=>{const x=col(e.d.slice(0,7)).doc(e.id);return isRec(e)?x.set({skip:true}):x.delete()};
async function put(e,old){
  const k=e.d.slice(0,7),moved=old&&old.d.slice(0,7)!==k;if(moved&&isRec(e))e.id='';const ref=e.id?col(k).doc(e.id):col(k).doc();e.id=ref.id;e.t||=Date.now();
  await ref.set(body(e));
  if(moved)await drop(old);
  return e;
}
function watch(){
  off?.();offB?.();clearTimeout(timer);raw=[];build();bud={};budOK=ready=false;if(!db)return draw();
  const k=ym;$('note').hidden=true;setTimeout(()=>{if(k===ym&&!ready&&$('note').hidden){$('note').textContent='기록을 불러오는 중이에요.';$('note').hidden=false}},500);
  timer=setTimeout(()=>{$('note').hidden=false;$('note').textContent='아직 저장소에 닿지 못했어요. 연결되면 자동으로 보여드릴게요.'},10000);
  offB=db.doc(`data/users/${uid}/b-${k}`).onSnapshot(s=>{if(k!==ym)return;const v=s.data()?.v||{};bud=Object.fromEntries(Object.entries(v).filter(x=>x[1]>0));if(!s.metadata.fromCache)budOK=true;draw()},()=>{});
  off=col(k).onSnapshot(s=>{if(k!==ym)return;
    raw=s.docs.map(x=>({id:x.id,...x.data()})).filter(e=>e.skip||typeof e.d==='string'&&e.d.startsWith(k)&&Number.isFinite(e.a)).map(e=>e.skip?e:mig({...e,m:String(e.m||''),c:String(e.c||''),s:String(e.s||''),k:e.k==='in'?'in':'out',w:String(e.w||''),h:okTime(e.h)}));build();
    if(!s.metadata.fromCache){clearTimeout(timer);ready=true;$('note').hidden=true}draw();
  },()=>{clearTimeout(timer);$('note').hidden=false;$('note').textContent='기록을 불러올 수 없어요. 페이지를 닫았다가 다시 열어주세요.'});
  draw();
}
function go(k,d){sel=d||null;if(k!==ym){ym=k;watch()}else draw()}
const shift=n=>{const[y,m]=ym.split('-').map(Number);go(iso(new Date(y,m-1+n,1)).slice(0,7))};
$('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);$('now').onclick=()=>go(today().slice(0,7));
function goTab(t){
  if(t===tab)return;if(t==='pie')fs='';document.activeElement?.blur();const side=x=>x==='bud'||x==='inc';
  if(side(t)){keep||=[fk,fc,fs];fk=t==='inc'?'in':'out';fc=fs=''}else if(keep){[fk,fc,fs]=keep;if(t==='pie')fs='';keep=null;if(fc!=='?'&&!cat(fc))fc=fs=''}
  tab=t;draw();if(t==='set')setOpen();document.querySelector('main').scrollTop=0;
}
$('fk').onchange=e=>{fk=e.target.value;fc=fs='';draw()};
$('fc').onchange=e=>{fc=e.target.value;fs='';draw()};
$('fs').onchange=e=>{fs=e.target.value;draw()};
$('sum').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(cat(fc)){if(subOf(fc,k))fs=fs===k?'':k}else fc=k;draw();$('fc').scrollIntoView({block:'nearest'})};
$('cal').onclick=e=>{const b=e.target.closest('.day');if(b){sel=b.dataset.d;if(innerWidth<960)$('dd').showModal();draw()}};
for(const i of['list','ls','on','ddL'])$(i).onclick=e=>{const b=e.target.closest('.row');if(b)openEd(items.find(x=>x.id===b.dataset.e))};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)goTab(b.dataset.t)};
const fresh=()=>openEd({id:'',d:curDay(),a:0,m:'',c:cat(fc)?fc:'',s:cat(fc)?fs:'',k:fk,auto:!cat(fc)});
$('add').onclick=fresh;$('ddA').onclick=fresh;$('ddN').onclick=()=>$('dd').close();
$('left').onclick=e=>{if(e.target.id==='toBud')goTab('bud')};
$('piM').onclick=e=>{const b=e.target.closest('button');if(b){pieBy=b.dataset.v;draw()}};
$('piL').onclick=e=>{const b=e.target.closest('button');if(b){fc=b.dataset.k;fs='';draw()}};
// 카테고리를 직접 고르기 전에는 이름을 보고 추천한다
function suggest(){if(!draft)return;const m=$('eM').value.trim(),inc=draft.k==='in',d=$('eD').value||today(),ctx=draft.rv?.ctx||ctxOf(d,'');
  if(draft.auto){const g=m?classify({m,k:draft.k,d,tm:'',a:amount($('eA').value.trim())?.v||0,iss:'',no:''},true):null;draft.c=g?.c||'';draft.s=g?.s||'';draft.rs=!!draft.s;edChips()}
  else if(draft.rs&&!inc&&cat(draft.c)){draft.s=subFor(m,ctx,draft.c,m?guess(m):null);draft.rs=!!draft.s;edChips()}}
$('eM').oninput=suggest;

// 내역 편집
function edChips(){
  $('eErr').hidden=true;
  const b=(v,n,on,c)=>`<button type="button" data-v="${esc(v)}" aria-pressed="${on}">${c?`<span class="dot" style="background:${esc(c)}"></span>`:''}${esc(n)}</button>`;
  $('eK').innerHTML=b('out','지출',draft.k!=='in')+b('in','소득',draft.k==='in');
  $('eC').innerHTML=cats.filter(c=>c.inc===(draft.k==='in')).map(c=>b(c.id,lb(c),draft.c===c.id,c.color)).join('');
  $('eRl').hidden=draft.k!=='in'||isRec(draft)||!recOK;$('eH').hidden=!isRec(draft)||isRep(draft);$('eK').hidden=isRep(draft);
  $('eWB').hidden=!pay.on||draft.k==='in'||!pay.list.length;$('eW').innerHTML=pay.list.map(x=>b(x.id,x.name,draft.w===x.id)).join('');
  $('eSB').hidden=!cat(draft.c)?.subs.length;$('eSl').hidden=!(draft.rs&&draft.s);
  $('eS').innerHTML=(cat(draft.c)?.subs||[]).map(s=>b(s.id,lb(s),draft.s===s.id)).join('');
  repDraw();
}
// 반복 설정: 켜고 끄기, 일정 하나, 이미 반복 중이면 이번만 바꿀지 앞으로도 바꿀지
function repDraw(){
  const r=draft.rp,d=$('eD').value||draft.d||today(),[y,m,a]=d.split('-').map(Number),end=new Date(y,m,0).getDate()===a;
  $('eRp').hidden=draft.k==='in'||!repOK;$('eRo').setAttribute('aria-checked',r.on);
  const O=[['w','매주 '+DW[dowOf(d)]+'요일'],...(a===31?[]:[['m',`매달 ${a}일`]]),...(end?[['e','매달 말일']]:[]),['y',`매년 ${m}월 ${a}일`]];if(!O.some(x=>x[0]===r.f))r.f=a===31?'e':'m';
  $('eRf').innerHTML=O.map(([v,n])=>`<option value="${v}"${v===r.f?' selected':''}>${n}</option>`).join('');
  $('eRf').hidden=!r.on||r.was&&!r.all;$('eRw').hidden=!r.on||!r.was;
  $('eRw').innerHTML=[[0,'이번만 고치기'],[1,'앞으로도 계속']].map(([v,n])=>`<button type="button" data-v="${v}" aria-pressed="${+r.all===v}">${n}</button>`).join('');
  $('eRs').textContent=r.on?r.was&&!r.all?repText(repOf(draft)):O.find(x=>x[0]===r.f)[1]:'꺼짐';
  const t=!r.on?r.was?'저장하면 이 날짜 뒤로는 자동으로 들어가지 않아요.':'':!r.was?'이 날짜부터 자동으로 들어가요.'+(r.f==='m'&&a>28?' 그 날이 없는 달은 말일에 들어가요.':''):r.all?'이 내역부터 바뀐 내용으로 이어져요. 지난 기록은 그대로예요.':'이번 내역만 바뀌고, 다음부터는 원래대로 들어가요. 삭제해도 이번 것만 지워져요.';
  $('eRh').textContent=t;$('eRh').hidden=!t;
}
$('eRo').onclick=()=>{draft.rp.on=!draft.rp.on;repDraw()};$('eRf').onchange=e=>{draft.rp.f=e.target.value;repDraw()};
$('eRw').onclick=e=>{const b=e.target.closest('button');if(b){draft.rp.all=b.dataset.v==='1';repDraw()}};
$('eD').onchange=()=>{if(draft)repDraw()};
// 반복 설정에 맞춰 지출을 저장한다. 되돌릴 수 있으면 이전 규칙을 돌려준다
async function putOut(e,old){
  const r=e.rp,x=old&&repOf(old),day=x&&occDay(old),before=reps;
  if(r.on&&(!r.was||r.all)){
    if(x)await setReps([...endRep(x,dayAdd(day,-1)),newRep(e,r.f)]);else await setReps([...reps,newRep(e,r.f)]);
    if(x){if(raw.some(y=>y.id===old.id))await col(day.slice(0,7)).doc(old.id).delete()}else if(old)await drop(old);
    return'이제 자동으로 들어가요'}
  await put(e,old);
  if(!r.on&&r.was){await setReps(endRep(x,day));toast('이 날짜 뒤로는 들어가지 않아요',()=>setReps(before).catch(x=>toast(why(x))));return''}
  return'저장했어요';
}
function openEd(e){if(!e||!db)return;draft={...e,k:isIn(e)?'in':'out'};const rv=e.rv,rx=repOf(e),live=!!(rx&&repNext(rx,occDay(e)));draft.rp={on:live,was:live,all:false,f:rx?rx.f==='m'&&rx.day===31?'e':rx.f:'m'};if(!draft.id&&!draft.auto&&rv)draft.rs=!!draft.s;$('edT').textContent=rv?rv.title:e.id?'내역 고치기':'새로 입력';$('eG').hidden=$('toSms').hidden=!!e.id||!!rv;$('eN').hidden=!!rv;$('eSkip').hidden=$('eLater').hidden=$('eI').hidden=!rv;$('eI').open=false;$('eIb').innerHTML=rv?rv.info:'';$('eWn').textContent=rv?.warn||'';$('eWn').hidden=!rv?.warn;$('eOk').textContent=rv?'넣기':'저장';$('eM').value=e.m;$('eA').value=e.a?e.a.toLocaleString('ko-KR'):'';$('eD').value=e.d;$('eT').value=rv?okTime(e.h):e.id?tmOf(e):hm(Date.now());$('eX').hidden=!e.id;$('eErr').hidden=true;$('eR').checked=false;edChips();if(!$('ed').open)$('ed').showModal()}
$('eK').onclick=e=>{const b=e.target.closest('button');if(b&&draft.k!==b.dataset.v){draft.k=b.dataset.v;draft.c=draft.s='';draft.rs=false;draft.auto=!draft.id;draft.auto?suggest():edChips()}};
$('eC').onclick=e=>{const b=e.target.closest('button');if(b){draft.c=b.dataset.v;draft.s='';draft.auto=false;draft.rs=true;if(draft.k==='in')edChips();else suggest()}};
$('eW').onclick=e=>{const b=e.target.closest('button');if(b){draft.w=draft.w===b.dataset.v?'':b.dataset.v;edChips()}};
$('eS').onclick=e=>{const b=e.target.closest('button');if(b){draft.auto=draft.rs=false;draft.s=draft.s===b.dataset.v?'':b.dataset.v;edChips()}};
$('eN').onclick=()=>$('ed').close();$('ed').onclose=()=>{if(draft?.rv?.hold){$('ed').showModal();return}draft=null};
let saving=false;
$('edF').onsubmit=async ev=>{ev.preventDefault();if(saving)return;const old=draft.id?items.find(x=>x.id===draft.id)||{...draft}:null,a=amount($('eA').value.trim())?.v;
  const more=ev.submitter?.id==='eG',bad=!cat(draft.c)?'큰 카테고리를 골라주세요.':!(a>0&&a<1e12)?'금액을 확인해주세요.':!$('eD').value?'날짜를 골라주세요.':'';$('eErr').textContent=bad;$('eErr').hidden=!bad;if(bad)return;
  const e={...draft,m:$('eM').value.trim(),a,d:$('eD').value,h:$('eT').value};
  if(e.k==='in')e.w='';saving=true;
  try{const rep=!$('eRl').hidden&&$('eR').checked;let msg='저장했어요';if(e.k==='in')await put(e,old);else msg=await putOut(e,old);teach(e,e.rv);if(rep)await toRule(e);if(e.rv){await e.rv.done(e);return}if(more){draft={id:'',d:e.d,a:0,m:'',c:e.c,s:e.s,k:e.k,w:e.w,auto:false,rp:{on:false,was:false,all:false,f:'m'}};$('eM').value=$('eA').value='';$('eT').value=hm(Date.now());$('eR').checked=false;edChips();$('eM').focus()}else $('ed').close();if(!['bud','inc','set'].includes(tab)&&fk!==(isIn(e)?'in':'out')){fk=isIn(e)?'in':'out';fc=fs=''}go(e.d.slice(0,7),e.d);if(rep||msg)toast(rep?'이제 매달 자동으로 들어가요':msg);habTick()}
  catch(x){$('eErr').textContent=why(x);$('eErr').hidden=false}finally{saving=false}};
$('eX').onclick=async()=>{const e={...(items.find(x=>x.id===draft.id)||draft)};
  try{await drop(e);$('ed').close();toast(isRep(e)?'이번 것만 지웠어요':'삭제했어요',()=>put(e).catch(x=>toast(why(x))))}
  catch(x){$('eErr').textContent=why(x);$('eErr').hidden=false}};

// 화면 설정: 기기에 바로 저장하고, 계정에도 저장해 다른 기기에서 이어 쓴다
function applyPref(v){const has=(L,x,d)=>L.some(y=>y[0]===x)?x:d;
  pref={mode:['light','dark'].includes(v?.mode)?v.mode:'auto',z:has(ZS,v?.z,1),font:has(FS,v?.font,'jua'),tone:has(CS,v?.tone,'violet'),face:has(PS,v?.face,'🐣'),nick:typeof v?.nick==='string'?v.nick.slice(0,12):''};zoom=pref.z;
  const R=document.documentElement,f=FS.find(x=>x[0]===pref.font);if(pref.mode==='auto')delete R.dataset.mode;else R.dataset.mode=pref.mode;
  if(pref.tone==='violet')delete R.dataset.tone;else R.dataset.tone=pref.tone;
  R.style.setProperty('--h',CS.find(x=>x[0]===pref.tone)[2]);R.style.setProperty('--font',f[2]);R.style.setProperty('--zc',zoom*Math.min(1,f[3]));R.style.setProperty('--z',(zoom*f[3]).toFixed(3));
  const b=(k,L,on)=>L.map(([v,n,x])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${v===on}"${k==='font'?` style='font-family:${x}'`:''}>${k==='tone'?`<span class="dot" style="background:oklch(.82 .085 ${x})"></span>`:''}${n}</button>`).join('');
  $('stP').innerHTML=b('face',PS,pref.face);$('meF').textContent=pref.face;$('meN').textContent=pref.nick?pref.nick+'님의 가계부':'나의 가계부';if(document.activeElement!==$('pN'))$('pN').value=pref.nick;
  const cs=getComputedStyle(R).colorScheme;LedgerNative.bars(cs==='dark'||(cs!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches));
  $('stZ').innerHTML=b('z',ZS,pref.z);$('stF').innerHTML=b('font',FS,pref.font);$('stC').innerHTML=b('tone',CS,pref.tone);$('stM').innerHTML=b('mode',[['light','화이트'],['dark','다크'],['auto','기기 설정대로']],pref.mode)}
let p0=null;try{p0=JSON.parse(localStorage.getItem('pref'))}catch{}applyPref(p0);
function setOpen(){$('meS').textContent=ready?`${+ym.slice(5)}월에 ${items.length}건 기록했어요`:'';stAuto();gDraw()}
function savePref(){const v={...pref};try{localStorage.setItem('pref',JSON.stringify(v))}catch{}if(db)chain=chain.then(()=>db.doc(`data/users/${uid}/prefs`).set(v)).catch(()=>{})}
for(const i of['stZ','stM','stF','stC','stP'])$(i).onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;applyPref({...pref,[k]:k==='z'?+b.dataset.v:b.dataset.v});draw();
  document.querySelector(`#${i} [aria-pressed=true]`).focus();savePref()};
$('pN').oninput=e=>{pref.nick=e.target.value.trim().slice(0,12);$('meN').textContent=pref.nick?pref.nick+'님의 가계부':'나의 가계부'};$('pN').onchange=savePref;

// 자동 분류 규칙 설정
const saveAR=L=>{AR=L;ruDraw();return chain=chain.then(()=>db.doc(`data/users/${uid}/autorules`).set({list:L})).catch(x=>toast(why(x)))};
const catText=x=>cat(x.c)?em(cat(x.c))+cat(x.c).name+(x.s&&subOf(x.c,x.s)?' › '+subOf(x.c,x.s).name:' · 자동'):'카테고리가 지워졌어요. 눌러서 다시 골라주세요';
function ruDraw(){$('ruL').innerHTML=arList().map((x,i)=>`<div class="rl${x.on===false?' off':''}"><button type="button" class="bt" data-a="ed" data-i="${esc(x.id)}">${esc(ruleText(x))}<small>→ ${esc(catText(x))}</small></button>${!conds(x)||!i?'<span></span>':`<button type="button" class="up" data-a="up" data-i="${esc(x.id)}" aria-label="위로">↑</button>`}<button type="button" data-a="on" data-i="${esc(x.id)}" role="switch" aria-checked="${x.on!==false}" aria-label="${esc(ruleText(x))} 켜기"><i></i></button></div>`).join('')||'<p class="empty">아직 규칙이 없어요. 예: 평일 + 07:00~18:00 → 내 용돈</p>';}
$('ruL').onclick=e=>{const b=e.target.closest('button');if(!b||!arOK)return;const x=AR.find(y=>y.id===b.dataset.i);if(!x)return;
  if(b.dataset.a==='ed')ruOpen(x);if(b.dataset.a==='on')saveAR(AR.map(y=>y===x?{...x,on:x.on===false}:y));
  if(b.dataset.a==='up'){const L=arList(),i=L.indexOf(x);if(i>0){[L[i-1],L[i]]=[L[i],L[i-1]];saveAR(L)}}};
$('ruA').onclick=()=>{if(!arOK||!catsOK){toast('규칙을 아직 불러오는 중이에요.');return}ruOpen({})};
let uR=null;const oL=(L,v)=>L.map(([a,b])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(b)}</option>`).join('');
const HM=Array.from({length:48},(_,i)=>{const t=p2(i>>1)+':'+(i%2?'30':'00');return[t,(i<24?'오전 ':'오후 ')+((i>>1)%12||12)+'시'+(i%2?' 30분':'')]});
const NEW={day:()=>({k:'wd',dows:[1,2,3,4,5]}),time:()=>({from:'07:00',to:'18:00'}),card:()=>({iss:'신한',no:''}),shop:()=>({kind:'conv',name:''}),amt:()=>({min:0,max:0})};
const uSel=(id,L,v,l)=>`<select id="${id}" aria-label="${l}">${oL(L,v)}</select>`,amtV=n=>n?n.toLocaleString('ko-KR'):'';
const FORM={
  day:x=>`<div class="dw">${[1,2,3,4,5,6,0].map(i=>`<button type="button" data-w="${i}" aria-pressed="${dowsOf(x).includes(i)}">${DW[i]}</button>`).join('')}</div>`,
  time:x=>`<div class="ln">${uSel('uFrom',HM,x.from,'몇 시부터')}<span>~</span>${uSel('uTo',HM,x.to,'몇 시까지')}</div>`,
  card:x=>`<div class="ln">${uSel('uIss',ISS.map(y=>[y[0],y[0]]),x.iss,'카드사')}<input id="uNo" inputmode="numeric" maxlength="4" value="${esc(x.no)}" placeholder="뒤 4자리 (선택)" aria-label="카드 뒤 4자리"></div>`,
  shop:x=>uSel('uKind',[...SHOP.map(y=>[y[0],y[1]]),['name','가게 이름으로 직접']],x.kind,'사용처')+(x.kind==='name'?`<input id="uName" maxlength="30" value="${esc(x.name)}" placeholder="가게 이름에 들어간 말 (예: 다이소)" aria-label="가게 이름">`:''),
  amt:x=>`<div class="ln"><input id="uMin" value="${amtV(x.min)}" placeholder="예: 5만" aria-label="얼마 이상"><span>이상</span></div><div class="ln"><input id="uMax" value="${amtV(x.max)}" placeholder="제한 없음" aria-label="얼마 이하"><span>이하</span></div>`};
function uPrev(){$('uE').hidden=true;const n=conds(uR);$('uL').hidden=n===1;$('uL').textContent=n?'아래 조건이 모두 맞을 때':'필요한 조건을 누르세요. 조건이 없으면 나머지 전부에 적용돼요.'}
function uDraw(){$('uC1').innerHTML=CN.filter(([k])=>uR[k]).map(([k,n])=>`<div class="cn" data-k="${k}"><div class="h"><span>${n}</span><button type="button" data-del="${k}" aria-label="${n} 조건 빼기"><svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div><div class="bd">${FORM[k](uR[k])}</div></div>`).join('');
  $('uAdd').innerHTML=CN.filter(([k])=>!uR[k]).map(([k,n])=>`<button type="button" data-add="${k}">+ ${n}</button>`).join('');$('uAdd').hidden=CN.every(([k])=>uR[k]);uPrev()}
const uSubs=v=>$('uS').innerHTML=oL([['','자동'],...(cat($('uC').value)?.subs||[]).map(x=>[x.id,lb(x)])],v||'');
function ruOpen(x){uR=structuredClone(x);$('ruT').textContent=x.id?'규칙 고치기':'규칙 추가';const O=cats.filter(c=>!c.inc);$('uC').innerHTML=oL(O.map(c=>[c.id,lb(c)]),cat(x.c)?x.c:O[0]?.id);uSubs(x.s);$('uX').hidden=!x.id;$('uE').hidden=true;uDraw();$('ru').showModal()}
$('uAdd').onclick=e=>{const k=e.target.closest('button')?.dataset.add;if(k){uR[k]=NEW[k]();uDraw();$('uE').hidden=true}};
$('uC1').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.del){delete uR[b.dataset.del];uDraw();return}
  const v=+b.dataset.w,L=dowsOf(uR.day),n=L.includes(v)?L.filter(x=>x!==v):[...L,v],is=a=>n.length===a.length&&a.every(x=>n.includes(x));uR.day={k:is([1,2,3,4,5])?'wd':is([0,6])?'we':'pick',dows:n};uDraw();$('uC1').querySelector(`[data-w="${v}"]`).focus()};
$('uC1').oninput=e=>{const v=e.target.value,i=e.target.id;if(i==='uFrom')uR.time.from=v;if(i==='uTo')uR.time.to=v;if(i==='uIss')uR.card.iss=v;if(i==='uNo')uR.card.no=v.trim();if(i==='uName')uR.shop.name=v.trim();if(i==='uMin')uR.amt.min=amount(v.trim())?.v||0;if(i==='uMax')uR.amt.max=amount(v.trim())?.v||0;
  if(i==='uKind'){uR.shop.kind=v;uDraw();$('uName')?.focus();return}uPrev()};
$('uC1').onchange=e=>{const i=e.target.id;if(i==='uMin'||i==='uMax')e.target.value=amtV(uR.amt[i==='uMin'?'min':'max'])};
$('uC').onchange=()=>uSubs('');
$('uN').onclick=()=>$('ru').close();$('uX').onclick=()=>{const old=AR;saveAR(AR.filter(x=>x.id!==uR.id));$('ru').close();toast('규칙을 지웠어요',()=>saveAR(old))};
// 조건이 많은(더 구체적인) 규칙을 위에 넣는다
const addAR=(x,top)=>{const L=arList(),i=top?0:L.findIndex(y=>conds(y)<conds(x));L.splice(i<0?L.length:i,0,x);return saveAR(L)};
$('ruF').onsubmit=ev=>{ev.preventDefault();const c=$('uC').value,{day,time,card,shop,amt}=uR;
  const bad=!cat(c)?'큰 카테고리를 골라주세요.':day&&!dowsOf(day).length?'요일을 하나 이상 골라주세요.':time&&time.from===time.to?'시작과 끝 시각을 다르게 골라주세요. 하루 종일이면 시간 조건을 빼면 돼요.':card?.no&&!/^\d{4}$/.test(card.no)?'카드 뒤 4자리는 숫자 네 개로 적어주세요.':shop?.kind==='name'&&!shop.name?'가게 이름을 적어주세요.':amt&&!amt.min&&!amt.max?'금액을 적어주세요.':amt?.min&&amt.max&&amt.min>amt.max?'‘이상’ 금액이 ‘이하’ 금액보다 커요.':!conds(uR)&&AR.some(x=>!conds(x)&&x.id!==uR.id)?'조건 없는 규칙은 하나만 만들 수 있어요. 조건을 추가해주세요.':'';
  $('uE').textContent=bad;$('uE').hidden=!bad;if(bad)return;
  const x={id:uR.id||nid(),on:uR.on!==false,c,s:$('uS').value};for(const[k]of CN)if(uR[k])x[k]=uR[k];
  uR.id?saveAR(AR.map(y=>y.id===x.id?x:y)):addAR(x);$('ru').close();toast('규칙을 저장했어요')};

// 사용 패턴: 하루가 지났거나 새 기록이 열 건 쌓이면 다시 센다
async function habTick(force){
  if(!habOK||!catsOK||!db||(!force&&Date.now()-hab.at<864e5&&habNew<10))return;habNew=0;
  try{const all=N.all(),x=learnAll(Object.keys(all).filter(p=>/\/m-\d{4}-\d{2}\/items\//.test(p)).map(p=>mig(all[p])),Date.now());hab={...x,off:hab.off};haDraw();
    const w=hab;chain=chain.then(()=>db.doc(`data/users/${uid}/habits`).set(w));await chain;if(force)toast('최근 기록으로 다시 배웠어요')}catch{chain=chain.catch(()=>{})}}
const haName=k=>{const v=k.slice(2);return k[0]==='w'?`이름에 ‘${v}’`:k[0]==='k'?SHOP.find(x=>x[0]===v)?.[1]||v:`‘${v}’`};
function haDraw(){
  const L=Object.entries(hab.map).filter(([k,x])=>k[0]!=='c'&&x.n>1&&!hab.off.includes(k)).map(([k,x])=>[k,x,vote(x,'',null,k[0]==='w'?.8:k[0]==='k'?.7:k[0]==='b'?.6:.5)]).filter(x=>x[2]),seen=new Set(),U=L.filter(([k])=>{if(!/^[sb]/.test(k))return true;const v=k.slice(2);if(seen.has(v))return false;seen.add(v);return true});
  $('haS').textContent=hab.at?`지출 ${hab.n}건을 보고 규칙 ${U.length}개를 배웠어요 · ${when(hab.at)}`:'아직 배운 게 없어요.';
  $('haL').innerHTML=U.slice(0,30).map(([k,x,g])=>`<div class="py"><span>${esc(haName(k))}<small>→ ${esc(path(g.c,g.s))} · ${x.n}${k[0]==='w'?'곳':'번'}</small></span><button type="button" class="x" data-i="${esc(k)}">빼기</button></div>`).join('');
  $('haR').hidden=!hab.off.length}
const haSave=off=>{hab={...hab,off};haDraw();const w=hab;return chain=chain.then(()=>db.doc(`data/users/${uid}/habits`).set(w)).catch(x=>toast(why(x)))};
// 같은 이름의 가게와 상표는 함께 뺀다
$('haL').onclick=e=>{const k=e.target.closest('button')?.dataset.i;if(!k)return;const old=hab.off,v=k.slice(2);haSave([...old,...(/^[sb]/.test(k)?['s:'+v,'b:'+v]:[k])]);toast('이 규칙은 쓰지 않을게요',()=>haSave(old))};
$('haU').onclick=()=>habTick(true);$('haR').onclick=()=>haSave([]);

// 지출 방식 설정
const savePay=p=>{pay=p;pyDraw();draw();return chain=chain.then(()=>db.doc(`data/users/${uid}/pay`).set(p)).catch(x=>toast(why(x)))};
function pyDraw(){$('pyOn').setAttribute('aria-checked',pay.on);$('pyB').hidden=!pay.on;if($('pyL').contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
  $('pyL').innerHTML=pay.list.map((x,i)=>`<div class="py"><input id="py-${esc(x.id)}" data-i="${esc(x.id)}" value="${esc(x.name)}" maxlength="20" aria-label="지출 방식 이름"><button type="button" class="up" data-a="up" data-i="${esc(x.id)}" aria-label="위로"${i?'':' disabled style="visibility:hidden"'}>↑</button><button type="button" class="x" data-a="del" data-i="${esc(x.id)}">삭제</button></div>`).join('')}
$('pyOn').onclick=()=>{if(!payOK){toast('아직 불러오는 중이에요.');return}const on=!pay.on;savePay({...pay,on,list:on&&!pay.list.length?['신용카드','체크카드','현금','계좌이체'].map(name=>({id:nid(),name})):pay.list})};
$('pyL').onchange=e=>{const n=e.target.value.trim(),id=e.target.dataset.i;if(!n){e.target.value=way(id)?.name||'';return}savePay({...pay,list:pay.list.map(x=>x.id===id?{...x,name:n}:x)})};
$('pyL').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=pay.list.findIndex(x=>x.id===b.dataset.i),L=[...pay.list];if(i<0)return;
  if(b.dataset.a==='up'&&i){[L[i-1],L[i]]=[L[i],L[i-1]];savePay({...pay,list:L})}
  if(b.dataset.a==='del'){const old=pay;L.splice(i,1);savePay({...pay,list:L});toast('지출 방식을 지웠어요. 내역은 그대로 있어요.',()=>savePay(old))}};
$('pyA').onclick=async()=>{const x={id:nid(),name:'새 지출 방식'};savePay({...pay,list:[...pay.list,x]});const f=$('py-'+x.id);f?.focus();f?.select()};

// 월별 예산
const bIn=(c,s)=>{const x=s||c,sp=items.filter(e=>!isIn(e)&&e.c===c.id&&(!s||e.s===s.id)).reduce((a,e)=>a+e.a,0);return`<label class="be ${s?'s':'b'}"><span>${esc(lb(x))}${sp?`<small> 쓴 돈 ${won(sp)}</small>`:''}</span><input id="b-${esc(x.id)}" data-b="${esc(x.id)}" value="${bc[x.id]?bc[x.id].toLocaleString('ko-KR'):''}" placeholder="0"${budOK&&catsOK?'':' disabled'}></label>`};
function bdSum(){let t=0,w='';for(const c of cats)if(!c.inc){const sub=c.subs.reduce((a,x)=>a+(bc[x.id]||0),0);$('b-'+c.id).placeholder=sub?sub.toLocaleString('ko-KR'):'0';t+=bBig(c,bc);if(bc[c.id]&&sub>bc[c.id])w+=` ${c.name}: 세부 합계가 ${won(sub-bc[c.id])} 더 많아요.`}
  $('bdS').textContent='한 달 예산 합계 '+won(t)+'.'+w}
function bdDraw(){$('bdT').textContent=+ym.slice(5)+'월 예산';$('bdL').innerHTML=cats.filter(c=>!c.inc).map(c=>bIn(c)+c.subs.map(s=>bIn(c,s)).join('')).join('');bdSum()}
function bdSave(k,v){v=Object.fromEntries(Object.entries(v).filter(([i])=>cats.some(c=>c.id===i||c.subs.some(s=>s.id===i))));if(k===ym)bud={...v};
  return chain=chain.then(()=>db.doc(`data/users/${uid}/b-${k}`).set({v})).catch(x=>toast(why(x)))}
$('bdL').oninput=e=>{const v=amount(e.target.value.trim())?.v||0;if(v>0&&v<1e12)bc[e.target.dataset.b]=v;else delete bc[e.target.dataset.b];bdSum()};
$('bdL').onchange=e=>{const v=bc[e.target.dataset.b];e.target.value=v?v.toLocaleString('ko-KR'):'';const k=ym,c={...bc};setTimeout(()=>bdSave(k,c))};
$('bdF').onsubmit=e=>{e.preventDefault();document.activeElement?.blur()};
$('bdP').onclick=async()=>{if(!budOK)return;const k=ym,old={...bud};
  try{const v=(await db.doc(`data/users/${uid}/b-${pm(k)}`).get()).data()?.v;if(k!==ym)return;if(!v||!Object.keys(v).length){toast('지난달에 정한 예산이 없어요.');return}
    bdSave(k,v);draw();toast('지난달 예산을 가져왔어요',()=>{bdSave(k,old);draw()})}catch{toast('지난달 예산을 불러오지 못했어요.')}};

// 결제 문자 읽기
const JUNK=[/\[[^\]\n]*\]/g,/(^|\n)\s*[-·•*]?\s*(승인금액|이용금액|결제금액|승인일시|이용일시|결제일시|거래일시|승인시간|가맹점명?|이용가맹점|이용처|사용처)\s*:?/g,/[₩￦]\s*[\d,]+/g,/총?\s*(누적|잔액|잔여|한도|이용가능|결제예정|포인트)[^\n]*/g,/[가-힣]\*+[가-힣]*\s*님?/g,/(^|\n)[가-힣]{2,4}\s*\(\d{3,4}\)/g,/\d{1,2}(\/|\.|-|월\s?)\d{1,2}일?(?=\s|$|\()/g,/\(?\d{1,2}:\d{2}(:\d{2})?\)?/g,/[\d,]+\s*원/g,/\(?(일시불|할부|\d+\s*개월)\)?/g,/(삼성|신한|현대|국민|롯데|우리|하나|농협|비씨)\s*\(?[\d*]{3,}\)?/g,/(KB|NH|BC|IBK)?[가-힣]*(카드|은행|뱅크|월렛|페이)(?![가-힣])\s*([A-Z]\d?(?=\s))?\s*\(?[\d*]*\)?/g,/(KB|NH|BC|IBK)(?=\s|$)/g,/체크카드\s*(출금|승인|결제)?/g,/[\d*-]{4,}/g,/(승인|결제|사용|출금|입금|이체|취소|완료|거절|해외|국내|님|본인|가족)+(?=[\s:,.]|$)/g,/\(주\)|㈜|주식회사/g];
// ---- 자동 분류: 규칙(위에서부터) → 전에 고른 기록 → 구매처 이름
let AR=[],arOK=false,pay={on:false,list:[],cards:{}},payOK=false,pieBy='cat';
const ISS=[['신한','신한|SOL\\s*페이'],['KB국민','KB\\s*국민|KB|국민'],['삼성','삼성'],['현대','현대'],['롯데','롯데'],['우리','우리'],['하나','하나'],['NH농협','NH\\s*농협|NH|농협'],['BC','BC|비씨'],['IBK기업','IBK|기업'],['카카오뱅크','카카오뱅크'],['케이뱅크','케이뱅크'],['토스','토스']];
const CARDRE=ISS.map(([n,w])=>[n,new RegExp('('+w+')'+(/뱅크|토스/.test(n)?'(?:\\s*(?:체크)?카드)?':'\\s*(?:체크카드|카드|체크|은행|뱅크|(?=\\(?[\\d*]{4}\\)?)|(?=\\]))')+'\\s*\\(?(\\d{4})?(?!\\d)','i')]);
function cardOf(t){for(const[n,re]of CARDRE){const m=t.match(re);if(m)return{iss:n,no:m[2]||''}}return{iss:'',no:''}}
// 상호명 → 업종. 우선순위가 높은 것, 그다음 긴 이름을 쓴다
const flat=t=>t.toLowerCase().replace(/[\s·'’,\-_()\[\]]/g,'');
const WORDS=SHOP_WORDS.flatMap(([kind,ids,tier,w])=>w.split(',').map(x=>({w:flat(x),kind,ids,tier,re:/^[a-z0-9&]{2,4}$/.test(x)?new RegExp('(^|[^a-z0-9])'+x+(/\d$/.test(x)?'(?!\\d)':'(?![a-z])')):null}))).sort((a,b)=>b.tier-a.tier||b.w.length-a.w.length);
const hits=new Map();
function shopHit(m){if(!m)return null;if(hits.has(m))return hits.get(m);const k=m.toLowerCase(),f=flat(m),h=WORDS.find(x=>x.re?x.re.test(k):f.includes(x.w)),r=h?.kind?h:null;if(hits.size>999)hits.clear();hits.set(m,r);return r}
const shopOf=m=>shopHit(m)?.kind||'';
// 15 버전까지 ‘생활용품점’ 규칙은 올리브영도, ‘음식점’ 규칙은 술집도 포함했다
const kindIs=(m,k)=>{const x=shopOf(m);return x===k||k==='living'&&x==='beauty'||k==='food'&&x==='bar'};
// 업종에 맞는 세부 카테고리. 이름을 바꾸거나 새로 만든 카테고리는 이름을 보고 찾는다
function kindSub(h,big){
  const H=SHOP.find(x=>x[0]===h.kind)[2],has=(n,w)=>w.split('|').some(x=>n.includes(x)),P=cats.filter(c=>!c.inc&&(!big||c.id===big)),S=P.flatMap(c=>c.subs.map(s=>({c:c.id,s:s.id,n:s.name})));
  const own=x=>DN[x.s]!==x.n,at=x=>own(x)?-1:h.ids.includes(x.s)?h.ids.indexOf(x.s):99,one=L=>L.sort((a,b)=>at(a)-at(b))[0],out=x=>x&&{c:x.c,s:x.s};
  if(!big){const mine=S.find(x=>own(x)&&has(x.n,H[0]))||P.filter(c=>DN[c.id]!==c.name&&has(c.name,H[0])).map(c=>({c:c.id,s:''}))[0];if(mine)return out(mine);
    for(const id of h.ids){const x=S.find(x=>x.s===id);if(x&&!own(x))return out(x)}}
  for(const w of H){const x=one(S.filter(x=>has(x.n,w)));if(x)return out(x)}
  return big?out(S.find(x=>/^(그 ?외|기타)/.test(x.n)))||null:null;
}
const dowOf=d=>{const[y,m,a]=d.split('-').map(Number);return new Date(y,m-1,a).getDay()},minOf=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const ctxOf=(d,tm)=>{const w=dowOf(d),n=minOf(tm);return(w%6?'wd':'we')+(n===null?'':n>=420&&n<1080?'d':'n')};
// 14 버전까지는 규칙마다 조건이 하나였다
const norm=x=>{if(!x.t)return x;const{id,on,c,s}=x,o={id,on,c,s};if(x.t==='time'){if(x.day!=='all')o.day={k:x.day,dows:x.dows||[]};if(!x.all&&x.from!==x.to)o.time={from:x.from,to:x.to}}if(x.t==='card')o.card={iss:x.iss,no:x.no||''};if(x.t==='shop')o.shop={kind:x.kind,name:x.name||''};return o};
const CN=[['day','요일'],['time','시간'],['card','카드'],['shop','사용처'],['amt','금액']],conds=x=>CN.filter(([k])=>x[k]).length;
const dowsOf=x=>x.k==='wd'?[1,2,3,4,5]:x.k==='we'?[0,6]:x.dows||[];
function hitRule(x,e){
  if(x.day&&!dowsOf(x.day).includes(dowOf(e.d)))return false;
  if(x.time){const n=minOf(e.tm),a=minOf(x.time.from),b=minOf(x.time.to);if(n===null||!(a<b?n>=a&&n<b:n>=a||n<b))return false}
  if(x.card&&!(e.iss&&x.card.iss===e.iss&&(!x.card.no||x.card.no===e.no)))return false;
  if(x.shop&&!(e.m&&(x.shop.kind==='name'?e.m.toLowerCase().includes(x.shop.name.toLowerCase()):kindIs(e.m,x.shop.kind))))return false;
  if(x.amt&&!(e.a>0&&e.a>=(x.amt.min||0)&&e.a<=(x.amt.max||Infinity)))return false;
  return true;
}
const arList=()=>[...AR.filter(conds),...AR.filter(x=>!conds(x))];
const DW='일월화수목금토',big1=n=>n%1e4?won(n):(n/1e4).toLocaleString('ko-KR')+'만원';
const condText={day:x=>({wd:'평일',we:'주말'})[x.k]||[1,2,3,4,5,6,0].filter(i=>x.dows.includes(i)).map(i=>DW[i]).join('·')+'요일',time:x=>x.from+'~'+x.to,card:x=>(/뱅크|토스/.test(x.iss)?x.iss:x.iss+'카드')+(x.no?` ${x.no}`:''),shop:x=>x.kind==='name'?`‘${x.name}’`:SHOP.find(y=>y[0]===x.kind)?.[1]||'',amt:x=>x.min&&x.max?big1(x.min)+'~'+big1(x.max):x.min?big1(x.min)+' 이상':big1(x.max)+' 이하'};
const ruleText=x=>CN.filter(([k])=>x[k]).map(([k])=>condText[k](x[k])).join(' + ')||'나머지 전부';
function learnt(m,ctx,big){
  const L=learn[m.toLowerCase().trim()];if(!L)return null;let best=null,top=0;
  for(const k in L.h||{}){const[x,c,s]=k.split('|');if(!cat(c)||cat(c).inc||(big&&c!==big))continue;const v=L.h[k]+(x===ctx?1000:x.slice(0,2)===ctx.slice(0,2)?100:0)+(s&&subOf(c,s)?.5:0);if(v>top){top=v;best={c,s:subOf(c,s)?s:''}}}
  return best||(cat(L.c)&&!cat(L.c).inc&&(!big||L.c===big)?{c:L.c,s:subOf(L.c,L.s)?L.s:''}:null);
}
// ---- 사용 패턴: 지금까지 넣은 지출을 다시 세어 가게·상표·낱말·업종별로 자주 고른 카테고리를 규칙으로 만든다
// 최근 기록일수록 크게 세고(90일마다 절반), 직접 고치거나 지운 것도 다음에 다시 셀 때 반영된다
let hab={at:0,n:0,map:{},off:[]},habOK=false,habNew=0;
const stem=n=>{const w=n.toLowerCase().replace(/\(주\)|㈜|주식회사/g,'').trim().split(/\s+/);if(w.length>1&&/점$/.test(w.at(-1))&&!/(정육|편의|음식|서|백화|문구|판매|할인|면세|전문)점$/.test(w.at(-1)))w.pop();return w.join(' ')};
// 가게 이름에서 배울 낱말: 띄어 쓴 말과, 업종이 자주 드러나는 이름 끝 두 글자
const wordsOf=n=>[...new Set(stem(n).split(/[^가-힣a-z]+/).filter(x=>x.length>1).flatMap(x=>/^[가-힣]{4,}$/.test(x)?[x,x.slice(-2),x.slice(-3)]:[x]))];
const habKeys=n=>{const h=shopHit(n);return[['s:'+stem(n),.5],...(h?.tier===2?[['b:'+h.w,.6]]:[]),...wordsOf(n).sort((a,b)=>b.length-a.length).map(w=>['w:'+w,.8]),...(h?[['k:'+h.kind,.7]]:[])]};
function vote(x,wk,big,min){
  if(!x)return null;const T={wd:{},we:{}};let mine=0;
  for(const d of['wd','we'])for(const k in x.v[d]||{}){const[c,s]=k.split('|');if(!cat(c)||cat(c).inc||(big&&c!==big))continue;const q=c+'|'+(subOf(c,s)?s:'');T[d][q]=(T[d][q]||0)+x.v[d][k];if(d===wk)mine+=x.v[d][k]}
  const V=mine>=1.5?T[wk]:Object.fromEntries([...new Set([...Object.keys(T.wd),...Object.keys(T.we)])].map(k=>[k,(T.wd[k]||0)+(T.we[k]||0)]));
  const L=Object.entries(V).sort((a,b)=>b[1]-a[1]),all=L.reduce((a,y)=>a+y[1],0);if(!L.length||L[0][1]/all<min)return null;
  const[c,s]=L[0][0].split('|');return{c,s};
}
function habit(n,wk,big){if(!n)return null;for(const[k,min]of habKeys(n)){if(hab.off.includes(k)||!Object.hasOwn(hab.map,k))continue;const x=vote(hab.map[k],wk,big,min);if(x&&(x.s||!big))return x}return null}
const habBig=(big,wk)=>hab.off.includes('c:'+big)?null:vote(hab.map['c:'+big],wk,big,.5);
function learnAll(L,now){
  const M=new Map(),St={},put=(k,wk,q,w)=>{let x=M.get(k);if(!x)M.set(k,x={n:0,v:{}});x.n++;(x.v[wk]||={})[q]=(x.v[wk][q]||0)+w};let n=0;
  for(const e of L){if(e.skip||e.k==='in'||!cat(e.c)||cat(e.c).inc||typeof e.d!=='string')continue;n++;
    const m=String(e.m||'').trim(),wk=ctxOf(e.d,''),q=e.c+'|'+(subOf(e.c,e.s)?e.s:''),w=.5**(Math.max(0,now-new Date(e.d+'T12:00').getTime())/864e5/90);
    if(subOf(e.c,e.s))put('c:'+e.c,wk,q,w);if(!m)continue;const h=shopHit(m),st=stem(m);
    if(st)put('s:'+st,wk,q,w);if(h?.tier===2)put('b:'+h.w,wk,q,w);if(h)put('k:'+h.kind,wk,q,w);if(st)((St[st]||={})[wk]||={})[q]=(St[st][wk][q]||0)+w}
  // 낱말은 한 가게를 여러 번 간 것에 끌려가지 않게 가게마다 한 표만 준다
  for(const st in St)for(const w of wordsOf(st))if(w!==st){let first=true;for(const wk in St[st]){const L=Object.entries(St[st][wk]),q=L.sort((a,b)=>b[1]-a[1])[0][0];put('w:'+w,wk,q,1);if(!first)M.get('w:'+w).n--;first=false}}
  const need={s:1,b:2,w:3,k:4,c:5},map={};
  for(const[k,x]of[...M].filter(([k,x])=>x.n>=need[k[0]]).sort((a,b)=>b[1].n-a[1].n).slice(0,600)){for(const d in x.v)for(const q in x.v[d])x.v[d][q]=Math.max(.001,Math.round(x.v[d][q]*1000)/1000);map[k]=x}
  return{at:now,n,map};
}
// 가게 이름과 큰 카테고리로 세부를 추천한다
const subFor=(m,ctx,big,g)=>learnt(m,ctx,big)?.s||habit(m,ctx.slice(0,2),big)?.s||(shopHit(m)&&kindSub(shopHit(m),big)?.s)||(g?.c===big&&g.s)||habBig(big,ctx.slice(0,2))?.s||'';
function classify(e,plain){
  if(e.k==='in'){const g=guess(e.m,true);return g&&cat(g.c).inc?{c:g.c,s:g.s||'',why:'이름을 보고 고름'}:{c:'',s:'',why:''}}
  const ctx=ctxOf(e.d,e.tm),H=plain?[]:arList().filter(x=>x.on!==false&&cat(x.c)&&!cat(x.c).inc&&hitRule(x,e)),R=H[0],g0=e.m?guess(e.m):null,g=g0&&!cat(g0.c).inc?g0:null;
  if(R)return{c:R.c,s:H.find(x=>x.c===R.c&&x.s&&subOf(R.c,x.s))?.s||subFor(e.m,ctx,R.c,g),why:'규칙: '+ruleText(R),rule:R.id,fix:!!R.s};
  const full=(x,why)=>({c:x.c,s:x.s||subFor(e.m,ctx,x.c,g),why});
  const l=e.m&&learnt(e.m,ctx);if(l)return full(l,'전에 고른 기록');
  const h=habit(e.m,ctx.slice(0,2));if(h)return full(h,'내 사용 패턴');
  return g?full(g,'상호명'):{c:'',s:'',why:''};
}
const way=id=>pay.list.find(x=>x.id===id);
function wayFor(iss,no){if(!pay.on||!iss)return'';const k=pay.cards[iss+'|'+no];if(way(k))return k;
  const L=pay.list.filter(x=>cardOf(x.name+(/카드|뱅크|토스/.test(x.name)?'':'카드')).iss===iss);return(L.find(x=>no&&x.name.includes(no))||L.find(x=>!/\d{4}/.test(x.name)))?.id||''}

function readSms(text,at){
  const parts=text.replace(/\r/g,'').split(/(?=\[Web발신\])|\n\s*\n/).map(x=>x.trim()).filter(x=>x.replace('[Web발신]','').trim());
  const now=at?new Date(at):new Date(),out=[];let miss=0;
  for(const t of parts){
    const u=t.replace(/총?\s*(누적|잔액|잔여|한도|이용가능|결제예정|포인트)[^\n]*/g,' ');
    const a=u.match(/(\d[\d,]*)\s*원/)||u.match(/[₩￦]\s*(\d[\d,]*)/)||u.match(/^\s*(\d{1,3}(?:,\d{3})+|\d{3,7})\s*$/m),v=a?num(a[1]):0;
    if(!v||/인증번호|결제\s*예정|청구|명세서/.test(t)&&!/승인/.test(t)){miss++;continue}
    let d=iso(now);const w=u.match(/(?:^|[^\d,])(\d{1,2})(?:\/|\.|-|월\s?)(\d{1,2})(?=일|\s|$|\()/);
    if(w){let x=okDate(now.getFullYear(),+w[1],+w[2]);if(x&&x>iso(new Date(now.getTime()+864e5)))x=okDate(now.getFullYear()-1,+w[1],+w[2]);if(x)d=x}
    let q=t;for(const j of JUNK)q=q.replace(j,'\n');
    const L=q.split('\n').map(x=>x.replace(/^[\s,.:()\-]+|[\s,.:(\-]+$/g,'').trim()).filter(x=>/[가-힣A-Za-z]{2}/.test(x)),m=L.sort((x,y)=>y.length-x.length)[0]||'';
    const k=/입금/.test(u)&&!/출금/.test(u)?'in':'out',tq=u.match(/(오전|오후|AM|PM)?\s*(\d{1,2}):(\d{2})/i),tm=(tq&&okTime(p2(/오후|PM/i.test(tq[1]||'')&&+tq[2]<12?+tq[2]+12:/오전|AM/i.test(tq[1]||'')&&+tq[2]===12?0:+tq[2])+':'+tq[3]))||(iso(now)===d?hm(now):''),cd=cardOf(t),nm=m.slice(0,60);
    out.push({d,a:v,m:learn[nm.toLowerCase()]?.nm||nm,m0:nm,k,tm,iss:cd.iss,card4:cd.no,w:k==='out'?wayFor(cd.iss,cd.no):'',...classify({m:nm,k,d,tm,a:v,...cd}),no:/취소/.test(t)?'취소 문자예요. 이미 넣은 원래 내역이 있으면 지워주세요.':/거절|한도초과/.test(t)?'승인되지 않은 결제예요.':''})}
  return{out,miss};
}
let smR=[],smN=0;
async function smRead(){
  const run=++smN,{out,miss}=readSms($('smX').value),key=new Set(),L=[];
  for(const e of out){const q=[e.d,e.tm,e.a,e.m].join('|');let dup=key.has(q)?'같은 문자가 두 번 있어요.':'';key.add(q);if(!dup)try{dup=await dupOf(e)}catch{}if(!e.no&&dup)e.no=dup+' 다른 결제라면 체크하세요.';L.push({...e,on:!e.no})}
  if(run!==smN)return;smR=L;
  smDraw(miss);
}
function smDraw(miss){
  const op=(e)=>`<option value="|">카테고리 선택</option>`+cats.filter(c=>c.inc===(e.k==='in')).map(c=>`<optgroup label="${esc(c.name)}">`+[{id:'',name:'세부 없음'},...c.subs].map(x=>`<option value="${esc(c.id+'|'+x.id)}"${e.c===c.id&&e.s===x.id?' selected':''}>${esc((x.id?em(x):em(c))+c.name+(x.id?' › '+x.name:''))}</option>`).join('')+'</optgroup>').join('');
  $('smL').innerHTML=smR.map((e,i)=>`<div class="sr${e.on?'':' off'}" data-i="${i}"><label class="chk"><input type="checkbox" id="so-${i}" data-f="on"${e.on?' checked':''}><b>${dLab(e.d)}${e.tm?' '+esc(e.tm):''} · ${e.k==='in'?'소득':'지출'}</b></label>${e.no?`<p class="w">${esc(e.no)}</p>`:''}<div class="two"><input id="sm-${i}" data-f="m" value="${esc(e.m)}" maxlength="60" placeholder="이름" aria-label="이름"><input id="sa-${i}" data-f="a" value="${e.a.toLocaleString('ko-KR')}" aria-label="금액"></div><select id="sc-${i}" data-f="c" aria-label="카테고리">${op(e)}</select></div>`).join('')+(miss?`<p class="tip">결제 내용을 찾지 못한 문자 ${miss}개는 건너뛰었어요.</p>`:'');
  smBtn();
}
const smBtn=()=>{const n=smR.filter(e=>e.on).length;$('smS').hidden=!smR.length;$('smS').disabled=!n;$('smS').textContent=n+'건 넣기';$('smE').hidden=true};
// 앱: 자동으로 읽은 문자와 알림. 확인 전에는 기록에 넣지 않는다
const N=window.LedgerNative;
let pendL=[],RQ=[],rvOn=false,rvN=0,rvI=0,rvSaved=0,rvAsk=null,shown=Date.now();
async function pendLoad(){try{pendL=await N.inbox()}catch{return}$('pend').hidden=!pendL.length;$('pend').textContent='확인 대기 '+pendL.length}
// 한 결제가 카드사와 삼성페이에서 따로 오면 하나로 합친다. 가게 이름과 카드 정보는 있는 쪽에서 가져온다
function pendRows(){const G=[];
  for(const p of [...pendL].sort((a,b)=>a.at-b.at)){const x=readSms(p.text,p.at).out[0]||{d:iso(new Date(p.at)),a:0,m:'',m0:'',k:'out',c:'',s:'',w:'',tm:hm(p.at),iss:'',no:'금액을 읽지 못했어요. 아래 원본을 열어 보고 적어주세요.'},e={...x,pids:[p.id],raw:[p.text],srcs:[p.src],at:p.at};
    const o=e.a&&!e.no&&G.find(o=>o.a===e.a&&o.k===e.k&&!o.warn&&!o.srcs.includes(p.src)&&Math.abs(o.at-e.at)<6e5&&(o.srcs.includes('pay')||p.src==='pay'||!o.m0||!e.m0||o.m0===e.m0));
    if(!o){G.push({...e,warn:x.no||''});continue}
    if(!o.m0&&e.m0){o.m=e.m;o.m0=e.m0}if(!o.iss&&e.iss){o.iss=e.iss;o.card4=e.card4}o.w||=e.w;o.pids.push(p.id);o.raw.push(p.text);o.srcs.push(p.src);
    Object.assign(o,classify({m:o.m0,k:o.k,d:o.d,tm:o.tm,a:o.a,iss:o.iss,no:o.card4}))}
  return G}
// 앱을 열면 읽은 결제를 오래된 것부터 하나씩 확인받는다. 다 처리하거나 '나중에'를 눌러야 닫힌다
async function review(ask){
  if(rvOn||!db||!(catsOK&&learnOK&&arOK&&payOK&&repOK&&habOK))return;await pendLoad();if(rvOn||!pendL.length||(!ask&&(document.hidden||document.querySelector('dialog[open]'))))return;
  RQ=pendRows();rvOn=true;rvN=RQ.length;rvI=rvSaved=0;rvAsk=null;rvShow()}
async function rvShow(){
  if(!RQ.length){await pendLoad();if(pendL.length){RQ=pendRows();rvN=rvI+RQ.length}else return rvEnd()}
  const e=RQ[0];let dup='';try{dup=await dupOf(e)}catch{}
  const w=e.warn||(dup?dup+' 같은 결제라면 ‘기록 안 함’을 누르세요.':'');
  const info=`<p>${dLab(e.d)}${e.tm?' '+esc(e.tm):''}${e.iss?' · '+esc(e.iss)+(e.card4?' '+esc(e.card4):''):''}</p><pre>${esc(e.raw.join('\n\n'))}</pre>${e.c?`<p>자동 분류 · ${esc(e.why)}</p>`:''}`;
  openEd({id:'',d:e.d,a:e.a,m:e.m,c:e.c,s:e.s,k:e.k,w:e.w,h:e.tm,t:e.at,auto:!e.c,rv:{title:`확인 ${rvI+1}/${rvN}`,info,warn:w,hold:true,m0:e.m0,ctx:ctxOf(e.d,e.tm),done:x=>rvDone(e,x)}});
  $('eSkip').textContent='기록 안 함';$('ed').scrollTop=0}
async function rvNext(e){await N.ack(e.pids).catch(()=>{});RQ.shift();rvI++;await rvShow()}
async function rvDone(e,x){rvSaved++;
  // 카드와 지출 방식의 짝을 기억한다
  if(pay.on&&x.w&&e.iss&&x.k!=='in'){const k=e.iss+'|'+(e.card4||'');if(pay.cards[k]!==x.w)savePay({...pay,cards:{...pay.cards,[k]:x.w}})}
  // 규칙과 다르게 같은 선택을 두 번 하면 그 가게를 예외로 둘지 묻는다
  if(e.rule&&e.m0&&x.k!=='in'&&(x.c!==e.c||(e.fix&&x.s!==e.s))){const k=e.m0.toLowerCase(),L=learn[k],v=x.c+'|'+(x.s||''),n=L?.ov?.v===v?L.ov.n+1:1;if(L){learn={...learn,[k]:{...L,ov:{v,n}}};const M=learn;chain=chain.then(()=>db.doc(`data/users/${uid}/learn`).set({map:M})).catch(()=>{})}
    if(n>=2&&!AR.some(y=>conds(y)===1&&y.shop?.kind==='name'&&k.includes(y.shop.name.toLowerCase())))rvAsk={name:e.m0.slice(0,30),c:x.c,s:x.s||''}}
  await rvNext(e)}
function rvClose(){rvOn=false;RQ=[];if(draft?.rv)draft.rv.hold=false;$('ed').close();pendLoad();draw()}
function rvEnd(){const n=rvSaved,q=rvAsk;rvClose();
  if(q)toast(`‘${q.name}’은(는) 앞으로 ${path(q.c,q.s)}(으)로 넣을까요?`,()=>addAR({id:nid(),on:true,shop:{kind:'name',name:q.name},c:q.c,s:q.s},true).then(()=>toast('사용처 규칙으로 추가했어요')),'네');
  else toast(n?n+'건 넣었어요':'확인을 마쳤어요');habTick()}
$('eLater').onclick=()=>{if(saving)return;rvClose();toast('‘확인 대기’에 남겨뒀어요')};
// 실수로 지우지 않게 두 번 눌러야 버린다
$('eSkip').onclick=async()=>{if(saving)return;const b=$('eSkip');if(b.textContent==='기록 안 함'){b.textContent='한 번 더 누르면 버려요';setTimeout(()=>{if(b.textContent!=='기록 안 함')b.textContent='기록 안 함'},3000);return}saving=true;try{await rvNext(RQ[0])}finally{saving=false}};
$('ed').addEventListener('cancel',e=>{if(draft?.rv?.hold)e.preventDefault()});
$('pend').onclick=()=>review(true);
// 앱으로 돌아왔을 때 묻고, 쓰는 중에 온 알림은 개수만 바꾼다. 문자 공유로 연 경우는 바로 묻는다
N.onInbox(ev=>{if(!ev)shown=Date.now();stAuto();!ev||Date.now()-shown<4000?habTick().finally(()=>review()):pendLoad()});pendLoad();
{let n=0;const t=setInterval(()=>{if(db&&catsOK&&learnOK&&arOK&&payOK&&repOK&&habOK){clearInterval(t);habTick().finally(()=>review())}else if(++n>60)clearInterval(t)},150)}
const RD={sms:['aSms','카드 문자'],noti:['aNoti','알림']};
// 켜는 중(want)이면 권한 화면에서 돌아왔을 때 실제로 허용됐는지 보고 켠다
const want=v=>{try{if(v===undefined){const w=JSON.parse(localStorage.getItem('want'));return w&&Date.now()-w.t<6e5?w.k:null}v?localStorage.setItem('want',JSON.stringify({k:v,t:Date.now()})):localStorage.removeItem('want')}catch{return null}};
async function stAuto(){let s=await N.status().catch(()=>null);if(!s)return;$('aAuto').hidden=!N.onPhone;const k=want();
  if(k&&!document.hidden){if(s.allowed[k]){want(null);s=await N.setRead(k,true);if(s[k])toast(RD[k][1]+' 읽기를 켰어요')}}
  for(const x in RD){const b=$(RD[x][0]);b.setAttribute('aria-checked',!!s[x]);b.querySelector('small').textContent=s[x]?'켜짐':s.allowed[x]?'꺼짐':'꺼짐 · 권한 필요'}
  const l=s.last;$('aLast').hidden=!l?.at;if(l?.at)$('aLast').textContent=`마지막으로 본 알림: ${({pay:'삼성월렛',card:'신한 SOL페이',msg:'메시지 앱'})[l.src]||''} ${when(l.at)} · ${l.ok?'결제로 읽음':'결제 내용을 못 찾아 넘김'}`}
async function turn(k){const s=await N.status();
  if(s[k]){want(null);await N.setRead(k,false);toast(RD[k][1]+' 읽기를 껐어요. 권한은 폰 설정에서 따로 뺄 수 있어요.');return stAuto()}
  want(k);if(s.allowed[k])return stAuto();
  if(k==='sms'){const x=await N.requestSms();if(!x.allowed.sms){toast('폰 설정에서 권한 → SMS → 허용을 눌러주세요.');await N.openAppInfo()}return stAuto()}
  await N.openNotificationAccess()}
$('stA').hidden=!N.onPhone;
$('aSms').onclick=()=>turn('sms').catch(()=>{});$('aNoti').onclick=()=>turn('noti').catch(()=>{});$('aInfo').onclick=()=>N.openAppInfo();
// 화면(WebView)이 뒤로 가기로 창을 이미 닫았으면 한 번 더 처리하지 않는다
let shut=0;document.addEventListener('close',()=>shut=Date.now(),true);
window.ledgerBack=()=>{if(Date.now()-shut<500)return true;if(rvOn)return false;const o=[...document.querySelectorAll('dialog[open]')].pop();if(o){o.close();return true}if(tab!=='cal'){goTab('cal');return true}return false};

// 앱: 가져오기와 백업
function csvRows(t){const R=[];let r=[],c='',q=false;t=t.replace(/^\ufeff/,'');for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===','){r.push(c);c=''}else if(x==='\n'){r.push(c.replace(/\r$/,''));R.push(r);r=[];c=''}else c+=x}if(c||r.length){r.push(c.replace(/\r$/,''));R.push(r)}return R}
async function importCsv(text){
  const[h,...L]=csvRows(text),W=['날짜','구분','큰 카테고리','세부 카테고리','내용','금액'];if(!h||W.some((x,i)=>h[i]!==x))throw Error('형식');
  const nextP=structuredClone(pay),next=structuredClone(cats),un=s=>s.replace(/^'(?=[=+\-@])/,''),have={},w=[];let n=0,dup=0,bad=0,add=false,addP=false;
  const base=`data/users/${uid}/`,all=N.all(),K=e=>[e.d,e.k,e.a,e.m].join('|');
  for(const p in all){const m=p.match(/\/m-(\d{4}-\d{2})\/items\//);if(m&&!all[p].skip){const k=K(all[p]);have[k]=(have[k]||0)+1}}
  for(const x of L){if(x.length===1&&!x[0])continue;
    const[d,g,cn,sn,m]=x.map(un),a=Number(x[5]),dm=d?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(!dm||okDate(+dm[1],+dm[2],+dm[3])!==d||!(a>0&&a<1e12)||!['지출','소득'].includes(g)){bad++;continue}
    const inc=g==='소득',e={d,a,m:m||'',c:'',s:'',t:Date.now()+n,k:inc?'in':'out'},k=K(e);if(have[k]>0){have[k]--;dup++;continue}
    if(cn&&cn!=='미분류'){let c=next.find(c=>c.inc===inc&&c.name===cn);if(!c){next.push(c={id:nid(),name:cn,color:COL[next.length%COL.length],inc,subs:[]});add=true}
      e.c=c.id;if(sn){let s=c.subs.find(s=>s.name===sn);if(!s){c.subs.push(s={id:nid(),name:sn});add=true}e.s=s.id}}
    const tm=okTime(x[h.indexOf('시간')]);if(tm)e.h=tm;const wn=un(x[h.indexOf('지출 방식')]||'').slice(0,20);if(wn&&!inc){let y=nextP.list.find(y=>y.name===wn);if(!y){nextP.list.push(y={id:nid(),name:wn});nextP.on=addP=true}e.w=y.id}
    w.push([`${base}m-${d.slice(0,7)}/items/${crypto.randomUUID()}`,e]);n++}
  if(add)w.push([base+'settings',{v:2,cats:next}]);if(addP)w.push([base+'pay',nextP]);if(w.length)await N.putAll(w);return{n,dup,bad};
}
const pick=(b,f,fn)=>{$(b).onclick=()=>$(f).click();$(f).onchange=async()=>{const x=$(f).files[0];$(f).value='';if(!x||!db)return;fn(await x.text())}};
pick('inCsv','fCsv',async t=>{try{const x=await importCsv(t);toast(`${x.n}건을 가져왔어요.${x.dup?` 이미 있는 ${x.dup}건은 건너뛰었어요.`:''}${x.bad?` 읽지 못한 ${x.bad}건은 뺐어요.`:''}`)}catch(e){toast(e.message==='형식'?'가계부에서 저장한 CSV 파일이 아니에요.':'가져오지 못했어요. 기록은 그대로예요.')}});
pick('inAll','fAll',async t=>{try{const go=await N.restore(t);swap(go,'백업의 기록으로 바꿀까요? 지금 폰에 있는 기록은 사라져요.')}catch{toast('전체 백업 파일이 아니에요.')}});
// 구글 드라이브: 안드로이드 파일 선택 화면으로 드라이브 안의 파일 하나를 골라 쓴다 (앱에 인터넷 권한이 없어도 된다)
let G={linked:false};
const when=t=>{const d=new Date(t);return `${d.getMonth()+1}월 ${d.getDate()}일 ${p2(d.getHours())}:${p2(d.getMinutes())}`};
async function gDraw(){G=await N.drive.status().catch(()=>({linked:false}));
  $('gS').textContent=G.linked?`‘${G.name}’에 연결됨 · `+(G.at?when(G.at)+' 백업':'아직 백업 전')+(G.failed?' · 마지막 자동 백업에 실패했어요. ‘지금 백업’을 눌러주세요.':''):'아직 연결하지 않았어요.';
  $('gNew').hidden=G.linked;$('gNow').hidden=$('gOff').hidden=$('gAl').hidden=!G.linked;$('gA').checked=!!G.auto}
const swap=(go,msg,keep)=>{toast(msg,()=>go().then(()=>keep?.()).then(()=>location.reload(),()=>toast('바꾸지 못했어요. 기록은 그대로예요.')),'바꾸기')};
$('gNew').onclick=async()=>{try{await N.drive.create('달력가계부_백업.json');toast2('드라이브에 백업했어요')}catch(e){if(e?.code!=='CANCELLED')toast2('백업하지 못했어요. 다시 해주세요.')}gDraw()};
$('gNow').onclick=async()=>{try{await N.drive.save();toast2('백업했어요')}catch{toast2('백업하지 못했어요. 드라이브에서 파일이 지워졌는지 확인하고, 연결을 끊었다가 다시 만들어주세요.')}gDraw()};
$('gGet').onclick=async()=>{let f;try{f=await N.drive.open()}catch(e){if(e?.code!=='CANCELLED')toast2('파일을 읽지 못했어요.');return}
  try{const go=await N.restore(f.data);swap(go,`‘${f.name}’의 기록으로 바꿀까요? 지금 폰에 있는 기록은 사라져요.`,()=>N.drive.keep(f.uri))}catch{toast2('가계부 백업 파일이 아니에요.')}};
$('gOff').onclick=async()=>{await N.drive.unlink();toast2('연결을 끊었어요. 드라이브의 백업 파일은 그대로 있어요.');gDraw()};
$('gA').onchange=e=>N.drive.auto(e.target.checked);
const toast2=m=>toast(m);
$('outAll').onclick=()=>N.backup('가계부_백업_'+today()+'.json').then(()=>{toast('백업 파일을 저장했어요')},()=>{});

$('toSms').onclick=()=>{$('ed').close();$('smX').value='';smR=[];smDraw(0);$('sm').showModal();$('smX').focus()};
$('smQ').onclick=()=>$('sm').close();$('sm').addEventListener('close',()=>smN++);$('smX').oninput=smRead;
$('smL').oninput=ev=>{const i=ev.target.closest('.sr')?.dataset.i,f=ev.target.dataset.f,e=smR[i];if(!e)return;
  if(f==='on'){e.on=ev.target.checked;ev.target.closest('.sr').classList.toggle('off',!e.on)}else if(f==='m')e.m=ev.target.value;else if(f==='a')e.a=amount(ev.target.value.trim())?.v||0;else[e.c,e.s]=ev.target.value.split('|');smBtn()};
$('smF').onsubmit=async ev=>{ev.preventDefault();const L=smR.filter(e=>e.on),bad=L.find(e=>!cat(e.c))?'카테고리를 고르지 않은 내역이 있어요.':L.find(e=>!(e.a>0&&e.a<1e12))?'금액을 확인해주세요.':'';
  if(bad||!L.length){$('smE').textContent=bad;$('smE').hidden=!bad;return}
  $('smS').disabled=true;let n=0;
  try{for(const e of L){const x={id:'',d:e.d,a:e.a,m:e.m.trim(),c:e.c,s:e.s,k:e.k,w:e.w,h:e.tm};await put(x);teach(x,{m0:e.m0,ctx:ctxOf(e.d,e.tm)});e.on=false;n++}$('sm').close();toast(n+'건 넣었어요')}
  catch(x){smR=smR.filter(e=>e.on||e.no);smDraw(0);$('smE').textContent=(n?n+'건은 넣었어요. ':'')+why(x);$('smE').hidden=false}};

// 소득 창
$('rD').innerHTML=Array.from({length:31},(_,i)=>`<option value="${i+1}">${i<30?i+1+'일':'말일'}</option>`).join('');
function rdHint(){const m=+ym.slice(5);$('rH').textContent=rid?`${m}월부터 바뀐 내용으로 이어져요. 지난달까지의 기록은 그대로예요.`:$('rR').checked?`${m}월부터 매달 자동으로 들어가요.`:`${m}월에만 들어가요.`}
function openRd(id,f){
  if(!recOK||!catsOK){toast('소득을 아직 불러오는 중이에요.');return}
  rid=id||null;rTouch=!!id;const w=id?ruleAt(rules.find(x=>x.id===id),ym):null,I=cats.filter(c=>c.inc);
  $('rC').innerHTML=I.map(c=>`<optgroup label="${esc(c.name)}">${(c.subs.length?c.subs:[{id:'',name:c.name}]).map(s=>`<option value="${esc(c.id+'|'+s.id)}">${esc((s.id?em(s):em(c))+c.name+(s.id?' › '+s.name:''))}</option>`).join('')}</optgroup>`).join('')+'<option value="|">미분류</option>';
  $('rdT').textContent=id?'매달 소득 고치기':'소득 추가';$('rM').value=f?f[0]:w?.m||'';$('rA').value=f?f[1]:w?w.a.toLocaleString('ko-KR'):'';$('rD').value=f?f[2]:w?.day||25;
  $('rC').value=f?f[3]:w?w.c+'|'+w.s:$('rC').options[0].value;if($('rC').selectedIndex<0)$('rC').value='|';
  $('rR').checked=f?f[4]:true;$('rRl').hidden=!!id;$('rX').hidden=!id;$('rX').textContent=+ym.slice(5)+'월부터 그만';$('rE').hidden=true;rdHint();$('rd').showModal();
}
$('incAdd').onclick=()=>openRd();$('rc').onclick=e=>{const b=e.target.closest('.row');if(b)openRd(b.dataset.r)};
$('rR').onchange=rdHint;$('rC').onchange=()=>rTouch=true;$('rN').onclick=()=>$('rd').close();
$('rM').oninput=()=>{if(rTouch)return;const g=guess($('rM').value,true);if(g){const o=g.c+'|'+(g.s||cat(g.c).subs[0]?.id||'');$('rC').value=o}};
$('rdF').onsubmit=async ev=>{ev.preventDefault();const a=amount($('rA').value.trim())?.v,[c,s2]=$('rC').value.split('|'),k=ym,v={m:$('rM').value.trim(),a,c,s:s2,day:+$('rD').value};
  if(!(a>0&&a<1e12)){$('rE').textContent='금액을 확인해주세요.';$('rE').hidden=false;return}
  try{
    if(rid){const id=rid;await setRules(rules.map(x=>x.id!==id?x:{...x,v:[...x.v.filter(y=>y.from<k),{from:k,...v}]}));if(raw.some(e=>e.id===REC+id))await col(k).doc(REC+id).delete();toast('매달 소득을 바꿨어요')}
    else if($('rR').checked){await addRule(v,k);toast('이제 매달 자동으로 들어가요')}
    else{await put({id:'',d:dayIn(k,v.day),a,m:v.m,c,s:s2,k:'in'});toast('소득을 기록했어요')}
    $('rd').close()}
  catch(x){$('rE').textContent=why(x);$('rE').hidden=false}};
$('rX').onclick=async()=>{const old=rules,to=pm(ym),id=rid;
  try{await setRules(rules.flatMap(x=>x.id!==id?[x]:x.from>to?[]:[{...x,to}]));$('rd').close();toast('이 달부터 들어가지 않아요',()=>setRules(old).catch(x=>toast(why(x))))}
  catch(x){$('rE').textContent=why(x);$('rE').hidden=false}};

// 카테고리 편집
const nid=()=>'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function cdDraw(focus){
  $('cdK').innerHTML=[['out','지출'],['in','소득']].map(([v,n])=>`<button type="button" data-v="${v}" aria-pressed="${cdk===v}">${n}</button>`).join('');
  const up=(i,j)=>`<button type="button" class="up" data-a="up" data-i="${i}"${j===undefined?'':` data-j="${j}"`} aria-label="위로">↑</button>`;
  $('cdL').innerHTML=copy.map((c,i)=>c.inc!==(cdk==='in')?'':`<div class="ce"><div><button type="button" class="c" data-a="color" data-i="${i}" aria-label="${esc(c.name)} 색 바꾸기"><span class="dot" style="background:${esc(c.color)}"></span></button><input id="n-${i}" data-i="${i}" value="${esc(c.name)}" maxlength="12" placeholder="큰 카테고리 이름" aria-label="큰 카테고리 이름" style="font-weight:700">${up(i)}<button type="button" class="x" data-a="del" data-i="${i}">삭제</button></div>${c.subs.map((s,j)=>`<div class="s"><input id="n-${i}-${j}" data-i="${i}" data-j="${j}" value="${esc(s.name)}" maxlength="12" placeholder="세부 이름" aria-label="세부 카테고리 이름">${up(i,j)}<button type="button" class="x" data-a="dels" data-i="${i}" data-j="${j}">삭제</button></div>`).join('')}<button type="button" class="add" data-a="adds" data-i="${i}">세부 카테고리 추가</button></div>`).join('');
  if(focus)$(focus)?.focus();
}
$('openCats').onclick=()=>{if(!catsOK){toast('카테고리를 아직 불러오는 중이에요.');return}copy=structuredClone(cats);cdk=fk;cdDraw();$('cd').showModal()};
$('cdL').oninput=e=>{const{i,j}=e.target.dataset;(j===undefined?copy[i]:copy[i].subs[j]).name=e.target.value};
$('cdL').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{a,i,j}=b.dataset,c=copy[i];
  if(a==='color')c.color=COL[(COL.indexOf(c.color)+1)%COL.length];
  if(a==='up'){const L=j===undefined?copy:c.subs;let x=+(j??i),y=x-1;if(j===undefined)while(y>=0&&copy[y].inc!==c.inc)y--;if(y>=0)[L[x],L[y]]=[L[y],L[x]]}
  if(a==='del')copy.splice(i,1);if(a==='dels')c.subs.splice(j,1);
  if(a==='adds')c.subs.push({id:nid(),name:''});
  cdDraw(a==='adds'?`n-${i}-${c.subs.length-1}`:'')};
$('cdA').onclick=()=>{copy.push({id:nid(),name:'',color:COL[copy.length%COL.length],inc:cdk==='in',subs:[]});cdDraw('n-'+(copy.length-1))};
$('cdK').onclick=e=>{const b=e.target.closest('button');if(b){cdk=b.dataset.v;cdDraw()}};
$('cdQ').onclick=$('cdN').onclick=()=>$('cd').close();$('cd').onclose=()=>copy=null;
$('cdF').onsubmit=async ev=>{ev.preventDefault();
  const list=copy.map(c=>({...c,name:c.name.trim(),subs:c.subs.map(s=>({id:s.id,name:s.name.trim()})).filter(s=>s.name)})).filter(c=>c.name);
  if(!list.length){toast('큰 카테고리가 하나는 있어야 해요.');return}
  try{await db.doc(`data/users/${uid}/settings`).set({v:2,cats:list});cats=list;if(fc!=='?'&&!cat(fc))fc=fs='';else if(!subOf(fc,fs))fs='';$('cd').close();draw();toast('카테고리를 저장했어요')}
  catch(x){$('cd').close();toast(why(x))}};
$('csv').onclick=async()=>{
  const q=s=>{s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
  const rows=[...items].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:byTime(a,b)).map(e=>[e.d,isIn(e)?'소득':'지출',cat(e.c)?.name||'미분류',subOf(e.c,e.s)?.name||'',e.m].map(q).join(',')+','+e.a+(pay.on?','+q(way(e.w)?.name||''):'')+','+tmOf(e));
  try{await downloads.save({filename:'가계부_'+ym+'.csv',data:'\ufeff날짜,구분,큰 카테고리,세부 카테고리,내용,금액'+(pay.on?',지출 방식':'')+',시간\n'+rows.join('\n')})}catch{toast('파일을 저장하지 않았어요.')}};

async function start(st){
  if(st?.ym){ym=st.ym;sel=st.sel;fk=st.fk||'out';cdk=st.cdk||fk;tab=st.tab||'cal';keep=st.keep||null;fc=st.fc;fs=st.fs;}
  draw();if(tab==='set')setOpen();
  const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):null;
  use('downloads')?.then?.(d=>{downloads=d;draw()});
  const[D,U]=await Promise.all([use('db'),use('user')]);uid=U?await U.id():null;
  if(!D||!uid){$('note').textContent=LedgerNative.failed()?'저장된 기록을 읽지 못했어요. 기록을 지키려고 입력을 막아두었어요. 앱을 완전히 닫았다가 다시 열어주세요.':'저장소를 열 수 없어요.';return}
  db=D;$('add').disabled=false;
  db.doc(`data/users/${uid}/settings`).onSnapshot(s=>{const x=s.data(),c=x?.cats;if(Array.isArray(c)&&c.length)cats=(x.v===2?c:[...DEF,...c.filter(y=>!OLD.test(y.id))]).map(y=>({...y,color:soft(y.color),inc:!!y.inc}));if(!s.metadata.fromCache)catsOK=true;draw();ruDraw();haDraw()},()=>{});
  db.doc(`data/users/${uid}/prefs`).onSnapshot(s=>{const v=s.data();if(v&&!s.metadata.hasPendingWrites&&document.activeElement!==$('pN')&&['mode','z','font','tone','face','nick'].some(k=>v[k]!==undefined&&v[k]!==pref[k])){applyPref(v);try{localStorage.setItem('pref',JSON.stringify(pref))}catch{}draw()}},()=>{});
  db.doc(`data/users/${uid}/learn`).onSnapshot(s=>{if(s.metadata.hasPendingWrites)return;if(s.data()?.map)learn=Object.fromEntries(Object.entries(s.data().map).map(([k,x])=>[k,mig(x)]));if(!s.metadata.fromCache)learnOK=true},()=>{});
  db.doc(`data/users/${uid}/recur`).onSnapshot(s=>{const L=s.data()?.list;rules=Array.isArray(L)?L.filter(x=>Array.isArray(x.v)&&x.from):[];if(!s.metadata.fromCache)recOK=true;build();draw()},()=>{});
  db.doc(`data/users/${uid}/autorules`).onSnapshot(s=>{const L=s.data()?.list;AR=Array.isArray(L)?L.filter(x=>x?.id&&x.c).map(norm):[];if(!s.metadata.fromCache)arOK=true;ruDraw()},()=>{});
  db.doc(`data/users/${uid}/pay`).onSnapshot(s=>{const p=s.data();pay={on:!!p?.on,list:Array.isArray(p?.list)?p.list.filter(x=>x?.id&&typeof x.name==='string'):[],cards:p?.cards||{}};if(!s.metadata.fromCache)payOK=true;pyDraw();draw()},()=>{});
  db.doc(`data/users/${uid}/repeat`).onSnapshot(s=>{const L=s.data()?.list;reps=Array.isArray(L)?L.filter(x=>x?.id&&['w','m','y'].includes(x.f)&&x.start&&Number.isFinite(x.a)).map(x=>({...x,m:String(x.m||'')})):[];if(!s.metadata.fromCache)repOK=true;build();draw()},()=>{});
  db.doc(`data/users/${uid}/habits`).onSnapshot(s=>{const x=s.data();hab={at:x?.at||0,n:x?.n||0,map:x?.map||{},off:Array.isArray(x?.off)?x.off:[]};if(!s.metadata.fromCache)habOK=true;haDraw()},()=>{});
  watch();
  if(st?.draft){openEd(st.draft);$('eM').value=st.ev[0];$('eA').value=st.ev[1];$('eD').value=st.ev[2]}
  if(st?.copy){copy=st.copy.map(y=>({...y,color:soft(y.color)}));catsOK=true;cdDraw();$('cd').showModal()}
  if(st?.sms!=null){$('smX').value=st.sms;$('sm').showModal();smRead()}
  if(st?.rf){recOK=catsOK=true;rules=st.rules;openRd(st.rid,st.rf)}
}
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({sms:$('sm').open?$('smX').value:null,ym,sel,fk,cdk,tab,keep,rid,rules,rf:$('rd').open?[$('rM').value,$('rA').value,$('rD').value,$('rC').value,$('rR').checked]:null,fc,fs,draft,ev:[$('eM').value,$('eA').value,$('eD').value],copy}));
hot?.ready?hot.ready(start):start(hot?.data);
}
