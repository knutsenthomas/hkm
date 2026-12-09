import React, { useState, useEffect, useMemo } from 'react';

/**
 * TodoApp Component - HKM Studio Task Manager
 * Aligned 100% with the HKM Dashboard Overview design tokens and card rules:
 * - Section Header (Icon box: #fff7ed background, #d17d39 icon, #ffedd5 border)
 * - Title (#1e293b font-weight 800) & Subtitle (#64748b font-weight 500)
 * - Warm Accent Banner (#fff7ed background, #ffedd5 border, 14px radius)
 * - Row Cards (recent-signup-item style: 1.5px solid #f1f5f9, 14px radius, 12px 16px padding)
 * - Avatar Circles (linear-gradient #fff7ed to #ffedd5, #d17d39 text, #ffedd5 border)
 * - Status Pills (#dcfce7 / #15803d for completed, #fff7ed / #c26d28 for active)
 */
export default function TodoApp() {
    const [tasks, setTasks] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // 'all', 'active', 'completed'

    // Form inputs
    const [taskTitle, setTaskTitle] = useState('');
    const [taskPriority, setTaskPriority] = useState('medium');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [prioFilter, setPrioFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [scope, setScope] = useState('all');
    const [sort, setSort] = useState('new');
    const [page, setPage] = useState(0);
    const [menuFor, setMenuFor] = useState(null);

    useEffect(() => {
        if (!menuFor) return undefined;
        const onDoc = (e) => { if (!e.target.closest || !e.target.closest('.dxt-more-wrap')) setMenuFor(null); };
        document.addEventListener('click', onDoc);
        return () => document.removeEventListener('click', onDoc);
    }, [menuFor]);

    useEffect(() => {
        const checkAuth = async () => {
            if (typeof firebase === 'undefined' || typeof firebase.auth !== 'function' || firebase.apps.length === 0) {
                setTimeout(checkAuth, 100);
                return;
            }

            firebase.auth().onAuthStateChanged(async (user) => {
                if (user) {
                    setCurrentUser(user);
                    const db = firebase.firestore();

                    // Realtime tasks listener from Firestore
                    const unsubscribe = db.collection('tasks').onSnapshot(snapshot => {
                        const taskList = [];
                        snapshot.forEach(doc => {
                            taskList.push({ id: doc.id, ...doc.data() });
                        });
                        // Sort by createdAt descending
                        taskList.sort((a, b) => {
                            const ta = a.createdAt?.toDate ? a.createdAt.toDate() : (a.created_at?.toDate ? a.created_at.toDate() : new Date(0));
                            const tb = b.createdAt?.toDate ? b.createdAt.toDate() : (b.created_at?.toDate ? b.created_at.toDate() : new Date(0));
                            return tb - ta;
                        });
                        setTasks(taskList);
                        setLoading(false);
                    }, error => {
                        console.error("[TodoApp] Firestore tasks error:", error);
                        setLoading(false);
                    });

                    return () => unsubscribe();
                } else {
                    setCurrentUser(null);
                    setLoading(false);
                }
            });
        };

        checkAuth();
    }, []);

    // Filter calculations
    const isCompleted = (t) => t.completed === true || t.status === 'fullført';

    const activeTasks = useMemo(() => tasks.filter(t => !isCompleted(t)), [tasks]);
    const completedTasks = useMemo(() => tasks.filter(t => isCompleted(t)), [tasks]);
    const totalCount = tasks.length;
    const completedCount = completedTasks.length;
    const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const filteredTasks = useMemo(() => {
        let list = tasks;
        if (filter === 'active') list = activeTasks;
        if (filter === 'completed') list = completedTasks;
        if (prioFilter !== 'all') list = list.filter(t => (t.priority || 'medium') === prioFilter);
        const q = search.trim().toLowerCase();
        if (q) list = list.filter(t => String(t.title || '').toLowerCase().includes(q));
        return list;
    }, [tasks, filter, activeTasks, completedTasks, prioFilter, search]);

    // Actions
    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!taskTitle.trim() || !currentUser || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const db = firebase.firestore();
            await db.collection('tasks').add({
                title: taskTitle.trim(),
                priority: taskPriority || 'medium',
                completed: false,
                status: 'ikke_startet',
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                created_at: firebase.firestore.FieldValue.serverTimestamp(),
                userId: currentUser.uid,
                createdBy: currentUser.displayName || currentUser.email || 'Admin'
            });
            setTaskTitle('');
            setTaskPriority('medium');
        } catch (err) {
            console.error('[TodoApp] Error adding task:', err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleToggleComplete = async (task) => {
        try {
            const comp = isCompleted(task);
            const nextState = !comp;
            const db = firebase.firestore();
            await db.collection('tasks').doc(task.id).update({
                completed: nextState,
                status: nextState ? 'fullført' : 'ikke_startet',
                completedAt: nextState ? firebase.firestore.FieldValue.serverTimestamp() : null,
                completed_at: nextState ? firebase.firestore.FieldValue.serverTimestamp() : null
            });
        } catch (err) {
            console.error('[TodoApp] Toggle complete error:', err);
        }
    };

    const handleDeleteTask = async (taskId) => {
        try {
            const db = firebase.firestore();
            await db.collection('tasks').doc(taskId).delete();
        } catch (err) {
            console.error('[TodoApp] Delete task error:', err);
        }
    };

    const getTimeAgo = (task) => {
        const ts = task.createdAt || task.created_at;
        if (!ts) return '';
        const date = ts.toDate ? ts.toDate() : new Date(ts);
        if (isNaN(date.getTime())) return '';
        const seconds = Math.floor((new Date() - date) / 1000);
        if (seconds < 60) return 'nettopp';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m siden`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}t siden`;
        const days = Math.floor(hours / 24);
        return `${days}d siden`;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <div className="loader w-10 h-10 border-4 border-[#d17d39] border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!currentUser) {
        return (
            <div className="bento-card" style={{ padding: '32px', textAlign: 'center', maxWidth: '400px', margin: '40px auto', borderRadius: '20px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '40px', color: '#94a3b8', marginBottom: '16px' }}>lock</span>
                <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>Vennligst logg inn for å få tilgang til huskelisten.</p>
            </div>
        );
    }

    // Bygget etter Duralux-malens oppgave-app (apps-tasks): meny til venstre med «Legg til»,
    // verktøylinje øverst og oppgaver gruppert i kort etter dato.
    const PRIO = {
        high: { label: 'Høy', tone: 'danger' },
        medium: { label: 'Medium', tone: 'warning' },
        low: { label: 'Lav', tone: 'muted' }
    };
    const prioCount = (k) => tasks.filter(t => (t.priority || 'medium') === k).length;
    const navItem = (active, onClick, icon, label, count, dot) => (
        <button type="button" className={`dxt-link${active ? ' is-active' : ''}`} onClick={onClick} aria-pressed={active}>
            {dot ? <span className={`dxt-dot is-${dot}`} aria-hidden="true"></span> : <span className="material-symbols-outlined" aria-hidden="true">{icon}</span>}
            <span className="dxt-link-text">{label}</span>
            <span className="dxt-count">{count}</span>
        </button>
    );
    const taskDate = (t) => {
        const ts = t.createdAt || t.created_at;
        const d = ts ? (ts.toDate ? ts.toDate() : new Date(ts)) : null;
        return d && !isNaN(d.getTime()) ? d : null;
    };
    const initialsOf = (n) => {
        const parts = String(n || '').replace(/@.*/, '').trim().split(/[\s._-]+/).filter(Boolean);
        if (!parts.length) return 'HK';
        return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2)).toUpperCase();
    };
    const PRIO_RANK = { high: 0, medium: 1, low: 2 };
    const scoped = scope === 'mine' && currentUser ? filteredTasks.filter(t => t.userId === currentUser.uid) : filteredTasks;
    const sorted = [...scoped].sort((x, y) => {
        if (sort === 'prio') return (PRIO_RANK[x.priority || 'medium'] - PRIO_RANK[y.priority || 'medium']) || ((taskDate(y) || 0) - (taskDate(x) || 0));
        const dx = taskDate(x) || new Date(0);
        const dy = taskDate(y) || new Date(0);
        return sort === 'old' ? dx - dy : dy - dx;
    });
    const PAGE = 12;
    const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
    const curPage = Math.min(page, pages - 1);
    const pageItems = sorted.slice(curPage * PAGE, curPage * PAGE + PAGE);
    const startOfDay = (d) => { const c = new Date(d); c.setHours(0, 0, 0, 0); return c; };
    const today = startOfDay(new Date());
    const groupOf = (t) => {
        if (sort === 'prio') return `Prioritet: ${(PRIO[t.priority] || PRIO.medium).label}`;
        const d = taskDate(t);
        if (!d) return 'Uten dato';
        const diff = Math.round((today - startOfDay(d)) / 86400000);
        if (diff <= 0) return 'I dag';
        if (diff === 1) return 'I går';
        if (diff < 7) return 'Denne uken';
        if (diff < 31) return 'Denne måneden';
        return 'Eldre';
    };
    const groups = [];
    pageItems.forEach(t => {
        const g = groupOf(t);
        const last = groups[groups.length - 1];
        if (last && last.title === g) last.items.push(t); else groups.push({ title: g, items: [t] });
    });
    const fmtDate = (d) => d ? d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

    return (
        <div className="hkm-tasks-container dxt">
            <aside className="dxt-side" aria-label="Filtre">
                <div className="dxt-side-head"><h2>Huskeliste</h2></div>
                <div className="dxt-side-add">
                    <button type="button" className="dxt-add-btn" onClick={() => { setShowAdd(true); setTimeout(() => document.getElementById('dxt-new-title')?.focus(), 30); }}>
                        <span className="material-symbols-outlined" aria-hidden="true">add</span> Legg til oppgave
                    </button>
                </div>
                <nav className="dxt-nav">
                    {navItem(filter === 'all', () => { setFilter('all'); setPage(0); }, 'format_list_bulleted', 'Alle', totalCount)}
                    {navItem(filter === 'active', () => { setFilter('active'); setPage(0); }, 'schedule', 'Aktive', activeTasks.length)}
                    {navItem(filter === 'completed', () => { setFilter('completed'); setPage(0); }, 'task_alt', 'Fullførte', completedTasks.length)}
                </nav>
                <div className="dxt-caption">Prioritet</div>
                <nav className="dxt-nav">
                    {navItem(prioFilter === 'all', () => { setPrioFilter('all'); setPage(0); }, null, 'Alle', totalCount, 'neutral')}
                    {navItem(prioFilter === 'low', () => { setPrioFilter('low'); setPage(0); }, null, 'Lav', prioCount('low'), 'muted')}
                    {navItem(prioFilter === 'medium', () => { setPrioFilter('medium'); setPage(0); }, null, 'Medium', prioCount('medium'), 'warning')}
                    {navItem(prioFilter === 'high', () => { setPrioFilter('high'); setPage(0); }, null, 'Høy', prioCount('high'), 'danger')}
                </nav>
                <div className="dxt-caption">Oversikt</div>
                <div className="dxt-progress">
                    <div className="dxt-progress-row"><span>{completedCount} av {totalCount} fullført</span><strong>{progressPct} %</strong></div>
                    <div className="dxt-progress-track"><div className="dxt-progress-bar" style={{ width: `${progressPct}%` }}></div></div>
                </div>
            </aside>

            <section className="dxt-main">
                <div className="dxt-bar">
                    <label className="dxt-scope">
                        <span className="material-symbols-outlined" aria-hidden="true">task_alt</span>
                        <select value={scope} onChange={e => { setScope(e.target.value); setPage(0); }} aria-label="Hvilke oppgaver">
                            <option value="all">Alle oppgaver</option>
                            <option value="mine">Mine oppgaver</option>
                        </select>
                    </label>
                    <span className="dxt-spacer"></span>
                    {showSearch ? (
                        <input className="dxt-search" type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Søk i oppgaver" aria-label="Søk i oppgaver" autoFocus />
                    ) : null}
                    <button type="button" className={`dxt-round${showSearch ? ' is-on' : ''}`} onClick={() => { if (showSearch) setSearch(''); setShowSearch(!showSearch); }} title="Søk" aria-label="Søk"><span className="material-symbols-outlined">search</span></button>
                    <button type="button" className="dxt-round" onClick={() => setPage(Math.max(0, curPage - 1))} disabled={curPage === 0} title="Forrige side" aria-label="Forrige side"><span className="material-symbols-outlined">chevron_left</span></button>
                    <button type="button" className="dxt-round" onClick={() => setPage(Math.min(pages - 1, curPage + 1))} disabled={curPage >= pages - 1} title="Neste side" aria-label="Neste side"><span className="material-symbols-outlined">chevron_right</span></button>
                    <label className="dxt-sort">
                        <select value={sort} onChange={e => { setSort(e.target.value); setPage(0); }} aria-label="Sorter">
                            <option value="new">Nyeste</option>
                            <option value="old">Eldste</option>
                            <option value="prio">Prioritet</option>
                        </select>
                    </label>
                </div>

                <div className="dxt-body">
                    <div className="dxt-trend-slot"></div>
                    {showAdd ? (
                        <form onSubmit={(e) => { handleAddTask(e); }} className="dxt-card dxt-add">
                            <div className="dxt-card-head"><h3>Ny oppgave</h3><button type="button" className="dxt-round" onClick={() => setShowAdd(false)} title="Lukk" aria-label="Lukk"><span className="material-symbols-outlined">close</span></button></div>
                            <div className="dxt-add-row">
                                <input id="dxt-new-title" type="text" placeholder="Hva skal gjøres?" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required aria-label="Ny oppgave" />
                                <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} aria-label="Prioritet">
                                    <option value="low">Lav prioritet</option>
                                    <option value="medium">Medium prioritet</option>
                                    <option value="high">Høy prioritet</option>
                                </select>
                                <button type="submit" disabled={isSubmitting} className="dxt-btn-primary">Legg til</button>
                            </div>
                        </form>
                    ) : null}

                    {groups.length === 0 ? (
                        <div className="dxt-card dxt-empty">
                            <span className="material-symbols-outlined" aria-hidden="true">task_alt</span>
                            <p>Ingen oppgaver her.</p>
                            <span>Trykk «Legg til oppgave» for å lage en ny.</span>
                        </div>
                    ) : groups.map(g => (
                        <div className="dxt-card" key={g.title}>
                            <div className="dxt-card-head"><h3>{g.title}</h3></div>
                            <ul className="dxt-list hkm-tasks-list">
                                {g.items.map(task => {
                                    const prio = PRIO[task.priority] || PRIO.medium;
                                    const comp = isCompleted(task);
                                    const timeStr = getTimeAgo(task);
                                    const who = task.createdBy || '';
                                    return (
                                        <li key={task.id} className={`dxt-item${comp ? ' is-done' : ''}`}>
                                            <label className="dxt-check">
                                                <input type="checkbox" checked={comp} onChange={() => handleToggleComplete(task)} aria-label={comp ? 'Marker som aktiv' : 'Marker som fullført'} />
                                            </label>
                                            <div className="dxt-item-text">
                                                <div className="dxt-item-title"><span>{task.title}</span><span className={`dxt-prio is-${prio.tone}`}>{prio.label}</span></div>
                                                <div className="dxt-item-sub">{comp ? 'Fullført' : 'Aktiv'} · opprettet {timeStr || 'nylig'}</div>
                                            </div>
                                            <span className={`dxt-tag${comp ? ' is-done' : ''}`}>{comp ? 'Fullført' : 'Aktiv'}</span>
                                            <span className="dxt-date">{fmtDate(taskDate(task))}</span>
                                            <span className="dxt-av" title={who}>{initialsOf(who)}</span>
                                            <div className="dxt-more-wrap">
                                                <button type="button" className="dxt-more" onClick={() => setMenuFor(menuFor === task.id ? null : task.id)} title="Flere valg" aria-label="Flere valg" aria-expanded={menuFor === task.id}><span className="material-symbols-outlined">more_vert</span></button>
                                                {menuFor === task.id ? (
                                                    <div className="dxt-menu" role="menu">
                                                        <button type="button" role="menuitem" onClick={() => { setMenuFor(null); handleToggleComplete(task); }}><span className="material-symbols-outlined">{comp ? 'undo' : 'task_alt'}</span>{comp ? 'Marker som aktiv' : 'Marker som fullført'}</button>
                                                        <button type="button" role="menuitem" className="is-danger delete-task-btn" onClick={() => { setMenuFor(null); handleDeleteTask(task.id); }}><span className="material-symbols-outlined">delete</span>Slett</button>
                                                    </div>
                                                ) : null}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
