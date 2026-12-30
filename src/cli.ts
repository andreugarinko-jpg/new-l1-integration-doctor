import { parseArgs } from 'node:util';
import { createAdapter } from './adapters.js';
import type { AdapterName } from './adapters.js';
import { runDemo } from './demo.js';
import { runDevnetProof } from './devnet.js';
import { bridgeDevelopmentAssets } from './bridge.js';
import { probeNetwork, NEWL1_RPC } from './probe.js';
import { recover } from './recovery.js';
import { reportJson, writeReport } from './report.js';

async function main() {
  const command = process.argv[2] ?? 'help';
  const { values } = parseArgs({ args: process.argv.slice(3), options: {
    adapter: { type: 'string', default: 'viem' }, rpc: { type: 'string' }, journal: { type: 'string' }, out: { type: 'string' }, send: { type: 'boolean', default: false },
  }, strict: true });
  if (command === 'probe') {
    const report = await probeNetwork(values.rpc ?? NEWL1_RPC);
    const files = await writeReport(values.out ?? 'artifacts/reports/newl1-probe', report);
    console.log(reportJson({ ...report, files }));
    if (report.observations.some(item => item.status !== 'pass')) process.exitCode = 2;
    return;
  }
  if (command === 'demo') {
    const report = await runDemo();
    const files = await writeReport(values.out ?? 'artifacts/reports/local-recovery-demo', report);
    console.log(reportJson({ ...report, files }));
    if (!report.demonstrated) process.exitCode = 1;
    return;
  }
  if (command === 'devnet') {
    const report = await runDevnetProof(values.send);
    const files = await writeReport(values.out ?? (values.send ? 'artifacts/reports/newl1-devnet-proof' : 'artifacts/reports/newl1-devnet-readiness'), report);
    console.log(reportJson({ ...report, files }));
    if (report.status !== 'ready' && report.status !== 'pass') process.exitCode = 2;
    return;
  }
  if (command === 'bridge') {
    const report = await bridgeDevelopmentAssets(values.send);
    const files = await writeReport(values.out ?? (values.send ? 'artifacts/reports/bridge-proof' : 'artifacts/reports/bridge-readiness'), report);
    console.log(reportJson({ ...report, files }));
    if (!['destination-funded', 'destination-already-funded', 'ready-for-gas-estimate'].includes(report.status)) process.exitCode = 2;
    return;
  }
  if (command === 'recover') {
    if (!values.journal || !values.rpc) throw new Error('RECOVERY_REQUIRES_JOURNAL_AND_RPC');
    if (values.adapter !== 'viem' && values.adapter !== 'ethers') throw new Error('UNSUPPORTED_ADAPTER');
    const adapter = createAdapter(values.adapter as AdapterName, values.rpc);
    try {
      const operation = await recover(adapter, values.journal);
      const report = { schemaVersion: 1, generatedAt: new Date().toISOString(), mode: operation.chainId === 31337 ? 'local-evm' : 'live-devnet', operation, submittedTransactionsByRecovery: 0 };
      await writeReport(values.out ?? 'artifacts/reports/recovery', report);
      console.log(reportJson(report));
      if (operation.state === 'unresolved') process.exitCode = 2;
    } finally { adapter.close(); }
    return;
  }
  console.log('New L1 Integration Doctor prototype\n\n  npm run probe\n  npm run demo\n  npm run devnet\n  npm run devnet -- --send\n  npm run doctor -- bridge\n  npm run doctor -- bridge --send\n  npm run doctor -- recover --adapter viem --rpc <development-rpc> --journal <journal-path>\n\nDevelopment assets only. Probe is read-only; demo uses an isolated local EVM. Devnet and bridge only submit with --send.');
  if (command !== 'help') process.exitCode = 2;
}

main().catch(error => {
  // SDK/network exceptions may embed keys, credentials, or signed transaction bytes.
  // Emit only our own enumerated diagnostic code, never arbitrary exception text.
  const code = error instanceof Error && /^[A-Z][A-Z_]{3,80}$/.test(error.message) ? error.message : 'COMMAND_FAILED';
  console.error(JSON.stringify({ status: 'error', code }));
  process.exitCode = 1;
});
