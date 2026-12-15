/**
 * HKM CRM Unified Inbox Logic
 * Consolidates contact form messages and visitor chats into a single Wix-style interface.
 */

class MessagesManager {
    constructor() {
        this.messages = []; // From contactMessages
        this.visitorChats = []; // From visitorChats
        this.unifiedThreads = [];
        this.activeFilter = 'all';
        this.activeThreadId = null;
        this.activeThreadType = null; // 'chat' or 'email'
        this.activeVisitorChatUnsub = null;
        this.isSendingReply = false;
        this.replyAttachments = [];
        this.currentAdminEmail = '';
        this.selectedThreads = new Set();
        this.pushNotifications = [];
        this.adminBellUnsubs = [];
        this.unreadUserNotifications = 0;
        this.unreadInboxMessages = 0;
        this.init();
    }

    async init() {
        console.log("Unified Inbox Manager Initializing...");
        this.setupEventListeners();

        // Wait for Firebase
        const waitForFirebase = setInterval(() => {
            if (window.firebaseService && window.firebaseService.isInitialized) {
                clearInterval(waitForFirebase);
                this.startAuthListener();
            }
        }, 100);
    }

    startAuthListener() {
        window.firebaseService.onAuthChange((user) => {
            if (user) {
                this.currentAdminEmail = user.email || '';
                this.startAdminBellListeners(user.uid);
                this.loadUnifiedInbox();
            } else {
                this.stopAdminBellListeners();
                window.location.href = '/admin/login.html';
            }
        });
    }

    setupEventListeners() {
        // Search
        const searchInput = document.getElementById('inbox-search');
        if (searchInput) {
            searchInput.oninput = (e) => this.handleSearch(e.target.value);
        }

        // Bulk Actions
        const selectAll = document.getElementById('select-all-threads');
        if (selectAll) {
            selectAll.onchange = (e) => this.toggleAllThreads(e.target.checked);
        }
        // Push Notification Listeners
        const btnNewPush = document.getElementById('btn-new-push');
        if (btnNewPush) {
            btnNewPush.onclick = () => {
                const folderPush = document.querySelector('.folder-item[data-filter="push"]');
                if (folderPush) folderPush.click();
            };
        }

        const pushTarget = document.getElementById('inbox-push-target');
        if (pushTarget) {
            pushTarget.onchange = (e) => {
                const selection = document.getElementById('inbox-push-user-selection');
                if (e.target.value === 'selected') {
                    this.renderUserSelection('inbox-push-user-selection');
                    selection.style.display = 'block';
                } else {
                    selection.style.display = 'none';
                }
            };
        }

        const pushForm = document.getElementById('inbox-push-form');
        if (pushForm) {
            pushForm.onsubmit = (e) => this.handlePushSubmit(e);
            
            // Real-time Preview Listeners
            const titleInput = document.getElementById('inbox-push-title');
            const bodyInput = document.getElementById('inbox-push-body');
            const previewTitle = document.getElementById('preview-push-title');
            const previewBody = document.getElementById('preview-push-body');

            if (titleInput && previewTitle) {
                titleInput.addEventListener('input', (e) => {
                    previewTitle.textContent = e.target.value || 'Tittel på varsel';
                });
            }
            if (bodyInput && previewBody) {
                bodyInput.addEventListener('input', (e) => {
                    previewBody.textContent = e.target.value || 'Meldingen din vil vises her...';
                });
            }
        }

        const bulkDeleteBtn = document.getElementById('bulk-delete-btn');
        if (bulkDeleteBtn) {
            bulkDeleteBtn.onclick = () => this.deleteSelectedThreads();
        }

        const bell = document.getElementById('messages-bell');
        if (bell) {
            bell.onclick = () => {
                const unreadFolder = document.querySelector('.folder-item[data-filter="unread"]');
                if (unreadFolder) unreadFolder.click();
                
                const hasUnreadEmail = (this.messages || []).some(m => m.status !== 'lest');
                if (!hasUnreadEmail) {
                    this.markAllAsRead();
                }
            };
        }

        // Folders
        const folders = document.querySelectorAll('.folder-item');
        const unifiedContainer = document.getElementById('unified-inbox');
        folders.forEach(folder => {
            folder.addEventListener('click', () => {
                folders.forEach(f => f.classList.remove('active'));
                folder.classList.add('active');
                this.activeFilter = folder.dataset.filter;
                this._dxSyncMenu();
                this.mailPage = 0;
                this.selectedThreads.clear();
                if (unifiedContainer) unifiedContainer.classList.remove('dxm-reading');
                if (this._dxDesk && this._dxDesk.matches) {
                    const enteringChat = this.activeFilter === 'chat';
                    if ((enteringChat && this.activeThreadType !== 'chat') || (!enteringChat && this.activeThreadType === 'chat')) {
                        this.activeThreadId = null;
                        this.activeThreadType = null;
                        const v = document.getElementById('inbox-thread-view');
                        if (v && this._emptyViewHtml) v.innerHTML = this._emptyViewHtml;
                    }
                }
                
                if (unifiedContainer) unifiedContainer.classList.remove('mobile-menu-open');
                document.body.classList.remove('mobile-menu-open');
                if (this.activeFilter === 'push') {
                    unifiedContainer.classList.add('push-active');
                    if (this._dxDesk && this._dxDesk.matches) { unifiedContainer.classList.remove('dx-mode-chat'); unifiedContainer.classList.add('dx-mode-mail'); }
                    this.initPushDashboard();
                } else {
                    unifiedContainer.classList.remove('push-active');
                    this.renderThreadList();
                }
            });
        });

        this._setupDuraluxInbox();
        this._setupInboxMenuLinks();

        // Thread List Delegation
        const listEl = document.getElementById('inbox-threads-list');
        if (listEl) {
            listEl.addEventListener('click', (e) => {
                const moreBtn = e.target.closest('[data-more]');
                if (moreBtn) {
                    e.stopPropagation();
                    const row = moreBtn.closest('.thread-item');
                    if (row) this._dxRowMenu(moreBtn, row.dataset.id, row.dataset.type);
                    return;
                }
                const threadItem = e.target.closest('.thread-item');
                if (threadItem) {
                    const id = threadItem.dataset.id;
                    const type = threadItem.dataset.type;
                    this.selectThread(id, type);
                }
            });
        }
    }

    async loadUnifiedInbox() {
        const listEl = document.getElementById('inbox-threads-list');
        if (!listEl) return;

        try {
            // Fetch Contact Messages (up to 100)
            const messagesSnapshot = await window.firebaseService.db
                .collection('contactMessages')
                .orderBy('createdAt', 'desc')
                .limit(100)
                .get();
            
            this.messages = messagesSnapshot.docs.map(doc => ({
                id: doc.id,
                type: 'email',
                ...doc.data()
            }));

            // Fetch any unread contact messages explicitly if not included in top 100
            try {
                const unreadSnap = await window.firebaseService.db
                    .collection('contactMessages')
                    .where('status', '==', 'ny')
                    .get();
                
                unreadSnap.docs.forEach(doc => {
                    if (!this.messages.some(m => m.id === doc.id)) {
                        this.messages.push({
                            id: doc.id,
                            type: 'email',
                            ...doc.data()
                        });
                    }
                });
            } catch (e) {
                console.warn('Optional unread query notice:', e);
            }

            // Fetch Visitor Chats (up to 100), and keep them live so new chats show up at once
            const chatsSnapshot = await window.firebaseService.db
                .collection('visitorChats')
                .orderBy('updatedAt', 'desc')
                .limit(100)
                .get();

            this.visitorChats = await this._hydrateChats(chatsSnapshot.docs);
            this._watchVisitorChats();
            this._startChatPresence();

            // Fetch Push Notifications (Campaign logs)
            const pushSnapshot = await window.firebaseService.db
                .collection('push_log')
                .orderBy('sentAt', 'desc')
                .limit(50)
                .get();

            this.pushNotifications = pushSnapshot.docs.map(doc => ({
                id: doc.id,
                type: 'push',
                ...doc.data(),
                createdAt: doc.data().sentAt // Normalize timestamp
            }));

            this.buildUnifiedThreads();
            this.renderThreadList();
            this.updateBadges();

        } catch (error) {
            console.error("Error loading unified inbox:", error);
            listEl.innerHTML = '<p class="inbox-empty" style="color:red; padding: 20px;">Kunne ikke laste innboks.</p>';
        }
    }

    // Nettsidechatten skriver ikke lastMessage selv (reglene tillater det ikke), så vi henter
    // siste melding for samtaler som mangler den.
    async _hydrateChats(docs) {
        const chats = docs.map(doc => ({ id: doc.id, type: 'chat', ...doc.data() }));
        await Promise.all(chats.map(async (chat) => {
            const visitorAt = chat.lastVisitorMessageAt?.toMillis?.() || 0;
            const agentAt = chat.lastAgentMessageAt?.toMillis?.() || 0;
            const knownAt = chat.lastMessage?.at?.toMillis?.() || 0;
            if (chat.lastMessage && knownAt >= Math.max(visitorAt, agentAt)) return;
            try {
                const snap = await window.firebaseService.db.collection('visitorChats').doc(chat.id)
                    .collection('messages').orderBy('createdAt', 'desc').limit(1).get();
                const last = snap.docs[0]?.data();
                if (last) chat.lastMessage = { sender: last.sender, text: last.text || '', at: last.createdAt || null };
            } catch (e) { /* ikke kritisk */ }
        }));
        return chats;
    }

    _chatUnread(chat) {
        if (!chat || !chat.lastMessage || chat.lastMessage.sender !== 'visitor') return false;
        const readAt = chat.agentLastReadAt?.toMillis?.() || 0;
        const visitorAt = chat.lastVisitorMessageAt?.toMillis?.() || chat.lastMessage.at?.toMillis?.() || 0;
        return !readAt || readAt < visitorAt;
    }

    _watchVisitorChats() {
        if (this._chatsUnsub) return;
        let first = true;
        this._chatsUnsub = window.firebaseService.db
            .collection('visitorChats')
            .orderBy('updatedAt', 'desc')
            .limit(100)
            .onSnapshot(async (snap) => {
                if (first) { first = false; return; }
                this.visitorChats = await this._hydrateChats(snap.docs);
                this.buildUnifiedThreads();
                const listEl = document.getElementById('inbox-threads-list');
                const scroll = listEl ? listEl.scrollTop : 0;
                this.renderThreadList();
                if (listEl) listEl.scrollTop = scroll;
                this.updateBadges();
                if (this.activeThreadType === 'chat') this._renderChatPresence();
            }, (error) => console.warn('Live chat list error:', error));
    }

    stopAdminBellListeners() {
        this.adminBellUnsubs.forEach((unsubscribe) => {
            if (typeof unsubscribe === 'function') unsubscribe();
        });
        this.adminBellUnsubs = [];
        this.unreadUserNotifications = 0;
        this.unreadInboxMessages = 0;
        this.updateAdminBell();
    }

    startAdminBellListeners(uid) {
        this.stopAdminBellListeners();
        if (!uid || !window.firebaseService?.db) return;

        const messageUnsub = window.firebaseService.db
            .collection('contactMessages')
            .where('status', '==', 'ny')
            .onSnapshot((snapshot) => {
                this.unreadInboxMessages = snapshot.size;
                this.updateAdminBell();
            }, (error) => {
                console.error('Could not listen for unread messages:', error);
            });

        const notificationUnsub = window.firebaseService.db
            .collection('user_notifications')
            .where('userId', '==', uid)
            .where('read', '==', false)
            .onSnapshot((snapshot) => {
                this.unreadUserNotifications = snapshot.size;
                this.updateAdminBell();
            }, (error) => {
                console.error('Could not listen for admin notifications:', error);
            });

        this.adminBellUnsubs = [messageUnsub, notificationUnsub];
    }

    updateAdminBell() {
        const count = this.unreadInboxMessages + this.unreadUserNotifications;
        const bell = document.getElementById('messages-bell');
        const icon = document.getElementById('notification-icon');
        const dot = document.getElementById('notification-dot');
        const badge = document.getElementById('messages-badge');
        const displayCount = count > 99 ? '99+' : String(count);

        if (bell) {
            bell.classList.toggle('has-unread', count > 0);
            bell.setAttribute('aria-label', count > 0 ? `${displayCount} uleste varsler` : 'Ingen uleste varsler');
            bell.title = count > 0 ? `${displayCount} uleste varsler` : 'Ingen uleste varsler';
        }
        if (icon) icon.classList.toggle('has-unread', count > 0);
        if (dot) {
            dot.style.display = count > 0 ? 'flex' : 'none';
            dot.textContent = count > 0 ? displayCount : '';
        }
        if (badge) {
            badge.style.display = count > 0 ? 'flex' : 'none';
            badge.textContent = displayCount;
        }
    }

    buildUnifiedThreads() {
        // Filter out empty 0-message chat attempts to keep inbox clean & readable like Gmail
        const activeChats = (this.visitorChats || []).filter(c => {
            if (!c.lastMessage) return false;
            if (c.lastMessage.text === 'Ingen meldinger enda') return false;
            return true;
        });

        // Merge and sort by most recent activity
        const combined = [...this.messages, ...activeChats, ...this.pushNotifications];
        
        combined.sort((a, b) => {
            const timeA = (a.updatedAt || a.createdAt)?.toDate?.() || new Date(a.updatedAt || a.createdAt || 0);
            const timeB = (b.updatedAt || b.createdAt)?.toDate?.() || new Date(b.updatedAt || b.createdAt || 0);
            return timeB - timeA;
        });

        this.unifiedThreads = combined;
    }

    renderThreadList(threads = this.unifiedThreads) {
        const listEl = document.getElementById('inbox-threads-list');
        if (!listEl) return;
        this._lastThreads = threads;
        const desk = !!(this._dxDesk && this._dxDesk.matches);
        const container = document.getElementById('unified-inbox');
        const chatMode = this.activeFilter === 'chat';
        if (container) {
            container.classList.toggle('dx-mode-chat', desk && chatMode);
            container.classList.toggle('dx-mode-mail', desk && !chatMode);
        }

        let filtered = threads;
        if (this.activeFilter === 'unread') {
            filtered = threads.filter(t => t.status !== 'lest' && t.type === 'email'); // Simple unread for email
            // For chat, we could check if last message is from visitor
            const unreadChats = threads.filter(t => t.type === 'chat' && this._chatUnread(t));
            filtered = [...filtered, ...unreadChats];
            // Sort again after filter merge
            filtered.sort((a, b) => {
                const timeA = (a.updatedAt || a.createdAt)?.toDate?.() || new Date(a.updatedAt || a.createdAt || 0);
                const timeB = (b.updatedAt || b.createdAt)?.toDate?.() || new Date(b.updatedAt || b.createdAt || 0);
                return timeB - timeA;
            });
        } else if (this.activeFilter === 'chat') {
            filtered = threads.filter(t => t.type === 'chat');
        } else if (this.activeFilter === 'email') {
            filtered = threads.filter(t => t.type === 'email');
        } else if (this.activeFilter === 'push') {
            filtered = threads.filter(t => t.type === 'push');
        }

        if (desk && !chatMode && (this.activeFilter === 'all' || this.activeFilter === 'unread' || !this.activeFilter)) {
            // E-postvisningen viser e-post; nettsidechat har sin egen visning
            filtered = filtered.filter(t => t.type !== 'chat');
        }
        if (desk && chatMode) {
            const sortEl = document.getElementById('dxc-sort');
            if (sortEl && sortEl.value === 'old') filtered = [...filtered].reverse();
        }
        this._dxListIds = filtered.map(t => ({ id: t.id, type: t.type }));

        let pageItems = filtered;
        if (desk && !chatMode) {
            const size = 15;
            const pages = Math.max(1, Math.ceil(filtered.length / size));
            if (!this.mailPage || this.mailPage < 0) this.mailPage = 0;
            if (this.mailPage > pages - 1) this.mailPage = pages - 1;
            const start = this.mailPage * size;
            pageItems = filtered.slice(start, start + size);
            const range = document.getElementById('dxm-range');
            if (range) range.textContent = filtered.length ? `${start + 1}–${start + pageItems.length} av ${filtered.length}` : '0 av 0';
            const prev = document.getElementById('dxm-prev');
            const next = document.getElementById('dxm-next');
            if (prev) prev.disabled = this.mailPage === 0;
            if (next) next.disabled = this.mailPage >= pages - 1;
        }
        this._dxPageIds = pageItems.map(t => t.id);

        if (filtered.length === 0) {
            listEl.innerHTML = '<p class="inbox-empty" style="padding: 40px; text-align:center; color: var(--text-muted);">Ingen meldinger funnet.</p>';
            this.updateBulkToolbar(filtered);
            return;
        }

        listEl.innerHTML = pageItems.map(t => this.renderThreadItem(t)).join('');
        this.updateBulkToolbar(filtered);

        if (desk && chatMode && !this.activeThreadId && pageItems.length && !this._dxAutoOpening) {
            this._dxAutoOpening = true;
            Promise.resolve(this.selectThread(pageItems[0].id, pageItems[0].type)).finally(() => { this._dxAutoOpening = false; });
        }
    }

    renderThreadItem(t) {
        const isEmail = t.type === 'email';
        const isPush = t.type === 'push';
        const isChat = t.type === 'chat';

        let name = 'Ukjent';
        if (isEmail) name = t.name || 'Ukjent';
        else if (isChat) name = t.visitorName || 'Anonym';
        else if (isPush) name = 'Kampanje: ' + (t.sentBy || 'Admin');

        const time = (t.updatedAt || t.createdAt || t.sentAt)?.toDate?.() || new Date(t.updatedAt || t.createdAt || t.sentAt || 0);
        const timeLabel = this.formatTime(time);
        
        let preview = '';
        if (isEmail) {
            // Subject has its own line; show the start of the message here.
            preview = String(t.message || t.text || t.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140) || t.subject || '';
        } else if (isChat) {
            preview = t.lastMessage?.text || 'Ingen meldinger enda';
        } else if (isPush) {
            preview = t.body || t.title || '';
        }

        const isUnread = isEmail ? t.status !== 'lest' : (isChat && this._chatUnread(t));
        const isActive = this.activeThreadId === t.id;
        const isSelected = this.selectedThreads.has(t.id);

        // Compute initials for person
        const getInitials = (n) => {
            if (!n || n === 'Anonym' || n === 'Ukjent') return '';
            const parts = n.trim().split(/\s+/);
            if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
            return n.substring(0, 2).toUpperCase();
        };
        const initials = getInitials(name);

        let icon = 'person';
        let channelIcon = 'mail';
        let avatarClass = '';
        let channelTag = 'E-post';

        if (isChat) {
            icon = 'chat_bubble';
            channelIcon = 'forum';
            avatarClass = 'chat';
            channelTag = 'Nettsidechat';
        } else if (isPush) {
            icon = 'campaign';
            channelIcon = 'notifications';
            avatarClass = 'push';
            channelTag = 'Push';
        }

        const avatarContent = initials 
            ? `<span class="thread-avatar-initials">${this.escapeHtml(initials)}</span>` 
            : `<span class="material-symbols-outlined">${icon}</span>`;

        if (this._dxDesk && this._dxDesk.matches) {
            const av = `<span class="dxm-av" style="background:${this._dxcColor(name)}">${initials ? this.escapeHtml(initials) : `<span class="material-symbols-outlined">${icon}</span>`}</span>`;
            const more = `<button type="button" class="dxc-row-more" data-more title="Flere valg" aria-label="Flere valg"><span class="material-symbols-outlined">more_vert</span></button>`;
            if (isChat) {
                return `
            <div class="thread-item dxc-row ${isUnread ? 'unread' : ''} ${isActive ? 'active' : ''}" data-id="${t.id}" data-type="${t.type}">
                ${av}
                <div class="dxc-row-body">
                    <div class="dxc-row-top"><span class="thread-name">${this.escapeHtml(name)}</span><span class="dxc-row-dot${isUnread ? ' is-on' : ''}" aria-hidden="true"></span><span class="thread-time">${this.escapeHtml(this._dxAgo(time))}</span>${more}</div>
                    <div class="dxc-row-text thread-preview">${this.escapeHtml(preview)}</div>
                </div>
            </div>`;
            }
            const subject = t.title || t.subject || '';
            const dateLabel = time && !isNaN(time) ? time.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
            const prevText = String(preview).trim() && String(preview).trim() !== String(subject).trim() ? String(preview).trim() : '';
            return `
            <div class="thread-item dxm-row ${isUnread ? 'unread' : ''} ${isActive ? 'active' : ''}" data-id="${t.id}" data-type="${t.type}">
                <label class="dxm-check" onclick="event.stopPropagation()"><input type="checkbox" class="thread-checkbox" data-id="${t.id}" ${isSelected ? 'checked' : ''} onchange="window.messagesManager.toggleThreadSelection('${t.id}', this.checked)" aria-label="Velg"></label>
                ${av}
                <span class="dxm-name thread-name">${this.escapeHtml(name)}</span>
                <span class="dxm-tag">${channelTag}</span>
                <span class="dxm-text">${subject ? `<strong class="thread-subject">${this.escapeHtml(subject)}</strong>` : ''}${prevText ? `<span class="dxm-snip">${subject ? ' – ' : ''}${this.escapeHtml(prevText)}</span>` : ''}</span>
                <span class="dxm-date thread-time">${this.escapeHtml(dateLabel)}</span>
                ${more}
            </div>`;
        }

        return `
            <div class="thread-item ${isUnread ? 'unread' : ''} ${isActive ? 'active' : ''}" data-id="${t.id}" data-type="${t.type}">
                <div class="thread-item-checkbox" onclick="event.stopPropagation()">
                    <input type="checkbox" class="thread-checkbox" data-id="${t.id}" ${isSelected ? 'checked' : ''} onchange="window.messagesManager.toggleThreadSelection('${t.id}', this.checked)">
                </div>
                <div class="thread-avatar ${avatarClass}">
                    ${avatarContent}
                    <div class="thread-channel-icon">
                        <span class="material-symbols-outlined">${channelIcon}</span>
                    </div>
                </div>
                <div class="thread-info">
                    <div class="thread-top">
                        <span class="thread-name">${this.escapeHtml(name)}</span>
                        <span class="thread-time">${timeLabel}</span>
                    </div>
                    ${(isEmail || isPush) && (t.title || t.subject) ? `<div class="thread-subject">${this.escapeHtml(t.title || t.subject)}</div>` : ''}
                    ${String(preview).trim() && String(preview).trim() !== String(t.title || t.subject || '').trim() ? `<div class="thread-preview">${this.escapeHtml(preview)}</div>` : ''}
                </div>
            </div>
        `;
    }


    _dxcInitials(n) {
        if (!n || n === 'Anonym' || n === 'Ukjent') return '';
        const parts = String(n).trim().split(/\s+/);
        return (parts.length >= 2 ? parts[0][0] + parts[1][0] : String(n).substring(0, 2)).toUpperCase();
    }

    _dxcColor(n) {
        const pal = ['#cc712b', '#8a4b1f', '#b5601f', '#5b6470', '#6b7a3a', '#9a4a2e'];
        let h = 0;
        for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        return pal[h % pal.length];
    }

    _dxAgo(d) {
        if (!d || isNaN(d)) return '';
        const diff = Date.now() - d.getTime();
        const min = Math.floor(diff / 60000);
        if (min < 1) return 'Nå';
        if (min < 60) return `${min} min siden`;
        const h = Math.floor(min / 60);
        if (h < 24) return `${h} t siden`;
        const days = Math.floor(h / 24);
        if (days < 7) return `${days} d siden`;
        return d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' });
    }

    // Menyen har Innboks › E-post / Chat / Push-varslinger. Hold lenken og adressen (?vis=) i takt med valgt mappe.
    _dxViewOf(filter) { return filter === 'chat' ? 'chat' : (filter === 'push' ? 'push' : 'mail'); }
    _dxSyncMenu() {
        const view = this._dxViewOf(this.activeFilter);
        document.querySelectorAll('.sidebar-nav a[data-inbox-view]').forEach(a => a.classList.toggle('active', a.dataset.inboxView === view));
        try {
            const url = new URL(window.location.href);
            if (view === 'mail') url.searchParams.delete('vis'); else url.searchParams.set('vis', view);
            history.replaceState(history.state, '', url.pathname + url.search + url.hash);
        } catch (e) { /* ignorer */ }
        if (window.hkmCommPageTitle) window.hkmCommPageTitle();
        const mf = document.getElementById('dxm-mobile-filter');
        if (mf) {
            const mailFolder = this.activeFilter === 'all' || this.activeFilter === 'unread';
            mf.hidden = !mailFolder;
            if (mailFolder) mf.value = this.activeFilter;
        }
    }
    _setupInboxMenuLinks() {
        const FOLDER = { mail: 'all', chat: 'chat', push: 'push' };
        if (!this._dxMenuBound) {
            this._dxMenuBound = true;
            document.addEventListener('click', (e) => {
                const a = e.target.closest && e.target.closest('.sidebar-nav a[data-inbox-view]');
                if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
                const f = document.querySelector(`.folder-item[data-filter="${FOLDER[a.dataset.inboxView]}"]`);
                if (!f) return;
                e.preventDefault();
                f.click();
            }, true);
        }
        const mf = document.getElementById('dxm-mobile-filter');
        if (mf && !mf.__bound) {
            mf.__bound = true;
            mf.addEventListener('change', () => document.querySelector(`.folder-item[data-filter="${mf.value}"]`)?.click());
        }
        const vis = new URLSearchParams(window.location.search).get('vis');
        if (vis && FOLDER[vis] && FOLDER[vis] !== 'all') {
            const f = document.querySelector(`.folder-item[data-filter="${FOLDER[vis]}"]`);
            if (f) f.click();
        }
    }

    _setupDuraluxInbox() {
        this._dxDesk = window.matchMedia('(min-width: 1025px)');
        const rerender = () => this.renderThreadList(this._lastThreads || this.unifiedThreads);
        if (this._dxDesk.addEventListener) this._dxDesk.addEventListener('change', rerender);
        this.mailPage = 0;
        const box = document.getElementById('unified-inbox');
        if (box && this._dxDesk.matches) box.classList.add(this.activeFilter === 'chat' ? 'dx-mode-chat' : 'dx-mode-mail');
        const viewEl = document.getElementById('inbox-thread-view');
        if (viewEl) this._emptyViewHtml = viewEl.innerHTML;
        const byId = (id) => document.getElementById(id);
        byId('dxc-to-mail-btn')?.addEventListener('click', () => document.querySelector('.folder-item[data-filter="all"]')?.click());
        byId('dxm-refresh')?.addEventListener('click', () => this.loadUnifiedInbox());
        byId('dxm-mark-read')?.addEventListener('click', () => this.markAllAsRead());
        byId('dxm-delete')?.addEventListener('click', () => this.deleteSelectedThreads());
        byId('dxm-select-all')?.addEventListener('change', (e) => this.toggleAllThreads(e.target.checked));
        byId('dxm-search-btn')?.addEventListener('click', () => {
            const c = byId('unified-inbox');
            if (!c) return;
            c.classList.toggle('dxm-search-open');
            if (c.classList.contains('dxm-search-open')) byId('inbox-search')?.focus();
        });
        byId('dxm-prev')?.addEventListener('click', () => { if (this.mailPage > 0) { this.mailPage--; rerender(); } });
        byId('dxm-next')?.addEventListener('click', () => { this.mailPage++; rerender(); });
        byId('dxc-sort')?.addEventListener('change', rerender);
    }

    _dxRowMenu(btn, id, type) {
        document.querySelector('.dx-row-menu')?.remove();
        const t = this.unifiedThreads.find(x => x.id === id) || {};
        const items = [['open', 'Åpne', 'open_in_new']];
        if (type === 'email' && t.status !== 'lest') items.push(['read', 'Merk som lest', 'done']);
        items.push(['del', 'Slett', 'delete']);
        const m = document.createElement('div');
        m.className = 'dx-row-menu';
        m.innerHTML = items.map(([k, l, i]) => `<button type="button" data-k="${k}"${k === 'del' ? ' class="is-danger"' : ''}><span class="material-symbols-outlined">${i}</span>${l}</button>`).join('');
        document.body.appendChild(m);
        const r = btn.getBoundingClientRect();
        m.style.top = `${Math.round(r.bottom + 6)}px`;
        m.style.left = `${Math.round(Math.max(8, r.right - m.offsetWidth))}px`;
        const onDoc = (e) => { if (!m.contains(e.target)) close(); };
        const close = () => { m.remove(); document.removeEventListener('click', onDoc, true); };
        setTimeout(() => document.addEventListener('click', onDoc, true), 0);
        m.addEventListener('click', async (e) => {
            const b = e.target.closest('button');
            if (!b) return;
            close();
            if (b.dataset.k === 'open') this.selectThread(id, type);
            else if (b.dataset.k === 'read') await this.markAsRead(id);
            else this.deleteMessage(id, type);
        });
    }

    dxmBack() {
        const c = document.getElementById('unified-inbox');
        if (c) c.classList.remove('dxm-reading');
        this.activeThreadId = null;
        this.activeThreadType = null;
        const v = document.getElementById('inbox-thread-view');
        if (v && this._emptyViewHtml) v.innerHTML = this._emptyViewHtml;
        this.renderThreadList(this._lastThreads || this.unifiedThreads);
    }

    dxmStep(dir) {
        const list = this._dxListIds || [];
        const i = list.findIndex(x => x.id === this.activeThreadId);
        const n = list[i + dir];
        if (n) this.selectThread(n.id, n.type);
    }

    _dxmReadHtml(msg, msgId, date, initials) {
        const esc = (v) => this.escapeHtml(v || '');
        const name = msg.name || msg.email || 'Ukjent avsender';
        const fmt = (d) => d ? d.toLocaleString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        const replies = (Array.isArray(msg.replies) ? msg.replies : []).map(r => {
            const rd = r.sentAt ? new Date(r.sentAt) : null;
            const who = r.fromName || r.sentByEmail || 'His Kingdom Ministry';
            const body = r.html ? this.sanitizeRichHtml(r.html) : (r.text ? esc(r.text).replace(/\n/g, '<br>') : '');
            return `<article class="dxm-msg is-own"><header class="dxm-msg-head"><span class="dxm-av is-own">HK</span><div class="dxm-msg-who"><strong>${esc(who)}</strong><span>Svar fra oss</span></div><time>${esc(fmt(rd))}</time></header><div class="dxm-msg-body">${body}</div></article>`;
        }).join('');
        const list = this._dxListIds || [];
        const idx = list.findIndex(x => x.id === msgId);
        const id = esc(msgId);
        return `
            <div class="dxm-read">
                <div class="dxm-read-bar">
                    <button type="button" class="dxc-round-btn" onclick="window.messagesManager.dxmBack()" title="Tilbake til listen" aria-label="Tilbake til listen"><span class="material-symbols-outlined">arrow_back</span></button>
                    <button type="button" class="dxc-round-btn" onclick="window.messagesManager.openReplyComposer('${id}', 'reply')" title="Svar" aria-label="Svar"><span class="material-symbols-outlined">reply</span></button>
                    <button type="button" class="dxc-round-btn" onclick="window.messagesManager.openReplyComposer('${id}', 'forward')" title="Videresend" aria-label="Videresend"><span class="material-symbols-outlined">forward</span></button>
                    <button type="button" class="dxc-round-btn dxm-danger delete-btn" onclick="window.messagesManager.deleteMessage('${id}', 'email')" title="Slett" aria-label="Slett"><span class="material-symbols-outlined">delete</span></button>
                    <span class="dxm-spacer"></span>
                    ${idx > -1 ? `<span class="dxm-range">${idx + 1} av ${list.length}</span>` : ''}
                    <button type="button" class="dxc-round-btn" onclick="window.messagesManager.dxmStep(-1)" title="Forrige" aria-label="Forrige melding" ${idx <= 0 ? 'disabled' : ''}><span class="material-symbols-outlined">chevron_left</span></button>
                    <button type="button" class="dxc-round-btn" onclick="window.messagesManager.dxmStep(1)" title="Neste" aria-label="Neste melding" ${idx < 0 || idx >= list.length - 1 ? 'disabled' : ''}><span class="material-symbols-outlined">chevron_right</span></button>
                </div>
                <div class="dxm-read-scroll">
                    <div class="dxm-read-title"><h2 class="email-subject-title">${esc(msg.subject || '(Uten emne)')}</h2><span class="dxm-tag">E-post</span></div>
                    <article class="dxm-msg">
                        <header class="dxm-msg-head"><span class="dxm-av" style="background:${this._dxcColor(name)}">${esc(initials || '?')}</span><div class="dxm-msg-who"><strong>${esc(name)}</strong>${msg.email ? `<span class="email-sender-email">${esc(msg.email)}</span>` : ''}</div><time>${esc(date)}</time></header>
                        <div class="dxm-msg-body email-body">${esc(msg.message || '')}</div>
                    </article>
                    ${replies}
                    <div class="dxm-read-actions">
                        <button type="button" class="dxm-btn dxm-btn-primary" onclick="window.messagesManager.openReplyComposer('${id}', 'reply')"><span class="material-symbols-outlined">reply</span>Svar</button>
                        <button type="button" class="dxm-btn" onclick="window.messagesManager.openReplyComposer('${id}', 'forward')"><span class="material-symbols-outlined">forward</span>Videresend</button>
                    </div>
                </div>
            </div>`;
    }

    closeMobileThread() {
        this.activeThreadId = null;
        const container = document.getElementById('unified-inbox');
        if (container) {
            container.classList.remove('thread-view-active');
            container.classList.remove('view-open');
        }
        this.renderThreadList();
    }

    async selectThread(id, type) {
        this.activeThreadId = id;
        this.activeThreadType = type;
        
        const container = document.getElementById('unified-inbox');
        if (container) {
            container.classList.remove('push-active');
            container.classList.add('thread-view-active');
            container.classList.add('view-open');
            container.classList.add('mobile-thread-open');
            container.classList.toggle('dxm-reading', type !== 'chat' && !!(this._dxDesk && this._dxDesk.matches));
        }
        document.body.classList.add('mobile-thread-open');

        // If user was viewing activity log (push-active mode), switch active folder back to 'all' so thread view is visible
        if (this.activeFilter === 'push') {
            this.activeFilter = 'all';
            document.querySelectorAll('.folder-item').forEach(f => {
                if (f.dataset.filter === 'all') f.classList.add('active');
                else f.classList.remove('active');
            });
        }

        // UI feedback
        this.renderThreadList();
        
        const viewEl = document.getElementById('inbox-thread-view');
        if (!viewEl) return;

        viewEl.innerHTML = '<div class="loader">Laster melding...</div>';
        
        if (type === 'chat') {
            await this.renderChatView(id);
        } else if (type === 'push') {
            await this.renderPushView(id);
        } else {
            await this.renderEmailView(id);
        }

        // If it was unread email, mark as read
        if (type === 'email') {
            const msg = this.messages.find(m => m.id === id) || this.unifiedThreads.find(m => m.id === id);
            if (msg && msg.status !== 'lest') {
                this.markAsRead(id);
            }
        }
    }

    async renderChatView(chatId) {
        const viewEl = document.getElementById('inbox-thread-view');
        const chatData = this.visitorChats.find(c => c.id === chatId) || {};

        viewEl.innerHTML = `
            <div class="view-header dxc-head">
                <button class="mobile-back-btn" onclick="window.messagesManager.closeMobileThread()" title="Tilbake til meldinger">
                    <span class="material-symbols-outlined" style="font-size: 20px;">arrow_back</span>
                </button>
                <span class="dxc-av dxc-av-lg" style="background:${this._dxcColor(chatData.visitorName || 'Anonym')}">${this.escapeHtml(this._dxcInitials(chatData.visitorName) || '?')}</span>
                <div class="dxc-head-txt">
                    <div class="dxc-head-name view-name">${this.escapeHtml(chatData.visitorName || 'Anonym besøkende')}</div>
                    <div class="dxc-head-sub dxc-head-tag"><span id="dxc-presence">${this.escapeHtml(this._chatSubline(chatData))}</span></div>
                </div>
                <div class="view-actions dxc-head-actions">
                    <button type="button" class="dx-icon-btn" onclick="window.messagesManager.copyChatId('${chatId}')" title="Kopier ID" aria-label="Kopier samtale-ID"><span class="material-symbols-outlined">content_copy</span></button>
                    <button type="button" class="dx-icon-btn dx-icon-btn-danger" onclick="window.messagesManager.deleteMessage('${chatId}', 'chat')" title="Slett samtale" aria-label="Slett samtale"><span class="material-symbols-outlined">delete</span></button>
                </div>
            </div>
            <div class="view-messages dxc-scroll" id="inbox-messages-container">
                <div class="loader"></div>
            </div>
            <div class="view-reply dxc-chat-reply">
                <div class="reply-box">
                    <div
                        id="inbox-reply-text"
                        class="reply-editor"
                        contenteditable="true"
                        role="textbox"
                        aria-multiline="true"
                        data-placeholder="Skriv et svar til ${this.escapeHtml(chatData.visitorName || 'besøkende')}..."></div>
                    <div class="reply-attachments" id="inbox-reply-attachments"></div>
                    <div class="reply-toolbar">
                        <div class="reply-actions">
                            <button type="button" class="reply-tool-btn" data-command="bold" title="Fet">
                                <span class="material-symbols-outlined">format_bold</span>
                            </button>
                            <button type="button" class="reply-tool-btn" data-command="italic" title="Kursiv">
                                <span class="material-symbols-outlined">format_italic</span>
                            </button>
                            <button type="button" class="reply-tool-btn" data-command="insertUnorderedList" title="Punktliste">
                                <span class="material-symbols-outlined">format_list_bulleted</span>
                            </button>
                            <button type="button" class="reply-tool-btn" data-command="createLink" title="Lenke">
                                <span class="material-symbols-outlined">link</span>
                            </button>
                            <button type="button" class="reply-tool-btn" data-emoji-toggle title="Emoji">
                                <span class="material-symbols-outlined">mood</span>
                            </button>
                            <label class="reply-tool-btn" title="Bilde/video">
                                <span class="material-symbols-outlined">attach_file</span>
                                <input type="file" id="inbox-image-upload" accept="image/*,video/*" hidden>
                            </label>
                            <button type="button" class="reply-tool-btn" data-video-link title="Video-lenke">
                                <span class="material-symbols-outlined">smart_display</span>
                            </button>
                        </div>
                        <button class="btn btn-primary" id="inbox-send-btn">Send svar</button>
                    </div>
                    <div class="reply-emoji-panel" id="inbox-emoji-panel" hidden>
                        ${['😀','😊','🙏','❤️','🔥','🙌','👍','🎉','✨','☀️','📌','📷','🎥'].map(emoji => `<button type="button" data-emoji="${emoji}">${emoji}</button>`).join('')}
                    </div>
                </div>
                <div id="inbox-reply-status" style="margin-top: 8px; font-size: 12px;"></div>
            </div>
        `;

        // Event listener for send
        const sendBtn = document.getElementById('inbox-send-btn');
        const replyArea = document.getElementById('inbox-reply-text');
        if (sendBtn && replyArea) {
            this.replyAttachments = [];
            this.setupRichReplyComposer(replyArea);
            sendBtn.onclick = () => this.sendReply();
            replyArea.onkeydown = (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendReply();
                }
            };
        }

        // Subscribe to messages
        if (this.activeVisitorChatUnsub) this.activeVisitorChatUnsub();
        
        this.activeVisitorChatUnsub = window.firebaseService.db
            .collection('visitorChats')
            .doc(chatId)
            .collection('messages')
            .orderBy('createdAt', 'asc')
            .onSnapshot((snap) => {
                const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                this.renderChatMessages(msgs);
                this._markChatRead(chatId);
            });

        // Vis besøkende at vi skriver (feltet leses av chatten på nettsiden).
        if (replyArea) {
            replyArea.addEventListener('input', () => {
                const now = Date.now();
                if (this._lastTypingWrite && now - this._lastTypingWrite < 4000) return;
                this._lastTypingWrite = now;
                window.firebaseService.db.collection('visitorChats').doc(chatId)
                    .set({ agentTypingAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
                    .catch(() => {});
            });
        }
        clearInterval(this._presenceTimer);
        this._presenceTimer = setInterval(() => this._renderChatPresence(), 5000);
    }

    // Fornavnet til den som svarer vises i chatten på nettsiden (Thomas eller Hilde Karin får bilde).
    // Viser «Thomas er pålogget» i chatten på nettsiden mens innboksen er åpen (chatPresence/{uid}).
    _startChatPresence() {
        if (this._presenceStarted) return;
        const user = window.firebaseService?.auth?.currentUser;
        const name = this._agentName();
        const key = name === 'Thomas' ? 'thomas' : name === 'Hilde Karin' ? 'hilde' : '';
        if (!user || !key) return;
        this._presenceStarted = true;
        const ref = window.firebaseService.db.collection('chatPresence').doc(user.uid);
        const beat = () => {
            if (document.hidden) return;
            ref.set({ key, name, lastSeen: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => {});
        };
        const leave = () => { ref.delete().catch(() => {}); };
        beat();
        setInterval(beat, 60000);
        document.addEventListener('visibilitychange', () => (document.hidden ? leave() : beat()));
        window.addEventListener('pagehide', leave);
    }

    _agentName() {
        const user = window.firebaseService?.auth?.currentUser;
        const display = (user?.displayName || '').trim();
        if (display) {
            const parts = display.split(/\s+/);
            return parts[0] === 'Hilde' && parts[1] === 'Karin' ? 'Hilde Karin' : parts[0];
        }
        const email = String(user?.email || '').toLowerCase();
        if (email.startsWith('thomas') || email.startsWith('knutsenthomas')) return 'Thomas';
        if (email.includes('hilde')) return 'Hilde Karin';
        return 'His Kingdom Ministry';
    }

    _chatSubline(chat) {
        const parts = ['Nettsidechat'];
        if (chat.visitorEmail) parts.push(chat.visitorEmail);
        const page = chat.lastPagePath || chat.sourcePage;
        if (page) parts.push(page);
        const lang = { no: 'norsk', en: 'engelsk', es: 'spansk' }[chat.language];
        if (lang) parts.push(lang);
        return parts.join(' · ');
    }

    _renderChatPresence() {
        if (this.activeThreadType !== 'chat') { clearInterval(this._presenceTimer); return; }
        const el = document.getElementById('dxc-presence');
        if (!el) { clearInterval(this._presenceTimer); return; }
        const chat = this.visitorChats.find(c => c.id === this.activeThreadId) || {};
        const typingAt = chat.visitorTypingAt?.toMillis?.() || 0;
        el.textContent = typingAt && Date.now() - typingAt < 8000 ? 'Skriver …' : this._chatSubline(chat);
    }

    _markChatRead(chatId) {
        if (document.hidden || this.activeThreadId !== chatId) return;
        const now = Date.now();
        if (this._lastReadWrite && this._lastReadWrite.id === chatId && now - this._lastReadWrite.at < 3000) return;
        this._lastReadWrite = { id: chatId, at: now };
        window.firebaseService.db.collection('visitorChats').doc(chatId)
            .set({ agentLastReadAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
            .catch(() => {});
        const chat = this.visitorChats.find(c => c.id === chatId);
        if (chat) {
            chat.agentLastReadAt = { toMillis: () => now };
            this.updateBadges();
        }
    }

    renderChatMessages(messages) {
        const container = document.getElementById('inbox-messages-container');
        if (!container) return;

        if (messages.length === 0) {
            container.innerHTML = '<p style="text-align:center; color: var(--text-muted); padding: 40px;">Ingen meldinger i denne samtalen.</p>';
            return;
        }

        const chatData = this.visitorChats.find(c => c.id === this.activeThreadId) || {};
        const visitorName = chatData.visitorName || 'Besøkende';
        const groups = [];
        messages.forEach(m => {
            const isAgent = m.sender === 'agent';
            const time = m.createdAt?.toDate?.() || new Date(m.createdAt || Date.now());
            const last = groups[groups.length - 1];
            // Samme avsender innen 5 minutter havner i samme gruppe, som i malen
            if (last && last.isAgent === isAgent && time - last.lastTime < 5 * 60000) { last.items.push(m); last.lastTime = time; }
            else groups.push({ isAgent, time, lastTime: time, items: [m], name: isAgent ? (m.agentName || m.senderName || 'HKM') : visitorName });
        });
        container.innerHTML = '<div class="dxc-thread">' + groups.map(g => {
            const bubbles = g.items.map(m => {
                const body = m.html ? this.sanitizeRichHtml(m.html) : this.renderPlainMessage(m.text || '');
                return `<div class="dxc-bubble msg-bubble ${g.isAgent ? 'agent' : 'visitor'}">${body}${this.renderMessageAttachments(m.attachments || [])}</div>`;
            }).join('');
            const initials = g.isAgent ? 'HK' : (this._dxcInitials(visitorName) || '?');
            return `
                <div class="dxc-group msg-group${g.isAgent ? ' is-own' : ''}">
                    <div class="dxc-meta"><span class="dxc-av${g.isAgent ? ' is-own' : ''}"${g.isAgent ? '' : ` style="background:${this._dxcColor(visitorName)}"`}>${this.escapeHtml(initials)}</span><span class="dxc-name">${this.escapeHtml(g.name)}</span><span class="dxc-dot" aria-hidden="true"></span><span class="dxc-time">${g.time.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })}</span></div>
                    <div class="dxc-bubbles">${bubbles}</div>
                </div>`;
        }).join('') + '</div>';

        container.scrollTop = container.scrollHeight;
    }

    setupRichReplyComposer(replyArea) {
        const toolbar = document.querySelector('.reply-toolbar');
        const emojiPanel = document.getElementById('inbox-emoji-panel');
        const imageInput = document.getElementById('inbox-image-upload');

        toolbar?.addEventListener('click', (event) => {
            const button = event.target.closest('[data-command], [data-emoji-toggle], [data-video-link]');
            if (!button) return;

            event.preventDefault();
            replyArea.focus();

            const command = button.dataset.command;
            if (command === 'createLink') {
                const url = window.prompt('Lim inn lenke:');
                if (url) document.execCommand('createLink', false, this.normalizeUrl(url));
                return;
            }

            if (command) {
                document.execCommand(command, false, null);
                return;
            }

            if (button.hasAttribute('data-emoji-toggle') && emojiPanel) {
                emojiPanel.hidden = !emojiPanel.hidden;
                return;
            }

            if (button.hasAttribute('data-video-link')) {
                const url = window.prompt('Lim inn YouTube/Vimeo/video-lenke:');
                if (url) this.addReplyAttachment({
                    type: 'video',
                    url: this.normalizeUrl(url),
                    name: 'Video'
                });
            }
        });

        emojiPanel?.addEventListener('click', (event) => {
            const button = event.target.closest('[data-emoji]');
            if (!button) return;
            event.preventDefault();
            replyArea.focus();
            document.execCommand('insertText', false, button.dataset.emoji);
            emojiPanel.hidden = true;
        });

        imageInput?.addEventListener('change', async (event) => {
            const files = Array.from(event.target.files || []);
            event.target.value = '';
            if (!files.length) return;
            for (const file of files) {
                await this.uploadReplyMedia(file);
            }
        });
    }

    async uploadReplyMedia(file) {
        const statusEl = document.getElementById('inbox-reply-status');
        const isImage = file.type && file.type.startsWith('image/');
        const isVideo = file.type && file.type.startsWith('video/');
        const allowAnyFile = this.activeThreadType === 'email';
        if (!allowAnyFile && !isImage && !isVideo) {
            if (statusEl) statusEl.textContent = 'Velg et bilde eller en video.';
            return;
        }

        const maxSize = allowAnyFile ? 25 * 1024 * 1024 : 50 * 1024 * 1024;
        if (file.size > maxSize) {
            if (statusEl) statusEl.textContent = `Filen er for stor. Maks ${allowAnyFile ? '25' : '50'} MB.`;
            return;
        }

        if (statusEl) statusEl.textContent = isImage ? 'Laster opp bilde...' : (isVideo ? 'Laster opp video...' : 'Laster opp vedlegg...');

        try {
            const ext = (file.name.split('.').pop() || 'bin').replace(/[^a-z0-9]/gi, '').toLowerCase();
            const folder = allowAnyFile ? 'inbox-email' : 'visitor-chat';
            const path = `editor/${folder}/${this.activeThreadId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
            let url = '';
            if (isImage && typeof window.firebaseService.uploadImage === 'function' && !allowAnyFile) {
                url = await window.firebaseService.uploadImage(file, path, null, {
                    maxSizeBytes: 10 * 1024 * 1024
                });
            } else {
                const storageRef = window.firebaseService.storage.ref(path);
                const snapshot = await storageRef.put(file);
                url = await snapshot.ref.getDownloadURL();
            }
            this.addReplyAttachment({
                type: isImage ? 'image' : (isVideo ? 'video' : 'file'),
                url,
                name: file.name,
                mimeType: file.type || ''
            });
            if (statusEl) statusEl.textContent = isImage ? 'Bilde lagt til.' : (isVideo ? 'Video lagt til.' : 'Vedlegg lagt til.');
            setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 1600);
        } catch (error) {
            console.error('Media upload failed:', error);
            if (statusEl) statusEl.textContent = 'Kunne ikke laste opp filen.';
        }
    }

    addReplyAttachment(attachment) {
        this.replyAttachments = [...this.replyAttachments, attachment];
        this.renderReplyAttachments();
    }

    renderReplyAttachments() {
        const container = document.getElementById('inbox-reply-attachments');
        if (!container) return;

        container.innerHTML = this.replyAttachments.map((attachment, index) => `
            <div class="reply-attachment-chip">
                <span class="material-symbols-outlined">${attachment.type === 'image' ? 'image' : (attachment.type === 'video' ? 'smart_display' : 'attach_file')}</span>
                <span>${this.escapeHtml(attachment.name || attachment.url || 'Vedlegg')}</span>
                <button type="button" data-remove-attachment="${index}" title="Fjern">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>
        `).join('');

        container.querySelectorAll('[data-remove-attachment]').forEach((button) => {
            button.addEventListener('click', () => {
                const index = Number(button.dataset.removeAttachment);
                this.replyAttachments = this.replyAttachments.filter((_, i) => i !== index);
                this.renderReplyAttachments();
            });
        });
    }

    getReplyPlainText(html, attachments = []) {
        const div = document.createElement('div');
        div.innerHTML = html;
        const text = (div.textContent || '').trim();
        const attachmentText = attachments.map(item => item.url).filter(Boolean).join('\n');
        return [text, attachmentText].filter(Boolean).join('\n').trim();
    }

    sanitizeRichHtml(html) {
        const template = document.createElement('template');
        template.innerHTML = html || '';
        const allowedTags = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'BR', 'P', 'DIV', 'SPAN', 'UL', 'OL', 'LI', 'A']);

        template.content.querySelectorAll('*').forEach((node) => {
            if (!allowedTags.has(node.tagName)) {
                node.replaceWith(...Array.from(node.childNodes));
                return;
            }

            Array.from(node.attributes).forEach((attr) => {
                const name = attr.name.toLowerCase();
                if (node.tagName === 'A' && name === 'href') {
                    node.setAttribute('href', this.normalizeUrl(attr.value));
                    node.setAttribute('target', '_blank');
                    node.setAttribute('rel', 'noopener noreferrer');
                    return;
                }
                node.removeAttribute(attr.name);
            });
        });

        return template.innerHTML;
    }

    renderPlainMessage(text) {
        return this.escapeHtml(text || '').replace(/\n/g, '<br>');
    }

    renderMessageAttachments(attachments) {
        if (!Array.isArray(attachments) || attachments.length === 0) return '';
        return `<div class="msg-attachments">${attachments.map((attachment) => {
            const url = this.escapeHtml(attachment.url || '');
            const name = this.escapeHtml(attachment.name || attachment.url || 'Vedlegg');
            if (!url) return '';
            if (attachment.type === 'image') {
                return `<a href="${url}" target="_blank" rel="noopener noreferrer"><img src="${url}" alt="${name}" class="msg-attachment-image"></a>`;
            }
            if (attachment.type === 'video') {
                const player = this.isDirectVideoAttachment(attachment)
                    ? `<video controls class="msg-attachment-video" src="${url}"></video>`
                    : '';
                return `${player}<a href="${url}" target="_blank" rel="noopener noreferrer" class="msg-attachment-link"><span class="material-symbols-outlined">${player ? 'open_in_new' : 'smart_display'}</span>${name}</a>`;
            }
            return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="msg-attachment-link">${name}</a>`;
        }).join('')}</div>`;
    }

    isDirectVideoAttachment(attachment) {
        const mimeType = String(attachment?.mimeType || '').toLowerCase();
        const url = String(attachment?.url || '').toLowerCase();
        return mimeType.startsWith('video/') || /\.(mp4|webm|ogg|mov)(?:[?#]|$)/i.test(url);
    }

    normalizeUrl(url) {
        const value = String(url || '').trim();
        if (!value) return '';
        if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
        return `https://${value.replace(/^\/+/, '')}`;
    }

    async renderEmailView(msgId) {
        const viewEl = document.getElementById('inbox-thread-view');
        if (!viewEl) return;

        let msg = this.messages.find(m => m.id === msgId);
        if (!msg) {
            msg = this.unifiedThreads.find(m => m.id === msgId);
        }
        if (!msg && window.firebaseService?.db) {
            try {
                const doc = await window.firebaseService.db.collection('contactMessages').doc(msgId).get();
                if (doc.exists) {
                    msg = { id: doc.id, type: 'email', ...doc.data() };
                    this.messages.push(msg);
                }
            } catch (e) {
                console.error("Error fetching contact message doc:", e);
            }
        }

        if (!msg) {
            viewEl.innerHTML = '<div style="padding: 24px; color: #ef4444; font-weight: 600; text-align: center;">Kunne ikke finne eller laste denne e-posten.</div>';
            return;
        }

        const date = msg.createdAt ? (msg.createdAt.toDate ? msg.createdAt.toDate() : new Date(msg.createdAt)).toLocaleString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Ukjent';
        const replySubject = /^re:/i.test(msg.subject || '') ? (msg.subject || '') : `Re: ${msg.subject || 'Kontakt'}`;
        const adminEmail = this.currentAdminEmail || window.firebaseService?.auth?.currentUser?.email || '';

        // Compute initials for person avatar
        const getInitials = (n) => {
            if (!n || n === 'Anonym' || n === 'Ukjent') return '';
            const parts = n.trim().split(/\s+/);
            if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
            return n.substring(0, 2).toUpperCase();
        };
        const initials = getInitials(msg.name || '');

        // Duralux-chat: avsender til venstre, våre svar til høyre, svarfelt nederst
        const fmtTime = (d) => d ? d.toLocaleString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        const senderName = msg.name || msg.email || 'Ukjent avsender';
        const repliesHtml = (Array.isArray(msg.replies) ? msg.replies : []).map(reply => {
            const rd = reply.sentAt ? new Date(reply.sentAt) : null;
            const replySender = reply.fromName || reply.sentByEmail || 'His Kingdom Ministry';
            const replyText = reply.html ? this.sanitizeRichHtml(reply.html) : (reply.text ? this.escapeHtml(reply.text).replace(/\n/g, '<br>') : '');
            return `
                <div class="dxc-group is-own">
                    <div class="dxc-meta"><span class="dxc-av is-own">HK</span><span class="dxc-name">${this.escapeHtml(replySender)}</span><span class="dxc-dot" aria-hidden="true"></span><span class="dxc-time">${this.escapeHtml(fmtTime(rd) || 'Nylig')}</span></div>
                    <div class="dxc-bubbles"><div class="dxc-bubble">${replyText}</div></div>
                </div>`;
        }).join('');

        if (this._dxDesk && this._dxDesk.matches) {
            viewEl.innerHTML = this._dxmReadHtml(msg, msgId, date, initials);
            return;
        }

        viewEl.innerHTML = `
            <div class="view-header dxc-head">
                <button class="mobile-back-btn" onclick="window.messagesManager.closeMobileThread()" title="Tilbake til meldinger">
                    <span class="material-symbols-outlined" style="font-size: 20px;">arrow_back</span>
                </button>
                <span class="dxc-av dxc-av-lg">${this.escapeHtml(initials || '?')}</span>
                <div class="dxc-head-txt">
                    <div class="dxc-head-name">${this.escapeHtml(senderName)}</div>
                    <div class="dxc-head-sub"><span class="email-subject-title">${this.escapeHtml(msg.subject || '(Uten emne)')}</span></div>
                </div>
                <div class="view-actions dx-mail-actions dxc-head-actions">
                    <button type="button" class="dx-icon-btn" onclick="window.messagesManager.openReplyComposer('${msgId}', 'reply')" title="Svar" aria-label="Svar"><span class="material-symbols-outlined">reply</span></button>
                    <button type="button" class="dx-icon-btn" onclick="window.messagesManager.openReplyComposer('${msgId}', 'forward')" title="Videresend" aria-label="Videresend"><span class="material-symbols-outlined">forward</span></button>
                    <button type="button" class="dx-icon-btn dx-icon-btn-danger delete-btn" onclick="window.messagesManager.deleteMessage('${msgId}', 'email')" title="Slett" aria-label="Slett"><span class="material-symbols-outlined">delete</span></button>
                </div>
            </div>
            <div class="threads-scroll dxc-scroll">
                <div class="email-view-container dxc-thread">
                    <div class="dxc-group">
                        <div class="dxc-meta"><span class="dxc-av">${this.escapeHtml(initials || '?')}</span><span class="dxc-name">${this.escapeHtml(senderName)}</span><span class="dxc-dot" aria-hidden="true"></span><span class="dxc-time">${this.escapeHtml(date)}</span></div>
                        ${msg.email ? `<div class="dxc-mail email-sender-email">${this.escapeHtml(msg.email)}</div>` : ''}
                        <div class="dxc-bubbles"><div class="dxc-bubble email-body">${this.escapeHtml(msg.message || '')}</div></div>
                    </div>
                    ${repliesHtml}
                </div>
            </div>
            <div class="view-reply dxc-composer">
                <button type="button" class="dxc-tool" onclick="window.messagesManager.openReplyComposer('${msgId}', 'forward')" title="Videresend" aria-label="Videresend"><span class="material-symbols-outlined">forward</span></button>
                <button type="button" class="dxc-input" onclick="window.messagesManager.openReplyComposer('${msgId}', 'reply')">Skriv et svar til ${this.escapeHtml(msg.name || 'avsenderen')} …</button>
                <button type="button" class="dxc-send" onclick="window.messagesManager.openReplyComposer('${msgId}', 'reply')" title="Svar" aria-label="Svar"><span class="material-symbols-outlined">send</span></button>
            </div>
        `;
    }

    openReplyComposer(msgId, mode = 'reply') {
        const msg = this.messages.find(m => m.id === msgId);
        if (!msg) return;

        const viewEl = document.getElementById('inbox-thread-view');
        if (!viewEl) return;

        const adminEmail = window.firebaseService?.auth?.currentUser?.email || '';
        const isForward = mode === 'forward';
        const replySubject = isForward 
            ? (msg.subject ? `Fwd: ${msg.subject.replace(/^(Fwd|Re):\s*/i, '')}` : 'Fwd: Melding fra HKM')
            : (msg.subject ? `Re: ${msg.subject.replace(/^(Re|Fwd):\s*/i, '')}` : 'Re: Din henvendelse til His Kingdom Ministry');

        viewEl.innerHTML = `
            <div class="view-header composer-view-header" style="padding: 14px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <button class="mobile-back-btn" onclick="window.messagesManager.selectThread('${msgId}', 'email')" title="Tilbake til tråden" style="display: inline-flex;">
                        <span class="material-symbols-outlined" style="font-size: 20px;">arrow_back</span>
                    </button>
                    <h1 class="composer-title" style="font-size: 17.5px; font-weight: 800; margin: 0; letter-spacing: -0.01em;">
                        ${isForward ? 'Videresend e-post' : 'Svar på e-post'}
                    </h1>
                </div>
                <button onclick="window.messagesManager.selectThread('${msgId}', 'email')" class="composer-cancel-btn" style="background: none; border: none; font-size: 13.5px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 4px;">
                    <span class="material-symbols-outlined" style="font-size: 18px;">close</span> Avbryt
                </button>
            </div>
            
            <div class="composer-full-container" style="flex: 1; display: flex; flex-direction: column; overflow: hidden; height: 100%;">
                
                <!-- Fields Header -->
                <div class="composer-header-panel" style="display: flex; flex-direction: column; flex-shrink: 0;">
                    <div class="composer-field-row" style="padding: 10px 24px; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; gap: 10px; font-size: 13.5px;">
                        <span class="composer-field-label" style="font-weight: 600; width: 44px; flex-shrink: 0;">Fra:</span>
                        <select id="email-from-mode" class="composer-from-select" style="border: none; font-size: 13.5px; font-weight: 600; cursor: pointer; outline: none; padding: 2px 0;">
                            <option value="post">His Kingdom Ministry &lt;post@hiskingdomministry.no&gt;</option>
                            ${adminEmail ? `<option value="admin">${this.escapeHtml(adminEmail)}</option>` : ''}
                        </select>
                    </div>
                    <div class="composer-field-row" style="padding: 10px 24px; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; gap: 10px; font-size: 13.5px;">
                        <span class="composer-field-label" style="font-weight: 600; width: 44px; flex-shrink: 0;">Til:</span>
                        ${isForward ? `
                            <input id="email-to" class="composer-input-field" type="email" placeholder="Skriv inn e-postadresse..." value="" style="flex: 1; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; font-size: 13.5px; outline: none;">
                        ` : `
                            <span class="composer-field-value" style="font-weight: 600;">${this.escapeHtml(msg.email || '')}</span>
                            <input id="email-to" type="hidden" value="${this.escapeHtml(msg.email || '')}">
                        `}
                        <button type="button" onclick="const row = document.getElementById('cc-bcc-row'); if(row) row.style.display = row.style.display === 'none' ? 'flex' : 'none';" class="composer-cc-btn" style="background: none; border: none; font-size: 12.5px; font-weight: 600; cursor: pointer; text-decoration: underline; margin-left: auto;">Cc / Bcc</button>
                    </div>

                    <!-- Collapsible Cc / Bcc Row -->
                    <div id="cc-bcc-row" style="display: none; padding: 8px 24px; border-bottom: 1px solid #f1f5f9; gap: 12px; align-items: center;">
                        <input id="email-cc" class="composer-input-field" type="text" placeholder="Cc (kommaseparert)" style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 12px; font-size: 12.5px; outline: none;">
                        <input id="email-bcc" class="composer-input-field" type="text" placeholder="Bcc" style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 12px; font-size: 12.5px; outline: none;">
                    </div>

                    <!-- Subject Field -->
                    <div class="composer-field-row" style="padding: 10px 24px; display: flex; align-items: center; gap: 10px; font-size: 13.5px;">
                        <span class="composer-field-label" style="font-weight: 600; width: 44px; flex-shrink: 0;">Emne:</span>
                        <input id="email-subject" class="composer-subject-input" type="text" value="${this.escapeHtml(replySubject)}" style="flex: 1; border: none; font-size: 14px; font-weight: 600; outline: none; background: transparent;">
                    </div>
                </div>

                <!-- Seamless Editor Area -->
                <div
                    id="inbox-reply-text"
                    class="reply-editor"
                    contenteditable="true"
                    role="textbox"
                    aria-multiline="true"
                    data-placeholder="${isForward ? 'Skriv en melding for videresending...' : 'Skriv svar her...'}"
                    style="padding: 24px; flex: 1; font-size: 15px; line-height: 1.65; outline: none; border: none; overflow-y: auto;">${isForward ? `<br><br><div style="border-left: 2px solid #cbd5e1; padding-left: 12px; color: #64748b; margin-top: 12px;"><strong>---------- Videresendt melding ----------</strong><br><strong>Fra:</strong> ${this.escapeHtml(msg.name || '')} &lt;${this.escapeHtml(msg.email || '')}&gt;<br><strong>Emne:</strong> ${this.escapeHtml(msg.subject || '')}<br><br>${this.escapeHtml(msg.message || '')}</div>` : ''}</div>

                <div class="reply-attachments" id="inbox-reply-attachments" style="padding: 0 24px 8px;"></div>

                <!-- Bottom Toolbar & Send Button -->
                <div class="reply-toolbar" style="padding: 12px 24px; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
                    <div class="reply-actions" style="display: flex; gap: 8px; align-items: center;">
                        <button type="button" class="reply-tool-btn" data-command="bold" title="Fet" style="font-weight: 800;">B</button>
                        <button type="button" class="reply-tool-btn" data-command="italic" title="Kursiv" style="font-style: italic; font-weight: 700;">I</button>
                        <button type="button" class="reply-tool-btn" data-command="underline" title="Understrek" style="text-decoration: underline; font-weight: 700;">U</button>
                        <button type="button" class="reply-tool-btn" data-command="insertUnorderedList" title="Punktliste"><span class="material-symbols-outlined" style="font-size: 18px;">format_list_bulleted</span></button>
                        <button type="button" class="reply-tool-btn" data-emoji-toggle title="Emoji"><span class="material-symbols-outlined" style="font-size: 18px;">mood</span></button>
                        <label class="reply-tool-btn" title="Vedlegg" style="cursor: pointer; display: inline-flex; align-items: center; margin: 0;">
                            <span class="material-symbols-outlined" style="font-size: 18px;">attach_file</span>
                            <input type="file" id="inbox-image-upload" multiple hidden>
                        </label>
                    </div>
                    
                    <button class="btn btn-primary" id="inbox-send-btn" style="background: linear-gradient(135deg, #d17d39, #bd4f2a); color: #ffffff; border: none; padding: 9px 24px; border-radius: 999px; font-weight: 700; font-size: 13.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(209, 125, 57, 0.3); transition: all 0.2s; flex-shrink: 0;">
                        Send e-post
                    </button>
                </div>
                
                <div class="reply-emoji-panel" id="inbox-emoji-panel" hidden style="padding: 10px 24px;">
                    ${['😀','😊','🙏','❤️','🔥','🙌','👍','🎉','✨','☀️','📌','📷','🎥'].map(emoji => `<button type="button" data-emoji="${emoji}">${emoji}</button>`).join('')}
                </div>
                <div id="inbox-reply-status" style="padding: 0 24px 8px; font-size: 13px; font-weight: 600;"></div>
            </div>
        `;

        const replyArea = document.getElementById('inbox-reply-text');
        const sendBtn = document.getElementById('inbox-send-btn');
        if (replyArea && sendBtn) {
            this.replyAttachments = [];
            this.setupRichReplyComposer(replyArea);
            sendBtn.onclick = () => this.sendReply();
            replyArea.focus();
        }
    }

    async sendReply() {
        if (this.isSendingReply) return;
        
        const replyArea = document.getElementById('inbox-reply-text');
        const html = this.sanitizeRichHtml(replyArea?.innerHTML || '').trim();
        const attachments = Array.isArray(this.replyAttachments) ? this.replyAttachments : [];
        const text = this.getReplyPlainText(html, attachments);
        if (!text) return;

        this.isSendingReply = true;
        const statusEl = document.getElementById('inbox-reply-status');
        if (statusEl) {
            statusEl.style.color = '#3b82f6';
            statusEl.textContent = 'Sender e-post...';
        }

        try {
            if (this.activeThreadType === 'chat') {
                const chatId = this.activeThreadId;
                
                await window.firebaseService.db
                    .collection('visitorChats')
                    .doc(chatId)
                    .collection('messages')
                    .add({
                        sender: 'agent',
                        source: 'google_chat',
                        text,
                        html,
                        attachments,
                        agentName: this._agentName(),
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        adminOrigin: 'admin_dashboard'
                    });

                await window.firebaseService.db
                    .collection('visitorChats')
                    .doc(chatId)
                    .set({
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                        lastAgentMessageAt: firebase.firestore.FieldValue.serverTimestamp(),
                        agentLastReadAt: firebase.firestore.FieldValue.serverTimestamp(),
                        agentTypingAt: null,
                        lastMessage: { sender: 'agent', text: String(text || '').slice(0, 300), at: firebase.firestore.FieldValue.serverTimestamp() },
                        lastTargetMode: 'google_chat',
                        requestHuman: true
                    }, { merge: true });

                replyArea.innerHTML = '';
                this.replyAttachments = [];
                this.renderReplyAttachments();
                if (statusEl) statusEl.textContent = 'Sendt!';
                setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 2000);
            } else if (this.activeThreadType === 'email') {
                const to = document.getElementById('email-to')?.value.trim() || '';
                const cc = document.getElementById('email-cc')?.value.trim() || '';
                const bcc = document.getElementById('email-bcc')?.value.trim() || '';
                const subject = document.getElementById('email-subject')?.value.trim() || '';
                const fromMode = document.getElementById('email-from-mode')?.value || 'post';

                if (!to || !subject) {
                    if (statusEl) statusEl.textContent = 'Mottaker og emne må fylles ut.';
                    return;
                }

                const user = window.firebaseService?.auth?.currentUser;
                const idToken = user ? await user.getIdToken(true) : '';
                const response = await fetch('https://us-central1-his-kingdom-ministry.cloudfunctions.net/sendInboxEmail', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${idToken}`
                    },
                    body: JSON.stringify({
                        messageId: this.activeThreadId,
                        to,
                        cc,
                        bcc,
                        subject,
                        text,
                        html,
                        attachments,
                        fromMode,
                        fromName: fromMode === 'admin' ? (this.currentAdminEmail || 'HKM Team') : 'His Kingdom Ministry'
                    })
                });

                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.success) {
                    throw new Error(result.error || `Serverfeil (HTTP ${response.status}) ved sending av e-post.`);
                }

                // Update local thread message replies
                const activeMsg = this.messages.find(m => m.id === this.activeThreadId);
                if (activeMsg) {
                    if (!activeMsg.replies) activeMsg.replies = [];
                    activeMsg.replies.push({
                        to,
                        fromName: fromMode === 'admin' ? (this.currentAdminEmail || 'HKM Team') : 'His Kingdom Ministry',
                        text,
                        html,
                        sentByEmail: user?.email || '',
                        sentAt: new Date().toISOString()
                    });
                    activeMsg.status = 'besvart';
                }

                replyArea.innerHTML = '';
                this.replyAttachments = [];
                this.renderReplyAttachments();
                
                // Re-render email view to instantly show the sent reply in the thread list!
                await this.renderEmailView(this.activeThreadId);
                
                const newStatusEl = document.getElementById('inbox-reply-status');
                if (newStatusEl) {
                    newStatusEl.style.color = '#16a34a';
                    newStatusEl.textContent = 'E-post sendt!';
                }
                setTimeout(() => { 
                    const s = document.getElementById('inbox-reply-status');
                    if (s) s.textContent = ''; 
                }, 3000);
                
                this.updateBadges();
                this.updateBadges();
                this.renderThreadList();
            }
        } catch (err) {
            console.error("Error sending reply:", err);
            if (statusEl) {
                statusEl.style.color = '#ef4444';
                statusEl.textContent = 'Feil ved sending: ' + (err.message || 'Ukjent feil');
            }
        } finally {
            this.isSendingReply = false;
        }
    }

    async markAsRead(id) {
        try {
            await window.firebaseService.db.collection('contactMessages').doc(id).update({
                status: 'lest',
                readAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            this.messages = this.messages.map(m => m.id === id ? { ...m, status: 'lest' } : m);
            this.unifiedThreads = (this.unifiedThreads || []).map(m => m.id === id ? { ...m, status: 'lest' } : m);
            this.updateBadges();
            this.renderThreadList();
        } catch (err) {
            console.error("Error marking read:", err);
        }
    }

    async renderPushView(id) {
        const viewEl = document.getElementById('inbox-thread-view');
        if (!viewEl) return;

        let push = this.pushNotifications.find(p => p.id === id) || this.unifiedThreads.find(p => p.id === id);
        if (!push && window.firebaseService?.db) {
            try {
                const doc = await window.firebaseService.db.collection('push_log').doc(id).get();
                if (doc.exists) {
                    push = { id: doc.id, type: 'push', ...doc.data() };
                    this.pushNotifications.push(push);
                }
            } catch (e) {
                console.error("Error fetching push log doc:", e);
            }
        }
        if (!push) {
            viewEl.innerHTML = '<div style="padding: 24px; color: #ef4444; font-weight: 600; text-align: center;">Kunne ikke finne eller laste denne push-varslingen.</div>';
            return;
        }

        const time = (push.sentAt || push.createdAt)?.toDate?.() || new Date(push.sentAt || push.createdAt || 0);
        
        viewEl.innerHTML = `
            <div class="message-detail">
                <div class="message-detail-header" style="padding: 16px 20px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                        <div style="display:flex; align-items:center; gap:12px; min-width:0; flex:1; margin-right:12px;">
                            <button class="mobile-back-btn" onclick="window.messagesManager.closeMobileThread()" title="Tilbake til meldinger">
                                <span class="material-symbols-outlined" style="font-size: 20px;">arrow_back</span>
                            </button>
                            <div style="min-width:0; flex:1;">
                                <h2 class="message-subject" style="margin:0; font-size:18px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(push.title || 'Push-varsling')}</h2>
                                <div class="message-meta" style="margin-top:2px; font-size:13px;">
                                    <span>Sendt av: ${this.escapeHtml(push.sentBy || 'Admin')}</span>
                                    <span class="meta-separator">•</span>
                                    <span>Målgruppe: ${this.escapeHtml(push.targetRole || 'alle')}</span>
                                    <span class="meta-separator">•</span>
                                    <span>Dato: ${time.toLocaleString('no-NO')}</span>
                                </div>
                            </div>
                        </div>
                        <button class="btn-icon delete-btn" onclick="window.messagesManager.deleteMessage('${push.id}', 'push')" style="flex-shrink:0; border-radius:50%; width:36px; height:36px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer;">
                            <span class="material-symbols-outlined" style="font-size:20px;">delete</span>
                        </button>
                    </div>
                </div>
                <div class="message-body" style="padding: 24px;">
                    <div class="message-card">
                        <div class="push-card-badge" style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px; font-weight: 700; font-size: 13px; letter-spacing: 0.5px;">
                            <span class="material-symbols-outlined" style="font-size: 20px;">send_to_mobile</span>
                            Push-varsling kampanje
                        </div>
                        <div class="push-card-title" style="font-weight: 700; font-size: 18px; margin-bottom: 12px;">${this.escapeHtml(push.title)}</div>
                        <div class="push-card-body" style="font-size: 15px; line-height: 1.7;">${this.escapeHtml(push.body)}</div>
                        ${push.link ? `<div class="push-card-link-row" style="margin-top:20px; padding-top:15px; font-size: 13px;"><span style="margin-right:8px;" class="push-card-link-label">Link:</span><a href="${push.link}" target="_blank" style="color:var(--inbox-orange); text-decoration:none; font-weight:600;">${push.link}</a></div>` : ''}
                    </div>
                    <p class="push-note" style="font-size: 13px; font-style: italic; margin-top: 16px;">Denne loggføringen viser en push-varsling som ble sendt til brukere via administrasjonspanelet.</p>
                </div>
            </div>
        `;
    }

    // Selection Methods
    toggleBulkSelectionMode() {
        this.isBulkMode = !this.isBulkMode;
        const container = document.getElementById('unified-inbox');
        const toggleBtn = document.getElementById('toggle-bulk-mode-btn');
        
        if (this.isBulkMode) {
            if (container) container.classList.add('bulk-mode-active');
            if (toggleBtn) toggleBtn.classList.add('active');
            this.updateBulkToolbar();
        } else {
            if (container) container.classList.remove('bulk-mode-active');
            if (toggleBtn) toggleBtn.classList.remove('active');
            this.selectedThreads.clear();
            this.renderThreadList();
        }
    }

    toggleThreadSelection(id, isSelected) {
        if (isSelected) {
            this.selectedThreads.add(id);
        } else {
            this.selectedThreads.delete(id);
        }
        this.updateBulkToolbar();
    }

    toggleAllThreads(isSelected) {
        const pageIds = (this._dxDesk && this._dxDesk.matches && this._dxPageIds) ? new Set(this._dxPageIds) : null;
        const threads = this.getCurrentFilteredThreads().filter(t => !pageIds || pageIds.has(t.id));
        threads.forEach(t => {
            if (isSelected) this.selectedThreads.add(t.id);
            else this.selectedThreads.delete(t.id);
        });
        this.renderThreadList();
    }

    getCurrentFilteredThreads() {
        let threads = this.unifiedThreads;
        if (this.activeFilter === 'unread') {
            threads = threads.filter(t => (t.type === 'email' && t.status !== 'lest') || (t.type === 'chat' && this._chatUnread(t)));
        } else if (this.activeFilter && this.activeFilter !== 'all') {
            threads = threads.filter(t => t.type === this.activeFilter);
        }
        return threads;
    }

    updateBulkToolbar(filtered = this.getCurrentFilteredThreads()) {
        const toolbar = document.getElementById('bulk-actions');
        const countEl = document.getElementById('selected-count');
        const selectAllCb = document.getElementById('select-all-threads');
        
        const dxDel = document.getElementById('dxm-delete');
        if (dxDel) dxDel.hidden = this.selectedThreads.size === 0;
        const dxAll = document.getElementById('dxm-select-all');
        if (dxAll) dxAll.checked = !!(this._dxPageIds && this._dxPageIds.length && this._dxPageIds.every(id => this.selectedThreads.has(id)));

        if (!toolbar || !countEl) return;

        const selectedCount = this.selectedThreads.size;
        
        if (selectedCount > 0 || this.isBulkMode) {
            toolbar.style.display = 'flex';
            requestAnimationFrame(() => toolbar.classList.add('visible'));
            countEl.textContent = `${selectedCount} valgt`;
            
            // Update select all state
            if (selectAllCb) {
                const allSelected = filtered.length > 0 && filtered.every(t => this.selectedThreads.has(t.id));
                selectAllCb.checked = allSelected;
            }
        } else {
            toolbar.classList.remove('visible');
            setTimeout(() => {
                if (!this.isBulkMode && this.selectedThreads.size === 0) {
                    toolbar.style.display = 'none';
                }
            }, 300);
            if (selectAllCb) selectAllCb.checked = false;
        }
    }

    showConfirm(title, message, confirmText = 'Slett', cancelText = 'Avbryt') {
        if (window.adminManager && typeof window.adminManager.showConfirm === 'function') {
            return window.adminManager.showConfirm(title, message, confirmText, cancelText);
        }
        return new Promise((resolve) => {
            let modal = document.getElementById('hkm-confirm-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'hkm-confirm-modal';
                modal.className = 'profile-modal';
                modal.style.cssText = `
                    display: none;
                    z-index: 999999;
                    position: fixed;
                    inset: 0;
                    background: rgba(15, 23, 42, 0.65);
                    align-items: center;
                    justify-content: center;
                    backdrop-filter: blur(8px);
                    -webkit-backdrop-filter: blur(8px);
                    font-family: 'Inter', system-ui, -apple-system, sans-serif;
                    padding: 16px;
                `;
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                const cardBg = isDark ? '#1e293b' : '#ffffff';
                const subTextColor = isDark ? '#cbd5e1' : '#475569';
                const footerBg = isDark ? '#0f172a' : '#f8fafc';
                const borderColor = isDark ? '#334155' : '#e2e8f0';

                modal.innerHTML = `
                    <div class="profile-modal-content card modern" style="max-width: 420px; width: 100%; height: auto !important; min-height: 0 !important; flex: 0 1 auto !important; margin: auto !important; padding: 0; overflow: hidden; border-radius: 20px; background: ${cardBg}; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35); display: flex; flex-direction: column; border: 1px solid ${borderColor};">
                        <div class="modal-header" style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 20px 24px; display: flex; align-items: center; gap: 14px; border-bottom: none;">
                            <div style="background: rgba(255,255,255,0.2); width: 38px; height: 38px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                <span class="material-symbols-outlined" style="font-size: 22px; color: white;">delete</span>
                            </div>
                            <h3 id="confirm-modal-title" style="margin: 0; font-size: 18px; font-weight: 700; color: white; letter-spacing: -0.01em;">${this.escapeHtml(title)}</h3>
                        </div>
                        <div class="modal-body" style="padding: 24px; font-size: 15px; line-height: 1.5; color: ${subTextColor};">
                            <p id="confirm-modal-message" style="margin: 0; font-weight: 500;">${this.escapeHtml(message)}</p>
                        </div>
                        <div class="modal-footer" style="padding: 16px 24px; background: ${footerBg}; display: flex; justify-content: flex-end; gap: 12px; border-top: 1px solid ${borderColor};">
                            <button id="confirm-modal-cancel" type="button" class="btn-secondary" style="padding: 10px 20px; border-radius: 10px; font-weight: 600; cursor: pointer; transition: all 0.2s; border: 1px solid ${borderColor}; background: transparent; color: ${subTextColor}; font-size: 14px;">${cancelText}</button>
                            <button id="confirm-modal-confirm" type="button" class="btn-primary" style="padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; transition: all 0.2s; background: #ef4444; color: white; border: none; font-size: 14px; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.25);">${confirmText}</button>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);
            }

            const titleEl = modal.querySelector('#confirm-modal-title');
            const messageEl = modal.querySelector('#confirm-modal-message');
            const confirmBtn = modal.querySelector('#confirm-modal-confirm');
            const cancelBtn = modal.querySelector('#confirm-modal-cancel');
            const headerEl = modal.querySelector('.modal-header');

            if (titleEl) titleEl.textContent = title;
            if (messageEl) messageEl.textContent = message;
            if (cancelBtn) {
                cancelBtn.style.display = cancelText ? 'block' : 'none';
                cancelBtn.textContent = cancelText;
            }
            if (confirmBtn) {
                confirmBtn.textContent = confirmText;
                if (/slett/i.test(confirmText) || /slett/i.test(title)) {
                    confirmBtn.style.background = '#ef4444';
                    if (headerEl) headerEl.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
                } else {
                    const orangeGradient = 'linear-gradient(135deg, #d17d39 0%, #bd4f2a 100%)';
                    confirmBtn.style.background = orangeGradient;
                    if (headerEl) headerEl.style.background = orangeGradient;
                }
            }

            const cleanup = () => {
                modal.style.display = 'none';
                if (confirmBtn) confirmBtn.onclick = null;
                if (cancelBtn) cancelBtn.onclick = null;
            };

            if (confirmBtn) {
                confirmBtn.onclick = (e) => {
                    e.preventDefault();
                    cleanup();
                    resolve(true);
                };
            }

            if (cancelBtn) {
                cancelBtn.onclick = (e) => {
                    e.preventDefault();
                    cleanup();
                    resolve(false);
                };
            }

            modal.style.display = 'flex';
        });
    }

    async deleteSelectedThreads() {
        const count = this.selectedThreads.size;
        if (count === 0) return;

        const confirmText = count === 1 
            ? "Er du sikker på at du vil slette denne meldingen?" 
            : `Er du sikker på at du vil slette ${count} valgte meldinger?`;

        const confirmed = await this.showConfirm("Slett meldinger", confirmText, "Slett", "Avbryt");
        if (!confirmed) return;

        const btn = document.getElementById('bulk-delete-btn');
        const originalText = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="material-symbols-outlined rotating">sync</span> Sletter...';
        }

        try {
            const promises = [];
            this.selectedThreads.forEach(id => {
                const thread = this.unifiedThreads.find(t => t.id === id);
                if (thread) {
                    promises.push(this.performDelete(thread.id, thread.type));
                }
            });

            await Promise.all(promises);
            window.showToast?.(`Slettet ${count} meldinger`, 'success');
            
            this.selectedThreads.clear();
            await this.loadUnifiedInbox();
            this.closeMobileThread();

        } catch (error) {
            console.error("Bulk delete error:", error);
            window.showToast?.("Kunne ikke slette alle meldinger", 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalText;
            }
        }
    }

    async deleteMessage(id, type) {
        const confirmed = await this.showConfirm("Slett melding", "Er du sikker på at du vil slette denne meldingen?", "Slett", "Avbryt");
        if (!confirmed) return;
        
        try {
            await this.performDelete(id, type);
            window.showToast?.("Melding slettet", 'success');
            
            this.selectedThreads.delete(id);
            await this.loadUnifiedInbox();
            this.closeMobileThread();
            
        } catch (error) {
            console.error("Delete error:", error);
            window.showToast?.("Kunne ikke slette meldingen", 'error');
        }
    }

    async performDelete(id, type) {
        let collection = '';
        if (type === 'email') collection = 'contactMessages';
        else if (type === 'chat') collection = 'visitorChats';
        else if (type === 'push') collection = 'push_log';

        if (!collection) return;

        await window.firebaseService.db.collection(collection).doc(id).delete();
    }

    copyChatId(id) {
        navigator.clipboard.writeText(id).then(() => {
            alert('Chat-ID kopiert til utklippstavlen');
        });
    }

    async markAllAsRead() {
        try {
            if (!window.firebaseService?.db) return;
            const db = window.firebaseService.db;

            // 1. Mark ALL contactMessages with status == 'ny' as read in Firestore
            const nySnap = await db.collection('contactMessages').where('status', '==', 'ny').get();
            if (!nySnap.empty) {
                const batch = db.batch();
                nySnap.forEach(doc => {
                    batch.update(doc.ref, { status: 'lest', readAt: firebase.firestore.FieldValue.serverTimestamp() });
                });
                await batch.commit();
            }

            // Update local memory states
            this.messages.forEach(m => m.status = 'lest');
            this.unifiedThreads.forEach(t => { if (t.type === 'email') t.status = 'lest'; });

            // 2. Mark ALL unread user_notifications in Firestore as read
            const notifSnap = await db.collection('user_notifications').where('read', '==', false).get();
            if (!notifSnap.empty) {
                const batch = db.batch();
                notifSnap.forEach(doc => {
                    batch.update(doc.ref, { read: true });
                });
                await batch.commit();
            }

            this.unreadInboxMessages = 0;
            this.unreadUserNotifications = 0;
            this.updateAdminBell();
            this.updateBadges();
            this.renderThreadList();
            if (window.adminHeaderInstance) window.adminHeaderInstance.updateNotifications();
        } catch (err) {
            console.error("Error marking all as read:", err);
        }
    }

    updateBadges() {
        const unreadEmails = this.messages.filter(m => m.status !== 'lest').length;
        const unreadChats = this.visitorChats.filter(c => this._chatUnread(c)).length;
        const totalUnread = unreadEmails + unreadChats;

        const badgeAll = document.getElementById('badge-all');
        const badgeUnread = document.getElementById('badge-unread');

        if (badgeAll) {
            badgeAll.textContent = this.unifiedThreads.length;
            badgeAll.style.display = this.unifiedThreads.length > 0 ? 'inline-block' : 'none';
        }
        if (badgeUnread) {
            badgeUnread.textContent = totalUnread;
            badgeUnread.style.display = totalUnread > 0 ? 'inline-block' : 'none';
        }
    }

    handleSearch(query) {
        this.mailPage = 0;
        const q = query.toLowerCase();
        const filtered = this.unifiedThreads.filter(t => {
            let name = '';
            let preview = '';
            
            if (t.type === 'email') {
                name = t.name || '';
                preview = t.subject || '';
            } else if (t.type === 'chat') {
                name = t.visitorName || '';
                preview = t.lastMessage?.text || '';
            } else if (t.type === 'push') {
                name = 'Kampanje: ' + (t.sentBy || 'Admin');
                preview = t.title || t.body || '';
            }
            
            return name.toLowerCase().includes(q) || preview.toLowerCase().includes(q);
        });
        this.renderThreadList(filtered);
    }

    formatTime(date) {
        const now = new Date();
        const diff = now - date;
        const oneDay = 24 * 60 * 60 * 1000;

        if (diff < oneDay && now.getDate() === date.getDate()) {
            return date.toLocaleTimeString('no-NO', { hour: '2-digit', minute: '2-digit' });
        } else if (diff < oneDay * 7) {
            return date.toLocaleDateString('no-NO', { weekday: 'short' });
        } else {
            return date.toLocaleDateString('no-NO', { day: 'numeric', month: 'short' });
        }
    }

    resetPushForm() {
        const form = document.getElementById('inbox-push-form');
        if (form) form.reset();
        const selection = document.getElementById('inbox-push-user-selection');
        if (selection) selection.style.display = 'none';
        const status = document.getElementById('inbox-push-status');
        if (status) status.textContent = '';
    }

    // ---- Mottakerforslag (kontakter + brukere) ----
    async _loadRecipients() {
        if (this._recipients) return this._recipients;
        const db = window.firebaseService?.db;
        const map = new Map();
        const add = (name, email, uid) => {
            const e = String(email || '').trim().toLowerCase();
            if (!e || !e.includes('@')) return;
            const prev = map.get(e) || {};
            map.set(e, { email: e, name: prev.name || String(name || '').trim(), uid: prev.uid || uid || '' });
        };
        try {
            const [contacts, users] = await Promise.all([
                db.collection('contacts').get().catch(() => null),
                db.collection('users').get().catch(() => null)
            ]);
            if (contacts) contacts.forEach(d => { const c = d.data() || {}; add(c.displayName || [c.firstName, c.lastName].filter(Boolean).join(' '), c.email); });
            if (users) users.forEach(d => { const u = d.data() || {}; add(u.displayName || [u.firstName, u.lastName].filter(Boolean).join(' '), u.email, d.id); });
        } catch (e) { console.warn('[inbox] mottakere', e); }
        this._recipients = Array.from(map.values()).sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email, 'no'));
        return this._recipients;
    }

    _matchRecipients(list, q, limit = 8) {
        const s = String(q || '').trim().toLowerCase();
        if (!s) return [];
        return list.filter(r => (r.name || '').toLowerCase().includes(s) || r.email.includes(s)).slice(0, limit);
    }

    // Kobler et tekstfelt til en forslagsliste. onPick(r) kalles når et forslag velges.
    _attachSuggest(input, getList, onPick) {
        if (!input || input.__dxSuggest) return;
        input.__dxSuggest = true;
        const box = document.createElement('div');
        box.className = 'dx-suggest';
        box.hidden = true;
        input.insertAdjacentElement('afterend', box);
        let items = [], idx = -1;
        const close = () => { box.hidden = true; idx = -1; };
        const paint = () => {
            box.innerHTML = items.map((r, i) => `<button type="button" class="dx-suggest-item${i === idx ? ' is-active' : ''}" data-i="${i}">
                <span class="dx-suggest-av" style="background:${this._dxcColor(r.name || r.email)}">${this.escapeHtml(((r.name || r.email).trim()[0] || '?').toUpperCase())}</span>
                <span class="dx-suggest-text"><strong>${this.escapeHtml(r.name || r.email)}</strong>${r.name ? `<small>${this.escapeHtml(r.email)}</small>` : ''}</span>
            </button>`).join('');
            box.hidden = !items.length;
        };
        const pick = (r) => { close(); onPick(r); };
        input.setAttribute('autocomplete', 'off');
        input.addEventListener('input', async () => {
            const list = await getList();
            items = this._matchRecipients(list, input.value);
            idx = items.length ? 0 : -1;
            paint();
        });
        input.addEventListener('keydown', (e) => {
            if (box.hidden) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); paint(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); paint(); }
            else if (e.key === 'Enter' && idx >= 0) { e.preventDefault(); pick(items[idx]); }
            else if (e.key === 'Escape') close();
        });
        box.addEventListener('mousedown', (e) => {
            const b = e.target.closest('.dx-suggest-item');
            if (!b) return;
            e.preventDefault();
            pick(items[Number(b.dataset.i)]);
        });
        input.addEventListener('blur', () => setTimeout(close, 120));
    }

    openComposeModal() {
        let wrap = document.getElementById('dx-compose');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.id = 'dx-compose';
            wrap.className = 'dx-compose';
            wrap.innerHTML = `
                <div class="dx-compose-backdrop" data-close></div>
                <form class="dx-compose-card" novalidate>
                    <div class="dx-compose-head"><h3>Ny e-post</h3><button type="button" class="dxc-round-btn" data-close title="Lukk" aria-label="Lukk"><span class="material-symbols-outlined">close</span></button></div>
                    <div class="dx-compose-body">
                        <label class="dx-compose-field"><span>Til</span><div class="dx-suggest-wrap"><input type="text" id="dx-compose-to" placeholder="Skriv navn eller e-post"></div></label>
                        <label class="dx-compose-field"><span>Emne</span><input type="text" id="dx-compose-subject"></label>
                        <label class="dx-compose-field"><span>Fra</span><select id="dx-compose-from"><option value="post">His Kingdom Ministry</option><option value="admin">Meg (${this.escapeHtml(this.currentAdminEmail || 'admin')})</option></select></label>
                        <textarea id="dx-compose-text" rows="10" placeholder="Skriv meldingen din her …"></textarea>
                        <p class="dx-compose-status" id="dx-compose-status" role="status"></p>
                    </div>
                    <div class="dx-compose-foot"><button type="button" class="dxt-btn-ghost" data-close>Avbryt</button><button type="submit" class="dxt-btn-primary">Send</button></div>
                </form>`;
            document.body.appendChild(wrap);
            wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) this.closeComposeModal(); });
            document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wrap.hidden) this.closeComposeModal(); });
            const to = wrap.querySelector('#dx-compose-to');
            this._attachSuggest(to, () => this._loadRecipients(), (r) => { to.value = r.email; wrap.querySelector('#dx-compose-subject').focus(); });
            wrap.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); this.sendComposedEmail(); });
        }
        wrap.hidden = false;
        document.body.classList.add('dx-compose-open');
        wrap.querySelector('#dx-compose-status').textContent = '';
        this._loadRecipients();
        setTimeout(() => wrap.querySelector('#dx-compose-to').focus(), 30);
    }

    closeComposeModal() {
        const wrap = document.getElementById('dx-compose');
        if (wrap) wrap.hidden = true;
        document.body.classList.remove('dx-compose-open');
    }

    async sendComposedEmail() {
        const wrap = document.getElementById('dx-compose');
        if (!wrap || this._composeSending) return;
        const to = wrap.querySelector('#dx-compose-to').value.trim();
        const subject = wrap.querySelector('#dx-compose-subject').value.trim();
        const text = wrap.querySelector('#dx-compose-text').value.trim();
        const fromMode = wrap.querySelector('#dx-compose-from').value;
        const status = wrap.querySelector('#dx-compose-status');
        if (!to || !subject || !text) { status.dataset.state = 'error'; status.textContent = 'Fyll ut mottaker, emne og melding.'; return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { status.dataset.state = 'error'; status.textContent = 'Skriv en gyldig e-postadresse, eller velg et forslag.'; return; }
        this._composeSending = true;
        const btn = wrap.querySelector('button[type="submit"]');
        btn.disabled = true;
        status.dataset.state = 'info';
        status.textContent = 'Sender …';
        try {
            const user = window.firebaseService?.auth?.currentUser;
            const idToken = user ? await user.getIdToken(true) : '';
            const html = this.escapeHtml(text).replace(/\n/g, '<br>');
            const response = await fetch('https://us-central1-his-kingdom-ministry.cloudfunctions.net/sendInboxEmail', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${idToken}` },
                body: JSON.stringify({ to, subject, text, html, attachments: [], fromMode,
                    fromName: fromMode === 'admin' ? (this.currentAdminEmail || 'HKM Team') : 'His Kingdom Ministry' })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.error || `Serverfeil (HTTP ${response.status}).`);
            status.dataset.state = 'ok';
            status.textContent = 'E-post sendt.';
            wrap.querySelector('form').reset();
            setTimeout(() => this.closeComposeModal(), 900);
        } catch (err) {
            status.dataset.state = 'error';
            status.textContent = 'Kunne ikke sende: ' + (err.message || 'ukjent feil');
        } finally {
            this._composeSending = false;
            btn.disabled = false;
        }
    }

    // Velg mottakere for push: skriv navn eller e-post og velg fra forslagene. Valgte vises som brikker.
    async renderUserSelection(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '<div class="loader"></div>';
        let users = [];
        try {
            const snap = await window.firebaseService.db.collection('users').get();
            users = snap.docs.map(doc => {
                const d = doc.data() || {};
                return { uid: doc.id, email: String(d.email || '').toLowerCase(), name: d.displayName || [d.firstName, d.lastName].filter(Boolean).join(' ') || '' };
            });
        } catch (err) {
            console.error("Error loading users:", err);
            container.innerHTML = '<p>Feil ved lasting av brukere.</p>';
            return;
        }
        if (!users.length) { container.innerHTML = '<p>Ingen brukere funnet.</p>'; return; }
        container.classList.add('dx-pick');
        container.innerHTML = `
            <div class="dx-pick-chips"></div>
            <div class="dx-suggest-wrap"><input type="text" class="dx-pick-input" placeholder="Skriv navn eller e-post"></div>
            <div class="dx-pick-boxes" hidden>${users.map(u => `<input type="checkbox" class="inbox-user-select user-select-checkbox" value="${this.escapeHtml(u.uid)}">`).join('')}</div>`;
        const chips = container.querySelector('.dx-pick-chips');
        const input = container.querySelector('.dx-pick-input');
        const box = (uid) => Array.from(container.querySelectorAll('.dx-pick-boxes input')).find(i => i.value === uid);
        const paint = () => {
            const chosen = users.filter(u => box(u.uid)?.checked);
            chips.innerHTML = chosen.map(u => `<span class="dx-chip">${this.escapeHtml(u.name || u.email || u.uid)}<button type="button" data-uid="${this.escapeHtml(u.uid)}" aria-label="Fjern">×</button></span>`).join('');
        };
        chips.addEventListener('click', (e) => {
            const b = e.target.closest('button[data-uid]');
            if (!b) return;
            const cb = box(b.dataset.uid);
            if (cb) cb.checked = false;
            paint();
        });
        const available = async () => users.filter(u => !box(u.uid)?.checked).map(u => ({ ...u, email: u.email || u.uid }));
        this._attachSuggest(input, available, (r) => {
            const cb = box(r.uid);
            if (cb) cb.checked = true;
            input.value = '';
            paint();
            input.focus();
        });
        paint();
    }

    async handlePushSubmit(e) {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        const statusEl = document.getElementById('push-status');
        
        const originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="material-symbols-outlined rotating">sync</span> Sender...';
        statusEl.textContent = 'Forbereder utsendelse...';
        statusEl.className = 'status-message info';

        try {
            const user = window.firebaseService.auth.currentUser;
            if (!user) throw new Error('Du må være logget inn.');

            const idToken = await user.getIdToken();
            const targetRole = document.getElementById('push-target-role').value;
            const title = document.getElementById('push-title').value;
            const body = document.getElementById('push-body').value;
            const link = document.getElementById('push-click-action').value;

            let payload = { targetRole, title, body, click_action: link };

            if (targetRole === 'selected') {
                const selectionRoot = document.getElementById('push-user-selection') || document;
                const selectedIds = Array.from(
                    selectionRoot.querySelectorAll('.user-select-checkbox:checked, .inbox-user-select:checked')
                ).map(cb => cb.value);
                if (selectedIds.length === 0) throw new Error("Velg minst én bruker.");
                payload.selectedUserIds = selectedIds;
            }

            // 1. Save to user_notifications (in-app)
            let targetUsers = [];
            const allUsersSnap = await window.firebaseService.db.collection('users').get();
            allUsersSnap.forEach(doc => {
                const data = doc.data();
                if (targetRole === 'all') targetUsers.push(doc.id);
                else if (targetRole === 'medlem' && data.role === 'medlem') targetUsers.push(doc.id);
                else if (targetRole === 'selected' && payload.selectedUserIds?.includes(doc.id)) targetUsers.push(doc.id);
            });

            if (targetUsers.length > 0) {
                const batch = window.firebaseService.db.batch();
                targetUsers.forEach(uid => {
                    const ref = window.firebaseService.db.collection('user_notifications').doc();
                    batch.set(ref, {
                        userId: uid,
                        title,
                        body,
                        type: 'push',
                        link,
                        read: false,
                        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
                    });
                });
                await batch.commit();
            }

            // 2. Call FCM Cloud Function
            let phoneDeliveryStatus = {
                ok: true,
                message: 'Push-varsling er sendt!'
            };

            try {
                const response = await fetch('https://sendpushnotification-42bhgdjkcq-uc.a.run.app', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${idToken}` },
                    body: JSON.stringify(payload)
                });

                const result = await response.json().catch(() => ({}));
                if (!response.ok || result.success === false) {
                    const reason = result.error || result.message || 'Telefon-push kunne ikke leveres.';
                    phoneDeliveryStatus = {
                        ok: false,
                        message: `Varslet ble lagret i appen, men ikke sendt til telefon: ${reason}`
                    };
                    console.warn("Cloud Function reported error, but notification was saved in-app.", result);
                } else {
                    phoneDeliveryStatus.message = result.message || phoneDeliveryStatus.message;
                }
            } catch (fcmErr) {
                console.warn("FCM failed:", fcmErr);
                phoneDeliveryStatus = {
                    ok: false,
                    message: 'Varslet ble lagret i appen, men telefon-push feilet. Prøv igjen eller sjekk at brukeren har aktivert push på enheten.'
                };
            }

            // 3. Log to push_log
            await window.firebaseService.db.collection('push_log').add({
                title,
                body,
                targetRole,
                link,
                sentBy: user.email || 'Admin',
                sentAt: window.firebase.firestore.FieldValue.serverTimestamp()
            });

            statusEl.textContent = phoneDeliveryStatus.message;
            statusEl.className = phoneDeliveryStatus.ok ? 'status-message success' : 'status-message warning';
            e.target.reset();
            
            // Refresh log
            await this.loadUnifiedInbox();
            this.loadActivityLog('all');

        } catch (error) {
            console.error("Push send error:", error);
            statusEl.textContent = error.message;
            statusEl.className = 'status-message error';
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    }

    initPushDashboard() {
        const form = document.getElementById('push-notification-form');
        if (form) {
            form.onsubmit = (e) => this.handlePushSubmit(e);
        }
        
        const targetRole = document.getElementById('push-target-role');
        if (targetRole) {
            targetRole.onchange = (e) => {
                const selection = document.getElementById('push-user-selection');
                if (e.target.value === 'selected') {
                    this.renderUserSelection('push-user-selection');
                    selection.style.display = 'block';
                } else {
                    selection.style.display = 'none';
                }
            };
        }

        // Filters
        document.querySelectorAll('.log-filter-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.log-filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.loadActivityLog(btn.dataset.filter);
            };
        });

        this.loadActivityLog('all');
    }

    async loadActivityLog(filter = 'all') {
        const container = document.getElementById('activity-log-list');
        if (!container) return;
        
        container.innerHTML = '<div class="loader">Laster...</div>';
        
        // Ensure data is loaded
        if (this.unifiedThreads.length === 0) {
            await this.loadUnifiedInbox();
        }

        let filtered = this.unifiedThreads;
        if (filter === 'push') filtered = this.pushNotifications;
        else if (filter === 'chat') filtered = this.visitorChats;
        else if (filter === 'message') filtered = this.messages;

        if (filtered.length === 0) {
            container.innerHTML = '<p style="padding: 20px; color: var(--text-muted); font-size: 14px;">Ingen aktiviteter funnet.</p>';
            return;
        }

        container.innerHTML = filtered.map(item => {
            let icon = 'campaign';
            let color = '#d17d39';
            let bg = '#fff7ed';
            let title = '';
            let meta = '';
            
            if (item.type === 'push') {
                title = item.title || 'Push-varsling';
                meta = `${item.body || ''} · Til: ${item.targetRole === 'all' ? 'Alle Brukere' : item.targetRole} · Sendt av ${item.sentBy || 'Admin'}`;
            } else if (item.type === 'email') {
                icon = 'mail';
                color = '#10b981';
                bg = '#f0fdf4';
                title = `E-post fra ${item.name || 'Ukjent'}`;
                meta = item.subject || item.message || '';
            } else if (item.type === 'chat') {
                icon = 'forum';
                color = '#2563eb';
                bg = '#eff6ff';
                title = `Chat med ${item.visitorName || 'Anonym'}`;
                meta = item.lastMessage?.text || 'Ingen meldinger';
            }

            const date = (item.updatedAt || item.createdAt || item.sentAt)?.toDate?.() || new Date(item.updatedAt || item.createdAt || item.sentAt || 0);
            
            return `
                <div class="log-item" onclick="${item.type !== 'push' ? `window.messagesManager.selectThread('${item.id}', '${item.type}')` : ''}" style="cursor: ${item.type !== 'push' ? 'pointer' : 'default'}; transition: all 0.2s ease;">
                    <div class="log-item-icon" style="background: ${bg}; color: ${color}; width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                        <span class="material-symbols-outlined" style="font-size: 22px;">${icon}</span>
                    </div>
                    <div class="log-item-content" style="flex: 1;">
                        <div class="log-item-title" style="display: flex; justify-content: space-between; align-items: center; font-weight: 700; color: #0f172a; font-size: 14px;">
                            <span>${this.escapeHtml(title)}</span>
                            ${item.type !== 'push' ? `<span style="font-size: 11px; color: #d17d39; font-weight: 700; display: inline-flex; align-items: center; gap: 2px;">Åpne <span class="material-symbols-outlined" style="font-size: 14px;">arrow_forward</span></span>` : ''}
                        </div>
                        <div class="log-item-meta" style="font-size: 13px; color: #64748b; margin-top: 2px; line-height: 1.4;">${this.escapeHtml(meta)}</div>
                        <div class="log-item-date" style="font-size: 12px; color: #94a3b8; margin-top: 6px; font-weight: 500;">${this.formatTime(date)}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
}

// Global instance
window.messagesManager = new MessagesManager();
