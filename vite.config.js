import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';
import react from '@vitejs/plugin-react';

function shouldUseSharedSiteShell(pathname, html) {
    const normalizedPath = (pathname || '').replace(/\\/g, '/');
    const filename = normalizedPath.split('/').pop() || '';
    const excludedDirectory = /\/(?:admin|minside|public)\//.test(normalizedPath);
    const excludedUtilityPage = /^(?:seed|test|verify|restore)[-_]/.test(filename);
    const optedOut = /data-site-shell=(?:"off"|'off')/.test(html);

    return !excludedDirectory && !excludedUtilityPage && !optedOut;
}

const focusInteractionPlugin = {
    name: 'hkm-shared-focus-interaction',
    transformIndexHtml: {
        order: 'pre',
        handler(html) {
            if (html.includes('/js/focus-interaction.js')) return html;
            return [{ tag: 'script', attrs: { type: 'module', src: '/js/focus-interaction.js' }, injectTo: 'head-prepend' }];
        }
    }
};

// Sentry feilovervåking: lasteren henter SDK-en først ved en feil (kun feil, ingen replay/sporing).
const sentryLoaderPlugin = {
    name: 'hkm-sentry-loader',
    transformIndexHtml: {
        order: 'pre',
        handler(html) {
            if (html.includes('sentry-cdn.com')) return html;
            return [{ tag: 'script', attrs: { src: 'https://js-de.sentry-cdn.com/979758a0679408076a7dbbb384e79b83.min.js', crossorigin: 'anonymous' }, injectTo: 'head-prepend' }];
        }
    }
};

const sharedSiteShellPlugin = {
    name: 'hkm-shared-site-shell',
    transformIndexHtml: {
        order: 'pre',
        handler(html, context) {
            if (!shouldUseSharedSiteShell(context.path, html)) {
                if (/\/minside\//.test(context.path)) return [{ tag: 'script', attrs: { src: 'https://hub.tk-design.no/api/consent/hiskingdomministry-no.js', 'data-private': 'true' }, injectTo: 'head-prepend' }];
                return html;
            }

            const tags = [{ tag: 'script', attrs: { src: 'https://hub.tk-design.no/api/consent/hiskingdomministry-no.js' }, injectTo: 'head-prepend' }, {
                tag: 'script',
                attrs: {
                    type: 'module',
                    src: '/js/site-shell.js'
                },
                injectTo: 'head-prepend'
            }];

            if (!/href=(?:"[^"]*styles\.css(?:\?[^"]*)?"|'[^']*styles\.css(?:\?[^']*)?')/.test(html)) {
                tags.push({
                    tag: 'link',
                    attrs: {
                        rel: 'stylesheet',
                        href: '/styles.css'
                    },
                    injectTo: 'head-prepend'
                });
            }

            if (!html.includes('font-awesome')) {
                tags.push({
                    tag: 'link',
                    attrs: {
                        rel: 'stylesheet',
                        href: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
                    },
                    injectTo: 'head-prepend'
                });
            }

            if (!html.includes('Material+Symbols+Outlined')) {
                tags.push({
                    tag: 'link',
                    attrs: {
                        rel: 'stylesheet',
                        href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&display=block'
                    },
                    injectTo: 'head-prepend'
                });
            }

            // Felles typografi (ikke forsiden)
            const isFront = /(?:^|\/)(?:en\/|es\/)?index\.html$/.test((context.path || '').replace(/\\/g, '/'));
            if (!html.includes('/css/typography.css')) {
                tags.push({ tag: 'link', attrs: { rel: 'stylesheet', href: '/css/typography.css' }, injectTo: 'head' });
            }

            // Lys toppflate på undersider (ikke forsiden)
            if (!isFront && !html.includes('/css/hero-band.css')) {
                tags.push({ tag: 'link', attrs: { rel: 'stylesheet', href: '/css/hero-band.css' }, injectTo: 'head' });
                tags.push({ tag: 'script', attrs: { type: 'module', src: '/js/hero-band.js' }, injectTo: 'head' });
            }

            return tags;
        }
    }
};

function getHtmlEntries(dir, entries = {}) {
    const files = fs.readdirSync(dir);
    files.forEach(file => {
        const filePath = resolve(dir, file);
        const stats = fs.statSync(filePath);
        if (stats.isDirectory()) {
            if (!['node_modules', '.git', '.vercel', 'public', 'dist', 'functions', 'hkm-wordpress-theme', 'wishon', 'stitch'].includes(file)) {
                getHtmlEntries(filePath, entries);
            }
        } else if (file.endsWith('.html')) {
            const relPath = filePath.replace(resolve(__dirname), '').replace(/^\//, '');
            const name = relPath.replace(/\.html$/, '').replace(/\//g, '_');
            entries[name] = resolve(__dirname, relPath);
        }
    });
    return entries;
}

export default defineConfig({
    plugins: [sentryLoaderPlugin, focusInteractionPlugin, sharedSiteShellPlugin, react()],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'admin/js')
        }
    },
    server: {
        proxy: {
            '/api/facebook-feed': {
                target: 'http://127.0.0.1:5001/his-kingdom-ministry/us-central1/facebookFeed',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api\/facebook-feed/, '')
            }
        }
    },
    build: {
        rollupOptions: {
            input: getHtmlEntries(__dirname),
            output: {
                manualChunks(id) {
                    if (id.includes('js/cookie-consent.js')) {
                        return 'cookie-consent-only';
                    }
                    if (id.includes('node_modules')) {
                        if (id.includes('firebase')) {
                            return 'vendor-firebase';
                        }
                        if (id.includes('react') || id.includes('scheduler')) {
                            return 'vendor-react';
                        }
                        return 'vendor-common';
                    }
                }
            }
        }
    }
});
