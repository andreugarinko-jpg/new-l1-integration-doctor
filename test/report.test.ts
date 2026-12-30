import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeHtml, reportHtml, reportJson } from '../src/report.js';

test('reports redact keys, signed bytes, bearer credentials, and URL authentication', () => {
  const secret = `0x${'ab'.repeat(32)}`;
  const raw = `0x${'cd'.repeat(120)}`;
  const report = reportJson({ privateKey: secret, raw, message: `${secret} ${raw} Bearer confidential`, endpoint: 'https://name:password@example.invalid/rpc?token=confidential' });
  assert.equal(report.includes(secret), false);
  assert.equal(report.includes(raw), false);
  assert.equal(report.includes('confidential'), false);
  assert.equal(report.includes('name:password'), false);
});

test('transaction evidence hashes are retained', () => {
  const hash = `0x${'ab'.repeat(32)}`;
  assert.equal(JSON.parse(reportJson({ hash })).hash, hash);
});

test('HTML report escapes untrusted observations', () => {
  const html = reportHtml({ clientVersion: '<script>alert("test")</script>' });
  assert.equal(html.includes('<script>'), false);
  assert.equal(html.includes('&lt;script&gt;'), true);
  assert.equal(escapeHtml('&<>"\''), '&amp;&lt;&gt;&quot;&#39;');
});
