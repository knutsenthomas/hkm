const test = require('node:test');
const assert = require('node:assert/strict');
const { syncVippsReports, fetchVippsLedgerDay, isFinal, reportDocId } = require('./giving-report-sync.cjs');

const Timestamp = { now: () => 1 };
const now = new Date('2026-12-15T06:00:00Z');
const quiet = { error() {} };

function database(initial = {}) {
  const records = new Map(Object.entries(initial));
  return {
    records,
    collection: () => ({
      doc: (id) => ({
        get: async () => ({ exists: records.has(id), data: () => records.get(id) }),
        set: async (data) => records.set(id, data),
      }),
    }),
  };
}

test('pages are merged and an open date is marked incomplete', async () => {
  const calls = [];
  const request = async (path) => {
    calls.push(path);
    if (path.includes('/funds/') && !path.includes('cursor')) return { items: [{ a: 1 }], hasMore: true, cursor: 'c2', tryLater: false };
    if (path.includes('/funds/')) return { items: [{ a: 2 }], hasMore: false, tryLater: false };
    return { items: [], hasMore: false, tryLater: true };
  };
  const report = await fetchVippsLedgerDay(request, '302321', '2026-12-14');
  assert.deepEqual(report.funds.items, [{ a: 1 }, { a: 2 }]);
  assert.equal(report.funds.cursor, undefined);
  assert.equal(report.complete, false);
  assert.equal(calls.length, 3);
});

test('missing dates are filled in, final ones skipped, and one bad date does not stop the rest', async () => {
  const finalKey = reportDocId('vipps', '302321:2026-12-14');
  const db = database({ [finalKey]: { report: { funds: { tryLater: false }, fees: { tryLater: false } } } });
  const request = async (path) => {
    if (path.startsWith('/settlement/v1/ledgers')) return { items: [{ ledgerId: '302321' }] };
    if (path.includes('2026-12-12')) throw new Error('Vipps avviste rapportoppslaget (500)');
    return { items: [], hasMore: false, tryLater: false };
  };
  await assert.rejects(
    syncVippsReports({ db, request, now, lookbackDays: 4, Timestamp, log: quiet }),
    (error) => {
      assert.match(error.message, /\(500\)/);
      assert.match(error.message, /302321:2026-12-12/);
      assert.equal(error.result.skipped, 1);
      assert.deepEqual(error.result.stored, ['302321:2026-12-13', '302321:2026-12-11']);
      return true;
    },
  );
  assert.ok(db.records.has(reportDocId('vipps', '302321:2026-12-11')));
});

test('ledger IDs from the environment are used without asking Vipps', async () => {
  const db = database();
  const paths = [];
  const request = async (path) => { paths.push(path); return { items: [], hasMore: false, tryLater: false }; };
  const result = await syncVippsReports({ db, request, ledgerIds: [' 1 ', ''], now, lookbackDays: 2, Timestamp, log: quiet });
  assert.deepEqual(result.ledgers, ['1']);
  assert.ok(paths.every((p) => p.startsWith('/report/v2/ledgers/1/')));
});

test('the same error on the first dates stops early instead of repeating it', async () => {
  const db = database();
  let calls = 0;
  const request = async () => { calls += 1; throw new Error('Vipps avviste rapportoppslaget (404)'); };
  await assert.rejects(syncVippsReports({ db, request, ledgerIds: ['1'], now, lookbackDays: 31, Timestamp, log: quiet }),
    (error) => error.result.failed.length === 3 && error.result.notAttempted.length === 28);
  assert.equal(calls, 3);
});

test('old stored reports without the complete field', () => {
  assert.equal(isFinal({ funds: { tryLater: false }, fees: { tryLater: false } }), true);
  assert.equal(isFinal({ funds: { tryLater: true }, fees: { tryLater: false } }), false);
  assert.equal(isFinal({ complete: false, funds: { tryLater: false }, fees: { tryLater: false } }), false);
  assert.equal(isFinal(undefined), false);
});
