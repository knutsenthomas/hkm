/* Bibelleseren på nettsiden i samme utseende og oppførsel som HKM-appen.
   Bygger på bible-reader.js (window.bibleReader) og flytter/skjuler eksisterende
   knapper i stedet for å lage ny logikk, så lagring, markering, notater osv. virker som før. */
(function () {
  'use strict';
  const LANG = (location.pathname.match(/^\/(en|es)\//) || [])[1] || 'no';
  const T = {
    no: { pickBook: 'Velg bibelbok', searchBook: 'Søk etter bibelbok', lastRead: 'Sist lest', ot: 'Det gamle testamentet', nt: 'Det nye testamentet',
      close: 'Lukk', prev: 'Forrige', next: 'Neste', chooseRef: 'Velg bok og kapittel', textSettings: 'Tekstinnstillinger', listen: 'Lytt', stop: 'Stopp opplesing', tools: 'Verktøy',
      size: 'Tekststørrelse', smaller: 'Mindre skrift', larger: 'Større skrift', spacing: 'Linjeavstand', font: 'Skrifttype', layout: 'Tekstoppsett',
      verses: 'Vers på egen linje', versesHint: 'Hvert vers på ny linje', paras: 'Avsnitt', parasHint: 'Flytende tekst som i en bok', theme: 'Tema', light: 'Lys', cream: 'Krem', dark: 'Mørk',
      search: 'Søk i Bibelen', searchPh: 'Gå til vers, f.eks. Johannes 3:16', go: 'Gå', bookmarks: 'Bokmerker', readingMode: 'Lesemodus', exitReading: 'Avslutt lesemodus',
      dict: 'Bibelordbok', chapterNote: 'Kapittelnotat', intro: 'Bokintroduksjon', refs: 'Henvisninger', history: 'Historikk', notes: 'Notater', plan: 'Leseplan', resources: 'Ressurser',
      highlight: 'Marker', note: 'Notat', share: 'Del', crossref: 'Kryssref.', more: 'Mer', clearSel: 'Fjern versvalg', removeHl: 'Fjern markering', customColor: 'Egen farge',
      copy: 'Kopier tekst', image: 'Lag bilde', shareTo: 'Del', save: 'Bokmerk', lookup: 'Bibelleksikon', searchBtn: 'Søk', classic: 'Klassisk serif' },
    en: { pickBook: 'Choose a book', searchBook: 'Search for a book', lastRead: 'Last read', ot: 'Old Testament', nt: 'New Testament',
      close: 'Close', prev: 'Previous', next: 'Next', chooseRef: 'Choose book and chapter', textSettings: 'Text settings', listen: 'Listen', stop: 'Stop listening', tools: 'Tools',
      size: 'Text size', smaller: 'Smaller text', larger: 'Larger text', spacing: 'Line spacing', font: 'Font', layout: 'Text layout',
      verses: 'Verse by verse', versesHint: 'Each verse starts a new line', paras: 'Paragraphs', parasHint: 'Flowing text like a book', theme: 'Theme', light: 'Light', cream: 'Cream', dark: 'Dark',
      search: 'Bible search', searchPh: 'Go to a verse, e.g. John 3:16', go: 'Go', bookmarks: 'Bookmarks', readingMode: 'Reading mode', exitReading: 'Exit reading mode',
      dict: 'Dictionary', chapterNote: 'Chapter note', intro: 'Book introduction', refs: 'Cross references', history: 'History', notes: 'Notes', plan: 'Reading plan', resources: 'Resources',
      highlight: 'Highlight', note: 'Note', share: 'Share', crossref: 'Refs', more: 'More', clearSel: 'Clear verse selection', removeHl: 'Remove highlight', customColor: 'Custom colour',
      copy: 'Copy text', image: 'Create image', shareTo: 'Share', save: 'Bookmark', lookup: 'Bible dictionary', searchBtn: 'Search', classic: 'Classic serif' },
    es: { pickBook: 'Elige un libro', searchBook: 'Buscar un libro', lastRead: 'Última lectura', ot: 'Antiguo Testamento', nt: 'Nuevo Testamento',
      close: 'Cerrar', prev: 'Anterior', next: 'Siguiente', chooseRef: 'Elegir libro y capítulo', textSettings: 'Ajustes de texto', listen: 'Escuchar', stop: 'Detener', tools: 'Herramientas',
      size: 'Tamaño del texto', smaller: 'Texto más pequeño', larger: 'Texto más grande', spacing: 'Interlineado', font: 'Tipo de letra', layout: 'Diseño del texto',
      verses: 'Versículo por línea', versesHint: 'Cada versículo en una línea', paras: 'Párrafos', parasHint: 'Texto continuo como un libro', theme: 'Tema', light: 'Claro', cream: 'Crema', dark: 'Oscuro',
      search: 'Buscar en la Biblia', searchPh: 'Ir a un versículo, p. ej. Juan 3:16', go: 'Ir', bookmarks: 'Marcadores', readingMode: 'Modo lectura', exitReading: 'Salir del modo lectura',
      dict: 'Diccionario', chapterNote: 'Nota del capítulo', intro: 'Introducción al libro', refs: 'Referencias', history: 'Historial', notes: 'Notas', plan: 'Plan de lectura', resources: 'Recursos',
      highlight: 'Resaltar', note: 'Nota', share: 'Compartir', crossref: 'Refs.', more: 'Más', clearSel: 'Quitar selección', removeHl: 'Quitar resaltado', customColor: 'Color propio',
      copy: 'Copiar texto', image: 'Crear imagen', shareTo: 'Compartir', save: 'Marcador', lookup: 'Diccionario bíblico', searchBtn: 'Buscar', classic: 'Serif clásica' }
  }[LANG];

  // Antall kapitler i de 66 bøkene (bok-id 1–66 fra API-et).
  const CHAPTERS = [50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22];
  const FONTS = [
    ['source-serif-4', 'Source Serif 4', '"Source Serif 4", Georgia, serif'],
    ['inter', 'Inter', 'Inter, system-ui, sans-serif'],
    ['serif', 'Merriweather', 'Merriweather, Georgia, serif'],
    ['classic', T.classic, '"Times New Roman", Times, "Noto Serif", Georgia, serif'],
    ['georgia', 'Georgia Classic', 'Georgia, serif'],
    ['sans', 'System Sans', 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'],
    ['mono', 'Reader Mono', 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace']
  ];

  const ICON = {
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    volume: '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/>',
    volumeX: '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
    booked: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="m9 10 2 2 4-4"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c7 0 10 7 10 7a13 13 0 0 1-1.7 2.7"/><path d="M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><line x1="2" x2="22" y1="2" y2="22"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    link: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    notes: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    highlighter: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" x2="15.4" y1="13.5" y2="17.5"/><line x1="15.4" x2="8.6" y1="6.5" y2="10.5"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>',
    sparkles: '<path d="M9.9 15.5A2 2 0 0 0 8.5 14.1l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
    bookMarked: '<path d="M10 2v8l3-3 3 3V2"/><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'
  };
  const svg = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = () => window.bibleReader || null;
  const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); e.innerHTML = html; return e; };

  /* ---------- tekstinnstillinger (samme standard som appen) ---------- */
  function fontCss(id) { const f = FONTS.find(x => x[0] === id); return f ? f[2] : FONTS[2][2]; }
  function patchSettings(r) {
    if (r.__hkapp) return; r.__hkapp = true;
    try {
      if (localStorage.getItem('hkm_bible_app_style') !== '1') {
        r.settings.fontSize = 20; r.settings.lineHeight = 1.75; r.settings.fontFamily = 'serif';
        if (r.settings.theme === 'cream') r.settings.theme = 'light';
        localStorage.setItem('hkm_bible_app_style', '1');
      }
    } catch (_) { /* privat modus */ }
    const orig = r.applySettings.bind(r);
    r.applySettings = function () {
      orig();
      if (this.dom.readingPane) this.dom.readingPane.style.fontFamily = fontCss(this.settings.fontFamily);
      syncSettingsSheet();
    };
    r.applySettings();
  }

  /* ---------- kapitteltopp ---------- */
  function setText(n, t) { if (n && n.textContent !== t) n.textContent = t; }
  function head() {
    const r = br(); if (!r) return;
    const book = (r.books || []).find(b => b.id === r.selectedBookId);
    const ch = String(r.selectedChapterId || '').split('_')[1] || '';
    const num = $('#current-chapter-number');
    if (num) num.classList.toggle('hka-hide', ch === 'intro' || !ch);
    // bunnlinjens midtknapp: BOK KAPITTEL + oversettelse
    const tr = (r.bibles || []).find(t => t.id === r.selectedBibleId);
    setText($('#hka-pill-tr'), tr ? (tr.abbreviation || tr.name) : '');
    if (book) setText($('#hka-pill-ref'), ch === 'intro' || !ch ? book.name : `${book.name} ${ch}`);
  }

  /* ---------- bunnlinje ---------- */
  function bar() {
    const nav = $('#floating-bible-nav'); if (!nav || nav.dataset.hka) return;
    nav.dataset.hka = '1';
    // bunnlinjen skjules når man blar ned, men ikke når leseren selv ruller til et vers (søk, lenker)
    const pane0 = $('.bible-content-pane');
    if (pane0) pane0.addEventListener('scroll', () => { const r = br(); if (r && r.isProgrammaticScrolling) nav.classList.remove('hidden-nav'); }, { passive: true });
    const prev = $('#floating-prev-btn'), next = $('#floating-next-btn'), pill = $('#floating-nav-info-pill');
    if (prev) { prev.innerHTML = svg('left', 20); prev.setAttribute('aria-label', T.prev); prev.removeAttribute('title'); }
    if (next) { next.innerHTML = svg('right', 20); next.setAttribute('aria-label', T.next); next.removeAttribute('title'); }
    if (pill) {
      // ny midtknapp; gammel klikkhandler (gammel popover) fanges før den når fram
      pill.innerHTML = '<span id="hka-pill-ref"></span><span id="hka-pill-tr"></span>';
      pill.setAttribute('role', 'button'); pill.setAttribute('tabindex', '0'); pill.setAttribute('aria-label', T.chooseRef); pill.removeAttribute('title');
      const open = e => { e.preventDefault(); e.stopImmediatePropagation(); openPicker(); };
      pill.addEventListener('click', open, true);
      pill.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(e); }, true);
      // bible-reader.js setter tekst i disse; vi holder dem skjult men til stede
      ['floating-nav-book', 'floating-nav-chapter'].forEach(id => { const s = el('span', { id, hidden: '' }); pill.appendChild(s); });
    }
    const aa = el('button', { type: 'button', class: 'floating-nav-btn hka-aa', 'aria-label': T.textSettings }, 'Aa');
    aa.addEventListener('click', e => { e.stopPropagation(); openSettings(); });
    const audio = el('button', { type: 'button', class: 'floating-nav-btn hka-audio', 'aria-label': T.listen }, svg('volume', 20));
    audio.addEventListener('click', e => { e.stopPropagation(); const r = br(); if (r) r.toggleAudioPlayback(); setTimeout(syncAudio, 300); });
    const more = el('button', { type: 'button', class: 'floating-nav-btn hka-more', id: 'hka-more', 'aria-label': T.tools, 'aria-expanded': 'false' }, svg('more', 20));
    more.addEventListener('click', e => { e.stopPropagation(); toggleTools(); });
    const after = $('#floating-settings-btn') || next;
    after.after(aa, audio, more);
  }
  function syncAudio() {
    const r = br(), b = $('.hka-audio'); if (!r || !b) return;
    const on = !!r.audioIsPlaying;
    b.innerHTML = svg(on ? 'volumeX' : 'volume', 20); b.setAttribute('aria-label', on ? T.stop : T.listen); b.classList.toggle('on', on);
  }

  /* ---------- verktøymeny (⋯) ---------- */
  function toolsList() {
    const reading = document.body.classList.contains('reading-mode-active');
    return [
      { label: T.textSettings, icon: 'type', compact: true, run: openSettings },
      { label: T.search, icon: 'search', run: openSearch },
      { label: T.bookmarks, icon: 'booked', run: () => openPanel('bookmarks') },
      { label: reading ? T.exitReading : T.readingMode, icon: reading ? 'eyeOff' : 'eye', run: () => { const b = $('#floating-reading-mode-btn') || $('#btn-toggle-reading-mode'); if (b) b.click(); } },
      { label: T.dict, icon: 'book', run: () => { if (window.hkaDict) window.hkaDict.open(); else { const b = $('#dict-manual-trigger'); if (b) b.click(); } } },
      { label: T.chapterNote, icon: 'edit', run: chapterNote },
      { label: T.intro, icon: 'info', run: () => { const r = br(); if (r && r.selectedBookId) r.openBookIntroModal(r.selectedBookId); } },
      { label: T.refs, icon: 'link', run: () => { const b = $('#btn-crossref-chapter-dynamic'); if (b) b.click(); else { const s = $('#chapter-cross-references-section'); if (s) s.scrollIntoView({ behavior: 'smooth' }); } } },
      { label: T.history, icon: 'history', run: () => openPanel('history') },
      { label: T.notes, icon: 'notes', run: () => openPanel('notes') },
      { label: T.plan, icon: 'calendar', run: () => openPanel('reading-plan') }
    ];
  }
  function toggleTools(force) {
    let p = $('#hka-tools');
    const btn = $('#hka-more');
    const open = force !== undefined ? force : !(p && !p.hidden);
    if (!open) { if (p) p.hidden = true; if (btn) btn.setAttribute('aria-expanded', 'false'); return; }
    if (!p) { p = el('div', { id: 'hka-tools', role: 'group', 'aria-label': T.tools }); document.body.appendChild(p); }
    p.innerHTML = '';
    toolsList().forEach(t => {
      const b = el('button', { type: 'button', class: t.compact ? 'compact' : '' }, svg(t.icon, 17) + `<span>${esc(t.label)}</span>`);
      b.addEventListener('click', e => { e.stopPropagation(); toggleTools(false); setTimeout(t.run, 0); });
      p.appendChild(b);
    });
    p.hidden = false; if (btn) btn.setAttribute('aria-expanded', 'true');
    const nav = $('#floating-bible-nav').getBoundingClientRect(), m = btn.getBoundingClientRect();
    const w = Math.min(window.innerWidth * 0.92, 368);
    p.style.width = w + 'px';
    p.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, m.right - w + 24)) + 'px';
    p.style.bottom = (window.innerHeight - nav.top + 10) + 'px';
  }
  document.addEventListener('click', e => { const p = $('#hka-tools'); if (p && !p.hidden && !p.contains(e.target) && !e.target.closest('#hka-more')) toggleTools(false); });

  function showBar() { const n = $('#floating-bible-nav'); if (n) n.classList.remove('hidden-nav'); }
  function openPanel(tab) {
    const panel = $('#bible-nav-right'); if (!panel) return;
    const t = document.getElementById('tab-btn-' + tab); if (t) t.click();
    setTimeout(() => panel.classList.add('active'), 0);
    // panelet har sin egen lukkeknapp (.close-sidebar-btn); vi viser bunnlinjen igjen når den brukes
    const c = panel.querySelector('.close-sidebar-btn');
    if (c && !c.dataset.hka) { c.dataset.hka = '1'; c.setAttribute('aria-label', T.close); c.addEventListener('click', showBar); }
  }
  function chapterNote() {
    const r = br(); if (!r) return;
    try { if (typeof r.showNoteForm === 'function') { openPanel('notes'); setTimeout(() => r.showNoteForm(), 50); } } catch (_) { openPanel('notes'); }
  }

  /* ---------- søk / gå til vers ---------- */
  function openSearch() {
    if (window.hkaDict && window.hkaDict.openSearch) return window.hkaDict.openSearch();
    const s = sheet('hka-search', T.search, 'search');
    s.body.innerHTML = `<form class="hka-search-form"><span class="hka-search-ic">${svg('search', 18)}</span><input type="search" enterkeyhint="search" placeholder="${esc(T.searchPh)}" aria-label="${esc(T.search)}"><button type="submit">${esc(T.go)}</button></form>`;
    const f = s.body.querySelector('form'), i = f.querySelector('input');
    f.addEventListener('submit', async e => { e.preventDefault(); const q = i.value.trim(); if (!q) return; closeSheet(s.root); const r = br(); if (r) await r.parseAndNavigateToReference(q); });
    setTimeout(() => i.focus(), 60);
  }

  /* ---------- felles ark ---------- */
  function sheet(id, title, kind) {
    let root = document.getElementById(id);
    if (root) root.remove();
    root = el('div', { id, class: 'hka-sheet-root ' + (kind || ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id + '-title' });
    root.innerHTML = `<div class="hka-sheet"><div class="hka-sheet-head"><span id="${id}-title">${esc(title)}</span><button type="button" class="hka-x" aria-label="${esc(T.close)}">${svg('x', 18)}</button></div><div class="hka-sheet-body"></div></div>`;
    document.body.appendChild(root);
    root.addEventListener('click', e => { if (e.target === root) closeSheet(root); });
    root.querySelector('.hka-x').addEventListener('click', () => closeSheet(root));
    root.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(root); });
    document.body.classList.add('hka-sheet-open');
    requestAnimationFrame(() => root.classList.add('open'));
    setTimeout(() => { const x = root.querySelector('.hka-x'); if (x && !root.contains(document.activeElement)) x.focus({ preventScroll: true }); }, 30);
    return { root, body: root.querySelector('.hka-sheet-body') };
  }
  function closeSheet(root) {
    if (!root) return;
    if (root._cancelVersionSwitch) root._cancelVersionSwitch();
    root.classList.remove('open'); showBar();
    setTimeout(() => { root.remove(); if (!document.querySelector('.hka-sheet-root')) document.body.classList.remove('hka-sheet-open'); }, 200);
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = [...document.querySelectorAll('.hka-sheet-root')].pop();
    if (open) closeSheet(open); else toggleTools(false);
  });

  /* ---------- Aa: tekstinnstillinger ---------- */
  function openSettings() {
    const r = br(); if (!r) return;
    const s = sheet('hka-settings', T.textSettings, 'bottom');
    const fontBtns = FONTS.map(([id, name]) => `<button type="button" class="hka-opt" data-font="${id}" aria-pressed="false">${esc(name)}</button>`).join('');
    s.body.innerHTML = `
      <div class="hka-field"><label for="hka-size" class="hka-label">${esc(T.size)}<span class="hka-val" id="hka-size-val"></span></label>
        <div class="hka-range-row"><button type="button" class="hka-step" data-step="-1" aria-label="${esc(T.smaller)}">A−</button>
        <input id="hka-size" type="range" min="15" max="37" step="1"><button type="button" class="hka-step big" data-step="1" aria-label="${esc(T.larger)}">A+</button></div></div>
      <div class="hka-field"><label for="hka-line" class="hka-label">${esc(T.spacing)}<span class="hka-val" id="hka-line-val"></span></label>
        <input id="hka-line" type="range" min="1.3" max="2.2" step="0.05"></div>
      <div class="hka-field"><span class="hka-label muted">${esc(T.font)}</span><div class="hka-grid">${fontBtns}</div></div>
      <div class="hka-field"><span class="hka-label muted">${esc(T.layout)}</span><div class="hka-grid" role="radiogroup" aria-label="${esc(T.layout)}">
        <button type="button" class="hka-opt tall" role="radio" data-layout="verse"><b>${esc(T.verses)}</b><small>${esc(T.versesHint)}</small></button>
        <button type="button" class="hka-opt tall" role="radio" data-layout="paragraph"><b>${esc(T.paras)}</b><small>${esc(T.parasHint)}</small></button></div></div>
      <div class="hka-field"><span class="hka-label muted">${esc(T.theme)}</span><div class="hka-grid three" role="radiogroup" aria-label="${esc(T.theme)}">
        <button type="button" class="hka-opt" role="radio" data-theme="light">${esc(T.light)}</button>
        <button type="button" class="hka-opt" role="radio" data-theme="cream">${esc(T.cream)}</button>
        <button type="button" class="hka-opt" role="radio" data-theme="dark">${esc(T.dark)}</button></div></div>`;
    const set = (k, v) => { r.settings[k] = v; r.applySettings(); };
    s.body.querySelector('#hka-size').addEventListener('input', e => set('fontSize', e.target.valueAsNumber));
    s.body.querySelector('#hka-line').addEventListener('input', e => set('lineHeight', Math.round(e.target.valueAsNumber * 100) / 100));
    s.body.querySelectorAll('.hka-step').forEach(b => b.addEventListener('click', () => set('fontSize', Math.max(15, Math.min(37, (r.settings.fontSize || 20) + +b.dataset.step)))));
    s.body.querySelectorAll('[data-font]').forEach(b => b.addEventListener('click', () => set('fontFamily', b.dataset.font)));
    s.body.querySelectorAll('[data-layout]').forEach(b => b.addEventListener('click', () => { set('layout', b.dataset.layout); if (r.renderActiveChapter) r.renderActiveChapter(); }));
    s.body.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => set('theme', b.dataset.theme)));
    syncSettingsSheet();
  }
  function syncSettingsSheet() {
    const r = br(), root = $('#hka-settings'); if (!r || !root) return;
    const st = r.settings, size = st.fontSize || 20, line = Number(st.lineHeight) || 1.75;
    const nf = new Intl.NumberFormat(LANG === 'no' ? 'nb' : LANG);
    root.querySelector('#hka-size').value = size; root.querySelector('#hka-size-val').textContent = `${size} px`;
    root.querySelector('#hka-line').value = line; root.querySelector('#hka-line-val').textContent = nf.format(line);
    root.querySelectorAll('.hka-step').forEach(b => { b.disabled = (+b.dataset.step < 0 && size <= 15) || (+b.dataset.step > 0 && size >= 37); });
    root.querySelectorAll('[data-font]').forEach(b => { const on = b.dataset.font === st.fontFamily; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    root.querySelectorAll('[data-layout]').forEach(b => { const on = b.dataset.layout === (st.layout || 'verse'); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    root.querySelectorAll('[data-theme]').forEach(b => { const on = b.dataset.theme === st.theme; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  }

  /* ---------- bokintroduksjon ---------- */
  const INTRO_COPY = {
    no: { author: 'Forfatter', date: 'Datering', genre: 'Sjanger', theme: 'Hovedtema', how: 'Hvordan lese boken best', done: 'Lukk og les', none: 'Det er ingen skriftlig introduksjon for denne boken ennå.' },
    en: { author: 'Author', date: 'Date', genre: 'Genre', theme: 'Main theme', how: 'How to read this book', done: 'Close and read', none: 'There is no written introduction for this book yet.' },
    es: { author: 'Autor', date: 'Fecha', genre: 'Género', theme: 'Tema principal', how: 'Cómo leer este libro', done: 'Cerrar y leer', none: 'Aún no hay una introducción escrita para este libro.' }
  }[LANG];
  window.hkaBookIntro = function (intro, bookName) {
    const C = INTRO_COPY;
    const s = sheet('hka-intro', intro ? intro.title : bookName, 'bottom');
    const fact = (label, value) => value ? `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>` : '';
    s.body.innerHTML = intro ? `
      <dl class="hka-intro-facts">${fact(C.author, intro.author)}${fact(C.date, intro.date)}${fact(C.genre, intro.genre)}</dl>
      <section class="hka-intro-theme"><h3>${esc(C.theme)}</h3><p>${esc(intro.theme)}</p></section>
      <div class="hka-intro-text">${(intro.summary || []).map(p => `<p>${esc(p)}</p>`).join('')}</div>
      ${intro.howToRead ? `<section class="hka-intro-how"><h3>${esc(C.how)}</h3><p>${esc(intro.howToRead)}</p></section>` : ''}`
      : `<div class="hka-intro-text"><p>${esc(C.none)}</p></div>`;
    const foot = el('div', { class: 'hka-intro-foot' });
    foot.innerHTML = `<button type="button">${esc(C.done)}</button>`;
    foot.firstChild.addEventListener('click', () => closeSheet(s.root));
    const card = s.root.querySelector('.hka-sheet');
    card.append(foot);
    const r = br();
    if (r && r.setupBottomSheetSwipeDown && window.innerWidth < 768) {
      r.setupBottomSheetSwipeDown(card, () => { s.root.style.display = 'none'; closeSheet(s.root); });
    }
  };

  /* ---------- velg bibeloversettelse ---------- */
  const VERSION_COPY = {
    no: { title:'Velg bibeloversettelse', unavailable:'Ikke tilgjengelig', loading:'Laster oversettelse …', error:'Kunne ikke laste denne oversettelsen. Den nåværende bibelteksten er beholdt. Prøv igjen.', empty:'Ingen oversettelser tilgjengelig akkurat nå.' },
    en: { title:'Choose Bible translation', unavailable:'Unavailable', loading:'Loading translation …', error:'Could not load this translation. Your current Bible text has been kept. Try again.', empty:'No translations available right now.' },
    es: { title:'Elegir traducción bíblica', unavailable:'No disponible', loading:'Cargando traducción …', error:'No se pudo cargar esta traducción. Se ha conservado el texto bíblico actual. Inténtalo de nuevo.', empty:'No hay traducciones disponibles en este momento.' }
  }[LANG];
  function openTranslationPicker() {
    const r = br(); if (!r) return;
    const s = sheet('hka-translation', VERSION_COPY.title, 'bottom');
    const editions = (r.bibles || []).filter(b => b && b.id);
    const currentLang = {no:'nor',en:'eng',es:'spa'}[LANG];
    const ordered = editions.slice().sort((a,b) => Number(b.language?.id === currentLang) - Number(a.language?.id === currentLang));
    const isUnavailable = id => typeof r.canSelectTranslation !== 'function' || !r.canSelectTranslation(id);
    let controller = null;
    s.root._cancelVersionSwitch = () => { controller?.abort(); };
    const list = el('div', { class:'hka-version-list', role:'group', 'aria-label':VERSION_COPY.title });
    const status = el('p', { class:'hka-version-status', role:'status', 'aria-live':'polite' });
    s.body.append(list, status);
    if (!ordered.length) { status.textContent = VERSION_COPY.empty; return; }
    const rows=[];
    for (const version of ordered) {
      const off = isUnavailable(version.id);
      const selected = version.id === r.selectedBibleId;
      const button = el('button', { type:'button', class:'hka-opt hka-version-option' + (selected?' on':''), 'aria-pressed':String(selected) },
        '<span><b>' + esc(version.name || version.id) + '</b><small>' + esc([version.language?.name, version.abbreviation, off ? VERSION_COPY.unavailable : ''].filter(Boolean).join(' · ')) + '</small></span>'
        + (selected ? '<span class="hka-version-check" aria-hidden="true">✓</span>' : ''));
      button.disabled = off;
      rows.push({button,off});
      button.addEventListener('click', async () => {
        if (controller || off) return;
        if (selected) { closeSheet(s.root); return; }
        controller = new AbortController();
        const signal = controller.signal;
        rows.forEach(row => row.button.disabled = true);
        status.textContent = VERSION_COPY.loading;
        try {
          await r.switchTranslation(version.id, signal);
          if (signal.aborted) return;
          controller = null;
          head();
          closeSheet(s.root);
        } catch (e) {
          if (signal.aborted) return;
          controller = null;
          status.textContent = VERSION_COPY.error;
          rows.forEach(row => row.button.disabled = row.off);
        }
      });
      list.appendChild(button);
    }
  }

  /* ---------- velg bibelbok ---------- */
  function openPicker() {
    const r = br(); if (!r || !(r.books || []).length) return;
    const s = sheet('hka-picker', T.pickBook, 'full');
    const tr = (r.bibles || []).find(t => t.id === r.selectedBibleId);
    const last = (r.history || []).find(h => h.bibleId === r.selectedBibleId) || (r.history || [])[0];
    s.body.classList.add('hka-picker-body');
    s.body.innerHTML = `
      <div class="hka-picker-fixed"><div class="hka-picker-top"><button type="button" class="hka-tr-btn">${esc(tr ? tr.name : r.selectedBibleId)} ${svg('down', 16)}</button></div>
      <label class="hka-book-search">${svg('search', 16)}<input type="search" placeholder="${esc(T.searchBook)}" aria-label="${esc(T.searchBook)}"></label></div>
      <div class="hka-books-scroll">${last ? `<button type="button" class="hka-last" data-chapter="${esc(last.chapterId)}" data-book="${esc(last.bookId)}"><span><small>${esc(T.lastRead)}</small><b>${esc(last.ref)}</b></span>${svg('arrowRight', 18)}</button>` : ''}
      <div class="hka-books"></div></div>`;
    s.body.querySelector('.hka-tr-btn').addEventListener('click', () => { closeSheet(s.root); openTranslationPicker(); });
    const lastBtn = s.body.querySelector('.hka-last');
    if (lastBtn) lastBtn.addEventListener('click', () => go(s.root, last.bookId, last.chapterId));
    const list = s.body.querySelector('.hka-books');
    const books = r.books, current = r.selectedBookId, curCh = String(r.selectedChapterId || '').split('_')[1];
    const split = books.length === 66 ? 39 : books.findIndex(b => +b.id === 40);
    const render = (q = '') => {
      const needle = q.trim().toLowerCase();
      list.innerHTML = '';
      books.forEach((b, i) => {
        if (needle && !b.name.toLowerCase().includes(needle)) return;
        if (!needle && (i === 0 || i === split)) list.appendChild(el('div', { class: 'hka-testament' }, esc(i === 0 ? T.ot : T.nt)));
        const open = !needle ? b.id === current : false;
        const row = el('div', { class: 'hka-book' + (b.id === current ? ' current' : '') });
        row.innerHTML = `<button type="button" class="hka-book-btn" aria-expanded="${open}">${esc(b.name)}${svg(open ? 'up' : 'down', 16)}</button><div class="hka-chapters"${open ? '' : ' hidden'}></div>`;
        const btn = row.querySelector('.hka-book-btn'), grid = row.querySelector('.hka-chapters');
        const fill = async () => {
          if (grid.childElementCount) return;
          let n = +b.id >= 1 && +b.id <= 66 && books.length >= 66 ? CHAPTERS[+b.id - 1] : 0;
          if (!n) { try { const res = await fetch(`/api/bible/bibles/${r.selectedBibleId}/books/${b.id}/chapters`); n = ((await res.json()).data || []).length; } catch (_) { n = 0; } }
          for (let c = 1; c <= n; c++) {
            const cb = el('button', { type: 'button', class: 'hka-ch' + (b.id === current && String(c) === curCh ? ' on' : '') }, String(c));
            cb.addEventListener('click', () => go(s.root, b.id, `${b.id}_${c}`));
            grid.appendChild(cb);
          }
        };
        btn.addEventListener('click', () => {
          const o = grid.hidden;
          list.querySelectorAll('.hka-book').forEach(other => {
            const g = other.querySelector('.hka-chapters'), b2 = other.querySelector('.hka-book-btn');
            if (other !== row && !g.hidden) { g.hidden = true; b2.setAttribute('aria-expanded', 'false'); b2.querySelector('svg').outerHTML = svg('down', 16); }
          });
          grid.hidden = !o; btn.setAttribute('aria-expanded', o);
          btn.querySelector('svg').outerHTML = svg(o ? 'up' : 'down', 16);
          if (o) fill();
        });
        if (open) fill();
        list.appendChild(row);
      });
    };
    render();
    s.body.querySelector('.hka-book-search input').addEventListener('input', e => { render(e.target.value); if (lastBtn) lastBtn.hidden = !!e.target.value.trim(); });
    const cur = list.querySelector('.hka-book.current');
    if (cur) requestAnimationFrame(() => cur.scrollIntoView({ block: 'center' }));
  }
  async function go(root, bookId, chapterId) {
    closeSheet(root);
    const r = br(); if (!r || !bookId || !chapterId) return;
    const book = (r.books || []).find(b => String(b.id) === String(bookId));
    if (!book || !/^[\w.-]+$/.test(String(chapterId))) return;
    bookId = book.id; chapterId = String(chapterId);
    if (r.selectedBookId !== bookId || !(r.chapters || []).length) await r.selectBook(bookId);
    await r.selectChapter(chapterId);
    const pane = $('.bible-content-pane'); if (pane) pane.scrollTop = 0;
    showBar();
  }

  /* ---------- versmeny som i appen ---------- */
  function verseCard() {
    const tb = $('#verse-context-toolbar'); if (!tb || tb.dataset.hka) return;
    tb.dataset.hka = '1';
    const ref = $('#sheet-verse-reference'), row = tb.querySelector('.sheet-scrollable-row');
    const get = id => document.getElementById(id);
    const head = el('div', { class: 'hka-vhead' });
    const x = el('button', { type: 'button', class: 'hka-vx', 'aria-label': T.clearSel }, svg('x', 18));
    x.addEventListener('click', e => { e.stopPropagation(); const r = br(); if (r) r.clearSelection(); });
    if (ref) head.appendChild(ref); head.appendChild(x);
    const actions = el('div', { class: 'hka-vactions', role: 'group' });
    const panels = {};
    const mkPanel = name => { const p = el('div', { class: 'hka-vpanel', 'data-panel': name, hidden: '' }); panels[name] = p; return p; };
    const action = (icon, label, onClick, panel) => {
      const b = el('button', { type: 'button', class: 'hka-vbtn' }, svg(icon, 18) + `<span>${esc(label)}</span>`);
      if (panel) b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', e => { e.stopPropagation(); onClick(b); });
      actions.appendChild(b); return b;
    };
    const togglePanel = (name, b) => {
      Object.entries(panels).forEach(([n, p]) => { const on = n === name && p.hidden; p.hidden = !on; });
      actions.querySelectorAll('[aria-expanded]').forEach(a => a.setAttribute('aria-expanded', a === b && !panels[name].hidden));
    };
    action('highlighter', T.highlight, b => togglePanel('hl', b), true);
    action('edit', T.note, () => get('toolbar-btn-save-user') && get('toolbar-btn-save-user').click());
    action('share', T.share, b => togglePanel('share', b), true);
    action('link', T.crossref, () => get('toolbar-btn-crossref') && get('toolbar-btn-crossref').click());
    action('more', T.more, b => togglePanel('more', b), true);

    // markeringsfarger: flytt eksisterende fargeknapper inn i panelet
    const hl = mkPanel('hl');
    row.querySelectorAll('.color-swatch-circle, .color-swatch-wrapper').forEach(n => {
      if (n.classList.contains('color-swatch-wrapper')) { hl.appendChild(n); return; }
      if (n.parentElement && n.parentElement.classList.contains('color-swatch-wrapper')) return;
      if (n.dataset.color === 'none') { n.removeAttribute('style'); n.innerHTML = svg('eraser', 17); n.setAttribute('aria-label', T.removeHl); n.classList.add('hka-erase'); }
      else n.setAttribute('aria-label', (n.getAttribute('title') || ''));
      hl.appendChild(n);
    });
    const erase = hl.querySelector('.hka-erase'); if (erase) hl.appendChild(erase);
    const custom = get('custom-color-swatch-btn'); if (custom) custom.setAttribute('aria-label', T.customColor);
    // del og mer: flytt eksisterende knapper (beholder klikkhandlerne)
    const share = mkPanel('share'), more = mkPanel('more');
    const move = (id, panel, icon, label) => { const b = get(id); if (!b) return; b.className = 'hka-vopt'; b.removeAttribute('style'); b.innerHTML = svg(icon, 17) + `<span>${esc(label)}</span>` + (id === 'toolbar-btn-bookmark' ? '<span id="toolbar-bookmark-text" hidden></span>' : ''); panel.appendChild(b); };
    move('toolbar-btn-download', share, 'copy', T.copy);
    move('toolbar-btn-image', share, 'image', T.image);
    move('toolbar-btn-share', share, 'share', T.shareTo);
    move('toolbar-btn-bookmark', more, 'bookmark', T.save);
    move('toolbar-btn-lookup', more, 'book', T.lookup);
    const clear = get('toolbar-btn-clear'); if (clear) clear.hidden = true;
    tb.prepend(head); tb.appendChild(actions); tb.appendChild(hl); tb.appendChild(share); tb.appendChild(more);
    if (row) row.classList.add('hka-gone');
    if (clear) clear.classList.add('hka-gone');
    // lukk underpaneler når et nytt vers velges
    new MutationObserver(() => { const shown = tb.style.display === 'flex'; document.body.classList.toggle('hka-verse-open', shown); if (!shown) Object.values(panels).forEach(p => { p.hidden = true; }); actions.querySelectorAll('[aria-expanded]').forEach(a => a.setAttribute('aria-expanded', 'false')); })
      .observe(tb, { attributes: true, attributeFilter: ['style'] });
  }

  /* ---------- knapper øverst til høyre (bokmerker + søk) ---------- */
  function topTools() {
    const area = $('.bible-reading-area'); if (!area || $('#hka-top')) return;
    const top = el('div', { id: 'hka-top' });
    const bm = el('button', { type: 'button', class: 'hka-round', 'aria-label': T.bookmarks }, svg('bookmark', 18));
    bm.addEventListener('click', e => { e.stopPropagation(); openPanel('bookmarks'); });
    const se = el('button', { type: 'button', class: 'hka-search-pill' }, svg('search', 18) + `<span>${esc(T.searchBtn)}</span>`);
    se.setAttribute('aria-label', T.search);
    se.addEventListener('click', e => { e.stopPropagation(); openSearch(); });
    top.append(bm, se);
    area.appendChild(top);
  }

  function tick() {
    const r = br(); if (!r) return false;
    patchSettings(r); bar(); verseCard(); topTools(); head(); syncAudio();
    return true;
  }

  function start() {
    document.body.classList.add('hkapp');
    const wait = setInterval(() => { if (tick()) clearInterval(wait); }, 150);
    setTimeout(() => clearInterval(wait), 20000);
    const obs = new MutationObserver(() => { if (br()) head(); });
    ['#current-chapter-number', '#floating-nav-info-pill', '#bible-reading-pane'].forEach(s => {
      const n = $(s); if (n) obs.observe(n, { childList: true, characterData: true, subtree: s !== '#bible-reading-pane' });
    });
    document.addEventListener('click', () => setTimeout(syncAudio, 400));
  }
  // delt med js/bible-app-dict.js (Bibelordbok og søk)
  window.__hka = { LANG, T, svg, esc, el, br, sheet, closeSheet, showBar, openTranslationPicker };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
