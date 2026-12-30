import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runDemo } from '../src/demo.js';

test('both real SDKs expose duplicate local payments and recover a lost acknowledgement in a new process', { timeout: 90_000 }, async () => {
  const report = await runDemo();
  assert.equal(report.mode, 'local-evm');
  assert.equal(report.network.chainId, 31337);
  assert.equal(report.demonstrated, true);
  assert.equal(report.cases.length, 6);
  for (const item of report.cases) {
    if (item.expectedOracle === 'reject') {
      assert.equal(item.deliveredWei, '2');
      assert.equal(item.oraclePassed, false);
      assert.equal(item.acknowledgementsDropped, 1);
    } else {
      assert.equal(item.deliveredWei, '1');
      assert.equal(item.oraclePassed, true);
      if (item.scenario === 'lost-acknowledgement-durable-recovery') {
        assert.equal(item.rawSubmissionRequests, 1);
        assert.equal(item.applicationRecovery, 'new-process-from-journal');
        assert.equal(item.acknowledgementsDropped, 1);
      }
    }
  }
});
