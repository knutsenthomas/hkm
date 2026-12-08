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

    // Bygget etter Duralux-malens oppgave-app (apps-tasks): filtermeny til venstre,
    // innholdsfelt til høyre med søk og hurtigskjema øverst og én rad per oppgave.
    const PRIO = {
        high: { label: 'Høy', tone: 'danger' },
        medium: { label: 'Medium', tone: 'warning' },
        low: { label: 'Lav', tone: 'muted' }
    };
    const prioCount = (k) => tasks.filter(t => (t.priority || 'medium') === k).length;
    const navItem = (active, onClick, icon, label, count, dot) => (
        <button type="button" className={`dx-app-link${active ? ' is-active' : ''}`} onClick={onClick} aria-pressed={active}>
            {dot ? <span className={`dx-dot is-${dot}`} aria-hidden="true"></span> : <span className="material-symbols-outlined" aria-hidden="true">{icon}</span>}
            <span className="dx-app-link-text">{label}</span>
            <span className="dx-app-count">{count}</span>
        </button>
    );

    return (
        <div className="hkm-tasks-container dx-app dx-tasks">
            <aside className="dx-app-side" aria-label="Filtre">
                <div className="dx-app-side-head"><h4>Huskeliste</h4></div>
                <div className="dx-app-side-body">
                    <div className="dx-app-progress">
                        <div className="dx-stat-foot-row"><span className="dx-stat-foot-label">{completedCount} av {totalCount} fullført</span><span className="dx-stat-pct">{progressPct} %</span></div>
                        <div className="dx-progress"><div className="dx-progress-bar is-success" style={{ width: `${progressPct}%` }}></div></div>
                    </div>
                    <nav className="dx-app-nav">
                        {navItem(filter === 'all', () => setFilter('all'), 'list', 'Alle', totalCount)}
                        {navItem(filter === 'active', () => setFilter('active'), 'schedule', 'Aktive', activeTasks.length)}
                        {navItem(filter === 'completed', () => setFilter('completed'), 'check_circle', 'Fullførte', completedTasks.length)}
                    </nav>
                    <div className="dx-app-caption">Prioritet</div>
                    <nav className="dx-app-nav">
                        {navItem(prioFilter === 'all', () => setPrioFilter('all'), null, 'Alle prioriteter', totalCount, 'neutral')}
                        {navItem(prioFilter === 'high', () => setPrioFilter('high'), null, 'Høy', prioCount('high'), 'danger')}
                        {navItem(prioFilter === 'medium', () => setPrioFilter('medium'), null, 'Medium', prioCount('medium'), 'warning')}
                        {navItem(prioFilter === 'low', () => setPrioFilter('low'), null, 'Lav', prioCount('low'), 'muted')}
                    </nav>
                </div>
            </aside>

            <section className="dx-app-main">
                <div className="dx-app-head">
                    <label className="pg-coll-search dx-app-search">
                        <span className="material-symbols-outlined" aria-hidden="true">search</span>
                        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Søk i oppgaver" aria-label="Søk i oppgaver" autoComplete="off" />
                    </label>
                </div>

                <form onSubmit={handleAddTask} className="dx-app-add">
                    <input type="text" placeholder="Legg til et nytt gjøremål …" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required aria-label="Nytt gjøremål" />
                    <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="todo-quick-select" aria-label="Prioritet">
                        <option value="medium">Medium prioritet</option>
                        <option value="high">Høy prioritet</option>
                        <option value="low">Lav prioritet</option>
                    </select>
                    <button type="submit" disabled={isSubmitting} className="btn btn-primary">
                        <span className="material-symbols-outlined" aria-hidden="true">add</span> Legg til
                    </button>
                </form>

                <ul className="dx-app-list hkm-tasks-list">
                    {filteredTasks.length === 0 ? (
                        <li className="dx-app-empty">
                            <span className="material-symbols-outlined" aria-hidden="true">task_alt</span>
                            <p>Ingen oppgaver her.</p>
                            <span>Legg til et gjøremål i feltet over.</span>
                        </li>
                    ) : filteredTasks.map(task => {
                        const prio = PRIO[task.priority] || PRIO.medium;
                        const comp = isCompleted(task);
                        const timeStr = getTimeAgo(task);
                        return (
                            <li key={task.id} className={`dx-app-item${comp ? ' is-done' : ''}`}>
                                <label className="dx-check">
                                    <input type="checkbox" checked={comp} onChange={() => handleToggleComplete(task)} aria-label={comp ? 'Marker som aktiv' : 'Marker som fullført'} />
                                    <span aria-hidden="true"></span>
                                </label>
                                <div className="dx-app-item-text">
                                    <div className="dx-app-item-title">{task.title}</div>
                                    <div className="dx-app-item-sub">Opprettet {timeStr || 'nylig'}{task.createdBy ? ` · ${task.createdBy}` : ''}</div>
                                </div>
                                <span className={`cms-pill pg-pill pg-pill--${prio.tone}`}>{prio.label}</span>
                                <span className={`cms-pill pg-pill pg-pill--${comp ? 'success' : 'info'}`}>{comp ? 'Fullført' : 'Aktiv'}</span>
                                <button type="button" onClick={() => handleDeleteTask(task.id)} className="dx-icon-btn pg-row-delete delete-task-btn" title="Slett oppgave" aria-label="Slett oppgave">
                                    <span className="material-symbols-outlined" aria-hidden="true">delete</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </section>
        </div>
    );
}
