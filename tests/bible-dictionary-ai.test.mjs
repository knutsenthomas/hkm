import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// Lokal etterligning av Claude-API-et: ingen ekte kall og ingen kostnad.
let reply;
const calls = [];
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => { body += chunk; });
  req.on('end', () => {
    calls.push({ url: req.url, auth: req.headers.authorization, key: req.headers['x-api-key'], body: JSON.parse(body) });
    const { status = 200, text = '', stop = 'end_turn' } = reply(JSON.parse(body));
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(status === 200
      ? { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: stop, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text }] }
      : { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low' } }));
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
process.env.ANTHROPIC_API_KEY = 'test-only';
process.env.AI_GATEWAY_BASE_URL = process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${server.address().port}`;

// Firestore og andre nettkall holdes utenfor testen; lagring til hurtiglageret telles.
const realFetch = globalThis.fetch;
let writes = 0;
let cached = null;
globalThis.fetch = async (url, options) => {
  if (String(url).startsWith(process.env.ANTHROPIC_BASE_URL)) return realFetch(url, options);
  if (String(url).includes('bible_dictionary_cache')) {
    if (options?.method === 'PATCH') { writes += 1; return new Response('{}'); }
    return cached ? Response.json({ fields: cached }) : new Response('{}', { status: 404 });
  }
  return new Response('{}', { status: 404 });
};
const { default: handler } = await import('../api/bible.js');
test.after(() => server.close());

async function lookup(query, headers = {}) {
  calls.length = 0; writes = 0;
  const out = {};
  const res = { setHeader() {}, status(code) { out.status = code; return res; }, json(data) { out.data = data; return res; }, end() {} };
  await handler({ method: 'GET', url: `/api/bible/dictionary?${new URLSearchParams(query)}`, headers: { host: 'x', ...headers } }, res);
  return out;
}
const entry = { word: 'pakt', definition: 'En <b>pakt</b>', category: 'Begrep', contextualNote: 'n', extendedAnalysis: '', originalWords: [], crossReferences: [] };

test('ordboken spør Claude Haiku og lagrer svaret', async () => {
  reply = () => ({ text: JSON.stringify(entry) });
  const { status, data } = await lookup({ word: 'paktsfolk', lang: 'no' });
  assert.equal(status, 200);
  assert.equal(data.category, 'Begrep');
  assert.ok(!data.definition.includes('<'));
  assert.equal(calls[0].url, '/v1/messages');
  assert.equal(calls[0].body.model, 'claude-haiku-5-5');
  assert.equal(calls[0].body.output_config.format.type, 'json_schema');
  assert.equal(writes, 1);
});

test('AI gir bare henvisninger, aldri verstekst', async () => {
  const good = { book: '1 Peter', chapter: 2, from: 9, to: 10 };
  reply = () => ({ text: JSON.stringify({ ...entry, crossReferences: [good, good, { book: 'John', chapter: 3, from: 16, to: 0 }, { book: 'John', chapter: 0, from: 1, to: 1 }] }) });
  const { data } = await lookup({ word: 'paktsfolk', lang: 'no' });
  assert.deepEqual(data.crossReferences, [
    { book: 60, chapter: 2, from: 9, to: 10, ref: '1 Peter 2:9-10' },
    { book: 43, chapter: 3, from: 16, to: 16, ref: 'John 3:16' },
  ]);
  assert.equal(calls[0].body.output_config.format.schema.properties.crossReferences.items.properties.text, undefined);
});

test('tom konto gir en vennlig melding som ikke lagres', async () => {
  reply = () => ({ status: 400 });
  const { status, data } = await lookup({ word: 'zzukjent', lang: 'no' });
  assert.equal(status, 200);
  assert.match(data.definition, /Prøv gjerne igjen/);
  assert.equal(writes, 0);
});

test('avkuttet svar lagres ikke', async () => {
  reply = () => ({ text: '{"word":"x', stop: 'max_tokens' });
  await lookup({ word: 'zzukjent', lang: 'no' });
  assert.equal(writes, 0);
});

test('gamle lagrede feilsvar hentes på nytt fra AI', async () => {
  cached = { contextualNote: { stringValue: 'Søk uten treff.' }, definition: { stringValue: 'gammel' } };
  reply = () => ({ text: JSON.stringify(entry) });
  const { data } = await lookup({ word: 'paktsfolk', lang: 'no' });
  cached = null;
  assert.equal(data.category, 'Begrep');
});

test('reservetekst fra Easton oversettes av Claude', async () => {
  reply = (body) => (body.output_config.format ? { status: 400 } : { text: 'Oversatt tekst' });
  const { data } = await lookup({ word: 'abaddon', lang: 'es' });
  assert.equal(data.definition, 'Oversatt tekst');
  assert.equal(writes, 0);
});

test('uten nøkkel går kallet via Vercel AI Gateway', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  reply = () => ({ text: JSON.stringify(entry) });
  const { data } = await lookup({ word: 'paktsfolk', lang: 'no' }, { 'x-vercel-oidc-token': 'tok' });
  assert.equal(data.category, 'Begrep');
  assert.equal(calls[0].body.model, 'anthropic/claude-haiku-5.5');
  assert.equal(calls[0].auth, 'Bearer tok');
  assert.equal(calls[0].key, undefined);
});
