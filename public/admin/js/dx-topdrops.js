/* Duralux-style dropdowns in the admin top bar (2026-12-10).
 * #todo-shortcut-btn -> list of open tasks (data from todo-drawer.js: window.hkmTodoActive / 'hkm:todos').
 * #messages-bell     -> the admin inbox's unread items: contactMessages with status 'ny' and
 *                       visitorChats whose last message is from the visitor and not read by an agent.
 * 2026-12-15: this file is the ONLY place that sets the bell count and the Innboks badge
 * (window.hkmInboxBellOwned). The count and the list come from the same snapshot, so they always match.
 * Members' own Min side notifications (user_notifications) are not admin inbox items and are not counted.
 * Real data only. Footer links go to the full pages. */
(function () {
    'use strict';
    if (window.__dxTopDrops) return;
    window.__dxTopDrops = true;

    var drop = null, openFor = null, msgs = null;
    var mail = null, chats = null, unsubs = [];
    window.hkmInboxBellOwned = true;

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
            } else if (act === 'open') {
                openItem(a.getAttribute('data-id'), a.getAttribute('data-type'));
            } else if (act === 'readall') {
                markAllRead();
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

    function millis(v) { var d = toDate(v); return d ? d.getTime() : 0; }
    function chatUnread(c) {
        if (!c || !c.lastMessage || c.lastMessage.sender !== 'visitor') return false;
        var readAt = millis(c.agentLastReadAt);
        var visitorAt = millis(c.lastVisitorMessageAt) || millis(c.lastMessage.at) || millis(c.updatedAt);
        return !readAt || readAt < visitorAt;
    }

    function rebuild() {
        if (!mail && !chats) { msgs = null; }
        else {
            var arr = [];
            (mail || []).forEach(function (m) {
                arr.push({ id: m.id, type: 'email', name: m.name || m.email || 'Ukjent avsender', line: m.subject || m.message || '', at: m.createdAt || m.timestamp });
            });
            (chats || []).forEach(function (c) {
                arr.push({ id: c.id, type: 'chat', name: c.visitorName || c.name || c.visitorEmail || 'Besøkende på nettsiden', line: (c.lastMessage && c.lastMessage.text) || '', at: c.lastVisitorMessageAt || (c.lastMessage && c.lastMessage.at) || c.updatedAt });
            });
            arr.sort(function (a, b) { return millis(b.at) - millis(a.at); });
            msgs = arr;
        }
        paintCount();
        if (openFor === 'msgs') paintMsgs();
    }

    function paintCount() {
        var n = msgs ? msgs.length : 0;
        var txt = n > 99 ? '99+' : String(n);
        var bell = document.getElementById('messages-bell');
        var dot = document.getElementById('notification-dot');
        var badge = document.getElementById('messages-badge');
        var icon = document.getElementById('notification-icon');
        var label = n ? (n === 1 ? '1 ulest i innboksen' : txt + ' uleste i innboksen') : 'Ingen uleste i innboksen';
        if (bell) { bell.classList.toggle('has-unread', n > 0); bell.setAttribute('aria-label', label); bell.title = label; }
        if (icon) icon.classList.toggle('has-unread', n > 0);
        if (dot) { dot.style.display = n ? 'flex' : 'none'; dot.textContent = n ? txt : ''; }
        if (badge) { badge.style.display = n ? 'flex' : 'none'; badge.textContent = txt; }
        var today = document.getElementById('pg-today-msgs');
        if (today) {
            today.classList.toggle('is-on', n > 0);
            var v = today.querySelector('.pg-today-value'), h = today.querySelector('.pg-today-hint');
            if (v) v.textContent = String(n);
            if (h) h.textContent = n ? 'Svar i innboksen' : 'Alt er lest';
        }
        document.dispatchEvent(new CustomEvent('hkm:inbox-unread', { detail: { count: n } }));
    }

    function paintMsgs() {
        var body;
        if (!msgs) body = '<div class="dx-td-empty">Laster meldinger …</div>';
        else if (!msgs.length) body = '<div class="dx-td-empty"><span class="material-symbols-outlined">mark_email_read</span><p>Ingen uleste meldinger</p></div>';
        else body = msgs.slice(0, 8).map(function (m) {
            var kind = m.type === 'chat' ? 'Chat' : 'E-post';
            return '<a href="#" class="dx-td-item" data-dx-act="open" data-id="' + esc(m.id) + '" data-type="' + m.type + '">' +
                '<span class="dx-td-av">' + esc(initials(m.name)) + '</span>' +
                '<span class="dx-td-main"><span class="dx-td-title">' + esc(m.name) + '</span>' +
                '<span class="dx-td-text">' + esc(String(m.line).slice(0, 90)) + '</span>' +
                '<span class="dx-td-time">' + kind + ' · ' + esc(ago(toDate(m.at))) + '</span></span></a>';
        }).join('');
        var n = msgs ? msgs.length : 0;
        drop.innerHTML =
            '<div class="dx-td-head"><h6>Uleste meldinger</h6>' +
            (msgs ? '<span class="dx-td-sub">' + n + ' uleste</span>' : '') +
            (n ? '<a href="#" class="dx-td-link" data-dx-act="readall"><span class="material-symbols-outlined">done_all</span>Merk alle som lest</a>' : '') + '</div>' +
            '<div class="dx-td-body">' + body + '</div>' +
            '<div class="dx-td-foot"><a href="#" data-dx-act="inbox">' + (n > 8 ? 'Se alle ' + n + ' i innboksen' : 'Åpne innboksen') + '</a></div>';
    }

    function db() {
        try {
            if (!window.firebase || !firebase.apps || !firebase.apps.length || typeof firebase.firestore !== 'function') return null;
            if (typeof firebase.auth === 'function' && !firebase.auth().currentUser) return null;
            return firebase.firestore();
        } catch (e) { return null; }
    }

    function watchMsgs() {
        if (unsubs.length) return true;
        var store = db();
        if (!store) return false;
        try {
            unsubs.push(store.collection('contactMessages').where('status', '==', 'ny').onSnapshot(function (snap) {
                var arr = [];
                snap.forEach(function (d) { var x = d.data() || {}; x.id = d.id; arr.push(x); });
                mail = arr; rebuild();
            }, function () { mail = mail || []; rebuild(); }));
            unsubs.push(store.collection('visitorChats').orderBy('updatedAt', 'desc').limit(100).onSnapshot(function (snap) {
                var arr = [];
                snap.forEach(function (d) { var x = d.data() || {}; x.id = d.id; if (chatUnread(x)) arr.push(x); });
                chats = arr; rebuild();
            }, function () { chats = chats || []; rebuild(); }));
        } catch (e) { return false; }
        return true;
    }

    // Start as soon as Firebase and the signed-in admin are ready, so the badge is right before anyone clicks.
    (function startWhenReady(tries) {
        if (watchMsgs() || tries > 120) return;
        setTimeout(function () { startWhenReady(tries + 1); }, 500);
    })(0);

    function markAllRead() {
        var store = db();
        if (!store || !msgs || !msgs.length) return;
        var batch = store.batch();
        var ts = firebase.firestore.FieldValue.serverTimestamp();
        msgs.forEach(function (m) {
            if (m.type === 'email') batch.update(store.collection('contactMessages').doc(m.id), { status: 'lest', readAt: ts });
            else batch.set(store.collection('visitorChats').doc(m.id), { agentLastReadAt: ts }, { merge: true });
        });
        batch.commit().catch(function (e) { console.error('[dx-topdrops] Kunne ikke merke som lest:', e); });
    }

    function onInbox() { return /\/admin\/admin-meldinger(\.html)?$/.test(location.pathname); }

    // Opens exactly the message that was clicked, on the inbox page.
    function openItem(id, type) {
        if (!id) return;
        type = type === 'chat' ? 'chat' : 'email';
        if (!onInbox() || !window.messagesManager) {
            window.location.href = '/admin/admin-meldinger.html?' + (type === 'chat' ? 'vis=chat&' : '') + 'open=' + encodeURIComponent(id) + '&type=' + type;
            return;
        }
        // Only open a thread the inbox has actually loaded, and pass its own id (never the raw input).
        var thread = (window.messagesManager.unifiedThreads || []).find(function (t) { return t && t.id === id && t.type === type; });
        if (!thread) return;
        id = thread.id;
        var folder = document.querySelector('.folder-item[data-filter="' + (type === 'chat' ? 'chat' : 'all') + '"]');
        var go = function () { Promise.resolve(window.messagesManager.selectThread(id, type)).catch(function () {}); };
        if (folder && !folder.classList.contains('active')) { folder.click(); setTimeout(go, 300); } else go();
    }

    // ?open=<id>&type=email|chat on the inbox page: wait until the inbox has loaded, then open that thread.
    (function openFromUrl() {
        if (!onInbox()) return;
        var q = new URLSearchParams(location.search);
        var id = q.get('open');
        if (!id) return;
        var type = q.get('type') === 'chat' ? 'chat' : 'email';
        var tries = 0;
        (function wait() {
            var mm = window.messagesManager;
            var ready = mm && Array.isArray(mm.unifiedThreads) && mm.unifiedThreads.length && document.getElementById('inbox-thread-view');
            if (!ready) { if (++tries < 60) setTimeout(wait, 250); return; }
            setTimeout(function () {
                openItem(id, type);
                q.delete('open'); q.delete('type');
                var rest = q.toString();
                history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
            }, 150);
        })();
    })();

    function open(kind, btn) {
        ensureDrop();
        openFor = kind;
        drop.setAttribute('data-kind', kind);
        drop.setAttribute('aria-label', kind === 'tasks' ? 'Oppgaver' : 'Uleste meldinger');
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
