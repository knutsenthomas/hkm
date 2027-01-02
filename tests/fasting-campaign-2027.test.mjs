import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FASTING_PLAN_ID, fastingPdf, fastingSpanishDays, fastingSpanishMetadata, alignFastingSpanish } from '../js/fasting-campaign-2027.js';

const baseDays = Array.from({length:21}, (_,i)=>({dayNumber:i+1, verses:'Matteus '+(i+1)+':1', resources:[{url:'/test',title:'Resurs'}], dayId:'d'+(i+1), prayerFocus:'Norsk'}));
const stale = {id:FASTING_PLAN_ID, title:'Viejo', description:'Vieja descripción', days:baseDays.map(d=>({...d, title:'Viejo',prayerFocus:'Hambre de Dios', resources:[{url:'/test',title:'Recurso'}]})), progressKey:'same'};
test('the campaign has a distinct digital PDF in each language and no generic fallback', () => {
  const ids=['77f0ae24-0f07-fc56-99f6-fd8d15e6170a','e90a7224-9379-8d97-cf4b-01e52eb71d46','78170401-2353-2a27-e3fb-527b1b2ff6ed'];
  ['no','en','es'].forEach((l,i)=>{
    const item=fastingPdf(FASTING_PLAN_ID,l);
    assert.equal(item.url,'https://hiskingdomdesigns.no/produkt/'+ids[i]);
    assert.match(item.label,/PDF/);
    assert.match(item.detail,/PDF/);
  });
  assert.equal(fastingPdf('other-plan','es'),null);
  assert.equal(fastingPdf(FASTING_PLAN_ID,'fr'),null);
});
test('the Spanish landing and plan have the same 21 titles; each has a devotional, step and three prayer points', () => {
  const landing=readFileSync(new URL('../es/ayuno.html',import.meta.url),'utf8');
  const titles=[...landing.matchAll(/<li><span>\d+<\/span>([^<]+)<\/li>/g)].map(m=>m[1]);
  assert.deepEqual(titles,fastingSpanishDays.map(d=>d.title));
  assert.equal(fastingSpanishDays.length,21);
  fastingSpanishDays.forEach((d,i)=>{
    assert.equal(d.dayNumber,i+1);
    assert.match(d.prayerFocus,/<p><strong>Paso de hoy:<\/strong> [^<]+<\/p>/);
    assert.match(d.prayerFocus,/<p><strong>Ora por<\/strong><\/p>/);
    assert.equal((d.prayerFocus.match(/<li>/g)||[]).length,3);
    assert.ok(d.prayerFocus.length>150);
  });
  assert.deepEqual(fastingSpanishMetadata.introduction.structure.map(s=>s.range),['Días 1–7','Días 8–14','Días 15–21']);
});
test('replaces stale ES text after localization, preserving Bible references, IDs, translated resources and progress identity', () => {
  const origJSON = JSON.stringify(stale);
  const out = alignFastingSpanish(stale,{days:baseDays},'es');
  assert.equal(out.id,FASTING_PLAN_ID);
  assert.equal(out.progressKey,'same');
  assert.equal(out.days[0].title,'Primero el reino de Dios');
  assert.equal(out.days[6].title,'Volver a casa');
  assert.equal(out.days[20].title,'Él lo completará');
  out.days.forEach((d,i)=>{
    assert.equal(d.dayId,baseDays[i].dayId);
    assert.equal(d.verses,baseDays[i].verses);
    assert.equal(d.prayerFocus,fastingSpanishDays[i].prayerFocus);
    assert.equal(d.resources[0].title,'Recurso');
  });
  assert.equal(JSON.stringify(stale),origJSON);
});
test('unrelated plans, NO and EN, and incomplete day data stay unchanged', () => {
  for (const lang of ['no','en']) assert.equal(alignFastingSpanish(stale,{days:baseDays},lang),stale);
  const other={...stale,id:'other-plan'};
  assert.equal(alignFastingSpanish(other,{days:baseDays},'es'),other);
  assert.equal(alignFastingSpanish(stale,{days:baseDays.slice(0,20)},'es'),stale);
  const duplicate=baseDays.map((d,i)=>i===20?{...d,dayNumber:20}:d);
  assert.equal(alignFastingSpanish(stale,{days:duplicate},'es'),stale);
});
test('viewer applies campaign text after supplementary localized days and uses campaign PDF before scalar override', () => {
  const src=readFileSync(new URL('../js/plan-view.js',import.meta.url),'utf8');
  assert.ok(src.indexOf("siteContent/readingPlanTranslations/items/") < src.indexOf('plan = alignFastingSpanish(plan, raw, LANG);'));
  assert.match(src,/const shopUrl = campaignPdf\?\.url \|\| \(typeof raw\.shopUrl/);
  assert.match(src,/const buyLabel = campaignPdf\?\.label \|\| T\.buy/);
  assert.match(src,/const pdfUrl = !shopUrl && raw\.printPdf/);
  for (const [file,text] of [['faste.html','digital PDF til egen utskrift'],['en/fasting.html','digital print-at-home PDF'],['es/ayuno.html','PDF digital para imprimir en casa']]){
    assert.ok(readFileSync(new URL('../'+file,import.meta.url),'utf8').includes(text));
  }
});
