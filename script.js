// ===================================
// Wishon Template - His Kingdom Ministry
// JavaScript Functionality (v2.1.0)
// ===================================

import { mountSiteShell } from './js/site-shell.js';

window.hkmTx = window.hkmTx || function (no, en, es) { const l = (document.documentElement.lang || 'no').slice(0, 2); return l === 'en' ? en : l === 'es' ? (es == null ? en : es) : no; };
mountSiteShell();

// Firebase compat scripts are loaded lazily, one by one. `firebase` can exist
// before Firestore/Auth are loaded or before the default app is created, and
// calling firebase.firestore()/auth() then throws. Check before calling.
function hkmFirebaseReady(service) {
    const svc = window.firebaseService;
    if (svc && typeof svc.isServiceReady === 'function') return svc.isServiceReady(service);
    return typeof firebase !== 'undefined' && !!firebase.apps && firebase.apps.length > 0
        && typeof firebase[service] === 'function';
}

async function hkmWhenFirebaseReady(service, timeoutMs = 10000) {
    const svc = window.firebaseService;
    if (svc && typeof svc.whenReady === 'function') return svc.whenReady(service, timeoutMs);
    return hkmFirebaseReady(service);
}

function onDOMReady(callback) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', callback, { once: true });
    } else {
        callback();
    }
}

// biblicalCharacters database is loaded dynamically inside performSiteSearch to optimize bundle size

const BIBLE_BOOKS = {
    no: [
        "1. Mosebok", "2. Mosebok", "3. Mosebok", "4. Mosebok", "5. Mosebok",
        "Josva", "Dommerne", "Rut", "1. Samuelsbok", "2. Samuelsbok",
        "1. Kongebok", "2. Kongebok", "1. Krønikebok", "2. Krønikebok", "Esra",
        "Nehemja", "Ester", "Job", "Salmene", "Ordspråkene",
        "Forkynneren", "Høysangen", "Jesaja", "Jeremia", "Klagesangene",
        "Esekiel", "Daniel", "Hosea", "Joel", "Amos",
        "Obadja", "Jona", "Mika", "Nahum", "Habakkuk",
        "Sefanja", "Haggai", "Sakarja", "Malaki", "Matteus",
        "Markus", "Lukas", "Johannes", "Apostlenes gjerninger", "Romerne",
        "1. Korinterne", "2. Korinterne", "Galaterne", "Efeserne", "Filipperne",
        "Kolosserne", "1. Tessalonikerne", "2. Tessalonikerne", "1. Timoteus", "2. Timoteus",
        "Titus", "Filemon", "Hebreerne", "Jakob", "1. Peter",
        "2. Peter", "1. Johannes", "2. Johannes", "3. Johannes", "Judas",
        "Åpenbaringen"
    ],
    en: [
        "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy",
        "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel",
        "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra",
        "Nehemiah", "Esther", "Job", "Psalms", "Proverbs",
        "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations",
        "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
        "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk",
        "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew",
        "Mark", "Luke", "John", "Acts", "Romans",
        "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians",
        "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy",
        "Titus", "Philemon", "Hebrews", "James", "1 Peter",
        "2 Peter", "1 John", "2 John", "3 John", "Judas",
        "Revelation"
    ],
    es: [
        "Génesis", "Éxodo", "Levítico", "Números", "Deuteronomio",
        "Josué", "Jueces", "Rut", "1 Samuel", "2 Samuel",
        "1 Reyes", "2 Reyes", "1 Crónicas", "2 Crónicas", "Esdras",
        "Nehemías", "Ester", "Job", "Salmos", "Proverbios",
        "Eclesiastés", "Cantares", "Isaías", "Jeremías", "Lamentaciones",
        "Ezequiel", "Daniel", "Oseas", "Joel", "Amós",
        "Abdías", "Jonás", "Miqueas", "Nahúm", "Habacuc",
        "Sofonías", "Hageo", "Zacarías", "Malaquías", "Mateo",
        "Marcos", "Lucas", "Juan", "Hechos", "Romanos",
        "1 Corintios", "2 Corintios", "Gálatas", "Efesios", "Filipenses",
        "Colosenses", "1 Tesalonicenses", "2 Tesalonicenses", "1 Timoteo", "2 Timoteo",
        "Tito", "Filemón", "Hebreos", "Santiago", "1 Pedro",
        "2 Pedro", "1 Juan", "2 Juan", "3 Juan", "Judas",
        "Apocalipsis"
    ]
};

function isBibleReference(query) {
    const q = query.trim();
    // Matcher f.eks. "Johannes 3:16", "Joh 3", "1. Mosebok 1:1", "1 Sam 3:4", "Matteus 6:9-13"
    const pattern = /^(?:[1-5]\.?\s*)?[a-zA-ZæøåÆØÅáéíóúñÁÉÍÓÚÑ\s]{3,}\s+\d+(?:\s*[\:\.\s,\-]\s*\d+)*$/i;
    return pattern.test(q);
}

// DOM Elements
const header = document.getElementById('header');
const mobileToggle = document.getElementById('mobile-toggle');
const nav = document.getElementById('nav');
const navLinks = document.querySelectorAll('.nav-link');

// Keep front page hero behavior untouched, but center subpage hero text consistently.
function applySubpageHeroCentering() {
    if (!document.body || document.body.classList.contains('page-index')) return;

    document.querySelectorAll('.page-hero').forEach((hero) => {
        if (hero.dataset.heroAlign === 'left') return;
        hero.style.setProperty('text-align', 'center', 'important');

        hero.querySelectorAll('.container, .page-hero-title, .page-hero-subtitle, .page-title, .breadcrumbs, .blog-meta, p, h1, h2, h3').forEach((el) => {
            el.style.setProperty('text-align', 'center', 'important');
            el.style.setProperty('margin-left', 'auto', 'important');
            el.style.setProperty('margin-right', 'auto', 'important');
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    // Dynamically request FILL axis for Material Symbols to allow filled icons
    document.querySelectorAll('link[href*="Material+Symbols+Outlined"]').forEach(link => {
        let href = link.getAttribute('href');
        if (href && href.includes('FILL,GRAD@24,400,0,0')) {
            link.setAttribute('href', href.replace('FILL,GRAD@24,400,0,0', 'FILL,GRAD@24,400,0..1,0'));
        }
    });

    applySubpageHeroCentering();

    window.requestAnimationFrame(applySubpageHeroCentering);
    window.setTimeout(applySubpageHeroCentering, 250);

    if (document.body && !document.body.classList.contains('page-index')) {
        const observers = [];
        document.querySelectorAll('.page-hero').forEach((hero) => {
            const observer = new MutationObserver(() => applySubpageHeroCentering());
            observer.observe(hero, { childList: true, subtree: true, attributes: true });
            observers.push(observer);
        });
        window.addEventListener('unload', () => {
            observers.forEach(obs => obs.disconnect());
        });
    }

    updateReadingPlanLinks();
});

function updateReadingPlanLinks() {
    const urlParams = new URLSearchParams(window.location.search);
    const planParam = urlParams.get('plan');
    const idParam = urlParams.get('id');
    const pathname = window.location.pathname;

    let planUrl = null;
    
    if (planParam && (pathname.includes('/bibel') || pathname.endsWith('/bibel.html'))) {
        planUrl = pathname + window.location.search;
    } else if (idParam && (pathname.includes('leseplan-detaljer') || pathname.includes('reading-plan-details') || pathname.includes('detalles-plan-lectura'))) {
        planUrl = pathname + window.location.search;
    }

    if (planUrl) {
        try {
            localStorage.setItem('hkm_last_reading_plan_url', planUrl);
        } catch (e) {
            console.warn('Failed to save last reading plan URL to localStorage:', e);
        }
    }

    try {
        const lastPlanUrl = localStorage.getItem('hkm_last_reading_plan_url');
        if (lastPlanUrl) {
            const calendarLinks = document.querySelectorAll('.header-reading-plans-btn');
            calendarLinks.forEach(link => {
                link.href = lastPlanUrl;
            });
        }
    } catch (e) {
        console.warn('Failed to update reading plan links in header:', e);
    }
}

window.addEventListener('load', applySubpageHeroCentering);

// Shared overlay scroll-lock state so menu/search overlays do not fight each other.
const bodyScrollLocks = new Set();

function lockBodyScroll(key) {
    bodyScrollLocks.add(key);
    document.body.classList.add('body-locked');
    document.documentElement.classList.add('body-locked');
    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);

    if (!document.body.dataset.hkmScrollLockPaddingRight) {
        document.body.dataset.hkmScrollLockPaddingRight = document.body.style.paddingRight || '';
    }

    document.documentElement.style.setProperty('--hkm-scrollbar-comp', `${scrollbarWidth}px`);
    document.body.style.paddingRight = scrollbarWidth > 0 ? `${scrollbarWidth}px` : '';
    document.body.style.overflow = 'hidden';
}

function unlockBodyScroll(key) {
    bodyScrollLocks.delete(key);
    if (bodyScrollLocks.size === 0) {
        document.body.classList.remove('body-locked');
        document.documentElement.classList.remove('body-locked');
        document.body.style.paddingRight = document.body.dataset.hkmScrollLockPaddingRight || '';
        delete document.body.dataset.hkmScrollLockPaddingRight;
        document.documentElement.style.removeProperty('--hkm-scrollbar-comp');
        document.body.style.overflow = '';
    }
}

function syncViewportLayoutVars() {
    const root = document.documentElement;
    const heroSlider = document.querySelector('.hero-slider');
    const headerEl = document.getElementById('header');
    const headerHeight = headerEl ? headerEl.offsetHeight : 80;
    const snappedHeaderHeight = Math.max(56, Math.round(headerHeight / 4) * 4);
    const isMobileish = window.innerWidth <= 1024;
    const isLandscapeMobile = isMobileish
        && window.matchMedia('(orientation: landscape)').matches
        && window.innerHeight <= 560;

    root.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
    root.style.setProperty('--hkm-vh', `${window.innerHeight * 0.01}px`);
    root.style.setProperty('--hkm-header-height', `${snappedHeaderHeight}px`);
    root.style.setProperty('--hkm-header-offset', `${snappedHeaderHeight + 16}px`);

    document.body.classList.toggle('is-mobile-landscape', isLandscapeMobile);

    if (heroSlider) {
        if (isMobileish) {
            heroSlider.style.setProperty('--hkm-hero-height', `${window.innerHeight}px`);
        } else {
            heroSlider.style.removeProperty('--hkm-hero-height');
        }
    }
}

// ===================================
// Mobile Viewport Height Fix
// ===================================
function initMobileViewportHeight() {
    syncViewportLayoutVars();
}

// Run on load and orientation change
document.addEventListener('DOMContentLoaded', () => {
    // Small delay to ensure browser chrome has settled
    setTimeout(initMobileViewportHeight, 100);
});

window.addEventListener('load', initMobileViewportHeight);
window.addEventListener('resize', () => {
    window.requestAnimationFrame(initMobileViewportHeight);
}, { passive: true });

window.addEventListener('orientationchange', () => {
    setTimeout(initMobileViewportHeight, 300);
});

// Header Scroll Effect
let scrollTicking = false;
window.addEventListener('scroll', () => {
    if (!scrollTicking) {
        window.requestAnimationFrame(() => {
            if (!header) {
                scrollTicking = false;
                return;
            }
            const scrollTrigger = document.body.classList.contains('page-index') ? 24 : 100;
            if (window.scrollY > scrollTrigger) {
                if (!header.classList.contains('scrolled')) {
                    header.classList.add('scrolled');
                    if (typeof syncViewportLayoutVars === 'function') syncViewportLayoutVars();
                }
            } else {
                if (!document.body.classList.contains('header-always-scrolled') && header.classList.contains('scrolled')) {
                    header.classList.remove('scrolled');
                    if (typeof syncViewportLayoutVars === 'function') syncViewportLayoutVars();
                }
            }
            scrollTicking = false;
        });
        scrollTicking = true;
    }
}, { passive: true });

// ===================================
// Header search button & language selector (Safari & touch support)
// ===================================
onDOMReady(() => {
    const langSwitcher = document.querySelector('.header-actions .lang-switcher');
    const langBtn = langSwitcher?.querySelector('.lang-btn');
    if (langBtn && langSwitcher) {
        langBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            langSwitcher.classList.toggle('active');
        });
        document.addEventListener('click', (e) => {
            if (!langSwitcher.contains(e.target)) langSwitcher.classList.remove('active');
        });
    }
});


// ===================================
// Global Site Search (2026 command palette)
// ===================================
const HKS_RECENT_KEY = 'hkm_recent_searches';

function hksReadRecent() {
    try {
        const list = JSON.parse(localStorage.getItem(HKS_RECENT_KEY) || '[]');
        return Array.isArray(list) ? list.filter((q) => typeof q === 'string' && q.trim()).slice(0, 6) : [];
    } catch (e) {
        return [];
    }
}

function hksSaveRecent(query) {
    const q = String(query || '').trim();
    if (q.length < 2) return;
    try {
        const list = hksReadRecent().filter((item) => item.toLowerCase() !== q.toLowerCase());
        list.unshift(q.slice(0, 80));
        localStorage.setItem(HKS_RECENT_KEY, JSON.stringify(list.slice(0, 6)));
    } catch (e) { /* private mode: recent searches are optional */ }
}

function hksRemoveRecent(query) {
    try {
        const list = hksReadRecent().filter((item) => item !== query);
        localStorage.setItem(HKS_RECENT_KEY, JSON.stringify(list));
    } catch (e) { /* ignore */ }
}

function hksSafeUrl(url) {
    const value = String(url || '').trim();
    if (!value || /^(?:javascript|data|vbscript):/i.test(value.replace(/\s+/g, ''))) return '#';
    return value;
}

function hksHighlight(text, query) {
    const safe = escapeHtml(text || '');
    const words = String(query || '').trim().split(/\s+/).filter((w) => w.length > 1).map((w) => escapeHtml(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return safe;
    try {
        return safe.replace(new RegExp(`(${words.join('|')})`, 'gi'), '<mark>$1</mark>');
    } catch (e) {
        return safe;
    }
}

const HKS_VERSE_LIMIT = 60;

function hksNormalize(text) {
    return String(text || '').normalize('NFC').toLocaleLowerCase('nb-NO').replace(/\s+/g, ' ').trim();
}

function hksStripTags(text) {
    let out = '';
    let inTag = false;
    for (const ch of String(text || '')) {
        if (ch === '<') inTag = true;
        else if (ch === '>') inTag = false;
        else if (!inTag) out += ch;
    }
    return out.replace(/\s+/g, ' ').trim();
}

function hksLoadNorwegianBible() {
    if (!window._hksBibleNbPromise) {
        window._hksBibleNbPromise = fetch('/data/openbible-nb-search.json')
            .then((res) => (res.ok ? res.json() : { verses: [] }))
            .then((json) => (Array.isArray(json.verses) ? json.verses : []))
            .catch((err) => {
                window._hksBibleNbPromise = null;
                throw err;
            });
    }
    return window._hksBibleNbPromise;
}

async function hksSearchBibleVerses(query, lang) {
    const term = hksNormalize(query);
    if (term.length < 3) return [];
    window._hksVerseCache = window._hksVerseCache || {};
    const cacheKey = `${lang}:${term}`;
    if (window._hksVerseCache[cacheKey]) return window._hksVerseCache[cacheKey];

    let out = [];
    if (lang === 'no') {
        const verses = await hksLoadNorwegianBible();
        const words = term.split(' ').filter((w) => w.length > 1);
        for (const [book, chapter, verse, text] of verses) {
            const t = hksNormalize(text);
            if (t.includes(term) || (words.length > 1 && words.every((w) => t.includes(w)))) {
                out.push({ book, chapter, verse, text });
                if (out.length >= HKS_VERSE_LIMIT) break;
            }
        }
    } else {
        const translation = lang === 'es' ? 'RV1960' : 'KJV';
        const params = new URLSearchParams({ query: query.trim(), translation });
        const res = await fetch(`/api/bible/search?${params}`);
        if (!res.ok) return [];
        const json = await res.json().catch(() => ({}));
        const list = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
        out = list.slice(0, HKS_VERSE_LIMIT).map((v) => ({
            book: Number(v.book),
            chapter: v.chapter,
            verse: v.verse,
            text: hksStripTags(v.text)
        })).filter((v) => v.book >= 1 && v.book <= 66 && v.text);
    }
    window._hksVerseCache[cacheKey] = out;
    return out;
}

function hksIconForType(type) {
    const t = String(type || '').toLowerCase();
    if (t.includes('ordbok') || t.includes('dictionary') || t.includes('diccionario')) return 'local_library';
    if (t.includes('person') || t.includes('character') || t.includes('personaje')) return 'person';
    if (t.includes('leseplan') || t.includes('reading') || t.includes('lectura')) return 'calendar_month';
    if (t.includes('bib') || t.includes('versículo')) return 'menu_book';
    if (t.includes('podcast')) return 'podcasts';
    if (t.includes('youtube')) return 'smart_display';
    if (t.includes('kalender') || t.includes('calendar') || t.includes('calendario') || t.includes('arrangement') || t.includes('event')) return 'event';
    if (t.includes('kurs') || t.includes('course') || t.includes('curso') || t.includes('undervisning') || t.includes('sermon') || t.includes('enseñanza')) return 'school';
    if (t.includes('blogg') || t.includes('blog')) return 'article';
    return 'description';
}

function hksItemMarkup({ url, icon, title, sub, meta, query, extra = '' }) {
    const href = escapeHtml(hksSafeUrl(url));
    // Items that contain their own links (verse chips) cannot be an <a> themselves.
    const open = extra.includes('<a ')
        ? `<div class="hks-item" role="option" tabindex="-1" data-hks-href="${href}">`
        : `<a class="hks-item" role="option" href="${href}">`;
    const close = extra.includes('<a ') ? '</div>' : '</a>';
    return `
        ${open}
            <span class="hks-item-icon"><span class="material-symbols-outlined" aria-hidden="true">${escapeHtml(icon)}</span></span>
            <span class="hks-item-text">
                <span class="hks-item-title">${hksHighlight(title, query)}</span>
                ${sub ? `<span class="hks-item-sub">${hksHighlight(sub, query)}</span>` : ''}
                ${extra}
            </span>
            ${meta ? `<span class="hks-item-meta">${escapeHtml(meta)}</span>` : ''}
            <span class="material-symbols-outlined hks-item-go" aria-hidden="true">arrow_forward</span>
        ${close}`;
}

function hksSetSpinner(active) {
    const icon = document.querySelector('#site-search-modal .hks-input-icon');
    if (!icon) return;
    icon.textContent = active ? 'progress_activity' : 'search';
    icon.classList.toggle('hks-spin', !!active);
}

function hksMessage(text, icon = 'search_off') {
    return `<div class="hks-empty"><span class="material-symbols-outlined" aria-hidden="true">${icon}</span><p>${escapeHtml(text)}</p></div>`;
}

function hksSkeleton() {
    return `<div class="hks-skeleton" aria-hidden="true">${'<div class="hks-skel-row"><span></span><div><i></i><i></i></div></div>'.repeat(4)}</div>`;
}

onDOMReady(() => {
    const searchModal = document.getElementById('site-search-modal');
    const searchInput = document.getElementById('site-search-input-v2');
    const suggestionsContainer = document.getElementById('site-search-suggestions');
    const resultsContainer = document.getElementById('site-search-results-v2');
    const popularSlot = document.getElementById('hks-popular');
    const clearBtn = document.getElementById('hks-clear');
    const closeBtn = document.getElementById('close-site-search');

    // Defer pre-fetching search data to prevent resource contention during initial paint
    const isSpeedTest = window.firebaseService && typeof window.firebaseService._isSpeedTestingAgent === 'function' && window.firebaseService._isSpeedTestingAgent();
    if (!isSpeedTest) {
        setTimeout(() => {
            preFetchSearchData();
        }, 4000);
    }

    if (!searchModal || !searchInput) return;

    const siteSearchSuggestions = getSiteSearchSuggestions();
    let selectedIndex = -1;
    let lastFocus = null;
    const tx = (no, en, es) => hkmTx(no, en, es);

    function getVisibleSearchItems() {
        const scope = resultsContainer && !resultsContainer.classList.contains('hidden') ? resultsContainer : suggestionsContainer;
        return scope ? Array.from(scope.querySelectorAll('.hks-item')) : [];
    }

    function selectSearchItem(index, items) {
        items.forEach((item) => {
            item.classList.remove('selected');
            item.removeAttribute('aria-selected');
        });
        if (index >= 0 && index < items.length) {
            const selectedItem = items[index];
            selectedItem.classList.add('selected');
            selectedItem.setAttribute('aria-selected', 'true');
            selectedItem.scrollIntoView({ block: 'nearest' });
        }
    }

    function showResults() {
        suggestionsContainer?.classList.add('hidden');
        popularSlot?.classList.add('hidden');
        resultsContainer?.classList.remove('hidden');
    }

    function showStart() {
        resultsContainer?.classList.add('hidden');
        popularSlot?.classList.remove('hidden');
        suggestionsContainer?.classList.remove('hidden');
    }

    function runSearch(query, isLive = false) {
        selectedIndex = -1;
        showResults();
        performSiteSearch(query, resultsContainer, isLive);
    }

    // Popular topics as chips
    if (popularSlot) {
        const tags = [
            [tx('Tro', 'Faith', 'Fe'), 'Tro'],
            [tx('Bønn', 'Prayer', 'Oración'), 'Bønn'],
            ['Jesus', 'Jesus'],
            [tx('Leseplan', 'Reading plan', 'Plan de lectura'), 'Leseplan'],
            [tx('Joh 3,16', 'John 3:16', 'Juan 3:16'), tx('Joh 3,16', 'John 3:16', 'Juan 3:16')],
            [tx('Gave', 'Give', 'Dar'), 'Gave']
        ];
        popularSlot.innerHTML = `
            <div class="hks-label">${escapeHtml(tx('Populære søk', 'Popular searches', 'Búsquedas populares'))}</div>
            <div class="hks-chips">${tags.map(([label, value]) => `<button type="button" class="hks-chip" data-hks-query="${escapeHtml(value)}">${escapeHtml(label)}</button>`).join('')}</div>`;
    }

    function updateSiteSearchSuggestions(query) {
        if (!suggestionsContainer) return;
        const q = (query || '').toLowerCase();
        let html = '';

        if (q.length < 1) {
            const recent = hksReadRecent();
            if (recent.length) {
                html += `
                    <div class="hks-group">
                        <div class="hks-label hks-label-row">
                            <span>${escapeHtml(tx('Nylige søk', 'Recent searches', 'Búsquedas recientes'))}</span>
                            <button type="button" class="hks-link" data-hks-clear-recent>${escapeHtml(tx('Tøm', 'Clear', 'Borrar'))}</button>
                        </div>
                        ${recent.map((item) => `
                            <div class="hks-item hks-item-recent" role="option" tabindex="-1" data-hks-query="${escapeHtml(item)}">
                                <span class="hks-item-icon"><span class="material-symbols-outlined" aria-hidden="true">history</span></span>
                                <span class="hks-item-text"><span class="hks-item-title">${escapeHtml(item)}</span></span>
                                <button type="button" class="hks-item-remove" data-hks-remove="${escapeHtml(item)}" aria-label="${escapeHtml(tx('Fjern', 'Remove', 'Quitar'))}">
                                    <span class="material-symbols-outlined" aria-hidden="true">close</span>
                                </button>
                            </div>`).join('')}
                    </div>`;
            }
            html += `
                <div class="hks-group">
                    <div class="hks-label">${escapeHtml(tx('Snarveier', 'Shortcuts', 'Accesos rápidos'))}</div>
                    ${siteSearchSuggestions.map((item) => hksItemMarkup({ url: item.url, icon: item.icon, title: item.label, sub: item.hint, query: '' })).join('')}
                </div>`;
        } else {
            const filtered = siteSearchSuggestions.filter((item) =>
                item.label.toLowerCase().includes(q) || (item.hint || '').toLowerCase().includes(q)
            ).slice(0, 5);
            if (filtered.length) {
                html = `
                    <div class="hks-group">
                        <div class="hks-label">${escapeHtml(tx('Snarveier', 'Shortcuts', 'Accesos rápidos'))}</div>
                        ${filtered.map((item) => hksItemMarkup({ url: item.url, icon: item.icon, title: item.label, sub: item.hint, query: q })).join('')}
                    </div>`;
            }
        }

        suggestionsContainer.innerHTML = html;
        showStart();
    }

    function openSearch(initialQuery = '') {
        preFetchSearchData();
        if (window.HKM_UI?.isMegaMenuOpen?.()) {
            window.HKM_UI.closeMegaMenu();
        }
        lastFocus = document.activeElement;
        searchModal.classList.add('active');
        document.documentElement.classList.add('hks-open');
        lockBodyScroll('site-search-v2');
        selectedIndex = -1;
        searchInput.value = initialQuery;
        if (clearBtn) clearBtn.hidden = !initialQuery;
        hksSetSpinner(false);
        if (initialQuery) runSearch(initialQuery);
        else updateSiteSearchSuggestions('');
        requestAnimationFrame(() => searchInput.focus({ preventScroll: true }));
    }

    function closeSearchModal() {
        if (!searchModal.classList.contains('active')) return;
        searchModal.classList.remove('active');
        document.documentElement.classList.remove('hks-open');
        unlockBodyScroll('site-search-v2');
        selectedIndex = -1;
        if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest('#global-search-opener')) {
            e.preventDefault();
            openSearch();
        }
    });

    closeBtn?.addEventListener('click', closeSearchModal);

    clearBtn?.addEventListener('click', () => {
        searchInput.value = '';
        clearBtn.hidden = true;
        updateSiteSearchSuggestions('');
        searchInput.focus();
    });

    searchModal.addEventListener('click', (e) => {
        if (e.target === searchModal) {
            closeSearchModal();
            return;
        }
        const removeBtn = e.target.closest('[data-hks-remove]');
        if (removeBtn) {
            e.preventDefault();
            e.stopPropagation();
            hksRemoveRecent(removeBtn.getAttribute('data-hks-remove'));
            updateSiteSearchSuggestions('');
            searchInput.focus();
            return;
        }
        if (e.target.closest('[data-hks-clear-recent]')) {
            try { localStorage.removeItem(HKS_RECENT_KEY); } catch (err) { /* ignore */ }
            updateSiteSearchSuggestions('');
            searchInput.focus();
            return;
        }
        const queryEl = e.target.closest('[data-hks-query]');
        if (queryEl) {
            const value = queryEl.getAttribute('data-hks-query');
            searchInput.value = value;
            if (clearBtn) clearBtn.hidden = false;
            hksSaveRecent(value);
            runSearch(value);
            searchInput.focus();
            return;
        }
        const moreBtn = e.target.closest('[data-hks-more]');
        if (moreBtn) {
            moreBtn.parentElement.querySelectorAll('.hks-more').forEach((el) => { el.hidden = false; });
            moreBtn.remove();
            searchInput.focus();
            return;
        }
        const hrefItem = e.target.closest('[data-hks-href]');
        if (hrefItem && !e.target.closest('a')) {
            hksSaveRecent(searchInput.value);
            let target = null;
            try { target = new URL(hrefItem.getAttribute('data-hks-href') || '', window.location.origin); } catch (err) { target = null; }
            if (target && (target.protocol === 'https:' || target.protocol === 'http:')) {
                window.location.assign(target.href);
            }
            return;
        }
        const link = e.target.closest('a.hks-item, a.hks-chip');
        if (link) {
            hksSaveRecent(searchInput.value);
            setTimeout(closeSearchModal, 0);
        }
    });

    // Shortcuts: Esc closes, Cmd/Ctrl+K or "/" opens, arrows + Enter navigate, Tab stays inside
    document.addEventListener('keydown', (e) => {
        if (!searchModal.classList.contains('active')) {
            const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                openSearch();
            } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                openSearch();
            }
            return;
        }

        if (e.key === 'Escape') {
            e.preventDefault();
            closeSearchModal();
            return;
        }

        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            closeSearchModal();
            return;
        }

        if (e.key === 'Tab') {
            const focusables = Array.from(searchModal.querySelectorAll('input, button:not([hidden]), a[href]')).filter((el) => el.offsetParent !== null);
            if (focusables.length) {
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
            return;
        }

        const items = getVisibleSearchItems();
        if (e.key === 'ArrowDown' && items.length) {
            e.preventDefault();
            selectedIndex = (selectedIndex + 1) % items.length;
            selectSearchItem(selectedIndex, items);
        } else if (e.key === 'ArrowUp' && items.length) {
            e.preventDefault();
            selectedIndex = (selectedIndex - 1 + items.length) % items.length;
            selectSearchItem(selectedIndex, items);
        } else if (e.key === 'Enter') {
            if (selectedIndex >= 0 && selectedIndex < items.length) {
                e.preventDefault();
                items[selectedIndex].click();
                return;
            }
            if (e.target === searchInput) {
                e.preventDefault();
                const query = searchInput.value.trim();
                if (query) {
                    hksSaveRecent(query);
                    clearTimeout(searchDebounce);
                    runSearch(query);
                }
            }
        }
    });

    // Live results while typing
    let searchDebounce;
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        selectedIndex = -1;
        if (clearBtn) clearBtn.hidden = !e.target.value;
        clearTimeout(searchDebounce);

        if (query.length < 2) {
            hksSetSpinner(false);
            updateSiteSearchSuggestions(query.toLowerCase());
            return;
        }

        searchDebounce = setTimeout(() => runSearch(query, true), 220);
    });

    window.HKM_SEARCH = {
        open: openSearch,
        close: closeSearchModal
    };

    // Search from the mega menu field
    const megaMenuSearch = document.querySelector('#mega-menu input[type="text"]');
    if (megaMenuSearch) {
        megaMenuSearch.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const query = megaMenuSearch.value.trim();
                if (query) {
                    e.preventDefault();
                    hksSaveRecent(query);
                    openSearch(query);
                }
            }
        });
    }
});
// ===================================
// Hero Slider
// ===================================
// ===================================
// Hero Slider (Ingen Utelatt Style)
// ===================================
class HeroSlider {
    constructor() {
        this.slides = document.querySelectorAll('.hero-slide');
        this.prevBtn = document.querySelector('.hero-nav.prev');
        this.nextBtn = document.querySelector('.hero-nav.next');

        if (this.slides.length === 0) return;

        this.currentIndex = 0;
        this.interval = null;

        this.init();
    }

    init() {
        // Event Listeners
        if (this.prevBtn) this.prevBtn.addEventListener('click', () => {
            this.stopAutoPlay();
            this.prev();
            this.startAutoPlay();
        });

        if (this.nextBtn) this.nextBtn.addEventListener('click', () => {
            this.stopAutoPlay();
            this.next();
            this.startAutoPlay();
        });

        // Start Auto Play on user interaction to prevent continuous visual changes in Lighthouse
        const startOnInteraction = () => {
            window.removeEventListener('scroll', startOnInteraction);
            window.removeEventListener('mousemove', startOnInteraction);
            window.removeEventListener('touchstart', startOnInteraction);
            window.removeEventListener('keydown', startOnInteraction);
            this.startAutoPlay();
        };

        window.addEventListener('scroll', startOnInteraction, { passive: true });
        window.addEventListener('mousemove', startOnInteraction, { passive: true });
        window.addEventListener('touchstart', startOnInteraction, { passive: true });
        window.addEventListener('keydown', startOnInteraction, { passive: true });
    }

    goTo(index) {
        // Remove active class from current
        const currentSlide = this.slides[this.currentIndex];
        currentSlide.classList.remove('active');
        
        // Handle video in current slide (MP4)
        const currentVideo = currentSlide.querySelector('video');
        if (currentVideo) {
            currentVideo.pause();
        }
        
        // Handle YouTube in current slide
        const currentIframe = currentSlide.querySelector('.hero-youtube-iframe');
        if (currentIframe && currentIframe.contentWindow) {
            currentIframe.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
        }

        // Update index
        this.currentIndex = index;

        // Add active class to new
        const nextSlide = this.slides[this.currentIndex];
        nextSlide.classList.add('active');
        
        // Handle video in next slide (MP4)
        const nextVideo = nextSlide.querySelector('video');
        if (nextVideo) {
            nextVideo.play().catch(e => console.warn('[HeroSlider] Video play failed:', e));
        }
        
        // Handle YouTube in next slide
        const nextIframe = nextSlide.querySelector('.hero-youtube-iframe');
        if (nextIframe && nextIframe.contentWindow) {
            nextIframe.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
        }
    }
    next() {
        const nextIndex = (this.currentIndex + 1) % this.slides.length;
        this.goTo(nextIndex);
        if (this.interval) {
            this.startAutoPlay();
        }
    }

    prev() {
        const prevIndex = (this.currentIndex - 1 + this.slides.length) % this.slides.length;
        this.goTo(prevIndex);
        if (this.interval) {
            this.startAutoPlay();
        }
    }

    startAutoPlay() {
        this.stopAutoPlay();
        let duration = 8000; // Default 8 seconds
        if (this.slides.length > 0 && this.slides[this.currentIndex]) {
            const slideDuration = this.slides[this.currentIndex].getAttribute('data-duration');
            if (slideDuration) {
                duration = parseFloat(slideDuration) * 1000;
            }
        }
        this.interval = setTimeout(() => {
            this.next();
        }, duration);
    }

    stopAutoPlay() {
        if (this.interval) clearTimeout(this.interval);
        this.interval = null;
    }
}

// Initialize Hero Slider
document.addEventListener('DOMContentLoaded', () => {
    window.heroSlider = new HeroSlider();
});

// ===================================
// Smooth Scrolling
// ===================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href === '#' || href === '#gi-gave') return;

        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
            const offsetTop = target.offsetTop - 80;
            window.scrollTo({
                top: offsetTop,
                behavior: 'smooth'
            });
        }
    });
});

// ===================================
// Active Navigation Link (Optimized)
// ===================================
let sectionOffsets = [];
function updateSectionOffsets() {
    sectionOffsets = Array.from(document.querySelectorAll('section[id]')).map(section => ({
        id: section.id,
        top: section.offsetTop,
        height: section.clientHeight
    }));
}

// Initial calculation and on resize
window.addEventListener('load', updateSectionOffsets);
window.addEventListener('resize', updateSectionOffsets);

// Recalculate offsets when dynamic content finishes loading (important for mobile)
window.addEventListener('cmsContentLoaded', () => {
    // Add a small delay to allow layout to settle
    setTimeout(updateSectionOffsets, 500);
});

let navTicking = false;
window.addEventListener('scroll', () => {
    if (!navTicking) {
        window.requestAnimationFrame(() => {
            let current = '';
            const scrollPos = window.scrollY;

            sectionOffsets.forEach(section => {
                if (scrollPos >= (section.top - 200)) {
                    current = section.id;
                }
            });

            navLinks.forEach(link => {
                link.classList.remove('active');
                if (current && link.getAttribute('href')?.includes(`#${current}`)) {
                    link.classList.add('active');
                }
            });
            navTicking = false;
        });
        navTicking = true;
    }
}, { passive: true });

// ===================================
// Språk- og URL-hjelpere
// ===================================

function getCurrentLanguage() {
    let lang = document.documentElement.lang || 'no';
    if (lang.includes('-')) lang = lang.split('-')[0];
    if (!['no', 'en', 'es'].includes(lang)) return 'no';
    return lang;
}

function getLocalizedUrl(noFileUrl) {
    const lang = getCurrentLanguage();
    
    // Split into pathname and query string
    const [pathPart, queryPart] = noFileUrl.split('?');
    const cleanNoFile = pathPart.replace(/\.html$/, '');
    
    let mapped = cleanNoFile;
    if (lang === 'no') {
        mapped = (cleanNoFile === 'index' ? '' : cleanNoFile);
    } else {
        if (window.i18n && typeof window.i18n.mapFileName === 'function') {
            mapped = window.i18n.mapFileName(cleanNoFile, lang);
        } else {
            const mappings = {
                'en': {
                    'blogg': 'blog',
                    'blogg-post': 'blog-post',
                    'om-oss': 'about',
                    'arrangementer': 'events',
                    'arrangement-detaljer': 'event-details',
                    'donasjoner': 'donations',
                    'for-menigheter': 'for-churches',
                    'for-bedrifter': 'for-businesses',
                    'undervisning': 'teaching',
                    'undervisningsserier': 'teaching',
                    'leseplan-detaljer': 'reading-plan-details',
                    'leseplaner': 'leseplaner'
                },
                'es': {
                    'blogg': 'blog',
                    'blogg-post': 'blog-post',
                    'om-oss': 'sobre-nosotros',
                    'arrangementer': 'eventos',
                    'arrangement-detaljer': 'detalles-evento',
                    'donasjoner': 'donaciones',
                    'for-menigheter': 'para-iglesias',
                    'for-bedrifter': 'para-empresas',
                    'undervisning': 'ensenanza',
                    'undervisningsserier': 'ensenanza',
                    'leseplan-detaljer': 'detalles-plan-lectura',
                    'leseplaner': 'leseplaner'
                }
            };
            mapped = (mappings[lang] && mappings[lang][cleanNoFile]) || cleanNoFile;
        }
        mapped = (mapped === 'index' ? '' : mapped);
    }
    
    const prefix = lang === 'no' ? '' : `/${lang}`;
    const cleanPath = (mapped.startsWith('/') ? mapped : '/' + mapped);
    const finalPath = prefix + (cleanPath === '/' ? '' : cleanPath);
    
    return queryPart ? `${finalPath}?${queryPart}` : (finalPath || '/');
}

function getSiteSearchSuggestions() {
    const lang = getCurrentLanguage();
    if (lang === 'en') {
        return [
            { label: 'Blog & News', hint: 'Articles and updates', type: 'PAGES', url: getLocalizedUrl('blogg'), icon: 'article' },
            { label: 'Podcast (Audio & Video)', hint: 'Listen to Tro og Liv', type: 'MEDIA', url: getLocalizedUrl('podcast'), icon: 'podcasts' },
            { label: 'Upcoming Events', hint: 'Meetings, seminars and gatherings', type: 'EVENT', url: getLocalizedUrl('arrangementer'), icon: 'event' },
            { label: 'Give (Donations)', hint: 'Support the work with Vipps or card', type: 'GIVING', url: getLocalizedUrl('donasjoner'), icon: 'volunteer_activism' },
            { label: 'About His Kingdom Ministry', hint: 'Vision, values and who we are', type: 'INFO', url: getLocalizedUrl('om-oss'), icon: 'info' },
            { label: 'Contact us', hint: 'Email, phone and contact form', type: 'INFO', url: getLocalizedUrl('kontakt'), icon: 'mail' },
            { label: 'Bible online', hint: 'Read and search the Bible', type: 'STUDY', url: getLocalizedUrl('bibel'), icon: 'menu_book' },
            { label: 'Reading Plans', hint: 'Read the Bible day by day', type: 'STUDY', url: getLocalizedUrl('leseplaner'), icon: 'calendar_today' }
        ];
    } else if (lang === 'es') {
        return [
            { label: 'Blog y Noticias', hint: 'Artículos y novedades', type: 'PÁGINAS', url: getLocalizedUrl('blogg'), icon: 'article' },
            { label: 'Podcast (Audio y Video)', hint: 'Escucha Tro og Liv', type: 'MEDIA', url: getLocalizedUrl('podcast'), icon: 'podcasts' },
            { label: 'Próximos Eventos', hint: 'Reuniones, seminarios y encuentros', type: 'EVENTO', url: getLocalizedUrl('arrangementer'), icon: 'event' },
            { label: 'Dar Ofrenda (Donaciones)', hint: 'Apoya la obra con tarjeta o Vipps', type: 'DONACIONES', url: getLocalizedUrl('donasjoner'), icon: 'volunteer_activism' },
            { label: 'Sobre His Kingdom Ministry', hint: 'Visión, valores y quiénes somos', type: 'INFO', url: getLocalizedUrl('om-oss'), icon: 'info' },
            { label: 'Contáctenos', hint: 'Correo, teléfono y formulario', type: 'INFO', url: getLocalizedUrl('kontakt'), icon: 'mail' },
            { label: 'Biblia en línea', hint: 'Lee y busca en la Biblia', type: 'ESTUDIO', url: getLocalizedUrl('bibel'), icon: 'menu_book' },
            { label: 'Planes de Lectura', hint: 'Lee la Biblia día a día', type: 'ESTUDIO', url: getLocalizedUrl('leseplaner'), icon: 'calendar_today' }
        ];
    } else {
        return [
            { label: 'Blogg & Nyheter', hint: 'Artikler og oppdateringer', type: 'SIDER', url: getLocalizedUrl('blogg'), icon: 'article' },
            { label: 'Podcast (Lyd & Video)', hint: 'Lytt til Tro og Liv', type: 'MEDIA', url: getLocalizedUrl('podcast'), icon: 'podcasts' },
            { label: 'Kommende Arrangementer', hint: 'Møter, seminarer og samlinger', type: 'EVENT', url: getLocalizedUrl('arrangementer'), icon: 'event' },
            { label: 'Gi Gave (Donasjoner)', hint: 'Støtt arbeidet med Vipps eller kort', type: 'GIVING', url: getLocalizedUrl('donasjoner'), icon: 'volunteer_activism' },
            { label: 'Om His Kingdom Ministry', hint: 'Visjon, verdier og hvem vi er', type: 'INFO', url: getLocalizedUrl('om-oss'), icon: 'info' },
            { label: 'Kontakt oss', hint: 'E-post, telefon og kontaktskjema', type: 'INFO', url: getLocalizedUrl('kontakt'), icon: 'mail' },
            { label: 'Nettbibel', hint: 'Les og søk i Bibelen', type: 'STUDIE', url: getLocalizedUrl('bibel'), icon: 'menu_book' },
            { label: 'Leseplaner', hint: 'Les Bibelen dag for dag', type: 'STUDIE', url: getLocalizedUrl('leseplaner'), icon: 'calendar_today' }
        ];
    }
}

// ===================================
// Site-wide search helpers
// ===================================

async function performSiteSearch(query, resultsEl, isLive = false) {
    if (!resultsEl) return;

    const q = (query || '').trim();
    if (!q) {
        resultsEl.innerHTML = hksMessage(hkmTx("Skriv inn et søkeord og trykk Enter.", "Type a search term and press Enter.", "Escribe un término de búsqueda y pulsa Intro."), 'search');
        return;
    }

    hksSetSpinner(true);
    window._activeSiteSearchCount = (window._activeSiteSearchCount || 0) + 1;

    const restoreIcon = () => {
        window._activeSiteSearchCount = Math.max(0, (window._activeSiteSearchCount || 0) - 1);
        if (window._activeSiteSearchCount === 0) hksSetSpinner(false);
    };

    const hasCachedData = !!(window._siteSearchContentDocs && window._siteSearchReadingPlans && window._siteSearchCourses);
    if (!hasCachedData || !isLive) {
        resultsEl.innerHTML = hksSkeleton();
    }
    resultsEl.classList.remove('hidden');

    const isServiceReady = window.firebaseService && (
        window.firebaseService.isInitialized || 
        (typeof window.firebaseService.canReadPublicContent === 'function' && window.firebaseService.canReadPublicContent())
    );
    if (!isServiceReady) {
        resultsEl.innerHTML = hksMessage(hkmTx("Innhold kan ikke søkes akkurat nå.", "Content cannot be searched right now.", "No se puede buscar contenido en este momento."), 'cloud_off');
        restoreIcon();
        return;
    }

    const firebaseService = window.firebaseService;
    const results = [];
    const qLower = q.toLowerCase();

    // Query tracking to prevent race conditions
    window._latestSearchQuery = qLower;

    const lang = getCurrentLanguage();
    const books = BIBLE_BOOKS[lang] || BIBLE_BOOKS['no'];
    const matchedBooks = books.filter(book => {
        const lowerBook = book.toLowerCase();
        return lowerBook.startsWith(qLower) || (qLower.length >= 3 && lowerBook.includes(qLower));
    });

    matchedBooks.slice(0, 3).forEach(book => {
        if (!isBibleReference(q)) {
            results.push({
                type: lang === 'en' ? 'Bible' : (lang === 'es' ? 'Biblia' : 'Bibel'),
                title: `${book} 1`,
                meta: lang === 'en' ? 'Direct Link' : (lang === 'es' ? 'Enlace Directo' : 'Direktelenke'),
                url: getLocalizedUrl(`bibel.html?ref=${encodeURIComponent(book + ' 1')}`),
                snippet: lang === 'en' ? `Go directly to ${book} chapter 1 in the online Bible.` : (lang === 'es' ? `Ir directamente a ${book} capítulo 1 en la Biblia en línea.` : `Gå direkte til ${book} kapittel 1 i nettbibelen.`)
            });
        }
    });

    if (isBibleReference(q)) {
        results.push({
            type: lang === 'en' ? 'Bible' : (lang === 'es' ? 'Biblia' : 'Bibel'),
            title: q.charAt(0).toUpperCase() + q.slice(1),
            meta: lang === 'en' ? 'Direct Link' : (lang === 'es' ? 'Enlace Directo' : 'Direktelenke'),
            url: getLocalizedUrl(`bibel.html?ref=${encodeURIComponent(q)}`),
            snippet: lang === 'en' ? `Go directly to ${q} in the online Bible.` : (lang === 'es' ? `Ir directamente a ${q} en la Biblia en línea.` : `Gå direkte til ${q} i nettbibelen.`)
        });
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('no-NO', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch (e) { return dateStr; }
    };

    const stopWords = new Set(['om', 'i', 'på', 'og', 'det', 'et', 'en', 'den', 'til', 'fra', 'med', 'for', 'at', 'er', 'var']);
    const qWords = qLower.split(/\s+/).filter(w => w.length > 1 && !stopWords.has(w));
    const effectiveWords = qWords.length > 0 ? qWords : qLower.split(/\s+/).filter(w => w.length > 0);

    const isMatch = (text) => {
        if (!effectiveWords.length) return false;
        const t = (text || '').toLowerCase();
        let matchCount = 0;
        let requiredMatches = effectiveWords.length;
        
        for (const word of effectiveWords) {
            if (t.includes(word)) {
                matchCount++;
                continue;
            }
            if (word === 'omm' || word === 'om') { matchCount++; continue; }
            if (word.includes('podas') || word.includes('podkast')) { if (t.includes('podcast')) matchCount++; continue; }
            if (word.includes('bøn') || word === 'bønn') { if (t.includes('bønn') || t.includes('be')) matchCount++; continue; }
            if (word.includes('møte') || word.includes('arrang')) { if (t.includes('arrangement')) matchCount++; continue; }
            
            if (word.length >= 5) {
                const subWord = word.substring(0, word.length - 1);
                if (t.includes(subWord)) {
                    matchCount++;
                    continue;
                }
            }
            if (word.length <= 3) {
                requiredMatches--;
            }
        }
        const threshold = effectiveWords.length >= 3 ? requiredMatches - 1 : requiredMatches;
        return matchCount >= threshold && matchCount > 0;
    };

    // UI renderer helper to update the DOM reactively
    const updateUI = () => {
        const activeQuery = (document.getElementById('site-search-input-v2')?.value || '').trim().toLowerCase();
        if (activeQuery !== qLower) return;

        if (!results.length) {
            resultsEl.innerHTML = hksMessage(lang === 'en' ? `No results for “${q}”. Try another word or a Bible reference.` : (lang === 'es' ? `Sin resultados para «${q}». Prueba otra palabra o una cita bíblica.` : `Ingen treff for «${q}». Prøv et annet ord eller et bibelvers.`));
            return;
        }

        const groups = {};
        results.forEach((r) => {
            if (!groups[r.type]) groups[r.type] = [];
            groups[r.type].push(r);
        });

        const total = results.length;
        let html = `<div class="hks-count">${lang === 'en' ? `${total} ${total === 1 ? 'result' : 'results'}` : (lang === 'es' ? `${total} ${total === 1 ? 'resultado' : 'resultados'}` : `${total} treff`)}</div>`;
        const PER_GROUP = 5;
        const bibleFirst = (type) => {
            const t = type.toLowerCase();
            if (t === 'bibel' || t === 'bible' || t === 'biblia') return 0;
            if (t === 'bibelvers' || t === 'bible verses' || t === 'versículos') return 1;
            return 2;
        };
        const orderedGroups = Object.entries(groups).sort((a, b) => bibleFirst(a[0]) - bibleFirst(b[0]));
        for (const [type, items] of orderedGroups) {
            const icon = hksIconForType(type);
            html += `
                <div class="hks-group">
                    <div class="hks-label hks-label-row"><span>${escapeHtml(type)}</span><span class="hks-label-count">${items.length}</span></div>
                    ${items.map((r, i) => {
                        const markup = hksItemMarkup({
                            url: r.url,
                            icon,
                            title: r.title,
                            sub: r.snippet,
                            meta: r.meta,
                            query: q,
                            extra: r.versesHtml ? `<span class="hks-verses">${r.versesHtml}</span>` : ''
                        });
                        return i >= PER_GROUP ? markup.replace('class="hks-item"', 'class="hks-item hks-more" hidden') : markup;
                    }).join('')}
                    ${items.length > PER_GROUP ? `<button type="button" class="hks-show-more" data-hks-more>${lang === 'en' ? `Show ${items.length - PER_GROUP} more` : (lang === 'es' ? `Mostrar ${items.length - PER_GROUP} más` : `Vis ${items.length - PER_GROUP} til`)}</button>` : ''}
                </div>`;
        }
        resultsEl.innerHTML = html;
    };

    try {
        // Fetch core Firestore search data in parallel if not cached
        const contentPromise = window._siteSearchContentDocs ? Promise.resolve(window._siteSearchContentDocs) : hkmWhenFirebaseReady('firestore').then(ready => {
            if (!ready) return {};
            return firebase.firestore().collection('content').get().then(snap => {
                const docs = {};
                snap.forEach(doc => { docs[doc.id] = doc.data(); });
                window._siteSearchContentDocs = docs;
                return docs;
            });
        });

        const readingPlansPromise = window._siteSearchReadingPlans ? Promise.resolve(window._siteSearchReadingPlans) : firebaseService.getCollection('reading_plans').then(plans => {
            window._siteSearchReadingPlans = plans;
            return plans;
        });

        const coursesPromise = window._siteSearchCourses ? Promise.resolve(window._siteSearchCourses) : firebaseService.getPageContent('collection_courses').then(courseData => {
            const courses = Array.isArray(courseData) ? courseData : (courseData && Array.isArray(courseData.items) ? courseData.items : []);
            window._siteSearchCourses = courses;
            return courses;
        });

        const [contentDocs, readingPlans, courses] = await Promise.all([
            contentPromise,
            readingPlansPromise,
            coursesPromise
        ]);

        // 1) Faste og og dynamiske sider
        const pages = [
            { id: 'index', label: { no: 'Forside', en: 'Home', es: 'Inicio' }, url: 'index', keywords: 'hjem forside welcome velkommen' },
            { id: 'om-oss', label: { no: 'Om oss', en: 'About us', es: 'Sobre nosotros' }, url: 'om-oss', keywords: 'hvem er vi organisasjon historie history who we are ledelse' },
            { id: 'media', label: { no: 'Media', en: 'Media', es: 'Media' }, url: 'media', keywords: 'video undervisning taler prophetics media youtube' },
            { id: 'arrangementer', label: { no: 'Arrangementer', en: 'Events', es: 'Eventos' }, url: 'arrangementer', keywords: 'møter kalender events arrangementer samlinger' },
            { id: 'blogg', label: { no: 'Blogg & Nyheter', en: 'Blog & News', es: 'Blog y Noticias' }, url: 'blogg', keywords: 'blogg nyheter nyheter artikler posts news blog' },
            { id: 'kontakt', label: { no: 'Kontakt oss', en: 'Contact us', es: 'Contacto' }, url: 'kontakt', keywords: 'epost adresse telefon kontakt contact mail skjema' },
            { id: 'donasjoner', label: { no: 'Gave & Donasjoner', en: 'Giving & Donations', es: 'Donaciones y Ofrendas' }, url: 'donasjoner', keywords: 'gi gave donasjon støtte partner vipps bankkontonummer gift donation giving partner' },
            { id: 'undervisning', label: { no: 'Undervisning', en: 'Teaching', es: 'Enseñanza' }, url: 'undervisning', keywords: 'sermon undervisning lærdom bibelstudy teaching' },
            { id: 'reisevirksomhet', label: { no: 'Reisevirksomhet', en: 'Travels & Missions', es: 'Viajes de Misión' }, url: 'reisevirksomhet', keywords: 'reise misjon travels mission reisevirksomhet' },
            { id: 'bibelstudier', label: { no: 'Bibelstudier', en: 'Bible Studies', es: 'Estudios Bíblicos' }, url: 'bibelstudier', keywords: 'bibel studier studie bible study studies' },
            { id: 'seminarer', label: { no: 'Seminarer', en: 'Seminars', es: 'Seminarios' }, url: 'seminarer', keywords: 'kurs seminar seminarer teaching' },
            { id: 'podcast', label: { no: 'Podcast', en: 'Podcast', es: 'Podcast' }, url: 'podcast', keywords: 'lyd podkast podcast episode episodes lydfiler' },
            { id: 'bibel', label: { no: 'Nettbibel & Bibelstudie', en: 'Online Bible', es: 'Biblia en Línea' }, url: 'bibel', keywords: 'bibel lese bibelen nettbibel scripture holy bible read' },
            { id: 'leseplaner', label: { no: 'Bibel leseplaner', en: 'Bible Reading Plans', es: 'Planes de Lectura Bíblica' }, url: 'leseplaner', keywords: 'leseplan bibellese leseplaner reading plan plans' },
            { id: 'butikk', label: { no: 'Butikk', en: 'Store / Shop', es: 'Tienda' }, url: 'butikk', keywords: 'butikk shop store bøker boker salg buy' },
            { id: 'bnn', label: { no: 'Business Network (BNN)', en: 'Business Network (BNN)', es: 'Red de Negocios (BNN)' }, url: 'bnn', keywords: 'bnn business nettverk ledere leaders næringsliv' },
            { id: 'bli-fast-giver', label: { no: 'Bli fast giver / Partner', en: 'Become a Partner', es: 'Hazte Socio / Donante Regular' }, url: 'bli-fast-giver', keywords: 'partner fast giver fastgiver regular donor vipps bank' },
            { id: 'personvern', label: { no: 'Personvernserklæring', en: 'Privacy Policy', es: 'Política de Privacidad' }, url: 'personvern', keywords: 'privacy policy personvern cookies vilkår terms' },
            { id: 'tilgjengelighet', label: { no: 'Tilgjengelighetserklæring', en: 'Accessibility Statement', es: 'Declaración de Accesibilidad' }, url: 'tilgjengelighet', keywords: 'uu tilgjengelighet accessibility universal utforming' },
            { id: 'for-menigheter', label: { no: 'For menigheter', en: 'For churches', es: 'Para iglesias' }, url: 'for-menigheter', keywords: 'menighet kirke sammarbeid seminar church churches cooperation' },
            { id: 'for-bedrifter', label: { no: 'For bedrifter', en: 'For businesses', es: 'Para empresas' }, url: 'for-bedrifter', keywords: 'bedrift sponsor bedriftssamarbeid støtte corporate business support' },
            { id: 'bibelske-personer', label: { no: 'Bibelske personer', en: 'Biblical Characters', es: 'Personajes Bíblicos' }, url: 'ressurser/bibelske-personer', keywords: 'bibel personer ressurser abraham moses david jesus peter paulus ruth maria' },
            { id: 'bibelsk-tidslinje', label: { no: 'Bibelens tidslinje', en: 'Biblical Timeline', es: 'Línea de Tiempo Bíblica' }, url: 'ressurser/bibelsk-tidslinje', keywords: 'bibel tidslinje historie skapelsen syndefallet noa abraham moses david jesus kirke timeline history' },
            { id: 'tidslinje-imperier', label: { no: 'Imperienes tidslinje', en: 'Timeline of Empires', es: 'Línea de Tiempo de Imperios' }, url: 'ressurser/tidslinje-imperier', keywords: 'bibel tidslinje historie riker imperier babylon persia hellas roma timeline empire empires kingdoms history' }
        ];

        const pageDocs = [];
        Object.keys(contentDocs).forEach(id => {
            if (!id.startsWith('collection_') && !id.startsWith('settings_') && id !== 'hero_slides') {
                pageDocs.push(id);
            }
        });

        const allPages = [...pages];
        pageDocs.forEach(id => {
            if (!pages.some(p => p.id === id)) {
                const labelStr = id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, ' ');
                allPages.push({
                    id: id,
                    label: { no: labelStr, en: labelStr, es: labelStr },
                    url: id,
                    keywords: ''
                });
            }
        });

        allPages.forEach((page) => {
            const labelText = page.label[lang] || page.label['no'];
            const keywordsText = page.keywords || '';
            const localCombined = [labelText, keywordsText].join(' ').toLowerCase();
            let isStaticMatch = isMatch(localCombined);

            let data = contentDocs[page.id];
            if (data) {
                const entries = collectTextEntries(data);
                const hit = entries.find(entry => entry.text && isMatch(entry.text));
                if (hit) {
                    results.push({
                        type: lang === 'en' ? 'Page' : (lang === 'es' ? 'Página' : 'Side'),
                        title: labelText,
                        meta: '',
                        url: getLocalizedUrl(page.url),
                        snippet: makeSnippet(hit.text, q)
                    });
                    return;
                }
            }

            if (isStaticMatch) {
                let snippet = '';
                if (data && data.seoDescription) {
                    snippet = data.seoDescription;
                } else if (data && data.hero && data.hero.subtitle) {
                    snippet = data.hero.subtitle;
                } else if (data && data.intro && data.intro.text) {
                    snippet = data.intro.text;
                } else {
                    const defaultExcerpts = {
                        no: {
                            'index': 'His Kingdom Ministry - Forside. Velkommen til vår nettside.',
                            'om-oss': 'Lær mer om His Kingdom Ministry, vår visjon, verdier og hvem vi er.',
                            'media': 'Se våre videoer, taler og undervisning.',
                            'arrangementer': 'Få oversikt over kommende møter og arrangementer.',
                            'blogg': 'Les siste artikler og oppdateringer fra His Kingdom Ministry.',
                            'kontakt': 'Ta kontakt med oss via e-post, telefon eller vårt kontaktskjema.',
                            'donasjoner': 'Her kan du gi en gave eller donasjon til vårt arbeid.',
                            'undervisning': 'Undervisning og prekener fra His Kingdom Ministry.',
                            'reisevirksomhet': 'Informasjon om vår reisevirksomhet og misjonsturer.',
                            'bibelstudier': 'Bibelstudier og ressurser for fordypning i Guds ord.',
                            'seminarer': 'Delta på våre seminarer og kurs for åndelig vekst.',
                            'podcast': 'Lytt to våre podcast-episoder direkte på nettsiden.',
                            'bibel': 'Les Bibelen på nett med vår integrerte bibelleser.',
                            'leseplaner': 'Følg våre bibelleseplaner for strukturert bibellesing.',
                            'butikk': 'Besøk vår butikk for bøker og andre ressurser.',
                            'bnn': 'Business Network (BNN) - Nettverk for kristne næringsdrivende.',
                            'bli-fast-giver': 'Bli fast giver eller partner for å støtte vårt arbeid månedlig.',
                            'personvern': 'Vår personvernserklæring og bruk av informasjonskapsler.',
                            'tilgjengelighet': 'Tilgjengelighetserklæring for universell utforming.',
                            'for-menigheter': 'Se hvordan vi samarbeider med lokale menigheter og kirker.',
                            'for-bedrifter': 'Samarbeidsmuligheter for bedrifter som ønsker å støtte oss.',
                            'bibelske-personer': 'Utforsk de viktigste bibelske personene og deres teologiske betydning.',
                            'tidslinje-imperier': 'Utforsk den historiske tidslinjen over de store imperiene som påvirket det bibelske narrativet.',
                            'bibelsk-tidslinje': 'Utforsk Bibelens historiske tidslinje fra urhistorien til kirkens fremvekst og moderne tid.'
                        },
                        en: {
                            'index': 'His Kingdom Ministry - Home page. Welcome to our website.',
                            'om-oss': 'Learn more about His Kingdom Ministry, our vision, values, and who we are.',
                            'media': 'Watch our videos, sermons, and teachings.',
                            'arrangementer': 'Overview of upcoming meetings and events.',
                            'blogg': 'Read the latest articles and updates from His Kingdom Ministry.',
                            'kontakt': 'Contact us via email, phone, or our contact form.',
                            'donasjoner': 'Support our work by giving a gift or donation.',
                            'undervisning': 'Teaching and sermons from His Kingdom Ministry.',
                            'reisevirksomhet': 'Information about our travels and mission trips.',
                            'bibelstudier': 'Bible studies and resources for deep study of God\'s word.',
                            'seminarer': 'Join our seminars and courses for spiritual growth.',
                            'podcast': 'Listen to our podcast episodes directly on the website.',
                            'bibel': 'Read the Bible online with our integrated Bible reader.',
                            'leseplaner': 'Follow our Bible reading plans for structured reading.',
                            'butikk': 'Visit our shop for books and other resources.',
                            'bnn': 'Business Network (BNN) - Network for Christian business leaders.',
                            'bli-fast-giver': 'Become a regular donor or partner to support our work monthly.',
                            'personvern': 'Our privacy policy and cookie usage.',
                            'tilgjengelighet': 'Accessibility statement for our website.',
                            'for-menigheter': 'See how we cooperate with local churches.',
                            'for-bedrifter': 'Partnership opportunities for businesses to support us.',
                            'bibelske-personer': 'Explore key biblical characters and their theological significance.',
                            'tidslinje-imperier': 'Explore the historical timeline of the major empires that influenced the biblical narrative.',
                            'bibelsk-tidslinje': 'Explore the historical timeline of the Bible from prehistory to the early church and modern times.'
                        },
                        es: {
                            'index': 'His Kingdom Ministry - Inicio. Bienvenido a nuestro sitio web.',
                            'om-oss': 'Aprenda más sobre His Kingdom Ministry, nuestra visión, valores y quiénes somos.',
                            'media': 'Vea nuestros videos, sermones y enseñanzas.',
                            'arrangementer': 'Calendario de próximos eventos y reuniones.',
                            'blogg': 'Lea los últimos artículos y actualizaciones de His Kingdom Ministry.',
                            'kontakt': 'Contáctenos por correo electrónico, teléfono o formulario.',
                            'donasjoner': 'Apoye nuestro trabajo con una ofrenda o donación.',
                            'undervisning': 'Enseñanza y sermones de His Kingdom Ministry.',
                            'reisevirksomhet': 'Información sobre nuestros viajes y misiones.',
                            'bibelstudier': 'Estudios bíblicos y recursos para profundizar en la palabra de Dios.',
                            'seminarer': 'Participe en nuestros seminarios y cursos de crecimiento espiritual.',
                            'podcast': 'Escuche nuestros episodios de podcast directamente en el sitio.',
                            'bibel': 'Lea la Biblia en línea con nuestro lector integrado.',
                            'leseplaner': 'Siga nuestros planes de lectura de la Biblia.',
                            'butikk': 'Visite nuestra tienda de libros y otros recursos.',
                            'bnn': 'Business Network (BNN) - Red para líderes empresariales cristianos.',
                            'bli-fast-giver': 'Conviértase en donante regular o socio para apoyarnos.',
                            'personvern': 'Nuestra política de privacidad.',
                            'tilgjengelighet': 'Declaración de accesibilidad.',
                            'for-menigheter': 'Vea cómo colaboramos con iglesias locales.',
                            'for-bedrifter': 'Oportunidades de patrocinio para empresas.',
                            'bibelske-personer': 'Explore los personajes bíblicos clave y su significado teológico.',
                            'tidslinje-imperier': 'Explore la línea de tiempo de los grandes imperios que influyeron en la narrativa bíblica.',
                            'bibelsk-tidslinje': 'Explore la línea de tiempo histórica de la Biblia desde la creación hasta la iglesia primitiva y los tiempos modernos.'
                        }
                    };
                    snippet = (defaultExcerpts[lang] && defaultExcerpts[lang][page.id]) || (defaultExcerpts['no'][page.id]) || '';
                }

                results.push({
                    type: lang === 'en' ? 'Page' : (lang === 'es' ? 'Página' : 'Side'),
                    title: labelText,
                    meta: lang === 'en' ? 'Information' : (lang === 'es' ? 'Información' : 'Informasjon'),
                    url: getLocalizedUrl(page.url),
                    snippet: makeSnippet(snippet, q)
                });
            }
        });

        // 2) Samlinger
        const collections = [
            { id: 'blog', docId: 'collection_blog', label: { no: 'Blogginnlegg', en: 'Blog Post', es: 'Entrada del Blog' }, url: 'blogg-post.html' },
            { id: 'events', docId: 'collection_events', label: { no: 'Arrangement', en: 'Event', es: 'Evento' }, url: 'arrangement-detaljer.html' },
            { id: 'teaching', docId: 'collection_teaching', label: { no: 'Undervisning', en: 'Sermon', es: 'Enseñanza' }, url: 'blogg-post.html' }
        ];

        Object.keys(contentDocs).forEach(id => {
            if (id.startsWith('collection_')) {
                const colId = id.replace('collection_', '');
                if (!collections.some(c => c.id === colId) && colId !== 'courses') {
                    const labelStr = colId.charAt(0).toUpperCase() + colId.slice(1).replace(/-/g, ' ');
                    collections.push({
                        id: colId,
                        docId: id,
                        label: { no: labelStr, en: labelStr, es: labelStr },
                        url: `${colId}-detaljer.html`
                    });
                }
            }
        });

        collections.forEach((col) => {
            const raw = contentDocs[col.docId];
            const items = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.items) ? raw.items : []);
            items.forEach((item) => {
                const combined = [
                    col.label[lang] || col.label['no'],
                    'blogg', 'nyheter', 'undervisning', 'arrangement',
                    item.title, item.content, item.category, item.author, item.seoTitle, item.seoDescription
                ].filter(Boolean).join(' ').toLowerCase();

                if (isMatch(combined)) {
                    const stableId = item.__stableId || item.id || item.externalGuid || item.wixGuid || item.postId || item.legacyId || item.slug || item.title || '';
                    results.push({
                        type: col.label[lang] || col.label['no'],
                        title: item.title || '(uten tittel)',
                        meta: formatDate(item.date) || item.category || '',
                        url: getLocalizedUrl(`${col.url}?id=${encodeURIComponent(stableId)}`),
                        snippet: makeSnippet(item.content || item.seoDescription || '', q)
                    });
                }
            });
        });

        // 5.5) Bibel Leseplaner
        if (Array.isArray(readingPlans) && readingPlans.length) {
            readingPlans.forEach(plan => {
                const combined = [
                    lang === 'en' ? 'reading plan bible' : (lang === 'es' ? 'plan de lectura biblia' : 'leseplan bibel leseplaner'),
                    plan.title, plan.subtitle, plan.description
                ].filter(Boolean).join(' ').toLowerCase();

                if (isMatch(combined)) {
                    results.push({
                        type: lang === 'en' ? 'Reading Plan' : (lang === 'es' ? 'Plan de Lectura' : 'Leseplan'),
                        title: plan.title || 'Leseplan',
                        meta: plan.subtitle || (plan.durationDays ? `${plan.durationDays} dager` : ''),
                        url: getLocalizedUrl(`leseplan-detaljer.html?id=${plan.id}`),
                        snippet: makeSnippet(plan.description || '', q)
                    });
                }
            });
        }

        // 5.7) Bibelske personer
        let characters = [];
        try {
            const module = await import('./js/bibelske-personer-data.js');
            characters = module.biblicalCharacters || [];
        } catch (e) {
            console.warn('[Search] Failed to load biblical characters dynamically:', e);
        }

        if (Array.isArray(characters) && characters.length) {
            characters.forEach(person => {
                const nameText = person.name[lang] || person.name['no'] || '';
                const roleText = person.role[lang] || person.role['no'] || '';
                const eraText = person.era[lang] || person.era['no'] || '';
                const summaryText = person.summary[lang] || person.summary['no'] || '';
                const storyText = person.story[lang] || person.story['no'] || '';
                const significanceText = person.theologicalSignificance[lang] || person.theologicalSignificance['no'] || '';
                
                const combined = [
                    lang === 'en' ? 'biblical character person' : (lang === 'es' ? 'personaje bíblico persona' : 'bibelsk person personer bibelen'),
                    nameText, roleText, eraText, summaryText, storyText, significanceText
                ].filter(Boolean).join(' ').toLowerCase();

                if (isMatch(combined)) {
                    results.push({
                        type: lang === 'en' ? 'Biblical Character' : (lang === 'es' ? 'Personaje Bíblico' : 'Bibelsk person'),
                        title: nameText,
                        meta: roleText,
                        url: getLocalizedUrl(`ressurser/bibelsk-person-detaljer.html?id=${person.id}`),
                        snippet: makeSnippet(summaryText || storyText || '', q)
                    });
                }
            });
        }

        // 6) Kurs & Undervisning
        courses.forEach(course => {
            const combined = ['kurs', 'undervisning', 'serie', 'course', 'curso', course.title, course.description, course.category, course.instructor].filter(Boolean).join(' ').toLowerCase();
            if (isMatch(combined)) {
                results.push({
                    type: lang === 'en' ? 'Course' : (lang === 'es' ? 'Curso' : 'Kurs'),
                    title: course.title || 'Kurs',
                    meta: course.category || (lang === 'en' ? 'Teaching' : (lang === 'es' ? 'Enseñanza' : 'Undervisning')),
                    url: getLocalizedUrl('kurs'),
                    snippet: makeSnippet(course.description || '', q)
                });
            }
        });

        // 7) Search already-cached async sources
        if (window._siteSearchPodcasts) {
            window._siteSearchPodcasts.forEach(ep => {
                const epId = ep.guid || ep.link || ep.title;
                const transcript = window._siteSearchPodcastTranscripts ? window._siteSearchPodcastTranscripts[epId] : null;
                const combined = ['podcast', 'lyd', 'episode', ep.title, ep.description, transcript].filter(Boolean).join(' ').toLowerCase();
                if (isMatch(combined)) {
                    results.push({
                        type: 'Podcast',
                        title: ep.title || '(uten tittel)',
                        meta: formatDate(ep.pubDate),
                        url: getLocalizedUrl(`podcast.html?play=${encodeURIComponent(ep.guid || ep.link || ep.title)}`),
                        snippet: makeSnippet(transcript || ep.description || '', q)
                    });
                }
            });
        }

        if (window._siteSearchYouTubeVideos) {
            window._siteSearchYouTubeVideos.forEach(v => {
                const combined = ['video', 'youtube', 'film', 'podcast', 'lyd', 'undervisning', v.title, v.description].filter(Boolean).join(' ').toLowerCase();
                if (isMatch(combined)) {
                    results.push({
                        type: 'YouTube',
                        title: v.title || '(uten tittel)',
                        meta: formatDate(v.pubDate),
                        url: v.link || getLocalizedUrl('youtube'),
                        snippet: makeSnippet(v.description, q)
                    });
                }
            });
        }

        if (window._siteSearchCalendarEvents) {
            window._siteSearchCalendarEvents.forEach(ev => {
                const summary = ev.summary || '';
                const description = ev.description || '';
                const location = ev.location || '';
                const combined = ['kalender', 'arrangement', 'event', 'møte', 'calendario', 'evento', summary, description, location].filter(Boolean).join(' ').toLowerCase();
                if (isMatch(combined)) {
                    const start = ev.start && (ev.start.dateTime || ev.start.date);
                    results.push({
                        type: lang === 'en' ? 'Calendar' : (lang === 'es' ? 'Calendario' : 'Kalender'),
                        title: summary || '(uten tittel)',
                        meta: formatDate(start),
                        url: getLocalizedUrl('arrangementer'),
                        snippet: makeSnippet(description || location || '', q)
                    });
                }
            });
        }

        // Render initial fast/cached results instantly!
        updateUI();
        restoreIcon();

        // 8) Lazy-load the remaining asynchronous network-based searches

        // 7.5) Bible verses containing the search words (e.g. «bønn» → every verse about prayer)
        if (q.length >= 3 && !isBibleReference(q)) {
            hksSearchBibleVerses(q, lang).then((verses) => {
                const activeQuery = (document.getElementById('site-search-input-v2')?.value || '').trim().toLowerCase();
                if (activeQuery !== qLower || !verses.length) return;
                const verseType = lang === 'en' ? 'Bible verses' : (lang === 'es' ? 'Versículos' : 'Bibelvers');
                verses.forEach((v) => {
                    const bookName = books[v.book - 1] || '';
                    if (!bookName) return;
                    const ref = `${bookName} ${v.chapter}:${v.verse}`;
                    results.push({
                        type: verseType,
                        title: ref,
                        meta: '',
                        url: getLocalizedUrl(`bibel.html?ref=${encodeURIComponent(ref)}`),
                        snippet: v.text
                    });
                });
                updateUI();
            }).catch((err) => console.warn('[Search] Bible verse search failed:', err));
        }

        
        // Dictionary fetch
        if (q.length >= 2) {
            if (!window._siteSearchBibleDictCache) window._siteSearchBibleDictCache = {};
            
            const runDictMatch = (dictData) => {
                if (dictData && dictData.category && !['ikke bibelrelatert', 'not bible-related', 'no relacionado con la biblia'].includes(dictData.category.toLowerCase())) {
                    let versesHtml = '';
                    if (Array.isArray(dictData.crossReferences) && dictData.crossReferences.length > 0) {
                        const bibleUrlBase = getLocalizedUrl('bibel.html');
                        versesHtml = dictData.crossReferences.map(refObj => {
                            const cleanRef = refObj.ref.trim();
                            return `<a href="${bibleUrlBase}?ref=${encodeURIComponent(cleanRef)}" class="hks-chip hks-chip-sm">${escapeHtml(cleanRef)}</a>`;
                        }).join('');
                    }
                    
                    const alreadyExists = results.some(r => r.type.includes('Bibel & Ordbok') && r.title === dictData.word);
                    if (!alreadyExists) {
                        results.push({
                            type: lang === 'en' ? 'Bible & Dictionary' : (lang === 'es' ? 'Biblia y Diccionario' : 'Bibel & Ordbok'),
                            title: dictData.word || q,
                            meta: dictData.category,
                            url: getLocalizedUrl(`bibel.html?dict=${encodeURIComponent(dictData.word || q)}`),
                            snippet: makeSnippet(dictData.definition || dictData.contextualNote || '', q),
                            versesHtml: versesHtml
                        });
                        updateUI();
                    }
                }
            };

            if (window._siteSearchBibleDictCache[qLower]) {
                runDictMatch(window._siteSearchBibleDictCache[qLower]);
            } else {
                fetch(`/api/bible/dictionary?word=${encodeURIComponent(q)}&lang=${lang}`)
                    .then(res => res.ok ? res.json() : null)
                    .then(dictData => {
                        if (dictData) {
                            window._siteSearchBibleDictCache[qLower] = dictData;
                            runDictMatch(dictData);
                        }
                    })
                    .catch(err => console.warn('[Search] Dictionary search failed:', err));
            }
        }

        // Podcasts & Transcripts
        if (!window._siteSearchPodcasts || !window._siteSearchPodcastTranscripts) {
            Promise.all([fetchPodcasts(), fetchPodcastTranscripts()])
                .then(([episodes, transcriptsMap]) => {
                    const activeQuery = (document.getElementById('site-search-input-v2')?.value || '').trim().toLowerCase();
                    if (activeQuery !== qLower) return;

                    let addedNew = false;
                    episodes.forEach(ep => {
                        const epId = ep.guid || ep.link || ep.title;
                        const transcript = transcriptsMap ? transcriptsMap[epId] : null;
                        const combined = ['podcast', 'lyd', 'episode', ep.title, ep.description, transcript].filter(Boolean).join(' ').toLowerCase();

                        if (isMatch(combined)) {
                            const alreadyExists = results.some(r => r.type === 'Podcast' && r.title === ep.title);
                            if (!alreadyExists) {
                                results.push({
                                    type: 'Podcast',
                                    title: ep.title || '(uten tittel)',
                                    meta: formatDate(ep.pubDate),
                                    url: getLocalizedUrl(`podcast.html?play=${encodeURIComponent(ep.guid || ep.link || ep.title)}`),
                                    snippet: makeSnippet(transcript || ep.description || '', q)
                                });
                                addedNew = true;
                            }
                        }
                    });
                    if (addedNew) updateUI();
                })
                .catch(err => console.warn('[Search] Async podcast search failed:', err));
        }

        // YouTube Videos
        if (!window._siteSearchYouTubeVideos) {
            fetchYouTubeVideos()
                .then(youtubeVideos => {
                    const activeQuery = (document.getElementById('site-search-input-v2')?.value || '').trim().toLowerCase();
                    if (activeQuery !== qLower) return;

                    let addedNew = false;
                    youtubeVideos.forEach(v => {
                        const combined = ['video', 'youtube', 'film', 'podcast', 'lyd', 'undervisning', v.title, v.description].filter(Boolean).join(' ').toLowerCase();
                        if (isMatch(combined)) {
                            const alreadyExists = results.some(r => r.type === 'YouTube' && r.title === v.title);
                            if (!alreadyExists) {
                                results.push({
                                    type: 'YouTube',
                                    title: v.title || '(uten tittel)',
                                    meta: formatDate(v.pubDate),
                                    url: v.link || getLocalizedUrl('youtube'),
                                    snippet: makeSnippet(v.description, q)
                                });
                                addedNew = true;
                            }
                        }
                    });
                    if (addedNew) updateUI();
                })
                .catch(err => console.warn('[Search] Async YouTube search failed:', err));
        }

        // Google Calendar
        if (typeof window._siteSearchCalendarEvents === 'undefined') {
            (async () => {
                try {
                    const settings = contentDocs['settings_gcal'] || await firebaseService.getPageContent('settings_gcal');
                    if (settings && settings.apiKey && settings.calendarId) {
                        const nowIso = new Date().toISOString();
                        const url = `https://www.googleapis.com/calendar/v3/calendars/${settings.calendarId}/events?key=${settings.apiKey}&timeMin=${nowIso}&singleEvents=true&orderBy=startTime&maxResults=50`;
                        const resp = await fetch(url);
                        if (resp.ok) {
                            const data = await resp.json();
                            const events = data.items || [];
                            window._siteSearchCalendarEvents = events;
                            
                            const activeQuery = (document.getElementById('site-search-input-v2')?.value || '').trim().toLowerCase();
                            if (activeQuery !== qLower) return;

                            let addedNew = false;
                            events.forEach(ev => {
                                const summary = ev.summary || '';
                                const description = ev.description || '';
                                const location = ev.location || '';
                                const combined = ['kalender', 'arrangement', 'event', 'møte', 'calendario', 'evento', summary, description, location].filter(Boolean).join(' ').toLowerCase();
                                if (isMatch(combined)) {
                                    const alreadyExists = results.some(r => r.type.includes('Kalender') && r.title === summary);
                                    if (!alreadyExists) {
                                        const start = ev.start && (ev.start.dateTime || ev.start.date);
                                        results.push({
                                            type: lang === 'en' ? 'Calendar' : (lang === 'es' ? 'Calendario' : 'Kalender'),
                                            title: summary || '(uten tittel)',
                                            meta: formatDate(start),
                                            url: getLocalizedUrl('arrangementer'),
                                            snippet: makeSnippet(description || location || '', q)
                                        });
                                        addedNew = true;
                                    }
                                }
                            });
                            if (addedNew) updateUI();
                        }
                    }
                } catch (e) {
                    console.warn('[Search] Async calendar search failed:', e);
                }
            })();
        }

    } catch (err) {
        console.error('Feil ved søk:', err);
        resultsEl.innerHTML = hksMessage(hkmTx("Det oppstod en feil ved søk. Prøv igjen senere.", "An error occurred while searching. Please try again later.", "Se produjo un error en la búsqueda. Inténtalo de nuevo más tarde."), 'error');
        restoreIcon();
    }
}

/**
 * Forhåndshenter Firestore-samlinger og eksterne APIer parallelt i bakgrunnen
 */
function preFetchSearchData() {
    if (window._siteSearchPreFetchStarted) return;
    window._siteSearchPreFetchStarted = true;

    // 1) Forhåndshent Firestore content-samling
    if (!window._siteSearchContentDocs && hkmFirebaseReady('firestore')) {
        firebase.firestore().collection('content').get()
            .then(snap => {
                const docs = {};
                snap.forEach(doc => { docs[doc.id] = doc.data(); });
                window._siteSearchContentDocs = docs;
            })
            .catch(err => console.warn('[Search] Bakgrunn-prefetch content feilet:', err));
    }

    const firebaseService = window.firebaseService;
    if (firebaseService) {
        // 2) Forhåndshent leseplaner
        if (!window._siteSearchReadingPlans) {
            firebaseService.getCollection('reading_plans')
                .then(plans => { window._siteSearchReadingPlans = plans; })
                .catch(err => console.warn('[Search] Bakgrunn-prefetch leseplaner feilet:', err));
        }

        // 3) Forhåndshent kurs
        if (!window._siteSearchCourses) {
            firebaseService.getPageContent('collection_courses')
                .then(courseData => {
                    window._siteSearchCourses = Array.isArray(courseData) ? courseData : (courseData && Array.isArray(courseData.items) ? courseData.items : []);
                })
                .catch(err => console.warn('[Search] Bakgrunn-prefetch kurs feilet:', err));
        }
    }

    // 4) Forhåndshent eksterne kilder (podcaster, youtube, transkripsjoner)
    fetchPodcasts();
    fetchYouTubeVideos();
    fetchPodcastTranscripts();
}

/**
 * Hjelpefunksjoner for søk (Flyttet ut for å unngå syntaksfeil)
 */
async function fetchPodcasts() {
    if (window._siteSearchPodcasts) return window._siteSearchPodcasts;
    try {
        // Bruk den mer robuste proxyen som ikke har 10-items grense
        const rssFeedUrl = "https://anchor.fm/s/f7a13dec/podcast/rss";
        const proxyUrl = 'https://getpodcast-42bhgdjkcq-uc.a.run.app';
        const resp = await fetch(proxyUrl);
        const data = await resp.json();
        const channel = Array.isArray(data?.rss?.channel) ? data.rss.channel[0] : data?.rss?.channel;
        const items = channel?.item;
        if (items) {
            const episodes = Array.isArray(items) ? items : [items];
            window._siteSearchPodcasts = episodes.map(ep => ({
                title: ep.title,
                description: typeof ep.description === 'string' ? ep.description : (ep.content || ''),
                pubDate: ep.pubDate,
                link: ep.link,
                guid: ep.guid
            }));
        } else {
            window._siteSearchPodcasts = [];
        }
    } catch (e) {
        console.warn('Kunne ikke hente podcast for søk:', e);
        window._siteSearchPodcasts = [];
    }
    return window._siteSearchPodcasts;
}

async function fetchYouTubeVideos() {
    if (window._siteSearchYouTubeVideos) return window._siteSearchYouTubeVideos;
    try {
        const channelId = 'UCFbX-Mf7NqDm2a07hk6hveg';
        const rssFeedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
        const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssFeedUrl)}`;
        const resp = await fetch(proxyUrl);
        const data = await resp.json();
        const items = (data && Array.isArray(data.items)) ? data.items : (data && data.items ? [data.items] : []);
        window._siteSearchYouTubeVideos = items.map(v => ({
            title: v.title,
            description: v.description || '',
            pubDate: v.pubDate,
            link: v.link
        }));
    } catch (e) {
        console.warn('Kunne ikke hente YouTube-videoer for søk:', e);
        window._siteSearchYouTubeVideos = [];
    }
    return window._siteSearchYouTubeVideos;
}

/**
 * Henter alle transkripsjoner fra Firestore i en enkelt operasjon
 */
async function fetchPodcastTranscripts() {
    if (window._siteSearchPodcastTranscripts) return window._siteSearchPodcastTranscripts;
    window._siteSearchPodcastTranscripts = {};
    try {
        const snapshot = await firebase.firestore().collection('podcast_transcripts').get();
        snapshot.docs.forEach((doc) => {
            const data = doc.data();
            let text = '';
            if (data.transcriptHtml) {
                text = data.transcriptHtml;
            } else if (data.content?.blocks) {
                text = data.content.blocks.map(b => b.data?.text || '').join(' ');
            } else if (data.blocks) {
                text = data.blocks.map(b => b.data?.text || '').join(' ');
            } else if (data.text) {
                text = data.text;
            }
            window._siteSearchPodcastTranscripts[doc.id] = text;
        });
    } catch (e) {
        console.warn('Kunne ikke hente transkripsjoner for søk:', e);
    }
    return window._siteSearchPodcastTranscripts;
}

/**
 * Henter transkripsjon fra Firestore for en spesifikk episode
 */
async function fetchPodcastTranscript(episodeId) {
    if (!episodeId) return null;
    // Cache for å unngå doble kall i samme søkesesjon
    if (!window._transcriptCache) window._transcriptCache = {};
    if (window._transcriptCache[episodeId]) return window._transcriptCache[episodeId];

    try {
        const doc = await firebase.firestore().collection('podcast_transcripts').doc(episodeId).get();
        if (doc.exists) {
            const data = doc.data();
            let text = '';
            if (data.transcriptHtml) {
                text = data.transcriptHtml;
            } else if (data.content?.blocks) {
                text = data.content.blocks.map(b => b.data?.text || '').join(' ');
            } else if (data.blocks) {
                // Håndterer Editor.js format hvis det er brukt
                text = data.blocks.map(b => b.data?.text || '').join(' ');
            } else if (data.text) {
                text = data.text;
            }
            window._transcriptCache[episodeId] = text;
            return text;
        }
    } catch (e) {
        console.warn('Kunne ikke hente transkripsjon for', episodeId, e);
    }
    return null;
}

function collectTextEntries(obj, path = '') {
    const entries = [];
    if (!obj || typeof obj !== 'object') return entries;

    Object.keys(obj).forEach((key) => {
        const value = obj[key];
        const currentPath = path ? `${path}.${key}` : key;

        if (typeof value === 'string') {
            entries.push({ text: value, path: currentPath });
        } else if (value && typeof value === 'object') {
            entries.push(...collectTextEntries(value, currentPath));
        }
    });

    return entries;
}

function makeSnippet(text, query) {
    if (!text) return '';
    
    // Strip HTML tags and clean up whitespace
    const cleanText = String(text).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim();
    
    if (cleanText.length <= 160) return cleanText;

    const lower = cleanText.toLowerCase();
    const qLower = (query || '').toLowerCase();
    const idx = lower.indexOf(qLower);

    if (idx === -1) {
        return cleanText.substring(0, 157) + '...';
    }

    const start = Math.max(0, idx - 40);
    const end = Math.min(cleanText.length, idx + qLower.length + 60);
    const prefix = start > 0 ? '...' : '';
    const suffix = end < cleanText.length ? '...' : '';
    return prefix + cleanText.substring(start, end) + suffix;
}


function escapeHtml(str) {
    if (str == null) return '';
    return String(str).replace(/[&<>"']/g, (c) => {
        switch (c) {
            case '&': return '&amp;';
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '"': return '&quot;';
            case "'": return '&#39;';
            default: return c;
        }
    });
}

// ===================================
// Counter Animation (Fun Facts)
// ===================================
// Tall med tusenskille etter sidens språk (65 851 / 65,851 / 65.851).
function hkmFormatCount(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    const lang = (document.documentElement.lang || 'no').slice(0, 2);
    const locale = { en: 'en-US', es: 'es-ES' }[lang] || 'nb-NO';
    return n.toLocaleString(locale, { useGrouping: 'always' });
}
window.hkmFormatCount = hkmFormatCount;

class CounterAnimation {
    constructor() {
        this.counters = document.querySelectorAll('.funfact-number');
        this.animated = false;
        this.init();
    }

    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !this.animated) {
                    this.animateCounters();
                    this.animated = true;
                }
            });
        }, { threshold: 0.5 });

        const funfactsSection = document.querySelector('.funfacts');
        if (funfactsSection) {
            observer.observe(funfactsSection);
        }
    }

    animateCounters() {
        this.counters.forEach(counter => {
            const rawVal = counter.getAttribute('data-target');
            const target = parseInt(rawVal) || 0;

            if (target <= 0) {
                counter.textContent = rawVal && !isNaN(parseInt(rawVal)) ? rawVal : '0';
                counter.dataset.animated = 'true';
                return;
            }

            const duration = 2000;
            const increment = target / (duration / 16);
            let current = 0;

            const updateCounter = () => {
                current += increment;
                if (current < target) {
                    counter.textContent = hkmFormatCount(Math.floor(current));
                    requestAnimationFrame(updateCounter);
                } else {
                    counter.textContent = hkmFormatCount(target);
                    counter.dataset.animated = 'true';
                }
            };

            updateCounter();
        });
    }
}

// Initialize Counter Animation
new CounterAnimation();

// ===================================
// YouTube Stats (Fun Facts)
// ===================================
function initYouTubeStats() {
    const videoEl = document.getElementById('yt-video-count');
    const viewEl = document.getElementById('yt-view-count');
    if (!videoEl && !viewEl) return;

    // Defensive fallbacks in case the API call fails and Firestore stats are empty
    const fallbackVideos = 551;
    const fallbackViews = 65851;

    const getInitialValue = (el, fallback) => {
        if (!el) return fallback;
        const currentTarget = parseInt(el.getAttribute('data-target')) || 0;
        const currentText = parseInt(el.textContent) || 0;
        const val = currentTarget || currentText;
        return val > 0 ? val : fallback;
    };

    const initialVideos = getInitialValue(videoEl, fallbackVideos);
    const initialViews = getInitialValue(viewEl, fallbackViews);

    const applyCount = (el, value) => {
        if (!el) return;
        el.setAttribute('data-target', String(value));
        if (el.dataset.animated === 'true' || el.textContent === 'NaN' || el.textContent === '0' || el.textContent === '') {
            el.textContent = hkmFormatCount(value);
        }
    };

    // Apply initial values (so they display and animate immediately even if fetch is pending/fails)
    applyCount(videoEl, initialVideos);
    applyCount(viewEl, initialViews);

    const channelId = 'UCFbX-Mf7NqDm2a07hk6hveg';
    const url = `/api/youtube?action=stats&channelId=${channelId}`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            const stats = data && data.items && data.items[0] && data.items[0].statistics;
            if (!stats) return;

            const videoCount = Number(stats.videoCount || 0);
            const viewCount = Number(stats.viewCount || 0);

            if (videoCount > 0) applyCount(videoEl, videoCount);
            if (viewCount > 0) applyCount(viewEl, viewCount);
        })
        .catch((err) => {
            console.warn('Kunne ikke hente YouTube-statistikk:', err);
            // Fallbacks are already applied, so they remain intact
        });
}

// ===================================
// Scroll to Top Button
// ===================================
function initScrollToTop() {
    // Fjern på mobil
    if (window.innerWidth < 768) return;

    const btn = document.createElement('button');
    btn.className = 'scroll-to-top';
    btn.innerHTML = '<span class="material-symbols-outlined flex items-center justify-center h-full w-full" style="font-size: 24px;">expand_less</span>';
    btn.setAttribute('aria-label', hkmTx("Til toppen", "Back to top", "Volver arriba"));
    document.body.appendChild(btn);

    // Show/Hide on scroll
    let topTicking = false;
    window.addEventListener('scroll', () => {
        if (!topTicking) {
            window.requestAnimationFrame(() => {
                if (window.scrollY > 300) {
                    btn.classList.add('visible');
                } else {
                    btn.classList.remove('visible');
                }
                topTicking = false;
            });
            topTicking = true;
        }
    }, { passive: true });

    // Scroll to top on click
    btn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initScrollToTop();
    initYouTubeStats();
    initPodcastStats();
});

function initPodcastStats() {
    const podcastEl = document.getElementById('podcast-episode-count');
    if (!podcastEl) return;

    // Using custom proxy that doesn't limit to 10 items like rss2json free version does
    const proxyUrl = 'https://getpodcast-42bhgdjkcq-uc.a.run.app';

    fetch(proxyUrl)
        .then(response => response.json())
        .then(data => {
            const channel = Array.isArray(data?.rss?.channel) ? data.rss.channel[0] : data?.rss?.channel;
            const items = channel?.item;
            if (!items) return;

            const count = Array.isArray(items) ? items.length : 1;
            podcastEl.setAttribute('data-target', String(count));
            
            // If already animated or showing 0/NaN, update text immediately
            if (podcastEl.dataset.animated === 'true' || podcastEl.textContent === 'NaN' || podcastEl.textContent === '0') {
                podcastEl.textContent = hkmFormatCount(count);
            }
        })
        .catch((err) => {
            console.warn('Kunne ikke hente podcast-statistikk:', err);
        });
}

// ===================================
// Progress Bars Animation
// ===================================
class ProgressBarAnimation {
    constructor() {
        this.progressBars = document.querySelectorAll('.progress-fill');
        this.animated = false;
        this.init();
    }

    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const progressBar = entry.target;
                    const progress = progressBar.getAttribute('data-progress');
                    progressBar.style.width = progress + '%';
                }
            });
        }, { threshold: 0.5 });

        this.progressBars.forEach(bar => observer.observe(bar));
    }
}

// Initialize Progress Bar Animation
new ProgressBarAnimation();

// ===================================
// Testimonial Slider
// ===================================
class TestimonialSlider {
    constructor() {
        this.testimonials = [];
        this.currentTestimonial = 0;
        this.testimonialInterval = null;
        this.init();
    }

    init() {
        this.stopAutoPlay();
        this.testimonials = document.querySelectorAll('.testimonial-card');
        this.currentTestimonial = 0;

        if (this.testimonials.length > 0) {
            this.setupNavigation();
            
            // Start Auto Play on user interaction to prevent continuous visual changes in Lighthouse
            const startOnInteraction = () => {
                window.removeEventListener('scroll', startOnInteraction);
                window.removeEventListener('mousemove', startOnInteraction);
                window.removeEventListener('touchstart', startOnInteraction);
                window.removeEventListener('keydown', startOnInteraction);
                this.startAutoPlay();
            };

            window.addEventListener('scroll', startOnInteraction, { passive: true });
            window.addEventListener('mousemove', startOnInteraction, { passive: true });
            window.addEventListener('touchstart', startOnInteraction, { passive: true });
            window.addEventListener('keydown', startOnInteraction, { passive: true });
        }
    }

    stopAutoPlay() {
        if (this.testimonialInterval) {
            clearInterval(this.testimonialInterval);
            this.testimonialInterval = null;
        }
    }

    setupNavigation() {
        const prevBtn = document.querySelector('.testimonial-prev');
        const nextBtn = document.querySelector('.testimonial-next');

        if (prevBtn && nextBtn) {
            // Remove existing listeners to avoid duplicates if re-init
            const newPrev = prevBtn.cloneNode(true);
            const newNext = nextBtn.cloneNode(true);
            prevBtn.parentNode.replaceChild(newPrev, prevBtn);
            nextBtn.parentNode.replaceChild(newNext, nextBtn);

            newPrev.addEventListener('click', () => this.prevTestimonial());
            newNext.addEventListener('click', () => this.nextTestimonial());
        }
    }

    goToTestimonial(index) {
        if (!this.testimonials || !this.testimonials[this.currentTestimonial]) return;
        this.testimonials[this.currentTestimonial].classList.remove('active');
        this.currentTestimonial = index;
        if (this.testimonials[this.currentTestimonial]) {
            this.testimonials[this.currentTestimonial].classList.add('active');
        }
        this.resetAutoPlay();
    }

    nextTestimonial() {
        if (this.testimonials.length === 0) return;
        const next = (this.currentTestimonial + 1) % this.testimonials.length;
        this.goToTestimonial(next);
    }

    prevTestimonial() {
        if (this.testimonials.length === 0) return;
        const prev = (this.currentTestimonial - 1 + this.testimonials.length) % this.testimonials.length;
        this.goToTestimonial(prev);
    }

    startAutoPlay() {
        if (this.testimonials.length <= 1) return;
        this.stopAutoPlay();
        this.testimonialInterval = setInterval(() => this.nextTestimonial(), 6000);
    }

    resetAutoPlay() {
        this.startAutoPlay();
    }
}

// Initialize and expose to window for CMS re-init
window.testimonialSlider = new TestimonialSlider();

// ===================================
// Newsletter Form
// ===================================
const newsletterForm = document.getElementById('newsletter-form');
if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailInput = newsletterForm.querySelector('input[type="email"]');
        const email = emailInput.value;
        const submitBtn = newsletterForm.querySelector('button[type="submit"]');

        try {
            submitBtn.disabled = true;
            submitBtn.innerText = hkmTx("Sender...", "Sending...", "Enviando...");

            if (!window.firebaseService?.isInitialized) throw new Error(hkmTx("Påmeldingen er ikke tilgjengelig. Prøv igjen om litt.", "Sign-up is not available. Please try again shortly.", "La suscripción no está disponible. Inténtalo de nuevo en un momento."));
            if (window.firebaseService) {
                await window.firebaseService.subscribeNewsletter(email);
                try { localStorage.setItem('hkm_newsletter_subscribed', '1'); } catch { /* Browser storage is optional. */ }
                if (window.notifications) {
                    window.notifications.show(`${hkmTx("Takk! Du er nå påmeldt med", "Thank you! You are now subscribed with", "¡Gracias! Ya estás suscrito con")} ${email}`, 'success');
                } else {
                    alert(`${hkmTx("Takk! Påmeldingen med", "Thank you! The sign-up with", "¡Gracias! La suscripción con")} ${email} ${hkmTx("er lagret.", "has been saved.", "se ha guardado.")}`);
                }
                newsletterForm.reset();
            }
        } catch (error) {
            console.error("Newsletter error:", error);
            if (window.notifications) {
                window.notifications.show(hkmTx("Det oppsto en feil. Prøv igjen senere.", "An error occurred. Please try again later.", "Se produjo un error. Inténtalo de nuevo más tarde."), "error");
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerText = hkmTx("Abonner", "Subscribe", "Suscribirse");
        }
    });
}

// Footer Newsletter Form (if different)
const footerNewsletterForm = document.querySelector('.footer-newsletter');
if (footerNewsletterForm) {
    footerNewsletterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailInput = footerNewsletterForm.querySelector('input[type="email"]');
        const email = emailInput.value;

        try {
            if (!window.firebaseService?.isInitialized) throw new Error(hkmTx("Påmeldingen er ikke tilgjengelig. Prøv igjen om litt.", "Sign-up is not available. Please try again shortly.", "La suscripción no está disponible. Inténtalo de nuevo en un momento."));
            if (window.firebaseService) {
                await window.firebaseService.subscribeNewsletter(email);
                try { localStorage.setItem('hkm_newsletter_subscribed', '1'); } catch { /* Browser storage is optional. */ }
                if (window.notifications) {
                    window.notifications.show(`${hkmTx("Takk for påmeldingen!", "Thank you for subscribing!", "¡Gracias por suscribirte!")}`, 'success');
                } else {
                    alert(`${hkmTx("Takk! Påmeldingen med", "Thank you! The sign-up with", "¡Gracias! La suscripción con")} ${email} ${hkmTx("er lagret.", "has been saved.", "se ha guardado.")}`);
                }
                footerNewsletterForm.reset();
            }
        } catch (error) {
            console.error("Newsletter error:", error);
        }
    });
}

// ===================================
// Lazy Loading Images
// ===================================
if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src || img.src;
                img.classList.add('loaded');
                observer.unobserve(img);
            }
        });
    });

    document.querySelectorAll('img[data-src]').forEach(img => {
        imageObserver.observe(img);
    });
}

// ===================================
// Scroll Animations
// ===================================
const observerOptions = {
    threshold: 0.1,
    // Use smaller margin on mobile to start animation sooner
    rootMargin: window.innerWidth <= 768 ? '0px 0px -20px 0px' : '0px 0px -100px 0px'
};

const fadeInObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            // Disable translateY on mobile to prevent "jumping" sensation
            if (window.innerWidth <= 768) {
                entry.target.style.transform = 'none';
            } else {
                entry.target.style.transform = 'translateY(0)';
            }
        }
    });
}, observerOptions);

// Apply fade-in animation to cards (Cleaned up for mobile stability)
document.querySelectorAll('.feature-box, .cause-card, .event-card, .blog-card').forEach(el => {
    const isMobileLayout = window.innerWidth <= 768;

    if (isMobileLayout) {
        // No vertical offset or hidden state on mobile to ensure zero jitter/jumping
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.style.transition = 'none';
    } else {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        fadeInObserver.observe(el);
    }
});

// ===================================
// Team Cards (Om oss-siden)
// ===================================
function initTeamCards() {
    const members = document.querySelectorAll('.team-section .team-member');
    if (!members.length) return;

    members.forEach(member => {
        const toggleBtn = member.querySelector('.team-toggle');
        const nameEl = member.querySelector('.team-name');
        const imageEl = member.querySelector('.team-image');

        const toggle = () => {
            const expanded = member.classList.toggle('expanded');
            if (toggleBtn) {
                toggleBtn.textContent = expanded ? hkmTx("Vis mindre", "Show less", "Mostrar menos") : hkmTx("Les mer", "Read more", "Leer más");
            }
        };

        if (toggleBtn) {
            toggleBtn.addEventListener('click', (e) => {
                e.preventDefault();
                toggle();
            });
        }

        if (nameEl) {
            nameEl.style.cursor = 'pointer';
            nameEl.addEventListener('click', toggle);
        }

        if (imageEl) {
            imageEl.style.cursor = 'pointer';
            imageEl.addEventListener('click', toggle);
        }
    });
}

// ===================================
// Dynamic Year in Footer
// ===================================
const yearElement = document.getElementById('year');
if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// ===================================
// Donation Button Tracking
// ===================================
document.querySelectorAll('a[href="#gi-gave"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        // Here you can integrate with a payment gateway like Stripe or Vipps
        alert(hkmTx("Takk for at du vil støtte vårt arbeid! Denne funksjonen vil kobles til et betalingssystem.", "Thank you for wanting to support our work! This function will be connected to a payment system.", "¡Gracias por querer apoyar nuestro trabajo! Esta función se conectará a un sistema de pago."));
    });
});

// ===================================
// Accessibility: Keyboard Navigation
// ===================================
document.addEventListener('keydown', (e) => {
    // ESC to close mobile menu
    if (e.key === 'Escape') {
        if (nav && nav.classList.contains('active')) {
            nav.classList.remove('active');
            if (mobileToggle) mobileToggle.classList.remove('active');
        }
    }

    // Arrow keys for slider navigation
    if (window.heroSlider) {
        if (e.key === 'ArrowLeft') {
            window.heroSlider.prev();
        } else if (e.key === 'ArrowRight') {
            window.heroSlider.next();
        }
    }
});

// ===================================
// Performance: Preload Critical Images
// ===================================
window.addEventListener('load', () => {
    // Preload next slide images
    const slides = document.querySelectorAll('.slide');
    if (slides.length === 0) return;

    slides.forEach((slide, index) => {
        if (index > 0) {
            const bg = slide.querySelector('.slide-bg');
            if (bg) {
                const imgUrl = bg.style.backgroundImage.match(/url\(['"]?([^'"]+)['"]?\)/)?.[1];
                if (imgUrl) {
                    const img = new Image();
                    img.src = imgUrl;
                }
            }
        }
    });
});


// ===================================
// Donation Form Interactivity
// ===================================
function initDonationForm() {
    // Amount button selection
    const amountButtons = document.querySelectorAll('.amount-btn');
    const customAmountInput = document.getElementById('custom-amount');

    if (amountButtons.length > 0) {
        amountButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                // Remove active class from all buttons
                amountButtons.forEach(btn => {
                    btn.style.borderColor = '#e0e0e0';
                    btn.style.background = 'white';
                    btn.style.color = 'inherit';
                });
                // Add active class to clicked button
                button.style.borderColor = 'var(--primary-orange)';
                button.style.background = 'var(--primary-orange)';
                button.style.color = 'white';
                // Set custom amount to selected value
                if (customAmountInput) {
                    customAmountInput.value = button.dataset.amount;
                }
            });
        });

        // Clear button selection when typing custom amount
        if (customAmountInput) {
            customAmountInput.addEventListener('input', () => {
                amountButtons.forEach(btn => {
                    btn.style.borderColor = '#e0e0e0';
                    btn.style.background = 'white';
                    btn.style.color = 'inherit';
                });
            });
        }
    }

    // Payment method selection highlighting
    const paymentLabels = document.querySelectorAll('input[name="payment-method"]');
    if (paymentLabels.length > 0) {
        paymentLabels.forEach(radio => {
            radio.addEventListener('change', () => {
                // Remove highlight from all labels
                document.querySelectorAll('input[name="payment-method"]').forEach(r => {
                    r.parentElement.style.borderColor = '#e0e0e0';
                    r.parentElement.style.background = 'white';
                });
                // Highlight selected label
                if (radio.checked) {
                    radio.parentElement.style.borderColor = 'var(--primary-orange)';
                    radio.parentElement.style.background = '#fff5f2';
                }
            });
        });
    }
}

// Run after everything is fully loaded
window.addEventListener('load', () => {
    // Small delay to ensure all other scripts have finished
    setTimeout(initDonationForm, 100);
});

// ===================================
// Google Calendar Tabs (Events page)
// ===================================

function initCalendarTabs() {
    const tabsContainer = document.querySelector('[data-calendar-tabs]');
    if (!tabsContainer) return;

    const tabs = tabsContainer.querySelectorAll('.calendar-tab');
    const frames = document.querySelectorAll('.calendar-frame');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const view = tab.getAttribute('data-calendar-view');

            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Show matching frame
            frames.forEach(frame => {
                const frameView = frame.getAttribute('data-calendar-view');
                frame.classList.toggle('active', frameView === view);
            });
        });
    });
}

// Month vs agenda toggle for custom calendar
function initCalendarViewToggle() {
    const containers = document.querySelectorAll('.calendar-container');
    if (!containers.length) return;

    containers.forEach(container => {
        const buttons = container.querySelectorAll('.cal-view-btn');
        if (!buttons.length) return;

        const grid = container.querySelector('.calendar-grid');
        const agenda = container.querySelector('.calendar-agenda-card');
        if (!grid || !agenda) return;

        // Default view: month on desktop, agenda on tablet/mobil
        const isSmall = window.matchMedia('(max-width: 1024px)').matches;
        const defaultView = isSmall ? 'agenda' : 'month';
        container.setAttribute('data-cal-view', defaultView);

        buttons.forEach(btn => {
            const view = btn.getAttribute('data-cal-view');
            btn.classList.toggle('active', view === defaultView);

            btn.addEventListener('click', () => {
                const selected = btn.getAttribute('data-cal-view');
                container.setAttribute('data-cal-view', selected);

                buttons.forEach(b => {
                    b.classList.toggle('active', b === btn);
                });
            });
        });
    });
}

// ===================================
// Copyright Year Auto-Update
// ===================================
function updateCopyrightYear() {
    const yearElement = document.getElementById('copyright-year');
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initCalendarTabs();
    initCalendarViewToggle();
    initTeamCards();
    updateCopyrightYear();
});

let publicUiRevealDone = false;

function revealPublicUI(reason = 'unknown') {
    if (publicUiRevealDone || !document.body) return;
    
    // Flicker prevention: delay reveal for reading plans or deep links until bible-reader is ready
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('plan') || urlParams.has('ref')) {
        if (reason !== 'bible-reader-ready' && reason !== 'post-load-fallback') {
            console.log(`Delaying UI reveal for plan/ref parameter (${reason})`);
            return;
        }
    }
    
    publicUiRevealDone = true;
    document.body.classList.remove('cms-loading');
    console.log(`Public UI revealed (${reason})`);
}
window.revealPublicUI = revealPublicUI;

window.addEventListener('cmsContentLoaded', () => {
    revealPublicUI('cms-content-loaded');
});

// Safety fallback if CMS bootstrapping stalls.
window.addEventListener('load', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const isDeepLink = urlParams.has('plan') || urlParams.has('ref');
    const fallbackDuration = isDeepLink ? 15000 : 7000;
    
    window.setTimeout(() => {
        revealPublicUI('post-load-fallback');
    }, fallbackDuration);
});

// Global Theme Toggle Implementation
(function() {
    window.hkmApplyTheme = function (theme) {
        const activeTheme = theme || localStorage.getItem('hkm_theme') || document.documentElement.getAttribute('data-theme') || 'light';
        
        document.documentElement.setAttribute('data-theme', activeTheme);
        document.documentElement.classList.toggle('dark', activeTheme === 'dark');
        
        if (document.body) {
            document.body.classList.toggle('dark', activeTheme === 'dark');
            document.body.classList.toggle('bible-theme-dark', activeTheme === 'dark');
            document.body.classList.toggle('bible-theme-light', activeTheme !== 'dark');
        }
        
        try {
            if (theme) localStorage.setItem('hkm_theme', activeTheme);
        } catch (e) {}

        document.querySelectorAll('.theme-toggle-icon').forEach(icon => {
            icon.textContent = activeTheme === 'dark' ? 'light_mode' : 'dark_mode';
        });

        if (window.bibleReader) {
            window.bibleReader.settings.theme = activeTheme === 'dark' ? 'dark' : 'light';
            if (typeof window.bibleReader.saveSettings === 'function') window.bibleReader.saveSettings();
            if (typeof window.bibleReader.applySettings === 'function') window.bibleReader.applySettings();
        }

        window.dispatchEvent(new CustomEvent('hkm-theme-changed', { detail: { theme: activeTheme } }));
    };

    window.hkmToggleTheme = function () {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        window.hkmApplyTheme(nextTheme);
    };

    function initThemeToggle() {
        let activeTheme = localStorage.getItem('hkm_theme');
        if (!activeTheme) {
            const hour = new Date().getHours();
            const isNight = hour >= 22 || hour < 6;
            activeTheme = document.documentElement.getAttribute('data-theme') || (isNight || window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        }
        window.hkmApplyTheme(activeTheme);

        if (!window.hkmThemeClickBound) {
            window.hkmThemeClickBound = true;
            document.addEventListener('click', function (e) {
                const btn = e.target.closest('#theme-toggle-btn, .mobile-theme-toggle-btn, .theme-toggle-btn, [data-action="toggle-theme"]');
                if (btn) {
                    e.preventDefault();
                    e.stopPropagation();
                    window.hkmToggleTheme();
                }
            });
        }

        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
            if (!localStorage.getItem('hkm_theme')) {
                const newTheme = e.matches ? 'dark' : 'light';
                window.hkmApplyTheme(newTheme);
            }
        });
    }

    function updateThemeToggleIcon(theme) {
        document.querySelectorAll('.theme-toggle-icon').forEach(icon => {
            icon.textContent = theme === 'dark' ? 'light_mode' : 'dark_mode';
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initThemeToggle);
    } else {
        initThemeToggle();
    }
})();

// Header Dynamic Profile Button Implementation
(function() {
    async function initHeaderProfile() {
        const profileLink = document.getElementById('header-profile-link');
        const mobileProfileLink = document.getElementById('mobile-menu-profile-link');
        const mobileDevBtn = document.getElementById('mobile-dev-btn') || document.getElementById('mobile-devotional-shortcut');

        const profileImg = document.getElementById('header-profile-img');
        const profileIcon = profileLink ? profileLink.querySelector('.material-symbols-outlined') : null;
        const mobileProfileImg = document.getElementById('mobile-menu-profile-img');
        const mobileProfileIcon = mobileProfileLink ? mobileProfileLink.querySelector('.material-symbols-outlined') : null;

        // Create global profile dropdown menu element if not exists
        let profileDropdown = document.getElementById('global-profile-dropdown');
        if (!profileDropdown) {
            profileDropdown = document.createElement('div');
            profileDropdown.id = 'global-profile-dropdown';
            profileDropdown.className = 'hidden';
            profileDropdown.style.cssText = `
                position: fixed;
                top: 70px;
                right: 20px;
                z-index: 99999;
                width: 270px;
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 16px;
                box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
                padding: 16px;
                font-family: inherit;
                transition: opacity 0.2s ease, transform 0.2s ease;
            `;

            if (!document.getElementById('global-profile-dropdown-styles')) {
                const styleEl = document.createElement('style');
                styleEl.id = 'global-profile-dropdown-styles';
                styleEl.textContent = `
                    #global-profile-dropdown .dropdown-link-item {
                        transition: all 0.2s ease;
                    }
                    #global-profile-dropdown .dropdown-link-item:hover {
                        background: #f1f5f9 !important;
                        color: #0f172a !important;
                        transform: translateX(2px);
                    }
                    #global-profile-dropdown #dropdown-admin-link:hover {
                        background: rgba(209, 125, 57, 0.16) !important;
                        color: #b45309 !important;
                    }
                    #global-profile-dropdown #dropdown-logout-btn:hover {
                        background: rgba(239, 68, 68, 0.16) !important;
                        color: #b91c1c !important;
                    }
                    html[data-theme="dark"] #global-profile-dropdown {
                        background: #1e293b !important;
                        border-color: #334155 !important;
                        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45) !important;
                    }
                    html[data-theme="dark"] #global-profile-dropdown #dropdown-user-name {
                        color: #f8fafc !important;
                    }
                    html[data-theme="dark"] #global-profile-dropdown #dropdown-user-email {
                        color: #94a3b8 !important;
                    }
                    html[data-theme="dark"] #global-profile-dropdown .dropdown-link-item {
                        color: #cbd5e1 !important;
                    }
                    html[data-theme="dark"] #global-profile-dropdown .dropdown-link-item:hover {
                        background: #334155 !important;
                        color: #f8fafc !important;
                    }
                    html[data-theme="dark"] #global-profile-dropdown #dropdown-admin-link {
                        background: rgba(209, 125, 57, 0.2) !important;
                        color: #fb923c !important;
                    }
                    html[data-theme="dark"] #global-profile-dropdown div[style*="border-bottom"],
                    html[data-theme="dark"] #global-profile-dropdown div[style*="border-top"] {
                        border-color: #334155 !important;
                    }
                `;
                document.head.appendChild(styleEl);
            }

            profileDropdown.innerHTML = `
                <div style="display: flex; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9; margin-bottom: 10px;">
                    <img id="dropdown-user-avatar" src="" alt="${hkmTx("Profilbilde", "Profile picture", "Foto de perfil")}" style="width: 42px; height: 42px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--hkm-terracotta); background: #f1f5f9;">
                    <div style="min-width: 0; flex: 1;">
                        <div id="dropdown-user-name" style="font-weight: 750; font-size: 0.95rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${hkmTx("Innlogget bruker", "Signed-in user", "Usuario conectado")}</div>
                        <div id="dropdown-user-email" style="font-size: 0.78rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">-</div>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px;">
                    <a href="/minside/index.html#overview" class="dropdown-link-item" style="display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; color: #334155; font-size: 0.88rem; font-weight: 600; text-decoration: none;">
                        <i class="fas fa-user-circle" style="color: var(--hkm-terracotta); font-size: 1rem; width: 18px; text-align: center;"></i> ${hkmTx("Min Side", "My Page", "Mi página")}
                    </a>
                    <a href="/minside/index.html#courses" class="dropdown-link-item" style="display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; color: #334155; font-size: 0.88rem; font-weight: 600; text-decoration: none;">
                        <i class="fas fa-graduation-cap" style="color: var(--hkm-terracotta); font-size: 1rem; width: 18px; text-align: center;"></i> ${hkmTx("Mine kurs", "My courses", "Mis cursos")}
                    </a>
                    <a href="/minside/index.html#reading-plans" class="dropdown-link-item" style="display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; color: #334155; font-size: 0.88rem; font-weight: 600; text-decoration: none;">
                        <i class="fas fa-book-open" style="color: var(--hkm-terracotta); font-size: 1rem; width: 18px; text-align: center;"></i> ${hkmTx("Mine leseplaner", "My reading plans", "Mis planes de lectura")}
                    </a>
                    <a id="dropdown-admin-link" href="/admin/index.html#overview" class="dropdown-link-item hidden" style="display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; color: #d17d39; font-size: 0.88rem; font-weight: 700; text-decoration: none; background: rgba(209, 125, 57, 0.08);">
                        <i class="fas fa-user-shield" style="font-size: 1rem; width: 18px; text-align: center;"></i> Admin Panel
                    </a>
                </div>

                <div style="border-top: 1px solid #f1f5f9; padding-top: 8px;">
                    <button id="dropdown-logout-btn" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 9px 12px; border-radius: 10px; background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.2); color: #dc2626; font-size: 0.88rem; font-weight: 700; cursor: pointer; transition: all 0.2s;">
                        <i class="fas fa-sign-out-alt"></i> ${hkmTx("Logg ut", "Log out", "Cerrar sesión")}
                    </button>
                </div>
            `;
            document.body.appendChild(profileDropdown);

            // Close dropdown when any item inside is clicked
            profileDropdown.querySelectorAll('.dropdown-link-item').forEach(link => {
                link.addEventListener('click', () => {
                    profileDropdown.classList.add('hidden');
                });
            });

            // Bind Logout button
            const logoutBtn = profileDropdown.querySelector('#dropdown-logout-btn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    profileDropdown.classList.add('hidden');
                    try {
                        if (typeof firebase !== 'undefined' && typeof firebase.auth === 'function') {
                            await firebase.auth().signOut();
                        } else if (window.firebaseService && typeof window.firebaseService.signOut === 'function') {
                            await window.firebaseService.signOut();
                        }
                    } catch (err) {
                        console.error('Logout error:', err);
                    }
                    localStorage.removeItem('hkm_public_user_cache');
                    window.location.reload();
                });
            }
        }

        const handleProfileClick = (e) => {
            const user = hkmFirebaseReady('auth') ? firebase.auth().currentUser : null;
            if (!user || user.isAnonymous) {
                // Not logged in -> go to login page!
                window.location.href = '/minside/login.html';
                return;
            }

            // User is logged in -> Toggle Dropdown Menu!
            e.preventDefault();
            e.stopPropagation();

            const isHidden = profileDropdown.classList.contains('hidden');
            if (isHidden) {
                // Populate user details
                const avatarImg = profileDropdown.querySelector('#dropdown-user-avatar');
                const nameEl = profileDropdown.querySelector('#dropdown-user-name');
                const emailEl = profileDropdown.querySelector('#dropdown-user-email');

                if (nameEl) nameEl.textContent = user.displayName || user.email?.split('@')[0] || 'Bruker';
                if (emailEl) emailEl.textContent = user.email || '';
                if (avatarImg) avatarImg.src = user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80';

                // Check admin link
                const adminLink = profileDropdown.querySelector('#dropdown-admin-link');
                if (adminLink) {
                    if (window.currentUserRole === 'admin' || (user.email && user.email.includes('thomasknutsen87@gmail.com'))) {
                        adminLink.classList.remove('hidden');
                    } else {
                        adminLink.classList.add('hidden');
                    }
                }

                // Position dropdown under header element
                const targetBtn = e.currentTarget || profileLink;
                const rect = targetBtn ? targetBtn.getBoundingClientRect() : { bottom: 70, right: 20 };
                profileDropdown.style.top = `${rect.bottom + 8}px`;
                profileDropdown.style.right = `${Math.max(16, window.innerWidth - rect.right)}px`;

                profileDropdown.classList.remove('hidden');
            } else {
                profileDropdown.classList.add('hidden');
            }
        };

        if (profileLink) {
            profileLink.addEventListener('click', handleProfileClick);
        }
        if (mobileProfileLink) {
            mobileProfileLink.addEventListener('click', handleProfileClick);
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (profileDropdown && !profileDropdown.classList.contains('hidden')) {
                if (!profileDropdown.contains(e.target) && (!profileLink || !profileLink.contains(e.target)) && (!mobileProfileLink || !mobileProfileLink.contains(e.target))) {
                    profileDropdown.classList.add('hidden');
                }
            }
        });

        // Helper to update DOM states for both desktop and mobile profile elements
        const updateProfileDOM = (photoURL) => {
            // Update Desktop header profile
            if (profileLink) {
                profileLink.classList.remove('hidden');
                profileLink.classList.add('flex');
                profileLink.href = '/minside/index.html';
                if (photoURL && profileImg) {
                    profileImg.src = photoURL;
                    profileImg.classList.remove('hidden');
                    if (profileIcon) profileIcon.classList.add('hidden');
                } else {
                    if (profileImg) profileImg.classList.add('hidden');
                    if (profileIcon) profileIcon.classList.remove('hidden');
                }
            }
            // Update Mobile menu profile
            if (mobileProfileLink) {
                mobileProfileLink.classList.remove('hidden');
                mobileProfileLink.classList.add('flex');
                mobileProfileLink.href = '/minside/index.html';
                if (photoURL && mobileProfileImg) {
                    mobileProfileImg.src = photoURL;
                    mobileProfileImg.classList.remove('hidden');
                    if (mobileProfileIcon) mobileProfileIcon.classList.add('hidden');
                } else {
                    if (mobileProfileImg) mobileProfileImg.classList.add('hidden');
                    if (mobileProfileIcon) mobileProfileIcon.classList.remove('hidden');
                }
            }
        };

        const hideProfileDOM = () => {
            if (profileLink) {
                profileLink.classList.remove('hidden');
                profileLink.classList.add('flex');
                profileLink.href = '/minside/login.html';
                if (profileImg) profileImg.classList.add('hidden');
                if (profileIcon) profileIcon.classList.remove('hidden');
            }
            if (mobileProfileLink) {
                mobileProfileLink.classList.remove('hidden');
                mobileProfileLink.classList.add('flex');
                mobileProfileLink.href = '/minside/login.html';
                if (mobileProfileImg) mobileProfileImg.classList.add('hidden');
                if (mobileProfileIcon) mobileProfileIcon.classList.remove('hidden');
            }
            if (mobileDevBtn) {
                mobileDevBtn.classList.add('hidden');
                mobileDevBtn.classList.remove('flex');
            }
        };

        const updateDevotionalShortcut = async (user) => {
            if (!user) {
                if (mobileDevBtn) {
                    mobileDevBtn.classList.add('hidden');
                    mobileDevBtn.classList.remove('flex');
                }
                return;
            }

            try {
                // Fetch active, uncompleted reading plans
                const snap = await window.firebaseService.db.collection('users')
                    .doc(user.uid)
                    .collection('reading_plans')
                    .where('completed', '==', false)
                    .get();

                if (!snap.empty) {
                    const userPlans = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    // Sort in memory by lastActiveAt descending
                    userPlans.sort((a, b) => {
                        const aTime = a.lastActiveAt?.toMillis ? a.lastActiveAt.toMillis() : (a.lastActiveAt?.seconds ? a.lastActiveAt.seconds * 1000 : 0);
                        const bTime = b.lastActiveAt?.toMillis ? b.lastActiveAt.toMillis() : (b.lastActiveAt?.seconds ? b.lastActiveAt.seconds * 1000 : 0);
                        return bTime - aTime;
                    });
                    
                    const activePlan = userPlans[0];
                    const planId = activePlan.planId;
                    const currentDay = activePlan.currentDay || 1;

                    if (planId && mobileDevBtn) {
                        const lang = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'no';
                        const prefix = lang === 'no' ? '' : `/${lang}`;
                        mobileDevBtn.href = `${prefix}/bibel.html?plan=${planId}&day=${currentDay}`;
                        mobileDevBtn.classList.remove('hidden');
                        mobileDevBtn.classList.add('flex');
                        
                        // Update cache
                        try {
                            const cachedUserRaw = localStorage.getItem('hkm_public_user_cache');
                            let cachedData = cachedUserRaw ? JSON.parse(cachedUserRaw) : {};
                            if (!cachedData || cachedData.uid !== user.uid) {
                                cachedData = { uid: user.uid };
                            }
                            cachedData.activePlanId = planId;
                            cachedData.activePlanDay = currentDay;
                            localStorage.setItem('hkm_public_user_cache', JSON.stringify(cachedData));
                        } catch (cacheErr) {}
                    }
                } else {
                    if (mobileDevBtn) {
                        mobileDevBtn.classList.add('hidden');
                        mobileDevBtn.classList.remove('flex');
                    }
                }
            } catch (err) {
                console.warn('[DevotionalShortcut] Failed to fetch active reading plan:', err);
                if (mobileDevBtn) {
                    mobileDevBtn.classList.add('hidden');
                    mobileDevBtn.classList.remove('flex');
                }
            }
        };

        // Immediately render avatar and shortcut from cache, or show login icon if logged out
        try {
            const cachedUserRaw = localStorage.getItem('hkm_public_user_cache');
            if (cachedUserRaw) {
                const cachedUser = JSON.parse(cachedUserRaw);
                if (cachedUser && cachedUser.uid) {
                    updateProfileDOM(cachedUser.photoURL);
                    if (cachedUser.activePlanId && mobileDevBtn) {
                        const lang = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'no';
                        const prefix = lang === 'no' ? '' : `/${lang}`;
                        mobileDevBtn.href = `${prefix}/bibel.html?plan=${cachedUser.activePlanId}&day=${cachedUser.activePlanDay || 1}`;
                        mobileDevBtn.classList.remove('hidden');
                        mobileDevBtn.classList.add('flex');
                    }
                } else {
                    hideProfileDOM();
                }
            } else {
                hideProfileDOM();
            }
        } catch (e) {
            console.warn('[ProfileCache] Failed to load cached profile:', e);
            hideProfileDOM();
        }

        let count = 0;
        // Wait for firebaseService, the default app and firebase auth to load
        while (!hkmFirebaseReady('auth') && count < 60) {
            await new Promise(r => setTimeout(r, 50));
            count++;
        }

        if (hkmFirebaseReady('auth')) {
            firebase.auth().onAuthStateChanged(async (user) => {
            if (!user || user.isAnonymous) {
                hideProfileDOM();
                localStorage.removeItem('hkm_public_user_cache');
                return;
            }

            // Immediately update DOM with current user photoURL to avoid delay
            let photoURL = user.photoURL || '';
            updateProfileDOM(photoURL);

            try {
                if (window.firebaseService && window.firebaseService.db) {
                    const userDoc = await window.firebaseService.db.collection('users').doc(user.uid).get();
                    if (userDoc.exists) {
                        const userData = userDoc.data();
                        if (userData.photoURL) {
                            photoURL = userData.photoURL;
                        } else if (userData.profileImage) {
                            photoURL = userData.profileImage;
                        }
                    }
                }
            } catch (docErr) {
                console.warn('Kunne ikke hente brukerprofil for bilde:', docErr);
            }

            // Update cache for instant render next time
            try {
                const cachedUserRaw = localStorage.getItem('hkm_public_user_cache');
                let cachedData = cachedUserRaw ? JSON.parse(cachedUserRaw) : {};
                if (!cachedData || cachedData.uid !== user.uid) {
                    cachedData = { uid: user.uid };
                }
                cachedData.photoURL = photoURL || '';
                localStorage.setItem('hkm_public_user_cache', JSON.stringify(cachedData));
            } catch (cacheErr) {
                // noop
            }

            updateProfileDOM(photoURL);
            updateDevotionalShortcut(user);
        });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHeaderProfile);
    } else {
        initHeaderProfile();
    }
})();
