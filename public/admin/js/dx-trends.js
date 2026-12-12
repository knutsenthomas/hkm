/* Trendkort etter Duralux «Tasks Completed»: rundt ikon, tittel og undertekst, stort tall,
 * myk arealkurve og endring mot forrige periode. Bare ekte data: mangler sammenligning,
 * vises ingen prosent. Kortene settes inn øverst på sidene uten å endre sidenes egen kode. */
(function () {
    'use strict';
    if (window.__dxTrends) return;
    window.__dxTrends = true;

    var DAY = 86400000;
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function toDate(v) {
        if (!v) return null;
        if (typeof v.toDate === 'function') return v.toDate();
        if (v.seconds) return new Date(v.seconds * 1000);
        var d = new Date(v);
        return isNaN(d) ? null : d;
    }
    function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
    function kr(n) { return Math.round(n).toLocaleString('nb-NO') + ' kr'; }
    function num(n) { return Math.round(n).toLocaleString('nb-NO'); }

    // Antall (eller sum) per dag de siste n dagene, eldste først
    function perDay(dates, n, weights) {
        var out = new Array(n).fill(0), today = startOfDay(new Date()).getTime();
        dates.forEach(function (d, i) {
            if (!d) return;
            var ago = Math.floor((today - startOfDay(d).getTime()) / DAY);
            if (ago >= 0 && ago < n) out[n - 1 - ago] += weights ? weights[i] : 1;
        });
        return out;
    }
    function perWeek(dates, weeks) {
        var days = perDay(dates, weeks * 7), out = [];
        for (var w = 0; w < weeks; w++) out.push(days.slice(w * 7, w * 7 + 7).reduce(function (a, b) { return a + b; }, 0));
        return out;
    }
    function inRange(dates, fromAgo, toAgo, weights) {
        var now = Date.now(), sum = 0;
        dates.forEach(function (d, i) {
            if (!d) return;
            var ago = (now - d.getTime()) / DAY;
            if (ago >= fromAgo && ago < toAgo) sum += weights ? weights[i] : 1;
        });
        return sum;
    }

    // Myk kurve (monoton kubisk) gjennom punktene, som i malen
    function smoothPath(pts) {
        if (pts.length < 2) return '';
        var n = pts.length, dx = [], dy = [], m = [], t = [];
        for (var i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = pts[i + 1][1] - pts[i][1]; m[i] = dy[i] / dx[i]; }
        t[0] = m[0]; t[n - 1] = m[n - 2];
        for (i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
        var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
        for (i = 0; i < n - 1; i++) {
            var h = dx[i] / 3;
            d += ' C' + (pts[i][0] + h).toFixed(1) + ',' + (pts[i][1] + h * t[i]).toFixed(1) + ' ' + (pts[i + 1][0] - h).toFixed(1) + ',' + (pts[i + 1][1] - h * t[i + 1]).toFixed(1) + ' ' + pts[i + 1][0].toFixed(1) + ',' + pts[i + 1][1].toFixed(1);
        }
        return d;
    }
    var gid = 0;
    function spark(series) {
        var W = 240, H = 80, pad = 6, max = Math.max.apply(null, series.concat([0])), min = 0;
        var range = max - min || 1, step = series.length > 1 ? W / (series.length - 1) : W;
        var pts = series.map(function (v, i) { return [i * step, H - pad - ((v - min) / range) * (H - pad * 2)]; });
        if (max === 0) pts = pts.map(function (p) { return [p[0], H - pad]; });
        var line = smoothPath(pts), id = 'dxtg' + (++gid);
        return '<svg class="dx-trend-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
            '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
            '<path d="' + line + ' L' + W + ',' + H + ' L0,' + H + ' Z" fill="url(#' + id + ')"/>' +
            '<path d="' + line + '" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
    }
    function changeHtml(cur, prev, label) {
        if (!(prev > 0)) return '<div class="dx-trend-change is-none"><span>' + esc(label) + '</span></div>';
        var pct = Math.round(((cur - prev) / prev) * 100);
        var word = pct > 0 ? pct + ' % mer' : (pct < 0 ? Math.abs(pct) + ' % mindre' : 'Uendret');
        return '<div class="dx-trend-change' + (pct < 0 ? ' is-down' : '') + '"><b>' + esc(word) + '</b><span>enn ' + esc(label) + '</span></div>';
    }
    function card(o) {
        return '<div class="dx-trend-card" data-trend="' + esc(o.key) + '">' +
            '<div class="dx-trend-top"><span class="dx-trend-ic"><span class="material-symbols-outlined" aria-hidden="true">' + esc(o.icon) + '</span></span>' +
            '<div class="dx-trend-txt"><div class="dx-trend-title">' + esc(o.title) + '</div><div class="dx-trend-sub">' + esc(o.sub) + '</div></div>' +
            '<div class="dx-trend-val">' + esc(o.value) + '</div></div>' +
            '<div class="dx-trend-bottom">' + spark(o.series) + changeHtml(o.cur, o.prev, o.label) + '</div></div>';
    }

    /* ---------- Datakilder ---------- */
    function fs() { return window.firebaseService && window.firebaseService.db ? window.firebaseService.db : null; }
    function getAll(col) { var db = fs(); return db ? db.collection(col).get() : Promise.reject(new Error('ingen db')); }
    function docs(snap) { var a = []; snap.forEach(function (d) { a.push(d.data() || {}); }); return a; }

    // Hittil i år mot samme tid i fjor, kurve per måned de siste 12 månedene
    function yearCard(dates, weights, o) {
        var now = new Date(), y = now.getFullYear(), cur = 0, prev = 0, months = new Array(12).fill(0);
        dates.forEach(function (d, i) {
            if (!d) return;
            var w = weights ? weights[i] : 1;
            var mAgo = (y - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
            if (mAgo >= 0 && mAgo < 12) months[11 - mAgo] += w;
            if (d.getFullYear() === y && d <= now) cur += w;
            else if (d.getFullYear() === y - 1 && (d.getMonth() < now.getMonth() || (d.getMonth() === now.getMonth() && d.getDate() <= now.getDate()))) prev += w;
        });
        return { key: o.key, icon: o.icon, title: o.title + ' ' + y, sub: o.sub || 'Per måned siste 12 måneder', value: (o.fmt || num)(cur), series: months, cur: cur, prev: prev, label: 'samme tid i fjor' };
    }

    function lastNDays(items, dateKey, title, icon, key, totalLabel, yearTitle) {
        var dates = items.map(function (x) { return toDate(typeof dateKey === 'function' ? dateKey(x) : x[dateKey]); });
        var cur = inRange(dates, 0, 30), prev = inRange(dates, 30, 60);
        return [{ key: key, icon: icon, title: title, sub: num(items.length) + ' ' + totalLabel, value: num(cur), series: perWeek(dates, 12), cur: cur, prev: prev, label: 'forrige 30 dager' },
            yearCard(dates, null, { key: key + '-y', icon: 'calendar_month', title: yearTitle })];
    }

    var SOURCES = {
        todo: function () {
            return getAll('tasks').then(function (snap) {
                var all = docs(snap), done = all.filter(function (t) { return t.status === 'fullført' || t.completed === true; });
                var dates = done.map(function (t) { return toDate(t.completed_at || t.completedAt); });
                return [{ key: 'todo', icon: 'task_alt', title: 'Fullførte oppgaver', sub: done.length + ' av ' + all.length + ' fullført', value: done.length + '/' + all.length, series: perDay(dates, 14), cur: inRange(dates, 0, 7), prev: inRange(dates, 7, 14), label: 'forrige uke' },
                    (function () { var cd = all.map(function (t) { return toDate(t.created_at || t.createdAt); }); return { key: 'todo-new', icon: 'add_task', title: 'Nye oppgaver', sub: 'Lagt til siste 14 dager', value: num(inRange(cd, 0, 14)), series: perDay(cd, 14), cur: inRange(cd, 0, 7), prev: inRange(cd, 7, 14), label: 'forrige uke' }; })()];
            });
        },
        gifts: function () {
            var am = window.adminManager;
            return getAll('donations').then(function (snap) {
                var amt = [], dates = [];
                snap.forEach(function (d) {
                    var x = d.data() || {}, st = String(x.status || '').toLowerCase(), ty = String(x.type || '').toLowerCase();
                    if (x.isInKind || ['completed', 'succeeded', 'captured'].indexOf(st) === -1 || ['butikk', 'kurs', 'course', 'product'].indexOf(ty) !== -1) return;
                    var date = am && am.getDonationDate ? am.getDonationDate(x) : toDate(x.completedAt || x.timestamp || x.createdAt);
                    var a = am && am.normalizeDonationAmountNok ? am.normalizeDonationAmountNok(x) : (Number(x.amountNok) || Number(x.amount) || 0);
                    dates.push(date); amt.push(a);
                });
                var now = new Date(), dom = now.getDate();
                var monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                var prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                var prevEnd = new Date(now.getFullYear(), now.getMonth() - 1, dom, 23, 59, 59);
                var cur = 0, prev = 0, count = 0;
                dates.forEach(function (d, i) {
                    if (!d) return;
                    if (d >= monthStart) { cur += amt[i]; count++; }
                    else if (d >= prevStart && d <= prevEnd) prev += amt[i];
                });
                return [{ key: 'gifts', icon: 'volunteer_activism', title: 'Gaver denne måneden', sub: count + (count === 1 ? ' gave' : ' gaver') + ' så langt', value: kr(cur), series: perDay(dates, 30, amt), cur: cur, prev: prev, label: 'samme dager forrige måned' },
                    yearCard(dates, amt, { key: 'gifts-y', icon: 'calendar_month', title: 'Gaver hittil i', fmt: kr })];
            });
        },
        courses: function () {
            return getAll('courseEnrollments').then(function (snap) { return lastNDays(docs(snap), function (x) { return x.enrolledAt || x.createdAt; }, 'Kurspåmeldinger siste 30 dager', 'school', 'courses', 'påmeldinger totalt', 'Påmeldinger hittil i'); });
        },
        contacts: function () {
            return getAll('contacts').then(function (snap) { return lastNDays(docs(snap), 'createdAt', 'Nye kontakter siste 30 dager', 'person_add', 'contacts', 'kontakter totalt', 'Nye kontakter hittil i'); });
        },
        newsletter: function () {
            return getAll('newsletter_subscriptions').then(function (snap) { return lastNDays(docs(snap), function (x) { return x.subscribedAt || x.createdAt; }, 'Nye abonnenter siste 30 dager', 'mail', 'newsletter', 'abonnenter totalt', 'Nye abonnenter hittil i'); });
        },
        mygifts: function () {
            var ms = window.minSideManager, list = ms && ms.currentGivingDonations;
            if (!Array.isArray(list)) return Promise.resolve(null);
            var now = new Date(), y = now.getFullYear(), cur = 0, prev = 0, months = new Array(12).fill(0), count = 0, ds = [];
            list.forEach(function (x) {
                var st = String(x.status || '').toLowerCase(), ty = String(x.type || '').toLowerCase();
                if (x.isInKind || ['completed', 'succeeded', 'captured'].indexOf(st) === -1 || ['butikk', 'kurs', 'course', 'product'].indexOf(ty) !== -1) return;
                var d = ms._getDonationDate ? ms._getDonationDate(x) : toDate(x.completedAt || x.timestamp || x.createdAt);
                var a = ms._normalizeDonationAmountNok ? ms._normalizeDonationAmountNok(x) : (Number(x.amountNok) || Number(x.amount) || 0);
                if (!d) return;
                ds.push(d);
                // Siste 12 måneder til kurven
                var mAgo = (y - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
                if (mAgo >= 0 && mAgo < 12) months[11 - mAgo] += a;
                if (d.getFullYear() === y) { cur += a; count++; }
                else if (d.getFullYear() === y - 1 && (d.getMonth() < now.getMonth() || (d.getMonth() === now.getMonth() && d.getDate() <= now.getDate()))) prev += a;
            });
            return Promise.resolve([{ key: 'mygifts', icon: 'volunteer_activism', title: 'Mine gaver i ' + y, sub: count + (count === 1 ? ' gave' : ' gaver') + ' i år', value: kr(cur), series: months, cur: cur, prev: prev, label: 'samme tid i fjor' }, yearCard(ds, null, { key: 'mygifts-n', icon: 'favorite', title: 'Antall gaver i', sub: 'Per måned siste 12 måneder' })]);
        }
    };

    /* ---------- Hvor kortene står ---------- */
    var PLACES = [
        { src: 'todo', find: function () { var r = document.querySelector('#todo-app-root .dxt-trend-slot'); return r && document.getElementById('todo-section') && document.getElementById('todo-section').classList.contains('active') ? { parent: r, before: r.firstChild } : null; } },
        { src: 'gifts', find: function () { var p = document.getElementById('cause-tab-content-dashboard'); return p && p.offsetParent ? { parent: p, before: p.firstElementChild } : null; } },
        { src: 'courses', find: function () { var p = document.getElementById('courses-tab-view'); return p && p.offsetParent ? { parent: p, before: p.firstElementChild } : null; } },
        { src: 'contacts', find: function () { var g = document.querySelector('.crm-content .contacts-grid'); return g && g.offsetParent ? { parent: g.parentElement, before: g } : null; } },
        { src: 'newsletter', find: function () { var g = document.querySelector('#newsletter-dashboard-layout .studio-creation-grid'); return g && g.offsetParent ? { parent: g.parentElement, before: g } : null; } },
        { src: 'mygifts', find: function () { var g = document.querySelector('.giving-stats'); return g && g.offsetParent && document.body.classList.contains('minside-body') ? { parent: g.parentElement, before: g.nextElementSibling } : null; } }
    ];

    var cache = {}, pending = {};
    function load(src) {
        var c = cache[src];
        if (c && Date.now() - c.at < 300000) return Promise.resolve(c.cards);
        if (pending[src]) return pending[src];
        pending[src] = SOURCES[src]().then(function (cards) {
            pending[src] = null;
            if (cards) cache[src] = { at: Date.now(), cards: cards };
            return cards;
        }, function () { pending[src] = null; return null; });
        return pending[src];
    }

    function place() {
        PLACES.forEach(function (p) {
            var spot = p.find();
            if (!spot || !spot.parent) return;
            if (spot.parent.querySelector(':scope > .dx-trend-row[data-src="' + p.src + '"]')) return;
            if (spot.parent.getAttribute('data-trend-wait') === p.src) return;
            spot.parent.setAttribute('data-trend-wait', p.src);
            load(p.src).then(function (cards) {
                spot.parent.removeAttribute('data-trend-wait');
                if (!cards || !cards.length) return;
                var again = p.find();
                if (!again || again.parent.querySelector(':scope > .dx-trend-row[data-src="' + p.src + '"]')) return;
                var row = document.createElement('div');
                row.className = 'dx-trend-row';
                row.setAttribute('data-src', p.src);
                row.innerHTML = cards.map(card).join('');
                again.parent.insertBefore(row, again.before && again.before.parentElement === again.parent ? again.before : again.parent.firstChild);
            });
        });
    }

    var queued = false;
    function schedule() { if (queued) return; queued = true; setTimeout(function () { queued = false; try { place(); } catch (e) { /* kun visning */ } }, 250); }
    function start() {
        if (!document.body) return setTimeout(start, 100);
        new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        window.addEventListener('hashchange', schedule);
        schedule();
    }
    start();
})();
