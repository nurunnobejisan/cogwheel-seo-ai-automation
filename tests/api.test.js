import test from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateOrUnsafeIp, assertSafeUrl } from '../api/crawl.js';
import { validateMetrics } from '../api/validate.js';

test('isPrivateOrUnsafeIp blocks loopback, private, link-local, metadata, and IPv6 local addresses', () => {
  const blocked = [
    '127.0.0.1',
    '10.0.0.1',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.10',
    '169.254.169.254',
    '0.0.0.0',
    '100.64.0.1',
    '224.0.0.1',
    '::1',
    '::',
    'fe80::1',
    'fc00::1',
    'fd12::1',
    '::ffff:127.0.0.1'
  ];
  for (const ip of blocked) {
    assert.equal(isPrivateOrUnsafeIp(ip), true, `Expected ${ip} to be blocked`);
  }
});

test('isPrivateOrUnsafeIp allows public IPv4 and IPv6 addresses', () => {
  const allowed = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946'];
  for (const ip of allowed) {
    assert.equal(isPrivateOrUnsafeIp(ip), false, `Expected ${ip} to be allowed`);
  }
});

test('assertSafeUrl rejects localhost, credentials, non-http schemes, and private IPs', async () => {
  await assert.rejects(() => assertSafeUrl('http://localhost:3000'), /Blocked/);
  await assert.rejects(() => assertSafeUrl('http://127.0.0.1/admin'), /Blocked/);
  await assert.rejects(() => assertSafeUrl('http://169.254.169.254/latest/meta-data/'), /Blocked/);
  await assert.rejects(() => assertSafeUrl('file:///etc/passwd'), /http/);
  await assert.rejects(() => assertSafeUrl('https://user:pass@example.com'), /Credentials/);
});

test('validateMetrics verifies matching keyword totals and buckets', () => {
  const res = validateMetrics({
    total: 500,
    brand: 120,
    nonBrand: 380,
    rankBuckets: { r1_3: 50, r4_10: 100, r11_20: 150, r21_100: 200 },
    aiVisibility: 34,
    yoyChangePct: 12,
    competitors: ['Comp A', 'Comp B', 'Comp C']
  });
  assert.equal(res.safeToGenerate, true);
  assert.equal(res.criticalCount, 0);
  assert.ok(res.checks.some((c) => c.name === 'Keyword Total Reconciliation' && c.status === 'VERIFIED'));
  assert.ok(res.checks.some((c) => c.name === 'Rank Bucket Reconciliation' && c.status === 'VERIFIED'));
  assert.ok(res.checks.some((c) => c.name === 'AI Visibility Interim Target' && c.actual.includes('Meets')));
  assert.ok(res.checks.some((c) => c.name === 'YoY Organic Trend Direction' && c.actual.includes('up')));
  assert.ok(res.checks.some((c) => c.name === 'Competitor Set Completeness' && c.status === 'VERIFIED'));
});

test('validateMetrics flags critical conflict on mismatched keyword totals', () => {
  const res = validateMetrics({ total: 500, brand: 120, nonBrand: 300, aiVisibility: 22, yoyChangePct: -8 });
  assert.equal(res.safeToGenerate, false);
  assert.equal(res.criticalCount, 1);
  assert.ok(res.checks.some((c) => c.name === 'Keyword Total Reconciliation' && c.status === 'CONFLICT'));
  assert.ok(res.checks.some((c) => c.name === 'AI Visibility Interim Target' && c.actual.includes('Below')));
  assert.ok(res.checks.some((c) => c.name === 'YoY Organic Trend Direction' && c.actual.includes('down')));
});

test('validateMetrics flags missing keyword values without converting to zero', () => {
  const res = validateMetrics({});
  assert.equal(res.safeToGenerate, true); // warning, not critical conflict
  assert.ok(res.checks.some((c) => c.name === 'Keyword Total Reconciliation' && c.status === 'MISSING'));
});
