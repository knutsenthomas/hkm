// ===================================
// Public Content Manager (Global version)
// ===================================

import { InteractionsManager } from './interactions.js';

window.hkmTx = window.hkmTx || function (no, en, es) { const l = (document.documentElement.lang || 'no').slice(0, 2); return l === 'en' ? en : l === 'es' ? (es == null ? en : es) : no; };
const pageCache = new Map();
const protectMediaHtml = (html) => {
    if (window.SitePrivacy?.protectMediaHtml) return window.SitePrivacy.protectMediaHtml(html);
    if (typeof html !== 'string' || !/<iframe\b/i.test(html)) return html;
    // Fail closed if the early consent controller could not load.
    const template = document.createElement('template');
    template.innerHTML = html;
    template.content.querySelectorAll('iframe').forEach(frame => {
        for (const attribute of ['src', 'srcdoc']) {
            if (frame.hasAttribute(attribute)) {
                frame.setAttribute(`data-privacy-${attribute}`, frame.getAttribute(attribute));
                frame.removeAttribute(attribute);
            }
        }
    });
    return template.innerHTML;
};


function buildCourseEventTranslations(course, lesson, index) {
    const out = {};
    const tr = (course && course.translations) || {};
    const words = { en: ['Lesson', 'HKM Online / Course'], es: ['Lección', 'HKM Online / Curso'] };
    Object.keys(words).forEach((lang) => {
        const loc = tr[lang];
        if (!loc) return;
        const l = (Array.isArray(loc.lessons) ? loc.lessons : []).find(x => x && lesson && x.id === lesson.id) || {};
        const courseTitle = loc.title || course.title || '';
        const lessonTitle = l.title || `${words[lang][0]} ${index + 1}`;
        const desc = l.description || loc.description || '';
        out[lang] = { title: courseTitle ? `${courseTitle} – ${lessonTitle}` : lessonTitle, description: desc, excerpt: desc, location: words[lang][1] };
    });
    return Object.keys(out).length ? out : undefined;
}

class ContentManager {
    constructor() {
        this.pageId = this.detectPageId();
        this.currentDate = new Date();
        this._renderHtmlSignatures = new Map();
        this._errorNoticeTimestamps = new Map();

        // Tag body with page-specific class (e.g. page-index, page-om-oss)
        const body = document.body;
        if (body && this.pageId) {
            body.classList.add(`page-${this.pageId}`);
        }

        this.ensureResponsiveHeroTitleStyles();

        this.cachedHeroSlides = null;
        this.lastDeviceType = window.innerWidth < 768 ? 'mobile' : 'desktop';
        window.addEventListener('resize', () => {
            const currentDeviceType = window.innerWidth < 768 ? 'mobile' : 'desktop';
            if (currentDeviceType !== this.lastDeviceType) {
                this.lastDeviceType = currentDeviceType;
                if (this.cachedHeroSlides) {
                    this.renderHeroSlides(this.cachedHeroSlides, true);
                }
            }
        });

        // Universal form interaction tracking for real-time validation feedback
        if (typeof document !== 'undefined') {
            document.addEventListener('blur', (e) => {
                if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) {
                    e.target.classList.add('touched');
                }
            }, true);
            document.addEventListener('input', (e) => {
                if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) {
                    e.target.classList.add('touched');
                }
            }, true);
        }

        this.init();
        this.agendaMonthsToShow = 1;
    }

    ensureResponsiveHeroTitleStyles() {
        if (typeof document === 'undefined') return;
        if (document.getElementById('hkm-hero-title-responsive-style')) return;

        const styleEl = document.createElement('style');
        styleEl.id = 'hkm-hero-title-responsive-style';
        styleEl.textContent = `
            .page-hero .page-hero-title,
            .page-hero .hero-title {
                font-size: clamp(2rem, 4.6vw, 3rem) !important;
                line-height: 1.12 !important;
            }

            @media (max-width: 1024px) {
                .page-hero .page-hero-title,
                .page-hero .hero-title {
                    font-size: clamp(1.85rem, 5.6vw, 2.55rem) !important;
                }
            }

            @media (max-width: 768px) {
                .page-hero .page-hero-title,
                .page-hero .hero-title {
                    font-size: clamp(1.55rem, 7.3vw, 2.15rem) !important;
                    max-width: 92vw !important;
                    margin-left: auto !important;
                    margin-right: auto !important;
                }
            }
        `;

        document.head.appendChild(styleEl);
    }

    detectPageId() {
        // Strip .html for cleanUrls support (Vercel/Firebase cleanUrls removes extension from pathname)
        const path = window.location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
        const p = (s) => new RegExp('(?:^|/)' + s + '(?:/|$)').test(path);
        if (path === '' || path === '/' || /^\/(en|es)$/.test(path) || path.endsWith('/') || p('index')) return 'index';
        if (p('arrangementer') || p('events') || p('eventos')) return 'arrangementer';
        if (p('kalender') || p('calendar') || p('calendario')) return 'kalender';
        if (p('arrangement-detaljer') || p('event-details') || p('detalles-evento')) return 'arrangement-detaljer';
        if (p('leseplan-detaljer') || p('reading-plan-details') || p('detalles-plan-lectura')) return 'leseplan-detaljer';
        if (p('blogg-post') || p('blog-post') || p('post-blog')) return 'blogg-post';
        if (p('blogg') || p('blog')) return 'blogg';
        if (p('butikk') || p('shop')) return 'butikk';
        if (p('undervisningsserier') || p('teaching') || p('ensenanza')) return 'undervisningsserier';
        if (p('media')) return 'media';
        if (p('om-oss') || p('about') || p('sobre-nosotros')) return 'om-oss';
        if (p('kontakt') || p('contact') || p('contacto')) return 'kontakt';
        if (p('donasjoner') || p('donations') || p('donaciones')) return 'donasjoner';
        if (p('for-menigheter') || p('for-churches') || p('para-iglesias')) return 'for-menigheter';
        if (p('for-bedrifter') || p('for-businesses') || p('para-empresas')) return 'for-bedrifter';
        if (p('bnn')) return 'bnn';
        if (p('youtube')) return 'youtube';
        if (p('podcast')) return 'podcast';
        if (p('undervisning')) return 'undervisning';
        if (p('seminarer')) return 'seminarer';
        if (p('reisevirksomhet')) return 'reisevirksomhet';
        if (p('bibelstudier')) return 'bibelstudier';
        if (p('bli-fast-giver') || p('regular-donors') || p('donantes-regulares')) return 'bli-fast-giver';
        if (p('personvern') || p('privacy') || p('privacidad')) return 'personvern';
        if (p('tilgjengelighet') || p('accessibility') || p('accesibilidad')) return 'tilgjengelighet';
        if (p('betingelser')) return 'betingelser';
        if (p('tidslinje-imperier')) return 'tidslinje-imperier';
        if (p('bibelsk-tidslinje')) return 'bibelsk-tidslinje';
        return '';
    }

    getLocalizedLink(noFile) {
        const lang = this.getCurrentLanguage();
        const cleanNoFile = noFile.replace(/\.html$/, '');

        if (lang === 'no') return '/' + (cleanNoFile === 'index' ? '' : cleanNoFile);

        let mapped = cleanNoFile;
        if (window.i18n && typeof window.i18n.mapFileName === 'function') {
            mapped = window.i18n.mapFileName(cleanNoFile, lang);
        } else {
            const mappings = {
                'en': { 'blogg': 'blog', 'blogg-post': 'blog-post', 'om-oss': 'about', 'arrangementer': 'events' },
                'es': { 'blogg': 'blog', 'blogg-post': 'blog-post', 'om-oss': 'sobre-nosotros', 'arrangementer': 'eventos' }
            };
            mapped = (mappings[lang] && mappings[lang][cleanNoFile]) || cleanNoFile;
        }

        const safeMapped = mapped === 'index' ? '' : mapped;
        return `/${lang}/${safeMapped}`;
    }


    getCurrentLanguage() {
        let lang = document.documentElement.lang || 'no';
        if (lang.includes('-')) lang = lang.split('-')[0];
        if (!['no', 'en', 'es'].includes(lang)) return 'no';
        return lang;
    }

    getCollectionItems(data) {
        let list = [];
        if (Array.isArray(data)) list = data;
        else if (!data || typeof data !== 'object') list = [];
        else if (Array.isArray(data.items)) list = data.items;
        else if (data.items && typeof data.items === 'object') list = Object.values(data.items);
        
        // Filter out drafts on the public website
        return list.filter(item => item && item.published !== false);
    }

    getContentItemStableId(item) {
        if (!item || typeof item !== 'object') return '';
        return item.id
            || item._id
            || item.externalGuid
            || item.wixGuid
            || item.postId
            || item.legacyId
            || item.slug
            || item.title
            || '';
    }

    getContentItemLookupIds(item) {
        if (!item || typeof item !== 'object') return [];

        const rawValues = [
            this.getContentItemStableId(item),
            item.id,
            item.title,
            item.postID,
            item.referenceId,
            item.commentResourceId,
            item.commentContextId,
            item.guid,
            item.legacyId,
            item.slug,
            item.url,
            item.link,
            item.title
        ];

        const ids = new Set();
        rawValues.forEach((value) => {
            if (value === null || value === undefined) return;
            const str = String(value).trim();
            if (!str) return;
            ids.add(str);
            ids.add(encodeURIComponent(str));
            try {
                ids.add(decodeURIComponent(str));
            } catch (error) {
                // Keep going for malformed URI fragments.
            }
        });

        return Array.from(ids);
    }

    normalizeLookupToken(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .trim()
            .toLowerCase()
            .replace(/^\/+|\/+$/g, '');
    }

    extractIdFromLinkValue(value) {
        if (typeof value !== 'string' || !value.trim()) return '';
        const raw = value.trim();

        const pickFromSearch = (searchParams) => {
            if (!searchParams || typeof searchParams.get !== 'function') return '';
            const keys = ['id', 'postId', 'postid', 'blogId', 'blogid'];
            for (const key of keys) {
                const found = searchParams.get(key);
                if (found && String(found).trim()) return String(found).trim();
            }
            return '';
        };

        try {
            const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://example.local${raw.startsWith('/') ? '' : '/'}${raw}`;
            const parsed = new URL(withScheme);
            const idFromQuery = pickFromSearch(parsed.searchParams);
            if (idFromQuery && idFromQuery.trim()) return idFromQuery.trim();

            const pathSegments = parsed.pathname.split('/').filter(Boolean);
            if (pathSegments.length > 0) {
                return pathSegments[pathSegments.length - 1].trim();
            }
        } catch (error) {
            // Fall through to regex parsing for non-standard strings.
        }

        const queryMatch = raw.match(/[?&](?:id|postId|postid|blogId|blogid)=([^&#]+)/i);
        if (queryMatch && queryMatch[1]) {
            return queryMatch[1].trim();
        }

        const pathMatch = raw.match(/\/([^/?#]+)(?:[?#]|$)/);
        if (pathMatch && pathMatch[1]) {
            return pathMatch[1].trim();
        }

        return '';
    }

    normalizeBlogKeyValue(value) {
        if (typeof value !== 'string') return '';
        return value
            .toLowerCase()
            .trim()
            .replace(/\s+/g, ' ');
    }

    getBlogUrlPath(value) {
        if (typeof value !== 'string' || !value.trim()) return '';

        try {
            const raw = value.trim();
            const normalizedUrl = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, '')}`;
            const urlObj = new URL(normalizedUrl);
            return (urlObj.pathname || '').replace(/\/+$/, '').toLowerCase();
        } catch (error) {
            return value
                .trim()
                .replace(/^https?:\/\/[^/]+/i, '')
                .replace(/[?#].*$/, '')
                .replace(/\/+$/, '')
                .toLowerCase();
        }
    }

    buildBlogCanonicalKey(item, index = 0) {
        if (!item || typeof item !== 'object') return `fallback:${index}`;

        const title = this.normalizeBlogKeyValue(item.title || '');
        
        // Fix for specific duplicate post and general safety for long titles
        if (title && (title.includes('hvordan leve et liv i tjeneste') || title.length > 15)) {
            return `title:${title}`;
        }

        if (item.id) return `id:${item.id}`;

        const urlPath = this.getBlogUrlPath(item.url || item.link || '');
        if (urlPath) return `url:${urlPath}`;

        const slug = this.normalizeBlogKeyValue(item.slug || '');
        if (slug) return `slug:${slug}`;

        const date = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
        if (title && date) return `title-date:${title}:${date}`;
        if (title) return `title:${title}`;

        const stableId = this.normalizeBlogKeyValue(this.getContentItemStableId(item));
        if (stableId) return `stable:${stableId}`;

        return `fallback:${index}`;
    }

    mergeDuplicateBlogItems(existingItem, nextItem) {
        if (!existingItem) return nextItem;
        if (!nextItem) return existingItem;

        // --- Priority Rule 1: Dashboard-edited content always wins over legacy/sync content ---
        if (nextItem.dashboardEdited && !existingItem.dashboardEdited) return nextItem;
        if (existingItem.dashboardEdited && !nextItem.dashboardEdited) return existingItem;

        // --- Priority Rule 2: Most recent dashboard edit wins ---
        if (nextItem.dashboardEdited && existingItem.dashboardEdited) {
            const nextTime = new Date(nextItem.dashboardEditedAt || 0).getTime();
            const existingTime = new Date(existingItem.dashboardEditedAt || 0).getTime();
            return nextTime >= existingTime ? nextItem : existingItem;
        }

        // --- Fallback: Score-based logic for legacy items ---
        const existingContent = typeof existingItem.content === 'string' ? existingItem.content.trim() : '';
        const nextContent = typeof nextItem.content === 'string' ? nextItem.content.trim() : '';
        const existingExcerpt = typeof existingItem.excerpt === 'string' ? existingItem.excerpt.trim() : '';
        const nextExcerpt = typeof nextItem.excerpt === 'string' ? nextItem.excerpt.trim() : '';

        const existingScore = existingContent.length + Math.min(existingExcerpt.length, 240) + (existingItem.imageUrl ? 80 : 0);
        const nextScore = nextContent.length + Math.min(nextExcerpt.length, 240) + (nextItem.imageUrl ? 80 : 0);

        const preferred = nextScore >= existingScore ? nextItem : existingItem;
        const fallback = preferred === nextItem ? existingItem : nextItem;

        return {
            ...fallback,
            ...preferred,
            content: preferred.content || fallback.content || '',
            excerpt: preferred.excerpt || fallback.excerpt || '',
            imageUrl: preferred.imageUrl || fallback.imageUrl || '',
        };
    }

    dedupeBlogItems(items) {
        const list = Array.isArray(items) ? items : [];
        const merged = new Map();

        list.forEach((item, index) => {
            const key = this.buildBlogCanonicalKey(item, index);
            const existing = merged.get(key);
            merged.set(key, this.mergeDuplicateBlogItems(existing, item));
        });

        return Array.from(merged.values());
    }

    parseBlogDate(dateVal) {
        if (!dateVal) return 0;
        if (dateVal instanceof Date) return isNaN(dateVal.getTime()) ? 0 : dateVal.getTime();
        if (typeof dateVal === 'object' && typeof dateVal.toDate === 'function') {
            try { return dateVal.toDate().getTime() || 0; } catch (e) { return 0; }
        }
        if (typeof dateVal === 'object' && typeof dateVal.seconds === 'number') {
            return dateVal.seconds * 1000;
        }
        if (typeof dateVal === 'string') {
            const trimmed = dateVal.trim();
            const dmy = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
            if (dmy) {
                const parsed = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
                return isNaN(parsed.getTime()) ? 0 : parsed.getTime();
            }
            const t = new Date(trimmed).getTime();
            return isNaN(t) ? 0 : t;
        }
        return 0;
    }

    getDedupedBlogItems(data) {
        const deduped = this.dedupeBlogItems(this.getCollectionItems(data));
        return deduped.sort((a, b) => this.parseBlogDate(b.date) - this.parseBlogDate(a.date));
    }

    extractContentText(value) {
        if (typeof value === 'string') return value;
        if (!value || typeof value !== 'object') return '';
        if (Array.isArray(value.blocks)) {
            return value.blocks.map((block) => {
                const data = block && typeof block === 'object' ? block.data : null;
                if (!data || typeof data !== 'object') return '';
                if (typeof data.text === 'string') return data.text;
                if (Array.isArray(data.items)) return data.items.join(' ');
                return '';
            }).join(' ');
        }
        if (typeof value.text === 'string') return value.text;
        if (typeof value.content === 'string') return value.content;
        return '';
    }

    hasTranslationServiceWarning(value) {
        const text = this.extractContentText(value).toUpperCase();
        if (!text) return false;
        return text.includes('MYMEMORY WARNING')
            || text.includes('YOU USED ALL AVAILABLE FREE TRANSLATIONS')
            || text.includes('TRANSLATED.NET/DOC/USAGELIMITS');
    }

    isUsableLocalizedString(value) {
        return typeof value === 'string'
            && value.trim()
            && !this.hasTranslationServiceWarning(value);
    }

    isUsableLocalizedContent(value) {
        if (typeof value === 'string') {
            return this.isUsableLocalizedString(value);
        }
        if (value && typeof value === 'object' && Array.isArray(value.blocks) && value.blocks.length > 0) {
            return !this.hasTranslationServiceWarning(value);
        }
        return false;
    }

    getLocalizedContentItem(item, lang = this.getCurrentLanguage()) {
        if (!item || typeof item !== 'object') return item;
        if (lang === 'no') {
            return {
                ...item,
                __stableId: this.getContentItemStableId(item)
            };
        }

        const translations = (item.translations && typeof item.translations === 'object')
            ? item.translations
            : {};
        const localized = (translations[lang] && typeof translations[lang] === 'object')
            ? translations[lang]
            : null;

        if (!localized) {
            return {
                ...item,
                __stableId: this.getContentItemStableId(item)
            };
        }

        const localizedDesc = this.isUsableLocalizedString(localized.description) ? localized.description : item.description;
        const localizedSubtitle = this.isUsableLocalizedString(localized.subtitle) ? localized.subtitle : item.subtitle;
        let localizedDays = item.days;
        if (Array.isArray(item.days) && Array.isArray(localized.days)) {
            localizedDays = item.days.map((day, idx) => {
                const locDay = localized.days.find(d => d.dayNumber === day.dayNumber) || localized.days[idx];
                if (locDay) {
                    return {
                        ...day,
                        prayerFocus: this.isUsableLocalizedString(locDay.prayerFocus) ? locDay.prayerFocus : day.prayerFocus,
                        resources: Array.isArray(day.resources) && Array.isArray(locDay.resources)
                            ? day.resources.map((res, resIdx) => {
                                const locRes = locDay.resources[resIdx];
                                return locRes ? { ...res, title: this.isUsableLocalizedString(locRes.title) ? locRes.title : res.title } : res;
                            })
                            : day.resources
                    };
                }
                return day;
            });
        }

        return {
            ...item,
            title: this.isUsableLocalizedString(localized.title) ? localized.title : item.title,
            subtitle: localizedSubtitle,
            description: localizedDesc,
            content: this.isUsableLocalizedContent(localized.content) ? localized.content : item.content,
            category: this.isUsableLocalizedString(localized.category) ? localized.category : item.category,
            seoTitle: this.isUsableLocalizedString(localized.seoTitle) ? localized.seoTitle : item.seoTitle,
            seoDescription: this.isUsableLocalizedString(localized.seoDescription) ? localized.seoDescription : item.seoDescription,
            tags: Array.isArray(localized.tags) && localized.tags.length ? localized.tags : item.tags,
            days: localizedDays,
            introduction: (localized.introduction && typeof localized.introduction === 'object') ? localized.introduction : item.introduction,
            priceSuffix: this.isUsableLocalizedString(localized.priceSuffix) ? localized.priceSuffix : item.priceSuffix,
            lessons: this.localizeCourseLessons(item.lessons, localized.lessons),
            __stableId: this.getContentItemStableId(item)
        };
    }

    // Course lessons are translated on the course (translations.<lang>.lessons, matched by id)
    // so that editing a lesson in admin does not remove its translation.
    localizeCourseLessons(lessons, localizedLessons) {
        if (!Array.isArray(lessons) || !Array.isArray(localizedLessons) || !localizedLessons.length) return lessons;
        return lessons.map((lesson, idx) => {
            const loc = localizedLessons.find(l => l && lesson && l.id && l.id === lesson.id) || null;
            if (!loc) return lesson;
            const resources = Array.isArray(lesson.resources) && Array.isArray(loc.resources)
                ? lesson.resources.map((res, i) => (loc.resources[i] && this.isUsableLocalizedString(loc.resources[i].title) && res && typeof res === 'object')
                    ? { ...res, title: loc.resources[i].title } : res)
                : lesson.resources;
            return {
                ...lesson,
                title: this.isUsableLocalizedString(loc.title) ? loc.title : lesson.title,
                description: this.isUsableLocalizedString(loc.description) ? loc.description : lesson.description,
                resources
            };
        });
    }

    hasUsableLocalizedTranslation(item, lang = this.getCurrentLanguage()) {
        if (!item || typeof item !== 'object' || lang === 'no') return true;

        const translations = (item.translations && typeof item.translations === 'object')
            ? item.translations
            : null;
        const localized = (translations && translations[lang] && typeof translations[lang] === 'object')
            ? translations[lang]
            : null;

        if (!localized) return false;

        return this.isUsableLocalizedString(localized.title)
            || this.isUsableLocalizedContent(localized.content)
            || this.isUsableLocalizedString(localized.category)
            || this.isUsableLocalizedString(localized.seoTitle)
            || this.isUsableLocalizedString(localized.seoDescription);
    }

    localizeBlogItems(items) {
        const lang = this.getCurrentLanguage();
        try {
            const list = Array.isArray(items) ? items : [];
            const filtered = lang === 'no'
                ? list
                : list.filter((item) => this.hasUsableLocalizedTranslation(item, lang));
            const localized = filtered.map((item) => this.getLocalizedContentItem(item, lang));
            return localized.sort((a, b) => this.parseBlogDate(b.date) - this.parseBlogDate(a.date));
        } catch (error) {
            console.warn('[ContentManager] localizeBlogItems fallback to source language', error);
            return (Array.isArray(items) ? items : []).sort((a, b) => this.parseBlogDate(b.date) - this.parseBlogDate(a.date));
        }
    }

    findContentItemById(items, itemId) {
        if (!Array.isArray(items) || !itemId) return null;
        const targetRaw = String(itemId).trim();
        if (!targetRaw) return null;

        const targetIdFromLink = this.extractIdFromLinkValue(targetRaw);

        const targetVariants = new Set([
            targetRaw,
            encodeURIComponent(targetRaw),
            targetIdFromLink
        ].filter(Boolean));
        try {
            targetVariants.add(decodeURIComponent(targetRaw));
        } catch (error) {
            // Ignore invalid URI sequences.
        }
        if (targetIdFromLink) {
            try {
                targetVariants.add(decodeURIComponent(targetIdFromLink));
            } catch (error) {
                // Ignore invalid URI sequences.
            }
        }

        const normalizedTargets = Array.from(targetVariants)
            .map((value) => this.normalizeLookupToken(value))
            .filter(Boolean);

        return items.find((item) => {
            const candidates = this.getContentItemLookupIds(item);
            const linkIdCandidates = [item?.url, item?.link]
                .map((value) => this.extractIdFromLinkValue(value))
                .filter(Boolean);
            const allCandidates = [...candidates, ...linkIdCandidates];

            const hasExact = allCandidates.some((candidate) => targetVariants.has(candidate));
            if (hasExact) return true;

            const normalizedCandidates = allCandidates
                .map((candidate) => this.normalizeLookupToken(candidate))
                .filter(Boolean);

            return normalizedCandidates.some((candidate) =>
                normalizedTargets.some((target) =>
                    candidate === target
                    || (target.length >= 8 && candidate.includes(target))
                    || (candidate.length >= 8 && target.includes(candidate))
                )
            );
        }) || null;
    }

    setLoading(isLoading) {
        const body = document.body;
        if (!body) return;
        if (isLoading) {
            body.classList.add('cms-loading');
        } else {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has('plan') || urlParams.has('ref')) {
                return;
            }
            body.classList.remove('cms-loading');
        }
    }

    setContentReady(isReady) {
        const body = document.body;
        if (!body) return;
        if (isReady) {
            body.classList.add('cms-content-ready');
        } else {
            body.classList.remove('cms-content-ready');
        }
    }

    notifyUser(message, type = 'warning', duration = 5000) {
        if (!message) return;
        if (typeof window.showToast === 'function') {
            window.showToast(message, type, duration);
        }
    }

    reportError(scope, error, { notifyUser = false, userMessage = '' } = {}) {
        const err = error instanceof Error ? error : new Error(String(error || 'Unknown error'));
        const scopeKey = `${scope}:${err.message}`;
        const now = Date.now();
        const lastAt = this._errorNoticeTimestamps.get(scopeKey) || 0;

        console.error(`[ContentManager] ${scope}:`, err);
        if (window.hkmLogger) {
            window.hkmLogger.error(`[ContentManager:${scope}] ${err.message}`);
        }

        if (notifyUser && now - lastAt > 12000) {
            this._errorNoticeTimestamps.set(scopeKey, now);
            this.notifyUser(userMessage || hkmTx("Noe innhold kunne ikke lastes akkurat nå.", "Some content could not be loaded right now.", "No se pudo cargar parte del contenido en este momento."), 'warning', 5000);
        }
    }

    async getContentDoc(pageId, { silent = false } = {}) {
        const service = window.firebaseService;
        const canReadPublicContent = service
            && typeof service.canReadPublicContent === 'function'
            && service.canReadPublicContent();

        if (!service || (!service.isInitialized && !canReadPublicContent) || typeof service.getPageContent !== 'function') {
            if (!silent) {
                this.reportError('firebase-unavailable', new Error(`Firebase not initialized for ${pageId}`), {
                    notifyUser: true,
                    userMessage: hkmTx("Tilkobling til innholdstjenesten er ikke klar ennå.", "The connection to the content service is not ready yet.", "La conexión con el servicio de contenido aún no está lista.")
                });
            }
            return null;
        }

        try {
            return await service.getPageContent(pageId, { silent });
        } catch (error) {
            if (!silent) {
                this.reportError(`getContentDoc:${pageId}`, error, {
                    notifyUser: true,
                    userMessage: hkmTx("Kunne ikke hente oppdatert innhold. Viser lagret innhold hvis tilgjengelig.", "Could not fetch updated content. Showing saved content if available.", "No se pudo obtener el contenido actualizado. Se muestra el contenido guardado si está disponible.")
                });
            }
            return null;
        }
    }

    async getContentDocs(pageIds, { silent = false } = {}) {
        const service = window.firebaseService;
        const canReadPublicContent = service
            && typeof service.canReadPublicContent === 'function'
            && service.canReadPublicContent();
        if (!service || (!service.isInitialized && !canReadPublicContent) || typeof service.getPageContent !== 'function') return {};

        try {
            if (typeof service.getManyPageContents === 'function') {
                return await service.getManyPageContents(pageIds, { silent });
            }

            const pairs = await Promise.all(
                (pageIds || []).map(async (id) => [id, await this.getContentDoc(id, { silent })])
            );
            return Object.fromEntries(pairs);
        } catch (error) {
            if (!silent) {
                this.reportError('getContentDocs', error, {
                    notifyUser: true,
                    userMessage: hkmTx("Noe innhold kunne ikke lastes akkurat nå.", "Some content could not be loaded right now.", "No se pudo cargar parte del contenido en este momento.")
                });
            }
            return {};
        }
    }

    cacheLocalJson(key, value) {
        if (!key) return;
        try {
            pageCache.set(key, JSON.stringify(value));
        } catch (error) {
            console.warn(`[ContentManager] Failed local cache write for ${key}`, error);
        }
    }

    setHTMLIfChanged(container, html, signatureKey) {
        if (!container) return false;
        const htmlHash = html ? `${html.length}_${html.slice(0, 100)}_${html.slice(-100)}` : '';
        const signature = `${signatureKey}:${htmlHash}`;
        if (this._renderHtmlSignatures.get(signatureKey) === signature) {
            return false;
        }
        this._renderHtmlSignatures.set(signatureKey, signature);
        if (container.innerHTML !== html) {
            container.innerHTML = protectMediaHtml(html);
        }
        return true;
    }

    async init() {
        let pageContentHydrated = false;
        const revealIfHydrated = () => {
            if (!pageContentHydrated) return;
            this.setContentReady(true);
            this.setLoading(false);
        };

        this.setContentReady(false);

        // 1. Try to apply cached global settings INSTANTLY (pre-Firebase)
        try {
            const cachedDesign = pageCache.get('hkm_cache_settings_design');
            if (cachedDesign) {
                const parsedDesign = JSON.parse(cachedDesign);
                if (parsedDesign && typeof parsedDesign === 'object') {
                    this.applyGlobalSettings(parsedDesign);
                }
            }
            const cachedSEO = pageCache.get('hkm_cache_settings_seo');
            if (cachedSEO) {
                const parsedSeo = JSON.parse(cachedSEO);
                if (parsedSeo && typeof parsedSeo === 'object') {
                    this.handleSEO(parsedSeo);
                }
            }
            // Do not hydrate text content from cache to avoid visible text switching.
            // We only apply fresh Firestore content below.
        } catch (e) {
            console.warn("[ContentManager] Early cache read failed", e);
        }

        let service = window.firebaseService;
        const canReadPublicContent = () => Boolean(
            window.firebaseService
            && typeof window.firebaseService.canReadPublicContent === 'function'
            && window.firebaseService.canReadPublicContent()
        );
        const isLazy = window.firebaseService && window.firebaseService.isLazy;
        if (!isLazy && (!service || (!service.isInitialized && !canReadPublicContent()))) {
            // Wait for firebase module (increased timeout to 4s total)
            let count = 0;
            while (
                (!window.firebaseService || (!window.firebaseService.isInitialized && !canReadPublicContent()))
                && count < 80
            ) {
                await new Promise(r => setTimeout(r, 50));
                count++;
            }
        }

        service = window.firebaseService;
        try {
            if (!service || (!service.isInitialized && !canReadPublicContent())) {
                console.warn("⚠️ Firebase failed to initialize in time (4s). Content may be limited.");
            }

            // 1. Parallel Initial Load (Firestore defaults to cache if enabled)
            const docIds = [this.pageId, 'settings_design', 'settings_seo', 'settings_global'].filter(Boolean);
            if (this.pageId === 'index') {
                docIds.push('settings_facebook_feed', 'hero_slides');
            }
            const docs = service && (service.isInitialized || canReadPublicContent())
                ? await this.getContentDocs(docIds)
                : {};
            const content = this.pageId ? (docs[this.pageId] ?? null) : null;
            const globalSettings = docs.settings_design ?? null;
            const seoSettings = docs.settings_seo ?? null;
            const globalContent = docs.settings_global ?? null;
            const facebookFeedSettings = docs.settings_facebook_feed ?? null;

            if (this.pageId) {
                this.cacheLocalJson(`hkm_cache_page_${this.pageId}`, content);
            }
            this.cacheLocalJson('hkm_cache_settings_design', globalSettings);
            this.cacheLocalJson('hkm_cache_settings_seo', seoSettings);
            this.cacheLocalJson('hkm_cache_settings_global', globalContent);
            if (this.pageId === 'index') {
                this.cacheLocalJson('hkm_cache_settings_facebook_feed', facebookFeedSettings);
            }

            if (globalSettings) this.applyGlobalSettings(globalSettings);
            if (globalContent) this.updateDOM(globalContent, { docId: 'settings_global' }); // Apply global text (footer, etc)
            if (content) {
                this.updateDOM(content, { docId: this.pageId });
                pageContentHydrated = true;
            }
            if (facebookFeedSettings) {
                this.updateDOM(facebookFeedSettings, { docId: 'settings_facebook_feed' });
            }

            // Above-the-fold content must be installed before revealing the homepage.
            if (this.pageId === 'index') {
                const heroData = docs.hero_slides ?? null;
                if (heroData && Array.isArray(heroData.slides)) {
                    this.cacheLocalJson('hkm_cache_hero_slides', heroData);
                    this.renderHeroSlides(heroData.slides);
                }
                this._initialHeroLoaded = true;
            }

            revealIfHydrated();

            // 2. SEO & Meta (Non-blocking)
            if (seoSettings) this.handleSEO(seoSettings);

            // 3. Specialized Loaders (Non-blocking if we already hydrated from cache)
            if (pageContentHydrated) {
                this.loadSpecializedContent().catch(e => this.reportError('loadSpecializedContent:async', e));
            } else {
                await this.loadSpecializedContent();
            }

        } catch (error) {
            this.reportError('init', error, {
                notifyUser: true,
                userMessage: hkmTx("Noe innhold kunne ikke lastes. Siden kan være delvis oppdatert.", "Some content could not be loaded. The page may be partly updated.", "No se pudo cargar parte del contenido. La página puede estar actualizada solo en parte.")
            });
        } finally {
            // A settled failure may reveal the static fallback, but never before the request settles.
            this.setContentReady(true);
            this.setLoading(false);
            window.dispatchEvent(new CustomEvent('cmsContentLoaded'));
        }
    }

    async handleSEO(seoSettings) {
        let itemSEO = null;
        const urlParams = new URLSearchParams(window.location.search);
        const itemId = urlParams.get('id');

        if (itemId) {
            if (this.pageId === 'arrangement-detaljer') {
                try {
                    const allEvents = await this.loadEvents();
                    const event = allEvents.find(e => this.getEventKey(e) === itemId || encodeURIComponent(this.getEventKey(e)) === itemId);
                    if (event) {
                        let plainDesc = event.description || event.content || '';
                        plainDesc = plainDesc.replace(/<[^>]*>/g, '').substring(0, 160).trim();
                        itemSEO = {
                            title: event.title,
                            description: plainDesc,
                            geoPosition: event.location || ''
                        };
                    }
                } catch (e) {
                    console.warn('[ContentManager] Event SEO loading failed:', e);
                }
            } else {
                const [blogData, teachingData] = await Promise.all([
                    this.getContentDoc('collection_blog', { silent: true }),
                    this.getContentDoc('collection_teaching', { silent: true })
                ]);
                const allItems = [
                    ...this.getDedupedBlogItems(blogData),
                    ...this.getCollectionItems(teachingData)
                ];
                const item = this.findContentItemById(allItems, itemId);
                const localizedItem = item ? this.getLocalizedContentItem(item) : null;
                if (localizedItem) {
                    let plainDesc = localizedItem.seoDescription || localizedItem.description || '';
                    if (!plainDesc && localizedItem.content) {
                        plainDesc = String(localizedItem.content).replace(/<[^>]*>/g, '').substring(0, 160).trim();
                    }
                    itemSEO = {
                        title: localizedItem.seoTitle || localizedItem.title,
                        description: plainDesc,
                        geoPosition: localizedItem.geoPosition
                    };
                }
            }
        }
        this.applySEO(seoSettings, itemSEO);
    }

    async loadSpecializedContent() {
        if (this.pageId === 'index') {
            // Campaigns are visible early on the homepage; do not tie them to
            // event loading, the activity observer or large teaching/blog collections.
            this.loadCauses()
                .then(causes => this.renderCauses(causes))
                .catch(error => this.reportError('loadCauses:index', error));

            const [heroData, events] = await Promise.all([
                this._initialHeroLoaded ? Promise.resolve(null) : this.getContentDoc('hero_slides', { silent: true }),
                this.loadEvents()
            ]);

            if (heroData && heroData.slides) {
                this.cacheLocalJson('hkm_cache_hero_slides', heroData);
                this.renderHeroSlides(heroData.slides);
            }

            this.renderEvents(events || []);

            const service = window.firebaseService;
            const isSpeedTest = service && typeof service._isSpeedTestingAgent === 'function' && service._isSpeedTestingAgent();
            if (!isSpeedTest) {
                this.loadFacebookFeed().catch(error => {
                    this.reportError('loadFacebookFeed:index', error, {
                        notifyUser: false
                    });
                });
            }

            this.enableHeroAnimations();

            // Defer loading of heavy below-the-fold content (1.5 MB of data!)
            // this keeps FCP/LCP extremely fast!
            const triggerEl = document.getElementById('aktivitet-seksjon') || document.getElementById('blogg') || document.getElementById('blog');
            const loadDeferredContent = async () => {
                if (window.deferredContentLoaded) return;
                window.deferredContentLoaded = true;
                
                try {
                    const [blogData, teachingData, testimonialsData, events] = await Promise.all([
                        this.getContentDoc('collection_blog', { silent: true }),
                        this.getContentDoc('collection_teaching', { silent: true }),
                        this.getContentDoc('collection_testimonials', { silent: true }),
                        this.loadEvents()
                    ]);

                    const testimonials = this.getCollectionItems(testimonialsData);
                    this.renderTestimonials(testimonials);

                    if (document.getElementById('aktivitet-seksjon')) {
                        await this.renderAggregatedActivity(blogData, teachingData, events);
                    } else {
                        const blogItems = this.getDedupedBlogItems(blogData);
                        const localizedBlogItems = this.localizeBlogItems(blogItems);
                        if (localizedBlogItems.length > 0) {
                            this.renderBlogPosts(localizedBlogItems.slice(0, 3), '#blogg .blog-grid, #blog .blog-grid');
                        }

                        const teachingItems = this.getCollectionItems(teachingData);
                        const frontTeachingContainer = document.getElementById('siste-undervisning');
                        if (teachingItems.length > 0 && frontTeachingContainer) {
                            frontTeachingContainer.style.display = 'block';
                            this.renderTeachingSeries(teachingItems.slice(0, 3), '#front-teaching-grid');
                        }
                    }

                } catch (err) {
                    console.error('[ContentManager] Failed to load deferred content:', err);
                }
            };

            const setupObserver = () => {
                if (triggerEl && 'IntersectionObserver' in window) {
                    const observer = new IntersectionObserver((entries) => {
                        if (entries.some(entry => entry.isIntersecting)) {
                            loadDeferredContent();
                            observer.disconnect();
                        }
                    }, { rootMargin: '100px 0px' });
                    
                    // Delay actual observation to ensure CSS is loaded and layout is stabilized
                    setTimeout(() => {
                        if (!window.deferredContentLoaded) {
                            observer.observe(triggerEl);
                        }
                    }, 800);
                } else {
                    // Fallback to load after 4 seconds if no observer support or element missing
                    setTimeout(loadDeferredContent, 4000);
                }
            };

            if (document.readyState === 'complete') {
                setupObserver();
            } else {
                window.addEventListener('load', setupObserver);
            }
        }

        if (this.pageId === 'blogg-post') {
            await this.renderSingleBlogPost();
        }

        if (this.pageId === 'arrangementer') {
            const settings = await this.getContentDoc('settings_integrations', { silent: true }) || {};
            const events = await this.loadEvents();

            // 1. Month View
            const monthSection = document.getElementById('arrangement-kalender');
            if (settings.showMonthView === true) {
                this.setupCalendarNavigation();
                this.setCalendarEvents(events || []);
                this.renderCalendarView();
                if (monthSection) monthSection.style.display = 'block';
            } else {
                if (monthSection) monthSection.style.display = 'none';
            }

            // 2. Agenda View (Grid of events)
            const agendaSection = document.querySelector('.events-page');
            if (settings.showAgendaView !== false) {
                this.renderEvents(events || []);
                if (agendaSection) agendaSection.style.display = 'block';
            } else {
                if (agendaSection) agendaSection.style.display = 'none';
            }
        }

        if (this.pageId === 'kalender') {
            const settings = await this.getContentDoc('settings_integrations', { silent: true }) || {};
            if (settings.showMonthView !== false) {
                const events = await this.loadEvents();
                this.setupCalendarNavigation();
                this.setCalendarEvents(events || []);
                this.renderCalendarView();
            } else {
                const container = document.querySelector('.calendar-section') || document.querySelector('main');
                if (container) {
                    const lang = document.documentElement.lang || 'no';
                    const eventsLink = this.getLocalizedLink('arrangementer');
                    const title = lang === 'en' ? 'Calendar is temporarily disabled.' : (lang === 'es' ? 'El calendario está desactivado temporalmente.' : 'Kalenderen er midlertidig deaktivert.');
                    const p = lang === 'en' ? 'Please check our events in the list above.' : (lang === 'es' ? 'Consulte nuestros eventos en la lista de arriba.' : 'Vennligst sjekk våre arrangementer i listen over.');
                    const btn = lang === 'en' ? 'See events' : (lang === 'es' ? 'Ver eventos' : 'Se arrangementer');

                    container.innerHTML = `<div class="container cms-calendar-disabled-state"><h2>${title}</h2><p>${p}</p><a href="${eventsLink}" class="btn btn-primary cms-calendar-disabled-cta">${btn}</a></div>`;
                }
            }
        }

        if (this.pageId === 'arrangement-detaljer') {
            await this.renderEventDetailsPage();
        }

        if (this.pageId === 'blogg') {
            console.log("[ContentManager] Loading content for 'blogg' page...");
            try {
                const blogData = await this.getContentDoc('collection_blog', { silent: true });
                console.log("[ContentManager] Blog data received:", blogData);

                const blogItems = this.getDedupedBlogItems(blogData);
                const localizedBlogItems = this.localizeBlogItems(blogItems);
                console.log("[ContentManager] Parsed blog items:", blogItems);
                const currentLang = this.getCurrentLanguage();
                const postsToRender = currentLang === 'no'
                    ? (localizedBlogItems.length > 0 ? localizedBlogItems : blogItems)
                    : localizedBlogItems;

                if (postsToRender.length > 0) {
                    this.renderBlogPosts(postsToRender, '.blog-page .blog-grid');
                } else {
                    console.warn("[ContentManager] No blog posts found in 'collection_blog'.");
                    const container = document.querySelector('.blog-page .blog-grid');
                    if (container) {
                        const msg = currentLang === 'en'
                            ? 'No translated blog posts are available in English yet.'
                            : (currentLang === 'es'
                                ? 'Todavia no hay entradas de blog traducidas al espanol.'
                                : 'Ingen blogginnlegg funnet. Kjor seed-scriptet.');
                        container.innerHTML = `<p class="cms-empty-copy">${msg}</p>`;
                    }
                }
            } catch (err) {
                console.error("[ContentManager] Error loading blog posts:", err);
            }
        }



        if (this.pageId === 'donasjoner') {
            const causes = await this.loadCauses();
            this.renderCauses(causes);
            this.populatePurposeDropdown(causes);
        }

        if (this.pageId === 'om-oss') {
            await this.loadAndRenderLatestDesigns();
        }
    }

    async loadAndRenderLatestDesigns() {
        const container = document.getElementById('latest-designs-container');
        if (!container) return;

        const lang = this.getCurrentLanguage(); // 'no', 'en', 'es'
        
        let products = [];
        try {
            // Fetch live products with abort controller to prevent long waits
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 4000);
            
            const res = await fetch('https://hiskingdomdesigns.no/api/get-wix-products', { signal: controller.signal });
            clearTimeout(timeoutId);
            
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.products)) {
                    products = data.products.slice(0, 3);
                }
            }
        } catch (err) {
            console.warn('[ContentManager] Failed to fetch live wix products, attempting Firestore fallback...', err);
        }

        // Firestore Fallback if live fetch failed or returned no products
        if (products.length === 0) {
            try {
                const doc = await this.getContentDoc('wix_products', { silent: true });
                if (doc && Array.isArray(doc.items)) {
                    // Filter inStock products and take first 3 (which are sorted by lastUpdated descending)
                    products = doc.items.filter(p => p.inStock !== false).slice(0, 3);
                }
            } catch (fsErr) {
                console.error('[ContentManager] Firestore fallback for wix products failed:', fsErr);
            }
        }

        // Hardcoded Fallback if everything fails
        if (products.length === 0) {
            products = [
                {
                    name: "Norgeskoppen - White 12oz Enamel Mug",
                    price: 249,
                    imageUrl: "https://static.wixstatic.com/media/db4f96_2e012335b82e4405ba0e4ca09cb6f915~mv2.png/v1/fit/w_1000,h_1000,q_90/file.png",
                    description: "En slitesterk og lett emaljekopp som passer perfekt til tur, camping eller morgenkaffen.",
                    slug: "norgeskoppen-white-12oz-enamel-mug"
                },
                {
                    name: "NORGE Brodert på Økologisk bøttehatt| Beechfield B90N",
                    price: 365,
                    imageUrl: "https://static.wixstatic.com/media/db4f96_6fc1d0d498e2415aae57aff3d5de5c99~mv2.png/v1/fit/w_1000,h_1000,q_90/file.png",
                    description: "Klassisk økologisk bøttehatt brodert med Norge-motiv. Gir god solbeskyttelse med stil.",
                    slug: "norge-brodert-pa-okologisk-bottehatt-beechfield-b90n"
                },
                {
                    name: "FAITH OVER FEAR - Classic Matte Paper Poster",
                    price: 139,
                    imageUrl: "https://static.wixstatic.com/media/db4f96_74c605681f6c413d929793be3d51d2f3~mv2.png/v1/fit/w_1000,h_1000,q_90/file.png",
                    description: "En moderne kunstplakat med et sterkt budskap trykket på matt papir av høy kvalitet.",
                    slug: "faith-over-fear-classic-matte-paper-poster"
                }
            ];
        }

        // Render products
        container.innerHTML = products.map((p, idx) => {
            const slug = p.slug || this.generateSlug(p.name);
            const url = `https://www.hiskingdomdesigns.no/product-page/${slug}`;
            
            // Clean up description HTML
            let rawDesc = p.description || '';
            // Strip HTML tags for clean card snippet
            let cleanDesc = rawDesc.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
            // Limit text length
            if (cleanDesc.length > 120) {
                cleanDesc = cleanDesc.substring(0, 117) + '...';
            }

            // Fallback description translations if using hardcoded fallback or if empty
            if (!cleanDesc && idx === 0) {
                cleanDesc = lang === 'en' ? "A durable and lightweight enamel mug perfect for hiking, camping or morning coffee." : (lang === 'es' ? "Una taza de esmalte duradera y ligera, perfecta para senderismo, acampadas o el café de la mañana." : "En slitesterk og lett emaljekopp som passer perfekt til tur, camping eller morgenkaffen.");
            } else if (!cleanDesc && idx === 1) {
                cleanDesc = lang === 'en' ? "Classic organic bucket hat embroidered with Norway motif. Provides good sun protection with style." : (lang === 'es' ? "Sombrero de pescador de algodón orgánico bordado con el motivo de Noruega. Protege del sol con estilo." : "Klassisk økologisk bøttehatt brodert med Norge-motiv. Gir god solbeskyttelse med stil.");
            } else if (!cleanDesc && idx === 2) {
                cleanDesc = lang === 'en' ? "A modern art poster with a powerful message printed on high-quality matte paper." : (lang === 'es' ? "Un póster de arte moderno con un poderoso mensaje impreso en papel mate de alta calidad." : "En moderne kunstplakat med et sterkt budskap trykket på matt papir av høy kvalitet.");
            }

            // Translate CTA/badge labels
            const ctaText = lang === 'en' ? "View product" : (lang === 'es' ? "Ver producto" : "Se produkt");
            const badgeText = idx === 0 ? (lang === 'en' ? "New" : (lang === 'es' ? "Nuevo" : "Nyhet")) : "";

            const badgeHtml = badgeText ? `
                <span class="absolute top-4 right-4 bg-gradient-to-r from-[#d17d39] to-[#bd4f2a] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider z-10">
                    ${badgeText}
                </span>
            ` : '';

            // Clean price output
            const priceNok = p.price ? `${p.price} kr` : '';

            return `
                <a href="${url}" target="_blank" rel="noopener noreferrer" class="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full active:scale-[0.98]">
                    <div class="aspect-square bg-white relative overflow-hidden flex items-center justify-center">
                        <img src="${p.imageUrl}" alt="${p.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy">
                        ${badgeHtml}
                    </div>
                    <div class="p-6 flex flex-col justify-between flex-grow">
                        <div>
                            <h3 class="font-bold text-[#1B4965] text-lg mb-1 group-hover:text-[#bd4f2a] transition-colors line-clamp-2 min-h-[3.5rem] flex items-center">
                                ${p.name}
                            </h3>
                            ${priceNok ? `<div class="text-[#bd4f2a] font-bold text-base mb-2">${priceNok}</div>` : ''}
                            <p class="text-gray-500 text-sm leading-relaxed line-clamp-3">
                                ${cleanDesc}
                            </p>
                        </div>
                        <div class="mt-6 flex items-center justify-between">
                            <span class="text-[#bd4f2a] font-semibold text-sm group-hover:translate-x-1 transition-transform flex items-center gap-1">
                                ${ctaText} <i class="fas fa-arrow-right text-xs"></i>
                            </span>
                        </div>
                    </div>
                </a>
            `;
        }).join('');
    }

    async loadCauses() {
        try {
            const data = await this.getContentDoc('collection_causes');
            return this.getCollectionItems(data).filter(cause => cause.active !== false && !['draft', 'archived', 'completed', 'cancelled'].includes(cause.status)).map(cause => {
                const translated = cause.translations?.[this.getCurrentLanguage()];
                return {...cause, title: translated?.title || cause.title, description: translated?.description || cause.description};
            });
        } catch (e) {
            this.reportError('loadCauses', e);
            return [];
        }
    }

    renderCauses(causes) {
        const container = document.querySelector('.causes-grid');
        const section = document.querySelector('.donations-page.section') || document.querySelector('.causes');

        if (!container || !section) return;

        if (!causes || causes.length === 0) {
            section.style.display = 'none';
            return;
        }

        section.style.display = 'block';
        container.classList.toggle('causes-grid--single', causes.length === 1);

        const pageContent = (window.HKM_PAGE_CONTENT && this.pageId && window.HKM_PAGE_CONTENT[this.pageId]) || {};
        const fallbackTitle = this.getValueByPath(pageContent, 'causes.card.defaultTitle') || 'Innsamlingsaksjon';
        const collectedLabel = this.getValueByPath(pageContent, 'causes.card.collectedLabel') || 'samlet inn';
        const goalLabel = this.getValueByPath(pageContent, 'causes.card.goalLabel') || hkmTx("Mål", "Goal", "Meta");
        const ctaText = this.getValueByPath(pageContent, 'causes.card.cta') || 'Støtt prosjektet';

        container.innerHTML = causes.map(cause => {
            const imageUrl = cause.imageUrl || cause.image || 'img/placeholder-event.jpg';
            const title = cause.title || fallbackTitle;
            const description = cause.description || '';
            const raised = Number(cause.raised ?? cause.collected ?? 0) || 0;
            const goal = Number(cause.goal ?? 0) || 0;
            const progress = goal > 0 ? Math.min((raised / goal) * 100, 100) : 0;
            const causeId = cause.id || this.getContentItemStableId(cause) || this.generateSlug(title);
            const link = cause.link || `${this.getLocalizedLink('donasjoner')}?fund=${encodeURIComponent(causeId)}`;

            return `
            <div class="cause-card">
                <div class="cause-image">
                    <img src="${imageUrl}" alt="${title}" loading="lazy">
                    ${cause.tag ? `<span class="cause-tag">${cause.tag}</span>` : ''}
                </div>
                <div class="cause-content">
                    <h3 class="cause-title">${title}</h3>
                    <p class="cause-description">${description}</p>
                    
                    ${goal ? `
                    <div class="cause-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-stats">
                            <span>${raised.toLocaleString('no-NO')} kr ${collectedLabel}</span>
                            <span>${goalLabel}: ${goal.toLocaleString('no-NO')} kr</span>
                        </div>
                    </div>
                    ` : ''}
                    
                    <a href="${link}" class="btn btn-primary btn-block">${ctaText}</a>
                </div>
            </div>
        `;
        }).join('');
    }

    generateSlug(text) {
        return String(text || '')
            .toLowerCase()
            .trim()
            .replace(/æ/g, 'ae')
            .replace(/ø/g, 'o')
            .replace(/å/g, 'a')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    populatePurposeDropdown(causes) {
        const selectEl = document.getElementById('donation-purpose');
        const gridEl = document.getElementById('donation-purpose-grid');
        if (!selectEl && !gridEl) return;

        const lang = this.getCurrentLanguage();
        let defaultLabel = 'Generell gave';
        let basarLabel = 'Basar';
        let misjonLabel = 'Misjon';
        if (lang === 'en') {
            defaultLabel = 'General donation';
            basarLabel = 'Raffle';
            misjonLabel = 'Missions';
        } else if (lang === 'es') {
            defaultLabel = 'Donación general';
            basarLabel = 'Bazar';
            misjonLabel = 'Misiones';
        }

        const items = [
            { id: 'general', title: defaultLabel, icon: 'favorite' },
            { id: 'basar', title: basarLabel, icon: 'storefront' },
            { id: 'misjon', title: misjonLabel, icon: 'public' }
        ];

        if (causes && Array.isArray(causes)) {
            causes.forEach(cause => {
                const causeId = cause.id || this.getContentItemStableId(cause) || this.generateSlug(cause.title || '');
                items.push({ id: causeId, title: cause.title || 'Innsamlingsaksjon', icon: 'campaign' });
            });
        }

        const urlParams = new URLSearchParams(window.location.search);
        const fundParam = urlParams.get('fund');
        let selectedId = fundParam || (selectEl ? selectEl.value : 'general') || 'general';

        if (gridEl) {
            gridEl.innerHTML = items.map(item => `
                <button type="button" class="purpose-option-btn ${item.id === selectedId ? 'active' : ''}" data-value="${item.id}">
                    <span class="material-symbols-outlined" style="font-size: 22px;">${item.icon}</span>
                    <span>${item.title}</span>
                </button>
            `).join('');

            if (selectEl) selectEl.value = selectedId;

            gridEl.querySelectorAll('.purpose-option-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const val = btn.getAttribute('data-value');
                    if (selectEl) selectEl.value = val;
                    gridEl.querySelectorAll('.purpose-option-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                });
            });
        } else if (selectEl && selectEl.tagName === 'SELECT') {
            selectEl.innerHTML = items.map(item => `<option value="${item.id}">${item.title}</option>`).join('');
            selectEl.value = selectedId;
        }
    }

    async renderSingleBlogPost() {
        const container = document.getElementById('single-post-content');
        const titleEl = document.getElementById('single-post-title');
        const breadcrumbEl = document.getElementById('single-post-breadcrumb');
        const dateEl = document.getElementById('single-post-date');
        const categoryEl = document.getElementById('single-post-category');
        const heroEl = document.getElementById('blog-hero');

        if (!container) return;

        const revealPostContainer = () => {
            const skeleton = document.getElementById('post-skeleton');
            if (skeleton) skeleton.style.display = 'none';
            container.style.display = 'block';
            if (!container.style.transition) {
                requestAnimationFrame(() => {
                    container.style.opacity = '0';
                    container.style.transition = 'opacity 0.4s ease';
                    requestAnimationFrame(() => { container.style.opacity = '1'; });
                });
            }
        };

        try {

        const urlParams = new URLSearchParams(window.location.search);
        const itemId = urlParams.get('id');

        if (!itemId) {
            container.innerHTML = ("<p>" + hkmTx("Fant ikke innlegget.", "The post was not found.", "No se encontró la publicación.") + "</p>");
            revealPostContainer();
            return;
        }

        console.log(`[ContentManager] Fetching data for single post (ID: ${itemId})...`);
        const blogData = await this.getContentDoc('collection_blog', { silent: true });
        const teachingData = await this.getContentDoc('collection_teaching', { silent: true });
        
        console.log(`[ContentManager] Data received. Blog items: ${blogData?.items?.length || 0}, Teaching items: ${teachingData?.items?.length || 0}`);
        const blogItems = this.getDedupedBlogItems(blogData);
        const teachingItems = this.getCollectionItems(teachingData);
        let blogItem = this.findContentItemById(blogItems, itemId);
        let teachingItem = this.findContentItemById(teachingItems, itemId);
        
        // Fallback: If not found in deduped items, check raw items
        if (!blogItem && blogData && Array.isArray(blogData.items)) {
            blogItem = this.findContentItemById(blogData.items, itemId);
        }
        if (!teachingItem && teachingData && Array.isArray(teachingData.items)) {
            teachingItem = this.findContentItemById(teachingData.items, itemId);
        }
        
        const sourceItem = blogItem || teachingItem;
        const item = sourceItem ? this.getLocalizedContentItem(sourceItem) : null;
        const isTeaching = !!teachingItem;
        const postId = sourceItem ? (sourceItem.__stableId || this.getContentItemStableId(sourceItem)) : null;

        if (!item) {
            const lang = this.getCurrentLanguage();
            const msg = lang === 'en' ? 'The content could not be found.' : (lang === 'es' ? 'No se pudo encontrar el contenido.' : 'Innholdet ble ikke funnet.');
            container.innerHTML = `<p>${msg}</p>`;
            revealPostContainer();
            return;
        }

        if (titleEl) titleEl.textContent = item.title || 'Blogginnlegg';
        if (breadcrumbEl) breadcrumbEl.textContent = item.title || 'Blogginnlegg';

        const printTitleEl = document.getElementById('print-post-title');
        if (printTitleEl) {
            printTitleEl.textContent = item.title || 'Blogginnlegg';
        }

        const authorEl = document.getElementById('single-post-author');
        const printAuthorEl = document.getElementById('print-post-author');
        if (authorEl) {
            const auth = item.author || sourceItem?.author || 'Ukjent forfatter';
            authorEl.textContent = auth;
            if (printAuthorEl) printAuthorEl.textContent = auth;
        }

        // Populate author avatar in hero
        const avatarEl = document.getElementById('single-post-author-avatar');
        if (avatarEl) {
            // HKM Fix: Map author name to correct default image immediately to prevent wrong-face flickering
            const authorName = item.author || sourceItem?.author || '';
            const authorLower = authorName.toLowerCase().trim();
            
            let defaultAvatar = 'img/author-placeholder.png';
            if (authorLower.includes('hilde')) {
                defaultAvatar = '/img/Hilde%20Karin%20Knutsen.jpg';
            } else if (authorLower.includes('thomas')) {
                defaultAvatar = '/img/Thomas.jpeg';
            }

            let avatarUrl = item.authorPhoto || sourceItem?.authorPhoto;
            
            // Reject mismatched/wrong Google avatars in the database by enforcing default local avatar first
            if (authorLower.includes('hilde') || authorLower.includes('thomas')) {
                avatarUrl = defaultAvatar;
            } else if (!avatarUrl) {
                avatarUrl = defaultAvatar;
            }
            
            const renderAvatar = (url) => {
                const el = document.getElementById('single-post-author-avatar');
                if (el) {
                    if (url && url !== 'img/author-placeholder.png') {
                        if (el.tagName === 'DIV') {
                            const img = document.createElement('img');
                            img.id = 'single-post-author-avatar';
                            img.className = el.className;
                            img.style.cssText = el.style.cssText;
                            img.src = url;
                            img.alt = `Forfatterens bilde: ${authorName}`;
                            el.replaceWith(img);
                        } else {
                            el.src = url;
                            el.alt = `Forfatterens bilde: ${authorName}`;
                            el.style.display = 'inline-block';
                        }
                    } else if (el.tagName === 'IMG') {
                        // Fallback: Show a nice FontAwesome icon instead of a broken/wrong image
                        const iconContainer = document.createElement('div');
                        iconContainer.id = 'single-post-author-avatar';
                        iconContainer.style.width = '40px';
                        iconContainer.style.height = '40px';
                        iconContainer.style.borderRadius = '50%';
                        iconContainer.style.backgroundColor = 'rgba(255,255,255,0.2)';
                        iconContainer.style.display = 'inline-flex';
                        iconContainer.style.alignItems = 'center';
                        iconContainer.style.justifyContent = 'center';
                        iconContainer.style.border = '2px solid rgba(255,255,255,0.7)';
                        iconContainer.style.flexShrink = '0';
                        iconContainer.style.color = 'white';
                        iconContainer.style.fontSize = '18px';
                        iconContainer.innerHTML = '<i class="fas fa-user"></i>';
                        el.replaceWith(iconContainer);
                    }
                }

                const printEl = document.getElementById('print-post-author-avatar');
                if (printEl && url) {
                    printEl.src = url;
                    printEl.alt = `Forfatterens bilde: ${authorName}`;
                    printEl.style.display = 'inline-block';
                }
            };

            // First render whatever we have locally
            renderAvatar(avatarUrl);

            // Then asynchronously ask the Users database for the freshest picture!
            if (authorName && window.firebaseService && window.firebaseService.db) {
                window.firebaseService.db.collection('users')
                    .where('displayName', '==', authorName)
                    .limit(1)
                    .get()
                    .then(snap => {
                        if (!snap.empty) {
                            const latestPhoto = snap.docs[0].data().photoURL;
                            if (latestPhoto && latestPhoto !== avatarUrl) {
                                const isHkmAuthor = authorLower.includes('hilde') || authorLower.includes('thomas');
                                if (isHkmAuthor) {
                                    if (latestPhoto.includes('firebasestorage.googleapis.com')) {
                                        renderAvatar(latestPhoto);
                                    }
                                } else {
                                    const isDefaultGoogle = latestPhoto.includes('default-user') || latestPhoto.includes('placeholder');
                                    if (!isDefaultGoogle) {
                                        renderAvatar(latestPhoto);
                                    }
                                }
                            }
                        }
                    })
                    .catch(err => {
                        console.warn('[ContentManager] Kunne ikke hente ferskt brukerbilde:', err);
                    });
            }
        }

        if (dateEl) {
            const dateStr = item.date ? this.formatDate(item.date) : '';
            dateEl.textContent = dateStr;
            const printDateEl = document.getElementById('print-post-date');
            if (printDateEl) {
                printDateEl.textContent = dateStr;
            }
        }

        if (categoryEl) {
            const cat = item.category || item.teachingType || (isTeaching ? 'Undervisning' : 'Ukategorisert');
            categoryEl.innerHTML = cat ? `<i class="fas fa-tag"></i> ${cat}` : '';
        }

        const articleHtml = this.resolveArticleHtml(item, sourceItem);
        const heroImage = this.getContentItemImage(item, sourceItem, articleHtml);
        if (heroEl && heroImage) {
            heroEl.style.setProperty('background', `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('${heroImage}')`, 'important');
            heroEl.style.setProperty('background-size', 'cover', 'important');
            heroEl.style.setProperty('background-position', 'center center', 'important');
            heroEl.style.setProperty('background-repeat', 'no-repeat', 'important');
        }

        const printImg = document.getElementById('print-post-image-body');
        if (printImg && heroImage) {
            printImg.src = heroImage;
        }

        // --- Calculate Reading Time ---
        let readingTime = Number(item?.minutesToRead ?? sourceItem?.minutesToRead ?? 0);
        if (!(Number.isFinite(readingTime) && readingTime > 0) && articleHtml) {
            const textContent = this.stripHtml(articleHtml);
            const wordCount = textContent.split(/\s+/).filter(word => word.length > 0).length;
            readingTime = Math.max(1, Math.ceil(wordCount / 225)); // 225 words per minute
        }
        if (!(Number.isFinite(readingTime) && readingTime > 0)) {
            readingTime = 5;
        }

        const readingTimeEl = document.getElementById('single-post-readingtime');
        if (readingTimeEl) {
            const timeLabel = this.getTranslation('reading_time') || 'min lesing';
            readingTimeEl.textContent = `${readingTime} ${timeLabel}`;
            readingTimeEl.style.display = 'inline-block';
        }

        let viewsEl = document.getElementById('single-post-views');
        if (!viewsEl && document.querySelector('.blog-meta')) {
            viewsEl = document.createElement('span');
            viewsEl.id = 'single-post-views';
            if (readingTimeEl && readingTimeEl.parentNode) {
                readingTimeEl.parentNode.appendChild(viewsEl);
            } else {
                document.querySelector('.blog-meta').appendChild(viewsEl);
            }
        }

        const updateViewsUI = (localViews) => {
            if (!viewsEl) return;
            const viewCount = localViews;
            const viewsLabel = this.getTranslation('views') || 'visninger';
            viewsEl.innerHTML = `<i class="far fa-eye"></i> ${viewCount} ${viewsLabel}`;
            viewsEl.style.display = 'inline-block';
        };

        // Render initial view count
        updateViewsUI(0);

        if (postId && window.firebaseService && window.firebaseService.db && window.firebase && window.firebase.firestore) {
            (async () => {
                try {
                    const docRef = window.firebaseService.db.collection('blog_stats').doc(postId);
                    const docSnap = await Promise.race([
                        docRef.get(),
                        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
                    ]);
                    if (docSnap.exists && typeof docSnap.data().views !== 'undefined') {
                        const existingLocalViews = Number(docSnap.data().views);
                        const finalViews = Number.isFinite(existingLocalViews) ? Math.max(0, Math.floor(existingLocalViews)) + 1 : 1;
                        updateViewsUI(finalViews);
                    }
                    docRef.set({
                        views: window.firebase.firestore.FieldValue.increment(1)
                    }, { merge: true }).catch(err => {
                        console.warn('[ContentManager] Kunne ikke oppdatere visninger:', err);
                    });
                } catch (err) {
                    console.warn('[ContentManager] Feil ved henting av visninger:', err);
                }
            })();
        }

        if (container) {
            try {
                const finalHtml = this.cleanLegacyHtml(articleHtml);
                container.innerHTML = protectMediaHtml(finalHtml) || ("<p>" + hkmTx("Dette innlegget har foreløpig ikke noe innhold.", "This post has no content yet.", "Esta publicación aún no tiene contenido.") + "</p>");
            } catch (err) {
                console.error('[ContentManager] Render error:', err);
            }
        }

        // Reveal content


        // Hide skeleton, reveal real content with fade-in
        revealPostContainer();
        // Fade in hero title and meta row
        const heroTitle = document.getElementById('single-post-title');
        const metaRow = document.getElementById('blog-meta-row');
        if (heroTitle) heroTitle.style.opacity = '1';
        if (metaRow) metaRow.style.opacity = '1';

        // Update back-button: teaching → undervisning, blog → blogg
        const backBtn = document.getElementById('back-btn');
        if (backBtn) {
            if (isTeaching) {
                backBtn.href = 'media.html#teaching-section';
                backBtn.innerHTML = ("<i class=\"fas fa-arrow-left cms-inline-icon-gap\"></i> " + hkmTx("Tilbake til undervisning", "Back to teaching", "Volver a la enseñanza"));
            } else {
                backBtn.href = 'blogg.html';
                backBtn.innerHTML = ("<i class=\"fas fa-arrow-left cms-inline-icon-gap\"></i> " + hkmTx("Tilbake til blogg", "Back to blog", "Volver al blog"));
            }
        }

        // Populate Tags / Bottom Section
        const authorBox = document.getElementById('single-post-author-box');
        if (authorBox) {
            if (item.tags && Array.isArray(item.tags) && item.tags.length > 0) {
                // Change layout for tags only
                authorBox.style.display = 'block';
                authorBox.style.background = '#f8fafc';
                authorBox.style.padding = '20px';

                const tagsHtml = `<div class="cms-post-tags-wrap">
                    ${item.tags.map(t => `<span class="blog-tag">${t}</span>`).join('')}
                </div>`;

                authorBox.innerHTML = `
                    <h4 class="cms-post-tags-title">Emner</h4>
                    ${tagsHtml}
                `;
            } else {
                // Hide box if no tags
                authorBox.style.display = 'none';
            }
        }

        // --- Related Posts ---
        const relatedContainer = document.getElementById('single-post-related');
        if (relatedContainer) {
            let relatedItems = [];
            let heading = this.getTranslation('related_posts');
            let ctaLabel = this.getTranslation('read_more');

            if (isTeaching) {
                heading = this.getTranslation('related_teaching');
                ctaLabel = this.getTranslation('read_teaching');
                const seriesIds = Array.isArray(sourceItem?.seriesItems) ? sourceItem.seriesItems : [];
                if (seriesIds.length > 0) {
                    relatedItems = teachingItems.filter(i =>
                        (seriesIds.includes(i.id) || seriesIds.includes(i.title)) &&
                        this.getContentItemStableId(i) !== postId
                    );
                } else {
                    const teachingType = sourceItem?.teachingType || sourceItem?.category || item.teachingType || item.category;
                    relatedItems = teachingItems
                        .filter(i => this.getContentItemStableId(i) !== postId)
                        .filter(i => {
                            if (!teachingType) return true;
                            return (i.teachingType || i.category) === teachingType;
                        })
                        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
                        .slice(0, 3);
                }
            } else if (sourceItem?.relatedPosts && Array.isArray(sourceItem.relatedPosts) && sourceItem.relatedPosts.length > 0) {
                // Fetch manually selected ones
                relatedItems = blogItems.filter(i =>
                    (sourceItem.relatedPosts.includes(i.id) || sourceItem.relatedPosts.includes(i.title)) &&
                    this.getContentItemStableId(i) !== postId
                );
            } else {
                // Fallback: 3 most recent posts excluding current one
                relatedItems = blogItems
                    .filter(i => this.getContentItemStableId(i) !== postId)
                    .sort((a, b) => new Date(b.date) - new Date(a.date))
                    .slice(0, 3);
            }

            if (relatedItems.length > 0) {
                const localizedRelatedItems = this.localizeBlogItems(relatedItems);
                relatedContainer.style.display = 'block';
                relatedContainer.innerHTML = `
                    <h3 class="cms-related-heading">
                        ${heading}
                    </h3>
                    <div class="blog-grid cms-related-grid">
                        ${localizedRelatedItems.map(post => `
                            <article class="blog-card cms-related-card">
                                <a href="${this.getLocalizedLink('blogg-post.html')}?id=${encodeURIComponent(post.__stableId || this.getContentItemStableId(post))}" class="cms-related-card-link">
                                    <div class="blog-image cms-related-image">
                                        <img src="${this.getContentItemImage(post) || 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}" 
                                             alt="${post.title}" 
                                             class="cms-related-image-el" loading="lazy">
                                        ${post.category ? `<span class="cms-related-category">${post.category}</span>` : ''}
                                    </div>
                                    <div class="blog-content cms-related-content">
                                        <div class="blog-meta cms-related-meta">
                                            <span><i class="far fa-calendar"></i> ${post.date ? this.formatDate(post.date) : ''}</span>
                                            ${post.author ? `<span><i class="fas fa-user"></i> ${post.author}</span>` : ''}
                                        </div>
                                        <h4 class="cms-related-title">${post.title}</h4>
                                        <span class="cms-related-cta">
                                           ${ctaLabel} <i class="fas fa-arrow-right cms-related-cta-icon"></i>
                                        </span>
                                    </div>
                                </a>
                            </article>
                        `).join('')}
                    </div>
                `;
            } else {
                relatedContainer.style.display = 'none';
            }
        }

        // --- Interactions (Likes & Comments) ---
        if (postId) {
            if (this._currentInteractionsManager) {
                this._currentInteractionsManager.cleanup();
            }
            this._currentInteractionsManager = new InteractionsManager('blog-interactions', postId);
        }

        // Injisere Schema.org JSON-LD (GEO optimalisering)
        this.injectSchemaOrgData(item, isTeaching);
        } catch (error) {
            console.error('[ContentManager] renderSingleBlogPost failed:', error);
            container.innerHTML = ("<p>" + hkmTx("Kunne ikke laste innlegget akkurat nå.", "Could not load the post right now.", "No se pudo cargar la publicación en este momento.") + "</p>");
            revealPostContainer();
        }
    }

    injectSchemaOrgData(item, isTeaching) {
        try {
            const oldSchema = document.getElementById('dynamic-schema-ld');
            if (oldSchema) oldSchema.remove();

            const schemaType = isTeaching ? 'Article' : 'BlogPosting';
            const schema = {
                "@context": "https://schema.org",
                "@type": schemaType,
                "headline": item.title || '',
                "description": item.description || item.seoDescription || '',
                "datePublished": item.date || item.createdAt || new Date().toISOString(),
                "author": {
                    "@type": "Person",
                    "name": item.author || 'His Kingdom Ministry'
                },
                "publisher": {
                    "@type": "Organization",
                    "name": "His Kingdom Ministry",
                    "logo": {
                        "@type": "ImageObject",
                        "url": "https://hiskingdomministry.no/img/logo-hkm.png"
                    }
                }
            };

            const imageUrl = item.imageUrl || item.image || (item.authorPhoto ? item.authorPhoto : null);
            if (imageUrl) {
                schema.image = imageUrl.startsWith('http') ? imageUrl : `https://hiskingdomministry.no/${imageUrl.replace(/^\//, '')}`;
            }

            if (item.content) {
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = item.content;
                const plainText = tempDiv.textContent || tempDiv.innerText || "";
                schema.articleBody = plainText.substring(0, 5000);
            }

            const script = document.createElement('script');
            script.id = 'dynamic-schema-ld';
            script.type = 'application/ld+json';
            script.text = JSON.stringify(schema);
            document.head.appendChild(script);
            console.log(`[ContentManager] Injected dynamic Schema.org JSON-LD for ${schemaType}: "${item.title}"`);
        } catch (err) {
            console.warn('[ContentManager] Failed to inject dynamic schema:', err);
        }
    }

    async loadEvents(forceRefresh = false) {
        try {
            const { startIso, endIso } = this.getMonthRangeIso(this.currentDate);
            const cacheKey = `hkm_events_v8_${startIso}_${endIso}`;
            const isLocalDev = ['localhost', '127.0.0.1'].includes(String(window.location.hostname || '').toLowerCase());
            const integrations = await this.getContentDoc('settings_integrations', { silent: true }) || {};
            let finalEvents = [];

            // 1. Check this page’s in-memory cache with Stale-While-Revalidate
            if (!forceRefresh && !isLocalDev) {
                try {
                    const cached = pageCache.get(cacheKey);
                    if (cached) {
                        const { timestamp, events } = JSON.parse(cached);
                        // Fast 2-minute TTL for fresh event calendar data
                        if (Date.now() - timestamp < 2 * 60 * 1000
                            && Array.isArray(events)
                            && events.some(event => !event.isHoliday && !this.isEventPast(event))) {
                            // Revalidate in background if older than 30s to keep upcoming events fresh
                            if (Date.now() - timestamp > 30 * 1000) {
                                setTimeout(() => {
                                    this.loadEvents(true).then(fresh => {
                                        if (Array.isArray(fresh) && fresh.length !== (events || []).length) {
                                            if (document.querySelector('.events-grid')) {
                                                this.renderEvents(fresh);
                                            }
                                        }
                                    }).catch(() => {});
                                }, 300);
                            }
                            return events;
                        }
                    }
                } catch (e) {
                    console.warn('[ContentManager] Cache parse failed', e);
                }
            }

            const currentYear = this.currentDate.getFullYear();
            const holidayEvents = this.getNorwegianHolidays(currentYear);
            const rangeStart = new Date(startIso);
            const rangeEnd = new Date(endIso);
            const monthHolidays = holidayEvents.filter(event => {
                const eventDate = this.parseEventDate(event.start || event.date);
                if (!eventDate) return false;
                return eventDate >= rangeStart && eventDate <= rangeEnd;
            });
            const gcal = integrations?.googleCalendar || {};
            const apiKey = gcal.apiKey || '';
            const calendarListRaw = Array.isArray(integrations?.googleCalendars)
                ? integrations.googleCalendars
                : [];
            const calendarList = calendarListRaw
                .filter((item) => item && typeof item === 'object')
                .map((item) => ({
                    id: item.id || item.calendarId || '',
                    label: item.label || item.name || ''
                }))
                .filter((item) => item.id);

            const calendars = calendarList.length > 0
                ? calendarList
                : (gcal.calendarId ? [{ id: gcal.calendarId, label: gcal.label || 'Arrangementer' }] : []);

            let gcalEvents = [];
            if (apiKey && calendars.length > 0) {
                const results = await Promise.all(
                    calendars.map(async (calendar) => {
                        const items = await this.fetchGoogleCalendarEvents(apiKey, calendar.id, startIso, endIso);
                        return (items || []).map(event => ({
                            ...event,
                            sourceId: `gcal:${calendar.id}`,
                            sourceLabel: calendar.label || calendar.id
                        }));
                    })
                );
                gcalEvents = results.flat();
            }

            // 3. Fetch Firestore events (always, to allow overrides or manual events)
            const eventData = await this.getContentDoc('collection_events', { silent: true });
            const firebaseItems = Array.isArray(eventData) ? eventData : (eventData?.items || []);
            const taggedFirebase = firebaseItems.map(event => ({
                ...event,
                sourceId: 'manual',
                sourceLabel: 'Interne arrangementer'
            }));

            // 4. Merge Logic
            if (gcalEvents.length > 0) {
                // Use GCal as base, but override with Firebase if ID or Title/Date matches
                finalEvents = gcalEvents.map(gEvent => {
                    return this._mergeEventWithFirestore(gEvent, taggedFirebase);
                });

                // Add Firebase events that DON'T match GCal
                const uniqueFirebase = taggedFirebase.filter(fEvent =>
                    !gcalEvents.some(gEvent =>
                        (fEvent.gcalId && fEvent.gcalId === gEvent.id) ||
                        (gEvent.title === fEvent.title && this.isSameDay(this.parseEventDate(fEvent.date), this.parseEventDate(gEvent.start)))
                    )
                );
                finalEvents = [...finalEvents, ...uniqueFirebase, ...monthHolidays];
            } else {
                finalEvents = [...taggedFirebase, ...monthHolidays];
            }

            // 5. Fetch course page events directly from collection_courses in Firestore
            try {
                const courseDoc = await this.getContentDoc('collection_courses', { silent: true });
                const courseItems = Array.isArray(courseDoc) ? courseDoc : (courseDoc?.items || []);
                
                courseItems.forEach(course => {
                    if (Array.isArray(course.lessons)) {
                        course.lessons.forEach((lesson, index) => {
                            if (lesson.date) {
                                let startIso = lesson.date;
                                if (startIso.length === 16) {
                                    startIso += ':00+02:00';
                                } else if (!startIso.includes('+') && !startIso.endsWith('Z')) {
                                    startIso += '+02:00';
                                }
                                const startDateObj = new Date(startIso);
                                const endDateObj = new Date(startDateObj.getTime() + 90 * 60 * 1000); // 1.5 hours duration
                                const endIso = endDateObj.toISOString();

                                const courseEvtId = `course-event-${course.id || 'c'}-${lesson.id || index}`;
                                const lessonTitle = lesson.title || `Leksjon ${index + 1}`;
                                const fullTitle = course.title ? `${course.title} – ${lessonTitle}` : lessonTitle;

                                const imgUrl = lesson.imageUrl || lesson.image || lesson.thumbnail || course.imageUrl || course.image || course.thumbnail || 'https://images.unsplash.com/photo-1553729784-e91953dec042?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w2MzIzNjJ8MHwxfHNlYXJjaHwxM3x8QmlibGV8ZW58MHx8fHwxNzgzNjc3NTk3fDA&ixlib=rb-4.1.0&q=80&w=1080';

                                const courseEvent = {
                                    id: courseEvtId,
                                    title: fullTitle,
                                    description: lesson.description || course.description || '',
                                    excerpt: lesson.description || course.description || '',
                                    location: 'HKM Online / Kurs',
                                    start: startIso,
                                    end: endIso,
                                    date: startIso,
                                    imageUrl: imgUrl,
                                    image: imgUrl,
                                    dashboardImage: imgUrl,
                                    link: `kurs-detaljer.html?id=${course.id || ''}`,
                                    source: 'manual',
                                    isFeatured: true
                                };
                                const courseEvtTr = buildCourseEventTranslations(course, lesson, index);
                                if (courseEvtTr) courseEvent.translations = courseEvtTr;

                                if (!finalEvents.some(e => e.id === courseEvtId || (e.title === fullTitle && this.isSameDay(this.parseEventDate(e.start || e.date), startDateObj)))) {
                                    finalEvents.push(courseEvent);
                                }
                            }
                        });
                    }
                });
            } catch (err) {
                console.warn('Could not load course events from collection_courses:', err);
            }

            const fallbackCourseImg = 'https://images.unsplash.com/photo-1553729784-e91953dec042?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w2MzIzNjJ8MHwxfHNlYXJjaHwxM3x8QmlibGV8ZW58MHx8fHwxNzgzNjc3NTk3fDA&ixlib=rb-4.1.0&q=80&w=1080';

            // Fallback default events from course page if collection_courses fails or is empty
            const defaultEvents = [
                {
                    id: 'seerkurs-del1-2026-08-07',
                    title: 'Seerkurs med aktivering – Leksjon 1: Hvordan se i ånden',
                    description: 'Hvordan se i ånden og hvordan bruke bibelvers til å se i ånden.',
                    excerpt: 'Hvordan se i ånden og hvordan bruke bibelvers til å se i ånden.',
                    location: 'HKM Online / Kurs',
                    start: '2026-08-07T19:00:00+02:00',
                    end: '2026-08-07T20:30:00+02:00',
                    imageUrl: fallbackCourseImg,
                    image: fallbackCourseImg,
                    dashboardImage: fallbackCourseImg,
                    link: 'kurs-detaljer.html?id=course_1783677988451',
                    source: 'manual',
                    isFeatured: true
                },
                {
                    id: 'seerkurs-del2-2026-08-14',
                    title: 'Seerkurs med aktivering – Leksjon 2: Hvordan tre foran nådens trone',
                    description: 'Hvordan tre foran nådens trone.',
                    excerpt: 'Hvordan tre foran nådens trone.',
                    location: 'HKM Online / Kurs',
                    start: '2026-08-14T19:00:00+02:00',
                    end: '2026-08-14T20:30:00+02:00',
                    imageUrl: fallbackCourseImg,
                    image: fallbackCourseImg,
                    dashboardImage: fallbackCourseImg,
                    link: 'kurs-detaljer.html?id=course_1783677988451',
                    source: 'manual',
                    isFeatured: true
                },
                {
                    id: 'seerkurs-del3-2026-08-21',
                    title: 'Seerkurs med aktivering – Leksjon 3: Møte med Jesus',
                    description: 'Møte med Jesus.',
                    excerpt: 'Møte med Jesus.',
                    location: 'HKM Online / Kurs',
                    start: '2026-08-21T19:00:00+02:00',
                    end: '2026-08-21T20:30:00+02:00',
                    imageUrl: fallbackCourseImg,
                    image: fallbackCourseImg,
                    dashboardImage: fallbackCourseImg,
                    link: 'kurs-detaljer.html?id=course_1783677988451',
                    source: 'manual',
                    isFeatured: true
                }
            ];

            defaultEvents.forEach(defEvt => {
                if (!finalEvents.some(e => e.id === defEvt.id || (e.title && e.title.includes('Seerkurs med aktivering') && this.isSameDay(this.parseEventDate(e.start || e.date), this.parseEventDate(defEvt.start))))) {
                    finalEvents.push(defEvt);
                }
            });

            if (isLocalDev) {
                try {
                    console.info('[ContentManager] loadEvents debug', {
                        forceRefresh: Boolean(forceRefresh),
                        apiKeyConfigured: Boolean(apiKey),
                        calendarsConfigured: calendars.length,
                        gcalEvents: gcalEvents.length,
                        firebaseManualEvents: taggedFirebase.length,
                        holidays: monthHolidays.length,
                        finalEvents: finalEvents.length,
                        nonHolidayEvents: finalEvents.filter(e => !e?.isHoliday).length,
                        firstNonHoliday: finalEvents.find(e => !e?.isHoliday) || null
                    });
                } catch (debugErr) {
                    // noop
                }
            }

            // If we only ended up with holidays while event sources are configured, a stale/partial state
            // may have slipped through. Retry once without cache before giving up.
            const nonHolidayCount = finalEvents.filter(e => !e?.isHoliday).length;
            const hasEventSourcesConfigured = Boolean((apiKey && calendars.length > 0) || taggedFirebase.length > 0);
            if (!forceRefresh && hasEventSourcesConfigured && nonHolidayCount === 0) {
                console.warn('[ContentManager] loadEvents returned only holidays/empty. Retrying once with forceRefresh...');
                return this.loadEvents(true);
            }

            // Save to Cache
            if (!isLocalDev && finalEvents.some(event => !event.isHoliday && !this.isEventPast(event))) {
                try {
                    pageCache.set(cacheKey, JSON.stringify({
                        timestamp: Date.now(),
                        events: finalEvents
                    }));
                } catch (e) {
                    console.warn('[ContentManager] Failed to cache events', e);
                }
            }

            return finalEvents;

        } catch (err) {
            const isLocalFile = window.location.protocol === 'file:';
            this.reportError('loadEvents', err, {
                notifyUser: !isLocalFile, // Only notify if NOT a local file
                userMessage: hkmTx("Kunne ikke laste arrangementer akkurat nå.", "Could not load events right now.", "No se pudieron cargar los eventos en este momento.")
            });
            return [];
        }
    }


    setupCalendarNavigation() {
        const prevBtn = document.getElementById('prev-month');
        const nextBtn = document.getElementById('next-month');
        const todayBtn = document.getElementById('today-btn');

        if (prevBtn) prevBtn.onclick = async () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.agendaMonthsToShow = 1; // Reset
            await this.refreshCalendarView();
        };

        if (nextBtn) nextBtn.onclick = async () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.agendaMonthsToShow = 1; // Reset
            await this.refreshCalendarView();
        };

        if (todayBtn) todayBtn.onclick = async () => {
            this.currentDate = new Date();
            this.agendaMonthsToShow = 1; // Reset
            await this.refreshCalendarView();
        };
    }

    async refreshCalendarView() {
        const events = await this.loadEvents();
        this.setCalendarEvents(events || []);
        this.renderCalendarView();
    }

    setCalendarEvents(events) {
        this.calendarEvents = Array.isArray(events) ? events : [];
        const sources = this.collectCalendarSources(this.calendarEvents);
        if (!this.activeCalendarSources) {
            this.activeCalendarSources = new Set(sources.map(source => source.id));
        } else {
            sources.forEach(source => {
                if (!this.activeCalendarSources.has(source.id)) {
                    this.activeCalendarSources.add(source.id);
                }
            });
        }
        this.renderCalendarFilters(sources);
    }

    collectCalendarSources(events) {
        const sourceMap = new Map();
        (events || []).forEach(event => {
            const sourceId = event.sourceId || (event.isHoliday ? 'holiday' : 'unknown');
            const sourceLabel = event.sourceLabel || (event.isHoliday ? hkmTx("Helligdager", "Public holidays", "Festivos") : 'Kalender');
            if (!sourceMap.has(sourceId)) {
                sourceMap.set(sourceId, { id: sourceId, label: sourceLabel });
            }
        });
        return Array.from(sourceMap.values());
    }

    renderCalendarFilters(sources) {
        const container = document.querySelector('.calendar-container');
        if (!container) return;

        const header = container.querySelector('.calendar-header');
        const agendaHeader = container.querySelector('.calendar-agenda-header');
        if (!header || !agendaHeader) return;

        const headerFilters = this.ensureFilterRow(header, 'calendar-header-filters', true);

        const renderRow = (row) => {
            if (!sources.length) {
                row.innerHTML = '';
                return;
            }

            row.innerHTML = sources.map(source => {
                const active = this.activeCalendarSources?.has(source.id) ? 'active' : '';
                const label = this.escapeHtml(source.label);
                return `<button type="button" class="cal-filter-btn ${active}" data-source-id="${source.id}">${label}</button>`;
            }).join('');

            const buttons = row.querySelectorAll('.cal-filter-btn');
            buttons.forEach(button => {
                button.addEventListener('click', () => {
                    const sourceId = button.getAttribute('data-source-id');
                    if (!sourceId) return;

                    if (this.activeCalendarSources?.has(sourceId)) {
                        this.activeCalendarSources.delete(sourceId);
                        button.classList.remove('active');
                    } else {
                        this.activeCalendarSources.add(sourceId);
                        button.classList.add('active');
                    }

                    this.renderCalendarView();
                });
            });
        };

        renderRow(headerFilters);

        const agendaFilters = agendaHeader.parentElement?.querySelector('.calendar-agenda-filters');
        if (agendaFilters) agendaFilters.remove();
    }

    ensureFilterRow(parent, className, afterParent = false) {
        const scope = afterParent ? parent.parentElement : parent;
        let row = scope?.querySelector(`.${className}`);
        if (!row) {
            row = document.createElement('div');
            row.className = `calendar-filters ${className}`;
            if (afterParent) {
                parent.insertAdjacentElement('afterend', row);
            } else {
                parent.appendChild(row);
            }
        }
        return row;
    }

    renderCalendarView() {
        const filtered = this.getFilteredEvents(this.calendarEvents || []);
        this.renderCalendar(filtered);
        this.renderAgenda(filtered, '#calendar-agenda-list');
    }

    getFilteredEvents(events) {
        if (!this.activeCalendarSources) return events || [];
        if (this.activeCalendarSources.size === 0) return [];
        return (events || []).filter(event => {
            const sourceId = event.sourceId || (event.isHoliday ? 'holiday' : 'unknown');
            return this.activeCalendarSources.has(sourceId);
        });
    }

    escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    renderCalendar(events) {
        const grid = document.getElementById('calendar-grid');
        const monthTitle = document.getElementById('current-month-year');
        if (!grid || !monthTitle) return;

        // Set Month Title
        const monthNames = ["Januar", "Februar", "Mars", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Desember"];
        monthTitle.innerText = `${monthNames[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;

        // Clear previous cells (keeping headers)
        const headers = grid.querySelectorAll('.cal-day-header');
        grid.innerHTML = '';
        headers.forEach(h => grid.appendChild(h));

        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();

        // First day of month (Adjusted for Mon-Sun)
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1; // 0=Mon, 6=Sun

        // Days in month
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        // Days in previous month
        const prevMonthDays = new Date(year, month, 0).getDate();

        // Total cells needed (multiple of 7)
        const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

        for (let i = 0; i < totalCells; i++) {
            const cell = document.createElement('div');
            cell.className = 'cal-cell';

            let displayDay;
            let currentCellDate;

            if (i < startOffset) {
                // Prev Month
                cell.classList.add('other-month');
                displayDay = prevMonthDays - startOffset + i + 1;
                currentCellDate = new Date(year, month - 1, displayDay);
            } else if (i < startOffset + daysInMonth) {
                // Current Month
                displayDay = i - startOffset + 1;
                currentCellDate = new Date(year, month, displayDay);

                const today = new Date();
                if (displayDay === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
                    cell.classList.add('today');
                }
            } else {
                // Next Month
                cell.classList.add('other-month');
                displayDay = i - (startOffset + daysInMonth) + 1;
                currentCellDate = new Date(year, month + 1, displayDay);
            }

            cell.innerHTML = `<div class="day-num">${displayDay}</div><div class="cal-events"></div>`;

            // Add Events to this cell
            const cellEvents = (events || []).filter(e => {
                const eDate = this.parseEventDate(e.start || e.date);
                if (!eDate) return false;
                return eDate.getDate() === currentCellDate.getDate() &&
                    eDate.getMonth() === currentCellDate.getMonth() &&
                    eDate.getFullYear() === currentCellDate.getFullYear();
            });

            const eventsContainer = cell.querySelector('.cal-events');
            cellEvents.forEach(e => {
                const tag = document.createElement('div');
                tag.className = 'cal-event-tag';

                // Add past event class if applicable
                if (this.isEventPast(e)) {
                    tag.classList.add('cms-past-event-tag');
                }

                tag.innerText = e.title;
                const eventTime = this.parseEventDate(startValue);
                const hasTime = this.eventHasTime(startValue);
                const timeLabel = eventTime && hasTime
                    ? eventTime.toLocaleTimeString('no-NO', { hour: '2-digit', minute: '2-digit' })
                    : hkmTx("Tid ikke satt", "Time not set", "Hora no definida");
                tag.title = `${e.title}\nKl: ${timeLabel}\n${e.location || ''}`;

                const eventKey = this.getEventKey(e);
                tag.setAttribute('data-event-key', eventKey);
                tag.classList.add('event-modal-trigger');

                eventsContainer.appendChild(tag);
            });

            this.bindEventModalTriggers(eventsContainer);

            grid.appendChild(cell);
        }
        this.setEventCache(events || []);
    }

    async fetchGoogleCalendarEvents(apiKey, calendarId, timeMin, timeMax) {
        try {
            const minIso = timeMin || new Date().toISOString();
            const maxIso = timeMax || '';
            const maxParam = maxIso ? `&timeMax=${encodeURIComponent(maxIso)}` : '';
            const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?key=${apiKey}&timeMin=${encodeURIComponent(minIso)}${maxParam}&orderBy=startTime&singleEvents=true&maxResults=250`;

            const response = await fetch(url);
            if (!response.ok) {
                console.warn(`[ContentManager] GCal API returned status ${response.status}`);
                return [];
            }
            const data = await response.json();

            if (data.error) {
                console.error("❌ GCal Error:", data.error.message);
                return [];
            }

            return data.items.map(item => ({
                id: item.id,
                title: item.summary,
                description: item.description || '',
                location: item.location || '',
                start: item.start.dateTime || item.start.date,
                end: item.end.dateTime || item.end.date,
                link: item.htmlLink,
                hangoutLink: item.hangoutLink || null,
                conferenceData: item.conferenceData || null
            }));
        } catch (err) {
            console.error("❌ Failed to fetch Google Calendar events:", err);
            return [];
        }
    }

    async fetchSingleGoogleCalendarEvent(apiKey, calendarId, eventId) {
        try {
            const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}?key=${apiKey}`;
            const response = await fetch(url);

            if (!response.ok) {
                if (response.status === 404) return null; // Not found
                throw new Error(`GCal API responded with ${response.status}`);
            }

            const item = await response.json();

            return {
                id: item.id,
                title: item.summary,
                description: item.description || '',
                location: item.location || '',
                start: item.start.dateTime || item.start.date,
                end: item.end.dateTime || item.end.date,
                link: item.htmlLink,
                hangoutLink: item.hangoutLink || null,
                conferenceData: item.conferenceData || null,
                sourceId: `gcal:${calendarId}`,
                sourceLabel: 'Google Calendar'
            };
        } catch (err) {
            console.warn(`[ContentManager] Failed to fetch single event ${eventId}:`, err);
            return null;
        }
    }

    getEventCardExcerpt(event) {
        const raw = event.seoDescription || event.excerpt || event.description || event.content || '';
        if (typeof raw !== 'string') return '';
        // Preserve paragraphs before extracting text from calendar/Zoom invitations.
        const container = document.createElement('div');
        container.innerHTML = raw.replace(/<br\s*\/?\s*>|<\/p>|<\/div>/gi, '\n');
        container.querySelectorAll('script,style').forEach(node => node.remove());
        let text = (container.textContent || '')
            .replace(/(?:https?:\/\/|www\.)[^\s<>]+/gi, '')
            .replace(/(?:meeting\s*id|møte[-\s]*id|id\s+de\s+reuni[oó]n)\s*:?\s*[\d\s-]+/gi, '')
            .replace(/(?:passcode|password|passord|contrase[ñn]a|c[oó]digo\s+de\s+acceso)\s*:?\s*[^\s]+/gi, '')
            .replace(/(?:join\s+zoom\s+meeting|bli\s+med\s+(?:i|på)\s+zoom[-\s]*møtet|unirse\s+a\s+la\s+reuni[oó]n\s+zoom)\s*:?/gi, '')
            .replace(/\s+/g, ' ').trim();
        if (text.toLocaleLowerCase() === String(event.title || '').trim().toLocaleLowerCase()) return '';
        if (text.length > 120) text = text.slice(0, 117).replace(/\s+\S*$/, '').trimEnd() + '…';
        return text;
    }

    renderEvents(events) {
        if (window.cmsLog) window.cmsLog(`Viser ${events ? events.length : 0} arrangementer...`);
        const container = document.querySelector('.events-grid');
        if (!container) {
            if (window.cmsLog) window.cmsLog('FEIL: Fant ikke .events-grid');
            return;
        }

        try {
            // Cache events for modal usage
            this.setEventCache(events);

            if (!events || events.length === 0) {
                container.innerHTML = `
                    <div class="events-empty-state cms-events-empty-state">
                        <h3 class="cms-events-empty-title">${hkmTx("Ingen kommende arrangementer", "No upcoming events", "No hay próximos eventos")}</h3>
                        <p>${hkmTx("Vi har foreløpig ingen planlagte arrangementer i kalenderen.", "We have no events planned in the calendar yet.", "Por ahora no tenemos eventos previstos en el calendario.")}</p>
                    </div>
                `;
                return;
            }

            // Filter out holidays from the "boxes" (cards) view
            // AND filter out past events from boxes correctly
            const now = new Date();
            const filteredEvents = (events || []).filter(e => {
                if (e.isHoliday) return false;

                // For "boxes", we only want future events (or events currently happening)
                return !this.isEventPast(e);
            });

            // Ensure chronological order (earliest upcoming event first)
            filteredEvents.sort((a, b) => {
                const aDate = this.parseEventDate(a.start || a.date);
                const bDate = this.parseEventDate(b.start || b.date);
                const aTime = aDate ? aDate.getTime() : Number.POSITIVE_INFINITY;
                const bTime = bDate ? bDate.getTime() : Number.POSITIVE_INFINITY;
                return aTime - bTime;
            });

            // The events page shows a first batch and a «Vis mer» button for the rest.
            // 12 fills whole rows in the 3-, 2- and 1-column layouts.
            const EVENTS_PAGE_SIZE = 12;
            const isIndexPage = this.pageId === 'index';
            if (!this._eventsVisibleCount) this._eventsVisibleCount = EVENTS_PAGE_SIZE;
            const displayEvents = isIndexPage
                ? filteredEvents.slice(0, 3)
                : filteredEvents.slice(0, this._eventsVisibleCount);

            if (['localhost', '127.0.0.1'].includes(String(window.location.hostname || '').toLowerCase())) {
                console.info('[ContentManager] renderEvents debug', {
                    pageId: this.pageId,
                    inputEvents: Array.isArray(events) ? events.length : 0,
                    nonHolidayEvents: filteredEvents.length,
                    displayEvents: displayEvents.length
                });
            }

            const html = displayEvents.map(event => {
                try {
                    const eventKey = this.getEventKey(event);
                    const startValue = event.start || event.date;
                    const startDate = this.parseEventDate(startValue);
                    const hasTime = this.eventHasTime(startValue);
                    const day = startDate ? startDate.getDate() : '--';
                    const lang = document.documentElement.lang || 'no';
                    const locale = lang === 'en' ? 'en-US' : (lang === 'es' ? 'es-ES' : 'nb-NO');

                    const monthStr = startDate
                        ? startDate.toLocaleString(locale, { month: 'short' }).replace('.', '')
                        : '--';
                    const monthUpper = monthStr.charAt(0).toUpperCase() + monthStr.slice(1);

                    const dateLabel = startDate
                        ? startDate.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
                        : '';

                    let timeLabel = '';
                    if (hasTime && startDate) {
                        const startTime = startDate.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
                        const atPrefix = lang === 'en' ? 'at' : (lang === 'es' ? 'a las' : 'kl.');
                        timeLabel = `, ${atPrefix} ${startTime}`;
                    }

                    const imageSrc = this._getEventImage(event);
                    const imageAlt = event.title || 'Arrangement';
                    const fallbackSrc = this.getFallbackEventImage(event);

                    const limitExcerpt = this.getEventCardExcerpt(event);

                    // Cards open the site's event detail page; calendar links remain event data.
                    const detailsUrl = this.getLocalizedLink('arrangement-detaljer.html') + '?id=' + encodeURIComponent(eventKey);

                    return `
                        <a href="${detailsUrl}" class="event-card">
                            <div class="event-image">
                                <div class="event-image-zoom">
                                    <img src="${imageSrc}" alt="${imageAlt}" loading="lazy" onerror="this.onerror=null; this.src='${fallbackSrc}';">
                                </div>
                                <div class="event-date">
                                    <span class="month">${monthUpper}</span>
                                    <span class="day">${day}</span>
                                </div>
                            </div>
                            <div class="event-content">
                                <h3 class="event-title">${event.title || 'Uten tittel'}</h3>
                                ${limitExcerpt ? `
                                    <p class="event-desc-excerpt" style="font-size: 0.9rem; color: #64748b; margin-bottom: 12px; line-clamp: 2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.45;">
                                        ${this.escapeHtml(limitExcerpt)}
                                    </p>
                                ` : ''}
                                <div class="event-meta" style="font-weight: 600; color: var(--text-light); display: flex; align-items: center; gap: 6px; margin-top: auto; font-size: 0.92rem;">
                                    <span class="material-symbols-outlined" style="font-size: 16px; color: #d17d39;">calendar_today</span>
                                    <span>${dateLabel}${timeLabel}</span>
                                </div>
                            </div>
                        </a>
                    `;
                } catch (innerErr) {
                    console.error('Error rendering single event:', innerErr, event);
                    return ''; // Skip invalid event
                }
            }).join('');

            container.innerHTML = protectMediaHtml(html);

            if (!isIndexPage) {
                this.renderEventsLoadMore(container, events, filteredEvents.length, displayEvents.length, EVENTS_PAGE_SIZE);
            }

        } catch (err) {
            if (window.cmsLog) window.cmsLog('CRASH i renderEvents: ' + err.message);
            console.error(err);
        }
    }

    renderEventsLoadMore(container, events, total, shown, pageSize) {
        const existing = container.parentNode && container.parentNode.querySelector('.events-load-more');
        if (existing) existing.remove();
        if (shown >= total) return;

        const wrap = document.createElement('div');
        wrap.className = 'events-load-more';

        const status = document.createElement('p');
        status.className = 'events-load-more-status';
        status.textContent = hkmTx(`Viser ${shown} av ${total} arrangementer`, `Showing ${shown} of ${total} events`, `Mostrando ${shown} de ${total} eventos`);

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-secondary events-load-more-btn';
        button.textContent = hkmTx('Vis mer', 'Show more', 'Ver más');
        button.addEventListener('click', () => {
            const firstNewIndex = shown;
            this._eventsVisibleCount = shown + pageSize;
            this.renderEvents(events);
            // Move keyboard focus to the first new card so the list continues naturally.
            const cards = container.querySelectorAll('.event-card');
            if (cards[firstNewIndex]) cards[firstNewIndex].focus({ preventScroll: true });
        });

        wrap.appendChild(status);
        wrap.appendChild(button);
        container.insertAdjacentElement('afterend', wrap);
    }

    renderAgenda(events, selector) {
        const container = document.querySelector(selector);
        if (!container) return;
        this.setEventCache(events || []);

        if (!events || events.length === 0) {
            container.innerHTML = ("<li class=\"agenda-empty\">" + hkmTx("Ingen kommende arrangementer er registrert.", "No upcoming events are registered.", "No hay próximos eventos registrados.") + "</li>");
            return;
        }

        const sorted = [...events].sort((a, b) => {
            const aDate = this.parseEventDate(a.start || a.date);
            const bDate = this.parseEventDate(b.start || b.date);
            const aTime = aDate ? aDate.getTime() : Number.POSITIVE_INFINITY;
            const bTime = bDate ? bDate.getTime() : Number.POSITIVE_INFINITY;
            return aTime - bTime;
        });

        // Calculate cutoff date based on agendaMonthsToShow
        const cutoffDate = new Date(this.currentDate);
        cutoffDate.setMonth(cutoffDate.getMonth() + this.agendaMonthsToShow);
        // Set to first day of next month after range
        cutoffDate.setDate(1);
        cutoffDate.setHours(0, 0, 0, 0);

        const visibleEvents = sorted.filter(e => {
            if (this.isEventPast(e)) return false;
            const d = this.parseEventDate(e.start || e.date);
            return d && d < cutoffDate;
        });

        const hasMore = visibleEvents.length < sorted.length;

        const listHtml = visibleEvents.map(event => {
            const eventKey = this.getEventKey(event);
            const startValue = event.start || event.date;
            const startDate = this.parseEventDate(startValue);
            const hasTime = this.eventHasTime(startValue);
            const lang = document.documentElement.lang || 'no';
            const locale = lang === 'en' ? 'en-US' : (lang === 'es' ? 'es-ES' : 'nb-NO');

            const dayNum = startDate
                ? startDate.toLocaleDateString(locale, { day: '2-digit' })
                : '--';
            const monthStr = startDate
                ? startDate.toLocaleDateString(locale, { month: 'short' }).replace('.', '')
                : '--';
            const weekdayStr = startDate
                ? startDate.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')
                : '';
            const timeStr = startDate && hasTime
                ? startDate.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
                : '';
            const timeLabel = timeStr ? timeStr : hkmTx("Tid ikke satt", "Time not set", "Hora no definida");
            const location = event.location || hkmTx("Sted ikke satt", "Location not set", "Lugar no definido");

            // Check if event is in the past for graying out
            const isPast = this.isEventPast(event);
            const pastClass = isPast ? 'cms-past-event-agenda' : '';

            return `
                <li class="calendar-agenda-item ${pastClass}">
                    <div class="agenda-date-col">
                        <span class="agenda-day">${dayNum}</span>
                        <span class="agenda-month">${monthStr}</span>
                        <span class="agenda-weekday">${weekdayStr}</span>
                    </div>
                    <div class="agenda-time-col">
                        <span class="agenda-dot"></span>
                        <span class="agenda-time">${timeLabel}</span>
                    </div>
                    <div class="agenda-main">
                        <span class="agenda-title">${event.title}</span>
                        <span class="agenda-meta">${location}</span>
                    </div>
                    <button type="button" class="agenda-link event-modal-trigger" data-event-key="${eventKey}">Detaljer</button>
                </li>
                `;
        }).join('');

        container.innerHTML = listHtml;

        if (hasMore) {
            const btnContainer = document.createElement('li');
            btnContainer.style.textAlign = 'center';
            btnContainer.style.padding = '15px';
            btnContainer.style.listStyle = 'none';

            const loadMoreBtn = document.createElement('button');
            loadMoreBtn.className = 'btn btn-agenda-load'; // Specific class for visibility
            loadMoreBtn.innerText = hkmTx("Last flere arrangementer", "Load more events", "Cargar más eventos");
            loadMoreBtn.style.fontSize = '14px';

            loadMoreBtn.onclick = () => {
                this.agendaMonthsToShow++;
                this.renderAgenda(events, selector);
            };

            btnContainer.appendChild(loadMoreBtn);
            container.appendChild(btnContainer);
        }

        this.bindEventModalTriggers(container);
    }

    setEventCache(events) {
        this.eventCache = new Map();
        if (Array.isArray(events)) {
            events.forEach(event => {
                const key = this.getEventKey(event);
                if (key) this.eventCache.set(key, event);
            });
        }
    }

    getEventKey(event) {
        if (!event) return '';
        return event.id || `${event.title || 'event'}| ${event.start || event.date || ''} `;
    }

    /**
     * Dynamically render Testimonials or fallback to empty
     */
    renderTestimonials(testimonials) {
        const section = document.querySelector('.testimonials');
        if (section) {
            section.style.display = 'none';
        }
    }

    extractFacebookPageIdentifier(value) {
        if (typeof value !== 'string') return '';
        const trimmed = value.trim();
        if (!trimmed) return '';

        if (!/^https?:\/\//i.test(trimmed)) {
            if (/facebook\.com\//i.test(trimmed)) {
                return this.extractFacebookPageIdentifier(`https://${trimmed.replace(/^\/+/, '')}`);
            }
            return trimmed.replace(/^@+/, '').trim();
        }

        try {
            const parsed = new URL(trimmed);
            const queryId = parsed.searchParams.get('id');
            if (queryId && queryId.trim()) {
                return queryId.trim();
            }

            const ignoredSegments = new Set([
                'pages',
                'pg',
                'profile.php',
                'posts',
                'events',
                'watch',
                'photos',
                'videos',
                'reel',
                'share'
            ]);
            const segments = parsed.pathname
                .split('/')
                .map((segment) => segment.trim())
                .filter(Boolean);

            for (const segment of segments) {
                if (!ignoredSegments.has(segment.toLowerCase())) {
                    return segment.replace(/^@+/, '').trim();
                }
            }
        } catch (error) {
            return trimmed
                .replace(/^https?:\/\//i, '')
                .replace(/^www\./i, '')
                .replace(/^facebook\.com\//i, '')
                .split(/[/?#]/)[0]
                .replace(/^@+/, '')
                .trim();
        }

        return '';
    }

    getFacebookFeedConfig() {
        const section = document.getElementById('facebook-feed');
        const pageContent = (window.HKM_PAGE_CONTENT && this.pageId && window.HKM_PAGE_CONTENT[this.pageId]) || {};
        const feedDoc = (window.HKM_CONTENT_DOCS && window.HKM_CONTENT_DOCS.settings_facebook_feed) || null;
        const sectionLink = section ? section.querySelector('.facebook-feed-cta') : null;
        const feedContent = this.getValueByPath(feedDoc || {}, 'facebookFeed')
            || this.getValueByPath(pageContent, 'facebookFeed')
            || {};
        const cardCount = section ? section.querySelectorAll('.facebook-post-card').length : 3;
        let livePostCount = Number(feedContent.livePostCount);

        if (!Number.isFinite(livePostCount)) {
            livePostCount = cardCount || 3;
        }

        livePostCount = Math.min(Math.max(Math.round(livePostCount), 1), Math.max(cardCount, 1));

        return {
            section,
            enabled: feedContent.enabled !== false,
            useLiveFeed: feedContent.useLiveFeed !== false,
            livePostCount,
            pageId: (typeof feedContent.pageId === 'string' ? feedContent.pageId.trim() : '')
                || this.extractFacebookPageIdentifier(typeof feedContent.pageUrl === 'string' ? feedContent.pageUrl : '')
                || this.extractFacebookPageIdentifier(sectionLink?.getAttribute('href') || ''),
            pageUrl: (typeof feedContent.pageUrl === 'string' ? feedContent.pageUrl.trim() : '')
                || (sectionLink?.getAttribute('href') || '').trim(),
            feedUrl: (typeof feedContent.feedUrl === 'string' ? feedContent.feedUrl.trim() : ''),
            feedSource: (typeof feedContent.feedSource === 'string' && feedContent.feedSource.trim()) ? feedContent.feedSource.trim() : 'meta',
            juicerFeedId: typeof feedContent.juicerFeedId === 'string' ? feedContent.juicerFeedId.trim() : 'hiskingdomministry777'
        };
    }

    getFacebookFeedUrls(limit = 3, { pageId = '', pageUrl = '' } = {}) {
        const params = new URLSearchParams({ limit: String(limit) });
        if (pageId) params.set('pageId', pageId);
        if (pageUrl) params.set('pageUrl', pageUrl);
        const projectId = (window.firebaseConfig && window.firebaseConfig.projectId) || 'his-kingdom-ministry';
        const urls = [`/api/facebook-feed?${params.toString()}`];
        const cloudFunctionUrl = `https://us-central1-his-kingdom-ministry.cloudfunctions.net/facebookFeed?${params.toString()}`;

        if (!urls.includes(cloudFunctionUrl)) {
            urls.push(cloudFunctionUrl);
        }

        return urls;
    }

    async loadFacebookFeed() {
        const config = this.getFacebookFeedConfig();
        const { section } = config;
        if (!section) return;

        const getFallbackImageByContent = (text) => {
            if (!text || typeof text !== 'string') return '/img/fb_fallback_bible.jpg';
            const norm = text.toLowerCase();
            if (/basar|bazaar|sommerbasar|gave|butikk|design|kjøp|vipps/i.test(norm)) return '/img/fb_fallback_bazaar.jpg';
            if (/lovsang|worship|lovsynge|podcast|spotify|youtube|episode|sang|musikk|lytt/i.test(norm)) return '/img/fb_fallback_worship.jpg';
            if (/bibel|bible|tidslinje|leseplan|undervisning|studie|skrift|ordet/i.test(norm)) return '/img/fb_fallback_bible.jpg';
            if (/kirke|church|dallas|walls|shake|prophetic|samling|møte|fellesskap/i.test(norm)) return '/img/fb_fallback_church.jpg';
            if (/bønn|pray|gud|jesus|tro|faith/i.test(norm)) return '/img/fb_fallback_prayer.jpg';
            return '/img/fb_fallback_bible.jpg';
        };

        if (!config.enabled) {
            section.style.display = 'none';
            return;
        }

        // Only show immediately if we are NOT using live feed (showing static/cached content)
        if (!config.useLiveFeed) {
            section.style.display = '';
            return;
        }

        // Juicer.io Integration (parsed on client side into custom cards)
        if (config.feedSource === 'juicer' && config.juicerFeedId) {
            if (!window.SitePrivacy?.allows('media')) {
                if (!this._juicerPrivacyListener) {
                    this._juicerPrivacyListener = () => { if (!this._juicerPrivacyLoaded && window.SitePrivacy?.allows('media')) { this._juicerPrivacyLoaded = true; this.loadFacebookFeed(); } };
                    window.addEventListener('siteprivacychange', this._juicerPrivacyListener);
                }
                return; // Keep the site's existing static cards until external content is allowed.
            }
            try {
                // Use JSONP to bypass CORS restrictions in the browser
                const callbackName = 'juicer_jsonp_' + Date.now() + Math.round(Math.random() * 1000);
                const payload = await new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = `https://www.juicer.io/api/feeds/${config.juicerFeedId}?callback=${callbackName}`;
                    
                    window[callbackName] = (data) => {
                        resolve(data);
                        script.remove();
                        delete window[callbackName];
                    };
                    
                    script.onerror = () => {
                        reject(new Error('Juicer JSONP request failed'));
                        script.remove();
                        delete window[callbackName];
                    };
                    
                    document.body.appendChild(script);
                });

                const items = Array.isArray(payload?.posts?.items) ? payload.posts.items : [];
                
                const parsedPosts = items.slice(0, config.livePostCount).map((item, idx) => {
                    const message = item.message || "";
                    const cleanText = message.replace(/<[^>]*>/g, '').trim();
                    let excerpt = cleanText;
                    if (excerpt.length > 180) {
                        excerpt = excerpt.substring(0, 177) + "...";
                    }
                    
                    let title = cleanText;
                    if (title.length > 50) {
                        title = title.substring(0, 47) + "...";
                    }
                    if (!title) {
                        title = "Innlegg";
                    }
                    
                    const link = item.full_url || config.pageUrl || "https://www.facebook.com/hiskingdomministry777";
                    const pubDate = item.external_created_at || "";
                    
                    let friendlyDate = hkmTx("Nylig", "Recently", "Recientemente");
                    if (pubDate) {
                        const date = new Date(pubDate);
                        const diffTime = Math.abs(new Date() - date);
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        if (diffDays <= 1) friendlyDate = hkmTx("I går", "Yesterday", "Ayer");
                        else if (diffDays <= 7) friendlyDate = `${diffDays} ${hkmTx("dager siden", "days ago", "días atrás")}`;
                        else friendlyDate = date.toLocaleDateString(({ en: 'en-GB', es: 'es-ES' })[(document.documentElement.lang || 'no').slice(0, 2)] || 'nb-NO', { day: 'numeric', month: 'short' });
                    }
                    
                    const sourceName = item.source?.source || 'Facebook';
                    const isYoutube = String(sourceName).toLowerCase() === 'youtube';

                    return {
                        id: item.id || idx + 1,
                        date: friendlyDate,
                        title: title,
                        excerpt: excerpt,
                        cta: isYoutube ? hkmTx("Se på YouTube", "Watch on YouTube", "Ver en YouTube") : hkmTx("Les på Facebook", "Read on Facebook", "Leer en Facebook"),
                        image: item.image || getFallbackImageByContent(cleanText),
                        link: link,
                        likes: typeof item.like_count === 'number' ? item.like_count : 0,
                        comments: typeof item.comment_count === 'number' ? item.comment_count : 0,
                        source: sourceName
                    };
                });
                
                if (parsedPosts.length > 0) {
                    this.renderFacebookFeed(parsedPosts, config.pageUrl);
                    return;
                }
            } catch (err) {
                console.warn('[ContentManager] Failed to load Juicer feed via JSONP, falling back to API:', err);
            }
        }

        // Client-side RSS parsing (matches Betania Vigeland behavior)
        if (config.feedSource === 'rss' && config.feedUrl) {
            try {
                const response = await fetch(config.feedUrl);
                if (!response.ok) throw new Error(`RSS feed fetch failed with status ${response.status}`);
                
                const xmlText = await response.text();
                const parser = new DOMParser();
                const xml = parser.parseFromString(xmlText, "text/xml");
                const items = xml.querySelectorAll("item");
                
                const parsedPosts = Array.from(items).slice(0, config.livePostCount).map((item, idx) => {
                    const title = item.querySelector("title")?.textContent || "";
                    const link = item.querySelector("link")?.textContent || config.pageUrl || "https://www.facebook.com/hiskingdomministry777";
                    const pubDate = item.querySelector("pubDate")?.textContent || "";
                    const description = item.querySelector("description")?.textContent || "";
                    
                    // Try to extract an image from the description HTML content
                    let image = "";
                    const imgMatch = description.match(/<img[^>]+src="([^">]+)"/);
                    if (imgMatch) {
                        image = imgMatch[1];
                    }
                    
                    // Shave HTML tags from description to get raw post text
                    const cleanText = description.replace(/<[^>]*>/g, '').trim();
                    
                    // Excerpt logic: keep it to a clean preview length
                    let excerpt = cleanText || title;
                    if (excerpt.length > 180) {
                        excerpt = excerpt.substring(0, 177) + "...";
                    }

                    // Calculate a friendly relative date (e.g. '3 dager siden')
                    let friendlyDate = hkmTx("Nylig", "Recently", "Recientemente");
                    if (pubDate) {
                        const date = new Date(pubDate);
                        const diffTime = Math.abs(new Date() - date);
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        if (diffDays <= 1) friendlyDate = hkmTx("I går", "Yesterday", "Ayer");
                        else if (diffDays <= 7) friendlyDate = `${diffDays} ${hkmTx("dager siden", "days ago", "días atrás")}`;
                        else friendlyDate = date.toLocaleDateString(({ en: 'en-GB', es: 'es-ES' })[(document.documentElement.lang || 'no').slice(0, 2)] || 'nb-NO', { day: 'numeric', month: 'short' });
                    }

                    return {
                        id: idx + 1,
                        date: friendlyDate,
                        title: (cleanText && cleanText.length > 50) ? (cleanText.substring(0, 47) + "...") : (title || "Innlegg"),
                        excerpt: excerpt,
                        cta: hkmTx("Les på Facebook", "Read on Facebook", "Leer en Facebook"),
                        image: image || getFallbackImageByContent(cleanText),
                        link: link
                    };
                });

                if (parsedPosts.length > 0) {
                    this.renderFacebookFeed(parsedPosts, config.pageUrl);
                    return;
                }
            } catch (err) {
                console.warn('[ContentManager] Failed to load live Facebook feed via RSS URL, falling back to API:', err);
            }
        }

        let lastError = null;

        for (const url of this.getFacebookFeedUrls(config.livePostCount, {
            pageId: config.pageId,
            pageUrl: config.pageUrl
        })) {
            try {
                const response = await fetch(url, {
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                if (!response.ok) {
                    lastError = new Error(`Facebook feed request failed with ${response.status}`);
                    continue;
                }

                const payload = await response.json();
                const items = Array.isArray(payload?.items) ? payload.items : [];

                if (!items.length) {
                    continue;
                }

                this.renderFacebookFeed(items, payload.pageUrl || config.pageUrl || '');
                return;
            } catch (error) {
                lastError = error;
            }
        }

        if (lastError) {
            console.warn('[ContentManager] Could not load live Facebook feed. Hiding section.', lastError);
            section.style.display = 'none'; // Hide if live feed fails and we have no fallback content
        }
    }

    renderFacebookFeed(posts, pageUrl = '') {
        const config = this.getFacebookFeedConfig();
        const section = config.section || document.getElementById('facebook-feed');
        if (!section) return;

        // Ensure section is visible once we have data to render
        section.style.display = '';

        const cards = Array.from(section.querySelectorAll('.facebook-post-card'));
        const pageLink = section.querySelector('.facebook-feed-cta');
        const normalizedPosts = Array.isArray(posts) ? posts.slice(0, cards.length) : [];

        if (!normalizedPosts.length) return;

        if (pageLink && pageUrl) {
            pageLink.href = pageUrl;
        }

        cards.forEach((card, index) => {
            const post = normalizedPosts[index];
            if (!post) {
                card.style.display = 'none';
                return;
            }

            card.style.display = '';

            if (post.link) {
                card.href = post.link;
            }

            const dateEl = card.querySelector('[data-content-key$=".date"]');
            const titleEl = card.querySelector('[data-content-key$=".title"]');
            const excerptEl = card.querySelector('[data-content-key$=".excerpt"]');
            const ctaEl = card.querySelector('[data-content-key$=".cta"]');
            const imageEl = card.querySelector('.facebook-post-image');
            const imageWrap = card.querySelector('.facebook-post-image-wrap');
            
            const likesEl = card.querySelector('.likes-count');
            const commentsEl = card.querySelector('.comments-count');
            const statsEl = card.querySelector('.facebook-post-stats');

            if (dateEl && post.date) dateEl.textContent = post.date;
            if (titleEl && post.title) titleEl.textContent = post.title;
            if (excerptEl) excerptEl.textContent = post.excerpt || '';
            if (ctaEl && post.cta) ctaEl.textContent = post.cta;

            const badgeEl = card.querySelector('.facebook-post-badge');
            if (badgeEl) {
                const isYoutube = String(post.source || '').toLowerCase() === 'youtube';
                if (isYoutube) {
                    badgeEl.innerHTML = '<i class="fab fa-youtube"></i> YouTube';
                    badgeEl.style.color = '#ff0000';
                } else {
                    badgeEl.innerHTML = '<i class="fab fa-facebook-f"></i> Facebook';
                    badgeEl.style.color = '#1877f2';
                }
            }

            if (likesEl && typeof post.likes !== 'undefined') likesEl.textContent = post.likes;
            if (commentsEl && typeof post.comments !== 'undefined') commentsEl.textContent = post.comments;

            if (statsEl) {
                if (typeof post.likes !== 'undefined' || typeof post.comments !== 'undefined') {
                    statsEl.style.display = 'flex';
                } else {
                    statsEl.style.display = 'none';
                }
            }

            if (imageWrap) {
                const imagesList = Array.isArray(post.images) && post.images.length > 0 ? post.images : (post.image ? [post.image] : []);
                let carouselEl = imageWrap.querySelector('.fb-post-carousel');

                if (imagesList.length > 1) {
                    if (imageEl) imageEl.style.display = 'none';
                    imageWrap.classList.remove('is-empty');

                    if (!carouselEl) {
                        carouselEl = document.createElement('div');
                        carouselEl.className = 'fb-post-carousel';
                        imageWrap.appendChild(carouselEl);
                    }

                    carouselEl.style.display = 'block';
                    let currentIndex = parseInt(carouselEl.getAttribute('data-index') || '0', 10);
                    if (isNaN(currentIndex) || currentIndex < 0 || currentIndex >= imagesList.length) {
                        currentIndex = 0;
                    }
                    carouselEl.setAttribute('data-index', String(currentIndex));

                    const trackHTML = imagesList.map((src, i) => `
                        <div class="fb-carousel-slide">
                            <img src="${src}" alt="Facebook bilde ${i + 1}" loading="lazy" />
                        </div>
                    `).join('');

                    const dotsHTML = imagesList.map((_, i) => `
                        <span class="dot ${i === currentIndex ? 'active' : ''}" data-slide-index="${i}"></span>
                    `).join('');

                    carouselEl.innerHTML = `
                        <div class="fb-carousel-track" style="transform: translateX(-${currentIndex * 100}%);">
                            ${trackHTML}
                        </div>
                        <button class="fb-carousel-btn fb-prev" aria-label="Forrige bilde"><i class="fas fa-chevron-left"></i></button>
                        <button class="fb-carousel-btn fb-next" aria-label="Neste bilde"><i class="fas fa-chevron-right"></i></button>
                        <div class="fb-carousel-dots">
                            ${dotsHTML}
                        </div>
                    `;

                    carouselEl.querySelectorAll('.fb-carousel-slide').forEach((slide, i) => {
                        slide.style.setProperty('--fb-image', `url(${JSON.stringify(imagesList[i])})`);
                    });

                    const updateCarousel = (newIndex) => {
                        if (newIndex < 0) newIndex = imagesList.length - 1;
                        if (newIndex >= imagesList.length) newIndex = 0;
                        carouselEl.setAttribute('data-index', String(newIndex));

                        const track = carouselEl.querySelector('.fb-carousel-track');
                        if (track) track.style.transform = `translateX(-${newIndex * 100}%)`;

                        const dots = carouselEl.querySelectorAll('.fb-carousel-dots .dot');
                        dots.forEach((dot, idx) => {
                            if (idx === newIndex) dot.classList.add('active');
                            else dot.classList.remove('active');
                        });
                    };

                    const prevBtn = carouselEl.querySelector('.fb-prev');
                    const nextBtn = carouselEl.querySelector('.fb-next');
                    const dotsContainer = carouselEl.querySelector('.fb-carousel-dots');

                    prevBtn?.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const idx = parseInt(carouselEl.getAttribute('data-index') || '0', 10);
                        updateCarousel(idx - 1);
                    });

                    nextBtn?.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const idx = parseInt(carouselEl.getAttribute('data-index') || '0', 10);
                        updateCarousel(idx + 1);
                    });

                    dotsContainer?.addEventListener('click', (e) => {
                        const target = e.target.closest('.dot');
                        if (target) {
                            e.preventDefault();
                            e.stopPropagation();
                            const slideIdx = parseInt(target.getAttribute('data-slide-index') || '0', 10);
                            updateCarousel(slideIdx);
                        }
                    });
                } else {
                    if (carouselEl) carouselEl.style.display = 'none';
                    if (imageEl) {
                        imageEl.style.display = '';
                        const fallbackSrc = imageEl.getAttribute('data-fallback-src') || '';
                        const liveImage = typeof post.image === 'string' ? post.image.trim() : '';
                        const effectiveImage = liveImage || fallbackSrc;

                        if (effectiveImage) {
                            if (imageEl.getAttribute('src') !== effectiveImage) {
                                imageEl.setAttribute('src', effectiveImage);
                            }
                            imageWrap.style.setProperty('--fb-image', `url(${JSON.stringify(new URL(effectiveImage, document.baseURI).href)})`);
                            imageWrap.classList.remove('is-empty');
                        } else {
                            imageEl.removeAttribute('src');
                            imageWrap.classList.add('is-empty');
                        }
                    }
                }
            }
        });
    }

    bindEventModalTriggers(root) {
        const triggers = root.querySelectorAll('.event-modal-trigger');
        if (!triggers.length) return;

        triggers.forEach(trigger => {
            trigger.addEventListener('click', () => {
                const key = trigger.getAttribute('data-event-key');
                const event = this.eventCache?.get(key);
                if (event) {
                    this.openEventModal(event);
                }
            });
        });
    }

    openEventModal(event) {
        const modal = this.ensureEventModal();
        const titleEl = modal.querySelector('.event-modal-title');
        const dateEl = modal.querySelector('.event-modal-date');
        const timeEl = modal.querySelector('.event-modal-time');
        const locationEl = modal.querySelector('.event-modal-location');
        const descEl = modal.querySelector('.event-modal-description');
        const imageEl = modal.querySelector('.event-modal-image');
        const imageWrap = modal.querySelector('.event-modal-image-wrap');

        const startValue = event.start || event.date;
        const startDate = this.parseEventDate(startValue);
        const hasTime = this.eventHasTime(startValue);

        const lang = document.documentElement.lang || 'no';
        const locale = lang === 'en' ? 'en-US' : (lang === 'es' ? 'es-ES' : 'nb-NO');

        const dateLabel = startDate
            ? startDate.toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' })
            : this.getTranslation('loading');
        const timeLabel = startDate && hasTime
            ? startDate.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
            : this.getTranslation('location_not_set');

        titleEl.textContent = event.title || 'Arrangement';
        dateEl.innerHTML = `<i class="far fa-calendar-alt"></i> ${dateLabel}`;
        timeEl.innerHTML = `<i class="far fa-clock"></i> ${timeLabel}`;
        locationEl.innerHTML = `<i class="fas fa-map-marker-alt"></i> ${event.location || hkmTx("Sted ikke satt", "Location not set", "Lugar no definido")}`;

        // Handle both Google Calendar 'description' and Firebase 'content'
        const contentData = event.content || event.description || '';
        let finalHtml = '';

        if (typeof contentData === 'object' && contentData.blocks) {
            finalHtml = this.parseBlocks(contentData);
        } else {
            finalHtml = this.sanitizeEventHtml(contentData);
        }

        if (finalHtml) {
            descEl.innerHTML = finalHtml;
        } else {
            descEl.textContent = 'Beskrivelse kommer.';
        }

        const imageSrc = this._getEventImage(event);
        imageEl.src = imageSrc;
        imageEl.alt = event.title || 'Arrangement';
        imageWrap.classList.remove('cms-hidden');

        const videoLink = this.extractVideoLink(event);
        const videoLinkEl = modal.querySelector('.event-modal-video-link');

        if (videoLink && videoLinkEl) {
            videoLinkEl.innerHTML = `
                <a href="${videoLink}" target="_blank" rel="noopener noreferrer" class="btn btn-primary event-modal-video-cta">
                    <i class="fas fa-video"></i>
                    ${hkmTx("Bli med på nettmøtet", "Join the online meeting", "Unirse a la reunión en línea")}
                </a>
            `;
            videoLinkEl.classList.remove('cms-hidden');
        } else if (videoLinkEl) {
            videoLinkEl.innerHTML = '';
            videoLinkEl.classList.add('cms-hidden');
        }

        modal.classList.add('active');
    }

    ensureEventModal() {
        let overlay = document.querySelector('.event-modal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'event-modal-overlay';
            overlay.innerHTML = `
                <div class="event-modal">
                    <div class="event-modal-image-wrap cms-hidden">
                        <img class="event-modal-image" alt="" loading="lazy">
                    </div>
                    <div class="event-modal-header">
                        <h3 class="event-modal-title"></h3>
                        <button type="button" class="event-modal-close" aria-label="Lukk">&times;</button>
                    </div>
                    <div class="event-modal-body">
                        <div class="event-modal-left">
                            <div class="event-modal-meta">
                                <span class="event-modal-date"></span>
                                <span class="event-modal-time"></span>
                                <span class="event-modal-location"></span>
                            </div>
                            <div class="event-modal-video-link cms-hidden"></div>
                        </div>
                        <div class="event-modal-right">
                            <h4 class="event-modal-section-title">${hkmTx("Mer om arrangement", "More about the event", "Más sobre el evento")}</h4>
                            <p class="event-modal-description"></p>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    overlay.classList.remove('active');
                }
            });

            const closeBtn = overlay.querySelector('.event-modal-close');
            closeBtn.addEventListener('click', () => {
                overlay.classList.remove('active');
            });
        }

        const body = overlay.querySelector('.event-modal-body');
        if (body && !body.querySelector('.event-modal-left')) {
            body.innerHTML = `
                <div class="event-modal-left">
                    <div class="event-modal-meta">
                        <span class="event-modal-date"></span>
                        <span class="event-modal-time"></span>
                        <span class="event-modal-location"></span>
                    </div>
                    <div class="event-modal-video-link cms-hidden"></div>
                </div>
                <div class="event-modal-right">
                    <h4 class="event-modal-section-title">${hkmTx("Mer om arrangement", "More about the event", "Más sobre el evento")}</h4>
                    <p class="event-modal-description"></p>
                </div>
            `;
        }
        return overlay;
    }

    sanitizeEventHtml(value) {
        if (!value) return '';

        // Handle potential object values to prevent [object Object] rendering
        if (typeof value === 'object') {
            if (value.html) return this.sanitizeEventHtml(value.html);
            if (value.text) return this.sanitizeEventHtml(value.text);
            if (value.content && typeof value.content === 'string') return this.sanitizeEventHtml(value.content);
            return ''; // Hide objects that aren't strings or handled formats
        }

        let safe = String(value);
        safe = safe.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
        safe = safe.replace(/\son\w+="[^"]*"/gi, '');
        safe = safe.replace(/\son\w+='[^']*'/gi, '');

        const hasTags = /<[^>]+>/.test(safe);
        if (!hasTags) {
            safe = safe.replace(/\n/g, '<br>');
        }

        return protectMediaHtml(safe.trim());
    }

    parseEventDate(value) {
        if (!value) return null;

        // Handle Firebase Timestamp objects
        if (value && typeof value === 'object' && typeof value.toDate === 'function') {
            return value.toDate();
        }

        // Handle Firestore-like timestamp objects {seconds, nanoseconds}
        if (value && typeof value === 'object' && typeof value.seconds === 'number') {
            return new Date(value.seconds * 1000);
        }

        if (value instanceof Date) {
            return Number.isNaN(value.getTime()) ? null : value;
        }

        if (typeof value === 'string') {
            const trimmed = value.trim();

            // Handle d.m.yyyy or dd.mm.yyyy (with optional time) - more flexible regex
            const dmY = trimmed.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\s+(\d{1,2}):(\d{1,2}))?$/);
            if (dmY) {
                const day = Number(dmY[1]);
                const month = Number(dmY[2]) - 1;
                const year = Number(dmY[3]);
                const hour = dmY[4] ? Number(dmY[4]) : 0;
                const minute = dmY[5] ? Number(dmY[5]) : 0;
                const safe = new Date(year, month, day, hour, minute);
                return Number.isNaN(safe.getTime()) ? null : safe;
            }

            // Handle ISO date (YYYY-MM-DD) with optional time
            const isoDate = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/);
            if (isoDate) {
                const year = Number(isoDate[1]);
                const month = Number(isoDate[2]) - 1;
                const day = Number(isoDate[3]);
                const hour = isoDate[4] ? Number(isoDate[4]) : 0;
                const minute = isoDate[5] ? Number(isoDate[5]) : 0;
                const safe = new Date(year, month, day, hour, minute);
                return Number.isNaN(safe.getTime()) ? null : safe;
            }
        }

        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    isEventPast(event) {
        if (!event) return false;
        const startRaw = event.start || event.date;
        const endRaw = event.end;
        const now = new Date();

        // 1. Timed event (e.g. ISO date-time string)
        if (this.eventHasTime(startRaw) || this.eventHasTime(endRaw)) {
            const endDate = this.parseEventDate(endRaw || startRaw);
            return endDate ? endDate < now : false;
        }

        // 2. All-day event ("YYYY-MM-DD")
        // Note: Google Calendar / iCal all-day end dates are EXCLUSIVE (e.g., start: "2026-08-01", end: "2026-08-02" is a 1-day event on Aug 1).
        const startDate = this.parseEventDate(startRaw);
        if (!startDate) return false;

        let lastActiveDay = new Date(startDate);
        if (endRaw && !this.eventHasTime(endRaw)) {
            const endDate = this.parseEventDate(endRaw);
            if (endDate && endDate > startDate) {
                // Exclusive end date: subtract 1 day to get the last active day
                lastActiveDay = new Date(endDate.getTime() - 24 * 60 * 60 * 1000);
            }
        }

        const endOfLastActiveDay = new Date(lastActiveDay);
        endOfLastActiveDay.setHours(23, 59, 59, 999);
        return endOfLastActiveDay < now;
    }

    eventHasTime(value) {
        if (!value || typeof value !== 'string') return false;
        return /T\d{2}:\d{2}/.test(value) || /\d{2}:\d{2}/.test(value);
    }

    getMonthRangeIso(date) {
        const year = date.getFullYear();
        const month = date.getMonth();
        const start = new Date(year, month, 1, 0, 0, 0);
        // Fetch 12 months ahead to populate agenda with future events
        const end = new Date(year, month + 12, 0, 23, 59, 59, 999);
        return {
            startIso: start.toISOString(),
            endIso: end.toISOString()
        };
    }

    /**
     * Norwegian public holidays & key Christian holy days for a given year.
     * Returned as event-objekter som kalenderen kan vise direkte.
     */
    getNorwegianHolidays(year) {
        const holidays = [];
        if (!year || Number.isNaN(year)) return holidays;

        const formatLocalIsoDate = (dateValue) => {
            const year = dateValue.getFullYear();
            const month = String(dateValue.getMonth() + 1).padStart(2, '0');
            const day = String(dateValue.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        const addHoliday = (date, title) => {
            if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;
            const dayOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
            const isoDate = formatLocalIsoDate(dayOnly);
            holidays.push({
                id: `holiday - ${isoDate} -${title} `,
                title,
                description: hkmTx("Helligdag / kristen høytid", "Public holiday / Christian feast", "Festivo / fiesta cristiana"),
                start: isoDate,
                end: isoDate,
                location: 'Norge',
                isHoliday: true,
                sourceId: 'holiday',
                sourceLabel: hkmTx("Helligdager", "Public holidays", "Festivos")
            });
        };

        // Fixed-date helligdager
        addHoliday(new Date(year, 0, 1), hkmTx("1. nyttårsdag", "New Year’s Day", "Año Nuevo"));
        addHoliday(new Date(year, 4, 1), hkmTx("Arbeidernes dag", "Labour Day", "Día del Trabajo"));
        addHoliday(new Date(year, 4, 17), hkmTx("Grunnlovsdagen", "Norwegian Constitution Day", "Día de la Constitución de Noruega"));
        addHoliday(new Date(year, 11, 25), hkmTx("1. juledag", "Christmas Day", "Navidad"));
        addHoliday(new Date(year, 11, 26), hkmTx("2. juledag", "Boxing Day", "San Esteban"));

        // Bevegelige kristne høytider basert på påskedag
        const easterSunday = this.calculateEasterSunday(year);
        if (easterSunday) {
            const offsetDays = (base, days) => {
                const d = new Date(base);
                d.setDate(d.getDate() + days);
                return d;
            };

            // Palmesøndag (-7), Skjærtorsdag (-3), Langfredag (-2), 1. og 2. påskedag
            addHoliday(offsetDays(easterSunday, -7), hkmTx("Palmesøndag", "Palm Sunday", "Domingo de Ramos"));
            addHoliday(offsetDays(easterSunday, -3), hkmTx("Skjærtorsdag", "Maundy Thursday", "Jueves Santo"));
            addHoliday(offsetDays(easterSunday, -2), hkmTx("Langfredag", "Good Friday", "Viernes Santo"));
            addHoliday(easterSunday, hkmTx("1. påskedag", "Easter Sunday", "Domingo de Resurrección"));
            addHoliday(offsetDays(easterSunday, 1), hkmTx("2. påskedag", "Easter Monday", "Lunes de Pascua"));

            // Kristi himmelfartsdag (39 dager etter påskedag)
            addHoliday(offsetDays(easterSunday, 39), hkmTx("Kristi himmelfartsdag", "Ascension Day", "Día de la Ascensión"));

            // 1. og 2. pinsedag (49 og 50 dager etter påskedag)
            addHoliday(offsetDays(easterSunday, 49), hkmTx("1. pinsedag", "Pentecost Sunday", "Domingo de Pentecostés"));
            addHoliday(offsetDays(easterSunday, 50), hkmTx("2. pinsedag", "Whit Monday", "Lunes de Pentecostés"));
        }

        return holidays;
    }

    /**
     * Beregn dato for 1. påskedag (vestlig kirke) med gregoriansk algoritme.
     */
    calculateEasterSunday(year) {
        if (!year || Number.isNaN(year)) return null;
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31) - 1; // 0=Jan
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(year, month, day);
    }



    /**
     * Update DOM elements based on Firestore data
     * @param {object} data 
     */
    updateDOM(data, { docId = this.pageId } = {}) {
        if (!data) return;

        if (docId) {
            window.HKM_CONTENT_DOCS = window.HKM_CONTENT_DOCS || {};
            window.HKM_CONTENT_DOCS[docId] = data;
        }
        if (docId === this.pageId && this.pageId) {
            window.HKM_PAGE_CONTENT = window.HKM_PAGE_CONTENT || {};
            window.HKM_PAGE_CONTENT[this.pageId] = data;
        }
        if (docId === this.pageId && this.pageId === 'butikk') {
            window.HKM_STORE_CONTENT = data;
        }
        try {
            document.dispatchEvent(new CustomEvent('hkm:page-content-updated', {
                detail: { pageId: this.pageId, docId, data }
            }));
        } catch (_) { }

        const lang = document.documentElement.lang || 'no';

        // Find all elements with data-content-key
        const elements = document.querySelectorAll("[data-content-key]");

        elements.forEach(el => {
            const targetDoc = el.getAttribute('data-content-doc');
            if (targetDoc && targetDoc !== docId) return;

            const key = el.getAttribute("data-content-key");
            const contentAttr = el.getAttribute('data-content-attr');
            const isBgKey = key === "hero.backgroundImage" || key === "hero.bg" || key.endsWith(".backgroundImage") || key.endsWith(".bg");
            const isMedia = el.tagName === 'IMG' ||
                            isBgKey ||
                            (contentAttr && 
                             (contentAttr.includes('src') || 
                              contentAttr.includes('href')));

            let value;
            if (lang !== 'no') {
                const translationPath = `translations.${lang}.${key}`;
                value = this.getValueByPath(data, translationPath);
                
                if (value === undefined) {
                    if (isMedia) {
                        // Fall back to root value for images, URLs, etc.
                        value = this.getValueByPath(data, key);
                    } else {
                        // Return early to preserve static HTML translation for text/content elements
                        return;
                    }
                }
            } else {
                value = this.getValueByPath(data, key);
            }

            if (value === undefined) return;
            if (el.hasAttribute('data-legal-body')) {
                const parsed = new DOMParser().parseFromString(String(value), 'text/html');
                const allowed = new Set(['P','H2','H3','STRONG','B','EM','I','U','UL','OL','LI','A','BR','BLOCKQUOTE']);
                const clean = node => {
                    for (const child of [...node.children]) {
                        if (['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH'].includes(child.tagName)) { child.remove(); continue; }
                        clean(child);
                        if (!allowed.has(child.tagName)) { child.replaceWith(...child.childNodes); continue; }
                        const href = child.tagName === 'A' ? child.getAttribute('href') : null;
                        for (const attr of [...child.attributes]) child.removeAttribute(attr.name);
                        if (href) {
                            try { const url = new URL(href, location.origin); if (['https:', 'http:', 'mailto:'].includes(url.protocol)) child.setAttribute('href', url.href); } catch {}
                        }
                    }
                };
                clean(parsed.body);
                el.replaceChildren(...parsed.body.childNodes);
                return;
            }


            // Correct older Norwegian CMS copy while preserving the saved content.
            if (lang === 'no' && typeof value === 'string' && !isMedia && !contentAttr) {
                value = value.replace(/\bfelleskap\b/gi, 'fellesskap')
                    .replace(/\båndelig samlinger\b/gi, 'åndelige samlinger');
                if (this.pageId === 'index' && key === 'hero.btnText' && value.trim() === 'Utforsk mer') {
                    value = 'Les om oss';
                }
                if (this.pageId === 'kontakt') {
                    const oldContactCopy = {
                        'hero.title': { 'Kontakt Oss': 'Kontakt oss' },
                        'hero.subtitle': { 'Vi vil gjerne høre fra deg. Send oss en melding eller besøk oss.': 'Vi vil gjerne høre fra deg. Send oss en melding.' },
                        'contact.info.title': { 'Ta Kontakt': 'Ta kontakt' },
                        'contact.info.phone': { '+47 123 45 678': '+47 930 94 615' },
                        'contact.info.address_label': { 'Besøksadresse': 'Sted' },
                        'contact.info.address': { 'Oslo, Norge': 'Norge' }
                    };
                    value = oldContactCopy[key]?.[value.trim()] || value;
                }
            }

            if (contentAttr) {
                const visibilityTargetSelector = el.getAttribute('data-visibility-target');
                const visibilityTarget = visibilityTargetSelector ? el.closest(visibilityTargetSelector) : null;
                const fallbackSrc = el.getAttribute('data-fallback-src') || '';
                contentAttr
                    .split(',')
                    .map(attr => attr.trim())
                    .filter(Boolean)
                    .forEach(attr => {
                        if (attr === 'src' && el.tagName === 'IMG') {
                            // CMS image paths are relative to the site root, not the language folder.
                            const imageValue = typeof value === 'string'
                                ? value.trim().replace(/^(?:\.\.?\/)*(?=(?:img|assets)\/)/, '/')
                                : '';
                            const effectiveImage = imageValue || fallbackSrc;
                            el.onerror = () => {
                                const currentFallback = el.getAttribute('data-fallback-src') || '';
                                const currentSrc = el.getAttribute('src') || '';
                                if (currentFallback && currentSrc !== currentFallback) {
                                    el.setAttribute('src', currentFallback);
                                    if (visibilityTarget) visibilityTarget.classList.remove('is-empty');
                                    return;
                                }
                                el.removeAttribute('src');
                                if (visibilityTarget) visibilityTarget.classList.add('is-empty');
                            };
                            if (!effectiveImage) {
                                el.removeAttribute('src');
                                if (visibilityTarget) visibilityTarget.classList.add('is-empty');
                                return;
                            }
                            if (el.getAttribute('src') !== effectiveImage) {
                                el.setAttribute('src', effectiveImage);
                            }
                            if (visibilityTarget) visibilityTarget.classList.remove('is-empty');
                            return;
                        }
                        el.setAttribute(attr, String(value));
                    });
                return;
            }

            // Images kan trygt oppdateres direkte
            if (el.tagName === "IMG") {
                if (el.src !== value) {
                    el.src = value;
                }
                return;
            }

            // Inputs/textareaer brukes enkelte steder for placeholder-tekster
            if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
                if (el.hasAttribute("placeholder")) {
                    el.placeholder = String(value);
                } else if (typeof el.value === "string") {
                    el.value = String(value);
                }
                return;
            }

            // HERO IMAGE & TEXT SYNC (unified, strict separation)
            const isHeroSection = el.classList.contains('page-hero') || el.classList.contains('hero-section');
            const isHeroTitle = el.classList.contains('page-hero-title') || el.classList.contains('hero-title') || el.classList.contains('page-title');
            const isHeroSubtitle = el.classList.contains('page-hero-subtitle') || el.classList.contains('hero-subtitle');

            // Strict: Only set background image for hero section, never as text
            if (isHeroSection && isBgKey) {
                const defaultBg = {
                    'blogg': "https://images.unsplash.com/photo-1499750310159-5b600aaf0320?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'bnn': "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'om-oss': "https://images.unsplash.com/photo-1529070538774-1843cb3265df?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'personvern': "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'betingelser': "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'tilgjengelighet': "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'for-menigheter': "https://images.unsplash.com/photo-1499750310159-5b600aaf0320?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=1080",
                    'for-bedrifter': "https://images.unsplash.com/photo-1499750310159-5b600aaf0320?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=1080",
                    'donasjoner': "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'bli-fast-giver': "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'arrangementer': "https://images.unsplash.com/photo-1523580494863-6f3031224c94?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'media': "https://images.unsplash.com/photo-1516280440614-37939bbacd81?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'kontakt': "https://images.unsplash.com/photo-1423666639041-f56000c27a9a?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'kalender': "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'podcast': "https://images.unsplash.com/photo-1478737270239-2f02b77ac6d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
                    'reisevirksomhet': "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80"
                }[this.pageId] || "https://images.unsplash.com/photo-1499750310159-5b600aaf0320?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80";
                const rawBg = typeof value === 'string' ? value.trim() : '';
                const isValidBgUrl = /^https?:\/\//i.test(rawBg) || rawBg.startsWith('/') || rawBg.startsWith('//');
                const bgUrl = isValidBgUrl ? rawBg : defaultBg;
                const heroEl = document.querySelector('.page-hero') || document.querySelector('.hero-section') || el;
                if (heroEl) {
                    heroEl.style.transition = 'background-image 0.7s cubic-bezier(0.4,0,0.2,1)';
                    heroEl.style.setProperty('background', `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url('${bgUrl}')`, 'important');
                    heroEl.style.setProperty('background-size', 'cover', 'important');
                    heroEl.style.setProperty('background-position', 'center center', 'important');
                    heroEl.style.setProperty('background-repeat', 'no-repeat', 'important');
                }
                return;
            }
            // Strict: Only set hero title as text, never an image URL
            if (isHeroTitle) {
                if (typeof value === 'string' && value.startsWith('http')) {
                    // If value is a URL, fallback to default title
                    const fallbackTitle = {
                        'blogg': 'Blogg & nyheter',
                        'bnn': 'Business Network',
                        'om-oss': 'Om Oss',
                        'for-menigheter': 'For menigheter',
                        'for-bedrifter': 'For bedrifter'
                    }[this.pageId] || 'Tittel';
                    el.textContent = fallbackTitle;
                } else {
                    el.textContent = value || {
                        'blogg': 'Blogg & nyheter',
                        'bnn': 'Business Network',
                        'om-oss': 'Om Oss',
                        'for-menigheter': 'For menigheter',
                        'for-bedrifter': 'For bedrifter'
                    }[this.pageId] || 'Tittel';
                }
                return;
            }
            // Strict: Only set hero subtitle as text
            if (isHeroSubtitle) {
                el.textContent = value || '';
                return;
            }

            // Default text update (never allow image URL as text)
            if (typeof value === 'string' && value.startsWith('http')) return;

            const newText = String(value).trim();
            const currentText = (el.textContent || "").trim();

            // Specific handling for funfact counters
            if (el.classList.contains('funfact-number')) {
                const parsedNum = parseInt(newText) || 0;
                if (parsedNum > 0) {
                    el.setAttribute('data-target', String(parsedNum));
                    // If animation already happened, update text too
                    if (el.getAttribute('data-animated') === 'true' || currentText === '0' || currentText === 'NaN') {
                        el.textContent = window.hkmFormatCount ? window.hkmFormatCount(parsedNum) : parsedNum;
                    }
                }
                return;
            }

            if (currentText !== newText) {
                el.textContent = value;
            }
        });

        // Update list elements with data-content-list
        const listElements = document.querySelectorAll("[data-content-list]");
        listElements.forEach(listEl => {
            const targetDoc = listEl.getAttribute('data-content-doc');
            if (targetDoc && targetDoc !== docId) return;

            const key = listEl.getAttribute("data-content-list");
            
            let value;
            if (lang !== 'no') {
                const translationPath = `translations.${lang}.${key}`;
                value = this.getValueByPath(data, translationPath);
                if (value === undefined) {
                    // Skip and preserve static HTML list items if no translation exists
                    return;
                }
            } else {
                value = this.getValueByPath(data, key);
            }

            // Fallback migration for list fields that might still be stored as objects in Firestore
            if (value && !Array.isArray(value) && typeof value === 'object') {
                const list = [value.f1, value.f2, value.f3, value.f4].map(v => typeof v === 'string' ? v.trim() : (v && typeof v === 'object' && v.title ? v.title.trim() : '')).filter(Boolean);
                if (list.length > 0) {
                    value = list;
                } else {
                    value = Object.values(value).map(v => typeof v === 'string' ? v.trim() : (v && typeof v === 'object' && v.title ? v.title.trim() : '')).filter(Boolean);
                }
            }

            if (!Array.isArray(value)) return;

            const template = listEl.querySelector('template');
            if (!template) {
                console.warn('[ContentManager] No <template> found inside data-content-list:', key);
                return;
            }

            // Clear all child nodes except the template
            Array.from(listEl.childNodes).forEach(child => {
                if (child !== template) {
                    listEl.removeChild(child);
                }
            });

            // Render array items
            value.forEach(itemText => {
                const clone = template.content.cloneNode(true);
                const textEl = clone.querySelector('[data-item-text]') || clone.querySelector('span') || clone.firstElementChild;
                if (textEl) {
                    textEl.textContent = String(itemText);
                }
                listEl.appendChild(clone);
            });
        });
    }

    /**
     * Apply global branding and typography
     */
    applyGlobalSettings(data) {
        if (!data || typeof data !== 'object') return;

        const normalizeHex = (value) => {
            if (typeof value !== 'string') return '';
            let raw = value.trim();
            if (!raw) return '';
            if (!raw.startsWith('#')) raw = `#${raw}`;
            if (/^#([0-9a-f]{3})$/i.test(raw)) {
                const short = raw.slice(1);
                return `#${short.split('').map((c) => c + c).join('').toUpperCase()}`;
            }
            if (/^#([0-9a-f]{6})$/i.test(raw)) return raw.toUpperCase();
            return '';
        };

        const setVar = (cssVar, value, suffix = '') => {
            if (value !== undefined && value !== null && value !== '') {
                document.documentElement.style.setProperty(cssVar, `${value}${suffix}`);
            }
        };

        const setColorVar = (cssVar, value) => {
            const safeHex = normalizeHex(value);
            if (safeHex) setVar(cssVar, safeHex);
        };

        if (data.logoUrl) {
            const logos = document.querySelectorAll('.logo img');
            logos.forEach(img => img.src = data.logoUrl);
        }
        if (data.logoText) {
            const logoTextEls = document.querySelectorAll('.logo span');
            logoTextEls.forEach(span => {
                span.textContent = data.logoText;
            });
        }
        if (data.faviconUrl) {
            let favicon = document.querySelector('link[rel="icon"]');
            if (!favicon) {
                favicon = document.createElement('link');
                favicon.rel = 'icon';
                document.head.appendChild(favicon);
            }
            favicon.href = data.faviconUrl;
        }
        if (data.siteTitle && this.pageId === 'index') {
            document.title = data.siteTitle;
        }

        // Apply Fonts
        const headingFont = data.headingFont || 'Inter';
        const mainFont = data.mainFont || 'Inter';
        setVar('--heading-font', `'${headingFont}', sans-serif`);
        setVar('--main-font', `'${mainFont}', sans-serif`);

        // Inject Google Fonts
        const fontsToLoad = [...new Set([headingFont, mainFont])];
        const fontId = 'hkm-google-fonts-injection';
        let fontLink = document.getElementById(fontId);
        if (!fontLink) {
            fontLink = document.createElement('link');
            fontLink.id = fontId;
            fontLink.rel = 'stylesheet';
            document.head.appendChild(fontLink);
        }
        const families = fontsToLoad.map(f => `${f.replace(/ /g, '+')}:wght@300;400;500;600;700;800`).join('&family=');
        fontLink.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`;

        // Responsive Font Sizes
        setVar('--fs-body-desktop', data.fontSizeBodyDesktop, 'px');
        setVar('--fs-body-mobile', data.fontSizeBodyMobile, 'px');
        setVar('--fs-h1-desktop', data.fontSizeH1Desktop, 'px');
        setVar('--fs-h1-mobile', data.fontSizeH1Mobile, 'px');
        setVar('--fs-h2-desktop', data.fontSizeH2Desktop, 'px');
        setVar('--fs-h2-mobile', data.fontSizeH2Mobile, 'px');

        // Colors
        setColorVar('--primary-color', data.primaryColor);
        setColorVar('--secondary-color', data.secondaryColor || data.primaryColor);
        setColorVar('--primary-orange', data.primaryColor); // Legacy mapping
        setColorVar('--bg-light', data.backgroundColor);
        setColorVar('--bg-white', data.surfaceColor);
        setColorVar('--text-dark', data.textColor);
        setColorVar('--text-light', data.textLightColor);
        setColorVar('--header-bg', data.headerBg);
        setColorVar('--footer-bg', data.footerBg || data.secondaryColor);
        setColorVar('--footer-text', data.footerText);
        setColorVar('--newsletter-bg', data.newsletterBg);
        setColorVar('--newsletter-text', data.newsletterText);
        setColorVar('--btn-primary-bg', data.btnPrimaryBg || data.primaryColor);
        setColorVar('--btn-primary-text', data.btnPrimaryText);
        setColorVar('--btn-secondary-bg', data.btnSecondaryBg);
        setColorVar('--btn-secondary-text', data.btnSecondaryText || data.primaryColor);
        setColorVar('--accent-color', data.accentColor || data.textLightColor);
    }

    /**
     * Apply SEO settings to the page head
     */
    applySEO(data, itemOverride = null) {
        const pageId = this.pageId;
        const pageSEO = (data.pages && data.pages[pageId]) || {};

        // 1. Page Title
        const defaultTitle = document.title;
        const savedTitle = pageSEO.title && pageSEO.title !== data.globalTitle ? pageSEO.title : '';
        const title = itemOverride?.title || savedTitle || (pageId === 'index' ? data.globalTitle : '') || defaultTitle;
        document.title = title;

        // 2. Meta Tags (Description, Keywords)
        const defaultDescription = document.querySelector('meta[name="description"]')?.content || '';
        const desc = itemOverride?.description || pageSEO.description || (pageId === 'index' ? data.globalDescription : '') || defaultDescription;
        this.updateMetaTag('description', desc);
        this.updateMetaTag('keywords', data.globalKeywords || '');

        // 3. GEO Tags
        const geoPos = itemOverride?.geoPosition || pageSEO.geoPosition || data.geoPosition || '';
        const geoPlace = pageSEO.geoPlacename || data.geoPlacename || '';
        const geoRegion = data.geoRegion || '';

        if (geoPos) this.updateMetaTag('geo.position', geoPos);
        if (geoPlace) this.updateMetaTag('geo.placename', geoPlace);
        if (geoRegion) this.updateMetaTag('geo.region', geoRegion);
        if (geoPos) this.updateMetaTag('ICBM', geoPos);

        // 4. Open Graph (og:title, og:description, og:image)
        this.updateMetaTag('og:title', title, 'property');
        this.updateMetaTag('og:description', desc, 'property');
        if (data.ogImage) {
            this.updateMetaTag('og:image', data.ogImage, 'property');
        }

        // 5. Twitter Card
        this.updateMetaTag('twitter:card', 'summary_large_image');
        this.updateMetaTag('twitter:title', title);
        this.updateMetaTag('twitter:description', desc);
        if (data.ogImage) {
            this.updateMetaTag('twitter:image', data.ogImage);
        }
    }

    updateMetaTag(name, content, attr = 'name') {
        if (!content) return;
        let tag = document.querySelector(`meta[${attr}="${name}"]`);
        if (!tag) {
            tag = document.createElement('meta');
            tag.setAttribute(attr, name);
            document.head.appendChild(tag);
        }
        tag.setAttribute('content', content);
    }

    /**
     * Dynamically render Hero Slides
     */
    renderHeroSlides(slides, force = false) {
        const lang = this.getCurrentLanguage(); // 'no', 'en', 'es'
        const sliderContainer = document.querySelector('.slider-container');
        if (!sliderContainer) return;

        if (slides && slides.length > 0) {
            this.cachedHeroSlides = slides;
            // Localize slides on the fly
            const localizedSlides = slides.map(slide => {
                if (lang === 'no') return {
                    ...slide,
                    title: (slide.title || '').replace(/\bfelleskap\b/gi, 'fellesskap'),
                    subtitle: (slide.subtitle || '').replace(/\bfelleskap\b/gi, 'fellesskap')
                        .replace(/\båndelig samlinger\b/gi, 'åndelige samlinger'),
                    btnText: (slide.btnLink || '').includes('om-oss') && (slide.btnText || '').trim() === 'Utforsk mer'
                        ? 'Les om oss' : slide.btnText
                };
                const t = slide.translations && slide.translations[lang] ? slide.translations[lang] : {};
                return {
                    ...slide,
                    title: t.title && t.title.trim() ? t.title.trim() : slide.title,
                    subtitle: t.subtitle && t.subtitle.trim() ? t.subtitle.trim() : slide.subtitle,
                    btnText: t.btnText && t.btnText.trim() ? t.btnText.trim() : slide.btnText
                };
            });

            const normalizedIncomingSlides = localizedSlides.map(slide => ({
                title: (slide.title || '').trim(),
                subtitle: (slide.subtitle || '').trim(),
                imageUrl: (slide.imageUrl || '').trim(),
                videoUrl: (slide.videoUrl || '').trim(),
                youtubeId: (slide.youtubeId || '').trim(),
                btnText: (slide.btnText || '').trim(),
                btnLink: (slide.btnLink || '').trim()
            }));
            const incomingSignature = JSON.stringify(normalizedIncomingSlides);
            if (!force && this._renderHtmlSignatures.get('__hero-slides-data') === incomingSignature) {
                return;
            }

            // Extract current data from DOM for comparison to avoid flicker if same
            const currentSlides = Array.from(sliderContainer.querySelectorAll('.hero-slide')).map(s => ({
                title: s.querySelector('.hero-title')?.textContent?.trim() || '',
                subtitle: s.querySelector('.hero-subtitle')?.textContent?.trim() || '',
                imageUrl: (s.querySelector('.hero-bg')?.style.backgroundImage || '').replace(/url\(["']?(.*?)["']?\)/, '$1') || '',
                videoUrl: s.querySelector('.hero-video source')?.getAttribute('src') || '',
                youtubeId: s.querySelector('.hero-youtube-iframe')?.getAttribute('data-youtube-id') || '',
                btnText: s.querySelector('.btn')?.textContent?.trim() || '',
                btnLink: s.querySelector('.btn')?.getAttribute('href') || ''
            }));

            // Compare incoming slides data with what is currently in the DOM
            const isDifferent = force || localizedSlides.length !== currentSlides.length || localizedSlides.some((slide, i) => {
                const current = currentSlides[i];
                if (!current) return true;

                const title = (slide.title || '').trim();
                const subtitle = (slide.subtitle || '').trim();
                const btnText = (slide.btnText || '').trim();
                const btnLink = (slide.btnLink || '').trim();

                // Advanced URL comparison: strip quotes and normalize protocol
                const clean = (url) => (url || '').replace(/['"]/g, '').replace(/^https?:/, '').trim();
                const currentImg = clean(current.imageUrl);
                const incomingImg = clean(slide.imageUrl);

                const currentVideo = (current.videoUrl || '').trim();
                const incomingVideo = (slide.videoUrl || '').trim();
                const currentYoutube = (current.youtubeId || '').trim();
                const incomingYoutube = (slide.youtubeId || '').trim();

                return title !== current.title ||
                    subtitle !== current.subtitle ||
                    currentImg !== incomingImg ||
                    currentVideo !== incomingVideo ||
                    currentYoutube !== incomingYoutube ||
                    btnText !== current.btnText ||
                    btnLink !== current.btnLink;
            });

            if (isDifferent) {
                console.log("[ContentManager] Hero content changed, updated or resized, re-rendering...");
                document.body.classList.remove('hero-animate');

                const heroMarkup = localizedSlides.map((slide, index) => {
                    const videoUrl = (slide.videoUrl || '').trim();
                    const youtubeId = (slide.youtubeId || '').trim();
                    const hasYoutube = !!youtubeId;
                    const hasVideo = !!videoUrl && !hasYoutube;

                    const duration = slide.duration || 8;

                    return `
                    <div class="hero-slide ${index === 0 ? 'active' : ''}" data-duration="${duration}">
                        ${hasYoutube ? `
                            <div class="hero-video-wrapper">
                                <iframe 
                                    class="hero-youtube-iframe"
                                    data-youtube-id="${youtubeId}"
                                    data-privacy-src="https://www.youtube.com/embed/${youtubeId}?autoplay=${index === 0 ? 1 : 0}&mute=1&controls=0&loop=1&playlist=${youtubeId}&rel=0&showinfo=0&iv_load_policy=3&modestbranding=1&enablejsapi=1" 
                                    frameborder="0" 
                                    allow="autoplay; encrypted-media" 
                                    allowfullscreen
                                    style="position: absolute; top: 50%; left: 50%; width: 100vw; height: 56.25vw; min-height: 100vh; min-width: 177.77vh; transform: translate(-50%, -50%); pointer-events: none;">
                                </iframe>
                                <div class="hero-video-overlay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.2);"></div>
                            </div>
                        ` : (hasVideo ? `
                            <video class="hero-video" ${index === 0 ? 'autoplay' : ''} muted loop playsinline poster="${this.optimizeDynamicImageUrl(slide.imageUrl, { width: window.innerWidth < 768 ? 800 : 1920 })}">
                                <source src="${videoUrl}" type="video/mp4">
                            </video>
                        ` : `
                            <div class="hero-bg" style="background-image: url('${this.optimizeDynamicImageUrl(slide.imageUrl, { width: window.innerWidth < 768 ? 800 : 1920 })}')"></div>
                        `)}
                        <div class="container hero-container">
                            <div class="hero-content">
                                <h1 class="hero-title">${slide.title}</h1>
                                <p class="hero-subtitle">${slide.subtitle}</p>
                                ${slide.btnText ? `
                                    <div class="slide-buttons">
                                        <a href="${slide.btnLink}" class="btn btn-primary">${slide.btnText}</a>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                `}).join('');

                this.setHTMLIfChanged(sliderContainer, heroMarkup, '__hero-slides-html');
                this._renderHtmlSignatures.set('__hero-slides-data', incomingSignature);

                // Re-init HeroSlider from script.js
                if (window.heroSlider) {
                    window.heroSlider.stopAutoPlay();
                    window.heroSlider.slides = document.querySelectorAll('.hero-slide');
                    window.heroSlider.currentIndex = 0;
                    window.heroSlider.startAutoPlay();
                }

                this.enableHeroAnimations();
            } else {
                this._renderHtmlSignatures.set('__hero-slides-data', incomingSignature);
                console.log("[ContentManager] Hero content matches DOM, skipping re-render to prevent flicker.");
            }
        }
    }

    enableHeroAnimations() {
        if (this.pageId !== 'index') return;
        document.body.classList.add('hero-animate');
    }

    /**
     * Dynamically render Blog Posts
     */
    renderBlogPosts(posts, selector) {
        const container = document.querySelector(selector);
        if (!container) return;

        const localizedPosts = this.localizeBlogItems(posts);
        const renderPosts = localizedPosts.length > 0 ? localizedPosts : (Array.isArray(posts) ? posts : []);
        if (!renderPosts.length) {
            const lang = this.getCurrentLanguage();
            const emptyMsg = lang === 'en'
                ? 'No translated blog posts are available in English yet.'
                : (lang === 'es'
                    ? 'Todavia no hay entradas de blog traducidas al espanol.'
                    : 'Ingen blogginnlegg tilgjengelig enda.');
            this.setHTMLIfChanged(container, `<p class="cms-empty-copy">${emptyMsg}</p>`, `blog-empty:${selector}`);
            return;
        }

        const isMainBlogPage = selector.includes('.blog-page');

        if (isMainBlogPage) {
            this.setupBlogFiltersAndSearch(renderPosts, selector);
            this.applyBlogFiltering(renderPosts, selector);
        } else {
            // Standard render for home page / sidebar
            const html = renderPosts.map(post => {
                const stableId = post.__stableId || this.getContentItemStableId(post);
                const postImage = this.getContentItemImage(post) || 'https://via.placeholder.com/600x400?text=Ingen+bilde';
                return `
                <article class="blog-card">
                    <div class="blog-image">
                        <img src="${postImage}" alt="${post.title}" loading="lazy">
                        ${post.category ? `<span class="blog-category cms-blog-category-badge">${post.category}</span>` : ''}
                    </div>
                    <div class="blog-content cms-blog-content">
                        <div class="blog-meta cms-blog-meta">
                            ${post.date ? `<span><i class="fas fa-calendar-alt"></i> ${this.formatDate(post.date)}</span>` : ''}
                            ${post.author ? `<span><i class="fas fa-user"></i> ${post.author}</span>` : '<span><i class="fas fa-user"></i> Admin</span>'}
                        </div>
                        <h3 class="blog-title cms-blog-title">${post.title}</h3>
                        <p class="blog-excerpt cms-blog-excerpt">${this.generateExcerpt(post.content, post.title)}...</p>
                        <a href="${this.getLocalizedLink('blogg-post.html')}?id=${encodeURIComponent(stableId)}" class="blog-link cms-blog-link" aria-label="${this.getTranslation('read_more')} - ${post.title.replace(/"/g, '&quot;')}">${this.getTranslation('read_more')} <i class="fas fa-arrow-right cms-blog-link-icon"></i></a>
                    </div>
                </article>
            `;
            }).join('');

            this.setHTMLIfChanged(container, html, `blog:${selector}`);
        }
    }

    async renderAggregatedActivity(blogData, teachingData, events) {
        const leftContainer = document.getElementById('featured-activity-left');
        const rightContainer = document.getElementById('activity-list-right');
        if (!leftContainer || !rightContainer) return;

        const lang = this.getCurrentLanguage();
        const translations = {
            no: {
                label: 'Aktuell aktivitet',
                title: 'Siste undervisning & nyheter',
                seeAll: 'SE ALT',
                upcoming: 'KOMMENDE',
                signUp: 'Meld deg på',
                readMore: 'Les mer',
                nyheter: 'Nyheter',
                podcast: 'Podcast',
                undervisning: 'Undervisning'
            },
            en: {
                label: 'Current Activity',
                title: 'Latest Teaching & News',
                seeAll: 'SEE ALL',
                upcoming: 'UPCOMING',
                signUp: 'Sign up',
                readMore: 'Read more',
                nyheter: 'News',
                podcast: 'Podcast',
                undervisning: 'Teaching'
            },
            es: {
                label: 'Actividad Reciente',
                title: 'Últimas Enseñanzas y Noticias',
                seeAll: 'VER TODO',
                upcoming: 'PRÓXIMO',
                signUp: 'Inscribirse',
                readMore: 'Leer más',
                nyheter: 'Noticias',
                podcast: 'Podcast',
                undervisning: 'Enseñanza'
            }
        };
        const t = translations[lang] || translations['no'];

        // --- 1. LEFT COLUMN: FEATURED HIGHLIGHT (Upcoming Event) ---
        const now = new Date();
        const futureEvents = (events || []).filter(e => {
            if (e.isHoliday) return false;
            return !this.isEventPast(e);
        });

        futureEvents.sort((a, b) => {
            const dA = this.parseEventDate(a.start || a.date) || new Date(0);
            const dB = this.parseEventDate(b.start || b.date) || new Date(0);
            return dA - dB;
        });

        let leftHtml = '';
        if (futureEvents.length > 0) {
            const featuredEvent = futureEvents[0];
            const startValue = featuredEvent.start || featuredEvent.date;
            const startDate = this.parseEventDate(startValue);
            const hasTime = this.eventHasTime(startValue);
            const locale = lang === 'en' ? 'en-US' : (lang === 'es' ? 'es-ES' : 'nb-NO');
            const dateLabel = startDate
                ? startDate.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
                : '';
            let timeLabel = '';
            if (hasTime && startDate) {
                const startTime = startDate.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
                timeLabel = ` • ${startTime}`;
            }

            const eventKey = this.getEventKey(featuredEvent);
            const detailsUrl = this.getLocalizedLink('arrangement-detaljer.html') + '?id=' + encodeURIComponent(eventKey);
            const imageSrc = this._getEventImage(featuredEvent) || this.getFallbackEventImage(featuredEvent);
            const fallbackSrc = this.getFallbackEventImage(featuredEvent);
            const rawDesc = featuredEvent.seoDescription || featuredEvent.excerpt || featuredEvent.description || featuredEvent.content || '';
            const cleanExcerpt = typeof rawDesc === 'string' ? rawDesc.replace(/<[^>]*>?/gm, '').trim() : '';
            const limitExcerpt = cleanExcerpt.length > 150 ? cleanExcerpt.slice(0, 147) + '...' : cleanExcerpt;

            leftHtml = `
                <div class="flex flex-col bg-slate-50 rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 h-full">
                    <div class="relative aspect-[16/10] overflow-hidden bg-slate-100 shrink-0">
                        <span class="absolute top-4 left-4 bg-[#CC712B] text-white text-[11px] font-extrabold px-3 py-1.5 rounded-md tracking-wider uppercase z-10 shadow-sm">${t.upcoming}</span>
                        <img src="${imageSrc}" alt="${featuredEvent.title}" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" loading="lazy" onerror="this.onerror=null; this.src='${fallbackSrc}';">
                    </div>
                    <div class="p-6 md:p-8 flex flex-col gap-3 flex-grow">
                        <div class="text-[12px] font-semibold text-slate-400 tracking-wider">${dateLabel}${timeLabel}</div>
                        <h3 class="text-xl md:text-2xl font-bold text-[#1B4965] hover:text-[#CC712B] transition-colors leading-tight">
                            <a href="${detailsUrl}" style="text-decoration:none; color:inherit;">${featuredEvent.title || 'Uten tittel'}</a>
                        </h3>
                        <p class="text-slate-500 text-sm md:text-base leading-relaxed line-clamp-3">
                            ${limitExcerpt}
                        </p>
                        <a href="${detailsUrl}" class="text-[#CC712B] font-bold text-sm md:text-base flex items-center gap-2 hover:gap-3 transition-all mt-auto self-start group" style="text-decoration:none;">
                            ${t.signUp} <i class="fas fa-arrow-right"></i>
                        </a>
                    </div>
                </div>
            `;
        } else {
            // Fallback: Use latest blog post if there is no upcoming event
            const blogItems = this.getDedupedBlogItems(blogData);
            const localizedBlogItems = this.localizeBlogItems(blogItems);
            const fallbackPost = localizedBlogItems[0];
            if (fallbackPost) {
                const stableId = fallbackPost.__stableId || this.getContentItemStableId(fallbackPost);
                const detailsUrl = this.getLocalizedLink('blogg-post.html') + '?id=' + encodeURIComponent(stableId);
                const imageSrc = this.getContentItemImage(fallbackPost) || 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?q=80&w=800&auto=format&fit=crop';
                const dateLabel = fallbackPost.date ? this.formatDate(fallbackPost.date) : '';
                leftHtml = `
                    <div class="flex flex-col bg-slate-50 rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 h-full">
                        <div class="relative aspect-[16/10] overflow-hidden bg-slate-100 shrink-0">
                            <span class="absolute top-4 left-4 bg-[#1B4965] text-white text-[11px] font-extrabold px-3 py-1.5 rounded-md tracking-wider uppercase z-10 shadow-sm">${fallbackPost.category || t.nyheter}</span>
                            <img src="${imageSrc}" alt="${fallbackPost.title}" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" loading="lazy">
                        </div>
                        <div class="p-6 md:p-8 flex flex-col gap-3 flex-grow">
                            <div class="text-[12px] font-semibold text-slate-400 tracking-wider">${dateLabel}</div>
                            <h3 class="text-xl md:text-2xl font-bold text-[#1B4965] hover:text-[#CC712B] transition-colors leading-tight">
                                <a href="${detailsUrl}" style="text-decoration:none; color:inherit;">${fallbackPost.title || 'Uten tittel'}</a>
                            </h3>
                            <p class="text-slate-500 text-sm md:text-base leading-relaxed line-clamp-3">
                                ${this.generateExcerpt(fallbackPost.content, fallbackPost.title)}
                            </p>
                            <a href="${detailsUrl}" class="text-[#CC712B] font-bold text-sm md:text-base flex items-center gap-2 hover:gap-3 transition-all mt-auto self-start group" style="text-decoration:none;">
                                ${t.readMore} <i class="fas fa-arrow-right"></i>
                            </a>
                        </div>
                    </div>
                `;
            }
        }
        this.setHTMLIfChanged(leftContainer, leftHtml, 'aggregated:left');

        // --- 2. RIGHT COLUMN: 3 ROWS (News, Podcast, Teaching) ---
        // 2a. News item
        const blogItems = this.getDedupedBlogItems(blogData);
        const localizedBlogItems = this.localizeBlogItems(blogItems);
        const latestNews = localizedBlogItems[0];
        let newsHtml = '';
        if (latestNews) {
            const stableId = latestNews.__stableId || this.getContentItemStableId(latestNews);
            const newsLink = this.getLocalizedLink('blogg-post.html') + '?id=' + encodeURIComponent(stableId);
            const newsImage = this.getContentItemImage(latestNews) || 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?q=80&w=300&auto=format&fit=crop';
            newsHtml = `
                <a href="${newsLink}" class="flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 active:scale-[0.99] transition-all duration-200 group" style="text-decoration:none; color:inherit;">
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden shrink-0 shadow-sm relative bg-slate-100">
                        <img src="${newsImage}" alt="${latestNews.title}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy">
                    </div>
                    <div class="flex-grow min-w-0">
                        <span class="text-[10px] font-extrabold text-[#d17d39] uppercase tracking-wider mb-1 block">${t.nyheter}</span>
                        <h4 class="text-sm md:text-base font-bold text-[#1B4965] group-hover:text-[#CC712B] transition-colors duration-200 line-clamp-2 leading-snug mb-1">${latestNews.title}</h4>
                        <p class="text-xs md:text-sm text-slate-500 line-clamp-2 leading-relaxed m-0">${this.generateExcerpt(latestNews.content, latestNews.title)}</p>
                    </div>
                </a>
            `;
        }

        // 2b. Podcast item (Fetch newest via proxy)
        let podcastHtml = '';
        let podcastTs = 0;
        try {
            const proxyUrl = '/api/podcast';
            const response = await fetch(proxyUrl);
            const data = await response.json();
            const channel = Array.isArray(data.rss?.channel) ? data.rss.channel[0] : data.rss?.channel;
            const items = channel?.item;
            const episodes = Array.isArray(items) ? items : [items];
            if (episodes && episodes.length > 0) {
                const ep = episodes[0];
                const epTitle = ep.title?._text || ep.title || '';
                const epDesc = ep.description?._text || ep.description || ep["itunes:summary"]?._text || ep["itunes:summary"] || '';
                let epThumb = ep.thumbnail || '';
                const img = ep["itunes:image"];
                if (Array.isArray(img)) {
                    epThumb = img[0]?.$?.href || img[0]?.href || '';
                } else if (img && typeof img === 'object') {
                    epThumb = img.$?.href || img.href || '';
                }
                if (!epThumb) {
                    const chanImg = channel?.image;
                    if (Array.isArray(chanImg)) {
                        epThumb = chanImg[0]?.url || chanImg[0]?.href || '';
                    } else if (chanImg && typeof chanImg === 'object') {
                        epThumb = chanImg.url || chanImg.href || '';
                    }
                }
                if (!epThumb) {
                    epThumb = '/img/tro-og-liv-podcast.jpg';
                }
                
                const epId = ep.guid?._text || ep.guid || ep.link?._text || ep.link || epTitle;
                podcastTs = Date.parse(ep.pubDate?._text || ep.pubDate || '') || 0;
                const podcastLink = `${this.getLocalizedLink('podcast.html')}?play=${encodeURIComponent(epId)}`;

                podcastHtml = `
                    <a href="${podcastLink}" class="flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 active:scale-[0.99] transition-all duration-200 group" style="text-decoration:none; color:inherit;">
                        <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden shrink-0 shadow-sm relative bg-slate-100">
                            <img src="${epThumb}" alt="${epTitle}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy">
                        </div>
                        <div class="flex-grow min-w-0">
                            <span class="text-[10px] font-extrabold text-[#d17d39] uppercase tracking-wider mb-1 block">${t.podcast}</span>
                            <h4 class="text-sm md:text-base font-bold text-[#1B4965] group-hover:text-[#CC712B] transition-colors duration-200 line-clamp-2 leading-snug mb-1">${epTitle}</h4>
                            <p class="text-xs md:text-sm text-slate-500 line-clamp-2 leading-relaxed m-0">${epDesc.replace(/<[^>]*>?/gm, '').trim()}</p>
                        </div>
                    </a>
                `;
            }
        } catch (e) {
            console.warn('[ContentManager] Failed to fetch podcast for aggregated list:', e);
            podcastHtml = `
                <a href="${this.getLocalizedLink('podcast.html')}" class="flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 active:scale-[0.99] transition-all duration-200 group" style="text-decoration:none; color:inherit;">
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden shrink-0 shadow-sm relative bg-slate-100">
                        <img src="/img/tro-og-liv-podcast.jpg" alt="Podcast" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy">
                    </div>
                    <div class="flex-grow min-w-0">
                        <span class="text-[10px] font-extrabold text-[#d17d39] uppercase tracking-wider mb-1 block">${t.podcast}</span>
                        <h4 class="text-sm md:text-base font-bold text-[#1B4965] group-hover:text-[#CC712B] transition-colors duration-200 line-clamp-2 leading-snug mb-1">His Kingdom Ministry Podcast</h4>
                        <p class="text-xs md:text-sm text-slate-500 line-clamp-2 leading-relaxed m-0">Lytt til ukentlige episoder med inspirerende samtaler og undervisning.</p>
                    </div>
                </a>
            `;
        }

        // 2c. Teaching item
        const teachingItems = this.getCollectionItems(teachingData).filter(i => i && i.published !== false);
        const tsOf = (i) => { const v = Date.parse((i && (i.date || i.createdAt)) || ''); return isNaN(v) ? 0 : v; };
        const latestTeaching = teachingItems.slice().sort((x, y) => tsOf(y) - tsOf(x))[0];
        let teachingHtml = '';
        if (latestTeaching) {
            const teachingLink = this.getLocalizedLink('blogg-post.html') + '?id=' + encodeURIComponent(latestTeaching.id || latestTeaching.title);
            const teachingImage = this.getContentItemImage(latestTeaching) || 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=300&q=80';
            teachingHtml = `
                <a href="${teachingLink}" class="flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 active:scale-[0.99] transition-all duration-200 group" style="text-decoration:none; color:inherit;">
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden shrink-0 shadow-sm relative bg-slate-100">
                        <img src="${teachingImage}" alt="${latestTeaching.title}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy">
                    </div>
                    <div class="flex-grow min-w-0">
                        <span class="text-[10px] font-extrabold text-[#d17d39] uppercase tracking-wider mb-1 block">${t.undervisning}</span>
                        <h4 class="text-sm md:text-base font-bold text-[#1B4965] group-hover:text-[#CC712B] transition-colors duration-200 line-clamp-2 leading-snug mb-1">${latestTeaching.title}</h4>
                        <p class="text-xs md:text-sm text-slate-500 line-clamp-2 leading-relaxed m-0">${this.generateExcerpt(latestTeaching.content, latestTeaching.title)}</p>
                    </div>
                </a>
            `;
        }

        // 2d. Second News item (to fill height matching the left card)
        const secondNews = localizedBlogItems[1];
        let secondNewsHtml = '';
        if (secondNews) {
            const stableId = secondNews.__stableId || this.getContentItemStableId(secondNews);
            const newsLink = this.getLocalizedLink('blogg-post.html') + '?id=' + encodeURIComponent(stableId);
            const newsImage = this.getContentItemImage(secondNews) || 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?q=80&w=300&auto=format&fit=crop';
            secondNewsHtml = `
                <a href="${newsLink}" class="flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 active:scale-[0.99] transition-all duration-200 group" style="text-decoration:none; color:inherit;">
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden shrink-0 shadow-sm relative bg-slate-100">
                        <img src="${newsImage}" alt="${secondNews.title}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy">
                    </div>
                    <div class="flex-grow min-w-0">
                        <span class="text-[10px] font-extrabold text-[#d17d39] uppercase tracking-wider mb-1 block">${t.nyheter}</span>
                        <h4 class="text-sm md:text-base font-bold text-[#1B4965] group-hover:text-[#CC712B] transition-colors duration-200 line-clamp-2 leading-snug mb-1">${secondNews.title}</h4>
                        <p class="text-xs md:text-sm text-slate-500 line-clamp-2 leading-relaxed m-0">${this.generateExcerpt(secondNews.content, secondNews.title)}</p>
                    </div>
                </a>
            `;
        }

        // Sorter etter dato, nyeste først
        const rows = [
            { html: newsHtml, ts: tsOf(latestNews), o: 0 },
            { html: podcastHtml, ts: podcastTs, o: 1 },
            { html: teachingHtml, ts: tsOf(latestTeaching), o: 2 },
            { html: secondNewsHtml, ts: tsOf(secondNews), o: 3 }
        ].filter(r => r.html).sort((a, b) => (b.ts - a.ts) || (a.o - b.o));
        this.setHTMLIfChanged(rightContainer, rows.map(r => r.html).join(''), 'aggregated:right');
    }

    setupBlogFiltersAndSearch(posts, selector) {
        const filtersContainer = document.getElementById('blog-filters-container');
        const searchInput = document.getElementById('blog-search-input');
        const lang = this.getCurrentLanguage();
        const allLabel = lang === 'en' ? 'All' : (lang === 'es' ? 'Todos' : 'Alle');

        const categories = Array.from(new Set(posts.map(p => p.category).filter(Boolean))).sort();
        const categoriesSignature = [allLabel, ...categories].join(',');

        if (filtersContainer && filtersContainer.dataset.sig !== categoriesSignature) {
            filtersContainer.innerHTML = [allLabel, ...categories].map(cat => {
                const isActive = cat === (this._activeCategory || allLabel);
                return `<button class="filter-btn ${isActive ? 'active' : ''}" data-category="${cat}">${cat}</button>`;
            }).join('');

            filtersContainer.querySelectorAll('.filter-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    filtersContainer.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this._activeCategory = btn.getAttribute('data-category');
                    this.applyBlogFiltering(posts, selector);
                });
            });

            filtersContainer.dataset.sig = categoriesSignature;
        }

        if (searchInput && !searchInput.dataset.initialized) {
            this._searchQuery = '';
            searchInput.addEventListener('input', (e) => {
                this._searchQuery = e.target.value.toLowerCase().trim();
                this.applyBlogFiltering(posts, selector);
            });
            searchInput.dataset.initialized = 'true';
        }

        // Setup View Toggle
        const viewToggle = document.getElementById('blog-view-toggle');
        if (viewToggle && !viewToggle.dataset.initialized) {
            const gridBtn = document.getElementById('view-grid-btn');
            const listBtn = document.getElementById('view-list-btn');

            this._activeView = localStorage.getItem('hkm_blog_view') || 'grid';

            const updateToggleState = () => {
                const gridContainer = document.querySelector(selector);
                if (this._activeView === 'list') {
                    if (gridBtn) gridBtn.classList.remove('active');
                    if (listBtn) listBtn.classList.add('active');
                    if (gridContainer) gridContainer.classList.add('list-view');
                } else {
                    if (listBtn) listBtn.classList.remove('active');
                    if (gridBtn) gridBtn.classList.add('active');
                    if (gridContainer) gridContainer.classList.remove('list-view');
                }
            };

            if (gridBtn) {
                gridBtn.addEventListener('click', () => {
                    this._activeView = 'grid';
                    localStorage.setItem('hkm_blog_view', 'grid');
                    updateToggleState();
                });
            }

            if (listBtn) {
                listBtn.addEventListener('click', () => {
                    this._activeView = 'list';
                    localStorage.setItem('hkm_blog_view', 'list');
                    updateToggleState();
                });
            }

            updateToggleState();
            viewToggle.dataset.initialized = 'true';
        }
    }

    applyBlogFiltering(posts, selector) {
        const lang = this.getCurrentLanguage();
        const allLabel = lang === 'en' ? 'All' : (lang === 'es' ? 'Todos' : 'Alle');
        const activeCat = this._activeCategory || allLabel;
        const query = this._searchQuery || '';

        let filtered = posts;

        if (activeCat !== allLabel) {
            filtered = filtered.filter(post => post.category === activeCat);
        }

        if (query) {
            const toText = (v) => {
                if (v == null) return '';
                if (typeof v === 'string') return v.replace(/<[^>]*>/g, ' ');
                try { return JSON.stringify(v).replace(/<[^>]*>/g, ' ').replace(/\\[nrt]/g, ' '); } catch (e) { return String(v); }
            };
            filtered = filtered.filter(post => {
                const title = toText(post.title).toLowerCase();
                const content = toText(post.content).toLowerCase();
                const author = toText(post.author).toLowerCase();
                const category = toText(post.category).toLowerCase();
                let excerpt = '';
                try { excerpt = toText(this.generateExcerpt(post.content, post.title)).toLowerCase(); } catch (e) { excerpt = ''; }
                return title.includes(query) || content.includes(query) || author.includes(query) || category.includes(query) || excerpt.includes(query);
            });
        }

        this.renderFilteredBlogPosts(filtered, selector);
    }

    renderFilteredBlogPosts(posts, selector) {
        const gridContainer = document.querySelector(selector);
        const featuredContainer = document.getElementById('blog-featured-container');
        if (!gridContainer) return;

        const lang = this.getCurrentLanguage();

        // 1. Handle Empty State
        if (posts.length === 0) {
            if (featuredContainer) {
                featuredContainer.style.display = 'none';
            }

            const noResultsTitle = lang === 'en' ? 'No articles found' : (lang === 'es' ? 'No se encontraron artículos' : 'Ingen artikler funnet');
            const noResultsDesc = lang === 'en'
                ? "We couldn't find any articles matching your search. Try adjusting your filters or search terms."
                : (lang === 'es'
                    ? 'No pudimos encontrar ningún artículo que coincida con tu búsqueda. Intenta ajustar tus filtros o términos de búsqueda.'
                    : 'Vi fant ingen artikler som passet til søket ditt. Prøv å justere filteret eller søkeordene.');

            const emptyMarkup = `
                <div class="blog-empty-card">
                    <div class="empty-icon">
                        <span class="material-symbols-outlined">search_off</span>
                    </div>
                    <h3>${noResultsTitle}</h3>
                    <p>${noResultsDesc}</p>
                </div>
            `;

            this.setHTMLIfChanged(gridContainer, emptyMarkup, `blog-filtered-empty:${selector}`);
            return;
        }

        // Apply View Preference Class
        this._activeView = localStorage.getItem('hkm_blog_view') || 'grid';
        if (this._activeView === 'list') {
            gridContainer.classList.add('list-view');
        } else {
            gridContainer.classList.remove('list-view');
        }

        // 2. Separate featured post and grid posts
        const featuredPost = posts[0];
        const gridPosts = posts.slice(1);

        // Render Featured Post
        if (featuredContainer) {
            if (featuredPost) {
                featuredContainer.style.display = 'block';
                const stableId = featuredPost.__stableId || this.getContentItemStableId(featuredPost);
                const postImage = this.getContentItemImage(featuredPost) || 'https://images.unsplash.com/photo-1499750310159-5b600aaf0320?ixlib=rb-4.0.3';

                const categoryBadge = featuredPost.category
                    ? `<span class="featured-badge">${featuredPost.category}</span>`
                    : '';

                const readMoreText = this.getTranslation('read_more');
                const dateStr = featuredPost.date ? `<span><i class="fas fa-calendar-alt"></i> ${this.formatDate(featuredPost.date)}</span>` : '';
                const authorStr = `<span><i class="fas fa-user"></i> ${featuredPost.author || 'Admin'}</span>`;
                const readTimeStr = `<span><i class="fas fa-clock"></i> ${this.estimateReadTime(featuredPost.content)}</span>`;

                const featuredMarkup = `
                    <article class="featured-post-card">
                        <div class="featured-image">
                            <img src="${postImage}" alt="${featuredPost.title}" loading="lazy">
                            ${categoryBadge}
                        </div>
                        <div class="featured-content">
                            <div class="featured-meta">
                                ${dateStr}
                                ${authorStr}
                                ${readTimeStr}
                            </div>
                            <h2 class="featured-title">
                                <a href="${this.getLocalizedLink('blogg-post.html')}?id=${encodeURIComponent(stableId)}">${featuredPost.title}</a>
                            </h2>
                            <p class="featured-excerpt">${this.generateExcerpt(featuredPost.content, featuredPost.title)}...</p>
                            <a href="${this.getLocalizedLink('blogg-post.html')}?id=${encodeURIComponent(stableId)}" class="featured-link" aria-label="${readMoreText} - ${featuredPost.title.replace(/"/g, '&quot;')}">
                                ${readMoreText} <i class="fas fa-arrow-right"></i>
                            </a>
                        </div>
                    </article>
                `;
                this.setHTMLIfChanged(featuredContainer, featuredMarkup, `blog-featured:${selector}`);
            } else {
                featuredContainer.style.display = 'none';
            }
        }

        // Render Grid Posts
        const gridHtml = gridPosts.map((post, idx) => {
            const stableId = post.__stableId || this.getContentItemStableId(post);
            const postImage = this.getContentItemImage(post) || 'https://images.unsplash.com/photo-1499750310159-5b600aaf0320?ixlib=rb-4.0.3';

            const categoryBadge = post.category
                ? `<span class="blog-category">${post.category}</span>`
                : '';

            const dateStr = post.date ? `<span><i class="fas fa-calendar-alt"></i> ${this.formatDate(post.date)}</span>` : '';
            const authorStr = `<span><i class="fas fa-user"></i> ${post.author || 'Admin'}</span>`;
            const readTimeStr = `<span><i class="fas fa-clock"></i> ${this.estimateReadTime(post.content)}</span>`;
            const readMoreText = this.getTranslation('read_more');

            // Apply a staggered animation delay to grid cards
            const delay = (idx * 0.1).toFixed(1);

            return `
                <article class="blog-card" style="opacity: 0; transform: translateY(20px); animation: fadeInUp 0.5s ${delay}s forwards;">
                    <div class="blog-image">
                        <img src="${postImage}" alt="${post.title}" loading="lazy">
                        ${categoryBadge}
                    </div>
                    <div class="blog-content">
                        <div class="blog-meta">
                            ${dateStr}
                            ${authorStr}
                            ${readTimeStr}
                        </div>
                        <h3 class="blog-title">${post.title}</h3>
                        <p class="blog-excerpt">${this.generateExcerpt(post.content, post.title)}...</p>
                        <a href="${this.getLocalizedLink('blogg-post.html')}?id=${encodeURIComponent(stableId)}" class="blog-link" aria-label="${readMoreText} - ${post.title.replace(/"/g, '&quot;')}">
                            ${readMoreText} <i class="fas fa-arrow-right"></i>
                        </a>
                    </div>
                </article>
            `;
        }).join('');

        this.setHTMLIfChanged(gridContainer, gridHtml, `blog-grid:${selector}`);
    }

    estimateReadTime(content) {
        if (!content) return '1 ' + (this.getTranslation('reading_time') || 'min');
        let html = '';
        if (typeof content === 'string') {
            html = content;
        } else {
            html = this.parseBlocks(content) || '';
        }
        const text = this.stripHtml(html) || '';
        const words = text.trim().split(/\s+/).filter(Boolean).length;
        const wordsPerMinute = 200;
        const minutes = Math.ceil(words / wordsPerMinute) || 1;
        const timeLabel = this.getTranslation('reading_time') || 'min';
        return `${minutes} ${timeLabel}`;
    }



    /**
     * Dynamically render Teaching Series
     */
    renderTeachingSeries(series, selector) {
        const container = document.querySelector(selector);
        if (!container) return;

        if (series.length > 0) {
            const html = series.map(item => {
                const itemImage = this.getContentItemImage(item) || 'https://via.placeholder.com/600x400?text=Ingen+bilde';
                return `
                <a href="${this.getLocalizedLink('blogg-post.html')}?id=${encodeURIComponent(item.id || item.title)}" class="media-card cms-media-card-link">
                    <div class="media-thumbnail">
                        <img src="${itemImage}" alt="${item.title}" loading="lazy">
                        ${item.category ? `<span class="media-duration cms-media-duration-badge">${item.category}</span>` : ''}
                    </div>
                    <div class="media-content">
                        <h3 class="media-title">${item.title}</h3>
                        <p class="media-description">${this.generateExcerpt(item.content, item.title)}...</p>
                        <div class="media-meta cms-media-meta">
                            <span class="cms-media-meta-item"><i class="fas fa-user"></i> ${item.author || 'His Kingdom'}</span>
                            <span class="cms-media-meta-item"><i class="fas fa-calendar"></i> ${item.date ? this.formatDate(item.date) : ''}</span>
                        </div>
                    </div>
                </a>
            `;
            }).join('');

            this.setHTMLIfChanged(container, html, `teaching:${selector}`);
        }
    }

    async renderEventDetailsPage() {
        const urlParams = new URLSearchParams(window.location.search);
        const eventKey = urlParams.get('id');

        if (!eventKey) {
            const container = document.querySelector('.event-main-content');
            if (container) container.innerHTML = ("<p>" + hkmTx("Arrangementet ble ikke funnet.", "The event was not found.", "No se encontró el evento.") + "</p>");
            return;
        }

        // 1. Check this page’s in-memory cache first for instant render
        let event = null;
        try {
            // Try to find in ANY cached month range
            for (const key of pageCache.keys()) {
                if (key.startsWith('hkm_events_')) {
                    const { events } = JSON.parse(pageCache.get(key));
                    const found = events.find(e => this.getEventKey(e) === eventKey || encodeURIComponent(this.getEventKey(e)) === eventKey);
                    if (found) {
                        event = found;
                        this.populateEventDetailsDOM(event);
                        break;
                    }
                }
            }
        } catch (e) { }

        // 2. Initial fetch (Force refresh to bypass 15m cache, so updates show up immediately)
        const allEvents = await this.loadEvents(true);
        const foundInCurrent = allEvents.find(e => this.getEventKey(e) === eventKey || encodeURIComponent(this.getEventKey(e)) === eventKey);

        if (foundInCurrent) {
            event = foundInCurrent;
            this.populateEventDetailsDOM(event);
        }

        // 3. Background Sync for specific event (Google Calendar direct)
        // This ensures the page is always up to date even if cache is stale or event range is outside standard load
        const integrations = await this.getContentDoc('settings_integrations', { silent: true });
        const gcal = integrations?.googleCalendar || {};
        const apiKey = gcal.apiKey;
        if (apiKey) {
            const calendarList = Array.isArray(integrations?.googleCalendars) ? integrations.googleCalendars : [];
            const calendars = calendarList.length > 0 ? calendarList : (gcal.calendarId ? [{ id: gcal.calendarId }] : []);

            // Try to find by ID specifically
            for (const calendar of calendars) {
                // If eventKey is a valid GCal ID (no pipe), fetch it directly
                if (!eventKey.includes('|')) {
                    const freshEvent = await this.fetchSingleGoogleCalendarEvent(apiKey, calendar.id, eventKey);
                    if (freshEvent) {
                        // Load Firestore items to ensure overrides (images and text from dashboard) are applied
                        const eventData = await this.getContentDoc('collection_events', { silent: true });
                        const firebaseItems = Array.isArray(eventData) ? eventData : (eventData?.items || []);
                        event = this._mergeEventWithFirestore(freshEvent, firebaseItems);
                        this.populateEventDetailsDOM(event);
                        break;
                    }
                }
            }
        }

        if (!event) {
            const container = document.querySelector('.event-main-content');
            if (container) container.innerHTML = ("<div class=\"alert alert-info\">" + hkmTx("Fant ikke arrangementet eller det har passert datoen for visning.", "The event was not found, or it is past its display date.", "No se encontró el evento o ya pasó su fecha de publicación.") + "</div>");

            const titleEl = document.querySelector('.page-title');
            if (titleEl && titleEl.textContent === 'Laster...') titleEl.textContent = 'Fant ikke arrangement';

            const breadcrumbEl = document.querySelector('.breadcrumbs span:last-child');
            if (breadcrumbEl) breadcrumbEl.textContent = 'Ikke funnet';

            // Hide sidebar placeholders
            const sidebar = document.querySelector('.event-sidebar');
            if (sidebar) sidebar.style.display = 'none';
        }
    }

    /**
     * Helper to get translated strings based on current page language.
     */
    getTranslation(key) {
        const lang = document.documentElement.lang || 'no';
        const strings = {
            'no': {
                'loading': 'Laster...',
                'loading_recent': 'Laster nylige...',
                'no_events': 'Ingen andre arrangementer.',
                'not_found': hkmTx("Arrangementet ble ikke funnet.", "The event was not found.", "No se encontró el evento."),
                'location_not_set': 'Sted ikke oppgitt',
                'no_description': 'Ingen beskrivelse tilgjengelig.',
                'read_more': 'Les mer',
                'reading_time': 'min lesing',
                'views': 'visninger',
                'related_posts': 'Relaterte innlegg',
                'related_teaching': 'Relatert undervisning',
                'read_teaching': 'Les undervisning'
            },
            'en': {
                'loading': 'Loading...',
                'loading_recent': 'Loading recent...',
                'no_events': 'No other events.',
                'not_found': 'Event not found.',
                'location_not_set': 'Location not specified',
                'no_description': 'No description available.',
                'read_more': 'Read more',
                'reading_time': 'min read',
                'views': 'views',
                'related_posts': 'Related posts',
                'related_teaching': 'Related teaching',
                'read_teaching': 'Read teaching'
            },
            'es': {
                'loading': 'Cargando...',
                'loading_recent': 'Cargando recientes...',
                'no_events': 'No hay otros eventos.',
                'not_found': 'Evento no encontrado.',
                'location_not_set': 'Ubicación no especificada',
                'no_description': 'No hay descripción disponible.',
                'read_more': 'Leer más',
                'reading_time': 'min lectura',
                'views': 'vistas',
                'related_posts': 'Entradas relacionadas',
                'related_teaching': 'Enseñanza relacionada',
                'read_teaching': 'Leer enseñanza'
            }
        };
        return (strings[lang] && strings[lang][key]) || strings['no'][key] || key;
    }

    populateEventDetailsDOM(event) {
        if (!event) return;

        const lang = document.documentElement.lang || 'no';
        const locale = lang === 'en' ? 'en-US' : (lang === 'es' ? 'es-ES' : 'nb-NO');

        const heroTitleEl = document.getElementById('hero-title');
        const titleEl = document.getElementById('event-title');
        const breadcrumbEl = document.getElementById('breadcrumb-current');
        const imgEl = document.getElementById('event-hero-image');
        const descEl = document.getElementById('event-description');
        const timeEl = document.getElementById('event-time');
        const locEl = document.getElementById('event-location');

        const startValue = event.start || event.date;
        const startDate = this.parseEventDate(startValue);
        const hasTime = this.eventHasTime(startValue);

        const detailLabels = {
            no: { heading: 'Arrangement', breadcrumb: 'Detaljer' },
            en: { heading: 'Event', breadcrumb: 'Details' },
            es: { heading: 'Evento', breadcrumb: 'Detalles' }
        };
        const labels = detailLabels[lang] || detailLabels.no;
        if (heroTitleEl) heroTitleEl.textContent = labels.heading;
        if (titleEl) titleEl.textContent = event.title;
        if (breadcrumbEl) breadcrumbEl.textContent = labels.breadcrumb;

        const imageUrl = this._getEventImage(event);
        if (imgEl && imageUrl) {
            // Hide image until loaded
            imgEl.style.opacity = '0';
            imgEl.style.visibility = 'hidden';
            imgEl.classList.remove('fade-in');
            // Preload image
            const tempImg = new window.Image();
            tempImg.onload = function () {
                imgEl.src = imageUrl;
                imgEl.style.visibility = 'visible';
                imgEl.style.opacity = '1';
                imgEl.classList.add('fade-in');

                // Also update Hero Background when image is ready
                const pageHero = document.querySelector('.page-hero');
                if (pageHero) {
                    pageHero.style.setProperty('background', `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.45)), url('${imageUrl}')`, 'important');
                    pageHero.style.setProperty('background-size', 'cover', 'important');
                    pageHero.style.setProperty('background-position', 'center center', 'important');
                    pageHero.style.setProperty('background-repeat', 'no-repeat', 'important');
                }
            };
            tempImg.onerror = () => {
                imgEl.src = this.getFallbackEventImage(event);
                imgEl.style.visibility = 'visible';
                imgEl.style.opacity = '1';
                imgEl.classList.add('fade-in');
            };
            tempImg.src = imageUrl;
        }

        // Description
        let rawDescription = event.description || event.content || '';
        if (rawDescription && typeof rawDescription === 'object' && rawDescription.blocks) {
            rawDescription = this.parseBlocks(rawDescription) || '';
        }
        if (descEl) {
            const html = this.sanitizeEventHtml(rawDescription) || `<p>${this.getTranslation('no_description')}</p>`;
            descEl.innerHTML = html;
        }

        // Meta Info (Date/Time)
        if (timeEl && startDate) {
            const dateStr = startDate.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
            let formattedTime = dateStr;

            if (hasTime) {
                const startTime = startDate.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
                const atPrefix = lang === 'en' ? 'at' : (lang === 'es' ? 'a las' : 'kl.');
                formattedTime += `, ${atPrefix} ${startTime}`;
            }

            let timeHtml = `<span>${formattedTime}</span>`;

            if (event.eventRecurring) {
                timeHtml += `<div class="event-recurring-badge" style="margin-top: 6px; font-size: 0.85rem; color: #d17d39; display: flex; align-items: center; gap: 6px; font-weight: 600;">
                    <span class="material-symbols-outlined" style="font-size: 16px; vertical-align: middle;">autorenew</span>
                    <span>${this.sanitizeEventHtml(event.eventRecurring)}</span>
                </div>`;
            }

            if (event.eventAdditionalDates) {
                const cleanDates = this.sanitizeEventHtml(event.eventAdditionalDates).replace(/\n/g, '<br>');
                timeHtml += `<div class="event-additional-dates" style="margin-top: 8px; font-size: 0.85rem; color: var(--text-light); display: flex; flex-direction: column; gap: 2px;">
                    <span style="font-weight: 700; color: var(--primary-blue);">Flere datoer:</span>
                    <span style="padding-left: 6px; border-left: 2px solid var(--border-color); color: var(--text-light); font-weight: 500;">${cleanDates}</span>
                </div>`;
            }

            if (event.eventSchedule) {
                const cleanSchedule = this.sanitizeEventHtml(event.eventSchedule).replace(/\n/g, '<br>');
                timeHtml += `<div class="event-schedule-times" style="margin-top: 8px; font-size: 0.85rem; color: var(--text-light); display: flex; flex-direction: column; gap: 2px;">
                    <span style="font-weight: 700; color: var(--primary-blue);">Program/Tidspunkter:</span>
                    <span style="padding-left: 6px; border-left: 2px solid var(--border-color); color: var(--text-light); font-weight: 500;">${cleanSchedule}</span>
                </div>`;
            }

            timeEl.innerHTML = timeHtml;
        }

        // Location Info
        if (locEl) {
            locEl.textContent = event.location || this.getTranslation('location_not_set');
        }

        // Update registration CTA button dynamically
        const registerBtn = document.querySelector('.btn-register');
        if (registerBtn) {
            // Set dynamic button text or fallback to defaults
            const defaultText = lang === 'en' ? 'Register Now' : (lang === 'es' ? 'Regístrate Ahora' : 'Meld deg på nå');
            registerBtn.textContent = event.eventLinkText || defaultText;

            if (event.eventLink) {
                registerBtn.href = event.eventLink;
                if (event.eventLink.startsWith('http://') || event.eventLink.startsWith('https://')) {
                    registerBtn.target = '_blank';
                    registerBtn.rel = 'noopener noreferrer';
                } else {
                    registerBtn.removeAttribute('target');
                    registerBtn.removeAttribute('rel');
                }
            } else {
                const contactPath = lang === 'en' ? '/en/contact' : (lang === 'es' ? '/es/contacto' : '/kontakt');
                registerBtn.href = contactPath;
                registerBtn.removeAttribute('target');
                registerBtn.removeAttribute('rel');
            }

            // Remove any pre-existing dynamic Vipps buttons to avoid duplication
            const oldVipps = registerBtn.parentNode.querySelector('.btn-vipps');
            if (oldVipps) oldVipps.remove();

            // Detect Vipps number in event description
            let vippsNumber = '';
            const descText = event.description || '';
            const vippsMatch = descText.match(/Vipps:?.*?(\d{5,6})/i);
            if (vippsMatch) {
                vippsNumber = vippsMatch[1];
            }

            if (vippsNumber) {
                const vippsBtn = document.createElement('a');
                const donationPath = lang === 'en' ? '/en/donations.html' : (lang === 'es' ? '/es/donaciones.html' : '/donasjoner.html');
                vippsBtn.href = donationPath;
                vippsBtn.className = 'btn-vipps';
                vippsBtn.style.cssText = 'display: inline-flex; align-items: center; justify-content: center; gap: 8px; background: #ff5b24; color: white !important; font-weight: 700; padding: 12px 24px; border-radius: 30px; text-decoration: none; border: none; cursor: pointer; transition: all 0.2s ease; box-shadow: 0 4px 12px rgba(255, 91, 36, 0.2); font-size: 14.5px; height: 48px; box-sizing: border-box;';
                vippsBtn.innerHTML = `<span class="material-symbols-outlined" style="font-size: 18px; margin: 0 !important; display: inline-flex !important; align-items: center !important;">smartphone</span><span>Vipps til ${vippsNumber}</span>`;
                
                vippsBtn.addEventListener('click', (e) => {
                    // Silent clipboard copy of Vipps number
                    navigator.clipboard.writeText(vippsNumber).catch(err => {
                        console.error('Failed to copy Vipps number:', err);
                    });
                });

                // Style parent container to align both buttons side-by-side
                const parent = registerBtn.parentNode;
                parent.style.display = 'flex';
                parent.style.alignItems = 'center';
                parent.style.flexWrap = 'wrap';
                parent.style.gap = '14px';

                // Append the Vipps button next to the register button
                parent.appendChild(vippsBtn);
            }
        }

        // Use the site's existing search dialog for the compact sidebar search.
        const sidebarSearch = document.querySelector('.search-widget .search-form');
        if (sidebarSearch && !sidebarSearch.dataset.searchBound) {
            sidebarSearch.dataset.searchBound = 'true';
            sidebarSearch.addEventListener('submit', (submitEvent) => {
                submitEvent.preventDefault();
                const query = sidebarSearch.querySelector('input')?.value.trim() || '';
                document.getElementById('global-search-opener')?.click();
                const searchInput = document.getElementById('site-search-input-v2');
                if (searchInput && query) {
                    searchInput.value = query;
                    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });
        }

        // Sidebar: Recent Events
        this.populateSidebarRecentEvents();

        // Sidebar: Categories
        this.populateSidebarCategories();

        // Injisere Schema.org JSON-LD (GEO optimalisering for arrangementer)
        this.injectEventSchemaOrgData(event);
    }

    injectEventSchemaOrgData(event) {
        try {
            const oldSchema = document.getElementById('dynamic-event-schema-ld');
            if (oldSchema) oldSchema.remove();

            const imageUrl = this._getEventImage(event);
            const startVal = event.start || event.date || '';

            const schema = {
                "@context": "https://schema.org",
                "@type": "Event",
                "name": event.title || '',
                "description": event.description || event.content || '',
                "startDate": startVal,
                "location": {
                    "@type": "Place",
                    "name": event.location || 'His Kingdom Ministry',
                    "address": event.location || 'His Kingdom Ministry'
                },
                "organizer": {
                    "@type": "Organization",
                    "name": "His Kingdom Ministry",
                    "url": "https://hiskingdomministry.no"
                }
            };

            if (imageUrl) {
                schema.image = imageUrl.startsWith('http') ? imageUrl : `https://hiskingdomministry.no/${imageUrl.replace(/^\//, '')}`;
            }

            if (event.end) {
                schema.endDate = event.end;
            }

            const script = document.createElement('script');
            script.id = 'dynamic-event-schema-ld';
            script.type = 'application/ld+json';
            script.text = JSON.stringify(schema);
            document.head.appendChild(script);
            console.log(`[ContentManager] Injected dynamic Schema.org JSON-LD for Event: "${event.title}"`);
        } catch (err) {
            console.warn('[ContentManager] Failed to inject dynamic event schema:', err);
        }
    }

    async populateSidebarCategories() {
        const categoryContainer = document.querySelector('.category-list');
        if (!categoryContainer) return;
        const categoryWidget = categoryContainer.closest('.category-widget');

        const lang = this.getCurrentLanguage(); // 'no', 'en', 'es'

        // Get all events
        const allEvents = await this.loadEvents();

        // Filter out holidays and past events
        const activeEvents = (allEvents || []).filter(e => {
            if (e.isHoliday) return false;
            return !this.isEventPast(e);
        });

        // Count events per category
        const categoryCounts = {};
        activeEvents.forEach(e => {
            const sourceLabel = e.sourceLabel || (e.isHoliday ? hkmTx("Helligdager", "Public holidays", "Festivos") : 'Kalender');
            let categoryName = e.category || sourceLabel;

            // A calendar address is an internal identifier, not a visitor-facing category.
            if (/@(?:group\.)?calendar\.google\.com$/i.test(String(categoryName).trim())) {
                categoryName = lang === 'en' ? 'Events' : (lang === 'es' ? 'Eventos' : 'Arrangementer');
            }

            if (categoryName === 'Interne arrangementer' || categoryName === 'manual') {
                categoryName = lang === 'en' ? 'Meetings & Conferences' : (lang === 'es' ? 'Reuniones y Conferencias' : 'Møter & Konferanser');
            }

            if (categoryName) {
                // Translate standard categories
                let displayName = categoryName;
                if (lang === 'en') {
                    if (categoryName === 'Møter & Konferanser') displayName = 'Meetings & Conferences';
                    else if (categoryName === 'Bønnesamlinger') displayName = 'Prayer Gatherings';
                    else if (categoryName === 'Undervisning') displayName = 'Teaching';
                    else if (categoryName === 'Business Network') displayName = 'Business Network';
                } else if (lang === 'es') {
                    if (categoryName === 'Møter & Konferanser') displayName = 'Reuniones y Conferencias';
                    else if (categoryName === 'Bønnesamlinger') displayName = 'Reuniones de Oración';
                    else if (categoryName === 'Undervisning') displayName = 'Enseñanza';
                    else if (categoryName === 'Business Network') displayName = 'Business Network';
                }
                
                categoryCounts[displayName] = (categoryCounts[displayName] || 0) + 1;
            }
        });

        const categories = Object.keys(categoryCounts);
        // A single category is not a useful navigation choice on a detail page.
        if (categoryWidget) categoryWidget.hidden = categories.length <= 1;
        if (categories.length <= 1) return;

        // Sort alphabetically
        categories.sort();

        // Render categories that have counts > 0
        categoryContainer.innerHTML = categories.map(cat => {
            const count = categoryCounts[cat];
            const formattedCount = String(count).padStart(2, '0');
            const eventsPage = this.getLocalizedLink('arrangementer.html');
            return `<li><a href="${eventsPage}">${this.escapeHtml(cat)}</a> <span class="category-count">(${formattedCount})</span></li>`;
        }).join('');
    }

    async populateSidebarRecentEvents() {
        const sidebarContainer = document.getElementById('recent-events-sidebar');
        if (!sidebarContainer) return;

        const lang = document.documentElement.lang || 'no';
        const locale = lang === 'en' ? 'en-US' : (lang === 'es' ? 'es-ES' : 'nb-NO');

        let detailsPage = 'arrangement-detaljer.html';
        if (lang === 'en') detailsPage = 'event-details.html';
        if (lang === 'es') detailsPage = 'detalles-evento.html';

        // Get a few upcoming events (excluding current)
        const allEvents = await this.loadEvents();
        const urlParams = new URLSearchParams(window.location.search);
        const currentId = urlParams.get('id');

        const others = allEvents
            .filter(e => !e.isHoliday && !this.isEventPast(e) && this.getEventKey(e) !== currentId)
            .sort((a, b) => (this.parseEventDate(a.start || a.date)?.getTime() || 0)
                - (this.parseEventDate(b.start || b.date)?.getTime() || 0))
            .slice(0, 3);

        const recentWidget = sidebarContainer.closest('.recent-events-widget');
        if (recentWidget) recentWidget.hidden = others.length === 0;
        if (others.length === 0) return;

        sidebarContainer.innerHTML = others.map(event => {
            const key = this.getEventKey(event);
            const img = this._getEventImage(event);
            const fallbackSrc = this.getFallbackEventImage(event);
            const date = this.parseEventDate(event.start || event.date);
            const dateStr = date ? date.toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : '';

            return `
                <div class="recent-event-item">
                    <img src="${img}" alt="${event.title}" class="recent-event-img" loading="lazy" onerror="this.onerror=null; this.src='${fallbackSrc}';">
                    <div class="recent-event-info">
                        <h4><a href="${this.getLocalizedLink('arrangement-detaljer.html')}?id=${encodeURIComponent(key)}">${event.title}</a></h4>
                        <span class="recent-event-date">${dateStr}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Extract video conference link from event
     * @param {object} event
     * @returns {string|null}
     */
    extractVideoLink(event) {
        // 1. Check for Google Meet hangoutLink
        if (event.hangoutLink) {
            return event.hangoutLink;
        }

        // 2. Check for conferenceData
        if (event.conferenceData && event.conferenceData.entryPoints) {
            const videoEntry = event.conferenceData.entryPoints.find(e => e.entryPointType === 'video');
            if (videoEntry && videoEntry.uri) {
                return videoEntry.uri;
            }
        }

        // 3. Parse description for common video links
        const description = event.description || event.content || '';
        const urlPatterns = [
            /https?:\/\/[\w-]*\.?zoom\.us\/j\/[\w?=-]+/gi,
            /https?:\/\/meet\.google\.com\/[\w-]+/gi,
            /https?:\/\/teams\.microsoft\.com\/l\/meetup-join\/[\w\/%?=.-]+/gi,
            /https?:\/\/[\w.-]*webex\.com\/[\w\/\?=-]+/gi,
            /https?:\/\/meet\.jit\.si\/[\w-]+/gi
        ];

        for (const pattern of urlPatterns) {
            const match = description.match(pattern);
            if (match) {
                return match[0];
            }
        }

        // 4. Check for explicit videoLink or meetingLink field
        if (event.videoLink) return event.videoLink;
        if (event.meetingLink) return event.meetingLink;

        return null;
    }

    stripHtml(html) {
        if (!html) return "";
        // Replace HTML tags with spaces to prevent word concatenation
        let text = String(html).replace(/<[^>]+>/g, ' ');
        // Clean up multiple spaces
        text = text.replace(/\s+/g, ' ').trim();
        return text;
    }

    formatDate(date) {
        if (!date) return '';
        try {
            // Handle Firebase Timestamp objects or standard Date strings/objects
            const d = (date && typeof date.toDate === 'function') ? date.toDate() : new Date(date);
            if (isNaN(d.getTime())) return String(date);
            
            const lang = document.documentElement.lang || 'no';
            const locales = { 'no': 'nb-NO', 'en': 'en-US', 'es': 'es-ES' };
            const locale = locales[lang] || 'nb-NO';
            
            return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
        } catch (e) {
            console.warn('[ContentManager] formatDate error:', e);
            return String(date || '');
        }
    }

    /**
     * Generate a clean excerpt from blog content, excluding the title
     * @param {string|object} content - Blog content (HTML string or Editor.js JSON)
     * @param {string} title - Blog post title to exclude from excerpt
     * @returns {string} - Clean excerpt text (max 120 chars)
     */
    generateExcerpt(content, title) {
        if (!content) return "";

        let html = '';

        // Handle Legacy HTML (string)
        if (typeof content === 'string') {
            html = content;
        }
        // Handle Editor.js JSON - exclude header blocks to prevent title in excerpt
        else if (typeof content === 'object' && content.blocks) {
            html = content.blocks
                .filter(block => block.type !== 'header')
                .map(block => {
                    switch (block.type) {
                        case 'paragraph':
                            return `<p>${block.data.text}</p>`;
                        case 'list':
                            const listTag = block.data.style === 'ordered' ? 'ol' : 'ul';
                            const items = block.data.items.map(item => `<li>${item}</li>`).join('');
                            return `<${listTag}>${items}</${listTag}>`;
                        default:
                            return '';
                    }
                }).join('');
        } else {
            html = this.parseBlocks(content) || '';
        }

        // Strip HTML tags with proper spacing
        let text = this.stripHtml(html);

        // Additional safety: remove title from beginning if it still appears
        if (title) {
            const titleTrimmed = title.trim();
            const textTrimmed = text.trim();

            if (textTrimmed.toLowerCase().startsWith(titleTrimmed.toLowerCase())) {
                text = textTrimmed.substring(titleTrimmed.length).trim();
            } else {
                text = textTrimmed;
            }
        }

        // Truncate to 120 characters
        return text.substring(0, 120);
    }

    formatEditorListItem(item) {
        if (item === null || item === undefined) return '';

        const raw = String(item).trim();
        if (!raw) return '';

        if (/<[^>]+>/.test(raw)) {
            return `<li>${raw}</li>`;
        }

        const compact = raw.replace(/\s+/g, ' ').trim();

        const splitJoinedListItem = (value) => {
            if (typeof value !== 'string' || value.length < 18) return null;

            for (let i = 2; i < value.length - 12; i += 1) {
                const prev = value[i - 1];
                const curr = value[i];
                if (!prev || !curr) continue;

                const isLowerToUpper = /[a-zæøå]/.test(prev) && /[A-ZÆØÅ]/.test(curr);
                if (!isLowerToUpper) continue;

                const lead = value.slice(0, i).trim();
                const tail = value.slice(i).trim();
                const leadWordCount = lead.split(/\s+/).filter(Boolean).length;

                if (lead.length < 4 || lead.length > 56) continue;
                if (leadWordCount < 2 || leadWordCount > 7) continue;
                if (tail.length < 12) continue;

                return { lead, tail };
            }

            return null;
        };

        const split = splitJoinedListItem(compact);
        if (split) {
            return `<li><strong>${this.escapeHtml(split.lead)}</strong> ${this.escapeHtml(split.tail)}</li>`;
        }

        return `<li>${this.escapeHtml(compact)}</li>`;
    }

    isMeaningfulHtml(html) {
        if (typeof html !== 'string') return false;

        const trimmed = html.trim();
        if (!trimmed) return false;

        const textLength = this.stripHtml(trimmed).replace(/\s+/g, ' ').trim().length;
        if (textLength >= 24) return true;

        return /<(p|h[1-6]|ul|ol|li|blockquote|figure|img|iframe|video)\b/i.test(trimmed);
    }


    getElementPlainText(el) {
        return (el && el.textContent ? el.textContent : '').replace(/\s+/g, ' ').trim();
    }

    isParagraphElement(el) {
        return el && el.nodeType === 1 && el.tagName && el.tagName.toLowerCase() === 'p';
    }

    isBoldLeadParagraph(el) {
        if (!this.isParagraphElement(el)) return false;
        const text = this.getElementPlainText(el);
        if (!text || text.length > 90) return false;
        const strong = el.querySelector('strong, b');
        if (!strong) return false;
        const strongText = this.getElementPlainText(strong);
        return strongText && text.startsWith(strongText);
    }



    resolveArticleHtml(item, sourceItem) {
        const candidates = [
            item?.content,
            sourceItem?.content,
            item?.contentHtml,
            sourceItem?.contentHtml,
            item?.html,
            sourceItem?.html,
            item?.body,
            sourceItem?.body,
            item?.contentText,
            sourceItem?.contentText
        ];

        for (const candidate of candidates) {
            const parsed = this.parseBlocks(candidate);
            if (this.isMeaningfulHtml(parsed)) return parsed;
        }

        return '';
    }

    firstString(...values) {
        for (const value of values) {
            if (typeof value === 'string' && value.trim()) return value.trim();
        }
        return '';
    }

    optimizeDynamicImageUrl(url, options = {}) {
        if (typeof url !== 'string' || !url.trim()) return '';
        let cleanUrl = url.trim();
        
        // 1. Unsplash URL Optimization
        if (cleanUrl.includes('images.unsplash.com')) {
            try {
                const u = new URL(cleanUrl);
                
                // Determine target width
                let targetWidth = options.width || (window.innerWidth < 768 ? 800 : 1920);
                u.searchParams.set('w', String(targetWidth));
                
                // Set default format & quality
                if (!u.searchParams.has('auto')) {
                    u.searchParams.set('auto', 'format');
                }
                if (!u.searchParams.has('q')) {
                    u.searchParams.set('q', String(options.quality || 70));
                }
                if (!u.searchParams.has('fit')) {
                    u.searchParams.set('fit', 'crop');
                }
                
                return u.toString();
            } catch (e) {
                return cleanUrl;
            }
        }
        
        // 2. Firebase Storage or other external URLs via wsrv.nl proxy (excluding unsplash/local urls)
        if ((cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) && !cleanUrl.includes('wsrv.nl')) {
            const lowerUrl = cleanUrl.toLowerCase();
            // Don't proxy SVGs
            if (!lowerUrl.includes('.svg')) {
                let targetWidth = options.width || (window.innerWidth < 768 ? 800 : 1920);
                let targetQuality = options.quality || 80;
                return `https://wsrv.nl/?url=${encodeURIComponent(cleanUrl)}&w=${targetWidth}&output=webp&q=${targetQuality}`;
            }
        }
        
        return cleanUrl;
    }

    normalizePublicImageUrl(value) {
        if (typeof value !== 'string') return '';
        const url = value.trim();
        if (!url) return '';
        return this.optimizeDynamicImageUrl(url);
    }

    isRenderableImageUrl(value) {
        if (typeof value !== 'string') return false;
        const url = value.trim();
        if (!url) return false;
        const invalid = ['[object Object]', 'undefined', 'null', 'about:blank'];
        if (invalid.includes(url)) return false;
        return /^https?:\/\/|^\/|^data:image\//i.test(url);
    }

    getImageFromHtml(html) {
        if (typeof html !== 'string' || !html.trim()) return '';
        // Try src first, then data-src as fallback
        const srcMatch = html.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i);
        if (srcMatch && srcMatch[1]) return srcMatch[1].trim();
        
        const dataSrcMatch = html.match(/<img\b[^>]*\bdata-src=["']([^"']+)["']/i);
        if (dataSrcMatch && dataSrcMatch[1]) return dataSrcMatch[1].trim();
        
        return '';
    }

    getContentItemImage(item, fallbackItem = null, articleHtml = '') {
        const candidates = [item, fallbackItem].filter(Boolean);
        for (const current of candidates) {
            if (!current || typeof current !== 'object') continue;
            
            // Standard image fields
            const img = current.imageUrl || current.image || current.coverImage || current.featuredImage || current.thumbnail;
            const normalized = this.normalizePublicImageUrl(img);
            if (this.isRenderableImageUrl(normalized)) return normalized;
        }

        // Try to extract from content if not found in metadata
        const content = articleHtml || candidates[0]?.content || candidates[0]?.contentHtml || candidates[0]?.html || candidates[0]?.body || candidates[0]?.excerpt || '';
        const htmlImage = this.normalizePublicImageUrl(this.getImageFromHtml(content));
        if (this.isRenderableImageUrl(htmlImage)) return htmlImage;

        return '';
    }


    getRichMediaUrl(media) {
        if (!media) return '';
        if (typeof media === 'string') return media.trim();
        if (typeof media !== 'object') return '';

        const src = media.src && typeof media.src === 'object' ? media.src : {};
        return this.firstString(
            media.url,
            media.fileUrl,
            media.imageUrl,
            typeof media.src === 'string' ? media.src : '',
            src.url,
            src.fileUrl,
            src.imageUrl
        );
    }

    getRichLinkUrl(value) {
        if (!value || typeof value !== 'object') return '';
        const link = value.link && typeof value.link === 'object' ? value.link : value;
        return this.firstString(link.url, link.href, value.url, value.href);
    }

    getYoutubeEmbedUrl(url) {
        if (typeof url !== 'string') return '';
        const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
        return match ? `https://www.youtube.com/embed/${match[1]}` : '';
    }

    getVimeoEmbedUrl(url) {
        if (typeof url !== 'string') return '';
        const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
        return match ? `https://player.vimeo.com/video/${match[1]}` : '';
    }

    renderRichMediaLink(url, label = 'Åpne innhold') {
        if (!url) return '';
        return `<p><a href="${this.escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${this.escapeHtml(label)}</a></p>`;
    }

    renderRichIframe(url, title = 'Innebygd innhold') {
        const embedUrl = this.getYoutubeEmbedUrl(url) || this.getVimeoEmbedUrl(url);
        if (!embedUrl) return '';
        return `<div class="cms-embed"><iframe data-privacy-src="${this.escapeHtml(embedUrl)}" title="${this.escapeHtml(title)}" loading="lazy" allowfullscreen></iframe></div>`;
    }

    getRichTextStyleAttr(data = {}) {
        const textStyle = data.textStyle && typeof textStyle === 'object' ? data.textStyle : {};
        const styles = [];
        const align = this.firstString(textStyle.textAlignment).toUpperCase();
        const lineHeight = this.firstString(textStyle.lineHeight);
        const indentation = Number(data.indentation || 0);

        if (['LEFT', 'RIGHT', 'CENTER', 'JUSTIFY'].includes(align)) {
            styles.push(`text-align:${align.toLowerCase()}`);
        }
        if (/^\d+(\.\d+)?$/.test(lineHeight)) {
            styles.push(`line-height:${lineHeight}`);
        }
        if (Number.isFinite(indentation) && indentation > 0) {
            styles.push(`margin-left:${Math.min(4, indentation) * 1.5}rem`);
        }

        return styles.length ? ` style="${styles.join(';')}"` : '';
    }

    getRichNodeStyleAttr(node = {}) {
        const nodeStyle = node.style && typeof node.style === 'object' ? node.style : {};
        const styles = [];

        const paddingTop = this.firstString(nodeStyle.paddingTop);
        const paddingBottom = this.firstString(nodeStyle.paddingBottom);
        const backgroundColor = this.firstString(nodeStyle.backgroundColor);

        if (/^\d+(\.\d+)?(px|rem|em|%)?$/.test(paddingTop)) styles.push(`padding-top:${paddingTop}`);
        if (/^\d+(\.\d+)?(px|rem|em|%)?$/.test(paddingBottom)) styles.push(`padding-bottom:${paddingBottom}`);
        if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(backgroundColor)) styles.push(`background-color:${backgroundColor}`);

        return styles.length ? ` style="${styles.join(';')}"` : '';
    }

    applyRichTextDecorations(html, decorations) {
        if (!html || !Array.isArray(decorations)) return html;

        return decorations.reduce((acc, decoration) => {
            if (!decoration || typeof decoration !== 'object') return acc;
            const type = this.firstString(decoration.type).toUpperCase();

            if (type === 'BOLD') return `<strong>${acc}</strong>`;
            if (type === 'ITALIC') return `<em>${acc}</em>`;
            if (type === 'UNDERLINE') return `<u>${acc}</u>`;
            if (type === 'STRIKETHROUGH') return `<s>${acc}</s>`;
            if (type === 'SUPERSCRIPT') return `<sup>${acc}</sup>`;
            if (type === 'SUBSCRIPT') return `<sub>${acc}</sub>`;

            if (type === 'LINK' || type === 'EXTERNAL') {
                const href = this.getRichLinkUrl(decoration.linkData || decoration);
                return href ? `<a href="${this.escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${acc}</a>` : acc;
            }

            if (type === 'COLOR') {
                const colorData = decoration.colorData && typeof decoration.colorData === 'object' ? decoration.colorData : {};
                const styles = [];
                if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(colorData.foreground || '')) {
                    styles.push(`color:${colorData.foreground}`);
                }
                if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(colorData.background || '')) {
                    styles.push(`background-color:${colorData.background}`);
                }
                return styles.length ? `<span style="${styles.join(';')}">${acc}</span>` : acc;
            }

            if (type === 'FONT_SIZE') {
                const fontSizeData = decoration.fontSizeData && typeof decoration.fontSizeData === 'object' ? decoration.fontSizeData : {};
                const value = Number(fontSizeData.value);
                const unit = this.firstString(fontSizeData.unit).toLowerCase() || 'px';
                if (Number.isFinite(value) && value > 0 && value <= 96 && ['px', 'em', 'rem'].includes(unit)) {
                    return `<span style="font-size:${value}${unit}">${acc}</span>`;
                }
            }

            return acc;
        }, html);
    }

    stripOuterParagraph(html) {
        if (typeof html !== 'string') return '';
        const trimmed = html.trim();
        const match = trimmed.match(/^<p(?:\s[^>]*)?>([\s\S]*)<\/p>$/i);
        return match ? match[1].trim() : trimmed;
    }

    parseBlocks(content) {
        if (!content) return '';

        // Handle Legacy HTML (string)
        if (typeof content === 'string') {
            return content;
        }

        // Handle object payloads that already contain HTML/text fields
        if (typeof content === 'object' && content !== null) {
            const htmlLike = [
                content.html,
                content.content,
                content.contentHtml,
                content.body,
                content.contentText
            ].find((value) => typeof value === 'string' && value.trim());

            if (typeof htmlLike === 'string') {
                return htmlLike;
            }
        }

        // Handle Editor.js JSON
        if (typeof content === 'object' && content.blocks) {
            const isIgnorableParagraph = (block) => {
                if (!block || block.type !== 'paragraph') return false;
                const html = String(block?.data?.text || '')
                    .replace(/&nbsp;/gi, ' ')
                    .replace(/<br\s*\/?>/gi, ' ')
                    .replace(/<[^>]*>/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                return html.length === 0;
            };

            const rawBlocks = Array.isArray(content.blocks) ? content.blocks : [];

            // Intelligent image filtering for leading hero images
            let startIndex = 0;
            while (startIndex < rawBlocks.length && (rawBlocks[startIndex]?.type === 'image' || isIgnorableParagraph(rawBlocks[startIndex]))) {
                startIndex += 1;
            }

            // Only strip leading images if there is actual content following them
            const hasTextAfterLeading = rawBlocks.slice(startIndex).some((b) => {
                if (!b) return false;
                const type = String(b.type || '').toLowerCase();
                return type === 'paragraph' || type === 'header' || type === 'list';
            });

            const blocksForRender = (startIndex > 0 && hasTextAfterLeading) ? rawBlocks.slice(startIndex) : rawBlocks;

            return blocksForRender.map((block) => {
                try {
                    if (!block || typeof block !== 'object') return '';

                    const type = String(block.type || '').toLowerCase();
                    const data = block.data || {};

                    switch (type) {
                        case 'header': {
                            const level = Math.min(Math.max(Number(data.level) || 2, 1), 6);
                            return `<h${level} class="block-header">${data.text || ''}</h${level}>`;
                        }
                        case 'paragraph':
                            if (isIgnorableParagraph(block)) return '';
                            return `<p class="block-paragraph">${data.text || ''}</p>`;
                        case 'list': {
                            const listTag = data.style === 'ordered' ? 'ol' : 'ul';
                            const items = (Array.isArray(data.items) ? data.items : [])
                                .map(item => `<li>${typeof item === 'string' ? item : (item?.content || item?.text || '')}</li>`)
                                .join('');
                            return `<${listTag} class="block-list">${items}</${listTag}>`;
                        }
                        case 'image': {
                            const imageUrl = data?.file?.url || data?.url || '';
                            if (!imageUrl) return '';
                            const caption = data.caption ? `<figcaption>${data.caption}</figcaption>` : '';
                            let imgStyle = '';
                            if (data.width) imgStyle += `width:${data.width};`;
                            if (data.height) imgStyle += `height:${data.height};`;
                            if (data.objectFit) imgStyle += `object-fit:${data.objectFit};`;
                            if (data.objectPosition) imgStyle += `object-position:${data.objectPosition};`;
                            if (data.borderRadius) imgStyle += `border-radius:${data.borderRadius};`;
                            if (data.margin) imgStyle += `margin:${data.margin};`;
                            if (data.customStyle) imgStyle += data.customStyle;
                            const styleAttr = imgStyle ? ` style="${imgStyle}"` : '';
                            return `<figure class="block-image"><img src="${imageUrl}" alt="${data.caption || ''}"${styleAttr} loading="lazy">${caption}</figure>`;
                        }
                        case 'quote':
                            return `<blockquote class="block-quote"><p>${data.text || ''}</p>${data.caption ? `<cite>${data.caption}</cite>` : ''}</blockquote>`;
                        case 'delimiter':
                            return `<div class="block-delimiter">***</div>`;
                        case 'youtubevideo':
                        case 'video': {
                            const url = data?.url || data?.embed || '';
                            if (!url) return '';
                            const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
                            const embedUrl = ytMatch ? `https://www.youtube.com/embed/${ytMatch[1]}` : url;
                            return `<div class="block-embed"><iframe data-privacy-src="${embedUrl}" frameborder="0" allowfullscreen></iframe></div>`;
                        }
                        default:
                            return '';
                    }
                } catch (err) {
                    return '';
                }
            }).join('');
        }
        return '';
    }

    generateEventImage(title) {
        // High-quality curated images from Unsplash or local fallbacks for different event types
        const imageLibrary = {
            'prayer': 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800&h=600&fit=crop&q=80',
            'worship': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=600&fit=crop&q=80',
            'conference': 'https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?w=800&h=600&fit=crop&q=80',
            'teaching': 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&h=600&fit=crop&q=80',
            'bible': 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=800&h=600&fit=crop&q=80',
            'youth': 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?w=800&h=600&fit=crop&q=80',
            'children': 'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=800&h=600&fit=crop&q=80',
            'family': 'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=800&h=600&fit=crop&q=80',
            'easter': 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=800&h=600&fit=crop&q=80',
            'christmas': 'https://images.unsplash.com/photo-1482517967863-00e15c9b44be?w=800&h=600&fit=crop&q=80',
            'concert': 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&h=600&fit=crop&q=80',
            'meeting': 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=800&h=600&fit=crop&q=80',
            'gathering': 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800&h=600&fit=crop&q=80',
            'community': 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=800&h=600&fit=crop&q=80',
            'bazaar': '/img/fb_fallback_bazaar.jpg',
            'default': 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?w=800&h=600&fit=crop&q=80'
        };

        if (!title) return imageLibrary.default;

        const titleLower = title.toLowerCase();

        // Map Norwegian keywords to image categories
        const keywordMap = {
            'bønn': 'prayer',
            'bønnemøte': 'prayer',
            'gudstjeneste': 'worship',
            'seminar': 'conference',
            'konferanse': 'conference',
            'undervisning': 'teaching',
            'bibel': 'bible',
            'bibelstudium': 'bible',
            'ung': 'youth',
            'ungdom': 'youth',
            'barn': 'children',
            'barnetreff': 'children',
            'familie': 'family',
            'påske': 'easter',
            'jul': 'christmas',
            'konsert': 'concert',
            'lovsang': 'worship',
            'tilbedelse': 'worship',
            'møte': 'meeting',
            'samling': 'gathering',
            'fellesskap': 'community',
            'basar': 'bazaar',
            'bazaar': 'bazaar',
            'sommerbasar': 'bazaar',
            'loppemarked': 'bazaar',
            'marked': 'bazaar',
            'test': 'meeting'
        };

        // Find matching keyword
        for (const [norwegianWord, category] of Object.entries(keywordMap)) {
            if (titleLower.includes(norwegianWord)) {
                return imageLibrary[category] || imageLibrary.default;
            }
        }

        return imageLibrary.default;
    }

    getFallbackEventImage(event) {
        const title = (event && (event.title || event.name || event.summary)) || '';
        const norm = (title + ' ' + (event?.description || '')).toLowerCase();
        if (/basar|bazaar|sommerbasar|loppemarked|marked|gave|butikk|kjøp|vipps/i.test(norm)) {
            return '/img/fb_fallback_bazaar.jpg';
        }
        if (/lovsang|worship|lovsynge|podcast|spotify|youtube|episode|sang|musikk|lytt/i.test(norm)) {
            return '/img/fb_fallback_worship.jpg';
        }
        if (/bibel|bible|tidslinje|leseplan|undervisning|studie|skrift|ordet/i.test(norm)) {
            return '/img/fb_fallback_bible.jpg';
        }
        if (/kirke|church|dallas|walls|shake|prophetic|samling|møte|fellesskap/i.test(norm)) {
            return '/img/fb_fallback_church.jpg';
        }
        if (/bønn|pray|gud|jesus|tro|faith/i.test(norm)) {
            return '/img/fb_fallback_prayer.jpg';
        }
        return '/img/placeholder-event.jpg';
    }

    _getEventImage(event) {
        if (!event) return this.generateEventImage('default');
        const img = event.dashboardImage || event.imageUrl || event.image || event.imageLink || this.generateEventImage(event.title);
        if (!img) return this.getFallbackEventImage(event);
        return this.optimizeDynamicImageUrl(img, { width: 800, quality: 80 });
    }

    _mergeEventWithFirestore(gEvent, firebaseItems) {
        if (!firebaseItems || !Array.isArray(firebaseItems)) return gEvent;

        const override = firebaseItems.find(fEvent =>
            (fEvent.gcalId && fEvent.gcalId === gEvent.id) ||
            (fEvent.title === gEvent.title && this.isSameDay(this.parseEventDate(fEvent.date), this.parseEventDate(gEvent.start)))
        );

        if (override) {
            // Determine if the description has been updated on GCal since the Firestore override
            const overrideHtml = override.content
                ? (typeof override.content === 'object' && override.content.blocks ? this.parseBlocks(override.content) : override.content)
                : (override.description || '');

            const cleanHtml = (html) => String(html || '').replace(/\s+/g, ' ').trim();
            
            // Trigger Vercel rebuild: timestamp-based merging
            let isDescDifferent = false;
            if (gEvent.updated && override.dashboardEditedAt) {
                const gcalUpdatedTime = new Date(gEvent.updated).getTime();
                const dashboardEditedTime = new Date(override.dashboardEditedAt).getTime();
                
                // Only override admin if GCal has been updated *after* the admin edit, and the text actually changed
                if (gcalUpdatedTime > dashboardEditedTime && !override.dashboardEdited) {
                    isDescDifferent = gEvent.description && cleanHtml(overrideHtml) !== cleanHtml(gEvent.description);
                }
            } else {
                // Fallback: If not edited via dashboard, let GCal override if different
                if (!override.dashboardEdited) {
                    isDescDifferent = gEvent.description && cleanHtml(overrideHtml) !== cleanHtml(gEvent.description);
                }
            }

            // Apply overrides while preserving GCal source identity where needed
            const merged = {
                ...gEvent,
                ...override,
                start: override.date || gEvent.start,
                end: override.date || gEvent.end,
                title: override.title || gEvent.title,
                imageUrl: override.dashboardImage || override.imageUrl || gEvent.imageUrl,
                sourceId: gEvent.sourceId || override.sourceId
            };

            if (isDescDifferent) {
                // GCal description has updated, prioritize it and remove the Firestore override content
                merged.description = gEvent.description;
                delete merged.content;
            } else {
                // Ensure description is a string (convert content blocks to HTML if needed)
                const adminDesc = override.content
                    ? (typeof override.content === 'object' && override.content.blocks ? this.parseBlocks(override.content) : override.content)
                    : (override.description || '');
                merged.description = adminDesc || gEvent.description || '';
            }

            return merged;
        }
        return gEvent;
    }


    isSameDay(d1, d2) {
        if (!d1 || !d2) return false;
        return d1.getFullYear() === d2.getFullYear() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getDate() === d2.getDate();
    }

    /**
     * Cleans legacy HTML content from Wix/Wordpress artifacts
     * @param {string} html 
     */
    cleanLegacyHtml(html) {
        if (!html || typeof html !== 'string') return html;
        
        let cleaned = html;

        // 1. Initial cleanup: Remove Wix-specific IDs and known junk tags
        cleaned = cleaned.replace(/\bid=["']comp-[^"']*["']/gi, '');
        cleaned = cleaned.replace(/<(object|embed|iframe)\b[^>]*\bsrc=["'][^"']*wix\.com[^"']*["'][^>]*>.*?<\/\1>/gi, '');

        // 2. DOM-based structural cleanup (Image Clusters/Galleries)
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(cleaned, 'text/html');
            const body = doc.body;

            // Remove containers that act as image clusters (Galleries)
            // If a container has 3+ images and minimal text, it's a legacy gallery artifact
            const containers = body.querySelectorAll('div, figure, section, span');
            containers.forEach(el => {
                const imgs = el.querySelectorAll('img');
                const textContent = el.textContent.trim();
                
                // If it contains many images and very little actual content, it's a gallery residue
                if (imgs.length >= 2 && textContent.length < 50) {
                    const hasWixImg = Array.from(imgs).some(img => (img.src || '').includes('wixstatic.com') || (img.src || '').includes('wixmp.com'));
                    if (hasWixImg || imgs.length >= 3) {
                        console.log('[Cleanup] Removing legacy image gallery artifact (HTML)');
                        el.remove();
                    }
                }
            });

            // Remove sequences of siblings that are just images or empty paragraphs (another gallery format)
            const children = Array.from(body.children);
            for (let i = 0; i < children.length; i++) {
                let cluster = [];
                let j = i;
                
                while (j < children.length) {
                    const child = children[j];
                    const isImg = child.tagName === 'IMG';
                    const isImgWrapper = (child.tagName === 'DIV' || child.tagName === 'P' || child.tagName === 'FIGURE') && 
                                        child.querySelectorAll('img').length > 0 && 
                                        child.textContent.trim().length < 20;
                    const isEmptyPara = (child.tagName === 'P' || child.tagName === 'DIV') && 
                                       child.textContent.trim().length === 0 && 
                                       child.querySelectorAll('img').length === 0;

                    if (isImg || isImgWrapper) {
                        cluster.push(child);
                    } else if (isEmptyPara && cluster.length > 0) {
                        // Keep track of empty paras inside/between images to remove them too
                        cluster.push(child);
                    } else {
                        break;
                    }
                    j++;
                }
                
                const imgCount = cluster.filter(c => c.tagName === 'IMG' || c.querySelectorAll('img').length > 0).length;
                if (imgCount >= 2) {
                    console.log(`[Cleanup] Removing HTML image sequence of size ${imgCount}`);
                    cluster.forEach(item => item.remove());
                    i = j - 1;
                }
            }

            cleaned = body.innerHTML;
        } catch (e) {
            console.warn('[Cleanup] DOM parsing failed:', e);
        }

        // 3. Text style cleanup (Existing logic)
        cleaned = cleaned.replace(/<(p|span|h1|h2|h3|h4|h5|h6|li)\b[^>]*\bstyle=["'][^"']*["']/gi, (match) => {
            const alignMatch = match.match(/text-align\s*:\s*([^;"]+)/i);
            const tagMatch = match.match(/^<[a-z0-9]+/i);
            if (alignMatch && tagMatch) {
                return `${tagMatch[0]} style="text-align: ${alignMatch[1]}"`;
            }
            return tagMatch[0];
        });

        // 4. Final Wix class removal
        cleaned = cleaned.replace(/\bclass=["']([^"']*\b)?wix-[^"']*["']/gi, '');

        return cleaned;
    }

    /**
     * Cleans EditorJS blocks from legacy Wix artifacts (e.g. image clusters)
     * @param {object} content EditorJS data object
     */
    cleanEditorBlocks(content) {
        if (!content || !Array.isArray(content.blocks)) return content;
        
        const blocks = content.blocks;
        const newBlocks = [];
        let i = 0;
        
        while (i < blocks.length) {
            const block = blocks[i];
            
            // 1. Detect Wix image clusters (including empty paragraphs between them)
            let cluster = [];
            let j = i;
            let imagesInCluster = 0;
            
            while (j < blocks.length) {
                const b = blocks[j];
                const isImage = b.type === 'image' || b.type === 'imageGallery';
                const isEmpty = (b.type === 'paragraph' && (!b.data.text || b.data.text.trim() === ''));
                
                if (isImage) {
                    cluster.push(j);
                    imagesInCluster++;
                } else if (isEmpty && imagesInCluster > 0) {
                    cluster.push(j);
                } else {
                    break;
                }
                j++;
            }
            
            // If cluster has 2+ Wix images OR 3+ any images, it's likely a Wix artifact
            let shouldPrune = false;
            if (imagesInCluster >= 3) shouldPrune = true;
            if (imagesInCluster >= 2) {
                // Check for wix domains in the URLs
                const hasWixDomain = cluster.some(idx => {
                    const b = blocks[idx];
                    if (b.type !== 'image') return false;
                    const url = b.data?.file?.url || b.data?.url || '';
                    return url.includes('wixstatic.com') || url.includes('wixmp.com');
                });
                if (hasWixDomain) shouldPrune = true;
            }
            
            if (shouldPrune) {
                console.log(`[Cleanup] Pruning EditorJS cluster: ${imagesInCluster} images across ${cluster.length} blocks`);
                i = j; // Skip the entire cluster
                continue;
            }
            
            // 2. Individual Wix image removal (optional, but let's keep it safe for now)
            // If it's a single Wix image that is NOT the only image in the post, 
            // we could remove it, but let's stick to clusters for now to avoid false positives.

            newBlocks.push(blocks[i]);
            i++;
        }
        
        return {
            ...content,
            blocks: newBlocks
        };
    }

    getValueByPath(obj, path) {
        return path.split('.').reduce((prev, curr) => {
            return prev ? prev[curr] : undefined;
        }, obj);
    }
}

// Initialize on load
function startContentManager() {
    if (!window.contentManager) {
        window.contentManager = new ContentManager();
        console.log('[ContentManager] Initialized.');
    }
}

// Execute immediately
startContentManager();
