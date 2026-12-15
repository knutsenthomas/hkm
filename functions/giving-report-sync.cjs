'use strict';

// Vipps settlement reports for HKM reconciliation. Read-only towards Vipps and the ledger:
// it only stores the raw source reports in giving_source_reports.
const crypto = require('node:crypto');

const DAY_MS = 86400000;
const MAX_PAGES = 50;

function reportDocId(provider, key) {
  return crypto.createHash('sha256').update(JSON.stringify([provider, key])).digest('hex');
}

// Dates (YYYY-MM-DD, UTC) from yesterday and back, newest first.
function previousDays(now, count) {
  return Array.from({ length: count }, (_, index) =>
    new Date(now.getTime() - (index + 1) * DAY_MS).toISOString().slice(0, 10));
}

function withoutPaging(body) {
  const rest = { ...body };
  delete rest.cursor;
  return rest;
}

// One topic for one ledger date, all pages. tryLater stays true while Vipps keeps the date open.
async function fetchVippsTopic(request, ledgerId, topic, date) {
  const path = `/report/v2/ledgers/${encodeURIComponent(ledgerId)}/${topic}/dates/${date}`;
  let first = null;
  let cursor = '';
  let tryLater = false;
  const items = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const body = await request(cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : path);
    first = first || body || {};
    items.push(...((body && body.items) || []));
    tryLater = tryLater || Boolean(body && body.tryLater);
    if (!body || !body.hasMore || !body.cursor) {
      return { ...withoutPaging(first), items, hasMore: false, tryLater };
    }
    cursor = body.cursor;
  }
  throw new Error(`Vipps ${topic} ${date}: over ${MAX_PAGES} sider`);
}

async function fetchVippsLedgerDay(request, ledgerId, date) {
  const funds = await fetchVippsTopic(request, ledgerId, 'funds', date);
  const fees = await fetchVippsTopic(request, ledgerId, 'fees', date);
  return { reference: ledgerId, date, funds, fees, complete: !funds.tryLater && !fees.tryLater };
}

async function listVippsLedgers(request) {
  const ids = [];
  let cursor = '';
  for (let page = 0; page < MAX_PAGES; page++) {
    const body = await request(cursor ? `/settlement/v1/ledgers?cursor=${encodeURIComponent(cursor)}` : '/settlement/v1/ledgers');
    for (const ledger of (body && body.items) || []) {
      if (ledger && ledger.ledgerId) ids.push(String(ledger.ledgerId));
    }
    if (!body || !body.cursor || !(body.items || []).length) break;
    cursor = body.cursor;
  }
  return ids;
}

// A stored report is final when Vipps had closed the date. Reports stored before the
// `complete` field existed count as final when neither topic asked to try later.
function isFinal(report) {
  if (!report) return false;
  if (typeof report.complete === 'boolean') return report.complete;
  return Boolean(report.funds && report.fees && report.funds.tryLater === false && report.fees.tryLater === false);
}

// Fetch every Vipps ledger date in the lookback window that is not stored as final yet,
// so a failed night is filled in by the next run that works. One failed date does not stop
// the others. Throws at the end, naming the dates that are still missing.
async function syncVippsReports({
  db, request, ledgerIds = [], now = new Date(), lookbackDays = 31,
  Timestamp, deadlineMs = 400000, clock = Date.now, log = console,
}) {
  const started = clock();
  const ledgers = [...new Set(ledgerIds.map((id) => String(id).trim()).filter(Boolean))];
  if (!ledgers.length) ledgers.push(...await listVippsLedgers(request));
  if (!ledgers.length) throw new Error('Vipps: fant ingen ledger for denne salgsenheten');

  const result = { ledgers, stored: [], open: [], skipped: 0, failed: [], notAttempted: [] };
  const dates = previousDays(now, lookbackDays);
  for (const ledgerId of ledgers) {
    for (const date of dates) {
      const key = `${ledgerId}:${date}`;
      if (clock() - started > deadlineMs) {
        result.notAttempted.push(key);
        continue;
      }
      const ref = db.collection('giving_source_reports').doc(reportDocId('vipps', key));
      const existing = await ref.get();
      if (existing.exists && isFinal(existing.data().report)) {
        result.skipped += 1;
        continue;
      }
      try {
        const report = await fetchVippsLedgerDay(request, ledgerId, date);
        await ref.set({ provider: 'vipps', key, report, fetchedAt: Timestamp.now() });
        (report.complete ? result.stored : result.open).push(key);
      } catch (error) {
        result.failed.push({ key, error: String((error && error.message) || error) });
        log.error('Vipps report fetch failed', { key, error: String((error && error.message) || error) });
        // Same error on the first dates in a row (keys, access): stop instead of repeating it 31 times.
        if (!result.stored.length && !result.open.length && result.failed.length >= 3) {
          result.notAttempted.push(...dates.slice(dates.indexOf(date) + 1).map((d) => `${ledgerId}:${d}`));
          break;
        }
      }
    }
  }
  if (result.failed.length) {
    const missing = [...result.failed.map((f) => f.key), ...result.notAttempted];
    const error = new Error(`Vipps: ${result.failed[0].error} (mangler: ${missing.join(', ')})`);
    error.result = result;
    throw error;
  }
  return result;
}

module.exports = {
  reportDocId, previousDays, fetchVippsTopic, fetchVippsLedgerDay, listVippsLedgers, isFinal, syncVippsReports,
};
