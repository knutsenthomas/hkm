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

    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; try { render(); } catch (e) { /* kun visning */ } });
    }

    function start() {
        schedule();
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
