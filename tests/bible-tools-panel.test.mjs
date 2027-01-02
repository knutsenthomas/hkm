import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {planDetailUrl,canonicalPlanLocation,isBiblePlanEmbed} from '../js/plan-detail-route.js';
import {savedPlanKey,readSavedPlans,planState,filterPlans,renderPlanLibrary,renderActivePlan,initToolsPanel,clickInsideToolsPanel} from '../js/bible-tools-panel.js';

const plans=[{id:'a',title:'Wisdom',description:'Daily reflection',days:[{dayNumber:1,verses:'Proverbs 1'},{dayNumber:2,verses:'Proverbs 2'}]},{id:'b',title:'Faith',days:[{dayNumber:1,verses:'John 1'}]},{id:'c',title:'Hope',days:[{dayNumber:1,verses:'Romans 1'}]}];
const started=new Set(['a','b']), progress=new Map([['a',{completedDaysCount:1}],['b',{completedDaysCount:1}]]);
function setup(lang='no'){
 const dom=new JSDOM('<!doctype html><html lang="'+lang+'"><body><button id="hka-more">Tools</button><aside id="bible-nav-right"><button class="close-sidebar-btn">Close</button><div class="tabs-header">'+['bookmarks','history','related','notes','reading-plan'].map((id,i)=>'<div id="tab-btn-'+id+'" class="tab-btn '+(i===0?'active':'')+'" title="'+id+'"></div>').join('')+'</div><div class="tabs-content">'+['bookmarks-list','history-list','related-list','notes-list','tab-reading-plan-content'].map(id=>'<div id="'+id+'"></div>').join('')+'</div></aside></body></html>',{url:'https://example.test/bibel'});
 for(const key of ['window','document','localStorage','location','HTMLElement','MutationObserver'])globalThis[key]=key==='window'?dom.window:dom.window[key];
 const panel=document.getElementById('bible-nav-right');const tabs=[...panel.querySelectorAll('.tab-btn')];tabs.forEach(b=>b.onclick=()=>{tabs.forEach(n=>n.classList.remove('active'));b.classList.add('active')});panel.querySelector('.close-sidebar-btn').onclick=()=>panel.classList.remove('active');
 return {dom,container:document.getElementById('tab-reading-plan-content'),panel};
}
test('Plan categories are based on genuine progress and saved IDs',()=>{
 assert.deepEqual(filterPlans(plans,'mine',new Set(),started,progress).map(p=>p.id),['a']);
 assert.deepEqual(filterPlans(plans,'completed',new Set(),started,progress).map(p=>p.id),['b']);
 assert.deepEqual(filterPlans(plans,'saved',new Set(['c']),started,progress).map(p=>p.id),['c']);
 assert.deepEqual(filterPlans(plans,'find',new Set(),started,progress,'romans').map(p=>p.id),['c']);
 assert.equal(planState(plans[0],started,progress).percent,50);
});
test('Saved plan IDs are private to the account/browser, malformed state ignored',()=>{
 setup();localStorage.setItem(savedPlanKey('user1'),'["a"]');localStorage.setItem(savedPlanKey('user2'),'{"bad":1}');
 assert.deepEqual([...readSavedPlans(localStorage,'user1')],['a']);
 assert.equal(readSavedPlans(localStorage,'user2').size,0);assert.equal(readSavedPlans(localStorage,null).size,0);
});
test('Plan library renders live state, search, save and detail, no enrollment on browse',()=>{
 const {container,panel}=setup();panel.classList.add('active');panel.querySelector('#tab-btn-reading-plan').click();let calls=[];const reader={dom:{readingPlanContent:container},currentUser:{uid:'test'},enrollInPlan:id=>calls.push(id),showDayVerses:x=>calls.push(x)};
 renderPlanLibrary(reader,plans,started,progress);assert.match(container.textContent,/Wisdom/);assert.doesNotMatch(container.textContent,/Faith/);
 container.querySelectorAll('.hkt-filter')[1].click();assert.match(container.textContent,/Faith/);
 const search=container.querySelector('input');search.value='Romans';search.dispatchEvent(new window.Event('input'));assert.match(container.textContent,/Hope/);assert.doesNotMatch(container.textContent,/Wisdom/);
 container.querySelector('.hkt-icon-btn').click();assert.deepEqual([...readSavedPlans(localStorage,'test')],['c']);
 container.querySelectorAll('.hkt-filter')[2].click();assert.match(container.textContent,/Hope/);
 container.querySelector('.hkt-plan-open').click();assert.equal(container.querySelector('iframe').src,'https://example.test/leseplan-detaljer?id=c&embed=bible');
 assert.equal(calls.length,0);assert.equal(container.querySelector('a').href,'https://example.test/leseplan-detaljer?id=c');container.querySelector('.hkt-plan-frame-nav button').click();assert.ok(container.querySelector('.hkt-plan-list'));
});
test('Active plan opens same localized canonical detail at the selected day, only when visible',async()=>{
 const {container,panel}=setup('es');let calls=[];const userPlan={completedDays:[1]};const reader={dom:{readingPlanContent:container},showAvailablePlans:()=>calls.push('browse')};
 renderActivePlan(reader,userPlan,plans[0],{currentDayNum:2,totalDays:2,expectedDay:2});
 assert.equal(container.querySelector('iframe').getAttribute('src'),null);
 panel.classList.add('active');panel.querySelector('#tab-btn-reading-plan').click();await new Promise(r=>setTimeout(r,0));
 assert.equal(container.querySelector('iframe').src,'https://example.test/es/detalles-plan-lectura?id=a&embed=bible#dag-2');
 assert.equal(container.querySelector('a').href,'https://example.test/es/detalles-plan-lectura?id=a#dag-2');
 assert.deepEqual(userPlan,{completedDays:[1]});assert.equal(calls.length,0);
 container.querySelector('.hkt-plan-frame-nav button').click();assert.deepEqual(calls,['browse']);
});
test('Canonical route, embed guard and share/login location are safe and localized',()=>{
 const u=planDetailUrl('https://example.test','en','a&b#c',3,true);
 assert.equal(u.pathname,'/en/reading-plan-details');assert.equal(u.searchParams.get('id'),'a&b#c');assert.equal(u.hash,'#dag-3');
 const canonical=canonicalPlanLocation({href:u.href});assert.equal(canonical.searchParams.has('embed'),false);assert.equal(canonical.hash,'#dag-3');
 const win={location:{origin:'https://example.test',search:'?embed=bible'},parent:{location:{origin:'https://example.test'}},top:{}};win.self=win;
 assert.equal(isBiblePlanEmbed(win),true);win.parent.location.origin='https://other.test';assert.equal(isBiblePlanEmbed(win),false);win.top=win;assert.equal(isBiblePlanEmbed(win),false);
});
test('Tool tabs expose correct roles, keyboard switch and restore open state',async()=>{
 const {panel}=setup();initToolsPanel();assert.equal(panel.getAttribute('aria-hidden'),'true');
 document.getElementById('hka-more').focus();panel.classList.add('active');await new Promise(r=>setTimeout(r,0));assert.equal(panel.getAttribute('aria-hidden'),'false');
 const tab=panel.querySelector('.tab-btn');tab.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await new Promise(r=>setTimeout(r,0));
 assert.equal(panel.querySelector('#tab-btn-history').getAttribute('aria-selected'),'true');
 panel.querySelector('.close-sidebar-btn').click();await new Promise(r=>setTimeout(r,0));assert.equal(panel.getAttribute('aria-hidden'),'true');
});

test('Click inside replaced plan view is not incorrectly treated as outside',()=>{
 const {panel,container}=setup(); const control=document.createElement('button'); container.append(control);
 let inside=false, outside=true;control.addEventListener('click',()=>container.replaceChildren());
 document.addEventListener('click',e=>{if(e.target===control)inside=clickInsideToolsPanel(e,panel);else outside=clickInsideToolsPanel(e,panel);});
 control.click();document.getElementById('hka-more').click();assert.equal(inside,true);assert.equal(outside,false);
});
