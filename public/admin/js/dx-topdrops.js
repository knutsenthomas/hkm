/* Duralux-style dropdowns in the admin top bar (2026-12-10).
 * #todo-shortcut-btn -> list of open tasks (data from todo-drawer.js: window.hkmTodoActive / 'hkm:todos').
 * #messages-bell     -> list of new contact messages (contactMessages where status == 'ny').
 * Real data only. Footer links go to the full pages. */
(function () {
    'use strict';
    if (window.__dxTopDrops) return;
    window.__dxTopDrops = true;

    var drop = null, openFor = null, msgs = null, msgUnsub = null;

    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function onIndex() { return /\/admin(\/(index(\.html)?)?)?$/.test(location.pathname); }
    function toDate(v) {
        if (!v) return null;
        if (typeof v.toDate === 'function') return v.toDate();
        if (v.seconds) return new Date(v.seconds * 1000);
        var d = new Date(v); return isNaN(d) ? null : d;
    }
    function ago(d) {
        if (!d) return '';
        var s = Math.round((Date.now() - d.getTime()) / 1000);
        if (s < 60) return 'Nå';
        if (s < 3600) return Math.floor(s / 60) + ' min siden';
        if (s < 86400) return Math.floor(s / 3600) + ' t siden';
        if (s < 7 * 86400) return Math.floor(s / 86400) + ' d siden';
        return d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' });
    }
    function due(d) {
        d = toDate(d); if (!d) return '';
        var today = new Date(); today.setHours(0, 0, 0, 0);
        var x = new Date(d); x.setHours(0, 0, 0, 0);
        var diff = Math.round((x - today) / 86400000);
        if (diff < 0) return '<span class="dx-td-due is-late">Forfalt ' + esc(d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })) + '</span>';
        if (diff === 0) return '<span class="dx-td-due is-today">I dag</span>';
        if (diff === 1) return '<span class="dx-td-due">I morgen</span>';
        return '<span class="dx-td-due">' + esc(d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })) + '</span>';
    }
    function initials(name) {
        var p = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (!p.length) return '?';
        return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
    }

    function ensureDrop() {
        if (drop) return drop;
        drop = document.createElement('div');
        drop.className = 'dx-topdrop';
        drop.hidden = true;
        drop.setAttribute('role', 'dialog');
        document.body.appendChild(drop);
        drop.addEventListener('click', function (e) {
            var a = e.target.closest('[data-dx-act]');
            if (!a) return;
            e.preventDefault();
            var act = a.getAttribute('data-dx-act');
            close();
            if (act === 'tasks') {
                if (onIndex() && window.location.hash !== '#todo') { window.location.hash = 'todo'; }
                else if (!onIndex()) { window.location.href = '/admin/index.html#todo'; }
            } else if (act === 'quick') {
                if (typeof window.hkmToggleTodoDrawer === 'function') window.hkmToggleTodoDrawer(true);
            } else if (act === 'inbox') {
                window.location.href = '/admin/admin-meldinger.html';
            }
        });
        return drop;
    }

    function place(btn) {
        var r = btn.getBoundingClientRect();
        var w = Math.min(360, window.innerWidth - 16);
        drop.style.width = w + 'px';
        drop.style.top = Math.round(r.bottom + 8) + 'px';
        var left = Math.round(r.right - w);
        drop.style.left = Math.max(8, Math.min(left, window.innerWidth - w - 8)) + 'px';
    }

    function paintTasks() {
        var list = window.hkmTodoActive;
        var body;
        if (!list) body = '<div class="dx-td-empty">Laster oppgaver …</div>';
        else if (!list.length) body = '<div class="dx-td-empty"><span class="material-symbols-outlined">task_alt</span><p>Ingen åpne oppgaver</p></div>';
        else body = list.slice(0, 6).map(function (t) {
            return '<a href="#" class="dx-td-item" data-dx-act="tasks">' +
                '<span class="dx-td-prio is-' + esc(t.priority) + '"></span>' +
                '<span class="dx-td-main"><span class="dx-td-title">' + esc(t.title || 'Uten tittel') + '</span>' + due(t.dueDate) + '</span></a>';
        }).join('');
        var n = list ? list.length : 0;
        drop.innerHTML =
            '<div class="dx-td-head"><h6>Oppgaver</h6>' +
            (list ? '<span class="dx-td-sub">' + n + ' åpne</span>' : '') +
            '<a href="#" class="dx-td-link" data-dx-act="quick"><span class="material-symbols-outlined">add</span>Ny oppgave</a></div>' +
            '<div class="dx-td-body">' + body + '</div>' +
            '<div class="dx-td-foot"><a href="#" data-dx-act="tasks">Alle oppgaver</a></div>';
    }

    function paintMsgs() {
        var body;
        if (!msgs) body = '<div class="dx-td-empty">Laster meldinger …</div>';
        else if (!msgs.length) body = '<div class="dx-td-empty"><span class="material-symbols-outlined">mark_email_read</span><p>Ingen nye meldinger</p></div>';
        else body = msgs.slice(0, 6).map(function (m) {
            var name = m.name || m.email || 'Ukjent avsender';
            var line = m.subject || m.message || '';
            return '<a href="#" class="dx-td-item" data-dx-act="inbox">' +
                '<span class="dx-td-av">' + esc(initials(name)) + '</span>' +
                '<span class="dx-td-main"><span class="dx-td-title">' + esc(name) + '</span>' +
                '<span class="dx-td-text">' + esc(String(line).slice(0, 90)) + '</span>' +
                '<span class="dx-td-time">' + esc(ago(toDate(m.createdAt || m.timestamp))) + '</span></span></a>';
        }).join('');
        drop.innerHTML =
            '<div class="dx-td-head"><h6>Nye meldinger</h6>' +
            (msgs ? '<span class="dx-td-sub">' + msgs.length + ' uleste</span>' : '') + '</div>' +
            '<div class="dx-td-body">' + body + '</div>' +
            '<div class="dx-td-foot"><a href="#" data-dx-act="inbox">Åpne innboksen</a></div>';
    }

    function watchMsgs() {
        if (msgUnsub) return;
        try {
            if (!window.firebase || !firebase.apps || !firebase.apps.length || typeof firebase.firestore !== 'function') return;
            msgUnsub = firebase.firestore().collection('contactMessages').where('status', '==', 'ny').onSnapshot(function (snap) {
                var arr = [];
                snap.forEach(function (d) { var x = d.data() || {}; x.id = d.id; arr.push(x); });
                arr.sort(function (a, b) {
                    var da = toDate(a.createdAt || a.timestamp), db = toDate(b.createdAt || b.timestamp);
                    return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
                });
                msgs = arr;
                if (openFor === 'msgs') paintMsgs();
            }, function () { msgs = msgs || []; if (openFor === 'msgs') paintMsgs(); });
        } catch (e) { msgUnsub = null; }
    }

    function open(kind, btn) {
        ensureDrop();
        openFor = kind;
        drop.setAttribute('data-kind', kind);
        drop.setAttribute('aria-label', kind === 'tasks' ? 'Oppgaver' : 'Nye meldinger');
        if (kind === 'tasks') paintTasks(); else { watchMsgs(); paintMsgs(); }
        place(btn);
        drop.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        btn.classList.add('dx-drop-open');
    }
    function close() {
        if (!drop || drop.hidden) return;
        drop.hidden = true;
        openFor = null;
        document.querySelectorAll('.dx-drop-open').forEach(function (b) { b.classList.remove('dx-drop-open'); b.setAttribute('aria-expanded', 'false'); });
    }

    // Capture phase on window runs before the older click handlers (drawer toggle, bell -> inbox).
    window.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('#todo-shortcut-btn, #messages-bell');
        if (btn) {
            e.preventDefault();
            e.stopImmediatePropagation();
            var kind = btn.id === 'todo-shortcut-btn' ? 'tasks' : 'msgs';
            if (openFor === kind) close(); else open(kind, btn);
            return;
        }
        if (drop && !drop.hidden && !drop.contains(e.target)) close();
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', close);
    window.addEventListener('scroll', function () { close(); }, { passive: true });
    document.addEventListener('hkm:todos', function () { if (openFor === 'tasks') paintTasks(); });
    window.addEventListener('hashchange', close);
})();
