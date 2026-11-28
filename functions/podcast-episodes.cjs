// Podkasten til His Kingdom Ministry (Spotify/Anchor) til appen.
// Leser RSS-strømmen og lagrer episodene med lydfil i content/podcast_episodes, som alle kan lese.
const { parseStringPromise } = require('xml2js');

const FEED_URL = 'https://anchor.fm/s/f7a13dec/podcast/rss';

const text = v => (Array.isArray(v) ? text(v[0]) : typeof v === 'object' && v ? (v._ ?? '') : String(v ?? '')).trim();

/** «01:02:03», «62:03» eller sekunder til sekunder. */
function parseItunesDuration(value) {
  const s = text(value);
  if (/^\d+$/.test(s)) return Number(s);
  const parts = s.split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((sum, n) => sum * 60 + n, 0);
}

const stripHtml = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function fetchPodcastEpisodes({ fetchImpl = fetch } = {}) {
  const res = await fetchImpl(FEED_URL);
  if (!res.ok) throw new Error(`Podkast-RSS ${res.status}`);
  const xml = await res.text();
  const doc = await parseStringPromise(xml);
  const channel = doc?.rss?.channel?.[0] || {};
  const showImage = channel['itunes:image']?.[0]?.$?.href || text(channel.image?.[0]?.url);
  const episodes = (channel.item || []).flatMap(item => {
    const audio = item.enclosure?.[0]?.$?.url;
    if (!audio || !/^https:\/\//i.test(audio)) return [];
    const guid = text(item.guid) || audio;
    return [{
      id: guid.replace(/[^\w-]/g, '').slice(-40) || String(Math.abs([...guid].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))),
      title: text(item.title).slice(0, 300),
      description: stripHtml(text(item.description) || text(item['itunes:summary'])).slice(0, 1500),
      publishedAt: text(item.pubDate) ? new Date(text(item.pubDate)).toISOString() : null,
      audioUrl: audio,
      image: item['itunes:image']?.[0]?.$?.href || showImage || '',
      seconds: parseItunesDuration(item['itunes:duration']),
    }];
  });
  return {
    title: text(channel.title) || 'His Kingdom Ministry',
    image: showImage || '',
    episodes: episodes.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt))),
  };
}

async function syncPodcastEpisodes({ db, Timestamp, fetchImpl }) {
  const { title, image, episodes } = await fetchPodcastEpisodes({ fetchImpl });
  let items = episodes;
  if (JSON.stringify(items).length > 850000) items = episodes.map(e => ({ ...e, description: e.description.slice(0, 300) }));
  await db.collection('content').doc('podcast_episodes').set({
    feedUrl: FEED_URL, title, image, items, count: items.length, updatedAt: Timestamp.now(),
  });
  return items.length;
}

module.exports = { FEED_URL, parseItunesDuration, fetchPodcastEpisodes, syncPodcastEpisodes };
