/*
 * Pergament-oppsett for HKM Studio og Min side.
 * Duralux-sidelinje: sidenavn og brødsmuler (Hjem › gruppe › side) i en hvit linje rett under toppfeltet. Teksten hentes fra toppfeltet, så ingen sider
 * trenger egen markup. Kun visning: ingen data eller funksjoner endres.
 */
(function () {
    'use strict';
    if (window.__hkmPgLayout) return;
    window.__hkmPgLayout = true;

    var GENERIC_SUBTITLES = ['HKM Studio administrasjonspanel', 'Min Side | His Kingdom Ministry'];

    function text(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }

    function looksLikeIconName(value) { return /^[a-z_]+$/.test(value); }

    function linkLabel(a) { return text(a && a.querySelector('span:not(.material-symbols-outlined):not(.nav-badge):not(.svg-icon-name)')) || text(a); }

    // Gruppen den aktive menylenken hører til (f.eks. «Innhold» eller «Mer»), for brødsmulene.
    function activeGroup() {
        var a = document.querySelector('.sidebar .nav-link.active');
        var group = a && a.closest('.nxl-hasmenu');
        var label = text(group && group.querySelector(':scope > .nxl-link .nxl-mtext'));
        return label && !looksLikeIconName(label) ? label : null;
    }

    function pageTitle(header) {
        // Kommunikasjon-sidene har faner i toppfeltet: bruk den aktive fanen.
        var tab = header.querySelector('.comm-header-tabs a.active, .comm-header-tabs [aria-current="page"]');
        if (/admin-segmenter/.test(location.pathname)) return { title: 'Segmenter', group: 'Kommunikasjon' };
        if (tab) return { title: text(tab).replace(/\s*\d+$/, ''), group: 'Kommunikasjon' };
        // Min side: toppfeltets tittel oppdateres bare ved klikk, så bruk den aktive menylenken.
        if (document.body.classList.contains('minside-body')) {
            var act = document.querySelector('.sidebar .nav-link.active[data-view]');
            var lbl = act && text(act.querySelector('.nxl-mtext, [data-i18n]'));
            if (lbl) {
                var hTitle = document.getElementById('dashboard-main-header-title');
                if (hTitle && text(hTitle) !== lbl && !hTitle.children.length) hTitle.textContent = lbl;
                return { title: lbl, group: null };
            }
        }
        var titleEl = document.getElementById('dashboard-main-header-title') || header.querySelector('.section-title');
        return { title: text(titleEl), group: activeGroup() };
    }

    // Meny-knappen (smal/full meny) flyttes ut i toppfeltet til venstre, som i Duralux-malen
    function placeNavToggle() {
        var t = document.getElementById('desktop-sidebar-toggle');
        var sh = document.querySelector('.main-content > .main-header .section-header, .newsletter-dashboard-wrapper > .main-header .section-header, .crm-main > .main-header .section-header');
        if (!t || !sh || t.parentElement === sh) return;
        t.classList.add('dx-nav-toggle');
        sh.insertBefore(t, sh.firstChild);
    }

    // Kontakter: verktøyknappene står til høyre i sidelinjen på PC, som i malens kundeliste.
    // Knappene flyttes (ikke kopieres), så alle klikk virker som før; på mobil står de i kortet.
    function placeTools(head) {
        var tools = document.getElementById('contacts-tools');
        if (!tools) return;
        if (!tools.__dxHome) { tools.__dxHome = document.createComment('contacts-tools'); tools.parentNode.insertBefore(tools.__dxHome, tools); }
        var homeMark = tools.__dxHome;
        if (head && window.innerWidth >= 1025) {
            var w = head.querySelector('.dx-tools');
            if (!w) { w = document.createElement('div'); w.className = 'dx-tools'; head.appendChild(w); }
            if (tools.parentNode !== w) w.appendChild(tools);
            ['import-export-btn', 'add-contact-btn'].forEach(function (id) {
                var b = document.getElementById(id);
                if (b && b.parentNode !== tools) tools.appendChild(b);
            });
            var row = document.querySelector('.comm-subnav-row .comm-actions');
            if (row && !row.children.length) row.hidden = true;
        } else if (homeMark.parentNode && tools.previousSibling !== homeMark) {
            homeMark.parentNode.insertBefore(tools, homeMark.nextSibling);
        }
    }

    // Andre sider: et element merket data-dx-tools i den aktive seksjonen (f.eks. «Legg til ny»)
    // flyttes til høyre i sidelinjen på PC, og tilbake på mobil eller når seksjonen byttes.
    function placeSectionTools(head) {
        var wide = !!head && window.innerWidth >= 1025;
        var active = document.querySelector('#content-area > .section-content.active');
        document.querySelectorAll('[data-dx-tools]').forEach(function (el) {
            if (!el.__dxHome) { el.__dxHome = document.createComment('dx-tools'); el.parentNode.insertBefore(el.__dxHome, el); }
            var home = el.__dxHome;
            if (!home.isConnected) { el.remove(); return; }
            if (wide && active && active.contains(home)) {
                var w = head.querySelector('.dx-tools');
                if (!w) { w = document.createElement('div'); w.className = 'dx-tools'; head.appendChild(w); }
                if (el.parentNode !== w) w.appendChild(el);
            } else if (el.previousSibling !== home) {
                home.parentNode.insertBefore(el, home.nextSibling);
            }
        });
        var w2 = head && head.querySelector('.dx-tools');
        if (w2 && !w2.children.length) w2.remove();
    }

    // Innstillingssidene får en egen meny til venstre, som malens settings-sider
    // (Generelt, SEO, e-post …). Menyen bare klikker på de vanlige lenkene i sidemenyen.
    var SETTINGS_PAGES = [
        ['settings', 'Generelt', 'settings'],
        ['design', 'Design og logo', 'palette'],
        ['seo', 'SEO og meta', 'search'],
        ['integrations', 'Integrasjoner', 'hub'],
        ['automation', 'Automatisering', 'auto_awesome'],
        ['app', 'HKM-appen', 'smartphone']
    ];
    function placeSettingsNav() {
        var active = document.querySelector('#content-area > .section-content.active');
        var id = active && active.id ? active.id.replace(/-section$/, '') : '';
        var isSettings = SETTINGS_PAGES.some(function (p) { return p[0] === id; });
        document.querySelectorAll('.dx-settings-nav').forEach(function (n) { if (!active || n.parentNode !== active || !isSettings) n.remove(); });
        document.querySelectorAll('.section-content.dx-settings-page').forEach(function (sec) { if (sec !== active || !isSettings) sec.classList.remove('dx-settings-page'); });
        if (!isSettings || window.innerWidth < 1025) return;
        active.classList.add('dx-settings-page');
        var nav = active.querySelector(':scope > .dx-settings-nav');
        if (!nav) {
            nav = document.createElement('nav');
            nav.className = 'dx-settings-nav card';
            nav.setAttribute('aria-label', 'Innstillinger');
            nav.innerHTML = '<div class="dx-settings-nav-head">Innstillinger</div>' + SETTINGS_PAGES.map(function (p) {
                var exists = document.querySelector('.sidebar .nav-link[data-section="' + p[0] + '"]') || p[0] === 'settings';
                if (!exists) return '';
                return '<button type="button" class="dx-app-link' + (p[0] === id ? ' is-active' : '') + '" data-go="' + p[0] + '"' + (p[0] === id ? ' aria-current="page"' : '') + '>' +
                    '<span class="material-symbols-outlined" aria-hidden="true">' + p[2] + '</span><span class="dx-app-link-text">' + p[1] + '</span></button>';
            }).join('');
            nav.addEventListener('click', function (e) {
                var b = e.target.closest('[data-go]');
                if (!b) return;
                var link = document.querySelector('.sidebar .nav-link[data-section="' + b.getAttribute('data-go') + '"]');
                if (link) link.click(); else location.hash = b.getAttribute('data-go');
            });
            active.insertBefore(nav, active.firstChild);
        }
    }

    // Ikonknappene i toppfeltet: egen hint under knappen i stedet for nettleserens title-boble (som ble kuttet og la seg over ikonet)
    function headerTips() {
        var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
        document.querySelectorAll('.main-header :is(#global-search-opener, #admin-theme-toggle, .notification-btn, .dx-nav-toggle, .user-profile-link)[title]').forEach(function (b) {
            var t = b.getAttribute('title');
            if (b.id === 'global-search-opener') t = 'Søk og hopp til (' + (mac ? '⌘K' : 'Ctrl K') + ')';
            b.setAttribute('data-dx-tip', t);
            if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', t);
            b.removeAttribute('title');
        });
    }

    function render() {
        placeNavToggle();
        try { headerTips(); } catch (e) { /* kun visning */ }
        var header = document.querySelector('.main-header');
        var body = document.body;
        if (!header || !body || body.classList.contains('builder-active')) return;
        var info = pageTitle(header);
        var title = info.title;
        var subtitle = text(header.querySelector('.section-subtitle'));
        var skip = !title || looksLikeIconName(title) ||
            (body.classList.contains('minside-body') && GENERIC_SUBTITLES.indexOf(subtitle) !== -1 && /^(#overview)?$/.test(location.hash));

        var head = document.querySelector('.pg-page-head.dx-page-head');
        document.querySelectorAll('.pg-page-head:not(.dx-page-head)').forEach(function (el) { el.remove(); });
        body.classList.toggle('pg-has-head', !skip);
        if (skip) { placeTools(null); placeSectionTools(null); if (head) head.remove(); return; }

        if (!head) {
            head = document.createElement('div');
            head.className = 'pg-page-head dx-page-head';
            head.innerHTML = '<h1 class="pg-page-title"></h1><nav class="dx-crumbs" aria-label="Brødsmuler"></nav><p class="pg-page-subtitle" hidden></p>';
        }
        // Rett under toppfeltet, i full bredde, som sidelinjen i Duralux.
        if (head.previousElementSibling !== header) header.parentElement.insertBefore(head, header.nextSibling);

        head.querySelector('.pg-page-title').textContent = title;
        var home = body.classList.contains('minside-body') ? '/minside/index.html' : '/admin/index.html#overview';
        var parts = ['<a href="' + home + '">Hjem</a>'];
        function esc(v) { return String(v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
        if (info.group && info.group !== title) parts.push('<span>' + esc(info.group) + '</span>');
        if (title !== 'Oversikt') parts.push('<span class="dx-current">' + esc(title) + '</span>');
        var html = parts.join('<span class="dx-sep" aria-hidden="true">›</span>');
        var crumbs = head.querySelector('.dx-crumbs');
        if (crumbs.innerHTML !== html) crumbs.innerHTML = html;
        placeTools(head);
        placeSectionTools(head);
        placeSettingsNav();

        // Handlinger til høyre i sidelinjen (malen har datovelger/filter der). På Oversikt kopieres
        // knappene fra hilsen-blokken; de bruker onclick-attributter, så kopiene virker likt.
        var src = document.querySelector('#overview-section.active .pg-ov-head-actions');
        var actions = head.querySelector('.dx-actions');
        var sig = src ? src.innerHTML.length + ':' + src.children.length : '';
        if (!src) { if (actions) actions.remove(); return; }
        if (!actions) { actions = document.createElement('div'); actions.className = 'dx-actions'; head.appendChild(actions); }
        if (actions.getAttribute('data-sig') !== sig) {
            actions.innerHTML = '';
            for (var i = 0; i < src.children.length; i++) actions.appendChild(src.children[i].cloneNode(true));
            actions.setAttribute('data-sig', sig);
        }
    }


    /* ---------- Kommandomeny (⌘K / Ctrl+K), etter mønster fra Attio og Linear ----------
     * Hopper til en hvilken som helst side i menyen, eller lager noe nytt. Bruker de samme
     * lenkene og knappene som finnes fra før, så ingen data eller funksjoner endres. */
    var CREATE = [
        { label: 'Nytt blogginnlegg', icon: 'edit_note', section: 'blog', button: 'add-new-blog' },
        { label: 'Ny undervisning', icon: 'school', section: 'teaching', button: 'add-new-teaching' },
        { label: 'Nytt arrangement', icon: 'event', section: 'events', button: 'add-new-events' }
    ];
    var pal = null, palItems = [], palIndex = 0;

    function navEntries() {
        var seen = {}, out = [];
        document.querySelectorAll('.sidebar .nav-link').forEach(function (a) {
            if (a.classList.contains('logout') || a.id === 'logout-btn') return;
            var label = text(a.querySelector('.nxl-mtext')) || text(a.querySelector('span:not(.material-symbols-outlined):not(.nav-badge)')) || text(a);
            if (!label || seen[label]) return;
            seen[label] = 1;
            var icon = text(a.querySelector('.material-symbols-outlined')) || 'arrow_forward';
            out.push({ label: label, icon: icon, group: 'Gå til', run: function () { a.click(); } });
        });
        if (isMinside()) return out;
        var onAdmin = !!document.querySelector('.sidebar .nav-link[data-section]') && /\/admin(\/(index(\.html)?)?)?$/.test(location.pathname);
        CREATE.forEach(function (c) {
            out.push({ label: c.label, icon: c.icon, group: 'Lag nytt', run: function () {
                if (!onAdmin) { location.href = '/admin/index.html#' + c.section; return; }
                var link = document.querySelector('.sidebar .nav-link[data-section="' + c.section + '"]');
                if (link) link.click();
                var tries = 0;
                (function clickWhenReady() {
                    var b = document.getElementById(c.button);
                    if (b) { b.click(); return; }
                    if (++tries < 30) setTimeout(clickWhenReady, 150);
                })();
            } });
        });
        return out;
    }

    /* ---------- Innholdssøk i «Hopp til» ----------
     * Henter titler fra innlegg, undervisning, arrangementer, kurs, leseplaner, podcast,
     * kontakter, meldinger, huskeliste og sidetekster én gang (bufret i 5 min) og viser
     * treff gruppert mens du skriver. Ingen data endres. */
    var IDX = { items: null, at: 0, loading: null };
    var PAGES = [['index', 'Forside'], ['om-oss', 'Om oss'], ['media', 'Media'], ['arrangementer', 'Arrangementer'], ['blogg', 'Blogg'], ['kontakt', 'Kontakt'], ['donasjoner', 'Donasjoner'], ['undervisning', 'Undervisning'], ['for-menigheter', 'For menigheter'], ['for-bedrifter', 'For bedrifter'], ['bnn', 'Business Network'], ['reisevirksomhet', 'Reisevirksomhet'], ['bibelstudier', 'Bibelstudier'], ['seminarer', 'Seminarer'], ['podcast', 'Podcast'], ['kurs', 'Kurs-portalside'], ['settings_global', 'Globale tekster']];

    function plain(v, depth) {
        depth = depth || 0;
        if (v == null || depth > 6) return '';
        if (typeof v === 'string') {
            var out = '', inTag = false;
            for (var i = 0; i < v.length; i++) { var c = v[i]; if (c === '<') inTag = true; else if (c === '>') inTag = false; else if (!inTag) out += c; }
            return out;
        }
        if (typeof v === 'number') return String(v);
        if (Array.isArray(v)) return v.map(function (x) { return plain(x, depth + 1); }).join(' ');
        if (typeof v === 'object') {
            if (Array.isArray(v.blocks)) return plain(v.blocks, depth + 1);
            var parts = [];
            for (var k in v) { if (/^(url|src|image|img|href|id|icon|color|bg|style)$/i.test(k)) continue; parts.push(plain(v[k], depth + 1)); }
            return parts.join(' ');
        }
        return '';
    }
    function fmtDate(v) {
        if (!v) return '';
        var d = v && typeof v.toDate === 'function' ? v.toDate() : (v && v.seconds ? new Date(v.seconds * 1000) : new Date(v));
        return isNaN(d) ? '' : d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    function onAdminIndex() { return /\/admin(\/(index(\.html)?)?)?$/.test(location.pathname) && !!document.getElementById('search-section'); }
    function goSection(section, then) {
        if (!onAdminIndex()) {
            try { if (then) sessionStorage.setItem('hkm_pending_open', JSON.stringify(then)); } catch (e) { /* ignorer */ }
            location.href = '/admin/index.html#' + section; return;
        }
        var link = document.querySelector('.sidebar .nav-link[data-section="' + section + '"]');
        if (link) link.click(); else location.hash = section;
        if (then) openWhenReady(then);
    }
    function openWhenReady(t) {
        var tries = 0;
        (function wait() {
            var am = window.adminManager, list = am && am._collectionItemsCache && am._collectionItemsCache[t.col];
            if (am && Array.isArray(list) && list.length && typeof am.editCollectionItem === 'function') {
                var i = list.findIndex(function (x) { return (t.id && String(x && x.id) === String(t.id)) || (!t.id && x && x.title === t.title); });
                if (i === -1) i = list.findIndex(function (x) { return x && x.title === t.title; });
                if (i !== -1) am.editCollectionItem(t.col, i);
                return;
            }
            if (++tries < 40) setTimeout(wait, 200);
        })();
    }
    (function pendingOpen() {
        var t = null;
        try { t = JSON.parse(sessionStorage.getItem('hkm_pending_open') || 'null'); sessionStorage.removeItem('hkm_pending_open'); } catch (e) { return; }
        if (!t) return;
        if (t.col && /\/admin(\/(index(\.html)?)?)?$/.test(location.pathname)) { setTimeout(function () { openWhenReady(t); }, 800); return; }
        var tries = 0;
        (function wait() {
            if (t.contact && window.crm && typeof window.crm.openDrawer === 'function' && window.crm.contacts && window.crm.contacts.length) { window.crm.openDrawer(t.contact); return; }
            if (t.message && window.messagesManager && typeof window.messagesManager.selectThread === 'function' && (window.messagesManager.messages || []).length) { window.messagesManager.selectThread(t.message, 'email'); return; }
            if (++tries < 60) setTimeout(wait, 250);
        })();
    })();
    function goPage(path, then) {
        if (location.pathname.replace(/\.html$/, '') === path.replace(/\.html$/, '')) {
            if (then.contact && window.crm) window.crm.openDrawer(then.contact);
            if (then.message && window.messagesManager) window.messagesManager.selectThread(then.message, 'email');
            return;
        }
        try { sessionStorage.setItem('hkm_pending_open', JSON.stringify(then)); } catch (e) { /* ignorer */ }
        location.href = path;
    }

    function buildIndex() {
        if (IDX.items && Date.now() - IDX.at < 300000) return Promise.resolve(IDX.items);
        if (IDX.loading) return IDX.loading;
        var fs = window.firebaseService;
        if (!fs || !fs.db || typeof fs.getPageContent !== 'function') return Promise.resolve(null);
        var items = [];
        function add(group, icon, label, sub, hay, run) { if (label) items.push({ group: group, icon: icon, label: String(label).slice(0, 120), sub: sub || '', hay: (label + ' ' + (hay || '')).toLowerCase(), run: run }); }
        function safe(p) { return Promise.resolve(p).catch(function () { return null; }); }
        function listOf(raw) { return Array.isArray(raw) ? raw : (raw && Array.isArray(raw.items) ? raw.items : []); }
        var COLS = [['blog', 'collection_blog', 'Blogginnlegg', 'edit_note'], ['teaching', 'collection_teaching', 'Undervisning', 'school'], ['events', 'collection_events', 'Arrangementer', 'event']];
        var jobs = COLS.map(function (c) {
            return safe(fs.getPageContent(c[1])).then(function (raw) {
                listOf(raw).forEach(function (it) {
                    if (!it) return;
                    add(c[2], c[3], it.title || '(uten tittel)', fmtDate(it.date) || it.category || '', [it.category, it.author, it.seoDescription, plain(it.content).slice(0, 4000)].join(' '), function () { goSection(c[0], { col: c[0], id: it.id || '', title: it.title || '' }); });
                });
            });
        });
        jobs.push(safe(fs.getPageContent('collection_courses')).then(function (raw) {
            listOf(raw).forEach(function (it) { if (it) add('Kurs', 'menu_book', it.title || '(uten tittel)', it.category || '', plain(it.description || '').slice(0, 2000), function () { goSection('courses'); }); });
        }));
        jobs.push(safe(fs.db.collection('reading_plans').get()).then(function (snap) {
            if (snap) snap.forEach(function (d) { var x = d.data() || {}; add('Leseplaner', 'auto_stories', x.title || 'Uten tittel', x.category || '', plain(x.description || ''), function () { goSection('reading-plans'); }); });
        }));
        jobs.push(safe(fs.db.collection('contacts').get()).then(function (snap) {
            if (snap) snap.forEach(function (d) {
                var x = d.data() || {}, name = ((x.firstName || '') + ' ' + (x.lastName || '')).trim() || x.displayName || x.email || '';
                add('Kontakter', 'person', name, x.organization || x.company || x.email || '', [x.email, x.phone, x.company, x.organization, (x.tags || []).join ? (x.tags || []).join(' ') : ''].join(' '), function () { goPage('/admin/admin-kommunikasjon.html', { contact: d.id }); });
            });
        }));
        jobs.push(safe(fs.db.collection('contactMessages').orderBy('createdAt', 'desc').limit(200).get()).then(function (snap) {
            if (snap) snap.forEach(function (d) { var x = d.data() || {}; add('Meldinger', 'mail', x.subject || '(ingen emne)', [x.name, fmtDate(x.createdAt)].filter(Boolean).join(' · '), [x.name, x.email, plain(x.message).slice(0, 2000)].join(' '), function () { goPage('/admin/admin-meldinger.html', { message: d.id }); }); });
        }));
        jobs.push(safe(fs.db.collection('tasks').limit(300).get()).then(function (snap) {
            if (snap) snap.forEach(function (d) { var x = d.data() || {}; add('Huskeliste', 'check_circle', x.title || '', x.status === 'fullført' ? 'Fullført' : (fmtDate(x.dueDate) ? 'Frist ' + fmtDate(x.dueDate) : ''), x.description || '', function () { goSection('todo'); }); });
        }));
        PAGES.forEach(function (p) {
            jobs.push(safe(fs.getPageContent(p[0])).then(function (raw) { if (raw) add('Sidetekster', 'description', p[1], 'Nettside', plain(raw).slice(0, 8000), function () { goSection('content'); }); }));
        });
        var am = window.adminManager;
        if (am && typeof am.fetchPodcastEpisodesForAdmin === 'function') {
            jobs.push(safe(am.fetchPodcastEpisodesForAdmin()).then(function (eps) {
                (eps || []).forEach(function (e) { if (e) add('Podcast', 'podcasts', e.title || 'Uten tittel', fmtDate(e.date), plain(e.description || '').slice(0, 2000), function () { goSection('podcast'); }); });
            }));
        }
        IDX.loading = Promise.all(jobs).then(function () { IDX.items = items; IDX.at = Date.now(); IDX.loading = null; return items; });
        return IDX.loading;
    }
    var GROUP_ORDER = ['Blogginnlegg', 'Undervisning', 'Arrangementer', 'Podcast', 'Kurs', 'Leseplaner', 'Kontakter', 'Meldinger', 'Huskeliste', 'Sidetekster'];
    function contentHits(q) {
        if (!IDX.items || q.length < 2) return [];
        var words = q.split(/\s+/).filter(Boolean), byGroup = {};
        IDX.items.forEach(function (it) {
            for (var i = 0; i < words.length; i++) if (it.hay.indexOf(words[i]) === -1) return;
            var g = byGroup[it.group] || (byGroup[it.group] = []);
            g.push({ it: it, score: it.label.toLowerCase().indexOf(q) === 0 ? 0 : (it.label.toLowerCase().indexOf(q) !== -1 ? 1 : 2) });
        });
        var out = [];
        GROUP_ORDER.forEach(function (g) {
            if (!byGroup[g]) return;
            byGroup[g].sort(function (a, b) { return a.score - b.score; }).slice(0, 4).forEach(function (h) { out.push({ label: h.it.label, sub: h.it.sub, icon: h.it.icon, group: g, run: h.it.run }); });
        });
        return out;
    }

    function isMinside() { return document.body.classList.contains('minside-body'); }
    // Min side: treffene kommer fra Min side-søket (kurs, leseplaner, notater, bibel …) i minside.js
    var MS = { query: '', loading: false, hits: [] };
    // Ren tekst (ingen HTML); vises i tillegg alltid gjennom esc()
    function msText(v) { try { return (new DOMParser().parseFromString(String(v), 'text/html').body.textContent || '').trim(); } catch (e) { return ''; } }
    document.addEventListener('ms:search-results', function (ev) {
        var d = ev.detail || {};
        MS.query = d.query || ''; MS.loading = !!d.loading;
        MS.hits = (d.results || []).map(function (r) {
            return { label: r.title, sub: r.desc ? msText(r.desc).slice(0, 90) : '', icon: r.icon, group: r.group || 'Treff', run: function () { if (window.minSideManager) window.minSideManager.selectSearchResult(r.type, r.id); } };
        });
        if (pal && !pal.root.hidden && pal.input.value.trim().toLowerCase() === MS.query) paint();
    });
    function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function paint() {
        var raw = pal.input.value.trim(), q = raw.toLowerCase();
        palItems = navEntries().filter(function (e) { return !q || e.label.toLowerCase().indexOf(q) !== -1; });
        // Fulltekstsøket fra det gamle «Søk i systemet»-vinduet ligger nå her, så det bare finnes ett søk
        if (isMinside()) {
            if (raw.length >= 2 && MS.query === q) palItems = palItems.concat(MS.hits);
            if (raw.length >= 2 && (MS.query !== q || MS.loading)) palItems.push({ label: 'Søker …', icon: 'hourglass_empty', group: 'Søk', loading: true, run: function () {} });
        } else if (raw.length >= 2) {
            palItems = palItems.concat(contentHits(q));
            if (!IDX.items) palItems.push({ label: 'Henter innhold …', icon: 'hourglass_empty', group: 'Innhold', loading: true, run: function () {} });
            palItems.push({ label: 'Vis alle treff for «' + raw + '»', icon: 'manage_search', group: 'Søk', run: function () { fullSearch(raw); } });
        }
        if (palIndex >= palItems.length) palIndex = 0;
        var html = '', group = '';
        palItems.forEach(function (e, i) {
            if (e.group !== group) { group = e.group; html += '<li class="pg-cmd-group" role="presentation">' + esc(group) + '</li>'; }
            html += '<li role="option" id="pg-cmd-opt-' + i + '" class="pg-cmd-item' + (i === palIndex ? ' is-active' : '') + '" aria-selected="' + (i === palIndex) + '" data-i="' + i + '"><span class="material-symbols-outlined" aria-hidden="true">' + esc(e.icon) + '</span><span class="pg-cmd-label">' + esc(e.label) + '</span>' + (e.sub ? '<span class="pg-cmd-sub">' + esc(e.sub) + '</span>' : '') + '</li>';
        });
        pal.list.innerHTML = html || '<li class="pg-cmd-empty">Ingen treff</li>';
        pal.input.setAttribute('aria-activedescendant', palItems.length ? 'pg-cmd-opt-' + palIndex : '');
        var act = pal.list.querySelector('.is-active');
        if (act) act.scrollIntoView({ block: 'nearest' });
    }

    function closePalette() { if (pal) { pal.root.hidden = true; if (pal.back && pal.back.focus) pal.back.focus(); } }
    // Sikkerhetsnett: etter et søketreff skal siden aldri stå låst for rulling. Lukker usynlige
    // <dialog open> (body:has(dialog[open]) låser rulling) og fjerner rester av overflow-lås.
    function releaseScroll() {
        document.querySelectorAll('dialog[open]').forEach(function (d) {
            var r = d.getBoundingClientRect(), cs = getComputedStyle(d);
            if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 2 || r.height < 2) { try { d.close(); } catch (e) { d.removeAttribute('open'); } }
        });
        var visibleModal = Array.prototype.some.call(document.querySelectorAll('.dashboard-modal, dialog[open], .is-open[class*="drawer"], #hkm-todo-drawer.active, .modal.show, .modal-overlay.active'), function (m) { var r = m.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(m).visibility !== 'hidden'; });
        if (visibleModal) return;
        [document.documentElement, document.body].forEach(function (el) {
            if (el.style.overflow === 'hidden') el.style.overflow = '';
            if (el.style.overflowY === 'hidden') el.style.overflowY = '';
            if (el.style.position === 'fixed') { var top = parseInt(el.style.top, 10) || 0; el.style.position = ''; el.style.top = ''; if (top) window.scrollTo(0, -top); }
        });
        document.documentElement.classList.remove('ix-drawer-open');
        if (document.activeElement && pal && pal.root.contains(document.activeElement)) document.activeElement.blur();
    }
    function runAt(i) {
        var e = palItems[i]; if (!e) return;
        closePalette();
        if (pal && pal.root.contains(document.activeElement)) document.activeElement.blur();
        setTimeout(e.run, 0);
        [400, 1500, 4000].forEach(function (ms) { setTimeout(releaseScroll, ms); });
    }

    function openPalette() {
        if (!pal) {
            var root = document.createElement('div');
            root.className = 'pg-cmd';
            root.hidden = true;
            root.innerHTML = '<div class="pg-cmd-backdrop" data-close></div><div class="pg-cmd-box" role="dialog" aria-modal="true" aria-label="Hopp til eller lag nytt"><div class="pg-cmd-field"><span class="material-symbols-outlined" aria-hidden="true">search</span><input type="text" role="combobox" aria-expanded="true" aria-controls="pg-cmd-list" aria-autocomplete="list" placeholder="Søk i alt innhold, hopp til en side eller lag noe nytt …" autocomplete="off"><kbd>Esc</kbd></div><ul id="pg-cmd-list" class="pg-cmd-list" role="listbox"></ul></div>';
            document.body.appendChild(root);
            pal = { root: root, input: root.querySelector('input'), list: root.querySelector('.pg-cmd-list') };
            root.addEventListener('click', function (ev) {
                if (ev.target.hasAttribute('data-close')) return closePalette();
                var li = ev.target.closest('.pg-cmd-item');
                if (li) runAt(+li.getAttribute('data-i'));
            });
            pal.input.addEventListener('input', function () {
                palIndex = 0;
                if (isMinside() && window.minSideManager && typeof window.minSideManager.paletteQuery === 'function') window.minSideManager.paletteQuery(pal.input.value.trim());
                paint();
            });
            pal.input.addEventListener('keydown', function (ev) {
                if (ev.key === 'ArrowDown') { ev.preventDefault(); palIndex = Math.min(palItems.length - 1, palIndex + 1); paint(); }
                else if (ev.key === 'ArrowUp') { ev.preventDefault(); palIndex = Math.max(0, palIndex - 1); paint(); }
                else if (ev.key === 'Enter') { ev.preventDefault(); runAt(palIndex); }
                else if (ev.key === 'Escape') { ev.preventDefault(); closePalette(); }
            });
        }
        if (isMinside()) pal.input.placeholder = 'Søk i kurs, leseplaner, notater, Bibelen eller hopp til en side …';
        if (!isMinside()) buildIndex().then(function () { if (pal && !pal.root.hidden && pal.input.value.trim().length >= 2) paint(); });
        pal.back = document.activeElement;
        pal.input.value = '';
        palIndex = 0;
        paint();
        pal.root.hidden = false;
        pal.input.focus();
    }

    /* ---------- Profilmeny fra avataren, etter Duralux ----------
     * Topp: avatar, navn, e-post og rolle. Rad for mørk modus. Grupperte valg med ikon.
     * Logg ut nederst bruker den vanlige utloggingsknappen i sidemenyen. */
    var prof = null;
    function profAvatarHtml() {
        var a = document.getElementById('admin-avatar');
        if (!a) return '';
        var img = a.querySelector('img');
        if (img && img.src) return '<img src="' + esc(img.src) + '" alt="">';
        var bg = a.style && a.style.backgroundImage;
        if (bg && /url\(/.test(bg)) return '<span class="dx-prof-img" style="background-image:' + esc(bg) + '"></span>';
        return '<span class="dx-prof-initials">' + esc(text(a) || '') + '</span>';
    }
    function profUser() {
        try { var u = window.firebase && firebase.auth && firebase.auth().currentUser; return u || null; } catch (e) { return null; }
    }
    function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
    function profItems() {
        var onIndex = onAdminIndex();
        function go(section) { return function () { if (onIndex) location.hash = section; else location.href = '/admin/index.html#' + section; }; }
        return [
            [
                { icon: 'person', label: 'Min profil', run: go('profile') },
                { icon: 'account_circle', label: 'Min side', run: function () { location.href = '/minside/index.html'; } },
                { icon: 'notifications', label: 'Varslinger', run: function () { var b = document.getElementById('messages-bell'); if (b) b.click(); else location.href = '/admin/admin-meldinger.html'; } },
                { icon: 'playlist_add_check', label: 'Huskeliste', run: function () { var b = document.getElementById('todo-shortcut-btn'); if (b) b.click(); else go('todo')(); } },
                { icon: 'settings', label: 'Innstillinger', run: go('settings') }
            ],
            [
                { icon: 'language', label: 'Se nettsiden', run: function () { window.open('/', '_blank', 'noopener'); } }
            ]
        ];
    }
    function closeProf() { if (prof) { prof.hidden = true; var t = document.getElementById('admin-profile-trigger'); if (t) t.setAttribute('aria-expanded', 'false'); } }
    function openProf(trigger) {
        if (!prof) {
            prof = document.createElement('div');
            prof.className = 'dx-prof';
            prof.setAttribute('role', 'menu');
            prof.hidden = true;
            document.body.appendChild(prof);
            prof.addEventListener('click', function (ev) {
                var b = ev.target.closest('[data-pi]');
                if (b) {
                    var p = b.getAttribute('data-pi');
                    if (p === 'theme') { var tt = document.getElementById('admin-theme-toggle'); if (tt) tt.click(); paintProf(); return; }
                    if (p === 'logout') { closeProf(); var lo = document.getElementById('logout-btn') || document.querySelector('.sidebar .logout'); if (lo) lo.click(); return; }
                    var ij = p.split('-'), item = profItems()[+ij[0]][+ij[1]];
                    closeProf(); if (item) item.run();
                }
            });
            document.addEventListener('click', function (ev) { if (prof && !prof.hidden && !prof.contains(ev.target) && !ev.target.closest('#admin-profile-trigger')) closeProf(); });
            document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeProf(); });
            window.addEventListener('resize', closeProf);
            window.addEventListener('hashchange', closeProf);
        }
        paintProf();
        var r = trigger.getBoundingClientRect();
        prof.style.top = Math.round(r.bottom + 12) + 'px';
        prof.style.right = Math.max(12, Math.round(window.innerWidth - r.right - 4)) + 'px';
        prof.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
    }
    function paintProf() {
        var u = profUser();
        var name = text(document.getElementById('admin-name')) || (u && u.displayName) || '';
        if (/^Laster/.test(name)) name = (u && u.displayName) || '';
        var role = text(document.querySelector('#admin-profile-trigger .user-role')) || 'Administrator';
        var email = (u && u.email) || '';
        var html = '<div class="dx-prof-head"><div class="dx-prof-av">' + profAvatarHtml() + '</div><div class="dx-prof-who"><div class="dx-prof-name"><span>' + esc(name) + '</span><span class="dx-prof-badge">' + esc(role === 'Administrator' ? 'Admin' : role) + '</span></div>' + (email ? '<div class="dx-prof-mail">' + esc(email) + '</div>' : '') + '</div></div>';
        html += '<button type="button" class="dx-prof-row" role="menuitem" data-pi="theme"><span class="material-symbols-outlined" aria-hidden="true">dark_mode</span><span class="dx-prof-label">Mørk modus</span><span class="dx-prof-switch' + (isDark() ? ' is-on' : '') + '" aria-hidden="true"></span></button>';
        profItems().forEach(function (grp, gi) {
            html += '<div class="dx-prof-group">';
            grp.forEach(function (it, ii) { html += '<button type="button" class="dx-prof-item" role="menuitem" data-pi="' + gi + '-' + ii + '"><span class="material-symbols-outlined" aria-hidden="true">' + it.icon + '</span><span>' + esc(it.label) + '</span></button>'; });
            html += '</div>';
        });
        html += '<div class="dx-prof-group"><button type="button" class="dx-prof-item" role="menuitem" data-pi="logout"><span class="material-symbols-outlined" aria-hidden="true">logout</span><span>Logg ut</span></button></div>';
        prof.innerHTML = html;
    }
    document.addEventListener('click', function (ev) {
        var t = ev.target && ev.target.closest && ev.target.closest('#admin-profile-trigger');
        if (!t || document.body.classList.contains('minside-body') || window.innerWidth <= 1024) return;
        ev.preventDefault(); ev.stopImmediatePropagation();
        if (prof && !prof.hidden) closeProf(); else openProf(t);
    }, true);

    function fullSearch(q) {
        var am = window.adminManager;
        if (am && typeof am.performSearch === 'function' && document.getElementById('search-section')) { am.performSearch(q); return; }
        try { sessionStorage.setItem('hkm_pending_search', q); } catch (e) { /* ignorer */ }
        location.href = '/admin/index.html';
    }
    (function runPendingSearch() {
        var q = null;
        try { q = sessionStorage.getItem('hkm_pending_search'); } catch (e) { return; }
        if (!q || !/\/admin(\/(index(\.html)?)?)?$/.test(location.pathname)) return;
        var tries = 0;
        (function wait() {
            var am = window.adminManager;
            if (am && typeof am.performSearch === 'function' && document.getElementById('search-section') && window.__HKMAdminHeaderInitialized) {
                try { sessionStorage.removeItem('hkm_pending_search'); } catch (e) { /* ignorer */ }
                setTimeout(function () { am.performSearch(q); }, 600);
            } else if (++tries < 60) setTimeout(wait, 250);
        })();
    })();

    // Forstørrelsesglasset i toppfeltet og «Søk i systemet» i hurtigmenyen åpner samme «Hopp til»
    document.addEventListener('click', function (ev) {
        var t = ev.target && ev.target.closest && ev.target.closest('#global-search-opener');
        if (!t || document.body.classList.contains('minside-body')) return;
        ev.preventDefault(); ev.stopImmediatePropagation();
        openPalette();
    }, true);
    window.hkmOpenPalette = openPalette;
    window.hkmTogglePalette = function () { if (pal && !pal.root.hidden) { closePalette(); return false; } openPalette(); return true; };
    try {
        Object.defineProperty(window, 'openGlobalSearch', { configurable: true, get: function () { return openPalette; }, set: function () { /* behold «Hopp til» */ } });
    } catch (e) { /* ignorer */ }

    var triggerTries = 0;
    function addTrigger() {
        var header = document.querySelector('.main-header');
        if (!header || header.querySelector('.pg-cmd-btn')) return;
        if (!header.querySelector('.bento-search-bar') && !header.querySelector('.section-header-actions') && ++triggerTries < 25) { setTimeout(addTrigger, 200); return; }
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pg-cmd-btn';
        b.setAttribute('aria-label', 'Hopp til eller lag nytt (Ctrl+K)');
        var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
        b.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">bolt</span><span class="pg-cmd-btn-text">Hopp til</span><kbd>' + (mac ? '⌘K' : 'Ctrl K') + '</kbd>';
        b.addEventListener('click', function () {
            // Min side: via Min side-søket, så innholdet hentes først
            var ms = isMinside() && document.getElementById('global-search-btn');
            if (ms) ms.click(); else openPalette();
        });
        var search = header.querySelector('.bento-search-bar, .header-search, form[role="search"]');
        var actions = header.querySelector('.section-header-actions');
        if (search && search.parentElement) search.parentElement.insertBefore(b, search.nextSibling);
        else if (actions) actions.insertBefore(b, actions.firstChild);
        else header.appendChild(b);
    }

    document.addEventListener('keydown', function (ev) {
        if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey && (ev.key === 'k' || ev.key === 'K')) {
            if (document.body.classList.contains('minside-body')) return;
            ev.preventDefault();
            if (pal && !pal.root.hidden) closePalette(); else openPalette();
        }
    });

    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; try { render(); } catch (e) { /* kun visning */ } });
    }

    // Min side: samme menyoppbygning som admin (Duralux nxl-navigation), uten å endre lenker eller oversettelser
    // Min side: knapp for smal/full meny, som i admin (admin-header.js), lagret per nettleser
    function minsideToggle() {
        if (!isMinside() || document.getElementById('desktop-sidebar-toggle')) return;
        var head = document.querySelector('.sidebar .sidebar-header') || document.querySelector('.sidebar');
        if (!head) return;
        var KEY = 'hkm_minside_sidebar_mini';
        function stored() { try { return localStorage.getItem(KEY) === 'true'; } catch (x) { return false; } }
        function apply(mini) {
            document.body.classList.toggle('sidebar-mini', mini && window.innerWidth >= 1025);
            var t = document.getElementById('desktop-sidebar-toggle');
            if (!t) return;
            var label = mini ? 'Vis full meny (tekst og ikoner)' : 'Smal meny (kun ikoner)';
            t.setAttribute('title', label); t.setAttribute('aria-label', label);
            var ic = t.querySelector('.material-symbols-outlined');
            if (ic) ic.textContent = mini ? 'arrow_forward' : 'menu_open';
        }
        var b = document.createElement('button');
        b.id = 'desktop-sidebar-toggle';
        b.type = 'button';
        b.className = 'desktop-sidebar-toggle-btn';
        b.innerHTML = '<span class="material-symbols-outlined">menu_open</span>';
        b.addEventListener('click', function (e) {
            e.stopPropagation();
            var mini = !document.body.classList.contains('sidebar-mini');
            try { localStorage.setItem(KEY, mini ? 'true' : 'false'); } catch (x) { /* ignorer */ }
            apply(mini);
        });
        head.appendChild(b);
        apply(stored());
        window.addEventListener('resize', function () { apply(stored()); });
        placeNavToggle();
    }

    function minsideNav() {
        if (!document.body.classList.contains('minside-body')) return;
        var sb = document.querySelector('.sidebar');
        if (!sb) return;
        sb.classList.add('nxl-navigation');
        sb.querySelectorAll('.sidebar-nav .nav-item').forEach(function (li) { li.classList.add('nxl-item'); });
        sb.querySelectorAll('.sidebar-nav .nav-category-header').forEach(function (li) { li.classList.add('nxl-caption'); });
        sb.querySelectorAll('.sidebar-nav .nav-link').forEach(function (a) {
            a.classList.add('nxl-link');
            var first = a.firstElementChild;
            if (first && !first.hasAttribute('data-i18n')) first.classList.add('nxl-micon');
            var label = a.querySelector(':scope > [data-i18n]');
            if (label) label.classList.add('nxl-mtext');
        });
    }

    // Admin: vis forrige meny med en gang (lagret av admin-header.js), så sider som lastes på nytt
    // ikke blinker med den gamle menyen mens Firebase lastes. admin-header.js tegner den på nytt etterpå.
    function restoreSidebar() {
        if (document.body.classList.contains('minside-body')) return;
        var nav = document.querySelector('.sidebar .sidebar-nav');
        if (!nav || nav.getAttribute('data-hkm-normalized') === '1') return;
        var html = null;
        try { html = localStorage.getItem('hkm_dx_sidebar_v1'); } catch (e) { return; }
        if (!html || html.indexOf('nxl-navbar') === -1) return;
        nav.innerHTML = html;
        var sb = nav.closest('.sidebar');
        if (sb) sb.classList.add('nxl-navigation');
        nav.setAttribute('data-dx-restored', '1');
        var path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
        var hash = location.hash.replace('#', '');
        nav.querySelectorAll('.nav-link.active').forEach(function (a) { a.classList.remove('active'); });
        var best = null;
        nav.querySelectorAll('.nav-link[href]').forEach(function (a) {
            var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
            var p = u.pathname.replace(/\.html$/, '').replace(/\/$/, '');
            var isIndex = /\/admin(\/index)?$/.test(p) && /\/admin(\/index)?$/.test(path);
            if (!(p === path || isIndex)) return;
            var h = u.hash.replace('#', '');
            if (isIndex ? (h === (hash || 'overview')) : true) { if (!best) best = a; }
        });
        if (best) {
            best.classList.add('active');
            var grp = best.closest('.nxl-hasmenu');
            if (grp) grp.classList.add('active', 'nxl-trigger');
        }
    }

    // Sikring: hvis admin-header.js ikke har kjørt (siden ble hentet fra «tilbake»-hurtigbufferen
    // eller lastingen stoppet), vises den lagrede menyen med fungerende grupper, og siden lastes
    // på nytt én gang så toppfeltet også kommer tilbake.
    function bindRestoredGroups() {
        var nav = document.querySelector('.sidebar .sidebar-nav');
        if (!nav || nav.__dxRestoredClicks) return;
        nav.__dxRestoredClicks = true;
        nav.addEventListener('click', function (e) {
            if (nav.getAttribute('data-hkm-normalized') === '1') return;
            var t = e.target.closest && e.target.closest('.dx-group-toggle');
            if (!t) return;
            e.preventDefault();
            var li = t.closest('.nxl-hasmenu');
            var sub = li && li.querySelector(':scope > .nxl-submenu');
            if (!sub) return;
            var open = !li.classList.contains('nxl-trigger');
            li.classList.toggle('nxl-trigger', open);
            t.setAttribute('aria-expanded', open ? 'true' : 'false');
            sub.style.height = '';
            sub.style.display = open ? 'block' : 'none';
        });
    }
    function headerMissing() {
        if (document.body.classList.contains('minside-body')) return false;
        if (!document.querySelector('.sidebar .sidebar-nav')) return false;
        if (!document.querySelector('script[src*="admin-header"]') && !document.querySelector('script[type="module"][src*="/assets/"]')) return false;
        return !window.__HKMAdminHeaderInitialized;
    }
    function healOnce() {
        if (!headerMissing() || document.visibilityState === 'hidden') return;
        var key = 'hkm_dx_heal:' + location.pathname;
        var last = 0;
        try { last = Number(sessionStorage.getItem(key) || 0); } catch (e) { return; }
        if (Date.now() - last < 60000) return;
        try { sessionStorage.setItem(key, String(Date.now())); } catch (e) { return; }
        location.reload();
    }
    function ensureNav() {
        var nav = document.querySelector('.sidebar .sidebar-nav');
        if (!nav || document.body.classList.contains('minside-body')) return;
        if (nav.getAttribute('data-hkm-normalized') !== '1' && !nav.querySelector('[data-dx-group]')) {
            try { restoreSidebar(); } catch (e) { /* kun visning */ }
        }
        bindRestoredGroups();
    }

    function start() {
        try { restoreSidebar(); } catch (e) { /* kun visning */ }
        try { bindRestoredGroups(); } catch (e) { /* kun visning */ }
        setTimeout(ensureNav, 1500);
        // Firebase-skriptene er lastet, men admin-modulen har ikke startet: last siden på nytt én gang.
        setTimeout(function () { if (window.firebase) healOnce(); }, 8000);
        window.addEventListener('pageshow', function (ev) {
            if (!ev.persisted) return;
            ensureNav();
            setTimeout(healOnce, 1500);
        });
        try { minsideNav(); } catch (e) { /* kun visning */ }
        try { minsideToggle(); } catch (e) { /* kun visning */ }
        schedule();
        try { addTrigger(); } catch (e) { /* kun visning */ }
        var header = document.querySelector('.main-header');
        if (header) new MutationObserver(schedule).observe(header, { childList: true, subtree: true, characterData: true });
        var area = document.getElementById('content-area') || document.getElementById('view-container');
        if (area) new MutationObserver(schedule).observe(area, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
        new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        window.addEventListener('hashchange', schedule);
        window.addEventListener('resize', schedule);
    }

    // Lastes async: start når HTML-en er lest, uten å vente på Firebase-skriptene.
    if (document.readyState === 'loading') {
        var onReady = function () { if (document.readyState === 'loading') return; document.removeEventListener('readystatechange', onReady); start(); };
        document.addEventListener('readystatechange', onReady);
    } else start();
})();
