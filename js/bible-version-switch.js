// The public catalogue currently exposes two editions that cannot be served
// faithfully: NOR1921 is mapped to DNB in api/bible.js; the NVI provider
// returns a removal notice instead of scripture. Keep both visible but disabled.
const unavailable = new Set(['NOR1921', 'NVI']);
export function canSelectBibleVersion(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(id) && !unavailable.has(id);
}

export async function prepareBibleVersion(reader, id, fetcher = fetch, signal) {
  if (!canSelectBibleVersion(id) || !(reader.bibles || []).some(b => b.id === id)) {
    throw new Error('Unsupported Bible version');
  }
  const bookId = String(reader.selectedBookId || '');
  const chapterId = String(reader.selectedChapterId || '');
  if (!/^\d+$/.test(bookId) || !new RegExp('^' + bookId + '_[1-9]\\d*$').test(chapterId)) {
    throw new Error('No valid current chapter');
  }
  const origin = '/api/bible/bibles/' + encodeURIComponent(id);
  async function data(url) {
    const response = await fetcher(url, { signal });
    if (!response.ok) throw new Error('Bible API error: ' + response.status);
    return (await response.json()).data;
  }
  const [books, chapters, chapter] = await Promise.all([
    data(origin + '/books'),
    data(origin + '/books/' + bookId + '/chapters'),
    data(origin + '/chapters/' + chapterId)
  ]);
  if (signal?.aborted) throw new Error('Version switch cancelled');
  if (!Array.isArray(books) || !books.some(b => String(b.id) === bookId)
      || !Array.isArray(chapters) || !chapters.some(c => String(c.id) === chapterId)
      || typeof chapter?.content !== 'string' || !chapter.content.trim()
      || !Array.isArray(chapter.verses) || !chapter.verses.length) {
    throw new Error('Current chapter unavailable in this Bible version');
  }
  return { id, bookId, chapterId, books, chapters, chapter };
}
