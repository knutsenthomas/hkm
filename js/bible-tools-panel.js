// App-style tools UI. Existing BibleReader actions own navigation, enrollment and progress.
const labels = {
 no: {title:'Leseplaner', sub:'Et stille øyeblikk. Én dag om gangen.', mine:'Mine planer', find:'Finn planer', saved:'Lagret', completed:'Fullførte', search:'Søk etter planer, temaer eller bibelbøker', noPlans:'Ingen planer å vise her ennå.', start:'Start plan', resume:'Fortsett planen', days:'dager', day:'Dag', back:'Alle planer', info:'Om leseplanen', save:'Lagre til senere', unsave:'Fjern fra lagret', savedLocal:'Lagres i denne nettleseren.', login:'Logg inn for å synkronisere fremgangen din.', signIn:'Logg inn', progress:'Fremgang', today:'Dagens lesing', verses:'Les dagens vers', devotional:'Åpne dagens andakt', outline:'Oversikt over dager', sync:'Oppdater til dagens andakt', retry:'Prøv igjen', unavailable:'Leseplanene kunne ikke lastes.', close:'Lukk', selected:'Valgt', done:'Fullført', readAgain:'Les igjen', tools:'Min side & verktøy'},
 en: {title:'Reading plans', sub:'A quiet moment. One day at a time.', mine:'My plans', find:'Find plans', saved:'Saved', completed:'Completed', search:'Search plans, topics or Bible books', noPlans:'No plans to show here yet.', start:'Start plan', resume:'Continue plan', days:'days', day:'Day', back:'All plans', info:'About the plan', save:'Save for later', unsave:'Remove from saved', savedLocal:'Saved in this browser.', login:'Sign in to sync your progress.', signIn:'Sign in', progress:'Progress', today:'Today’s reading', verses:'Read today’s verses', devotional:'Open today’s devotional', outline:'Days overview', sync:'Update to today’s devotional', retry:'Try again', unavailable:'Reading plans could not be loaded.', close:'Close', selected:'Selected', done:'Completed', readAgain:'Read again', tools:'My page & tools'},
 es: {title:'Planes de lectura', sub:'Un momento de calma. Un día a la vez.', mine:'Mis planes', find:'Buscar planes', saved:'Guardados', completed:'Completados', search:'Buscar planes, temas o libros bíblicos', noPlans:'No hay planes para mostrar todavía.', start:'Iniciar plan', resume:'Continuar plan', days:'días', day:'Día', back:'Todos los planes', info:'Sobre el plan', save:'Guardar para después', unsave:'Quitar de guardados', savedLocal:'Se guarda en este navegador.', login:'Inicia sesión para sincronizar tu progreso.', signIn:'Iniciar sesión', progress:'Progreso', today:'Lectura de hoy', verses:'Leer los versículos de hoy', devotional:'Abrir el devocional de hoy', outline:'Resumen de días', sync:'Actualizar al devocional de hoy', retry:'Intentar de nuevo', unavailable:'No se pudieron cargar los planes.', close:'Cerrar', selected:'Seleccionado', done:'Completado', readAgain:'Leer de nuevo', tools:'Mi página y herramientas'}
};
const t = () => labels[document.documentElement.lang?.slice(0,2)] || labels.no;
const account = r => r.currentUser?.uid || null;
export const savedPlanKey = uid => uid ? 'pust_saved_plans_' + uid : 'pust_saved_plans';
export function readSavedPlans(storage, uid) {
 try { const a = JSON.parse(storage.getItem(savedPlanKey(uid)) || '[]'); return new Set(Array.isArray(a) ? a.filter(v => typeof v === 'string') : []); } catch { return new Set(); }
}
export function planState(plan, started, progress) {
 const total = Math.max(1, Number(plan.durationDays) || plan.days?.length || 1);
 const item = progress.get(plan.id);
 const count = Math.max(0, Math.min(total, Number(item?.completedDaysCount) || 0));
 return {total, count, percent: Math.round(count / total * 100), started: started.has(plan.id), completed: started.has(plan.id) && (item?.completed === true || count === total)};
}
export function filterPlans(plans, filter, saved, started, progress, query = '') {
 const q = query.trim().toLocaleLowerCase();
 return plans.filter(p => {
  const s = planState(p, started, progress);
  if (filter === 'mine' && (!s.started || s.completed)) return false;
  if (filter === 'saved' && !saved.has(p.id)) return false;
  if (filter === 'completed' && !s.completed) return false;
  return !q || [p.title, p.description, p.category, ...(p.days || []).map(d => d.verses)].filter(Boolean).join(' ').toLocaleLowerCase().includes(q);
 });
}
function node(tag, cls, value) {
 const n = document.createElement(tag); if (cls) n.className = cls; if (value != null) n.textContent = value; return n;
}
function icon(name) { const n = node('span','material-symbols-outlined',name); n.setAttribute('aria-hidden','true'); return n; }
function button(label, cls, handler, glyph) {
 const b = node('button',cls); b.type='button'; if(glyph) b.append(icon(glyph)); b.append(node('span','',label));
 b.addEventListener('click',handler); return b;
}
function cover(p, large=false) {
 const c=node('div','hkt-cover'+(large?' hkt-cover-large':'')); c.append(icon('auto_stories'));
 const src=p.imageUrl || p.image;
 if (typeof src==='string' && src) {
  try {const u=new URL(src,location.origin); if(u.protocol==='https:' || u.origin===location.origin) {
   const img=node('img'); img.alt=''; img.loading='lazy'; img.decoding='async'; img.referrerPolicy='no-referrer';
   img.addEventListener('error',()=>img.remove(),{once:true}); img.src=u.href;c.append(img);
  }} catch {}
 }
 return c;
}
function progressBar(p, label) {
 const w=node('div','hkt-progress'); const row=node('div','hkt-progress-meta');
 row.append(node('span','',t().progress),node('span','',p.percent+'% ('+p.count+'/'+p.total+')')); w.append(row);
 const track=node('div','hkt-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label',label);track.setAttribute('aria-valuenow',String(p.percent));track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');
 const fill=node('span','hkt-fill');fill.style.width=p.percent+'%';track.append(fill);w.append(track);return w;
}
function localized(p) {
 const cm=window.contentManager;
 if(typeof cm?.getLocalizedContentItem==='function'){
  try { const result={...p,...cm.getLocalizedContentItem(p),id:p.id}; return Array.isArray(result.days)&&result.days.length?result:p; } catch {}
 }
 return p;
}
function planUrl(id) { const url=new URL(location.pathname,location.origin);url.searchParams.set('plan',id);return url.href; }
function launch(reader, p, state, b, uid) {
 if(account(reader)!==uid) return;
 if (state.started || !uid) {location.assign(planUrl(p.id));return;}
 b.disabled=true;
 Promise.resolve(reader.enrollInPlan(p.id)).catch(()=>{b.title=t().unavailable;}).finally(()=>{b.disabled=false;});
}
export function renderPlanLibrary(reader, raw, started, progress) {
 const container=reader.dom.readingPlanContent;if(!container)return;
 const uid=account(reader), copy=t();
 const plans=raw.filter(p=>p?.id && Array.isArray(p.days) && p.days.length).map(localized);
 let saved=readSavedPlans(window.localStorage,uid), filter=plans.some(p=>{const s=planState(p,started,progress);return s.started&&!s.completed;})?'mine':'find', query='';
 const shell=node('div','hkt-library');const top=node('div','hkt-library-head');
 const heading=node('div');heading.append(node('h2','hkt-page-title',copy.title),node('p','hkt-sub',copy.sub));top.append(heading);
 const search=node('input','hkt-search');search.type='search';search.placeholder=copy.search;search.setAttribute('aria-label',copy.search);search.addEventListener('input',()=>{query=search.value;draw();});
 const tabs=node('div','hkt-filters');tabs.setAttribute('role','group');tabs.setAttribute('aria-label',copy.title);
 const list=node('div','hkt-plan-list');
 const login=node('div','hkt-signin');if(!uid){login.append(node('p','',copy.login));const a=node('a','hkt-text-link',copy.signIn);a.href='/minside/login.html';login.append(a);}
 const filterBtns={};
 for(const key of ['mine','find','saved','completed']){
  const b=button(copy[key],'hkt-filter',()=>{filter=key;query='';search.value='';draw();});filterBtns[key]=b;tabs.append(b);
 }
 shell.append(top,tabs,search);if(!uid)shell.append(login);shell.append(list);
 const toggle=(p,b)=>{
  if(account(reader)!==uid)return;
  const next=new Set(saved);if(next.has(p.id))next.delete(p.id);else next.add(p.id);
  try{localStorage.setItem(savedPlanKey(uid),JSON.stringify([...next]));saved=next;}
  catch{b.title=copy.unavailable;return;}
  b.setAttribute('aria-pressed',String(saved.has(p.id)));b.setAttribute('aria-label',saved.has(p.id)?copy.unsave:copy.save);b.title=b.getAttribute('aria-label');b.classList.toggle('is-saved',saved.has(p.id));
  if(filter==='saved'&&!saved.has(p.id))draw();
 };
 function saveButton(p) {const b=button('','hkt-icon-btn',()=>toggle(p,b),'bookmark');b.setAttribute('aria-label',saved.has(p.id)?copy.unsave:copy.save);b.title=b.getAttribute('aria-label');b.setAttribute('aria-pressed',String(saved.has(p.id)));b.classList.toggle('is-saved',saved.has(p.id));return b;}
 function detail(p){
  if(account(reader)!==uid)return;
  const s=planState(p,started,progress), body=node('div','hkt-library hkt-detail');
  const back=button(copy.back,'hkt-text-link',()=>{container.replaceChildren(shell);draw();},'arrow_back');
  const head=node('div','hkt-detail-head');head.append(back,saveButton(p));body.append(head,cover(p,true),node('h2','hkt-page-title',p.title),node('p','hkt-sub',s.total+' '+copy.days));
  if(s.started)body.append(progressBar(s,p.title));
  const go=button(s.completed?copy.readAgain:s.started?copy.resume:copy.start,'hkt-primary',()=>launch(reader,p,s,go,uid),'menu_book');
  body.append(go,node('h3','hkt-section-title',copy.info),node('p','hkt-description',p.description||''));
  const outline=node('div','hkt-days');outline.append(node('h3','hkt-section-title',copy.outline));
  for(const d of p.days){const b=button(copy.day+' '+d.dayNumber+' · '+(d.verses||''),'hkt-day-row',()=>reader.showDayVerses(d.verses),'menu_book');outline.append(b);}
  body.append(outline,node('p','hkt-sub',copy.savedLocal));container.replaceChildren(body);back.focus();
 }
 function draw(){
  if(account(reader)!==uid)return;
  for(const [k,b] of Object.entries(filterBtns))b.setAttribute('aria-pressed',String(k===filter));
  list.replaceChildren();
  const shown=filterPlans(plans,filter,saved,started,progress,query);
  if(!shown.length){const empty=node('div','hkt-empty');empty.append(icon('auto_stories'),node('p','',copy.noPlans));if(filter!=='find')empty.append(button(copy.find,'hkt-primary',()=>{filter='find';query='';search.value='';draw();}));list.append(empty);return;}
  if(filter==='saved')list.append(node('p','hkt-sub',copy.savedLocal));
  if(filter==='find'&&!query){
   const feature=node('div','hkt-featured');feature.setAttribute('aria-label',copy.find);
   for(const p of shown.slice(0,5)){const b=node('button','hkt-feature');b.type='button';b.append(cover(p,true),node('strong','',p.title),node('span','hkt-sub',planState(p,started,progress).total+' '+copy.days));b.addEventListener('click',()=>detail(p));feature.append(b);}list.append(feature);
  }
  for(const p of shown){const s=planState(p,started,progress);const row=node('article','hkt-plan-row');const open=node('button','hkt-plan-open');open.type='button';open.append(cover(p));const meta=node('div','hkt-plan-meta');meta.append(node('span','hkt-sub',s.total+' '+copy.days),node('strong','',p.title));if(s.started)meta.append(progressBar(s,p.title));open.append(meta);open.addEventListener('click',()=>detail(p));row.append(open,saveButton(p));list.append(row);}
 }
 container.replaceChildren(shell);draw();
}
export function renderActivePlan(reader,userPlan,raw,config) {
 const c=reader.dom.readingPlanContent;if(!c)return;
 const uid=account(reader),copy=t(),p=localized(raw),days=p.days || [];
 const {currentDayNum,totalDays,expectedDay}=config;
 const complete=new Set((userPlan.completedDays||[]).map(Number));
 const s={total:totalDays,count:complete.size,percent:Math.min(100,Math.round(complete.size/Math.max(1,totalDays)*100))};
 let day=days.find(d=>Number(d.dayNumber)===Number(currentDayNum))||days[0];
 const wrap=node('div','hkt-library hkt-active');
 const head=node('div','hkt-detail-head');head.append(button(copy.back,'hkt-text-link',()=>reader.showAvailablePlans(),'arrow_back'),node('span','hkt-kicker',copy.mine));
 wrap.append(head,cover(p,true),node('h2','hkt-page-title',p.title),node('p','hkt-description',p.description||''),progressBar(s,p.title));
 const daily=node('div','hkt-daily');const outline=node('div','hkt-days');const selectors=node('div','hkt-day-grid');outline.append(node('h3','hkt-section-title',copy.outline),selectors);
 function display(){
  if(account(reader)!==uid||!day)return;
  daily.replaceChildren(node('p','hkt-kicker',copy.day+' '+day.dayNumber),node('h3','hkt-section-title',day.verses||copy.today));
  if(complete.has(Number(day.dayNumber)))daily.append(node('p','hkt-sub',copy.done));
  if(day.verses)daily.append(button(copy.verses,'hkt-primary',()=>reader.showDayVerses(day.verses),'menu_book'));
  if(p.id)daily.append(button(copy.devotional,'hkt-secondary',()=>reader.openDevotionalWizard(p.id,Number(day.dayNumber)),'auto_stories'));
  if(p.id && Number(day.dayNumber)===Number(currentDayNum) && currentDayNum<expectedDay)daily.append(button(copy.sync+' ('+copy.day+' '+expectedDay+')','hkt-secondary',()=>reader.syncToExpectedDay(p.id,expectedDay),'sync'));
  selectors.replaceChildren();for(const d of days){const number=Number(d.dayNumber),selected=number===Number(day.dayNumber);const b=button(String(number),'hkt-day-chip',()=>{day=d;display();selectors.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});},complete.has(number)?'check':null);b.setAttribute('aria-label',copy.day+' '+number+(complete.has(number)?', '+copy.done:''));b.setAttribute('aria-pressed',String(selected));selectors.append(b);}
 }
 wrap.append(daily,outline);c.replaceChildren(wrap);display();
}
// Preserve the existing tab click handlers and existing renderer nodes.
export function initToolsPanel() {
 const panel=document.getElementById('bible-nav-right');if(!panel||panel.dataset.hktReady)return;
 panel.dataset.hktReady='true';panel.setAttribute('role','region');panel.setAttribute('aria-label',t().tools);
 const tabs=[...panel.querySelectorAll('.tabs-header .tab-btn')];const ids=['bookmarks-list','history-list','related-list','notes-list','tab-reading-plan-content'];
 const header=panel.querySelector('.tabs-header');header?.setAttribute('role','tablist');header?.setAttribute('aria-label',t().tools);
 const close=panel.querySelector('.close-sidebar-btn');close?.setAttribute('aria-label',t().close);
 let returnFocus=null,wasOpen=false;
 function sync(){
  const isOpen=panel.classList.contains('active');
  const focusWasInPanel=panel.contains(document.activeElement);
  panel.inert=!isOpen; panel.setAttribute('aria-hidden',String(!isOpen));
  for(let i=0;i<tabs.length;i++){const b=tabs[i],selected=b.classList.contains('active');b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;const p=document.getElementById(ids[i]);if(p){p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);}}
  if(isOpen&&!wasOpen){returnFocus=document.activeElement;close?.focus({preventScroll:true});}
  if(!isOpen&&wasOpen&&focusWasInPanel){if(returnFocus instanceof HTMLElement&&!panel.contains(returnFocus))returnFocus.focus({preventScroll:true});else document.getElementById('hka-more')?.focus({preventScroll:true});}
  wasOpen=isOpen;
 }
 tabs.forEach((b,i)=>{b.setAttribute('role','tab');b.setAttribute('aria-controls',ids[i]);b.setAttribute('aria-label',b.title);let label=b.querySelector('.hkr-tab');if(!label){label=node('span','hkr-tab',b.title);b.append(label);}label.classList.add('hkt-tab-label');b.addEventListener('keydown',e=>{
  let index=null;if(e.key==='ArrowRight')index=(i+1)%tabs.length;if(e.key==='ArrowLeft')index=(i+tabs.length-1)%tabs.length;if(e.key==='Home')index=0;if(e.key==='End')index=tabs.length-1;
  if(index!==null){e.preventDefault();tabs[index].click();tabs[index].focus();}else if(e.key==='Enter'||e.key===' '){e.preventDefault();b.click();}
 });});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('.hka-sheet-root.open,.hkm-devotional-overlay')){e.stopPropagation();close?.click();}});
 const stateObs=new MutationObserver(sync);stateObs.observe(panel,{attributes:true,attributeFilter:['class']});for(const b of tabs)stateObs.observe(b,{attributes:true,attributeFilter:['class']});
 const decorate=()=>{for(const row of panel.querySelectorAll('.nav-sidebar-item,.note-sidebar-item,.cross-ref-item-sidebar,.hkm-rp-day-item')){
  if(row.dataset.hktKeyboard)continue;row.dataset.hktKeyboard='true';row.tabIndex=0;row.setAttribute('role','button');row.addEventListener('keydown',e=>{if(e.target===row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();row.click();}});
  for(const del of row.querySelectorAll('.remove-btn,.delete-note-btn')){del.tabIndex=0;del.setAttribute('role','button');del.setAttribute('aria-label',document.documentElement.lang==='en'?'Delete':document.documentElement.lang==='es'?'Eliminar':'Slett');del.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();del.click();}});}
 }};
 const obs=new MutationObserver(decorate);obs.observe(panel.querySelector('.tabs-content'),{childList:true,subtree:true});decorate();sync();
}

// The event path is stable even if a plan click replaces its own DOM before bubbling.
export function clickInsideToolsPanel(event, panel) {
 return Boolean(event.composedPath?.().includes(panel) || panel.contains(event.target));
}
