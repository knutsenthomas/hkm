import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { canSelectBibleVersion, prepareBibleVersion } from '../js/bible-version-switch.js';

const readerSource = readFileSync(new URL('../js/bible-reader.js', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../js/bible-app.js', import.meta.url), 'utf8');
const method = readerSource.slice(readerSource.indexOf('    canSelectTranslation(bibleId) {'), readerSource.indexOf('    async loadTranslations() {'));
const valid = { books:[{id:'43',name:'John'}], chapters:[{id:'43_7',number:'7'}], chapter:{content:'<p>fixture</p>',verses:[{verse:1,text:'fixture'}]} };
const enabled = ['OPENBIBLE_NB','DNB','WEB','KJV','RV1960'];
const versions = [...enabled,'NOR1921','NVI'].map(id=>({id,name:id,language:{id:'nor'}}));
function fakeReader(){
  const saved=new Map(); const calls=[];
  return {selectedBibleId:'OPENBIBLE_NB',selectedBookId:'43',selectedChapterId:'43_7',bibles:versions,books:[{id:'43',name:'Johannes'}],chapters:[{id:'43_7'}],activeChapterData:{content:'<p>old</p>',verses:[{verse:1,text:'old'}]},cache:{books:{},chapters:{}},dom:{},saved,calls,
    stopAudioPlayback(){calls.push('audio')},clearSelection(){calls.push('selection')},renderBooks(){calls.push('books')},renderChapters(){calls.push('chapters')},renderActiveChapter(){calls.push('render')},updateNavigationButtons(){calls.push('nav')},safeSetLocalStorage(k,v){saved.set(k,v)},addToHistory(){calls.push('history')},updateRelatedResources(){},loadChapterCrossReferences(){}};
}
const mockFetch = (overrides={}) => async (url,opts) => {
  const key = url.endsWith('/books') ? 'books' : url.endsWith('/books/43/chapters') ? 'chapters' : 'chapter';
  const d = Object.hasOwn(overrides,key) ? overrides[key] : valid[key];
  return {ok:d!=='http-error',status:d==='http-error'?503:200,json:async()=>({data:d})};
};
function attachMethods(r,fetcher,url='https://example.invalid/bibel?trans=OPENBIBLE_NB'){
  const ctx={canSelectBibleVersion,prepareBibleVersion,fetch:fetcher,console,URL,location:{href:url},history:{state:{},replaceState(a,b,c){ctx.updatedUrl=String(c)}},document:{documentElement:{lang:'no'},getElementById(){return null}}};
  const methods=vm.runInNewContext('({'+method.replace(/\n    async switchTranslation/,'\n, async switchTranslation')+'})',ctx);
  Object.assign(r,methods);
  return ctx;
}
test('preflight keeps same book and chapter and accepts each supported provider ID',async()=>{
  const r=fakeReader();
  for(const id of enabled){
    const paths=[];
    const got=await prepareBibleVersion(r,id,async (url,opts)=>{paths.push(url);return mockFetch()(url,opts)});
    assert.equal(got.bookId,'43');assert.equal(got.chapterId,'43_7');assert.equal(got.id,id);
    assert.ok(paths.includes('/api/bible/bibles/'+id+'/chapters/43_7'));
    assert.equal(r.selectedBibleId,'OPENBIBLE_NB');
  }
});
test('known misleading/unavailable editions and unlisted IDs are rejected without requesting content',async()=>{
  const r=fakeReader();
  for(const id of ['NOR1921','NVI','bad/id','NOT_LISTED']){
    await assert.rejects(prepareBibleVersion(r,id,async()=>{assert.fail('must not fetch')}));
  }
});
test('provider failure, missing book/chapter or empty scripture leaves original text untouched',async()=>{
  for(const overrides of [{chapter:'http-error'},{books:[{id:'42'}]},{chapters:[]},{chapter:{content:'',verses:[]}}]){
    const r=fakeReader();
    attachMethods(r,mockFetch(overrides));
    await assert.rejects(r.switchTranslation('DNB'));
    assert.equal(r.activeChapterData.content,'<p>old</p>');assert.equal(r.selectedBibleId,'OPENBIBLE_NB');
    assert.equal(r.saved.size,0);assert.equal(r.calls.length,0);
  }
});
test('switch commits new text and label together, keeps reference, persists per language and replaces stale trans query',async()=>{
  const r=fakeReader();
  const ctx=attachMethods(r,mockFetch());
  await r.switchTranslation('DNB');
  assert.equal(r.selectedBibleId,'DNB');assert.equal(r.selectedBookId,'43');assert.equal(r.selectedChapterId,'43_7');
  assert.equal(r.activeChapterData.content,'<p>fixture</p>');
  assert.equal(r.saved.get('hkm_bible_translation_no'),'DNB');
  assert.equal(r.saved.get('hkm_bible_last_chapter'),'43_7');
  assert.equal(new URL(ctx.updatedUrl).searchParams.get('trans'),'DNB');
  assert.ok(r.calls.includes('audio')&&r.calls.includes('render'));
});
test('an aborted or obsolete switch does not commit',async()=>{
  const r=fakeReader();
  attachMethods(r,mockFetch());
  const ac=new AbortController();ac.abort();
  await assert.rejects(r.switchTranslation('DNB',ac.signal));
  assert.equal(r.selectedBibleId,'OPENBIBLE_NB');
  let resolve;
  const pending=new Promise(r=>{resolve=r});
  const rr=fakeReader();attachMethods(rr,async(...args)=>{await pending;return mockFetch()(...args)});
  const task=rr.switchTranslation('DNB');rr.selectedChapterId='43_8';resolve();
  await assert.rejects(task);
  assert.equal(rr.selectedBibleId,'OPENBIBLE_NB');
  assert.equal(rr.selectedChapterId,'43_8');
});
test('book-picker button opens a translation sheet rather than the retired modal, with accessible selection and error messaging',()=>{
  assert.match(appSource,/querySelector\('\.hka-tr-btn'\)\.addEventListener\('click', \(\) => \{ closeSheet\(s.root\); openTranslationPicker\(\); \}\)/);
  assert.match(appSource,/sheet\('hka-translation', VERSION_COPY.title, 'bottom'\)/);
  assert.match(appSource,/role:'status', 'aria-live':'polite'/);
  assert.match(appSource,/r\.switchTranslation\(version\.id, signal\)/);
  assert.match(readerSource,/this\.selectedBibleId !== requestedBibleId \|\| this\.selectedChapterId !== chapterId/);
});
