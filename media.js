// ===================================
// Media Page - Dynamic Loading Logic (Global version)
// ===================================

const translations = {
    loadingVideos: {
        no: 'Henter videoer fra YouTube...',
        en: 'Fetching videos from YouTube...',
        es: 'Obteniendo videos de YouTube...'
    },
    noVideosPlaylist: {
        no: 'Ingen videoer funnet for <strong>{name}</strong> akkurat nå. Du kan se spillelisten direkte på YouTube <a href="{url}" target="_blank" style="color: var(--primary-color); text-decoration: underline;">her</a>.',
        en: 'No videos found for <strong>{name}</strong> right now. You can watch the playlist directly on YouTube <a href="{url}" target="_blank" style="color: var(--primary-color); text-decoration: underline;">here</a>.',
        es: 'No se encontraron videos para <strong>{name}</strong> en este momento. Puedes ver la lista de reproducción directamente en YouTube <a href="{url}" target="_blank" style="color: var(--primary-color); text-decoration: underline;">aquí</a>.'
    },
    noVideos: {
        no: 'Ingen videoer funnet.',
        en: 'No videos found.',
        es: 'No se encontraron videos.'
    },
    selectEpisode: {
        no: 'Velg en episode',
        en: 'Select an episode',
        es: 'Selecciona un episodio'
    },
    prevEpisode: {
        no: 'Forrige episode',
        en: 'Previous episode',
        es: 'Episodio anterior'
    },
    nextEpisode: {
        no: 'Neste episode',
        en: 'Next episode',
        es: 'Siguiente episodio'
    },
    playbackSpeed: {
        no: 'Avspillingshastighet',
        en: 'Playback speed',
        es: 'Velocidad de reproducción'
    },
    listenNow: {
        no: 'Hør nå',
        en: 'Listen now',
        es: 'Escuchar ahora'
    },
    episode: {
        no: 'Episode',
        en: 'Episode',
        es: 'Episodio'
    },
    noEpisodesCategory: {
        no: 'Ingen episoder funnet i denne kategorien.',
        en: 'No episodes found in this category.',
        es: 'No se encontraron episodios en esta categoría.'
    },
    loadingPodcastError: {
        no: 'Kunne ikke laste episoder.',
        en: 'Could not load episodes.',
        es: 'No se pudieron cargar los episodios.'
    },
    all: {
        no: 'Alle',
        en: 'All',
        es: 'Todos'
    },
    summary: {
        no: 'Sammendrag',
        en: 'Summary',
        es: 'Resumen'
    },
    keyVerses: {
        no: 'Nøkkelvers',
        en: 'Key Verses',
        es: 'Versículos clave'
    },
    discussionQuestions: {
        no: 'Diskusjonsspørsmål',
        en: 'Discussion Questions',
        es: 'Preguntas de discusión'
    },
    summaryAndKeyVerses: {
        no: 'Sammendrag & nøkkelvers',
        en: 'Summary & Key Verses',
        es: 'Resumen y versículos clave'
    }
};

function t(key, params = {}) {
    const lang = document.documentElement.lang || 'no';
    // Fallback to 'no' if language not supported, or key missing in language
    const text = (translations[key] && translations[key][lang]) || (translations[key] && translations[key]['no']) || '';

    // Simple replacement for {param}
    return text.replace(/\{(\w+)\}/g, (match, p1) => {
        return params[p1] !== undefined ? params[p1] : match;
    });
}

document.addEventListener('DOMContentLoaded', async function () {
    // Hent eventuelle medie-innstillinger (brukes kun til lenker m.m.)
    const settings = await loadMediaSettings();

    initMediaNavigation();

    // Bruk alltid HKM sin faste YouTube-kanal
    const channelId = 'UCFbX-Mf7NqDm2a07hk6hveg';

    // Tillat fortsatt at spillelister (kategorier) kan styres fra dashboard hvis ønskelig
    const playlists = (settings && settings.youtubePlaylists) ? settings.youtubePlaylists : "";

    // Init YouTube hvis elementene finnes (både media.html og youtube.html)
    if (document.getElementById('youtube-grid') || window.location.pathname.includes('/youtube')) {
        initYouTubeAPI(channelId, playlists, settings);
    }

    // Init Podcast via proxy (episoder hentes fra HKM sin RSS-feed på serversiden)
    if (document.getElementById('podcast-grid')) {
        initPodcastRSS();
    }

    if (settings) {
        updatePlatformLinks(settings);
    }
});

async function loadMediaSettings() {
    const svc = window.firebaseService;
    if (!svc || !svc.isInitialized) {
        return null;
    }

    const [mediaSettings, podcastSettings] = await Promise.all([
        svc.getPageContent('settings_media').catch(() => ({})),
        svc.getPageContent('settings_podcast').catch(() => ({}))
    ]);

    return {
        ...(mediaSettings || {}),
        ...(podcastSettings || {})
    };
}

function updatePlatformLinks(settings = {}) {
    const linksContainer = document.getElementById('podcast-links-container');
    if (!linksContainer) return;

    const spotifyLink = linksContainer.querySelector('.platform-spotify');
    const appleLink = linksContainer.querySelector('.platform-apple');

    if (settings.spotifyUrl && spotifyLink) {
        spotifyLink.href = settings.spotifyUrl;
    }

    if (settings.appleUrl && appleLink) {
        appleLink.href = settings.appleUrl;
    }
}

/**
 * Navigasjon og Tabs
 */
function initMediaNavigation() {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const tabs = document.querySelectorAll('.media-tab');

    tabs.forEach(tab => {
        const href = tab.getAttribute('href');
        if (href === currentPath) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });

    const mediaCards = document.querySelectorAll('.media-card[data-category], .podcast-card[data-category]');
    if (mediaCards.length > 0 && (currentPath === 'media.html' || currentPath === 'media')) {
        const filterTabs = document.querySelectorAll('.media-tab[data-tab]');
        filterTabs.forEach(tab => {
            tab.addEventListener('click', function (e) {
                const category = this.getAttribute('data-tab');
                if (!category) return;

                e.preventDefault();
                filterTabs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');

                mediaCards.forEach(card => {
                    const cardCategory = card.getAttribute('data-category');
                    if (category === 'all' || cardCategory === category) {
                        card.style.display = '';
                        setTimeout(() => card.style.opacity = '1', 10);
                    } else {
                        card.style.opacity = '0';
                        setTimeout(() => card.style.display = 'none', 300);
                    }
                });
            });
        });
    }
}

/**
 * YouTube Integrasjon
 */
async function initYouTubeAPI(channelId, playlistsRaw = "", settings = null) {
    const grid = document.getElementById('youtube-grid');
    const container = document.querySelector('.media-content-section .container');
    const categoriesDiv = document.getElementById('youtube-categories');
    if (!grid && !container) return;

    // Hent alle playlists (kategorier)
    let playlists = [];
    if (playlistsRaw) {
        playlists = parsePlaylists(playlistsRaw);
    }

    // Vis kategorier øverst hvis på youtube.html
    if (window.location.pathname.includes('/youtube') && categoriesDiv && playlists.length > 0) {
        categoriesDiv.innerHTML = '';
        // "Alle"-knapp
        const allBtn = document.createElement('button');
        allBtn.textContent = t('all');
        allBtn.className = 'category-btn active';
        allBtn.onclick = () => loadVideosByCategory();
        categoriesDiv.appendChild(allBtn);
        // Playlist-knapper
        playlists.forEach(pl => {
            const btn = document.createElement('button');
            btn.textContent = pl.name;
            btn.className = 'category-btn';
            btn.onclick = () => loadVideosByCategory(pl.id);
            categoriesDiv.appendChild(btn);
        });
    }

    // Funksjon for å hente og vise videoer fra valgt kategori/playlist

    // YouTube Data API v3
    // API-nøkkel hentes fra innstillinger (om den finnes), ellers håndteres fallback på serveren (api/youtube.js)
    let YT_API_KEY = (settings && settings.youtubeApiKey) ? settings.youtubeApiKey : '';
    // [EDIT HERE] YouTube Channel ID
    const YT_CHANNEL_ID = 'UCFbX-Mf7NqDm2a07hk6hveg';

    function getMockVideosForPlaylist(playlistId) {
        const lang = document.documentElement.lang || 'no';
        const defaultMock = [
            {
                title: lang === 'en' ? "Renewal of the Mind - Mental Health in a Biblical Perspective" : (lang === 'es' ? "Renovación de la Mente - Salud Mental en una Perspectiva Bíblica" : "Fornyelse av sinnet - Mental helse i et bibelsk perspektiv"),
                pubDate: new Date().toISOString(),
                link: "https://www.youtube.com/watch?v=lFCSm3V4Ems",
                thumbnail: "https://img.youtube.com/vi/lFCSm3V4Ems/hqdefault.jpg",
                description: "En dyp undervisning om hvordan Guds ord kan forvandle våre tanker og følelser."
            },
            {
                title: lang === 'en' ? "The Epistle to the Romans - Chapter 8 Audio Bible" : (lang === 'es' ? "La Epístola a los Romanos - Capítulo 8 Audio Biblia" : "Romerbrevet kapittel 8 - Lydbok"),
                pubDate: new Date(Date.now() - 86400000 * 2).toISOString(),
                link: "https://www.youtube.com/watch?v=7-fA4H1C68E",
                thumbnail: "https://img.youtube.com/vi/7-fA4H1C68E/hqdefault.jpg",
                description: "Hør Romerbrevet kapittel 8 lest opp med rolig bakgrunnsmusikk."
            },
            {
                title: lang === 'en' ? "A Prophetic Word for This Season" : (lang === 'es' ? "Una Palabra Profética para esta Temporada" : "Et profetisk ord for denne tiden"),
                pubDate: new Date(Date.now() - 86400000 * 5).toISOString(),
                link: "https://www.youtube.com/watch?v=d8n3hF3D2d4",
                thumbnail: "https://img.youtube.com/vi/d8n3hF3D2d4/hqdefault.jpg",
                description: "Oppmuntring og veiledning for den nåværende sesongen basert på bibelske profetier."
            },
            {
                title: lang === 'en' ? "Teaching on the Kingdom of God" : (lang === 'es' ? "Enseñanza sobre el Reino de Dios" : "Undervisning om Guds rike"),
                pubDate: new Date(Date.now() - 86400000 * 10).toISOString(),
                link: "https://www.youtube.com/watch?v=G3hK2k9sT1g",
                thumbnail: "https://img.youtube.com/vi/G3hK2k9sT1g/hqdefault.jpg",
                description: "Hva betyr det å leve i Guds rike i dag? Lær om kjernekonseptene i Jesu forkynnelse."
            },
            {
                title: lang === 'en' ? "Prayer for Healing and Restoration" : (lang === 'es' ? "Oración por Sanidad y Restauración" : "Bønn for helbredelse og gjenopprettelse"),
                pubDate: new Date(Date.now() - 86400000 * 15).toISOString(),
                link: "https://www.youtube.com/watch?v=B8n9N0zL4kU",
                thumbnail: "https://img.youtube.com/vi/B8n9N0zL4kU/hqdefault.jpg",
                description: "Bli med i bønn for helbredelse, indre fred og Guds gjenopprettende kraft."
            },
            {
                title: lang === 'en' ? "Testimony: Transformed by God's Love" : (lang === 'es' ? "Testimonio: Transformado por el Amor de Dios" : "Vitnesbyrd: Forvandlet av Guds kjærlighet"),
                pubDate: new Date(Date.now() - 86400000 * 30).toISOString(),
                link: "https://www.youtube.com/watch?v=V9m2P5tQ8wA",
                thumbnail: "https://img.youtube.com/vi/V9m2P5tQ8wA/hqdefault.jpg",
                description: "En personlig historie om hvordan møtet med Jesus forvandlet et liv preget av mørke."
            }
        ];
        return defaultMock;
    }
    let allVideosCache = {};
    let currentCategory = null;
    let currentShowCount = 0;
    const SHOW_STEP = 6;
    const showMoreBtn = document.getElementById('youtube-show-more');

    // Hent ALLE videoer fra en spilleliste med YouTube Data API v3
    async function fetchAllPlaylistVideos(playlistId) {
        let videos = [];
        let nextPageToken = '';
        do {
            let url = `/api/youtube?action=playlist&playlistId=${playlistId}&key=${YT_API_KEY}`;
            if (nextPageToken) url += `&pageToken=${nextPageToken}`;
            const resp = await fetch(url);
            const data = await resp.json();

            if (data.error) {
                console.error("[YouTube API] PlaylistItems Error:", data.error);
                console.log("[YouTube API] Full error object:", data);
                throw new Error(data.error.message);
            }

            if (data.items) {
                videos = videos.concat(data.items.map(item => ({
                    title: item.snippet.title,
                    pubDate: item.snippet.publishedAt,
                    link: `https://www.youtube.com/watch?v=${item.snippet.resourceId.videoId}`,
                    thumbnail: item.snippet.thumbnails && item.snippet.thumbnails.high ? item.snippet.thumbnails.high.url : '',
                    description: item.snippet.description || ''
                })));
            }
            nextPageToken = data.nextPageToken;
        } while (nextPageToken);
        return videos;
    }

    /**
     * Hent alle videoer fra en kanal. 
     * Vi prøver først "uploads"-spillelisten (UU...) som er mest pålitelig og billigst i bruk.
     */
    async function fetchAllChannelVideos(channelId) {
        // 1. Forsøk å hente via "uploads"-spillelisten (Mest pålitelig)
        const uploadsPlaylistId = channelId.replace(/^UC/, 'UU');
        try {
            console.log(`[YouTube API] Prøver å hente uploads-spilleliste: ${uploadsPlaylistId}`);
            const videos = await fetchAllPlaylistVideos(uploadsPlaylistId);
            if (videos && videos.length > 0) {
                return videos;
            }
            console.warn("[YouTube API] Uploads-spilleliste var tom, prøver Search...");
        } catch (e) {
            console.warn("[YouTube API] Henting av uploads-spilleliste feilet, prøver Search-endepunkt...", e);
        }

        // 2. Fallback til Search-endepunkt (Hvis uploads-metoden feiler eller er tom)
        let videos = [];
        let nextPageToken = '';
        let count = 0;
        do {
            let url = `/api/youtube?action=channel&channelId=${channelId}&key=${YT_API_KEY}`;
            if (nextPageToken) url += `&pageToken=${nextPageToken}`;

            const resp = await fetch(url);
            const data = await resp.json();

            if (data.error) {
                console.error("[YouTube API] Search Error:", data.error);
                throw new Error(data.error.message);
            }

            if (data.items) {
                videos = videos.concat(data.items.map(item => ({
                    title: item.snippet.title,
                    pubDate: item.snippet.publishedAt,
                    link: `https://www.youtube.com/watch?v=${item.id.videoId}`,
                    thumbnail: item.snippet.thumbnails && item.snippet.thumbnails.high ? item.snippet.thumbnails.high.url : (item.snippet.thumbnails?.default?.url || ''),
                    description: item.snippet.description || ''
                })));
            }

            nextPageToken = data.nextPageToken;
            count++;
        } while (nextPageToken && count < 3); // Begrens til 150 videoer for ytelse

        return videos;
    }

    async function loadVideosByCategory(playlistId = 'all') {
        grid.innerHTML = `<div class="loader-container" style="grid-column: 1/-1; text-align: center; padding: 50px;"><div class="loader"></div><p style="margin-top: 15px; color: var(--text-muted);">${t('loadingVideos')}</p></div>`;
        // Marker aktiv kategori
        if (categoriesDiv) {
            categoriesDiv.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'));
            if (!playlistId || playlistId === 'all') {
                const firstBtn = categoriesDiv.querySelector('.category-btn');
                if (firstBtn) firstBtn.classList.add('active');
            } else {
                const btn = Array.from(categoriesDiv.children).find(b => b.textContent === playlists.find(pl => pl.id === playlistId).name);
                if (btn) btn.classList.add('active');
            }
        }
        let videos = [];
        if (playlistId && playlistId !== 'all') {
            // Hent videoer fra en spesifikk spilleliste
            if (allVideosCache[playlistId]) {
                videos = allVideosCache[playlistId];
            } else {
                // 1) Prøv YouTube Data API
                try {
                    console.log(`Henter videoer for spilleliste via Data API: ${playlistId}`);
                    videos = await fetchAllPlaylistVideos(playlistId);
                } catch (e) {
                    console.warn(`Data API feilet for spilleliste ${playlistId}, prøver RSS:`, e);
                    videos = [];
                }

                // 2) Fallback til RSS hvis Data API feiler eller ikke gir treff
                if (!videos || videos.length === 0) {
                    const rssFeedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`;
                    const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssFeedUrl)}`;
                    try {
                        console.log(`Henter videoer for spilleliste via RSS: ${playlistId}`);
                        const response = await fetch(proxyUrl);
                        const data = await response.json();

                        if (data.status === 'error') {
                            console.error(`[YouTube RSS] RSS2JSON Error for playlist ${playlistId}:`, data.message);
                        }

                        videos = data.items || [];
                    } catch (e) {
                        console.error(`Feil ved henting av spilleliste (RSS ${playlistId}):`, e);
                        videos = [];
                    }
                }

                // 3) Fallback til Mock-videoer hvis alt feiler
                if (!videos || videos.length === 0) {
                    console.log(`[YouTube Fallback] API og RSS feilet. Bruker innebygd fallback-liste for spilleliste ${playlistId}`);
                    videos = getMockVideosForPlaylist(playlistId);
                }

                allVideosCache[playlistId] = videos || [];
            }
        } else if (playlistId === 'all') {
            if (allVideosCache['all']) {
                videos = allVideosCache['all'];
            } else {
                // 1) Prøv YouTube Data API først (mer pålitelig)
                try {
                    console.log('Henter videoer fra kanal (ALL) via Data API');
                    videos = await fetchAllChannelVideos(channelId || YT_CHANNEL_ID);
                } catch (e) {
                    console.warn('Data API feilet for kanal (ALL), prøver RSS:', e);
                    videos = [];
                }

                // 2) Fallback til RSS hvis Data API feiler
                if (!videos || videos.length === 0) {
                    const rssFeedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId || YT_CHANNEL_ID}`;
                    const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssFeedUrl)}`;
                    try {
                        console.log('Henter videoer fra kanal (ALL) via RSS2JSON (Fallback)');
                        const response = await fetch(proxyUrl);
                        const data = await response.json();
                        videos = data.items || [];
                    } catch (e) {
                        console.error('Feil ved henting av kanalvideoer (ALL/RSS):', e);
                        videos = [];
                    }
                }

                // 3) Fallback til Mock-videoer hvis alt feiler
                if (!videos || videos.length === 0) {
                    console.log(`[YouTube Fallback] API og RSS feilet. Bruker innebygd fallback-liste for kanal (ALL)`);
                    videos = getMockVideosForPlaylist('all');
                }
                allVideosCache['all'] = videos;
            }
        }
        currentCategory = playlistId || 'all';
        // Vis alle videoer hvis vi er på youtube.html
        if (window.location.pathname.includes('/youtube')) {
            currentShowCount = videos.length;
        } else {
            currentShowCount = SHOW_STEP;
        }
        renderVideos();
    }

    function renderVideos() {
        let videos = allVideosCache[currentCategory] || [];
        grid.innerHTML = '';
        if (videos.length === 0) {
            // Hvis en spesifikk kategori er tom, vis info + direkte lenke til YouTube-spillelisten
            if (currentCategory && currentCategory !== 'all') {
                const pl = playlists.find(p => p.id === currentCategory);
                const name = pl ? pl.name : 'denne spillelisten';
                const url = `https://www.youtube.com/playlist?list=${currentCategory}`;
                grid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; color:var(--text-muted); padding: 40px;">${t('noVideosPlaylist', { name: name, url: url })}</p>`;
            } else {
                grid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; color:var(--text-muted);">${t('noVideos')}</p>`;
            }
            if (showMoreBtn) showMoreBtn.style.display = 'none';
            return;
        }
        videos.slice(0, currentShowCount).forEach(video => {
            let videoId = '';
            if (video.link && video.link.includes('v=')) {
                videoId = video.link.split('v=')[1];
            }
            const card = createYouTubeCard(video, videoId);
            grid.appendChild(card);
        });
        if (showMoreBtn) {
            if (currentShowCount < videos.length) {
                showMoreBtn.style.display = '';
            } else {
                showMoreBtn.style.display = 'none';
            }
        }
    }

    if (showMoreBtn) {
        showMoreBtn.onclick = function () {
            let videos = allVideosCache[currentCategory] || [];
            currentShowCount += SHOW_STEP;
            renderVideos();
        };
    }

    // Last inn alle videoer som standard (samme kode som på youtube.html)
    // På youtube.html vises alle, på media.html begrenses det til 6 via SHOW_STEP
    loadVideosByCategory();
}

function createYouTubeCard(video, videoId) {
    const card = document.createElement('div');
    card.className = 'media-card';
    card.setAttribute('data-category', 'youtube');
    const pubDate = new Date(video.pubDate).toLocaleDateString('no-NO');

    // Bruker dark background fra CSS (.media-thumbnail har background: var(--text-dark))
    // Vi setter den også eksplisitt her for sikkerhets skyld.
    const thumbnail = videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';

    card.innerHTML = `
        <div class="media-thumbnail" style="cursor: pointer; background: #2c3e50;">
            ${thumbnail ? `<img src="${thumbnail}" alt="" style="display: none;">` : ''}
            <div class="media-play-button"><i class="fab fa-youtube"></i></div>
        </div>
        <div class="media-content">
            <h3 class="media-title">${video.title}</h3>
            <div class="media-meta"><span><i class="far fa-calendar"></i> ${pubDate}</span></div>
        </div>
    `;

    const img = card.querySelector('img');
    if (img) {
        img.onload = function () {
            // Sjekk om YouTube returnerte "no thumbnail" (120x90 er standard "blank" placeholder fra YT)
            if (this.src.includes('hqdefault.jpg')) {
                if (this.naturalWidth === 120 && this.naturalHeight === 90) {
                    this.style.display = 'none';
                    return;
                }
            }
            this.style.display = 'block';
        };

        img.onerror = function () {
            this.style.display = 'none';
        };

        if (img.complete) {
            img.onload();
        }
    }

    card.addEventListener('click', () => window.open(video.link, '_blank'));
    return card;
}

// ===================================
// PODCAST INTEGRASJON (OPPDATERT FOR FILTRERING & OVERSTYRING)
// ===================================
let currentAudio = null;
let allPodcastEpisodes = [];
let podcastOverrides = {};
let podcastTranscriptDataById = new Map();
let currentPodcastFilter = 'all';
let currentPodcastSort = 'newest';
let currentPodcastView = 'list';
let currentPodcastSearchQuery = '';

// Spillerkø / nåværende episode (for Spotify-lignende navigasjon)
let currentEpisodeOrder = [];
let currentEpisodeIndex = -1;
let currentEpisodeData = null;

const PODCAST_KEYWORDS = {
    bibel: ["bibel", "skriften", "ordet", "testamente", "vers", "kapittel", "skriftsted"],
    tro: ["tro", "tillit", "håp", "tvil", "frelse", "nåde", "omvendelse"],
    bønn: ["bønn", "be", "forbønn", "stille", "faste", "bønnesvar"],
    undervisning: ["undervisning", "lære", "serie", "studie", "disippel", "lærling"]
};

function asText(value) {
    if (Array.isArray(value)) {
        return asText(value[0]);
    }
    if (value && typeof value === 'object') {
        if (typeof value._ === 'string') return value._;
        if (typeof value.href === 'string') return value.href;
        if (typeof value.url === 'string') return value.url;
        return '';
    }
    return typeof value === 'string' ? value : '';
}

function getChannelImage(channel) {
    const image = channel?.image;
    if (Array.isArray(image)) {
        return image[0]?.url || image[0]?.href || '';
    }
    if (image && typeof image === 'object') {
        return image.url || image.href || '';
    }
    return '';
}

function getItunesImage(episode) {
    const img = episode["itunes:image"];
    if (Array.isArray(img)) {
        return img[0]?.$?.href || img[0]?.href || '';
    }
    if (img && typeof img === 'object') {
        return img.$?.href || img.href || '';
    }
    return '';
}

function getEpisodeId(episode) {
    const guid = Array.isArray(episode.guid) ? episode.guid[0] : episode.guid;
    if (guid && typeof guid === 'object') {
        return guid._ || asText(episode.link) || asText(episode.title);
    }
    return guid || asText(episode.link) || asText(episode.title);
}

function normalizePodcastOverrideCategories(value) {
    if (Array.isArray(value)) {
        return value
            .map((entry) => String(entry || '').trim())
            .filter(Boolean);
    }

    const normalized = String(value || '').trim();
    if (!normalized) return [];

    return normalized
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean);
}

function getEpisodeCategories(episode) {
    // 1. Sjekk manuell overstyring først
    const id = getEpisodeId(episode);
    if (podcastOverrides && Object.prototype.hasOwnProperty.call(podcastOverrides, id)) {
        const overrideCategories = normalizePodcastOverrideCategories(podcastOverrides[id]);
        if (overrideCategories.length) {
            return overrideCategories;
        }
    }

    // 2. Bruk nøkkelord hvis ingen overstyring finnes
    const title = asText(episode.title);
    const description = asText(episode.description) || asText(episode["itunes:summary"]);
    const text = (title + " " + description).toLowerCase();

    const matched = [];
    for (const [category, keywords] of Object.entries(PODCAST_KEYWORDS)) {
        if (keywords.some(keyword => text.includes(keyword))) {
            matched.push(category);
        }
    }

    return matched.length ? matched : ['other'];
}

function getEpisodeCategory(episode) {
    const categories = getEpisodeCategories(episode);
    return categories[0] || 'other';
}

function formatPodcastCategoryLabel(category) {
    const normalized = String(category || '').trim();
    if (!normalized) return '';

    const map = {
        tro: 'Tro',
        bibel: 'Bibel',
        bønn: 'Bønn',
        undervisning: 'Undervisning',
    };

    if (map[normalized]) return map[normalized];

    return normalized
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function ensureDynamicPodcastCategoryButtons() {
    const container = document.getElementById('podcast-categories');
    if (!container) return;

    const existingFilters = new Set(
        Array.from(container.querySelectorAll('[data-filter]'))
            .map((button) => String(button.getAttribute('data-filter') || '').trim())
            .filter(Boolean)
    );

    const dynamicCategories = new Set();
    allPodcastEpisodes.forEach((episode) => {
        const categories = Array.isArray(episode?.categories)
            ? episode.categories
            : (episode?.category ? [episode.category] : []);
        categories.forEach((category) => {
            const normalized = String(category || '').trim();
            if (!normalized || normalized === 'all') return;
            dynamicCategories.add(normalized);
        });
    });

    const preferredOrder = ['tro', 'bibel', 'bønn', 'undervisning'];
    const orderedCategories = [
        ...preferredOrder.filter((category) => dynamicCategories.has(category)),
        ...Array.from(dynamicCategories)
            .filter((category) => !preferredOrder.includes(category))
            .sort((a, b) => a.localeCompare(b, 'no'))
    ];

    orderedCategories.forEach((category) => {
        if (existingFilters.has(category)) return;
        const button = document.createElement('button');
        button.className = 'category-btn';
        button.setAttribute('data-filter', category);
        button.textContent = formatPodcastCategoryLabel(category);
        container.appendChild(button);
        existingFilters.add(category);
    });
}

function getEpisodeSummaryHtml(episodeData, storedData) {
    if (!storedData && episodeData?.id) {
        storedData = getStoredPodcastData(episodeData.id);
    }

    // Prioriter 'summary' fra Firestore hvis den finnes
    const firestoreSummary = (storedData?.summary || storedData?.description || '').trim();
    if (firestoreSummary) {
        return `<p style="line-height:1.75;">${firestoreSummary}</p>`;
    }

    if (!episodeData) {
        return '<p>Ingen oppsummering tilgjengelig.</p>';
    }

    const summaryText = String(episodeData.description || '').trim();
    if (!summaryText) {
        return '<p>Ingen oppsummering tilgjengelig.</p>';
    }

    return `<p style="line-height:1.75;">${summaryText}</p>`;
}

function getStoredPodcastData(episodeId) {
    const id = String(episodeId || '').trim();
    return id ? podcastTranscriptDataById.get(id) || null : null;
}

function getEpisodeCardDescription(episode) {
    const stored = getStoredPodcastData(episode?.id);
    const storedSummary = (stored?.summary || stored?.description || '').trim();
    const source = storedSummary || String(episode?.description || '').trim();

    if (!source) return '';

    return source
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 120) + '...';
}

function getFormattedTranscriptHtml(rawTranscriptHtml) {
    const source = String(rawTranscriptHtml || '').trim();
    if (!source) {
        return '<p class="fs-muted" style="color: var(--text-light);">Ingen teksting er tilgjengelig for denne episoden.</p>';
    }

    const hasHtml = /<[^>]+>/.test(source);
    const normalized = hasHtml
        ? source
        : source
            .split(/\n\s*\n/)
            .map(paragraph => paragraph.trim())
            .filter(Boolean)
            .map(paragraph => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
            .join('');

    const enhanced = enhanceTranscriptRichFormatting(normalized);

    return `
        <div class="transcript-content" style="line-height: 1.9; color: var(--text-dark);">
            ${enhanced}
        </div>
    `;
}

function convertEditorJsBlocksToHtml(blocks) {
    if (!Array.isArray(blocks) || !blocks.length) return '';

    return blocks.map((block) => {
        const type = String(block?.type || '').toLowerCase();
        const data = block?.data || {};

        if (type === 'header') {
            const level = Math.min(Math.max(Number(data.level) || 2, 2), 4);
            return `<h${level}>${data.text || ''}</h${level}>`;
        }

        if (type === 'list') {
            const style = String(data.style || 'unordered').toLowerCase();
            const tag = style === 'ordered' ? 'ol' : 'ul';
            const items = Array.isArray(data.items) ? data.items : [];
            const listItems = items
                .map(item => {
                    if (typeof item === 'string') return item;
                    if (item && typeof item === 'object') return item.content || item.text || '';
                    return '';
                })
                .filter(Boolean)
                .map(itemText => `<li>${itemText}</li>`)
                .join('');
            return listItems ? `<${tag}>${listItems}</${tag}>` : '';
        }

        if (type === 'quote') {
            const quoteText = String(data.text || '').trim();
            if (!quoteText) return '';
            const caption = String(data.caption || '').trim();
            return caption
                ? `<blockquote><p>${quoteText}</p><cite>${caption}</cite></blockquote>`
                : `<blockquote><p>${quoteText}</p></blockquote>`;
        }

        if (type === 'delimiter') {
            return '<hr>';
        }

        if (type === 'code') {
            const codeText = String(data.code || '').trim();
            return codeText ? `<pre><code>${codeText}</code></pre>` : '';
        }

        const text = String(data.text || '').trim();
        return text ? `<p>${text}</p>` : '';
    }).join('');
}

async function fetchPodcastTranscriptData(episodeId) {
    const id = String(episodeId || '').trim();
    if (!id) return null;

    const cached = getStoredPodcastData(id);
    if (cached) return cached;

    const svc = window.firebaseService;
    if (svc && !svc.isInitialized && typeof svc.tryAutoInit === 'function') {
        const maybePromise = svc.tryAutoInit();
        if (maybePromise && typeof maybePromise.then === 'function') {
            try {
                await maybePromise;
            } catch (err) {
                console.warn('[Podcast] Firebase auto-init feilet:', err);
            }
        }
    }

    if (!(svc && svc.isInitialized && typeof firebase !== 'undefined')) {
        return null;
    }

    try {
        const doc = await firebase.firestore().collection('podcast_transcripts').doc(id).get();
        const data = doc.exists ? doc.data() : null;
        if (data) podcastTranscriptDataById.set(id, data);
        return data;
    } catch (err) {
        console.error('Feil ved henting av podcastdata:', err);
        return null;
    }
}

async function loadPodcastTranscriptDataMap() {
    podcastTranscriptDataById = new Map();

    const svc = window.firebaseService;
    if (svc && !svc.isInitialized && typeof svc.tryAutoInit === 'function') {
        try {
            await svc.tryAutoInit();
        } catch (err) {
            console.warn('[Podcast] Firebase auto-init feilet:', err);
        }
    }

    if (!(window.firebaseService?.isInitialized && typeof firebase !== 'undefined')) {
        return;
    }

    try {
        const snapshot = await firebase.firestore().collection('podcast_transcripts').get();
        snapshot.docs.forEach((doc) => {
            podcastTranscriptDataById.set(doc.id, doc.data());
        });
    } catch (err) {
        console.warn('[Podcast] Kunne ikke hente lagret podcasttekst:', err);
    }
}

function isTranscriptChapterHeading(text) {
    const value = String(text || '').trim();
    if (!value) return false;

    return /^(?:\d+\.\s*)?[\wÆØÅæøå\s-]+\s+kapittel\s+\d+(?:\s*[-:.]\s*.*)?\.?$/i.test(value)
        || /^(?:kapittel|kap\.)\s*\d+(?:\s*[-:.]\s*.*)?\.?$/i.test(value);
}

function splitChapterHeadingInParagraph(text) {
    const value = String(text || '').trim();
    if (!value) return null;

    const patterns = [
        /((?:[1-3]\.?\s*)?[A-Za-zÆØÅæøå\-\s]{0,40}?kapittel\s+\d+(?:\s*[-:.]\s*[^\n]+)?\.?)/i,
        /((?:kapittel|kap\.)\s*\d+(?:\s*[-:.]\s*[^\n]+)?\.?)/i
    ];

    for (const pattern of patterns) {
        const match = value.match(pattern);
        if (!match || !match[1]) continue;

        const heading = match[1].trim();
        const idx = value.indexOf(match[1]);
        if (idx < 0) continue;

        const before = value.slice(0, idx).trim();
        const after = value.slice(idx + match[1].length).trim();
        return { before, heading, after };
    }

    return null;
}

function hasMeaningfulTextFragment(text) {
    const value = String(text || '').trim();
    if (!value) return false;

    // Ignore fragments that are only punctuation/symbols (e.g. a lone ".").
    return /[A-Za-zÆØÅæøå0-9]/.test(value);
}

function enhanceTranscriptRichFormatting(html) {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;

    wrapper.querySelectorAll('p').forEach((paragraph) => {
        const text = String(paragraph.textContent || '').trim();
        if (!text) return;

        if (isTranscriptChapterHeading(text)) {
            const heading = document.createElement('h4');
            heading.className = 'transcript-chapter-heading';
            heading.style.margin = '24px 0 12px';
            heading.style.fontSize = '1.2rem';
            heading.style.fontWeight = '800';
            heading.style.color = '#0F172A'; // Slate 900 instead of blue
            heading.style.letterSpacing = '0.01em';
            heading.style.borderLeft = '4px solid #d17d39';
            heading.style.paddingLeft = '12px';
            heading.textContent = text;
            paragraph.replaceWith(heading);
            return;
        }

        const chapterParts = splitChapterHeadingInParagraph(text);
        if (chapterParts) {
            const fragment = document.createDocumentFragment();

            if (hasMeaningfulTextFragment(chapterParts.before)) {
                const beforeParagraph = document.createElement('p');
                beforeParagraph.textContent = chapterParts.before;
                beforeParagraph.style.margin = '0 0 16px';
                beforeParagraph.style.lineHeight = '1.6';
                fragment.appendChild(beforeParagraph);
            }

            const inlineHeading = document.createElement('h4');
            inlineHeading.className = 'transcript-chapter-heading';
            inlineHeading.style.margin = '24px 0 12px';
            inlineHeading.style.fontSize = '1.2rem';
            inlineHeading.style.fontWeight = '800';
            inlineHeading.style.color = '#0F172A';
            inlineHeading.style.letterSpacing = '0.01em';
            inlineHeading.style.borderLeft = '4px solid #d17d39';
            inlineHeading.style.paddingLeft = '12px';
            inlineHeading.textContent = chapterParts.heading;
            fragment.appendChild(inlineHeading);

            if (hasMeaningfulTextFragment(chapterParts.after)) {
                const afterParagraph = document.createElement('p');
                afterParagraph.textContent = chapterParts.after;
                afterParagraph.style.margin = '0 0 16px';
                afterParagraph.style.lineHeight = '1.6';
                fragment.appendChild(afterParagraph);
            }

            paragraph.replaceWith(fragment);
            return;
        }

        // Parse timestamps like [00:00] or (00:00) or 00:00
        const timestampRegex = /(\[|\()?(\d{1,2}:)?(\d{1,2}:\d{2})(\]|\))?/g;
        let enhancedHtml = paragraph.innerHTML;
        
        enhancedHtml = enhancedHtml.replace(timestampRegex, (match, p1, p2, p3, p4) => {
            const timeStr = (p2 || '') + p3;
            return `<button class="ts-link" data-time="${timeStr}" title="Hopp til ${timeStr}">${match}</button>`;
        });

        paragraph.innerHTML = enhancedHtml;
        paragraph.style.margin = '0 0 16px';
        paragraph.style.lineHeight = '1.6';
        paragraph.style.fontSize = '1.05rem';
        paragraph.style.color = '#334155';

        const verseMatch = text.match(/^(\d{1,3})([.:])\s+(.+)$/);
        if (verseMatch && !enhancedHtml.includes('ts-link')) {
            paragraph.textContent = '';
            const verseNumber = document.createElement('strong');
            verseNumber.style.color = '#d17d39';
            verseNumber.style.marginRight = '8px';
            verseNumber.textContent = `${verseMatch[1]}${verseMatch[2]}`;
            paragraph.appendChild(verseNumber);
            paragraph.appendChild(document.createTextNode(` ${verseMatch[3]}`));
        }
    });

    return wrapper.innerHTML;
}

const monthsByLang = {
    no: ['JAN', 'FEB', 'MAR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DES'],
    en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
    es: ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
};

function formatPodcastDate(dateText, lang) {
    const d = new Date(dateText);
    if (isNaN(d.getTime())) return dateText;
    const day = d.getDate();
    const monthIndex = d.getMonth();
    const year = d.getFullYear();
    
    const months = monthsByLang[lang] || monthsByLang['no'];
    const monthStr = months[monthIndex];
    
    if (lang === 'en') {
        return `${monthStr} ${day}, ${year}`;
    } else if (lang === 'es') {
        return `${day}. ${monthStr} ${year}`;
    } else {
        return `${day}. ${monthStr} ${year}`;
    }
}

function getPodcastRowDescription(html) {
    const raw = String(html || '').trim();
    if (!raw) return '';
    const tmp = document.createElement('div');
    tmp.innerHTML = raw;
    const text = (tmp.textContent || '').replace(/\s+/g, ' ').trim();
    const safe = document.createElement('div');
    safe.textContent = text;
    return safe.innerHTML;
}

function formatPodcastDuration(durationStr) {
    const raw = String(durationStr || '').trim();
    if (!raw) return '';
    
    // Check if it is HH:MM:SS or MM:SS
    if (raw.includes(':')) {
        const parts = raw.split(':');
        if (parts.length === 3) {
            const hours = parseInt(parts[0], 10) || 0;
            const minutes = parseInt(parts[1], 10) || 0;
            const totalMin = hours * 60 + minutes;
            return `${totalMin} min`;
        } else if (parts.length === 2) {
            const minutes = parseInt(parts[0], 10) || 0;
            return `${minutes} min`;
        }
    }
    
    // Check if it is seconds
    const seconds = parseInt(raw, 10);
    if (!isNaN(seconds)) {
        const minutes = Math.round(seconds / 60);
        return `${minutes} min`;
    }
    
    return raw;
}

async function initPodcastRSS() {
    const grid = document.getElementById('podcast-grid');
    if (!grid) return;

    try {
        // Hent overstyringer fra Firebase først (hvis tilgjengelig)
        const svc = window.firebaseService;
        if (svc && svc.isInitialized) {
            try {
                const overridesData = await svc.getPageContent('settings_podcast_overrides');
                if (overridesData && overridesData.overrides) {
                    podcastOverrides = overridesData.overrides;
                }
            } catch (e) {
                console.warn('[Podcast] Kunne ikke hente overstyringer:', e);
            }
        }

        let data = null;
        try {
            const response = await fetch('/api/getPodcast');
            if (response.ok) {
                data = await response.json();
            }
        } catch (err) {
            console.warn('[Podcast] Primary /api/getPodcast fetch error:', err);
        }

        if (!data || !data.rss || (!data.rss.channel && !data.rss.items)) {
            try {
                console.log('[Podcast] Falling back to RSS-to-JSON service...');
                const fbResponse = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fanchor.fm%2Fs%2Ff7a13dec%2Fpodcast%2Frss');
                const fbData = await fbResponse.json();
                if (fbData && fbData.status === 'ok' && Array.isArray(fbData.items)) {
                    data = {
                        rss: {
                            channel: {
                                title: fbData.feed?.title || 'Tro og Liv',
                                description: fbData.feed?.description || '',
                                image: { url: fbData.feed?.image || '' },
                                item: fbData.items.map(item => ({
                                    title: item.title,
                                    pubDate: item.pubDate,
                                    link: item.link,
                                    description: item.description,
                                    author: item.author || 'His Kingdom Ministry',
                                    duration: item.enclosure && item.enclosure.duration ? String(item.enclosure.duration) : '',
                                    enclosure: item.enclosure ? { $: { url: item.enclosure.link || item.enclosure } } : null
                                }))
                            }
                        }
                    };
                }
            } catch (fbErr) {
                console.error('[Podcast] Fallback RSS fetch failed:', fbErr);
            }
        }

        if (!data || !data.rss) {
            throw new Error('Failed to fetch podcast or no items found.');
        }
        const channel = Array.isArray(data.rss?.channel) ? data.rss.channel[0] : data.rss?.channel;
        const items = channel?.item;

        if (!items) {
            throw new Error('Failed to fetch podcast or no items found.');
        }

        const episodes = Array.isArray(items) ? items : [items];

        allPodcastEpisodes = episodes.map((episode, index) => {
            const pubDateText = asText(episode.pubDate);
            return {
                id: getEpisodeId(episode),
                title: asText(episode.title),
                pubDate: pubDateText,
                dateObj: new Date(pubDateText),
                link: asText(episode.link),
                description: asText(episode.description) || asText(episode["itunes:summary"]),
                thumbnail: getChannelImage(channel) || getItunesImage(episode),
                audioUrl: (Array.isArray(episode.enclosure) ? episode.enclosure[0]?.$?.url : episode.enclosure?.$?.url) || episode.enclosure?.url,
                episodeNumber: episodes.length - index,
                categories: getEpisodeCategories(episode),
                category: getEpisodeCategory(episode),
                author: asText(episode["itunes:author"]) || asText(episode.author) || "His Kingdom Ministry",
                duration: formatPodcastDuration(asText(episode["itunes:duration"]) || asText(episode.duration))
            };
        });

        await loadPodcastTranscriptDataMap();

        initPodcastControls();
        renderPodcastEpisodes();

        // Check for 'play', 'episode', or 'id' query parameter to auto-play/scroll to specific episode
        const urlParams = new URLSearchParams(window.location.search);
        const playParam = urlParams.get('play') || urlParams.get('episode') || urlParams.get('id');
        if (playParam) {
            const decodedParam = decodeURIComponent(playParam).toLowerCase().trim();
            const matchedEp = allPodcastEpisodes.find(ep => {
                const epId = (ep.id || '').toLowerCase();
                const epTitle = (ep.title || '').toLowerCase();
                const epLink = (ep.link || '').toLowerCase();
                
                return epId === decodedParam || 
                       epTitle === decodedParam || 
                       epLink === decodedParam ||
                       epId.includes(decodedParam) || 
                       epTitle.includes(decodedParam);
            });

            if (matchedEp) {
                // Wait slightly for the DOM to settle, then scroll & play
                setTimeout(() => {
                    const cardEl = document.querySelector(`[data-episode-id="${CSS.escape(matchedEp.id)}"]`) ||
                                   document.querySelector(`[data-episode-title="${CSS.escape(matchedEp.title)}"]`);
                    if (cardEl) {
                        // Highlight the card
                        if (!document.getElementById('podcast-highlight-style')) {
                            const style = document.createElement('style');
                            style.id = 'podcast-highlight-style';
                            style.textContent = `
                                @keyframes episode-pulse {
                                    0% { box-shadow: 0 0 0 0 rgba(209, 125, 57, 0.4); border-color: rgba(209, 125, 57, 0.4); }
                                    70% { box-shadow: 0 0 0 10px rgba(209, 125, 57, 0); border-color: rgba(209, 125, 57, 1); }
                                    100% { box-shadow: 0 0 0 0 rgba(209, 125, 57, 0); border-color: rgba(209, 125, 57, 0.4); }
                                }
                                .podcast-card.highlighted-episode {
                                    border: 2px solid #d17d39 !important;
                                    animation: episode-pulse 2s infinite;
                                    border-radius: 16px;
                                    transition: all 0.3s ease;
                                }
                            `;
                            document.head.appendChild(style);
                        }

                        cardEl.classList.add('highlighted-episode');
                        
                        // Smooth scroll to the card
                        cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        
                        // Auto-open summary accordion if it exists
                        const accordionToggle = cardEl.querySelector('.podcast-row-accordion-toggle');
                        if (accordionToggle && accordionToggle.getAttribute('aria-expanded') !== 'true') {
                            accordionToggle.click();
                        }

                        // Auto-play the episode after a brief delay
                        const playBtn = cardEl.querySelector('.podcast-row-play-btn');
                        if (playBtn) {
                            setTimeout(() => {
                                playBtn.click();
                            }, 800);
                        }

                        // Remove pulse highlight after 6 seconds
                        setTimeout(() => {
                            cardEl.classList.remove('highlighted-episode');
                        }, 6000);
                    }
                }, 100);
            }
        }
    } catch (error) {
        console.error('[Podcast] Feil ved henting:', error);
        grid.innerHTML = `<p class="text-danger">${t('loadingPodcastError')}</p>`;
    }
}

const PODCAST_VIEW_STORAGE_KEY = 'hkm_podcast_view';

function getPodcastViewLabels() {
    const lang = document.documentElement.lang || 'no';
    const labels = {
        no: { group: 'Visning', boxes: 'Bokser', list: 'Liste' },
        en: { group: 'View', boxes: 'Grid', list: 'List' },
        es: { group: 'Vista', boxes: 'Cuadrícula', list: 'Lista' }
    };
    return labels[lang] || labels.no;
}

function applyPodcastView(view) {
    const grid = document.getElementById('podcast-grid');
    if (!grid) return;
    const isBoxes = view !== 'list';
    grid.classList.toggle('podcast-grid--boxes', isBoxes);
    document.querySelectorAll('#podcast-view-toggle button').forEach(btn => {
        const active = btn.getAttribute('data-view') === (isBoxes ? 'boxes' : 'list');
        btn.classList.toggle('on', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
}

// Plasser knappene i toppfeltet ved siden av søket (js/hero-band.js flytter søket dit).
// Finnes ikke toppfeltet, legges de over episodene.
function placePodcastViewToggle() {
    const toggle = document.getElementById('podcast-view-toggle');
    if (!toggle) return;
    const tools = document.querySelector('.hb-tools .podcast-search-wrap')?.closest('.hb-tools');
    if (tools) {
        if (toggle.parentElement !== tools) tools.appendChild(toggle);
        toggle.classList.remove('podcast-view-toggle--inline');
        return;
    }
    const grid = document.getElementById('podcast-grid');
    if (grid && toggle.parentElement !== grid.parentNode) {
        grid.parentNode.insertBefore(toggle, grid);
    }
    toggle.classList.add('podcast-view-toggle--inline');
}

function initPodcastViewToggle() {
    const grid = document.getElementById('podcast-grid');
    if (!grid || document.getElementById('podcast-view-toggle')) return;

    let view = 'boxes';
    try {
        const saved = localStorage.getItem(PODCAST_VIEW_STORAGE_KEY);
        if (saved === 'list' || saved === 'boxes') view = saved;
    } catch (e) { /* ignore */ }

    const labels = getPodcastViewLabels();
    const toggle = document.createElement('div');
    toggle.id = 'podcast-view-toggle';
    toggle.className = 'hb-view podcast-view-toggle';
    toggle.setAttribute('role', 'group');
    toggle.setAttribute('aria-label', labels.group);
    toggle.innerHTML = `
        <button type="button" data-view="boxes" title="${labels.boxes}" aria-label="${labels.boxes}">
            <span class="material-symbols-outlined" aria-hidden="true">grid_view</span>
        </button>
        <button type="button" data-view="list" title="${labels.list}" aria-label="${labels.list}">
            <span class="material-symbols-outlined" aria-hidden="true">view_list</span>
        </button>
    `;
    toggle.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-view]');
        if (!btn) return;
        const next = btn.getAttribute('data-view');
        try { localStorage.setItem(PODCAST_VIEW_STORAGE_KEY, next); } catch (err) { /* ignore */ }
        applyPodcastView(next);
    });

    grid.parentNode.insertBefore(toggle, grid);
    placePodcastViewToggle();
    applyPodcastView(view);
}

function initPodcastControls() {
    ensureDynamicPodcastCategoryButtons();
    initPodcastViewToggle();

    const filterButtons = document.querySelectorAll('#podcast-categories [data-filter]');
    const sortSelect = document.getElementById('podcast-sort-select');
    const searchInput = document.getElementById('podcast-search-input');

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentPodcastFilter = btn.getAttribute('data-filter');
            renderPodcastEpisodes();
        });
    });

    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentPodcastSort = e.target.value;
            renderPodcastEpisodes();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentPodcastSearchQuery = e.target.value;
            renderPodcastEpisodes();
        });
    }
}

function ensurePodcastBarVisibleOnPodcastPage() {
    let bar = document.getElementById('podcast-player-bar');
    if (!bar) {
        createPlayerBar();
        bar = document.getElementById('podcast-player-bar');
    }

    if (!bar) return;

    bar.classList.add('active');

    if (!currentAudio) {
        const title = bar.querySelector('.player-info-title');
        if (title) {
            title.textContent = t('selectEpisode');
        }
    }
}

function renderPodcastEpisodes() {
    const grid = document.getElementById('podcast-grid');
    if (!grid) return;

    let filtered = [...allPodcastEpisodes];

    // Søkefiltrering
    if (currentPodcastSearchQuery) {
        const query = currentPodcastSearchQuery.toLowerCase().trim();
        filtered = filtered.filter(ep => 
            ep.title.toLowerCase().includes(query) || 
            (ep.description && ep.description.toLowerCase().includes(query)) ||
            (ep.author && ep.author.toLowerCase().includes(query))
        );
    }

    // Filtrering
    if (currentPodcastFilter !== 'all') {
        filtered = filtered.filter((ep) => {
            const categories = Array.isArray(ep.categories)
                ? ep.categories
                : (ep.category ? [ep.category] : []);
            return categories.includes(currentPodcastFilter);
        });
    }

    // Sortering
    filtered.sort((a, b) => {
        if (currentPodcastSort === 'newest') {
            return b.dateObj - a.dateObj;
        } else {
            return a.dateObj - b.dateObj;
        }
    });

    grid.innerHTML = '';
    // Husk nåværende rekkefølge for spillerkøen
    currentEpisodeOrder = filtered;

    const isFullPage = window.location.pathname.includes('/podcast');
    const limit = isFullPage ? filtered.length : 3;

    if (filtered.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; color:var(--text-muted); padding: 40px;">${t('noEpisodesCategory')}</p>`;
        return;
    }

    filtered.slice(0, limit).forEach((episode, index) => {
        const card = createPodcastCard(episode, index);
        grid.appendChild(card);
    });
}

function createPodcastCard(episode, indexInView) {
    const card = document.createElement('div');
    card.className = 'podcast-card';
    card.setAttribute('data-category', 'podcast');
    card.setAttribute('data-episode-id', episode.id || '');
    card.setAttribute('data-episode-title', episode.title || '');

    const lang = document.documentElement.lang || 'no';
    const pubDate = formatPodcastDate(episode.pubDate, lang);
    const thumbnail = episode.thumbnail || 'https://images.unsplash.com/photo-1478737270239-2f02b77ac6d5?w=400&h=400&fit=crop';

    // Get Firestore override data
    const dbData = typeof podcastTranscriptDataById !== 'undefined' ? podcastTranscriptDataById.get(episode.id) : null;
    
    let summary = '';
    let keyVerses = [];
    let discussionQuestions = [];

    if (dbData) {
        if (lang === 'no') {
            summary = (dbData.summary || dbData.description || '').trim();
            keyVerses = Array.isArray(dbData.keyVerses) ? dbData.keyVerses : [];
            discussionQuestions = Array.isArray(dbData.discussionQuestions) ? dbData.discussionQuestions : [];
        } else {
            const tr = dbData.translations?.[lang] || {};
            summary = (tr.summary || tr.description || dbData.summary || dbData.description || '').trim();
            keyVerses = Array.isArray(tr.keyVerses) ? tr.keyVerses : (Array.isArray(dbData.keyVerses) ? dbData.keyVerses : []);
            discussionQuestions = Array.isArray(tr.discussionQuestions) ? tr.discussionQuestions : (Array.isArray(dbData.discussionQuestions) ? dbData.discussionQuestions : []);
        }
    }

    const hasSummary = !!summary;
    const hasVerses = keyVerses.length > 0;
    const hasQuestions = discussionQuestions.length > 0;

    let accordionHtml = '';
    if (hasSummary || hasVerses || hasQuestions) {
        let leftColHtml = '';
        if (hasSummary) {
            leftColHtml += `
                <div style="margin-bottom: 24px;">
                    <h4 class="podcast-accordion-section-title summary-title">${t('summary')}</h4>
                    <p style="font-size: 14px; color: var(--text-dark); line-height: 1.5; margin: 0; opacity: 0.85;">${summary}</p>
                </div>
            `;
        }
        if (hasVerses) {
            leftColHtml += `
                <div>
                    <h4 class="podcast-accordion-section-title verses-title">${t('keyVerses')}</h4>
                    <div style="display: flex; flex-direction: column; gap: 16px;">
                        ${keyVerses.map(kv => `
                            <div class="podcast-verse-item">
                                <div class="podcast-verse-ref">${kv.reference}</div>
                                <blockquote class="podcast-verse-text">"${kv.text}"</blockquote>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        let rightColHtml = '';
        if (hasQuestions) {
            rightColHtml += `
                <div>
                    <h4 class="podcast-accordion-section-title questions-title">${t('discussionQuestions')}</h4>
                    <ol class="podcast-questions-list">
                        ${discussionQuestions.map((q, i) => `
                            <li class="podcast-question-item">
                                <span class="podcast-question-num">${i + 1}.</span>
                                <p class="podcast-question-text">${q}</p>
                            </li>
                        `).join('')}
                    </ol>
                </div>
            `;
        }

        accordionHtml = `
            <div class="podcast-accordion">
                <div class="podcast-accordion-content">
                    <div class="podcast-accordion-grid">
                        <!-- Left Column -->
                        <div style="display: flex; flex-direction: column; gap: 20px;">
                            ${leftColHtml || `<p style="font-size: 13.5px; color: var(--text-light); font-style: italic; margin: 0;">Ingen oppsummering tilgjengelig.</p>`}
                        </div>
                        <!-- Right Column -->
                        <div style="display: flex; flex-direction: column; gap: 20px;">
                            ${rightColHtml || `<p style="font-size: 13.5px; color: var(--text-light); font-style: italic; margin: 0;">Ingen diskusjonsspørsmål tilgjengelig.</p>`}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    const rowDescription = getPodcastRowDescription(episode.description);

    card.innerHTML = `
        <div class="podcast-row-main">
            <div class="podcast-row-artwork">
                <img src="${thumbnail}" alt="${episode.title}">
            </div>
            <div class="podcast-row-details">
                <span class="podcast-row-date">${pubDate}</span>
                <h3 class="podcast-row-title">${episode.title}</h3>
                <p class="podcast-row-meta">${[episode.author, episode.duration].filter(Boolean).join(' · ')}</p>
                ${rowDescription ? `<p class="podcast-row-description">${rowDescription}</p>` : ''}
                ${(hasSummary || hasVerses || hasQuestions) ? `
                    <button class="podcast-row-accordion-toggle" aria-expanded="false">
                        <span>${t('summaryAndKeyVerses')}</span>
                        <span class="material-symbols-outlined chevron-icon">expand_more</span>
                    </button>
                ` : ''}
            </div>
            <div class="podcast-row-actions">
                <a href="${episode.link}" target="_blank" class="podcast-row-external-link" title="Åpne i plattform">
                    <span class="material-symbols-outlined">open_in_new</span>
                </a>
                <button class="podcast-row-play-btn" data-audio="${episode.audioUrl}" title="${t('listenNow')}">
                    <i class="fas fa-play"></i>
                </button>
            </div>
        </div>
        ${accordionHtml}
    `;

    card.querySelectorAll('[data-audio]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (episode.audioUrl) {
                const queueIndex = currentEpisodeOrder.indexOf(episode);
                toggleAudio(episode.audioUrl, episode.title, thumbnail, btn, queueIndex, episode);
            }
        });
    });

    const toggleBtn = card.querySelector('.podcast-row-accordion-toggle');
    if (toggleBtn) {
        const content = card.querySelector('.podcast-accordion-content');
        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
            toggleBtn.setAttribute('aria-expanded', !isExpanded);
            if (isExpanded) {
                content.classList.remove('expanded');
            } else {
                content.classList.add('expanded');
            }
        });
    }

    return card;
}

/**
 * Audio Player Logikk
 */
function toggleAudio(url, title, thumbnail, btn, episodeIndex, episodeData) {
    let playerBar = document.getElementById('podcast-player-bar');
    if (!playerBar) createPlayerBar();

    const audio = document.getElementById('global-audio-element');
    const barTitle = document.querySelector('.player-info-title');
    const barImg = document.querySelector('.player-info-img');
    const fsTranscript = document.querySelector('.fullscreen-transcript');

    function loadEpisodeTranscript(transcriptEpisode, fsSummaryNode) {
        if (!fsTranscript || !transcriptEpisode || !transcriptEpisode.id) return;

        fsTranscript.innerHTML = '<p class="fs-muted" style="color: var(--text-light);">Ser etter transkripsjon...</p>';

        fetchPodcastTranscriptData(transcriptEpisode.id)
            .then(stored => {
                if (fsSummaryNode) {
                    fsSummaryNode.innerHTML = getEpisodeSummaryHtml(transcriptEpisode, stored);
                }

                const htmlText = stored && typeof stored.text === 'string' ? stored.text.trim() : '';
                const editorBlocks = stored?.content?.blocks;
                const blocksHtml = htmlText ? '' : convertEditorJsBlocksToHtml(editorBlocks);
                const transcriptHtml = htmlText || blocksHtml;

                if (transcriptHtml) {
                    fsTranscript.innerHTML = getFormattedTranscriptHtml(transcriptHtml);
                } else {
                    fsTranscript.innerHTML = '<p class="fs-muted" style="color: var(--text-light);">Ingen teksting er tilgjengelig for denne episoden.</p>';
                }
            })
            .catch(err => {
                console.error('Feil ved henting av transkripsjon:', err);
                fsTranscript.innerHTML = '<p class="fs-muted" style="color: var(--text-light);">Ingen teksting er tilgjengelig for denne episoden.</p>';
            });
    }

    if (currentAudio === url) {
        if (episodeData) currentEpisodeData = episodeData;
        if (currentEpisodeData) {
            loadEpisodeTranscript(currentEpisodeData, document.querySelector('.fullscreen-summary'));
        }

        if (audio.paused) { audio.play(); updatePlayIcons(true, btn); }
        else { audio.pause(); updatePlayIcons(false, btn); }
    } else {
        currentAudio = url;
        currentEpisodeData = episodeData || null;
        if (typeof episodeIndex === 'number' && episodeIndex >= 0) {
            currentEpisodeIndex = episodeIndex;
        }
        audio.src = url;
        barTitle.textContent = title;
        barImg.src = thumbnail;
        barImg.style.display = thumbnail ? '' : 'none';
        
        const fsTitle = document.querySelector('.fullscreen-title');
        const fsSummary = document.querySelector('.fullscreen-summary');
        const fsArtwork = document.querySelector('.fullscreen-artwork');
        
        if (fsTitle && episodeData) {
            fsTitle.textContent = title;
            if (fsArtwork) fsArtwork.src = thumbnail;
            if (fsSummary) {
                fsSummary.innerHTML = getEpisodeSummaryHtml(episodeData);
            }
            loadEpisodeTranscript(episodeData, fsSummary);
        }

        audio.play();
        document.getElementById('podcast-player-bar').classList.add('active');
        updatePlayIcons(true, btn);
    }
}

function updatePlayIcons(isPlaying, activeBtn) {
    document.querySelectorAll('.play-btn-circle i, .btn-play-internal i, .player-control-play i, .podcast-row-play-btn i').forEach(i => {
        i.className = 'fas fa-play';
    });
    if (isPlaying) {
        if (activeBtn) {
            const icon = activeBtn.querySelector('i');
            if (icon) icon.className = 'fas fa-pause';
        }
        const barPlayIcon = document.querySelector('.player-control-play i');
        if (barPlayIcon) barPlayIcon.className = 'fas fa-pause';
    }
}

function applyFullscreenPlayerLayout(bar) {
    const fsOverlay = bar.querySelector('#podcast-fullscreen-overlay');
    const fsXCloseBtn = bar.querySelector('.fs-x-close-btn');
    const fsHeader = bar.querySelector('.fs-header');
    const fsContent = bar.querySelector('.fs-scrollable-content');
    const fsArtworkContainer = bar.querySelector('.fs-artwork-container');
    const fsArtwork = bar.querySelector('.fullscreen-artwork');
    const fsTitle = bar.querySelector('.fullscreen-title');
    const fsSections = bar.querySelectorAll('.fs-summary-container, .fs-transcript-container');
    const fsSectionTitles = bar.querySelectorAll('.fs-section-title');
    const fsTranscriptHeader = bar.querySelector('.fs-transcript-header');
    const fsSearchWrap = bar.querySelector('.fs-transcript-search-wrap');
    const fsSearchInput = bar.querySelector('#fs-transcript-search');

    const isSmallScreen = window.innerWidth < 768;

    // Injisere CSS for transkripsjon-funksjonalitet
    if (!document.getElementById('fs-player-extra-styles')) {
        const style = document.createElement('style');
        style.id = 'fs-player-extra-styles';
        style.textContent = `
            .ts-link {
                background: #f1f5f9;
                border: 1px solid #e2e8f0;
                color: #0F172A;
                padding: 2px 8px;
                border-radius: 6px;
                font-size: 0.9em;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.2s ease;
                display: inline-flex;
                align-items: center;
                margin: 0 4px;
                vertical-align: middle;
            }
            .ts-link:hover {
                background: #d17d39;
                color: #fff;
                border-color: #bd4f2a;
                transform: translateY(-1px);
            }
            .fs-transcript-search-wrap {
                position: relative;
                flex: 1;
                max-width: 300px;
                display: flex;
                align-items: center;
            }
            .fs-transcript-search-wrap i {
                position: absolute;
                left: 12px;
                color: #94a3b8;
                font-size: 14px;
            }
            #fs-transcript-search {
                width: 100%;
                padding: 10px 12px 10px 36px;
                border: 1.5px solid #e2e8f0;
                border-radius: 10px;
                font-size: 14px;
                font-family: inherit;
                outline: none;
                transition: all 0.2s ease;
                background: #fff;
            }
            #fs-transcript-search:focus {
                border-color: #d17d39;
                box-shadow: 0 0 0 4px rgba(209, 125, 57, 0.1);
            }
            .search-highlight {
                background: #fef08a;
                color: #854d0e;
                padding: 0 2px;
                border-radius: 2px;
                font-weight: 600;
            }
            .search-highlight.current {
                background: #f97316;
                color: #fff;
            }
            @media (max-width: 600px) {
                .fs-transcript-header {
                    flex-direction: column;
                    align-items: flex-start !important;
                    gap: 12px !important;
                }
                .fs-transcript-search-wrap {
                    max-width: 100%;
                    width: 100%;
                }
            }
        `;
        document.head.appendChild(style);
    }

    const xCloseTopOffset = isSmallScreen
        ? 'max(6px, env(safe-area-inset-top))'
        : 'max(14px, env(safe-area-inset-top))';
    const xCloseRightOffset = isSmallScreen
        ? 'max(10px, env(safe-area-inset-right))'
        : 'max(16px, env(safe-area-inset-right))';

    Object.assign(fsOverlay.style, {
        position: 'fixed',
        top: '100vh',
        left: '0',
        width: '100vw',
        height: '100vh',
        background: '#fff',
        zIndex: '26000',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'top 0.4s cubic-bezier(0.19, 1, 0.22, 1)'
    });

    Object.assign(fsXCloseBtn.style, {
        position: 'absolute',
        top: xCloseTopOffset,
        right: xCloseRightOffset,
        width: '46px',
        height: '46px',
        borderRadius: '999px',
        border: '1px solid rgba(15, 23, 42, 0.12)',
        background: 'rgba(255, 255, 255, 0.96)',
        color: '#26384c',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '18px',
        zIndex: '26002',
        boxShadow: '0 10px 28px rgba(15, 23, 42, 0.16)'
    });

    if (fsHeader) {
        Object.assign(fsHeader.style, {
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '18px 20px',
            background: '#f8f9fa',
            borderBottom: '1px solid #eee',
            flex: '0 0 auto'
        });
    }

    Object.assign(fsContent.style, {
        flex: '1 1 auto',
        overflowY: 'auto',
        width: '100%',
        maxWidth: '860px',
        margin: '0 auto',
        padding: 'clamp(24px, 5vw, 42px) clamp(15px, 4vw, 24px) 110px',
        boxSizing: 'border-box'
    });

    Object.assign(fsArtworkContainer.style, {
        width: '100%',
        maxWidth: '300px',
        margin: '0 auto 30px',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)'
    });

    Object.assign(fsArtwork.style, {
        display: 'block',
        width: '100%',
        aspectRatio: '1 / 1',
        objectFit: 'cover'
    });

    Object.assign(fsTitle.style, {
        margin: '0 auto 38px',
        maxWidth: '15ch',
        color: '#26384c',
        fontSize: 'clamp(2rem, 5vw, 3rem)',
        fontWeight: '800',
        lineHeight: '1.12',
        letterSpacing: '0',
        textAlign: 'center'
    });

    fsSections.forEach(section => {
        Object.assign(section.style, {
            marginBottom: '28px',
            background: '#fcfcfc',
            padding: 'clamp(24px, 4vw, 36px)',
            borderRadius: '14px',
            border: '1px solid #edf1f4',
            boxShadow: '0 14px 34px rgba(15, 23, 42, 0.06)'
        });
    });

    fsSectionTitles.forEach(title => {
        Object.assign(title.style, {
            display: 'inline-block',
            margin: '0 0 18px',
            paddingBottom: '5px',
            borderBottom: '2px solid #d17d39',
            color: '#26384c',
            fontSize: '1.25rem',
            fontWeight: '800'
        });
    });

    if (fsTranscriptHeader) {
        Object.assign(fsTranscriptHeader.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '18px'
        });
    }
}

function createPlayerBar() {
    const bar = document.createElement('div');
    bar.id = 'podcast-player-bar';
    bar.innerHTML = `
        <div class="player-container">
            <audio id="global-audio-element"></audio>
            <div class="player-info" id="player-info-toggle" style="cursor: pointer;" title="Vis i fullskjerm">
                <img src="" class="player-info-img" style="display:none;">
                <div class="player-info-text"><span class="player-info-title">${t('selectEpisode')}</span></div>
            </div>
            <div class="player-controls">
                <button class="player-control-btn player-control-prev" title="${t('prevEpisode')}"><i class="fas fa-step-backward"></i></button>
                <button class="player-control-btn player-control-play"><i class="fas fa-play"></i></button>
                <button class="player-control-btn player-control-next" title="${t('nextEpisode')}"><i class="fas fa-step-forward"></i></button>
            </div>
            <div class="player-progress-container">
                <span class="time-current">0:00</span>
                <div class="player-progress-bar"><div class="player-progress-fill"></div></div>
                <span class="time-total">0:00</span>
            </div>
            <div class="player-extra">
                <button class="player-control-btn player-expand" title="Fullskjerm lesing"><i class="fas fa-expand"></i></button>
                <button class="player-control-btn player-speed" title="${t('playbackSpeed')}">1x</button>
            </div>
        </div>
        <div id="podcast-fullscreen-overlay" class="podcast-fullscreen-overlay">
            <button class="fs-x-close-btn" type="button" aria-label="Lukk fullskjerm">
                <i class="fas fa-times" aria-hidden="true"></i>
            </button>
            <div class="fs-scrollable-content">
                <div class="fs-artwork-container">
                    <img src="" class="fullscreen-artwork">
                </div>
                <h2 class="fullscreen-title">Velg en episode</h2>
                <div class="fs-summary-container">
                    <h3 class="fs-section-title">Oppsummering</h3>
                    <div class="fullscreen-summary"></div>
                </div>
                <div class="fs-transcript-container">
                    <div class="fs-transcript-header">
                        <h3 class="fs-section-title" style="margin:0;">Teksting</h3>
                        <div class="fs-transcript-search-wrap">
                            <i class="fas fa-search"></i>
                            <input type="text" id="fs-transcript-search" placeholder="Søk i tekstingen...">
                        </div>
                    </div>
                    <div class="fullscreen-transcript">
                        <p class="fs-muted" style="color: var(--text-light);">Ingen teksting er tilgjengelig for denne episoden.</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(bar);
    applyFullscreenPlayerLayout(bar);

    const audio = document.getElementById('global-audio-element');
    const playBtn = bar.querySelector('.player-control-play');
    const progressFill = bar.querySelector('.player-progress-fill');
    const progressBar = bar.querySelector('.player-progress-bar');
    const prevBtn = bar.querySelector('.player-control-prev');
    const nextBtn = bar.querySelector('.player-control-next');
    const speedBtn = bar.querySelector('.player-speed');
    const expandBtn = bar.querySelector('.player-expand');
    const infoToggle = bar.querySelector('#player-info-toggle');
    const playerContainer = bar.querySelector('.player-container');
    const fsOverlay = bar.querySelector('#podcast-fullscreen-overlay');
    const fsXCloseBtn = bar.querySelector('.fs-x-close-btn');

    function openFs() {
        // Hide everything except the player bar and fullscreen overlay
        document.querySelectorAll('header, nav, aside, .sidebar, [role="navigation"], .chat-widget, .chatbot, .fab').forEach(el => {
            if (el && el !== bar && !el.closest('#podcast-player-bar')) {
                el.style.display = 'none';
                el.setAttribute('data-fs-hidden', 'true');
            }
        });

        // Keep the regular player bar visible above the fullscreen transcript view.
        Object.assign(playerContainer.style, {
            position: 'fixed',
            left: '0',
            right: '0',
            bottom: '0',
            zIndex: '26003',
            background: '#fff',
            boxShadow: '0 -5px 25px rgba(0, 0, 0, 0.15)',
            borderTop: '1px solid rgba(15, 23, 42, 0.08)',
            paddingTop: '10px',
            paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))'
        });
        bar.classList.add('active');
        fsOverlay.classList.add('active');
        fsOverlay.style.top = '0';
        fsOverlay.style.zIndex = '26002';
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
    }
    
    function closeFs() {
        // Restore hidden elements
        document.querySelectorAll('[data-fs-hidden="true"]').forEach(el => {
            el.style.display = '';
            el.removeAttribute('data-fs-hidden');
        });

        playerContainer.style.position = '';
        playerContainer.style.left = '';
        playerContainer.style.right = '';
        playerContainer.style.bottom = '';
        playerContainer.style.zIndex = '';
        playerContainer.style.background = '';
        playerContainer.style.boxShadow = '';
        playerContainer.style.borderTop = '';
        playerContainer.style.paddingTop = '';
        playerContainer.style.paddingBottom = '';
        fsOverlay.classList.remove('active');
        fsOverlay.style.top = '100vh';
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
    }

    infoToggle.addEventListener('click', openFs);
    if(expandBtn) expandBtn.addEventListener('click', () => {
        if (fsOverlay.classList.contains('active')) closeFs();
        else openFs();
    });
    if (fsXCloseBtn) fsXCloseBtn.addEventListener('click', closeFs);

    // Keyboard escape to close fullscreen
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && fsOverlay.classList.contains('active')) {
            closeFs();
        }
    });

    const fsSearchInput = bar.querySelector('#fs-transcript-search');
    const fsTranscriptBody = bar.querySelector('.fullscreen-transcript');

    if (fsSearchInput && fsTranscriptBody) {
        fsSearchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            const paragraphs = fsTranscriptBody.querySelectorAll('p, h4');
            
            paragraphs.forEach(p => {
                const text = p.textContent;
                if (!query) {
                    p.innerHTML = p.getAttribute('data-original-html') || p.innerHTML;
                    return;
                }
                
                if (!p.hasAttribute('data-original-html')) {
                    p.setAttribute('data-original-html', p.innerHTML);
                }

                const originalHtml = p.getAttribute('data-original-html');
                // Vi må være forsiktige med å ikke ødelegge HTML-tags (som ts-link) når vi søker.
                // En enkel måte er å bare søke i textContent hvis det er en match, men vi vil highlighte.
                if (text.toLowerCase().includes(query)) {
                    const regex = new RegExp(`(${query})`, 'gi');
                    // Vi highlighter bare i selve teksten, unngår å ødelegge buttons
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = originalHtml;
                    
                    const walk = document.createTreeWalker(tempDiv, NodeFilter.SHOW_TEXT, null, false);
                    let node;
                    const nodesToReplace = [];
                    while(node = walk.nextNode()) {
                        if (node.textContent.toLowerCase().includes(query)) {
                            nodesToReplace.push(node);
                        }
                    }
                    
                    nodesToReplace.forEach(textNode => {
                        const span = document.createElement('span');
                        span.innerHTML = textNode.textContent.replace(regex, '<span class="search-highlight">$1</span>');
                        textNode.replaceWith(span);
                    });
                    
                    p.innerHTML = tempDiv.innerHTML;
                } else {
                    p.innerHTML = originalHtml;
                }
            });
        });
    }

    // Delegert klikk-håndtering for tidsstempler
    fsTranscriptBody.addEventListener('click', (e) => {
        const tsBtn = e.target.closest('.ts-link');
        if (tsBtn) {
            const timeStr = tsBtn.getAttribute('data-time');
            if (timeStr) {
                const parts = timeStr.split(':').map(Number).reverse();
                let secs = 0;
                if (parts[0]) secs += parts[0];
                if (parts[1]) secs += parts[1] * 60;
                if (parts[2]) secs += parts[2] * 3600;
                
                audio.currentTime = secs;
                audio.play();
                updatePlayIcons(true);
            }
        }
    });

    playBtn.addEventListener('click', () => {
        if (audio.paused) { audio.play(); updatePlayIcons(true); }
        else { audio.pause(); updatePlayIcons(false); }
    });

    if (progressBar) {
        progressBar.addEventListener('click', (e) => {
            if (!audio.duration) return;
            const rect = progressBar.getBoundingClientRect();
            const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
            audio.currentTime = ratio * audio.duration;
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => playEpisodeRelative(-1));
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => playEpisodeRelative(1));
    }

    if (speedBtn) {
        const speeds = [1, 1.25, 1.5, 2];
        let idx = 0;
        speedBtn.addEventListener('click', () => {
            idx = (idx + 1) % speeds.length;
            const rate = speeds[idx];
            audio.playbackRate = rate;
            speedBtn.textContent = rate + 'x';
        });
    }

    audio.addEventListener('timeupdate', () => {
        const percent = (audio.currentTime / audio.duration) * 100;
        progressFill.style.width = percent + '%';
        bar.querySelector('.time-current').textContent = formatTime(audio.currentTime);
    });

    audio.addEventListener('loadedmetadata', () => {
        bar.querySelector('.time-total').textContent = formatTime(audio.duration);
    });
}

function playEpisodeRelative(delta) {
    if (!currentEpisodeOrder || currentEpisodeOrder.length === 0) return;
    if (currentEpisodeIndex < 0) return;

    let newIndex = currentEpisodeIndex + delta;
    if (newIndex < 0 || newIndex >= currentEpisodeOrder.length) return;

    playEpisodeAtIndex(newIndex);
}

function playEpisodeAtIndex(index) {
    const episode = currentEpisodeOrder[index];
    if (!episode) return;
    currentEpisodeIndex = index;

    // Finn en tilhørende knapp for å oppdatere ikonene
    let btn = document.querySelector(`.btn-play-internal[data-audio="${episode.audioUrl}"]`);
    if (!btn) {
        btn = document.querySelector(`.play-btn-circle[data-audio="${episode.audioUrl}"]`);
    }

    const thumbnail = episode.thumbnail || '';
    toggleAudio(episode.audioUrl, episode.title, thumbnail, btn, index, episode);
}

function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// Hjelpefunksjoner for YouTube playlists
function parsePlaylists(raw) {
    if (!raw) return [];
    return raw.split('\n').map(line => {
        const parts = line.split(':');
        if (parts.length < 2) return null;

        const name = parts[0].trim();
        let idPart = parts.slice(1).join(':').trim();

        // Tillat at brukeren limer inn hele YouTube-playlist-URLer
        // Eksempler:
        //  - https://www.youtube.com/playlist?list=PLxxxx
        //  - https://youtube.com/playlist?list=PLxxxx&si=...
        if (idPart.includes('http')) {
            try {
                const urlObj = new URL(idPart);
                const listParam = urlObj.searchParams.get('list');
                if (listParam) {
                    idPart = listParam;
                }
            } catch (e) {
                const match = idPart.match(/[?&]list=([^&]+)/);
                if (match && match[1]) {
                    idPart = match[1];
                }
            }
        } else {
            const match = idPart.match(/[?&]list=([^&]+)/);
            if (match && match[1]) {
                idPart = match[1];
            }
        }

        if (!name || !idPart) return null;
        return { name, id: idPart };
    }).filter(pl => pl);
}

async function renderPlaylistSection(playlist, container) {
    const section = document.createElement('div');
    section.innerHTML = `<h3 style="margin-top:40px">${playlist.name}</h3><div class="media-grid" id="pl-${playlist.id}"></div>`;
    container.appendChild(section);
}
