
function scene(name){
 const alt={story1:'Уставшая героиня заходит в кафе',story2:'Бариста предлагает героине кофе',story3:'Героиня смотрит на три стакана кофе в офисе',review:'Обед с кимчи-ччигэ',queue:'Очередь к ресторану',empty:'Витрина, в которой закончились десерты',bag:'Кофе и пакет навынос',takeout:'Кофе и пакет навынос',box:'Заказ в коробке',menu:'Открытое меню',pay:'Оплата картой',order:'Заказ у стойки'};
 return '<img decoding="async" class="art art-'+name+'" src="'+ART[name]+'" alt="'+escape(alt[name])+'">';
}
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const key='hanip-diary-v2';
const fresh=()=>({index:0,answers:{},done:false,ratings:{},seen:[],elapsed:0});
function restoreProgress(value){
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const finiteInt=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 const restored={days:tasks.map((list,dayIndex)=>{
  const old=object(value)&&Array.isArray(value.days)&&object(value.days[dayIndex])?value.days[dayIndex]:{};
  const clean=fresh();
  clean.index=finiteInt(old.index,0,list.length-1)?old.index:0;
  const answers=object(old.answers)?old.answers:{};
  for(const [key,raw] of Object.entries(answers)){
   const index=Number(key);
   if(!finiteInt(index,0,list.length-1)||!object(raw))continue;
   const task=list[index],entry={};
   const choices=task.type==='story'?task.question.o:task.o||task.rows;
   const choiceLimit=task.type==='taptext'?task.line.split('¦').length:choices?.length||0;
   if(finiteInt(raw.choice,0,choiceLimit-1))entry.choice=raw.choice;
   if(task.type==='story')entry.page=finiteInt(raw.page,0,task.pages.length)?raw.page:0;
   if(task.type==='match')entry.pairs=Array.isArray(raw.pairs)?[...new Set(raw.pairs.filter(i=>finiteInt(i,0,task.left.length-1)))]:[];
   if(task.type==='recall'&&(raw.rating===0||raw.rating===1))entry.rating=raw.rating;
   if(finiteInt(raw.attempts,0,100000))entry.attempts=raw.attempts;
   for(const flag of ['hinted','correctFirst','reveal'])if(typeof raw[flag]==='boolean')entry[flag]=raw[flag];
   if(raw.status==='skipped'||raw.status==='done'&&currentDone(task,entry))entry.status=raw.status;
   clean.answers[index]=entry;
  }
  clean.done=old.done===true&&Object.values(clean.answers).some(a=>a.status);
  clean.reviewing=old.reviewing===true;
  clean.reading=old.reading===true;
  clean.seen=Array.isArray(old.seen)?[...new Set(old.seen.filter(w=>typeof w==='string'&&D[w]))]:[];
  if(object(old.ratings))for(const key of ['0','1','2','3'])if(typeof old.ratings[key]==='boolean')clean.ratings[key]=old.ratings[key];
  return clean;
 })};
 if(finiteInt(value?.lastDay,0,tasks.length-1))restored.lastDay=value.lastDay;
 return restored;
}
let saved;try{saved=JSON.parse(localStorage.getItem(key))}catch{}
let state=restoreProgress(saved);
let view='home',di=0,matchLeft=-1,matchBad=-1,search='',returnView='home',translated=false,toastTimer,reviewing=false,pickMode=false,selectedWord=null;
const day=()=>state.days[di], task=()=>tasks[di][day().index];
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function escape(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function data(s){return encodeURIComponent(s).replace(/'/g,'%27')}function toast(t){clearTimeout(toastTimer);$('.toast')?.remove();let a=document.createElement('div');a.className='toast';a.textContent=t;document.body.appendChild(a);toastTimer=setTimeout(()=>a.remove(),3000)}
let tipTimer,tipAnchor,dialogAnchor,lastTipTime=0;
function hideTip(){clearTimeout(tipTimer);$('.wordtip')?.remove();tipAnchor?.classList.remove('lit');tipAnchor=null}
function closeSheet(){hideTip();modal.innerHTML='';document.body.style.overflow='';if(dialogAnchor?.isConnected)dialogAnchor.focus({preventScroll:true});dialogAnchor=null}
function wordSheet(k,surface='',context='',anchor=document.activeElement){
 const isg=k.startsWith('g:'),item=isg?G[k.slice(2)]:D[k];
 if(!item&&!context)return;
 hideTip();
 if(!isg&&anchor&&!anchor.closest('.dictrow')){
  tipAnchor=anchor;anchor.classList.add('lit');
  const tip=document.createElement('div');tip.className='wordtip';tip.setAttribute('role','status');
  tip.textContent=(surface||k)+' — '+(context||item[0])+(surface&&wordBase(surface)!==surface&&D[wordBase(surface)]?' · '+wordBase(surface):'');document.body.append(tip);
  const r=anchor.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))+'px';
  tip.style.top=Math.max(8,Math.min(innerHeight-h-8,r.top>=h+12?r.top-h-7:r.bottom+7))+'px';
  lastTipTime=performance.now();tipTimer=setTimeout(hideTip,3500);return;
 }
 dialogAnchor=anchor;
 modal.innerHTML=`<div class="sheetback" onclick="if(event.target===this)closeSheet()"><section class="sheet" role="dialog" aria-modal="true" aria-label="${isg?'Грамматическая памятка':'Словарь'}"><div class="row"><h2 class="spacer">${escape(isg?item[0]:k)}</h2><button class="iconbtn" aria-label="Закрыть" onclick="closeSheet()">${icon('x')}</button></div><p>${escape(isg?item[1]:context||item[0])}</p>${item&&isg?`<div class="example">${escape(item[2])}<br><span class="muted">${escape(item[3])}</span><br><br>${escape(item[4])}<br><span class="muted">${escape(item[5])}</span></div>`:item?.[1]?`<div class="example">${escape(item[1])}<br><span class="muted">${escape(item[2]||'')}</span></div>`:''}</section></div>`;
 document.body.style.overflow='hidden';modal.querySelector('button').focus();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
document.addEventListener('pointerdown',e=>{if(tipAnchor&&!tipAnchor.contains(e.target)&&!e.target.closest('.wordtip'))hideTip()});
window.addEventListener('scroll',()=>{if(performance.now()-lastTipTime>200)hideTip()},{passive:true});window.addEventListener('resize',hideTip);
function token(t,k,context=''){let plain=t.replace(/^[“"(]+|[.,!?…”)]+$/g,''),base=k||plain,targets=days[di].words;let cls=base.startsWith('g:')?' grammar':targets.some(w=>base===w||base===w+'하다')?' target':'';if(!base.startsWith('g:')&&!D[base]&&!context)return escape(t);return `<button class="tok${cls}" onclick="wordSheet(decodeURIComponent('${data(base)}'),decodeURIComponent('${data(t)}'),decodeURIComponent('${data(context)}'),this)">${escape(t)}</button>`}
function readingLine(line){ // split by markers; multiword entries use literal spaces before ~, normalize known phrases first
 const groupRe=/(한 잔|두 잔|세 잔|네 잔|할인해 드려요!”|것 같아서|한 말이|마시기로 했어요!”|가 본|먹을지 몰랐어요\.|가고 싶어요\.|두 시간이나|갈 거예요!)/g;
 let chunks=line.includes('¦')?line.split('¦'):line.replace(groupRe,m=>m.replace(/ /g,'\u00a0')).split(' ');return chunks.map(x=>{const [t,k,context]=x.split('~');let display=t.replace(/\u00a0/g,' ');if(!/[가-힣]/.test(display))return escape(display);let base=k?.replace(/\u00a0/g,' ')||display.replace(/^[“"(]+|[.,!?…”)]+$/g,'');if(!D[base]&&!base.startsWith('g:')&&!context){let clean=base.replace(/(은|는|이|가|을|를|에|도|랑|와|과|만)$/,'');if(D[clean])base=clean;else if(base==='하아')base='하아';}return token(display,base,context||'')}).join(' ')}
function nav(active){return `<nav class="nav"><button class="${active==='home'?'on':''}" onclick="home()">${icon('home')}Главная</button><button class="${active==='dict'?'on':''}" onclick="dict()">${icon('book')}Словарь</button></nav>`}const notes=[
 ['퇴근하고 싶어요.','Официальный девиз всех работающих людей.'],
 ['커피부터 마셔요.','Сначала кофе. Потом великие свершения.'],
 ['오늘도 출근해요?','Опять на работу? Что ж, корейский мы учим добровольно.'],
 ['오늘도 힘내세요!','Ещё немного, и можно будет жаловаться на жизнь на двух языках.'],
 ['조금만 더!','Пара заданий — и можно обратно к кофе.']
];
const now=new Date(),note=notes[Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)%notes.length];
function counts(i){const entries=Object.values(state.days[i].answers);return [entries.filter(x=>x.status==='done').length,entries.filter(x=>x.status==='skipped').length]}
const JART={
  "header": "./assets/header-002d4beedefd.webp",
  "cafe": "./assets/cafe-bb9e5f6887e2.webp",
  "bowl": "./assets/bowl-22c964f12000.webp",
  "store": "./assets/store-a5e62c9547e4.webp",
  "train": "./assets/train-004585accf9f.webp",
  "shopping": "./assets/shopping-f170735a0c0e.webp"
};
function drawHome(){
 let current=state.days.findIndex(x=>!x.done);if(current<0)current=1;
 if(Number.isInteger(state.lastDay)&&!state.days[state.lastDay].done&&Object.keys(state.days[state.lastDay].answers).length)current=state.lastDay;
 const d=days[current],p=state.days[current],n=tasks[current].length,progress=counts(current).reduce((a,b)=>a+b);
 app.innerHTML=`<section class="screen diary art-home">
 <header class="travel-mast personal-mast"><img decoding="async" src="${JART.header}" alt="" class="travel-panorama"><div class="personal-note"><img decoding="async" src="${POLISH.personalNote}" alt="" class="personal-paper"><div><h1 lang="ko">${personalMessage()[0]}</h1><p>${personalMessage()[1]}</p></div></div></header>
 <button class="continue-journal" onclick="resumeTopic(${current})"><img decoding="async" src="${JART.bowl}" alt=""><div class="continue-copy"><span class="eyebrow">${progress?'Продолжить путешествие':'Первая остановка'}</span><h2 lang="ko">${d.title}</h2><p>${d.ru}</p><div class="continue-progress"><div class="bar"><i style="width:${progress/n*100}%"></i></div><span>${progress} / ${n}</span></div></div><span class="play-journal" aria-hidden="true">▶</span></button>
 <div class="section-heading"><h2>Темы путешествия</h2><span>나의 여행</span></div>
 <div class="travel-topics">
 <button class="travel-topic available" onclick="start(0)"><img decoding="async" loading="lazy" src="${JART.store}" alt=""><h3 lang="ko">식당과 카페</h3><p>Рестораны и кафе</p><span class="topic-progress">${counts(0).reduce((a,b)=>a+b)} / ${tasks[0].length}</span></button>
 <button class="travel-topic" disabled><img decoding="async" loading="lazy" src="${JART.train}" alt=""><h3 lang="ko">교통</h3><p>Транспорт</p><span class="coming-soon">скоро</span></button>
 <button class="travel-topic" disabled><img decoding="async" loading="lazy" src="${JART.shopping}" alt=""><h3 lang="ko">쇼핑 · 숙소</h3><p>Покупки и жильё</p><span class="coming-soon">скоро</span></button>
 <button class="travel-topic available second-day" onclick="start(1)"><img decoding="async" loading="lazy" src="${JART.cafe}" alt=""><h3 lang="ko">${days[1].title}</h3><p>${days[1].ru} · день 2</p><span class="topic-progress">${counts(1).reduce((a,b)=>a+b)} / ${tasks[1].length}</span></button>
 </div>
 
 </section>${nav('home')}`;
}

function resetView(){closeSheet();translated=false;pickMode=false;selectedWord=null;matchLeft=-1;matchBad=-1}
function home(){view='home';reviewing=false;resetView();drawHome();window.scrollTo(0,0)}
function openTask(){armBack();view='train';resetView();renderTrain();window.scrollTo(0,0)}
function beginTopic(i){di=i;state.lastDay=i;save();reviewing=!!day().reviewing;if(day().done&&!reviewing&&!day().reading)result();else openTask()}

function answer(){let p=day(),i=p.index;return p.answers[i]||(p.answers[i]={})}function currentDone(t,a){if(t.type==='story')return a.page===t.pages.length&&a.choice===t.question.c;if(t.type==='match')return a.pairs?.length===t.left.length;if(t.type==='recall')return a.rating!==undefined;if(t.type==='read'||t.type==='readSign')return true;return a.choice===t.c}function signHTML(s,clickable=false){let render=x=>clickable?readingLine(x):escape(x);return `<div class="sign ${s[0]==='소소한 카페'?'chalk':'paper-sign'}" style="--sign-art:url('${s[0]==='소소한 카페'?ART.chalk:ART.notice}')"><div class="sign-copy"><div class="small">${render(s[0])}</div><div class="big">${render(s[1])}</div><div class="big accent">${render(s[2])}</div><div class="small">${render(s[3]||'')}</div></div></div>`}
function docHTML(title,rows,tap,a,t){return `<div class="doc"><h3>${escape(title)}</h3>${rows.map((r,i)=>tap?`<button class="docline tap ${a.choice===i?(i===t.c?'correct':'wrong'):''}" onclick="choose(${i})"><span>${escape(r[0])}</span><span>${escape(r[1])}</span></button>`:`<div class="docline"><span>${escape(r[0])}</span><span>${escape(r[1])}</span></div>`).join('')}</div>`}const imageLabels={menu:'Меню с блюдами и ценами',takeout:'Стакан и пакет навынос',pay:'Оплата картой у терминала'};
function options(t,a){return `<div class="opts ${t.imageOptions?'imageopts':''}">${t.o.map((o,i)=>`<button class="opt ${a.choice===i?(i===t.c?'correct':'wrong'):''}" onclick="choose(${i})" ${t.imageOptions?`aria-label="${imageLabels[o]}"`: ''} ${a.choice===t.c?'disabled':''}>${t.imageOptions?scene(o):escape(o)}${a.choice===i&&!t.imageOptions?(i===t.c?' ✓':' ×'):''}</button>`).join('')}</div>`}
function renderTrain(){hideTip();let t=task();if(!t){result();return}let a=answer(),p=day(),total=tasks[di].length,storyTask=t.type==='story',storyPage=a.page||0;if(storyTask)t=t.pages[storyPage]||t.question;let content='';if(t.type==='choice'){content=`<div class="prompt">${/[가-힣]/.test(t.p)&&t.p.length>30?readingLine(t.p):escape(t.p)}</div>${t.arts?`<div class="${t.arts.length>1?'artgrid':''}">${t.arts.map(scene).join('')}</div>`:''}${t.sign?signHTML(t.sign):''}${t.doc?docHTML(t.doc.title,t.doc.rows,false,a,t):''}${t.assoc?`<div class="card center"><div class="chips" style="justify-content:center">${t.assoc.map(x=>`<span class="chip">${escape(x)}</span>`).join('')}</div><div style="font-size:38px;color:var(--green);margin-top:8px">?</div></div>`:''}${t.kiosk?`<div class="kiosk" style="--kiosk-art:url('${ART.kiosk}')"><div class="kiosk-screen"><h3>${readingLine('주문 방법을 선택해 주세요.')}</h3>${options(t,a)}</div></div>`:options(t,a)}`;}else if(t.type==='tap'){content=`<div class="prompt">${escape(t.p)}</div>${docHTML(t.title,t.rows,true,a,t)}`;}else if(t.type==='taptext'){
 content=`<div class="prompt">${escape(t.p)}</div><div class="reading text-find">${pickMode?t.line.split('¦').map((x,i)=>`<button class="tok ${a.choice===i?(i===t.c?'correct':'wrong'):selectedWord===i?'selected':''}" onclick="selectWord(${i})">${escape(x.split('~')[0])}</button>`).join(' '):readingLine(t.line)}</div><div class="row find-controls"><button class="btn secondary" onclick="togglePick()">${pickMode?'Режим перевода':'Выбрать слово'}</button>${pickMode?`<button class="btn" onclick="choose(selectedWord)" ${selectedWord===null||a.choice===t.c?'disabled':''}>Проверить</button>`:''}</div>`;
}else if(t.type==='readSign'){content=`<div class="prompt">${escape(t.p)}</div>${signHTML(t.sign,true)}<button class="btn secondary full" onclick="translated=!translated;renderTrain()">${translated?'Скрыть перевод':'Открыть перевод'}</button>${translated?`<div class="translate">${escape(t.ru)}</div>`:''}`;}else if(t.type==='read'){content=`<article class="story-leaf"><header class="row story-title"><h2 class="spacer" lang="ko">${readingLine(t.title)}</h2><span class="muted">${t.page||''}</span></header>${storyTask?`<figure class="journal-scene"><img decoding="async" src="${[JART.cafe,POLISH.barista,POLISH.office][storyPage]}" alt="${['Героиня читает меню в кафе','Бариста передаёт три кофе той же героине','Героиня с тремя стаканами кофе за рабочим столом'][storyPage]}"><figcaption>서울에서의 작은 이야기 · ${storyPage+1}</figcaption></figure>`:scene(t.art)}${t.review?'<div class="row" style="margin-top:12px"><b>고양이집사</b><span class="spacer"></span><span style="color:#ba8235">★★★★★</span></div>':''}<div class="hintline">Нажми на подчёркнутое слово для перевода. Золотым выделена грамматика.</div><div class="reading">${t.lines.map((l,i)=>`<p>${readingLine(l)}</p>${i===1&&t.insertSign?signHTML(t.insertSign,true):''}`).join('')}</div><button class="btn secondary full" onclick="translated=!translated;renderTrain()">${translated?'Скрыть перевод':'Показать перевод текста'}</button>${translated?`<div class="translate">${escape(t.ru)}</div>`:''}</article>`;}else if(t.type==='match'){let pairs=a.pairs||[];content=`<div class="prompt">${escape(t.p)}</div><div class="matchgrid"><div class="opts" style="margin:0">${t.left.map((x,i)=>`<button class="opt ${pairs.includes(i)?'correct':matchLeft===i?'selected':''}" onclick="pickLeft(${i})" ${pairs.includes(i)?'disabled':''}>${escape(x)}</button>`).join('')}</div><div class="opts" style="margin:0">${t.right.map((x,i)=>`<button class="opt ${pairs.some(j=>t.map[j]===i)?'correct':matchBad===i?'wrong':''}" onclick="pickRight(${i})" ${pairs.some(j=>t.map[j]===i)?'disabled':''}>${escape(x)}</button>`).join('')}</div></div><button class="task-meaning-toggle" onclick="matchWordMeaning()">Аа · Слова задания</button><p class="muted" style="margin-top:10px">${pairs.length} / ${t.left.length} пар</p>`;}else if(t.type==='recall'){content=`<div class="prompt">${escape(t.p)}</div>${scene(t.art)}<p class="hintline center">Произнеси слово про себя или вслух.</p>${a.reveal?`<div class="card center"><h2 style="color:var(--green)">${token(t.word,t.word)}</h2><p>${escape(D[t.word][0])}</p><p class="muted">${escape(D[t.word][1]||'')}</p></div><div class="recall"><button class="btn secondary ${a.rating===0?'selected':''}" onclick="rateRecall(0)">Не вспомнила</button><button class="btn ${a.rating===1?'correct':''}" onclick="rateRecall(1)">Вспомнила</button></div>`:`<button class="btn secondary full" onclick="revealRecall()">Открыть ответ</button>`}`;}
let f=(t.type==='choice'||t.type==='tap'||t.type==='taptext')&&a.choice!==undefined?(a.choice===t.c?`<div class="feedback" role="status"><strong lang="ko">${a.hinted?'기억해요!':'잘했어요!'}</strong>${escape(t.f)}</div>`:`<div class="feedback err" role="status"><strong lang="ko">괜찮아요!</strong>Не совсем. Попробуй ещё раз или открой подсказку.<br><button class="link" onclick="showHint()">Показать ответ</button></div>`):t.type==='match'&&currentDone(t,a)?`<div class="feedback" role="status"><strong lang="ko">${a.hinted?'기억해요!':'잘했어요!'}</strong>${escape(t.f)}</div>`:'';
p.seen=[...new Set([...p.seen,...(t.learn||[])])];
const next=currentDone(t,a),progress=counts(di).reduce((sum,n)=>sum+n,0);
app.innerHTML=`<section class="screen training ${storyTask&&t.type==='read'?'story-screen':''} ${t.arts||t.imageOptions?'visual-task':''}"><div class="trainhead"><button class="iconbtn" aria-label="На главную" onclick="home()">${icon('home')}</button><div class="bar" role="progressbar" aria-label="Прогресс тренировки" aria-valuenow="${progress}" aria-valuemax="${total}"><i style="width:${progress/total*100}%"></i></div><span class="muted">${p.index+1}/${total}</span><button class="iconbtn" aria-label="Словарь" onclick="dict()">${icon('book')}</button></div>${content}${f}</section><div class="footer">
 <button class="btn secondary" onclick="previousTask()" ${p.index===0&&storyPage===0?'disabled':''}>Назад</button>
 <button class="btn secondary" onclick="skipTask()" ${reviewing||a.status==='done'||(next&&t.type!=='read'&&t.type!=='readSign')?'disabled':''}>Пропустить</button>
 <button class="btn" onclick="nextTask()" ${next?'':'disabled'}>${storyTask&&t.type==='read'&&storyPage+1===task().pages.length?'К вопросу':'Дальше'} →</button>
 </div>`;save()}
function selectWord(i){selectedWord=i;renderTrain()}
function togglePick(){pickMode=!pickMode;renderTrain()}
function activeTask(){let t=task();return t.type==='story'?t.question:t}
function choose(i){let a=answer(),t=activeTask();if(a.choice===t.c)return;a.choice=i;if(i===t.c)a.correctFirst=a.attempts===undefined;a.attempts=(a.attempts||0)+1;renderTrain()}function showHint(){let a=answer();a.choice=activeTask().c;a.hinted=true;renderTrain()}function pickLeft(i){matchLeft=i;matchBad=-1;renderTrain()}function pickRight(i){if(matchLeft<0){toast('Сначала выбери выражение слева.');return}let a=answer(),t=task();if(t.map[matchLeft]===i){a.pairs=[...(a.pairs||[]),matchLeft];matchLeft=-1;matchBad=-1}else{matchBad=i}renderTrain()}function revealRecall(){answer().reveal=true;renderTrain()}function rateRecall(r){answer().rating=r;renderTrain()}
function advance(status){
 const p=day(),a=answer(),t=task();a.status=status;
 const passed=t.type==='story'&&status==='skipped'?t.pages.slice(0,(a.page||0)+1).flatMap(x=>x.learn||[]):t.learn||[];
 p.seen=[...new Set([...p.seen,...(status==='done'||t.type==='story'?passed:[])])];
 if(reviewing||p.index===tasks[di].length-1){p.done=true;save();result();return}
 p.index++;save();openTask();
}
function nextTask(){
 const t=task(),a=answer();
 if(t.type==='story'&&(a.page||0)<t.pages.length){a.page=(a.page||0)+1;save();openTask();return}
 if(currentDone(t,a))advance('done');
}
function previousTask(){
 const p=day(),a=answer();
 if(task().type==='story'&&(a.page||0)>0){a.page--;save();openTask();return true}
 if(p.index===0)return false;
 if(reviewing){p.reviewing=false;p.reading=true;reviewing=false}
 p.index--;save();openTask();return true;
}
function reread(){
 const p=day();p.index=0;p.reading=true;p.reviewing=false;reviewing=false;
 for(const [index,a] of Object.entries(p.answers))if(tasks[di][index].type==='story')a.page=0;
 save();openTask();
}
function skipTask(){if(answer().status!=='done')advance('skipped')}
function revisit(i){day().index=i;day().reviewing=true;reviewing=true;save();openTask()}
function dict(){armBack();if(view!=='dict')returnView=view;closeSheet();view='dict';search='';renderDict();window.scrollTo(0,0)}function renderDict(){let words=[...new Set(days.flatMap(d=>d.words))];app.innerHTML=`<section class="screen"><div class="row"><button class="iconbtn" onclick="backDict()" aria-label="Назад">${icon('back')}</button><div><h2 style="color:var(--green)">나의 단어장</h2><p class="muted">Мой словарик · 12 основных слов</p></div></div><input class="search" id="search" placeholder="Найти слово или перевод" value="${escape(search)}" oninput="filterDict(this.value)"><div class="card" id="dictlist">${dictRows(words)}</div></section>${nav('dict')}`}
function dictRows(words){return words.filter(w=>!search||w.includes(search)||D[w][0].toLowerCase().includes(search.toLowerCase())).map(w=>`<div class="dictrow"><button onclick="wordSheet('${w}','','',this)"><strong>${w}</strong><br><span>${escape(D[w][0])}</span></button></div>`).join('')||'<p class="muted">Ничего не найдено.</p>'}function filterDict(s){search=s;$('#dictlist').innerHTML=dictRows(days.flatMap(d=>d.words))}function backDict(){if(returnView==='train')openTask();else if(returnView==='result')result();else if(returnView==='intro')intro(di);else home()}
const IART={
  "exterior": "./assets/exterior-8cb0e38b1cfe.webp",
  "letter": "./assets/letter-b78d1d1c9c38.webp",
  "rest": "./assets/rest-13d8d4712f1b.webp",
  "clipboard": "./assets/clipboard-2e3b5f97d502.webp",
  "stew": "./assets/stew-01a4216f495c.webp",
  "journal": "./assets/journal-404be92dc5b5.webp",
  "books": "./assets/books-2f614e3f9026.webp"
};
const topicNotes=[
 {short:'Начнём с базовых слов, которые постоянно встречаются в корейских кафе и ресторанах.',
  paragraphs:['Будем разбираться, как читать меню, понимать объявления о скидках и отличать заказ навынос от обычного заказа.','Не пытайся запомнить всё сразу. Эти слова ещё не раз встретятся в заданиях. Если что-то забудешь — нажми на слово и посмотри перевод.'],
  formats:['Вывески и объявления','Мини-история','Меню и заказ','Небольшие головоломки']},
 {short:'Продолжаем разбираться с ресторанной лексикой — от бронирования до самообслуживания.',
  paragraphs:['Посмотрим, как понять, можно ли забронировать столик, что делать, если блюдо закончилось, и почему за водой иногда приходится идти самостоятельно.','Часть слов из предыдущего дня снова встретится в заданиях. Если вчера что-то не запомнилось, сегодня будет ещё одна возможность.'],
  formats:['Терминал','Меню и чеки','Отзывы посетителей','Словарные задачи']}
];
function intro(i,wordsOnly=false){
 armBack();di=i;view='intro';resetView();reviewing=false;
 const d=days[i],p=day(),note=topicNotes[i],started=p.index>0||Object.keys(p.answers).length>0;
 app.innerHTML=`<section class="screen topic-intro">
 <header class="intro-top"><button class="iconbtn" onclick="home()" aria-label="На главную">${icon('back')}</button><strong lang="ko">한입 한국어</strong><span>День ${i+1}</span></header>
 <div class="intro-cover"><img decoding="async" src="${IART.exterior}" alt="Уютное корейское кафе с зелёной полосатой маркизой"><div class="intro-title"><p>오늘의 여행지</p><h1 lang="ko">${d.title}</h1><span>${d.ru}</span></div></div>
 <section class="intro-letter"><img decoding="async" src="${IART.letter}" alt="Девушка с кофе и кот у страницы дневника"><div><h2>О чём эта тема?</h2><p>${note.short}</p></div></section>
 <div class="intro-note">${note.paragraphs.map(p=>`<p>${p}</p>`).join('')}</div>
 <section class="vocabulary-note" id="topic-words"><h2>Слова темы</h2><p class="small-caption">Нажми на слово — откроется подсказка</p><div class="intro-vocab">${d.words.map(w=>`<button onclick="wordSheet('${w}','','',this)"><strong lang="ko">${w}</strong><span>${escape(D[w][0])}</span></button>`).join('')}</div></section>
 <section class="topic-formats"><h2>Сегодня тебя ждут</h2><div>${note.formats.map((f,j)=>`<div><img decoding="async" src="${[IART.journal,JART.cafe,IART.clipboard,IART.books][j]}" alt=""><span>${f}</span></div>`).join('')}</div></section>
 <button class="btn full intro-begin" onclick="beginTopic(${i})">${p.done?'Посмотреть результат':started?'Продолжить тренировку':'Начать тренировку'} <span>→</span></button>
 </section>`;
 window.scrollTo(0,0);
 if(wordsOnly)requestAnimationFrame(()=>document.getElementById('topic-words')?.scrollIntoView({block:'start'}));
}
function resumeTopic(i){
 const p=state.days[i];
 if(p.index>0||Object.keys(p.answers).length>0||p.done)beginTopic(i);else intro(i);
}
function start(i){intro(i)}
function missedTasks(){
 const indices=tasks[di].map((_,i)=>day().answers[i]?.status==='skipped'?i:-1).filter(i=>i>=0);
 dialogAnchor=document.activeElement;
 modal.innerHTML=`<div class="sheetback" onclick="if(event.target===this)closeSheet()"><section class="sheet" role="dialog" aria-modal="true" aria-label="Пропущенные задания">
 <div class="row"><h2 class="spacer">Вернёмся к заданиям?</h2><button class="iconbtn" onclick="closeSheet()" aria-label="Закрыть">${icon('x')}</button></div>
 <p class="muted">Выбери, с чего продолжить. Остальные ответы сохранятся.</p>
 ${indices.map(i=>`<button class="dayrow" onclick="closeSheet();revisit(${i})"><span class="daynum">${i+1}</span><span>${escape(tasks[di][i].title||tasks[di][i].pages?.[0].title||tasks[di][i].p||'Задание')}</span></button>`).join('')}
 </section></div>`;
 document.body.style.overflow='hidden';
}
function result(){
 armBack();view='result';reviewing=false;day().reviewing=false;day().reading=false;resetView();
 const p=day(),[done,skipped]=counts(di),words=[...new Set(days.flatMap(d=>d.words))].filter(w=>p.seen.includes(w));
 const missing=tasks[di].some((_,i)=>p.answers[i]?.status==='skipped');
 app.innerHTML=`<section class="screen journal-result">
 <header class="result-hero"><img decoding="async" src="${IART.rest}" alt="Девушка отдыхает с чашкой кофе в кафе, рядом спит кот"><button class="iconbtn" onclick="home()" aria-label="На главную">${icon('back')}</button></header>
 <section class="result-message"><h1 lang="ko">오늘은 여기까지!</h1><p>На сегодня достаточно. Немного поучили, немного продвинулись — теперь можно отдохнуть без чувства вины.</p></section>
 <section class="result-note"><div class="result-topic"><img decoding="async" src="${IART.clipboard}" alt=""><div><h2>${days[di].ru}</h2><p>День ${di+1} · <span lang="ko">${days[di].title}</span></p></div><img decoding="async" src="${IART.stew}" alt=""></div>
 <div class="result-counts"><div><strong>${done}</strong><span>выполнено</span></div><div><strong>${skipped}</strong><span>пропущено</span></div></div></section>
 ${words.length?`<section class="result-words"><h2>Слова, которые встретились</h2><p class="small-caption">Знакомились, встречали, вспоминали</p><div class="chips">${words.map(w=>`<button class="chip" onclick="wordSheet('${w}','','',this)">${w}</button>`).join('')}</div></section>`:''}
 <div class="result-buttons">${missing?'<button class="btn secondary" onclick="missedTasks()">Вернуться к пропущенному</button>':''}<button class="btn secondary" onclick="intro(di,true)">Посмотреть слова темы</button></div>
 <button class="btn full result-home" onclick="home()">${icon('home')} На главную</button>
 <details class="result-extra"><summary>Ещё немного?</summary><button class="link" onclick="reread()">Перечитать задания</button><button class="quiet" onclick="restart()">Пройти день заново</button><h3>Что понравилось?</h3><div class="ratings">${['Иллюстрации','Истории','Меню и вывески','Словесные задачи'].map((label,i)=>`<button class="${p.ratings[i]?'on':''}" aria-pressed="${!!p.ratings[i]}" onclick="rateFormat(${i})">${label}</button>`).join('')}</div></details>
 </section>`;
 save();window.scrollTo(0,0);
}


function rateFormat(i){let y=window.scrollY;day().ratings[i]=!day().ratings[i];result();window.scrollTo(0,y)}
function restart(){const ratings=day().ratings;state.days[di]={...fresh(),ratings};save();start(di)}
const backKey='hanipBack';
function armBack(){
 if(history.state?.[backKey]!=='current')history.pushState({[backKey]:'current'},'');
}
window.addEventListener('popstate',()=>{
 if(modal.innerHTML){closeSheet();armBack();return}
 if(view==='dict'){backDict();return}
 if(view==='train'){if(!previousTask())home();return}
 if(view==='result'||view==='intro'){home();return}
});
const POLISH={
  "barista": "./assets/barista-5f48957a9637.webp",
  "office": "./assets/office-b971761f3914.webp",
  "personalNote": "./assets/personalNote-79ac630d1370.webp",
  "chalkNew": "./assets/chalkNew-b8ebb79aa0f0.webp"
};
const personalMessages=[
 ['매일 일하고 매일 돈을 벌어요.','Работаем, зарабатываем, выживаем. А в свободное время зачем-то ещё и корейский учим.','work'],
 ['오늘도 출근해요?','Если работа сама себя не сделает, то корейский, к сожалению, тоже.','work'],
 ['퇴근하고 싶어요.','Пожалуй, одно из самых полезных выражений для работающего человека.','work'],
 ['커피가 필요해요.','Некоторым для счастья нужны деньги. Некоторым — отпуск. А сейчас, пожалуй, достаточно кофе.','any'],
 ['오늘은 아무것도 하기 싫어요.','Прекрасно понимаю. Давай немного позанимаемся и вернёмся к этому замечательному состоянию.','any'],
 ['월요일이 또 왔어요.','Понедельник снова пришёл. Его, как обычно, никто не приглашал.','monday'],
 ['돈은 어디에 있어요?','Работаем каждый день, а деньги почему-то обладают удивительной способностью исчезать.','work'],
 ['오늘도 살아남았어요!','Уже неплохой результат. Осталось немного корейского.','friday'],
 ['집에 가고 싶어요.','Универсальная фраза для любого рабочего дня.','work'],
 ['한국에 가고 싶어요.','Вот ради этого, собственно, мы всё и затеяли.','rest'],
 ['오늘도 힘내세요!','Сегодня необязательно совершать подвиги. Иногда достаточно просто сделать ещё один маленький шаг.','any'],
 ['왜 이렇게 피곤할까요?','Взрослая жизнь — это когда даже после отдыха хочется ещё немного отдохнуть.','rest'],
 ['조금만 더!','Будущая ты, которая сама заказывает еду в Сеуле, скажет тебе спасибо.','rest'],
 ['오늘은 좋은 일이 있을 거예요.','А если нет, то хотя бы несколько новых корейских слов.','rest']
];
function personalMessage(){
 const date=new Date(),stamp=[date.getFullYear(),date.getMonth()+1,date.getDate()].join('-');
 try{const old=JSON.parse(localStorage.getItem('hanip-message-v1')||'null');if(old?.stamp===stamp&&Number.isInteger(old.index)&&old.index>=0&&old.index<personalMessages.length)return personalMessages[old.index]}catch{}
 const day=date.getDay(),tag=day===1?'monday':day===5?'friday':day===0||day===6?'rest':'work';
 const pool=personalMessages.map((m,i)=>({m,i})).filter(x=>x.m[2]===tag||x.m[2]==='any');
 const serial=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const selected=pool[serial%pool.length];
 try{localStorage.setItem('hanip-message-v1',JSON.stringify({stamp,index:selected.i}))}catch{}
 return selected.m;
}
const meanings={
 '예약 확인':'проверка бронирования','예약 완료':'бронирование подтверждено','메뉴 추천':'рекомендация блюда',
 '직원이 추천해서':'потому что сотрудник порекомендовал','가격이 싸서':'потому что цена низкая','할인을 받아서':'потому что получил скидку',
 '아메리카노':'американо','치즈케이크':'чизкейк','카페라테':'кофе латте','미리 예약하세요':'бронируйте заранее',
 '맛없는 음식':'невкусная еда','포장 할인':'скидка на заказ навынос','오늘 휴무':'сегодня выходной',
 '오늘의 메뉴':'сегодняшнее меню','우리집 식당':'ресторан «Уриджип»','된장찌개':'суп с соевой пастой','제육볶음':'жареная острая свинина',
 '공깃밥 추가':'дополнительная порция риса','추천 · 김치찌개':'рекомендация — кимчи-ччигэ','물과 반찬은 셀프입니다.':'воду и закуски берите самостоятельно',
 '포장 주문 시 할인':'скидка при заказе навынос','시':'при; в случае','잔':'чашка, стакан (счётное слово)',
 '원':'вона, корейская валюта','명':'человек (счётное слово)','확인':'проверка; подтверждение','완료':'завершено; подтверждено',
 '주문 방법을 선택해 주세요.':'выберите способ заказа','우리집':'наш дом; здесь название ресторана',
 '직원이 추천한 김치찌개':'кимчи-ччигэ, который порекомендовал сотрудник','주말의 점심':'обед в выходной',
 '커피 한 잔만 주세요!':'дайте, пожалуйста, только одну чашку кофе!','물과':'вода и','반찬은':'закуски — тема предложения',
 '셀프입니다':'самообслуживание','오늘의':'сегодняшний','2명':'два человека','커피 두 잔 포장 시':'при заказе двух кофе навынос',
 '한 잔 무료!':'одна чашка бесплатно!','포장 주문 시':'при заказе навынос','소소한 카페':'кафе «Сосохан»','불가':'нельзя; недоступно','안녕하세요':'здравствуйте'
};
Object.entries(meanings).forEach(([key,value])=>{D[key]??=[value]});
const wordForms={
 '추천해서':'추천하다','추천한':'추천하다','선택해':'선택하다','주문하면':'주문하다','주문하려고':'주문하다',
 '주문했어요':'주문하다','주문해':'주문하다','할인을':'할인','받아서':'받다','싸서':'싸다','마셨어요':'마시다',
 '추천했어요':'추천하다','기다렸어요':'기다리다','맛있는':'맛있다','없어서':'없다','먹었어요':'먹다','예약하세요':'예약하다',
 '취소했어요':'취소하다','품절이에요':'품절','셀프예요':'셀프','메뉴를':'메뉴','포장했어요':'포장하다','마감입니다':'마감','가능합니다':'가능'
};
function wordBase(surface){
 const clean=surface.replace(/^[“"'(]+|[.,!?…”)♡♥]+$/g,'');
 if(D[clean])return clean;if(wordForms[clean])return wordForms[clean];
 for(const suffix of ['에서는','에서도','에서','으로','에는','에게','한테','부터','까지','입니다','이에요','예요','하고','은','는','이','가','을','를','에','도','랑','와','과','만']){
  if(clean.endsWith(suffix)){const base=clean.slice(0,-suffix.length);if(D[base])return base}
 }
 if(/^[\d,]+원$/.test(clean))return '원';if(/^\d+명$/.test(clean))return '명';return clean;
}
function phraseMeaning(text){
 const clean=text.replace(/^[“"'(]+|[.,!?…”)♡♥]+$/g,'');
 return (D[text]||D[clean])?.[0]||text.split(/\s+/).map(x=>D[wordBase(x)]?x+' — '+D[wordBase(x)][0]:null).filter(Boolean).join('; ');
}
function lookupPhrase(text,anchor){const value=phraseMeaning(text);if(value)wordSheet(wordBase(text),text,value,anchor)}
function readingLine(line){
 const groupRe=/(한 잔|두 잔|세 잔|네 잔|할인해 드려요!”|것 같아서|한 말이|마시기로 했어요!”|가 본|먹을지 몰랐어요\.|가고 싶어요\.|두 시간이나|갈 거예요!|해 주세요\.?)/g;
 const chunks=line.includes('¦')?line.split('¦'):line.replace(groupRe,m=>m.replace(/ /g,'\u00a0')).split(' ');
 return chunks.map(chunk=>{const [raw,key,context]=chunk.split('~'),display=raw.replace(/\u00a0/g,' ');
  return /[가-힣]/.test(display)?token(display,key?.replace(/\u00a0/g,' ')||wordBase(display),context||''):escape(display);
 }).join(' ');
}
function signHTML(s,clickable=false){
 return `<div class="sign ${s[0]==='소소한 카페'?'chalk':'paper-sign'}" style="--sign-art:url('${s[0]==='소소한 카페'?POLISH.chalkNew:ART.notice}')"><div class="sign-copy"><div class="small">${readingLine(s[0])}</div><div class="big">${readingLine(s[1])}</div><div class="big accent">${readingLine(s[2])}</div><div class="small">${readingLine(s[3]||'')}</div></div></div>`;
}
function docHTML(title,rows,tap,a,t){
 return `<div class="doc"><h3>${readingLine(title)}</h3>${rows.map((r,i)=>tap?
  `<div class="docline interactive-doc"><button class="docpick ${a.choice===i?(i===t.c?'correct':'wrong'):''}" onclick="choose(${i})"><span>${escape(r[0])}</span><span>${escape(r[1])}</span></button><button class="meaning-button" aria-label="Перевод: ${escape(r[0])}" onclick="lookupPhrase(decodeURIComponent('${data(r[0])}'),this)">Аа</button></div>`:
  `<div class="docline"><span>${readingLine(r[0])}</span><span>${readingLine(r[1])}</span></div>`
 ).join('')}</div>`;
}
function options(t,a){
 return `<div class="opts ${t.imageOptions?'imageopts':''}">${t.o.map((o,i)=>`<div class="option-item"><button class="opt ${a.choice===i?(i===t.c?'correct':'wrong'):''}" onclick="choose(${i})" ${t.imageOptions?`aria-label="${imageLabels[o]}"`:''} ${a.choice===t.c?'disabled':''}>${t.imageOptions?scene(o):escape(o)}${a.choice===i&&!t.imageOptions?(i===t.c?' ✓':' ×'):''}</button>${!t.imageOptions&&/[가-힣]/.test(o)?`<button class="meaning-button" aria-label="Перевод: ${escape(o)}" onclick="lookupPhrase(decodeURIComponent('${data(o)}'),this)">Аа</button>`:''}</div>`).join('')}</div>`;
}
function matchWordMeaning(){
 const t=task(),words=[...(t.left||[]),...(t.right||[])].filter(x=>/[가-힣]/.test(x));
 dialogAnchor=document.activeElement;
 modal.innerHTML=`<div class="sheetback" onclick="if(event.target===this)closeSheet()"><section class="sheet" role="dialog" aria-modal="true" aria-label="Слова задания"><div class="row"><h2 class="spacer">Слова задания</h2><button class="iconbtn" onclick="closeSheet()" aria-label="Закрыть">${icon('x')}</button></div><div class="task-glossary">${words.map(w=>`<p><strong lang="ko">${escape(w)}</strong><br>${escape(phraseMeaning(w))}</p>`).join('')}</div></section></div>`;
 document.body.style.overflow='hidden';
}


Object.assign(D,{'선택해 주세요':['выберите, пожалуйста'],'디저트':['десерт']});
function signHTML(s,clickable=false){
 const isChalk=s[0]==='소소한 카페';
 return `<div class="sign art-sign ${isChalk?'chalk':'paper-sign'}"><img decoding="async" class="sign-art" src="${isChalk?POLISH.chalkNew:ART.notice}" alt=""><div class="sign-copy"><div class="small">${readingLine(s[0])}</div><div class="big">${readingLine(s[1])}</div><div class="big accent">${readingLine(s[2])}</div><div class="small">${readingLine(s[3]||'')}</div></div></div>`;
}





home();

