/* Bibelordbok og bibelsøk på nettsiden i samme utseende som HKM-appen (og Selah).
   Ordboken bygger om den eksisterende #dictionary-drawer, så alle veier inn (søk, ord i teksten,
   «Slå opp» på vers) og oppslagslogikken i bible-reader.js virker som før. Leksikon og Personer
   bruker de samme dataene som appen (public/data/hka-lexicon.json og hka-people.json). */
(function () {
  'use strict';

  const TX = {
    no: {
      dict: 'Bibelordbok', dictSub: 'Søk i bibelen og dybdeteologi', tabSearch: 'Søk & AI', tabLex: 'Leksikon', tabPeople: 'Personer',
      dictPh: 'Søk f.eks. nåde, Josef, hva betyr amen...', searchBtn: 'Søk', popular: 'Populært', recent: 'Dine siste søk', clear: 'Slett', clearSearch: 'Nullstill søk',
      tags: ['Bønn om styrke', 'Tilgivelse', 'Bibelvers om Jesus', 'Fred i stormen', 'Kjærlighet', 'Håp'],
      lexPh: 'Søk f.eks. G3056, logos, kjærlighet, bara...', all: 'Alle', greek: 'Gresk', hebrew: 'Hebraisk', greekNT: 'Gresk (NT)', hebrewOT: 'Hebraisk (GT)',
      explore: 'Utforsk →', backLex: 'Tilbake til leksikonsøk', translit: 'Transliterasjon:', root: 'Rotord / Avledning', mainMeaning: 'Hovedbetydning',
      theology: 'Dypere teologisk betydning (Open Scriptures)', crossRefs: 'Kryssreferanser', fullStudy: w => `Hent fullt AI-ordstudie for «${w}»`,
      noLex: 'Ingen treff i leksikonet', noLexHint: "Søk med andre søkeord eller let etter Strong's-koder som G3056, H1254",
      peoplePh: 'Søk f.eks. Abraham, Moses, Peter...', readMore: 'Les mer →', backPeople: 'Tilbake til oversikten', nameMeaning: 'Navnets betydning',
      era: 'Historisk tid', summary: 'Sammendrag', bio: 'Biografi og bibelsk historie', theoSig: 'Teologisk betydning', keyVerses: 'Sentrale bibelske skrifter', noPeople: 'Ingen personer funnet',
      loading: 'Laster...', bsearch: 'Søk i Bibelen', bsearchPh: 'Søk etter vers eller ord...', bsearchHelp: 'Søk etter ord (f.eks. «kjærlighet», «nåde») eller bestemte vers for å slå opp umiddelbart.',
      popularSearches: 'Populære søk', bsTags: ['Kjærlighet', 'Nåde', 'Tro', 'Fred', 'Håp', 'Jesus', 'Bønn', 'Forlatelse', 'Hjerte', 'Disippel'],
      searching: 'Søker i skriftene...', noHits: 'Ingen treff', noHitsText: q => `Vi fant ingen vers som matchet «${q}» i denne oversettelsen.`, goTo: 'Gå til ➔',
      hits: n => `${n} treff`, searchFailed: 'Bibelsøket er utilgjengelig akkurat nå.', close: 'Lukk'
    },
    en: {
      dict: 'Bible dictionary', dictSub: 'Search the Bible and in-depth theology', tabSearch: 'Search & AI', tabLex: 'Lexicon', tabPeople: 'Characters',
      dictPh: 'Search e.g. grace, Joseph, what does amen mean...', searchBtn: 'Search', popular: 'Popular', recent: 'Your recent searches', clear: 'Clear', clearSearch: 'Clear search',
      tags: ['Prayer for strength', 'Forgiveness', 'Verses about Jesus', 'Peace in the storm', 'Love', 'Hope'],
      lexPh: 'Search e.g. G3056, logos, love, bara...', all: 'All', greek: 'Greek', hebrew: 'Hebrew', greekNT: 'Greek (NT)', hebrewOT: 'Hebrew (OT)',
      explore: 'Explore →', backLex: 'Back to lexicon search', translit: 'Transliteration:', root: 'Root word / Derivation', mainMeaning: 'Main meaning',
      theology: 'Deeper theological meaning (Open Scriptures)', crossRefs: 'Cross references', fullStudy: w => `Get a full AI word study for "${w}"`,
      noLex: 'No lexicon entries found', noLexHint: "Search with other terms or look for Strong's codes like G3056, H1254",
      peoplePh: 'Search e.g. Abraham, Moses, Peter...', readMore: 'Read more →', backPeople: 'Back to overview', nameMeaning: 'Meaning of name',
      era: 'Historical period', summary: 'Summary', bio: 'Biography and biblical history', theoSig: 'Theological significance', keyVerses: 'Key biblical scriptures', noPeople: 'No characters found',
      loading: 'Loading...', bsearch: 'Search the Bible', bsearchPh: 'Search for verses or words...', bsearchHelp: 'Search for words (e.g. "love", "grace") or specific verses to look them up instantly.',
      popularSearches: 'Popular searches', bsTags: ['Love', 'Grace', 'Faith', 'Peace', 'Hope', 'Jesus', 'Prayer', 'Forgiveness', 'Heart', 'Disciple'],
      searching: 'Searching scriptures...', noHits: 'No matches', noHitsText: q => `We found no verses matching "${q}" in this translation.`, goTo: 'Go to ➔',
      hits: n => `${n} results`, searchFailed: 'Bible search is unavailable right now.', close: 'Close'
    },
    es: {
      dict: 'Diccionario bíblico', dictSub: 'Busca en la Biblia y en teología profunda', tabSearch: 'Buscar e IA', tabLex: 'Léxico', tabPeople: 'Personajes',
      dictPh: 'Busca p. ej. gracia, José, qué significa amén...', searchBtn: 'Buscar', popular: 'Popular', recent: 'Tus búsquedas recientes', clear: 'Borrar', clearSearch: 'Borrar búsqueda',
      tags: ['Oración por fuerza', 'Perdón', 'Versículos sobre Jesús', 'Paz en la tormenta', 'Amor', 'Esperanza'],
      lexPh: 'Busca p. ej. G3056, logos, amor, bara...', all: 'Todos', greek: 'Griego', hebrew: 'Hebreo', greekNT: 'Griego (NT)', hebrewOT: 'Hebreo (AT)',
      explore: 'Explorar →', backLex: 'Volver al léxico', translit: 'Transliteración:', root: 'Raíz / Derivación', mainMeaning: 'Significado principal',
      theology: 'Significado teológico (Open Scriptures)', crossRefs: 'Referencias cruzadas', fullStudy: w => `Estudio completo con IA de «${w}»`,
      noLex: 'Sin resultados en el léxico', noLexHint: 'Prueba con otras palabras o códigos Strong como G3056, H1254',
      peoplePh: 'Busca p. ej. Abraham, Moisés, Pedro...', readMore: 'Leer más →', backPeople: 'Volver a la lista', nameMeaning: 'Significado del nombre',
      era: 'Época histórica', summary: 'Resumen', bio: 'Biografía e historia bíblica', theoSig: 'Significado teológico', keyVerses: 'Pasajes bíblicos clave', noPeople: 'No se encontraron personajes',
      loading: 'Cargando...', bsearch: 'Buscar en la Biblia', bsearchPh: 'Busca versículos o palabras...', bsearchHelp: 'Busca palabras (p. ej. «amor», «gracia») o versículos concretos para abrirlos al instante.',
      popularSearches: 'Búsquedas populares', bsTags: ['Amor', 'Gracia', 'Fe', 'Paz', 'Esperanza', 'Jesús', 'Oración', 'Perdón', 'Corazón', 'Discípulo'],
      searching: 'Buscando en las Escrituras...', noHits: 'Sin resultados', noHitsText: q => `No encontramos versículos con «${q}» en esta traducción.`, goTo: 'Ir ➔',
      hits: n => `${n} resultados`, searchFailed: 'La búsqueda no está disponible ahora.', close: 'Cerrar'
    }
  };

  let H = null, X = null;
  const $ = s => document.querySelector(s);
  const pick = (obj, key) => (obj && (obj[key] || obj.no)) || '';
  const lexField = (e, f) => (H.LANG === 'no' ? e[f] : (e[f + '_en'] || e[f])) || '';
  const RECENT_KEY = 'hka_dict_recent';
  const readRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter(w => typeof w === 'string').slice(0, 10); } catch (_) { return []; } };
  const writeRecent = list => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 10))); } catch (_) { /* privat modus */ } };

  const cache = {};
  function loadJson(url) {
    if (!cache[url]) cache[url] = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete cache[url]; throw e; });
    return cache[url];
  }

  function stripTags(value) {
    let out = '';
    let inTag = false;
    for (const ch of String(value || '')) {
      if (ch === '<') { inTag = true; continue; }
      if (ch === '>') { inTag = false; continue; }
      if (!inTag) out += ch;
    }
    return out;
  }

  function navigate(ref) {
    const r = H.br(); if (!r || !ref) return;
    closeDict();
    const s = document.getElementById('hka-bsearch'); if (s) H.closeSheet(s);
    setTimeout(() => r.parseAndNavigateToReference(ref), 120);
  }

  /* ================= Bibelordbok ================= */
  let state = { tab: 'search', lexQ: '', lexLang: 'all', lexSel: null, pplQ: '', pplSel: null };

  function drawer() { return document.getElementById('dictionary-drawer'); }
  function openDict(tab) {
    upgrade();
    if (tab) setTab(tab);
    const b = document.getElementById('dict-manual-trigger');
    if (b) b.click(); else { const d = drawer(); if (d) d.classList.add('active'); }
  }
  function closeDict() {
    const d = drawer(); if (!d || !d.classList.contains('active')) return;
    const r = H.br();
    if (r && typeof r.closeActiveModalsWithHistory === 'function') r.closeActiveModalsWithHistory();
    else { d.classList.remove('active'); const bd = document.getElementById('hkm-sheet-backdrop-overlay'); if (bd) bd.classList.remove('active'); }
    H.showBar();
  }

  function setTab(tab) {
    state.tab = tab;
    const d = drawer(); if (!d) return;
    d.querySelectorAll('.hkd-tab').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    d.querySelectorAll('.hkd-pane').forEach(p => { p.hidden = p.dataset.pane !== tab; });
    if (tab === 'lex') renderLex();
    if (tab === 'people') renderPeople();
  }

  function upgrade() {
    const d = drawer(); if (!d || d.dataset.hka) return;
    d.dataset.hka = '1';
    d.classList.add('hkd');
    const head = d.querySelector('.dict-header'), body = d.querySelector('.dict-body');
    const close = document.getElementById('close-dict-btn');
    if (!head || !body) return;

    // topp: ikon, tittel og undertittel + faner
    head.className = 'dict-header hkd-header';
    head.removeAttribute('style');
    head.innerHTML = `<div class="hkd-top"><div class="hkd-brand"><span class="hkd-tile">${H.svg('book', 18)}</span><div><h2>${H.esc(X.dict)}</h2><p>${H.esc(X.dictSub)}</p></div></div></div>
      <div class="hkd-tabs" role="tablist">
        <button type="button" class="hkd-tab on" role="tab" aria-selected="true" data-tab="search">${H.svg('search', 14)}<span>${H.esc(X.tabSearch)}</span></button>
        <button type="button" class="hkd-tab" role="tab" aria-selected="false" data-tab="lex">${H.svg('bookMarked', 14)}<span>${H.esc(X.tabLex)}</span></button>
        <button type="button" class="hkd-tab" role="tab" aria-selected="false" data-tab="people">${H.svg('users', 14)}<span>${H.esc(X.tabPeople)}</span></button>
      </div>`;
    if (close) {
      close.removeAttribute('style');
      close.className = 'close-dict-btn hkd-x';
      close.setAttribute('aria-label', X.close);
      close.innerHTML = H.svg('x', 20);
      head.querySelector('.hkd-top').appendChild(close);
      close.addEventListener('click', () => setTimeout(H.showBar, 0));
    }
    head.querySelectorAll('.hkd-tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

    // søkefanen: den eksisterende oppslagsdelen i nytt utseende
    body.classList.add('hkd-pane'); body.dataset.pane = 'search';
    const form = body.querySelector('.dict-search-container');
    const input = document.getElementById('dict-search-input'), submit = document.getElementById('dict-search-submit-btn');
    if (form && input && submit) {
      form.removeAttribute('style'); form.className = 'dict-search-container hkd-form';
      input.removeAttribute('style'); input.placeholder = X.dictPh; input.setAttribute('enterkeyhint', 'search'); input.setAttribute('aria-label', X.dict);
      submit.removeAttribute('style'); submit.textContent = X.searchBtn;
      const wrap = H.el('div', { class: 'hkd-inp' }, `<span class="hkd-inp-ic">${H.svg('search', 18)}</span>`);
      form.insertBefore(wrap, input); wrap.appendChild(input);
      const clr = H.el('button', { type: 'button', class: 'hkd-clear', 'aria-label': X.clearSearch, hidden: '' }, H.svg('x', 16));
      wrap.appendChild(clr);
      const syncClr = () => { clr.hidden = !input.value; };
      input.addEventListener('input', syncClr);
      clr.addEventListener('click', () => {
        input.value = ''; syncClr(); input.focus();
        const cw = document.getElementById('dict-content-wrap'); if (cw) cw.style.display = 'none';
        syncSuggest();
      });
      const sug = H.el('div', { id: 'hkd-suggest' });
      form.after(sug);
    }
    // kategori over ordet, som i appen
    const cat = document.getElementById('dict-category'), word = document.getElementById('dict-word-title');
    if (cat && word && word.nextElementSibling === cat) word.before(cat);
    // definisjonen i et hvitt kort, som «Svar & analyse» i appen
    const def = document.getElementById('dict-definition');
    const defTitle = def && def.previousElementSibling;
    if (defTitle && defTitle.classList.contains('dict-section-title')) {
      const card = H.el('div', { class: 'hkd-card' });
      defTitle.before(card); card.append(defTitle, def);
    }

    // Leksikon og Personer
    ['lex', 'people'].forEach(name => { const p = H.el('div', { class: 'hkd-pane', 'data-pane': name, hidden: '' }); d.appendChild(p); });

    // forslag vises bare når det ikke er noe resultat eller lasting
    const watch = ['dict-spinner', 'dict-content-wrap'].map(id => document.getElementById(id)).filter(Boolean);
    const mo = new MutationObserver(syncSuggest);
    watch.forEach(n => mo.observe(n, { attributes: true, attributeFilter: ['style'] }));
    syncSuggest();

    // nye oppslag (også fra ord i teksten) havner i søkefanen og lagres som siste søk
    const r = H.br();
    if (r && !r.__hkdLookup) {
      r.__hkdLookup = true;
      const orig = r.lookupWord.bind(r);
      r.lookupWord = function (word, ...rest) {
        setTab('search');
        const w = String(word || '').trim();
        if (w && w.length <= 60) {
          writeRecent([w, ...readRecent().filter(x => x.toLowerCase() !== w.toLowerCase())]);
          if (input && !rest[0]) { input.value = w; input.dispatchEvent(new Event('input')); }
        }
        return orig(word, ...rest);
      };
    }

    // Escape og lukking
    d.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeDict(); } });
    new MutationObserver(() => document.body.classList.toggle('hkd-open', d.classList.contains('active')))
      .observe(d, { attributes: true, attributeFilter: ['class'] });
  }

  function syncSuggest() {
    const sug = document.getElementById('hkd-suggest'); if (!sug) return;
    const busy = ['dict-spinner', 'dict-content-wrap'].some(id => { const n = document.getElementById(id); return n && n.style.display && n.style.display !== 'none'; });
    sug.hidden = busy;
    if (busy) return;
    const recent = readRecent();
    sug.innerHTML = `<div class="hkd-chips"><span class="hkd-chips-label">${H.esc(X.popular)}</span>${X.tags.map(t => `<button type="button" class="hkd-chip" data-q="${H.esc(t)}">${H.esc(t)}</button>`).join('')}</div>
      ${recent.length ? `<div class="hkd-recent"><div class="hkd-recent-head"><span>${H.esc(X.recent)}</span><button type="button" class="hkd-recent-clear">${H.esc(X.clear)}</button></div>
      <div class="hkd-chips">${recent.map(t => `<button type="button" class="hkd-chip" data-q="${H.esc(t)}">${H.esc(t)}</button>`).join('')}</div></div>` : ''}`;
    sug.querySelectorAll('.hkd-chip').forEach(b => b.addEventListener('click', () => { const r = H.br(); if (r) r.lookupWord(b.dataset.q); }));
    const c = sug.querySelector('.hkd-recent-clear');
    if (c) c.addEventListener('click', () => { writeRecent([]); syncSuggest(); });
  }

  /* ---------- Leksikon ---------- */
  function pane(name) { const d = drawer(); return d ? d.querySelector(`.hkd-pane[data-pane="${name}"]`) : null; }
  function loadingInto(p) { p.innerHTML = `<div class="hkd-empty"><div class="hkd-spin"></div><p>${H.esc(X.loading)}</p></div>`; }

  function renderLex() {
    const p = pane('lex'); if (!p) return;
    loadJson('/data/hka-lexicon.json').then(list => {
      if (state.lexSel) return lexDetail(p, list.find(e => e.id === state.lexSel));
      const q = state.lexQ.toLowerCase().trim();
      const hits = list.filter(e => (state.lexLang === 'all' || e.type === state.lexLang) && (!q ||
        [e.id, e.word, e.transliteration, lexField(e, 'definition'), lexField(e, 'theology')].some(v => String(v).toLowerCase().includes(q)) ||
        (e.crossReferences || []).some(r => r.toLowerCase().includes(q))));
      const had = p.querySelector('.hkd-filter input');
      if (!had) {
        p.innerHTML = `<label class="hkd-filter">${H.svg('search', 14)}<input type="search" placeholder="${H.esc(X.lexPh)}" aria-label="${H.esc(X.tabLex)}"></label>
          <div class="hkd-seg" role="group">${[['all', `${X.all} (${list.length})`], ['greek', X.greek], ['hebrew', X.hebrew]].map(([v, l]) => `<button type="button" data-v="${v}">${H.esc(l)}</button>`).join('')}
          <button type="button" data-people>${H.svg('users', 12)}${H.esc(X.tabPeople)}</button></div><div class="hkd-list"></div>`;
        const inp = p.querySelector('input'); inp.value = state.lexQ;
        inp.addEventListener('input', () => { state.lexQ = inp.value; renderLex(); });
        p.querySelectorAll('.hkd-seg [data-v]').forEach(b => b.addEventListener('click', () => { state.lexLang = b.dataset.v; renderLex(); }));
        p.querySelector('[data-people]').addEventListener('click', () => setTab('people'));
      }
      p.querySelectorAll('.hkd-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === state.lexLang));
      const box = p.querySelector('.hkd-list');
      box.innerHTML = hits.length ? hits.map(e => `<button type="button" class="hkd-item" data-id="${H.esc(e.id)}">
          <span class="hkd-item-top"><span class="hkd-tags"><span class="hkd-code">${H.esc(e.id)}</span><span class="hkd-lang ${e.type}">${H.esc(e.type === 'greek' ? X.greek : X.hebrew).toUpperCase()}</span><i>${H.esc(e.transliteration)}</i></span><span class="hkd-more">${H.esc(X.explore)}</span></span>
          <b class="hkd-word">${H.esc(e.word)}</b><span class="hkd-def">${H.esc(lexField(e, 'definition'))}</span></button>`).join('')
        : `<div class="hkd-none">${H.svg('info', 16)}<b>${H.esc(X.noLex)}</b><span>${H.esc(X.noLexHint)}</span></div>`;
      box.querySelectorAll('.hkd-item').forEach(b => b.addEventListener('click', () => { state.lexSel = b.dataset.id; p.innerHTML = ''; renderLex(); p.scrollTop = 0; }));
    }).catch(() => { p.innerHTML = `<div class="hkd-none">${H.svg('info', 16)}<b>${H.esc(X.searchFailed)}</b></div>`; });
    if (!p.firstChild) loadingInto(p);
  }
  function lexDetail(p, e) {
    if (!e) { state.lexSel = null; return renderLex(); }
    const refs = e.crossReferences || [];
    p.innerHTML = `<button type="button" class="hkd-back">${H.svg('arrowLeft', 14)}${H.esc(X.backLex)}</button>
      <div class="hkd-box"><div class="hkd-tags"><span class="hkd-lang big ${e.type}">${H.esc(e.type === 'greek' ? X.greekNT : X.hebrewOT)}</span><span class="hkd-code big">${H.esc(e.id)}</span></div>
        <h3 class="hkd-h-word">${H.esc(e.word)}</h3>
        <p class="hkd-translit">${H.esc(X.translit)} <b><i>${H.esc(e.transliteration)}</i></b> ${H.esc(e.phonetic || '')}</p>
        <p class="hkd-pos">${H.esc(lexField(e, 'partOfSpeech'))}</p>
        <div class="hkd-sep"><h4 class="hkd-h muted">${H.esc(X.root)}</h4><p class="hkd-p i">${H.esc(lexField(e, 'rootWord'))}</p></div></div>
      <div class="hkd-box"><h4 class="hkd-h">${H.esc(X.mainMeaning)}</h4><p class="hkd-p">${H.esc(lexField(e, 'definition'))}</p></div>
      <div class="hkd-box warm"><h4 class="hkd-h muted">${H.svg('sparkles', 11)}${H.esc(X.theology)}</h4><p class="hkd-p">${H.esc(lexField(e, 'theology'))}</p></div>
      ${refs.length ? `<div class="hkd-box green"><h4 class="hkd-h green">${H.svg('book', 11)}${H.esc(X.crossRefs)}</h4><div class="hkd-refs">${refs.map(r => `<button type="button" class="hkd-ref" data-ref="${H.esc(r)}">${H.esc(r)}</button>`).join('')}</div></div>` : ''}
      <button type="button" class="hkd-dark-btn">${H.svg('search', 13)}${H.esc(X.fullStudy(e.transliteration))}</button>`;
    p.querySelector('.hkd-back').addEventListener('click', () => { state.lexSel = null; p.innerHTML = ''; renderLex(); });
    p.querySelectorAll('.hkd-ref').forEach(b => b.addEventListener('click', () => navigate(b.dataset.ref)));
    p.querySelector('.hkd-dark-btn').addEventListener('click', () => { const r = H.br(); if (r) r.lookupWord(e.transliteration); });
  }

  /* ---------- Personer ---------- */
  function renderPeople() {
    const p = pane('people'); if (!p) return;
    const L = H.LANG;
    loadJson('/data/hka-people.json').then(list => {
      if (state.pplSel) return personDetail(p, list.find(c => c.id === state.pplSel));
      const q = state.pplQ.toLowerCase().trim();
      const hits = list.filter(c => !q || ['name', 'role', 'era', 'summary'].some(k => pick(c[k], L).toLowerCase().includes(q)));
      if (!p.querySelector('.hkd-filter input')) {
        p.innerHTML = `<label class="hkd-filter">${H.svg('search', 14)}<input type="search" placeholder="${H.esc(X.peoplePh)}" aria-label="${H.esc(X.tabPeople)}"></label><div class="hkd-grid"></div>`;
        const inp = p.querySelector('input'); inp.value = state.pplQ;
        inp.addEventListener('input', () => { state.pplQ = inp.value; renderPeople(); });
      }
      const grid = p.querySelector('.hkd-grid');
      grid.innerHTML = hits.length ? hits.map(c => `<button type="button" class="hkd-person" data-id="${H.esc(c.id)}">
          ${c.image ? `<span class="hkd-person-img"><img src="${H.esc(c.image)}" alt="" loading="lazy"></span>` : ''}
          <span class="hkd-person-body"><small>${H.esc(pick(c.era, L))}</small><b>${H.esc(pick(c.name, L))}</b><span>${H.esc(pick(c.role, L))}</span><em>${H.esc(X.readMore)}</em></span></button>`).join('')
        : `<div class="hkd-none plain">${H.esc(X.noPeople)}</div>`;
      grid.querySelectorAll('.hkd-person').forEach(b => b.addEventListener('click', () => { state.pplSel = b.dataset.id; p.innerHTML = ''; renderPeople(); p.scrollTop = 0; }));
    }).catch(() => { p.innerHTML = `<div class="hkd-none">${H.svg('info', 16)}<b>${H.esc(X.searchFailed)}</b></div>`; });
    if (!p.firstChild) loadingInto(p);
  }
  function personDetail(p, c) {
    const L = H.LANG;
    if (!c) { state.pplSel = null; return renderPeople(); }
    const name = pick(c.name, L), era = pick(c.era, L), role = pick(c.role, L);
    p.innerHTML = `<button type="button" class="hkd-back">${H.svg('arrowLeft', 14)}${H.esc(X.backPeople)}</button>
      <div class="hkd-box flush">${c.image ? `<div class="hkd-hero"><img src="${H.esc(c.image)}" alt="${H.esc(name)}"><div><small>${H.esc(era)}</small><h3>${H.esc(name)}</h3><span>${H.esc(role)}</span></div></div>` : ''}
        <div class="hkd-facts">${c.image ? '' : `<div class="hkd-noimg"><small>${H.esc(era)}</small><h3>${H.esc(name)}</h3><span>${H.esc(role)}</span></div>`}
          <div class="hkd-fact"><small>${H.esc(X.nameMeaning)}</small><b>${H.esc(pick(c.meaning, L))}</b></div>
          <div class="hkd-fact"><small>${H.esc(X.era)}</small><b>${H.esc(era)}</b></div></div></div>
      <div class="hkd-box round"><h4 class="hkd-h">${H.esc(X.summary)}</h4><p class="hkd-p strong">${H.esc(pick(c.summary, L))}</p></div>
      <div class="hkd-box round"><h4 class="hkd-h orange">${H.esc(X.bio)}</h4><div class="hkd-p pre">${H.esc(pick(c.story, L))}</div></div>
      <div class="hkd-box round warm2"><h4 class="hkd-h orange">${H.svg('sparkles', 13)}${H.esc(X.theoSig)}</h4><div class="hkd-p pre i">${H.esc(pick(c.theologicalSignificance, L))}</div></div>
      ${(c.verses || []).length ? `<div class="hkd-box round green"><h4 class="hkd-h green">${H.svg('book', 13)}${H.esc(X.keyVerses)}</h4><div class="hkd-refs">${c.verses.map(r => `<button type="button" class="hkd-ref" data-ref="${H.esc(r)}">${H.esc(r)}</button>`).join('')}</div></div>` : ''}`;
    p.querySelector('.hkd-back').addEventListener('click', () => { state.pplSel = null; p.innerHTML = ''; renderPeople(); });
    p.querySelectorAll('.hkd-ref').forEach(b => b.addEventListener('click', () => navigate(b.dataset.ref)));
  }

  /* ================= Søk i Bibelen ================= */
  const norm = t => String(t || '').normalize('NFC').toLocaleLowerCase('nb-NO').trim().replace(/\s+/g, ' ');
  let searchSeq = 0;
  function looksLikeRef(q) { return /\d/.test(q) && /[a-zæøåéíóúñ]/i.test(q); }

  async function runSearch(q) {
    const r = H.br();
    if (r && r.selectedBibleId === 'OPENBIBLE_NB') {
      const corpus = await loadJson('/data/openbible-nb-search.json');
      const term = norm(q), out = [];
      for (const [book, chapter, verse, text] of corpus.verses) {
        if (norm(text).includes(term)) { out.push({ book, chapter, verse, text }); if (out.length >= 100) break; }
      }
      return out;
    }
    const params = new URLSearchParams({ query: q, translation: (r && r.selectedBibleId) || 'DNB' });
    const res = await fetch(`/api/bible/search?${params}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || res.status);
    return json.data || [];
  }

  function openSearch() {
    const s = H.sheet('hka-bsearch', X.bsearch, 'appsheet');
    const title = s.root.querySelector('.hka-sheet-head > span');
    title.innerHTML = `<span class="hkd-stile">${H.svg('search', 16)}</span>${H.esc(X.bsearch)}`;
    s.body.innerHTML = `<form class="hkd-bs-form"><div class="hkd-bs-inp"><span class="hkd-bs-ic">${H.svg('search', 16)}</span>
        <input type="search" enterkeyhint="search" placeholder="${H.esc(X.bsearchPh)}" aria-label="${H.esc(X.bsearch)}">
        <button type="button" class="hkd-bs-clear" aria-label="${H.esc(X.clearSearch)}" hidden>${H.svg('x', 14)}</button></div>
        <button type="submit" class="hkd-bs-go" disabled>${H.esc(X.searchBtn)}</button></form><div class="hkd-bs-out"></div>`;
    const form = s.body.querySelector('form'), input = form.querySelector('input'), go = form.querySelector('.hkd-bs-go'), clr = form.querySelector('.hkd-bs-clear'), out = s.body.querySelector('.hkd-bs-out');
    const sync = () => { const has = !!input.value.trim(); go.disabled = !has; clr.hidden = !input.value; };
    const intro = () => {
      out.innerHTML = `<div class="hkd-bs-intro"><span class="hkd-bs-circle">${H.svg('search', 20)}</span><p>${H.esc(X.bsearchHelp)}</p></div>
        <h4 class="hkd-bs-h">${H.esc(X.popularSearches)}</h4><div class="hkd-bs-tags">${X.bsTags.map(t => `<button type="button" data-q="${H.esc(t)}">${H.esc(t)}</button>`).join('')}</div>`;
      out.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.q; sync(); search(); }));
    };
    const search = async () => {
      const q = input.value.trim(); if (!q) return;
      if (looksLikeRef(q)) { H.closeSheet(s.root); const r = H.br(); if (r) await r.parseAndNavigateToReference(q); return; }
      const seq = ++searchSeq;
      go.disabled = true; go.innerHTML = `<span class="hkd-spin sm"></span>`;
      out.innerHTML = `<div class="hkd-empty"><span class="hkd-spin"></span><p>${H.esc(X.searching)}</p></div>`;
      try {
        const list = await runSearch(q);
        if (seq !== searchSeq) return;
        const r = H.br(), books = (r && r.books) || [];
        if (!list.length) {
          out.innerHTML = `<div class="hkd-bs-none"><span class="hkd-bs-circle muted">${H.svg('search', 20)}</span><h3>${H.esc(X.noHits)}</h3><p>${H.esc(X.noHitsText(q))}</p></div>`;
        } else {
          out.innerHTML = `<p class="hkd-bs-count">${H.esc(X.hits(list.length))}</p><div class="hkd-bs-list">${list.map(v => {
            const b = books.find(x => String(x.id) === String(v.book));
            const name = b ? b.name : `${v.book}`;
            return `<button type="button" class="hkd-bs-hit" data-ref="${H.esc(`${name} ${v.chapter}:${v.verse}`)}"><span class="hkd-bs-hit-top"><span class="hkd-bs-ref">${H.esc(name)} ${H.esc(v.chapter)}:${H.esc(v.verse)}</span><span class="hkd-bs-goto">${H.esc(X.goTo)}</span></span><span class="hkd-bs-text">${H.esc(stripTags(v.text))}</span></button>`;
          }).join('')}</div>`;
          out.querySelectorAll('.hkd-bs-hit').forEach(b => b.addEventListener('click', () => navigate(b.dataset.ref)));
        }
      } catch (_) {
        if (seq === searchSeq) out.innerHTML = `<div class="hkd-bs-none"><span class="hkd-bs-circle muted">${H.svg('info', 20)}</span><p>${H.esc(X.searchFailed)}</p></div>`;
      } finally {
        if (seq === searchSeq) { go.textContent = X.searchBtn; sync(); }
      }
    };
    input.addEventListener('input', sync);
    clr.addEventListener('click', () => { input.value = ''; sync(); searchSeq++; intro(); input.focus(); });
    form.addEventListener('submit', e => { e.preventDefault(); search(); });
    intro();
    setTimeout(() => input.focus(), 80);
  }

  function boot() {
    H = window.__hka; if (!H) return false;
    X = TX[H.LANG] || TX.no;
    window.hkaDict = { open: openDict, openSearch, close: closeDict };
    const tryUpgrade = setInterval(() => { if (H.br() && drawer()) { upgrade(); clearInterval(tryUpgrade); } }, 200);
    setTimeout(() => clearInterval(tryUpgrade), 20000);
    return true;
  }
  if (!boot()) {
    const t = setInterval(() => { if (boot()) clearInterval(t); }, 100);
    setTimeout(() => clearInterval(t), 20000);
  }
})();
