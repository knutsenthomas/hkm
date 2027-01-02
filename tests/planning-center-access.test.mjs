import test from 'node:test';
import assert from 'node:assert/strict';

process.env.PLANNING_CENTER_APP_ID = 'test';
process.env.PLANNING_CENTER_SECRET = 'test';
const people = (await import('../api/pco-people.js')).default;
const courses = (await import('../api/pco-courses.js')).default;

const jwt = mfa => `h.${Buffer.from(JSON.stringify({ firebase: mfa ? { sign_in_second_factor: 'totp' } : {} })).toString('base64url')}.s`;
let world;
let pco;
const json = (status, body) => new Response(JSON.stringify(body), { status });
globalThis.fetch = async (url, options = {}) => {
  url = String(url);
  if (url.includes('identitytoolkit')) return world.account ? json(200, { users: [world.account] }) : json(400, { error: {} });
  if (new URL(url).hostname === 'firestore.googleapis.com') return json(world.firestore, {});
  assert.match(url, /planningcenteronline/);
  pco.push({ url, method: options.method || 'GET', body: options.body });
  const person = { id: '7', attributes: { name: 'Hemmelig Person', birthdate: '1980-01-01' } };
  if ((options.method || 'GET') === 'POST') return json(200, { data: person });
  return json(200, { meta: { total_count: 42 }, data: url.includes('per_page') ? [person] : [] });
};
async function call(handler, { method = 'GET', token, body } = {}) {
  pco = [];
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(s) { this.code = s; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
  await handler({ method, body, headers: token ? { authorization: `Bearer ${token}` } : {} }, res);
  return res;
}
const member = { localId: 'u1', email: 'medlem@example.org', emailVerified: true };

test('uinnlogget får verken lese eller skrive personer', async () => {
  world = {};
  for (const request of [{}, { method: 'POST', body: { firstName: 'A' } }, { method: 'POST', body: { contacts: [] } }, { token: jwt(true) }]) {
    const res = await call(people, request);
    assert.equal(res.code, 401);
    assert.equal(pco.length, 0);
  }
});
test('vanlig medlem avvises fra liste og masseoverføring', async () => {
  world = { account: member, firestore: 403 };
  for (const request of [{}, { method: 'POST', body: { contacts: [{ firstName: 'A' }] } }]) {
    assert.equal((await call(people, { ...request, token: jwt(true) })).code, 403);
    assert.equal(pco.length, 0);
  }
});
test('administrator uten tofaktor eller bekreftet e-post avvises', async () => {
  world = { account: member, firestore: 404 };
  assert.equal((await call(people, { token: jwt(false) })).code, 403);
  world = { account: { ...member, emailVerified: false }, firestore: 404 };
  assert.equal((await call(people, { token: jwt(true) })).code, 403);
});
test('administrator får antall, ikke personer', async () => {
  world = { account: member, firestore: 404 };
  const res = await call(people, { token: jwt(true) });
  assert.deepEqual(res.body, { success: true, count: 42 });
  assert.equal(res.headers['Access-Control-Allow-Origin'], undefined);
  const bulk = await call(people, { method: 'POST', token: jwt(true), body: { contacts: [{ firstName: 'A', lastName: 'B' }] } });
  assert.equal(bulk.body.syncedCount, 1);
  assert.doesNotMatch(JSON.stringify(bulk.body), /Hemmelig/);
});
test('medlem kan bare melde inn egen e-post', async () => {
  world = { account: member, firestore: 403 };
  const res = await call(people, { method: 'POST', token: jwt(true), body: { firstName: 'A', lastName: 'B', email: 'andre@example.org' } });
  assert.deepEqual(res.body, { success: true });
  assert.match(JSON.stringify(pco), /medlem@example.org|medlem%40example.org/);
  assert.doesNotMatch(JSON.stringify(pco), /andre/);
});
test('kurspåmeldinger kan ikke leses, men påmelding virker', async () => {
  assert.equal((await call(courses)).code, 405);
  assert.equal(pco.length, 0);
  const res = await call(courses, { method: 'POST', body: { courseName: 'Kurs', firstName: 'A', email: 'a@example.org' } });
  assert.equal(res.code, 200);
  assert.doesNotMatch(JSON.stringify(res.body), /Hemmelig|birthdate|"7"/);
});
