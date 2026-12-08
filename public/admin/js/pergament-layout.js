/*
 * Pergament-oppsett for HKM Studio og Min side.
 * Viser sidenavnet som stor overskrift med undertekst øverst i innholdet. Teksten hentes fra toppfeltet, så ingen sider
 * trenger egen markup. Kun visning: ingen data eller funksjoner endres.
 */
(function () {
    'use strict';
    if (window.__hkmPgLayout) return;
    window.__hkmPgLayout = true;

    var GENERIC_SUBTITLES = ['HKM Studio administrasjonspanel', 'Min Side | His Kingdom Ministry'];
    var SKIP_SECTIONS = ['overview-section'];

    function text(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }

    function looksLikeIconName(value) { return /^[a-z_]+$/.test(value); }

    function findTarget(header) {
        var body = document.body;
        if (!body || body.classList.contains('builder-active')) return null;
        if (header.closest('.newsletter-dashboard-wrapper, .crm-main')) return null;
        var active = document.querySelector('#content-area > .section-content.active, .section-container > .section-content.active');
        if (active) return SKIP_SECTIONS.indexOf(active.id) === -1 ? { parent: active, before: active.firstElementChild } : null;
        var view = document.getElementById('view-container');
        if (view) return { parent: view, before: view.firstElementChild };
        return { parent: header.parentElement, before: header.nextElementSibling };
    }

    function render() {
        var header = document.querySelector('.main-header');
        if (!header) return;
        var titleEl = document.getElementById('dashboard-main-header-title') || header.querySelector('.section-title');
        var title = text(titleEl);
        var subtitle = text(header.querySelector('.section-subtitle'));
        var existing = document.querySelectorAll('.pg-page-head');
        var target = title && !looksLikeIconName(title) ? findTarget(header) : null;

        for (var i = 0; i < existing.length; i++) {
            if (!target || existing[i].parentElement !== target.parent) existing[i].remove();
        }
        document.body.classList.toggle('pg-has-head', !!target);
        if (!target) return;

        // Min side: ikke vis overskrift på forsiden, den har egen velkomst.
        if (document.body.classList.contains('minside-body') && GENERIC_SUBTITLES.indexOf(subtitle) !== -1) {
            var stale = target.parent.querySelector(':scope > .pg-page-head');
            if (stale) stale.remove();
            document.body.classList.remove('pg-has-head');
            return;
        }

        var head = target.parent.querySelector(':scope > .pg-page-head');
        if (!head) {
            head = document.createElement('div');
            head.className = 'pg-page-head';
            var h = document.createElement('h1');
            h.className = 'pg-page-title';
            var p = document.createElement('p');
            p.className = 'pg-page-subtitle';
            head.appendChild(h);
            head.appendChild(p);
        }
        if (head.parentElement !== target.parent || head !== target.parent.firstElementChild) {
            target.parent.insertBefore(head, target.before === head ? head.nextElementSibling : target.before);
        }
        // Følg innholdets venstre- og høyremarg når overskriften står rett under toppfeltet.
        if (target.parent === header.parentElement && target.before && target.before !== head) {
            var pr = target.parent.getBoundingClientRect(), br = target.before.getBoundingClientRect(), cs = getComputedStyle(target.before);
            head.style.paddingLeft = Math.max(0, Math.round(br.left - pr.left + parseFloat(cs.paddingLeft || 0))) + 'px';
            head.style.paddingRight = Math.max(0, Math.round(pr.right - br.right + parseFloat(cs.paddingRight || 0))) + 'px';
            head.style.marginTop = '24px';
        }
        head.firstChild.textContent = title;
        var showSub = subtitle && GENERIC_SUBTITLES.indexOf(subtitle) === -1;
        head.lastChild.textContent = showSub ? subtitle : '';
        head.lastChild.hidden = !showSub;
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
            var label = text(a.querySelector('span:not(.material-symbols-outlined):not(.nav-badge)')) || text(a);
            if (!label || seen[label]) return;
            seen[label] = 1;
            var icon = text(a.querySelector('.material-symbols-outlined')) || 'arrow_forward';
            out.push({ label: label, icon: icon, group: 'Gå til', run: function () { a.click(); } });
        });
        var onAdmin = !!document.querySelector('.sidebar .nav-link[data-section]') && /\/admin\/(index\.html)?$/.test(location.pathname);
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

    function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function paint() {
        var q = pal.input.value.trim().toLowerCase();
        palItems = navEntries().filter(function (e) { return !q || e.label.toLowerCase().indexOf(q) !== -1; });
        if (palIndex >= palItems.length) palIndex = 0;
        var html = '', group = '';
        palItems.forEach(function (e, i) {
            if (e.group !== group) { group = e.group; html += '<li class="pg-cmd-group" role="presentation">' + esc(group) + '</li>'; }
            html += '<li role="option" id="pg-cmd-opt-' + i + '" class="pg-cmd-item' + (i === palIndex ? ' is-active' : '') + '" aria-selected="' + (i === palIndex) + '" data-i="' + i + '"><span class="material-symbols-outlined" aria-hidden="true">' + esc(e.icon) + '</span><span>' + esc(e.label) + '</span></li>';
        });
        pal.list.innerHTML = html || '<li class="pg-cmd-empty">Ingen treff</li>';
        pal.input.setAttribute('aria-activedescendant', palItems.length ? 'pg-cmd-opt-' + palIndex : '');
        var act = pal.list.querySelector('.is-active');
        if (act) act.scrollIntoView({ block: 'nearest' });
    }

    function closePalette() { if (pal) { pal.root.hidden = true; if (pal.back && pal.back.focus) pal.back.focus(); } }
    function runAt(i) { var e = palItems[i]; if (!e) return; closePalette(); setTimeout(e.run, 0); }

    function openPalette() {
        if (!pal) {
            var root = document.createElement('div');
            root.className = 'pg-cmd';
            root.hidden = true;
            root.innerHTML = '<div class="pg-cmd-backdrop" data-close></div><div class="pg-cmd-box" role="dialog" aria-modal="true" aria-label="Hopp til eller lag nytt"><div class="pg-cmd-field"><span class="material-symbols-outlined" aria-hidden="true">search</span><input type="text" role="combobox" aria-expanded="true" aria-controls="pg-cmd-list" aria-autocomplete="list" placeholder="Hopp til en side eller lag noe nytt …" autocomplete="off"><kbd>Esc</kbd></div><ul id="pg-cmd-list" class="pg-cmd-list" role="listbox"></ul></div>';
            document.body.appendChild(root);
            pal = { root: root, input: root.querySelector('input'), list: root.querySelector('.pg-cmd-list') };
            root.addEventListener('click', function (ev) {
                if (ev.target.hasAttribute('data-close')) return closePalette();
                var li = ev.target.closest('.pg-cmd-item');
                if (li) runAt(+li.getAttribute('data-i'));
            });
            pal.input.addEventListener('input', function () { palIndex = 0; paint(); });
            pal.input.addEventListener('keydown', function (ev) {
                if (ev.key === 'ArrowDown') { ev.preventDefault(); palIndex = Math.min(palItems.length - 1, palIndex + 1); paint(); }
                else if (ev.key === 'ArrowUp') { ev.preventDefault(); palIndex = Math.max(0, palIndex - 1); paint(); }
                else if (ev.key === 'Enter') { ev.preventDefault(); runAt(palIndex); }
                else if (ev.key === 'Escape') { ev.preventDefault(); closePalette(); }
            });
        }
        pal.back = document.activeElement;
        pal.input.value = '';
        palIndex = 0;
        paint();
        pal.root.hidden = false;
        pal.input.focus();
    }

    var triggerTries = 0;
    function addTrigger() {
        if (document.body.classList.contains('minside-body')) return;
        var header = document.querySelector('.main-header');
        if (!header || header.querySelector('.pg-cmd-btn')) return;
        if (!header.querySelector('.bento-search-bar') && ++triggerTries < 25) { setTimeout(addTrigger, 200); return; }
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pg-cmd-btn';
        b.setAttribute('aria-label', 'Hopp til eller lag nytt (Ctrl+K)');
        var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
        b.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">bolt</span><span class="pg-cmd-btn-text">Hopp til</span><kbd>' + (mac ? '⌘K' : 'Ctrl K') + '</kbd>';
        b.addEventListener('click', openPalette);
        var search = header.querySelector('.bento-search-bar, .header-search, form[role="search"]');
        if (search && search.parentElement) search.parentElement.insertBefore(b, search.nextSibling);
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

    function start() {
        schedule();
        try { addTrigger(); } catch (e) { /* kun visning */ }
        var header = document.querySelector('.main-header');
        if (header) new MutationObserver(schedule).observe(header, { childList: true, subtree: true, characterData: true });
        var area = document.getElementById('content-area') || document.getElementById('view-container');
        if (area) new MutationObserver(schedule).observe(area, { attributes: true, attributeFilter: ['class'], subtree: true });
        new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        window.addEventListener('hashchange', schedule);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
