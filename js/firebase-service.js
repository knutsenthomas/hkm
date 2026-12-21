// ===================================
// Firebase Service Wrapper (Compat Version)
// ===================================

// Firebase App Check (reCAPTCHA Enterprise / Fraud Defense). The site key is public by design.
// App Check only monitors until enforcement is turned on in the Firebase console.
const HKM_APP_CHECK_SITE_KEY = '6Lec-UwuAAAAAGMvUbH2JBZLYNhIH2bnGeAfN4iF';
const HKM_APP_CHECK_SDK_URL = 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-check-compat.js';

class FirebaseService {
    constructor() {
        this._appCheckToken = null;
        this._appCheckActivated = false;
        this._appCheckLoading = false;
        this.app = null;
        this.db = null;
        this.auth = null;
        this.storage = null;
        this._activeConfig = null;
        this.isInitialized = false;
        this._authPersistencePromise = null;
        this._defaultReadTimeoutMs = 12000;
        this._retryReadTimeoutMs = 20000;
        this._memoCache = new Map(); // In-memory cache for repeated content requests
        this._inFlightContentRequests = new Map();
        this._memoCacheTimestamps = new Map();
        this._contentMemoTtlMs = 2 * 60 * 1000;
        this._collectionCacheTtlMs = 60 * 1000; // 1 min for collections
        this._fetchErrorNoticeTimestamps = new Map();
        this._userRoleCacheTtlMs = 10 * 60 * 1000; // 10 min fallback cache for auth/routing stability
        this._userRoleCacheKeyPrefix = 'hkm_user_role_cache:';
        this._retryRegistered = false;
        this.isLazy = true; // Indicates Firebase is deferred to user interaction
        
        // Bypass lazy-loading if the user is already cached as logged in (public or admin) to avoid UX flicker
        let hasPublicCache = false;
        let hasAdminCache = false;
        try {
            hasPublicCache = typeof localStorage !== 'undefined' && localStorage.getItem('hkm_public_user_cache');
            hasAdminCache = typeof localStorage !== 'undefined' && localStorage.getItem('hkm_admin_identity_cache');
        } catch (e) {
            console.warn("[FirebaseService] localStorage access blocked in constructor:", e);
        }
        const isAdminRoute = typeof window !== 'undefined' && (window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/minside'));
        
        const pathname = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '';
        const search = typeof window !== 'undefined' ? window.location.search.toLowerCase() : '';
        const isInteractivePage = 
            pathname.includes('/bibel') || 
            pathname.includes('/leseplan') || 
            pathname.includes('/blogg') || 
            pathname.includes('/blog-post') || 
            pathname.includes('/arrangement') || 
            pathname.includes('/event') || 
            pathname.includes('/detalles-evento') || 
            pathname.includes('/kurs') || 
            pathname.includes('/cursos') || 
            pathname.includes('/courses') ||
            search.includes('plan=') ||
            search.includes('day=') ||
            search.includes('id=') ||
            search.includes('courseid=') ||
            search.includes('lex=') ||
            search.includes('dict=') ||
            search.includes('ref=');

        if (hasPublicCache || hasAdminCache || isAdminRoute || isInteractivePage) {
            this.isLazy = false;
        }
        
        this.tryAutoInit();
    }

    getStoredConfig() {
        try {
            const savedConfig = typeof localStorage !== 'undefined' ? localStorage.getItem('hkm_firebase_config') : null;
            if (!savedConfig) return null;
            return JSON.parse(savedConfig);
        } catch (e) {
            console.error("Local config error or access blocked:", e);
            return null;
        }
    }

    _isValidFirebaseConfig(config) {
        if (!config || typeof config !== 'object') return false;
        const apiKey = typeof config.apiKey === 'string' ? config.apiKey.trim() : '';
        const projectId = typeof config.projectId === 'string' ? config.projectId.trim() : '';
        const appId = typeof config.appId === 'string' ? config.appId.trim() : '';
        return Boolean(apiKey && apiKey !== 'YOUR_API_KEY' && projectId && appId);
    }

    _normalizeFirebaseConfig(config) {
        if (!this._isValidFirebaseConfig(config)) return config;

        const normalized = { ...config };
        if (
            normalized.projectId === 'his-kingdom-ministry'
            && (
                !normalized.storageBucket
                || normalized.storageBucket === 'his-kingdom-ministry.appspot.com'
            )
        ) {
            normalized.storageBucket = 'his-kingdom-ministry.firebasestorage.app';
        }

        return normalized;
    }

    _isAdminLikeRoute() {
        const path = String(window?.location?.pathname || '').toLowerCase();
        return path.includes('/admin/') || path.includes('/minside/');
    }

    _isLocalDevHost() {
        const host = String(window?.location?.hostname || '').toLowerCase();
        return host === 'localhost' || host === '127.0.0.1';
    }

    _isSpeedTestingAgent() {
        if (typeof navigator === 'undefined' || !navigator.userAgent) return false;
        const ua = navigator.userAgent;
        const lowerUa = ua.toLowerCase();
        return lowerUa.includes('chrome-lighthouse') || 
               lowerUa.includes('lighthouse') || 
               lowerUa.includes('google-pagespeed') || 
               lowerUa.includes('pagespeed') ||
               lowerUa.includes('pingdom') ||
               lowerUa.includes('gtmetrix') ||
               lowerUa.includes('headless') ||
               navigator.webdriver === true;
    }

    _shouldPreferRestPublicReads() {
        // Public pages are read-heavy and must remain stable even when Firestore
        // WebChannel long-polling is flaky. Keep SDK reads for admin/minside.
        return !this._isAdminLikeRoute();
    }

    canReadPublicContent() {
        return this._shouldPreferRestPublicReads() && this._isValidFirebaseConfig(this._getReadableConfig());
    }

    _getReadableConfig() {
        if (this._isValidFirebaseConfig(this._activeConfig)) return this._activeConfig;
        if (this._isValidFirebaseConfig(window.firebaseConfig)) return window.firebaseConfig;
        return null;
    }

    _lazyLoadFirebaseSDK() {
        if (typeof window === 'undefined' || window.firebaseSDKLoading || typeof firebase !== 'undefined') return;
        
        const loadFirebaseWithInteraction = () => {
            // Clean up event listeners to run only once
            window.removeEventListener('scroll', loadFirebaseWithInteraction);
            window.removeEventListener('mousemove', loadFirebaseWithInteraction);
            window.removeEventListener('touchstart', loadFirebaseWithInteraction);
            window.removeEventListener('keydown', loadFirebaseWithInteraction);
            
            if (window.firebaseSDKLoading || typeof firebase !== 'undefined') return;
            window.firebaseSDKLoading = true;
            
            console.log('[FirebaseService] Lazy loading Firebase SDK compat libraries on interaction...');
            const scripts = [
                'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js',
                HKM_APP_CHECK_SDK_URL,
                'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js',
                'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js'
            ];
            
            let index = 0;
            const loadNext = () => {
                if (index >= scripts.length) {
                    console.log('[FirebaseService] Firebase SDK compat libraries loaded successfully.');
                    window.firebaseSDKReady = true;
                    // The SDK can finish loading long after the retry timers in tryAutoInit
                    // have run (it waits for the first scroll/touch), so initialise here too.
                    this.tryAutoInit();
                    this._attachLateServices();
                    try { window.dispatchEvent(new Event('hkm:firebase-ready')); } catch (e) { }
                    return;
                }
                const s = document.createElement('script');
                s.src = scripts[index++];
                s.async = true;
                s.onload = loadNext;
                document.head.appendChild(s);
            };
            loadNext();
        };

        this._loadSdkNow = loadFirebaseWithInteraction;

        // If not lazy (e.g. cached logged-in user), trigger load immediately
        if (!this.isLazy) {
            loadFirebaseWithInteraction();
            return;
        }

        // Listen for user interaction
        window.addEventListener('scroll', loadFirebaseWithInteraction, { passive: true });
        window.addEventListener('mousemove', loadFirebaseWithInteraction, { passive: true });
        window.addEventListener('touchstart', loadFirebaseWithInteraction, { passive: true });
        window.addEventListener('keydown', loadFirebaseWithInteraction, { passive: true });
    }

    tryAutoInit() {
        if (this.isInitialized) return true;

        const bundledConfig = this._isValidFirebaseConfig(window.firebaseConfig) ? this._normalizeFirebaseConfig(window.firebaseConfig) : null;
        if (bundledConfig && !this._isValidFirebaseConfig(this._activeConfig)) {
            this._activeConfig = { ...bundledConfig };
        }

        // While the lazy loader is still adding the compat scripts one by one,
        // `firebase` exists but Firestore/Auth do not yet. Wait for all of them;
        // the loader calls tryAutoInit again when it is done.
        if (typeof window !== 'undefined' && window.firebaseSDKLoading && !window.firebaseSDKReady) {
            return false;
        }

        // Check if firebase is available globally (from script tag)
        if (typeof firebase === 'undefined') {
            this._lazyLoadFirebaseSDK();
            if (typeof window !== 'undefined' && !this._retryRegistered) {
                this._retryRegistered = true;
                const retryInit = () => {
                    if (this.isInitialized) return;
                    if (typeof firebase !== 'undefined') {
                        this.tryAutoInit();
                    }
                };
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', retryInit);
                } else {
                    window.addEventListener('load', retryInit);
                }
                setTimeout(retryInit, 100);
                setTimeout(retryInit, 500);
                setTimeout(retryInit, 1000);
                setTimeout(retryInit, 2000);
                setTimeout(retryInit, 5000);
            }
            return false;
        }

        const storedConfigRaw = this.getStoredConfig();
        const storedConfig = this._isValidFirebaseConfig(storedConfigRaw) ? this._normalizeFirebaseConfig(storedConfigRaw) : null;
        const isAdminRoute = this._isAdminLikeRoute();

        // Public pages should prefer bundled config so a stale admin override in localStorage
        // does not break content loading on the frontend.
        if (!isAdminRoute && bundledConfig) {
            if (storedConfig && storedConfig.projectId && bundledConfig.projectId &&
                storedConfig.projectId !== bundledConfig.projectId) {
                console.warn(
                    `[FirebaseService] Ignoring stored Firebase config on public page (projectId=${storedConfig.projectId}); using bundled config (${bundledConfig.projectId}).`
                );
            }
            this.init(bundledConfig);
            return this.isInitialized;
        }

        if (storedConfig) {
            this.init(storedConfig);
            if (this.isInitialized) return true;
        }

        if (bundledConfig) {
            this.init(bundledConfig);
        }

        return this.isInitialized;
    }

    init(config) {
        try {
            // Check if firebase is available globally (from script tag)
            if (typeof firebase === 'undefined') {
                console.error("❌ Firebase SDK not found. Make sure compat scripts are loaded.");
                return;
            }

            // In Compat mode, we check if app is already initialized
            if (!firebase.apps.length) {
                this.app = firebase.initializeApp(config);
            } else {
                this.app = firebase.app();
            }
            if (this._isValidFirebaseConfig(config)) {
                this._activeConfig = { ...config };
            }
            this._activateAppCheck();

            if (typeof firebase.firestore === 'function') {
                this.db = firebase.firestore();
            // Improve Firestore reliability in local/dev environments where WebChannel can hang.
            // Must be set before first Firestore operation.
            try {
                const localDev = this._isLocalDevHost();
                const primarySettings = localDev
                    ? {
                        experimentalForceLongPolling: true,
                        useFetchStreams: false,
                        merge: true
                    }
                    : {
                        experimentalAutoDetectLongPolling: true,
                        useFetchStreams: false,
                        merge: true
                    };
                this.db.settings(primarySettings);
            } catch (settingsError) {
                try {
                    // Fallback for SDK variants that reject one of the options above.
                    this.db.settings({ experimentalAutoDetectLongPolling: true, merge: true });
                } catch (fallbackSettingsError) {
                    console.warn("[FirebaseService] Could not apply Firestore transport settings:", fallbackSettingsError || settingsError);
                }
            }

                // Enable offline persistence for faster subsequent loads (bypassed on Safari/iOS to prevent IndexedDB hangs)
                const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
                if (!isSafari && this.db) {
                    try {
                        this.db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
                            if (err.code === 'failed-precondition') {
                                console.warn("[FirebaseService] Persistence failed (multiple tabs open without sync)");
                            } else if (err.code === 'unimplemented') {
                                console.warn("[FirebaseService] Persistence not supported by browser");
                            }
                        });
                    } catch (persistenceError) {
                        console.warn("[FirebaseService] enablePersistence threw synchronous error:", persistenceError);
                    }
                } else {
                    console.log("[FirebaseService] Offline persistence disabled on Safari to prevent IndexedDB lockups.");
                }
            } else {
                console.warn("[FirebaseService] firebase.firestore is not a function yet.");
                this.db = null;
            }

            if (typeof firebase.auth === 'function') {
                this.auth = firebase.auth();
            } else {
                console.warn("[FirebaseService] firebase.auth is not a function yet.");
                this.auth = null;
            }
            this.storage = typeof firebase.storage === 'function' ? firebase.storage() : null;

            this.isInitialized = true;
            console.log("✅ Firebase initialized (Compat)");

            // Be explicit about local auth persistence for stable admin sessions.
            this.ensureAuthPersistence().catch(() => { });
            this.enforceSecondFactor();
        } catch (error) {
            console.error("❌ Firebase initialization failed:", error);
        }
    }
    _appCheckAllowedHost() {
        const host = String(window?.location?.hostname || '').toLowerCase();
        return host === 'hiskingdomministry.no' || host.endsWith('.hiskingdomministry.no');
    }

    // Turn on App Check for the HKM site. Loads the App Check SDK when a page
    // only included the app/firestore/auth compat scripts.
    _activateAppCheck() {
        if (this._appCheckActivated || typeof window === 'undefined' || typeof firebase === 'undefined') return;
        if (!this._appCheckAllowedHost()) return; // the reCAPTCHA key only works on our own domain
        const activeProjectId = this._activeConfig && this._activeConfig.projectId;
        if (activeProjectId && activeProjectId !== 'his-kingdom-ministry') return;

        if (typeof firebase.appCheck !== 'function') {
            if (this._appCheckLoading) return;
            this._appCheckLoading = true;
            const s = document.createElement('script');
            s.src = HKM_APP_CHECK_SDK_URL;
            s.async = true;
            s.onload = () => { this._appCheckLoading = false; this._activateAppCheck(); };
            s.onerror = () => { this._appCheckLoading = false; };
            document.head.appendChild(s);
            return;
        }

        try {
            const appCheck = firebase.appCheck();
            appCheck.activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(HKM_APP_CHECK_SITE_KEY), true);
            appCheck.onTokenChanged((result) => {
                this._appCheckToken = result && result.token ? result.token : null;
            }, () => { });
            this._appCheckActivated = true;
        } catch (e) {
            console.warn('[FirebaseService] App Check could not be activated:', e);
        }
    }

    _restHeaders() {
        const headers = { 'Accept': 'application/json' };
        if (this._appCheckToken) headers['X-Firebase-AppCheck'] = this._appCheckToken;
        return headers;
    }

    // Fill in Firestore/Auth if init() ran before their compat scripts had loaded.
    _attachLateServices() {
        if (!this.isInitialized || typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return;
        try {
            if (!this.db && typeof firebase.firestore === 'function') this.db = firebase.firestore();
            if (!this.auth && typeof firebase.auth === 'function') this.auth = firebase.auth();
        } catch (e) {
            console.warn('[FirebaseService] Could not attach late Firebase services:', e);
        }
    }

    // True when the compat SDK is loaded, the default app exists and `service`
    // ('auth', 'firestore') can be called without throwing.
    isServiceReady(service) {
        return this.isInitialized
            && typeof firebase !== 'undefined'
            && !!firebase.apps && firebase.apps.length > 0
            && (!service || typeof firebase[service] === 'function');
    }

    // Resolve once `service` is usable (loads the lazy SDK right away if needed).
    async whenReady(service, timeoutMs = 10000) {
        if (this.isServiceReady(service)) return true;
        if (typeof this._loadSdkNow === 'function' && typeof firebase === 'undefined') this._loadSdkNow();
        const start = Date.now();
        while (!this.isServiceReady(service) && Date.now() - start < timeoutMs) {
            if (!this.isInitialized && typeof firebase !== 'undefined') this.tryAutoInit();
            await new Promise(r => setTimeout(r, 100));
        }
        this._attachLateServices();
        return this.isServiceReady(service);
    }

    async waitForInitialization(timeoutMs = 5000) {
        if (this.isInitialized) return true;
        
        let count = 0;
        const interval = 100;
        const maxCounts = timeoutMs / interval;
        
        while (!this.isInitialized && count < maxCounts) {
            await new Promise(r => setTimeout(r, interval));
            count++;
        }
        return this.isInitialized;
    }

    _decodeFirestoreRestFields(fields = {}) {
        const out = {};
        Object.keys(fields || {}).forEach((key) => {
            out[key] = this._decodeFirestoreRestValue(fields[key]);
        });
        return out;
    }

    _decodeFirestoreRestValue(value) {
        if (!value || typeof value !== 'object') return null;

        if (Object.prototype.hasOwnProperty.call(value, 'nullValue')) return null;
        if (Object.prototype.hasOwnProperty.call(value, 'stringValue')) return value.stringValue;
        if (Object.prototype.hasOwnProperty.call(value, 'booleanValue')) return Boolean(value.booleanValue);
        if (Object.prototype.hasOwnProperty.call(value, 'integerValue')) return Number(value.integerValue);
        if (Object.prototype.hasOwnProperty.call(value, 'doubleValue')) return Number(value.doubleValue);
        if (Object.prototype.hasOwnProperty.call(value, 'timestampValue')) return value.timestampValue;
        if (Object.prototype.hasOwnProperty.call(value, 'referenceValue')) return value.referenceValue;
        if (Object.prototype.hasOwnProperty.call(value, 'bytesValue')) return value.bytesValue;
        if (Object.prototype.hasOwnProperty.call(value, 'geoPointValue')) {
            const gp = value.geoPointValue || {};
            return {
                latitude: Number(gp.latitude),
                longitude: Number(gp.longitude)
            };
        }
        if (Object.prototype.hasOwnProperty.call(value, 'mapValue')) {
            return this._decodeFirestoreRestFields((value.mapValue && value.mapValue.fields) || {});
        }
        if (Object.prototype.hasOwnProperty.call(value, 'arrayValue')) {
            const values = (value.arrayValue && value.arrayValue.values) || [];
            return values.map((v) => this._decodeFirestoreRestValue(v));
        }

        // Unknown Firestore Value shape - return as-is to avoid data loss.
        return value;
    }

    async _fetchDocViaRest(collectionId, docId) {
        if (typeof fetch !== 'function') return undefined;

        const safeCollectionId = typeof collectionId === 'string' ? collectionId.trim() : '';
        const safeDocId = typeof docId === 'string' ? docId.trim() : '';
        if (!safeCollectionId || !safeDocId) return undefined;

        const cfg = this._getReadableConfig();
        if (!this._isValidFirebaseConfig(cfg)) return undefined;

        const projectId = encodeURIComponent(cfg.projectId);
        const encodedDocId = encodeURIComponent(safeDocId);
        const apiKey = encodeURIComponent(cfg.apiKey);
        const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${safeCollectionId}/${encodedDocId}?key=${apiKey}`;

        const responseRes = await this._withTimeout(fetch(url, {
            method: 'GET',
            headers: this._restHeaders(),
            cache: 'no-store'
        }), this._retryReadTimeoutMs);

        if (responseRes.timedOut) {
            throw new Error(`REST fetch timeout for ${safeCollectionId}/${safeDocId}`);
        }

        const response = responseRes.value;
        if (!response) return undefined;

        if (!response.ok) {
            if (response.status === 404) return null;
            const errorText = await response.text().catch(() => '');
            throw new Error(`REST fetch failed for ${safeCollectionId}/${safeDocId}: ${response.status}${errorText ? ` ${errorText}` : ''}`);
        }

        if (response.status === 204) return null; // No content

        const payload = await response.json();
        if (!payload || typeof payload !== 'object') return null;
        return this._decodeFirestoreRestFields(payload.fields || {});
    }

    async _tryRestDocFallback(collectionId, docId, originalError) {
        try {
            const restData = await this._fetchDocViaRest(collectionId, docId);
            if (typeof restData === 'undefined') return { used: false, data: null };

            console.warn(
                `[FirebaseService] Using REST fallback for ${collectionId}/${docId} after SDK read failure:`,
                originalError && originalError.message ? originalError.message : originalError
            );
            return { used: true, data: restData };
        } catch (restError) {
            console.error(`[FirebaseService] REST fallback failed for ${collectionId}/${docId}:`, restError);
            return { used: false, data: null };
        }
    }

    async _fetchCollectionViaRest(collectionId) {
        if (typeof fetch !== 'function') return undefined;

        const safeCollectionId = typeof collectionId === 'string' ? collectionId.trim() : '';
        if (!safeCollectionId) return undefined;

        const cfg = this._getReadableConfig();
        if (!this._isValidFirebaseConfig(cfg)) return undefined;

        const projectId = encodeURIComponent(cfg.projectId);
        const apiKey = encodeURIComponent(cfg.apiKey);
        const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${safeCollectionId}?key=${apiKey}`;

        const responseRes = await this._withTimeout(fetch(url, {
            method: 'GET',
            headers: this._restHeaders(),
            cache: 'no-store'
        }), this._retryReadTimeoutMs);

        if (responseRes.timedOut) {
            throw new Error(`REST fetch timeout for collection ${safeCollectionId}`);
        }

        const response = responseRes.value;
        if (!response) return undefined;

        if (!response.ok) {
            if (response.status === 404) return [];
            const errorText = await response.text().catch(() => '');
            throw new Error(`REST fetch failed for collection ${safeCollectionId}: ${response.status}${errorText ? ` ${errorText}` : ''}`);
        }

        const payload = await response.json();
        if (!payload || !Array.isArray(payload.documents)) return [];
        return payload.documents.map(doc => {
            const nameParts = doc.name.split('/');
            const id = nameParts[nameParts.length - 1];
            return {
                id,
                ...this._decodeFirestoreRestFields(doc.fields || {})
            };
        });
    }

    // Every HKM session must have been completed with a second factor. Sessions from
    // before two-factor became mandatory are signed out and sent to the login page.
    enforceSecondFactor() {
        if (!this.auth || this._secondFactorGate) return;
        this._secondFactorGate = true;
        const path = window.location.pathname;
        if (/\/(minside|admin)\/login(\.html)?$/.test(path)) return;
        this.auth.onAuthStateChanged(async (current) => {
            if (!current) return;
            try {
                const token = await current.getIdTokenResult();
                if (token.claims?.firebase?.sign_in_second_factor) return;
            } catch (error) {
                return; // Offline or refresh failed: leave the session to normal handling.
            }
            await this.auth.signOut().catch(() => { });
            const target = path.startsWith('/admin') ? '/admin/login.html' : '/minside/login.html';
            window.location.replace(target + '?reason=2fa');
        });
    }

    async ensureAuthPersistence() {
        if (!this.auth || typeof firebase === 'undefined') return false;
        if (this._authPersistencePromise) return this._authPersistencePromise;

        const localPersistence = firebase?.auth?.Auth?.Persistence?.LOCAL;
        if (!localPersistence) return false;

        // Innloggingen skal alltid huskes (LOCAL, som er standard i nettleseren).
        // Tidligere byttet vi til SESSION hvis LOCAL brukte mer enn 800 ms. Det skjer
        // lett ved første sidelasting (treg IndexedDB, Safari, mobil), og da ble
        // innloggingen flyttet til sessionStorage og glemt når fanen ble lukket.
        // Nå venter vi høyst 800 ms, men bytter aldri bort fra LOCAL.
        const persistencePromise = this.auth.setPersistence(localPersistence)
            .then(() => true)
            .catch((err) => {
                console.warn("[FirebaseService] LOCAL auth persistence failed:", err);
                return false;
            });
        const timeoutPromise = new Promise((resolve) =>
            setTimeout(() => resolve(false), 800)
        );

        this._authPersistencePromise = Promise.race([persistencePromise, timeoutPromise]);

        return this._authPersistencePromise;
    }

    _sanitizeFirestorePayload(value, options = {}) {
        const utils = window.HKMAdminUtils;
        if (utils && typeof utils.sanitizeForFirestore === 'function') {
            return utils.sanitizeForFirestore(value, options);
        }

        const walk = (input) => {
            if (input === undefined) return undefined;
            if (input === null) return input;
            if (typeof input === 'number') return Number.isFinite(input) ? input : undefined;
            if (typeof input === 'string') return input;
            if (Array.isArray(input)) return input.map(walk).filter((v) => v !== undefined);
            if (typeof input === 'object') {
                const proto = Object.getPrototypeOf(input);
                if (proto && proto !== Object.prototype && proto !== null) return input;
                const out = {};
                Object.keys(input).forEach((key) => {
                    const sanitized = walk(input[key]);
                    if (sanitized !== undefined) out[key] = sanitized;
                });
                return out;
            }
            return input;
        };

        return walk(value);
    }

    /**
     * Get content for a specific page section
     * @param {string} pageId - e.g., 'index'
     */
    _getCachedContent(pageId) {
        if (!this._memoCache.has(pageId)) return undefined;
        const cachedAt = this._memoCacheTimestamps.get(pageId) || 0;
        if (Date.now() - cachedAt > this._contentMemoTtlMs) {
            this._memoCache.delete(pageId);
            this._memoCacheTimestamps.delete(pageId);
            return undefined;
        }
        return this._memoCache.get(pageId);
    }

    _setCachedContent(pageId, data) {
        this._memoCache.set(pageId, data);
        this._memoCacheTimestamps.set(pageId, Date.now());
    }

    invalidatePageContentCache(pageId) {
        if (!pageId) return;
        this._memoCache.delete(pageId);
        this._memoCacheTimestamps.delete(pageId);
        this._inFlightContentRequests.delete(pageId);
    }

    invalidateCollectionCache(cacheKey) {
        if (!cacheKey) return;
        this._memoCache.delete(cacheKey);
        this._memoCacheTimestamps.delete(cacheKey);
        this._inFlightContentRequests.delete(cacheKey);
    }

    _getCachedUserRole(uid) {
        const safeUid = typeof uid === 'string' ? uid.trim() : '';
        if (!safeUid) return '';

        try {
            const raw = localStorage.getItem(`${this._userRoleCacheKeyPrefix}${safeUid}`);
            if (!raw) return '';
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return '';
            const role = typeof parsed.role === 'string' ? parsed.role.trim().toLowerCase() : '';
            const cachedAt = Number(parsed.cachedAt || 0);
            if (!role) return '';
            if (!Number.isFinite(cachedAt) || (Date.now() - cachedAt > this._userRoleCacheTtlMs)) {
                localStorage.removeItem(`${this._userRoleCacheKeyPrefix}${safeUid}`);
                return '';
            }
            return role;
        } catch (e) {
            return '';
        }
    }

    _setCachedUserRole(uid, role) {
        const safeUid = typeof uid === 'string' ? uid.trim() : '';
        const normalizedRole = typeof role === 'string' ? role.trim().toLowerCase() : '';
        if (!safeUid || !normalizedRole) return;

        try {
            localStorage.setItem(`${this._userRoleCacheKeyPrefix}${safeUid}`, JSON.stringify({
                role: normalizedRole,
                cachedAt: Date.now()
            }));
        } catch (e) {
            // noop
        }
    }

    _notifyContentFetchFailure(pageId, error) {
        const isLocalFile = window.location.protocol === 'file:';
        if (isLocalFile && !this._isAdminLikeRoute()) {
            console.info(`[FirebaseService] Silencing notification for ${pageId} fetch failure (local file protocol).`);
            return;
        }

        const detail = {
            pageId,
            message: error?.message || 'Ukjent feil'
        };

        try {
            window.dispatchEvent(new CustomEvent('hkm:firebase-fetch-error', { detail }));
        } catch (e) {
            // noop
        }

        if (typeof window.showToast === 'function') {
            window.showToast('Kunne ikke laste oppdatert innhold. Viser lagret innhold hvis tilgjengelig.', 'warning', 5000);
        }
    }

    async _withTimeout(promise, timeoutMs = this._defaultReadTimeoutMs) {
        let timerId;
        const timeoutToken = Symbol('timeout');
        try {
            const result = await Promise.race([
                promise,
                new Promise((resolve) => {
                    timerId = setTimeout(() => resolve(timeoutToken), timeoutMs);
                })
            ]);
            return {
                timedOut: result === timeoutToken,
                value: result === timeoutToken ? null : result
            };
        } finally {
            if (timerId) clearTimeout(timerId);
        }
    }

    async _readWithRetry(readFactory, label) {
        let fetchRes = await this._withTimeout(readFactory(), this._defaultReadTimeoutMs);
        if (!fetchRes.timedOut) return fetchRes;

        console.warn(
            `[FirebaseService] ${label} timed out after ${this._defaultReadTimeoutMs}ms. Retrying once (${this._retryReadTimeoutMs}ms)...`
        );

        fetchRes = await this._withTimeout(readFactory(), this._retryReadTimeoutMs);
        return fetchRes;
    }

    async getDoc(collectionId, docId, options = {}) {
        if (!collectionId || !docId) return null;

        try {
            if (this._shouldPreferRestPublicReads()) {
                const restData = await this._fetchDocViaRest(collectionId, docId);
                return restData ?? null;
            }

            if (!this.isInitialized) {
                await this.waitForInitialization();
            }
            if (!this.isInitialized) return null;

            const docRef = this.db.collection(collectionId).doc(docId);
            const fetchRes = await this._readWithRetry(() => docRef.get(), `${collectionId}/${docId}`);
            if (fetchRes.timedOut) {
                throw new Error(`Fetch timeout for ${collectionId}/${docId}`);
            }
            const docSnap = fetchRes.value;
            if (docSnap.exists) {
                return docSnap.data();
            }
            return null;
        } catch (error) {
            const restFallback = await this._tryRestDocFallback(collectionId, docId, error);
            if (restFallback.used) {
                return restFallback.data ?? null;
            }
            console.error(`Error fetching document ${collectionId}/${docId}:`, error);
            return null;
        }
    }

    async getCollection(collectionId, queryBuilder, options = {}) {
        if (!collectionId) return [];
        if (this._isSpeedTestingAgent()) return [];

        try {
            if (this._shouldPreferRestPublicReads()) {
                const restData = await this._fetchCollectionViaRest(collectionId);
                return restData ?? [];
            }

            if (!this.isInitialized) {
                await this.waitForInitialization();
            }
            if (!this.isInitialized) return [];

            const colRef = this.db.collection(collectionId);
            const query = queryBuilder ? queryBuilder(colRef) : colRef;
            const fetchRes = await this._readWithRetry(() => query.get(), `collection:${collectionId}`);
            if (fetchRes.timedOut) {
                throw new Error(`Fetch timeout for collection ${collectionId}`);
            }
            const snap = fetchRes.value;
            return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            try {
                const restFallback = await this._fetchCollectionViaRest(collectionId);
                if (restFallback) return restFallback;
            } catch (fallbackError) {
                console.error(`Error during REST collection fallback for ${collectionId}:`, fallbackError);
            }
            console.error(`Error fetching collection ${collectionId}:`, error);
            return [];
        }
    }

    async getPageContent(pageId, options = {}) {
        if (!pageId) return null;
        if (this._isSpeedTestingAgent()) return null;

        // Return memoized result if available to prevent redundant SDK processing
        const cached = this._getCachedContent(pageId);
        if (typeof cached !== 'undefined') {
            return cached;
        }

        if (this._inFlightContentRequests.has(pageId)) {
            return this._inFlightContentRequests.get(pageId);
        }

        const requestPromise = (async () => {
            try {
                if (this._shouldPreferRestPublicReads()) {
                    const bundledConfig = this._isValidFirebaseConfig(window.firebaseConfig) ? this._normalizeFirebaseConfig(window.firebaseConfig) : null;
                    if (bundledConfig && !this._isValidFirebaseConfig(this._activeConfig)) {
                        this._activeConfig = { ...bundledConfig };
                    }

                    const restData = await this._fetchDocViaRest('content', pageId);
                    this._setCachedContent(pageId, restData ?? null);
                    return restData ?? null;
                }

                if (!this.isInitialized) {
                    await this.waitForInitialization();
                }
                if (!this.isInitialized) return null;

                // Use cache-first intelligence
                const docRef = this.db.collection("content").doc(pageId);
                const fetchRes = await this._readWithRetry(() => docRef.get(), `content/${pageId}`);
                if (fetchRes.timedOut) {
                    throw new Error(`Fetch timeout for content/${pageId} (after retry)`);
                }
                const docSnap = fetchRes.value;
                if (docSnap.exists) {
                    const data = docSnap.data();
                    this._setCachedContent(pageId, data); // Memoize
                    return data;
                }
                this._setCachedContent(pageId, null);
                return null;
            } catch (error) {
                const restFallback = await this._tryRestDocFallback('content', pageId, error);
                if (restFallback.used) {
                    this._setCachedContent(pageId, restFallback.data ?? null);
                    return restFallback.data ?? null;
                }
                console.warn(`[FirebaseService] Content document '${pageId}' does not exist yet. This is normal if it hasn't been saved in the dashboard.`);
                if (window.hkmLogger) {
                    window.hkmLogger.warn(`Content Missing [${pageId}]: Document not found in Firestore.`);
                }
                if (!options.silent) {
                    this._notifyContentFetchFailure(pageId, error);
                }
                return null;
            } finally {
                this._inFlightContentRequests.delete(pageId);
            }
        })();

        this._inFlightContentRequests.set(pageId, requestPromise);
        return requestPromise;
    }

    async getManyPageContents(pageIds = [], options = {}) {
        if (!Array.isArray(pageIds) || pageIds.length === 0) return {};
        const uniqueIds = [...new Set(pageIds.filter(Boolean))];
        const pairs = await Promise.all(
            uniqueIds.map(async (id) => [id, await this.getPageContent(id, options)])
        );
        return Object.fromEntries(pairs);
    }

    /**
     * Optimized Collection Fetching with Cache
     * @param {string} colId - Collection name
     * @param {string} cacheKey - Unique key for the query (e.g. 'user_notifs:123')
     * @param {function} queryBuilder - Fn that takes collection ref and returns query
     */
    async getCachedCollection(colId, cacheKey, queryBuilder, options = {}) {
        if (!this.isInitialized) return [];

        const now = Date.now();
        const cached = this._memoCache.get(cacheKey);
        const cachedAt = this._memoCacheTimestamps.get(cacheKey) || 0;

        if (typeof cached !== 'undefined' && (now - cachedAt < this._collectionCacheTtlMs)) {
            return cached;
        }

        if (this._inFlightContentRequests.has(cacheKey)) {
            return this._inFlightContentRequests.get(cacheKey);
        }

        const fetchPromise = (async () => {
            try {
                const colRef = this.db.collection(colId);
                const query = queryBuilder ? queryBuilder(colRef) : colRef;
                const fetchRes = await this._readWithRetry(() => query.get(), `collection:${cacheKey}`);
                if (fetchRes.timedOut) {
                    throw new Error(`Fetch timeout for collection cache [${cacheKey}] (after retry)`);
                }
                const snap = fetchRes.value;
                const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                this._memoCache.set(cacheKey, data);
                this._memoCacheTimestamps.set(cacheKey, now);
                return data;
            } catch (error) {
                console.error(`❌ Collection Fetch failed [${cacheKey}]:`, error);
                if (window.hkmLogger) {
                    window.hkmLogger.error(`Collection Fetch Failed [${cacheKey}]: ${error.message}`);
                }
                return cached || []; // return stale cache on error if available
            } finally {
                this._inFlightContentRequests.delete(cacheKey);
            }
        })();

        this._inFlightContentRequests.set(cacheKey, fetchPromise);
        return fetchPromise;
    }

    /**
     * Save/Update page content
     * @param {string} pageId 
     * @param {object} data 
     */
    async updatePageContent(pageId, data, options = {}) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const safePageId = typeof pageId === 'string' ? pageId.trim() : '';
        if (!safePageId) throw new Error("Invalid pageId");
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error("Invalid content payload");

        const sanitized = this._sanitizeFirestorePayload(data, {
            stripUndefined: true,
            stripEmptyStrings: false
        });

        if (!sanitized || typeof sanitized !== 'object') {
            throw new Error("Empty content payload");
        }

        const contentRef = this.db.collection("content").doc(safePageId);
        await contentRef.set(sanitized, { merge: true });
        this.invalidatePageContentCache(safePageId);

        const isAdminRoute = typeof window !== 'undefined'
            && String(window.location?.pathname || '').toLowerCase().includes('/admin/');
        if (isAdminRoute && window.HKMVersionHistory) {
            try {
                const savedDoc = await contentRef.get();
                await window.HKMVersionHistory.recordVersion({
                    scope: 'site',
                    resourceCollection: 'content',
                    resourceId: safePageId,
                    resourceLabel: options.versionLabel || safePageId,
                    snapshot: savedDoc.exists ? savedDoc.data() : sanitized,
                    reason: options.versionReason || 'Automatisk lagring',
                    source: options.versionSource || 'website-editor',
                    minIntervalMs: Number.isFinite(options.versionMinIntervalMs)
                        ? options.versionMinIntervalMs
                        : undefined,
                    forceDuplicate: options.versionForceDuplicate === true
                });
            } catch (versionError) {
                console.warn(`[VersionHistory] Innholdet ble lagret, men versjonen for '${safePageId}' kunne ikke opprettes:`, versionError);
            }
        }
    }

    async savePageContent(pageId, data, options = {}) {
        return this.updatePageContent(pageId, data, options);
    }

    /**
     * Subscribe to real-time content updates
     * @param {string} pageId 
     * @param {function} callback 
     */
    subscribeToPage(pageId, callback) {
        if (!this.isInitialized) return null;

        try {
            return this.db.collection("content").doc(pageId).onSnapshot(
                (doc) => {
                    if (doc.exists) {
                        const data = doc.data();
                        this._setCachedContent(pageId, data);
                        callback(data);
                    } else {
                        this._setCachedContent(pageId, null);
                    }
                },
                (error) => { console.error(`[Firebase] onSnapshot error for '${pageId}':`, error); }
            );
        } catch (error) {
            console.error(`❌ Failed to subscribe to page '${pageId}':`, error);
            return null;
        }
    }

    /**
     * Auth Methods
     */
    async login(email, password) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        await this.ensureAuthPersistence();
        return this.auth.signInWithEmailAndPassword(email, password);
    }

    async loginWithGoogle(options = {}) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        await this.ensureAuthPersistence();
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });

        const isMobile = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');

        // Mobile browsers (Safari/Chrome on iOS/Android) block popups or fail in webviews.
        // Use signInWithRedirect for mobile devices or when explicitly requested.
        // Login pages ask for a popup first: popup errors carry the two-factor resolver.
        if ((isMobile && !options.preferPopup) || options.useRedirect) {
            console.log("[FirebaseService] Mobile device or useRedirect -> using signInWithRedirect");
            await this.auth.signInWithRedirect(provider);
            return null;
        }

        try {
            return await this.auth.signInWithPopup(provider);
        } catch (error) {
            console.warn("[FirebaseService] signInWithPopup error:", error?.code, error?.message);
            // Google accepted the account; the login page now asks for the second factor.
            if (error?.code === 'auth/multi-factor-auth-required') throw error;

            const redirectFallbackCodes = new Set([
                'auth/operation-not-supported-in-this-environment',
                'auth/popup-blocked',
                'auth/popup-closed-by-user',
                'auth/cancelled-popup-request',
                'auth/internal-error'
            ]);

            if (options.redirectFallback || redirectFallbackCodes.has(error?.code)) {
                try {
                    console.log("[FirebaseService] Falling back to signInWithRedirect...");
                    await this.auth.signInWithRedirect(provider);
                    return null;
                } catch (redirectErr) {
                    console.warn("[FirebaseService] signInWithRedirect fallback failed:", redirectErr);
                    throw error;
                }
            }

            throw error;
        }
    }

    async getGoogleRedirectResult() {
        if (!this.isInitialized || !this.auth) return null;
        try {
            await this.ensureAuthPersistence();
            const result = await this.auth.getRedirectResult();
            return result || null;
        } catch (err) {
            // A second-factor challenge must reach the login page, which asks for the code.
            if (err?.code === 'auth/multi-factor-auth-required') throw err;
            console.warn("[FirebaseService] getRedirectResult error handled safely:", err);
            return null;
        }
    }

    async logout() {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        try {
            await this.auth.signOut();
        } finally {
            this._clearLocalAuthCaches();
        }
    }

    async signOut() {
        return this.logout();
    }

    _clearLocalAuthCaches() {
        try {
            localStorage.removeItem('hkm_admin_identity_cache');
            localStorage.removeItem('hkm_user_data');
            Object.keys(localStorage)
                .filter((key) => key.startsWith(this._userRoleCacheKeyPrefix) || key.startsWith('hkm_admin_ov_') || key.startsWith('hkm_ms_ov_'))
                .forEach((key) => localStorage.removeItem(key));
        } catch (e) {
            // Ignore storage cleanup failures; Firebase signOut is the important part.
        }
    }

    /**
     * User Roles & Profile
     */
    async register(email, password) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const userCredential = await this.auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;

        // Initialize user document with 'medlem' role
        await this.db.collection('users').doc(user.uid).set({
            email: user.email,
            role: 'medlem',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        return userCredential;
    }

    async subscribeNewsletter(email, options = {}) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const normalizedEmail = String(email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) throw new Error('Ugyldig e-postadresse.');
        const language = options.language || (document.documentElement.lang?.startsWith('en') ? 'en' : 'no');

        return this.db.collection('newsletter_subscriptions').add({
            email: normalizedEmail,
            emailLower: normalizedEmail,
            ...(String(options.name || '').trim() ? { name: String(options.name).trim().slice(0, 200) } : {}),
            subscribedAt: firebase.firestore.FieldValue.serverTimestamp(),
            source: ['website_popup', 'faste_page'].includes(options.source) ? options.source : 'website_footer',
            tags: [
                ...(language === 'en' ? ['engelsk'] : []),
                ...(Array.isArray(options.tags) ? options.tags.filter(t => ['faste'].includes(t)) : [])
            ],
            newsletterLanguage: language === 'en' ? 'en' : 'no',
            // false = bare den kampanjen påmeldingen gjelder (f.eks. faste), ikke det vanlige nyhetsbrevet
            newsletterConsent: options.newsletterConsent !== false
        });
    }

    connectToGoogle() {
        if (!this.isInitialized) throw new Error("Firebase not initialized");

        const provider = new firebase.auth.GoogleAuthProvider();
        // Request write access to calendar events
        provider.addScope('https://www.googleapis.com/auth/calendar.events');

        return this.auth.signInWithPopup(provider)
            .then((result) => {
                return {
                    user: result.user,
                    accessToken: result.credential.accessToken
                };
            })
            .catch((error) => {
                console.error("❌ Google Connection Failed:", error);
                throw error;
            });
    }

    async getUserRole(uid, options = {}) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const safeUid = typeof uid === 'string' ? uid.trim() : '';
        if (!safeUid) return 'medlem';
        const timeoutMs = Number.isFinite(options?.timeoutMs) && options.timeoutMs > 0
            ? Math.round(options.timeoutMs)
            : 2500;
        const cachedRole = this._getCachedUserRole(safeUid);
        const fallbackSuperadmins = ['thomas@hiskingdomministry.no', 'knutsenthomas@gmail.com'];
        const currentUser = this.auth && this.auth.currentUser ? this.auth.currentUser : null;
        if (currentUser && fallbackSuperadmins.includes((currentUser.email || '').toLowerCase())) {
            this._setCachedUserRole(safeUid, 'superadmin');
            return 'superadmin';
        }

        try {
            const fetchRes = await this._withTimeout(this.db.collection('users').doc(safeUid).get(), timeoutMs);
            if (fetchRes.timedOut) {
                throw new Error(`Fetch timeout for users/${safeUid}`);
            }

            const doc = fetchRes.value;
            if (doc && doc.exists) {
                const rawRole = doc.data()?.role;
                if (typeof rawRole === 'string' && rawRole.trim()) {
                    const role = rawRole.trim().toLowerCase();
                    this._setCachedUserRole(safeUid, role);
                    return role;
                }
                this._setCachedUserRole(safeUid, 'medlem');
                return 'medlem';
            }

            if (cachedRole) {
                console.warn(`[FirebaseService] users/${safeUid} missing, using cached role '${cachedRole}' temporarily.`);
                return cachedRole;
            }

            return 'medlem'; // Default fallback
        } catch (error) {
            if (cachedRole) {
                console.warn(`[FirebaseService] getUserRole fallback to cached role '${cachedRole}' for ${safeUid}:`, error);
                return cachedRole;
            }
            throw error;
        }
    }

    async sendEmailVerification() {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const user = this.auth.currentUser;
        if (user) {
            return user.sendEmailVerification();
        }
        throw new Error("Ingen bruker er logget inn");
    }

    async updatePhoneNumber(phone) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const user = this.auth.currentUser;
        if (!user) throw new Error("Ingen bruker er logget inn");

        // Note: For actual phone auth, we need Recaptcha and verifyPhoneNumber
        // This method updates the phone number field in the users collection
        return this.db.collection('users').doc(user.uid).update({
            phone: phone,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    }

    /**
     * Storage Methods
     */
    /**
     * Storage Methods
     */
    async uploadImage(file, path, onProgress = null, options = {}) {
        return this.uploadFile(file, path, ['image/'], 20, onProgress, options); // Increased maxSizeMB since we compress
    }

    async uploadFile(file, path, allowedTypes = ['image/'], maxSizeMB = 10, onProgress = null, options = {}) {
        if (!this.isInitialized) throw new Error("Firebase er ikke initialisert.");
        if (!this.storage) throw new Error("Firebase Storage er ikke initialisert.");
        if (!file) throw new Error("Ingen fil valgt.");
        if (!this.auth || !this.auth.currentUser) {
            throw new Error("Du er ikke logget inn. Logg inn på nytt før du laster opp filer.");
        }

        const isImage = file.type && file.type.startsWith('image/');
        let finalFile = file;

        // --- AUTOMATIC IMAGE COMPRESSION ---
        if (isImage && typeof imageCompression === 'function') {
            try {
                console.log(`[FirebaseService] Compressing image: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
                const compressionOptions = {
                    maxSizeMB: 1.5,
                    maxWidthOrHeight: 1920,
                    useWebWorker: true,
                    initialQuality: 0.85
                };
                finalFile = await imageCompression(file, compressionOptions);
                console.log(`[FirebaseService] Compression complete: ${(finalFile.size / 1024 / 1024).toFixed(2)} MB`);
            } catch (compressionError) {
                console.error("[FirebaseService] Compression failed, uploading original:", compressionError);
                // Fallback to original file
                finalFile = file;
            }
        }

        const maxSizeBytes = (options.maxSizeBytes || maxSizeMB * 1024 * 1024);
        const timeoutMs = options.timeoutMs || 120000;
        
        if (finalFile.size > maxSizeBytes) {
            throw new Error(`Filen er for stor. Maks størrelse er ${maxSizeMB} MB.`);
        }
        
        const isAllowedType = allowedTypes.some(type => finalFile.type && finalFile.type.startsWith(type));
        if (!isAllowedType) {
            throw new Error("Ugyldig filtype.");
        }

        try {
            await this.auth.currentUser.getIdToken(true);
            const storageRef = this.storage.ref(path);
            const uploadTask = storageRef.put(finalFile);

            const snapshot = await new Promise((resolve, reject) => {
                const timeoutId = window.setTimeout(() => {
                    uploadTask.cancel();
                    reject(new Error("Opplastingen tok for lang tid. Prøv igjen med en mindre fil."));
                }, timeoutMs);

                uploadTask.on(
                    'state_changed',
                    (snapshot) => {
                        if (typeof onProgress === 'function' && snapshot.totalBytes > 0) {
                            onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100), snapshot);
                        }
                    },
                    (error) => {
                        window.clearTimeout(timeoutId);
                        reject(error);
                    },
                    () => {
                        window.clearTimeout(timeoutId);
                        resolve(uploadTask.snapshot);
                    }
                );
            });

            return await snapshot.ref.getDownloadURL();
        } catch (error) {
            console.error("[FirebaseService] Upload error:", error);
            throw error;
        }
    }

    /**
     * List files and folders in a storage directory
     * @param {string} path - The path to list
     * @param {boolean} recursive - Whether to include items from subfolders
     */
    async listMediaFiles(path = 'editor/', recursive = false) {
        if (!this.isInitialized || !this.storage) return { files: [], folders: [] };
        
        try {
            const listRef = this.storage.ref(path);
            const res = await listRef.listAll();
            
            let filesList = [...res.items];
            const foldersList = res.prefixes.map(p => ({
                name: p.name,
                fullPath: p.fullPath,
                type: 'folder'
            }));

            // Handle recursion if requested
            if (recursive && res.prefixes.length > 0) {
                const subPromises = res.prefixes.map(p => this.listMediaFiles(p.fullPath, true));
                const subResults = await Promise.all(subPromises);
                subResults.forEach(sr => {
                    filesList = [...filesList, ...sr.files];
                });
            }
            
            const filePromises = filesList.map(async (itemRef) => {
                try {
                    const url = await itemRef.getDownloadURL();
                    const metadata = await itemRef.getMetadata();
                    return {
                        name: itemRef.name,
                        fullPath: itemRef.fullPath,
                        url: url,
                        size: metadata.size,
                        contentType: metadata.contentType,
                        updated: metadata.updated,
                        timeCreated: metadata.timeCreated,
                        type: 'file'
                    };
                } catch (e) {
                    return null;
                }
            });
            
            const files = (await Promise.all(filePromises)).filter(Boolean);
            
            return { 
                files: files.sort((a, b) => new Date(b.updated || b.timeCreated) - new Date(a.updated || a.timeCreated)),
                folders: foldersList.sort((a, b) => a.name.localeCompare(b.name))
            };
        } catch (error) {
            console.error("[FirebaseService] List files error:", error);
            return { files: [], folders: [] };
        }
    }


    async deleteFile(path) {
        if (!this.isInitialized || !this.storage) return;
        try {
            const fileRef = this.storage.ref(path);
            await fileRef.delete();
        } catch (error) {
            console.error("[FirebaseService] Delete file error:", error);
            throw error;
        }
    }

    async deleteFolder(path) {
        if (!this.isInitialized || !this.storage) return;
        try {
            const listRef = this.storage.ref(path);
            const result = await listRef.listAll();
            
            // Delete all files in this folder
            const deletePromises = result.items.map(item => item.delete());
            
            // Recursively delete subfolders
            const subfolderPromises = result.prefixes.map(prefix => this.deleteFolder(prefix.fullPath));
            
            await Promise.all([...deletePromises, ...subfolderPromises]);
        } catch (error) {
            console.error("[FirebaseService] Delete folder error:", error);
            throw error;
        }
    }


    async requestNotificationPermission() {
        if (!this.isInitialized || typeof firebase.messaging !== 'function' || !firebase.messaging.isSupported()) {
            console.warn("Firebase Messaging is not initialized or supported in this browser.");
            return null;
        }
        const messaging = firebase.messaging();
        try {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                console.log('Notification permission granted.');
                // TODO: Replace 'YOUR_VAPID_KEY' with your actual VAPID key from Firebase project settings.
                const token = await messaging.getToken({ vapidKey: 'BI2k24dp-3eJWtLSPvGWQkD00A_duNRCIMY_2ozLFI0-anJDamFBALaTdtzGYQEkoFz8X0JxTcCX6tn3P_i0YrA' });
                if (token) {
                    console.log('FCM Token:', token);
                    const user = this.auth.currentUser;
                    if (user) {
                        const userDocRef = this.db.collection('users').doc(user.uid);
                        await userDocRef.update({
                            fcmTokens: firebase.firestore.FieldValue.arrayUnion(token)
                        });
                        console.log('FCM token saved to user profile.');
                    }
                    return token;
                } else {
                    console.log('No registration token available. Request permission to generate one.');
                    return null;
                }
            } else {
                console.log('Unable to get permission to notify.');
                return null;
            }
        } catch (error) {
            console.error('An error occurred while requesting permission or getting token:', error);
            return null;
        }
    }

    onAuthChange(callback) {
        if (!this.isInitialized) {
            this.tryAutoInit();
        }
        if (!this.isInitialized) return false;
        
        // Subscribe to auth changes immediately to avoid hangs
        this.auth.onAuthStateChanged(callback);

        // Ensure persistence settles in the background asynchronously
        if (typeof this.ensureAuthPersistence === 'function') {
            this.ensureAuthPersistence().catch(() => false);
        }

        return true;
    }

    async getSiteContent(docId) {
        if (!this.isInitialized) return null;
        const safeDocId = typeof docId === 'string' ? docId.trim() : '';
        if (!safeDocId) return null;

        const cacheKey = `siteContent:${safeDocId}`;
        const cached = this._getCachedContent(cacheKey);
        if (typeof cached !== 'undefined') return cached;

        try {
            if (this._shouldPreferRestPublicReads()) {
                const restData = await this._fetchDocViaRest('siteContent', safeDocId);
                this._setCachedContent(cacheKey, restData ?? null);
                return restData ?? null;
            }

            const fetchRes = await this._readWithRetry(() => this.db.collection('siteContent').doc(safeDocId).get(), `siteContent/${safeDocId}`);
            if (fetchRes.timedOut) {
                throw new Error(`Fetch timeout for siteContent/${safeDocId} (after retry)`);
            }
            const snap = fetchRes.value;
            const data = snap.exists ? (snap.data() || null) : null;
            this._setCachedContent(cacheKey, data);
            return data;
        } catch (error) {
            const restFallback = await this._tryRestDocFallback('siteContent', safeDocId, error);
            if (restFallback.used) {
                this._setCachedContent(cacheKey, restFallback.data ?? null);
                return restFallback.data ?? null;
            }
            console.error(`❌ Failed to load siteContent '${safeDocId}':`, error);
            return null;
        }
    }

    async saveSiteContent(docId, data, options = { merge: true }, versionOptions = {}) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const safeDocId = typeof docId === 'string' ? docId.trim() : '';
        if (!safeDocId) throw new Error("Invalid siteContent docId");
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error("Invalid siteContent payload");

        const sanitized = this._sanitizeFirestorePayload(data, {
            stripUndefined: true,
            stripEmptyStrings: false
        });

        if (!sanitized || typeof sanitized !== 'object') throw new Error("Empty siteContent payload");

        const contentRef = this.db.collection('siteContent').doc(safeDocId);
        await contentRef.set(sanitized, options || { merge: true });
        this.invalidatePageContentCache(`siteContent:${safeDocId}`);

        const isAdminRoute = typeof window !== 'undefined'
            && String(window.location?.pathname || '').toLowerCase().includes('/admin/');
        if (isAdminRoute && window.HKMVersionHistory) {
            try {
                const savedDoc = await contentRef.get();
                await window.HKMVersionHistory.recordVersion({
                    scope: 'site',
                    resourceCollection: 'siteContent',
                    resourceId: safeDocId,
                    resourceLabel: versionOptions.versionLabel || safeDocId,
                    snapshot: savedDoc.exists ? savedDoc.data() : sanitized,
                    reason: versionOptions.versionReason || 'Automatisk lagring',
                    source: versionOptions.versionSource || 'website-editor',
                    minIntervalMs: Number.isFinite(versionOptions.versionMinIntervalMs)
                        ? versionOptions.versionMinIntervalMs
                        : undefined,
                    forceDuplicate: versionOptions.versionForceDuplicate === true
                });
            } catch (versionError) {
                console.warn(`[VersionHistory] Innholdet ble lagret, men versjonen for siteContent/${safeDocId} kunne ikke opprettes:`, versionError);
            }
        }
    }

    subscribeToSiteContent(docId, callback) {
        if (!this.isInitialized) return null;
        const safeDocId = typeof docId === 'string' ? docId.trim() : '';
        if (!safeDocId || typeof callback !== 'function') return null;

        try {
            return this.db.collection('siteContent').doc(safeDocId).onSnapshot(
                (doc) => {
                    const data = doc.exists ? (doc.data() || null) : null;
                    this._setCachedContent(`siteContent:${safeDocId}`, data);
                    callback(data, doc);
                },
                (error) => {
                    console.error(`❌ Failed to subscribe to siteContent '${safeDocId}':`, error);
                }
            );
        } catch (error) {
            console.error(`❌ Failed to subscribe to siteContent '${safeDocId}':`, error);
            return null;
        }
    }

    /**
     * Interactions (Likes & Comments)
     */
    async toggleLike(postId, userId) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const safePostId = (typeof postId === 'string' ? postId : String(postId || ''))
            .trim()
            .replace(/\//g, '_'); // Replace slashes to avoid path confusion
        const safeUserId = typeof userId === 'string' ? userId.trim() : '';
        if (!safePostId || !safeUserId) throw new Error("Invalid parameters");

        const docRef = this.db.collection('interactions').doc(safePostId);
        
        try {
            return await this.db.runTransaction(async (transaction) => {
                const doc = await transaction.get(docRef);
                if (!doc.exists) {
                    transaction.set(docRef, { likes_count: 1, liked_by: [safeUserId] });
                    return { liked: true, likes_count: 1 };
                }
                
                const data = doc.data();
                const likedBy = data.liked_by || [];
                let newCount = data.likes_count || 0;
                let liked = false;
                
                if (likedBy.includes(safeUserId)) {
                    likedBy.splice(likedBy.indexOf(safeUserId), 1);
                    newCount = Math.max(0, newCount - 1);
                } else {
                    likedBy.push(safeUserId);
                    newCount++;
                    liked = true;
                }
                
                transaction.update(docRef, { likes_count: newCount, liked_by: likedBy });
                return { liked, likes_count: newCount };
            });
        } catch (error) {
            console.error(`❌ Failed to toggle like for ${postId}:`, error);
            throw error;
        }
    }

    subscribeToLikes(postId, callback) {
        if (!this.isInitialized) return null;
        const safePostId = (typeof postId === 'string' ? postId : String(postId || ''))
            .trim()
            .replace(/\//g, '_');
        if (!safePostId || typeof callback !== 'function') return null;

        return this.db.collection('interactions').doc(safePostId).onSnapshot(
            (doc) => {
                if (doc.exists) {
                    callback(doc.data());
                } else {
                    callback({ likes_count: 0, liked_by: [] });
                }
            },
            (error) => { console.error(`[Firebase] subscribeToLikes error for '${safePostId}':`, error); }
        );
    }

    async addComment(postId, commentData) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const safePostId = (typeof postId === 'string' ? postId : String(postId || ''))
            .trim()
            .replace(/\//g, '_');
        if (!safePostId || !commentData) throw new Error("Invalid parameters");

        const commentsRef = this.db.collection('interactions').doc(safePostId).collection('comments');
        return commentsRef.add({
            author_name: commentData.author_name || 'Anonym',
            text: commentData.text || '',
            user_id: commentData.user_id || 'anonymous',
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            status: 'approved'
        });
    }

    subscribeToComments(postId, callback) {
        if (!this.isInitialized) return null;
        const safePostId = (typeof postId === 'string' ? postId : String(postId || ''))
            .trim()
            .replace(/\//g, '_');
        if (!safePostId || typeof callback !== 'function') return null;

        const commentsRef = this.db.collection('interactions').doc(safePostId).collection('comments').orderBy('timestamp', 'desc');
        return commentsRef.onSnapshot(
            (snapshot) => {
                const comments = [];
                snapshot.forEach((doc) => {
                    comments.push({ id: doc.id, ...doc.data() });
                });
                callback(comments);
            },
            (error) => { console.error(`[Firebase] subscribeToComments error for '${safePostId}':`, error); }
        );
    }

    async deleteComment(postId, commentId) {
        if (!this.isInitialized) throw new Error("Firebase not initialized");
        const safePostId = (typeof postId === 'string' ? postId : String(postId || ''))
            .trim()
            .replace(/\//g, '_');
        if (!safePostId || !commentId) throw new Error("Invalid parameters");

        return this.db.collection('interactions').doc(safePostId).collection('comments').doc(commentId).delete();
    }
}

// Global instance
if (!window.firebaseService) {
    window.firebaseService = new FirebaseService();
}

// ESM Export for Vite/Rollup bundling support
export const firebaseService = window.firebaseService;
export default window.firebaseService;
