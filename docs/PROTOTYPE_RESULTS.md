# Executed Feasibility Results

Date: 2026-12-30. This is evidence for a limited prototype, separate from the submitted USD 50,000 proposal and its uncompleted milestones.

## What ran

Environment: Windows, Node 24.16.0, npm 11.13.0. Resolved dependencies: viem 2.58.16, ethers 6.18.0, TypeScript 7.1.2, tsx 4.23.18, Anvil 1.7.1. Exact dependency resolution is in `package-lock.json`.

| Command | Observed outcome |
| --- | --- |
| `npm install --no-audit --no-fund` | Dependencies installed; the initial parent Anvil installer failed on Windows and was replaced by the official platform-specific optional packages |
| `npm ci --no-audit --no-fund` | Pass after rebuilding complete platform metadata in the lockfile from a clean manifest |
| `npm run typecheck` | Pass |
| `npm test` | 17 passed, 0 failed |
| `npm run test:report` | 17 passed, 0 failed; [JUnit evidence](../artifacts/reports/tests.junit.xml) |
| `npm run demo` | Six local cases produced their expected outcomes; [JSON](../artifacts/reports/local-recovery-demo.json), [HTML](../artifacts/reports/local-recovery-demo.html) |
| `npm run probe` | Both SDKs returned chain ID 1105 and client `newl1/v0.1.3`; [JSON](../artifacts/reports/newl1-probe.json) |
| `npm run devnet` | Read-only readiness check: zero balance; no transactions submitted; [JSON](../artifacts/reports/newl1-devnet-readiness.json) |
| `npm run doctor -- bridge` | Read-only BSC Testnet bridge inspection: documented contract has code, minimum delivery fee 0.0003 test BNB, paused/frozen false at observation; funding blocked; [JSON](../artifacts/reports/bridge-readiness.json) |
| `npm run video` | Created a 120-second silent walkthrough from executed reports; [MP4](../artifacts/demo/evidence-walkthrough.mp4) |

The sandbox initially prevented test child processes; the same tests succeeded when permitted to launch the owned local Anvil process. Network requests likewise required network access. No real funds were purchased or used.

## The failure and repair

The local proxy forwards one signed transfer to Anvil, then drops the successful acknowledgement. For each SDK, a deliberately faulty application responds by signing a new payment with the next nonce. The recipient receives two wei instead of one, and the oracle rejects the result.

The repaired reference writes an operation identifier before submission. A new OS process reads the journal, looks up the same transaction, checks canonical inclusion, and records the result. The recovery process receives no signing key or signed transaction and cannot create a replacement payment. The observed recipient receives one wei and the proxy records one raw transaction submission.

| Adapter | Baseline | Deliberately faulty retry | Repaired recovery |
| --- | --- | --- | --- |
| viem | 1 wei, one submission, accepted | 2 wei, two submissions, rejected | 1 wei, one submission, accepted in a new process |
| ethers | 1 wei, one submission, accepted | 2 wei, two submissions, rejected | 1 wei, one submission, accepted in a new process |

These are three reference workflows repeated through two SDKs, not six distinct network requirements. A passing test that rejects the faulty reference is expected; it does not report an SDK vulnerability.

## What remains unproved

- Live New L1 submission, lost-acknowledgement recovery, and execution-finalized payment evidence. Only live reads have run.
- Provider failover, application crash at every persistence boundary, power-loss durability, general application adapters, fee coverage, and the remaining proposed catalogue.
- Independent execution or review. CI configuration exists; actual CI conclusions must be read from the repository's Actions runs.
- External developer demand, pilot recruitment, internal BNB tool overlap, grant eligibility, award, or payment terms.

The parent demo process remains running while the independent recovery process starts. This establishes keyless recovery in a new process; it does not establish tolerance of a machine crash. The journal uses exclusive creation and atomic replacement but has no filesystem-sync durability guarantee or concurrent-worker lock.

For New L1, the recovery code requires a successful receipt, matching canonical block, the documented execution-finalized height, and receipt/block rechecks. Fixture tests exercise that rule. Its result trusts the configured RPC; it is not an independent consensus proof. A null receipt, elapsed time, or transport failure is never interpreted as failed or finalized payment.

## Current funding dependency

Development-only public address: `0x57365d5d38b4a96CF211FaE97797b107cA268d8F`.

The dedicated key is kept in ignored `.env.devnet`; it is absent from public reports and source. Do not send mainnet funds. The official Telegram funding channel is documented, but the available browser session is logged out. The request has not been sent. The reviewed website faucets require mainnet holdings or additional access; no requirement was bypassed.

After free BSC Testnet assets are available, the documented bridge and guarded live proof can be attempted using the runbook. Their write paths have not yet been executed and are not covered by the passing local demonstration.
