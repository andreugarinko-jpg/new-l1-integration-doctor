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
| `npm run devnet` | Read-only readiness check: sufficient remaining development balance after the proof; no transactions submitted; [JSON](../artifacts/reports/newl1-devnet-readiness.json) |
| `npm run doctor -- bridge` | Read-only contract/fee inspection before funding: documented code, minimum delivery fee 0.0003 test BNB, paused/frozen false |
| `npm run doctor -- bridge --send` | Source receipt successful, 0.0001 test BNB available at the destination; [bridge proof](../artifacts/reports/bridge-proof.json) |
| `npm run devnet -- --send` | Both SDKs pass the live one-wei interruption/recovery check; [live proof](../artifacts/reports/newl1-devnet-proof.json) |
| `npm run doctor -- recover ...` | Read-only rechecks for both original hashes: `execution-finalized`, zero submissions by recovery; [viem](../artifacts/reports/newl1-viem-recovery.json), [ethers](../artifacts/reports/newl1-ethers-recovery.json) |
| `npm run video` | Created a 120-second silent walkthrough from executed reports; [MP4](../artifacts/demo/evidence-walkthrough.mp4) |

The sandbox initially prevented test child processes; the same tests succeeded when permitted to launch the owned local Anvil process. Network requests likewise required network access. No real funds were purchased or used.

## Verified CI execution

[GitHub Actions run 52780208334](https://github.com/andreugarinko-jpg/new-l1-integration-doctor/actions/runs/52780208334) completed successfully for implementation commit `eccc5cdf435efab1cca6afd021636e35c0e8f468`. Both jobs installed from the lockfile with `npm ci`, passed typecheck and tests, and generated a fresh local demonstration. The workflow clears committed report snapshots before execution, so its uploads contain newly generated evidence.

The two uploaded ZIP files were downloaded and their SHA-256 digests matched GitHub's published artifact digests. Their JUnit and demonstration files were then inspected and archived in the repository so the evidence remains available after the Actions retention period.

| Runner | Observed Node version | Tests | Local demonstration | Archived evidence |
| --- | --- | --- | --- | --- |
| Windows | 24.24.0 | 17 passed, 0 failed/errors/skipped | All six cases matched their expected oracle result | [JUnit](../artifacts/reports/ci/windows-latest/tests.junit.xml), [JSON](../artifacts/reports/ci/windows-latest/local-recovery-demo.json) |
| Ubuntu 24.04 | 24.22.3 | 17 passed, 0 failed/errors/skipped | All six cases matched their expected oracle result | [JUnit](../artifacts/reports/ci/ubuntu-24.04/tests.junit.xml), [JSON](../artifacts/reports/ci/ubuntu-24.04/local-recovery-demo.json) |

[Verification metadata](../artifacts/reports/ci/verification.json) records the source commit, completed jobs, artifact identifiers/digests, and inspected counts. These are the same 17 checks run on two platforms, not 34 distinct checks. CI uses an isolated local EVM; the live-devnet evidence below was executed separately. Automated cloud execution does not constitute independent human technical review.

## The failure and repair

The local proxy forwards one signed transfer to Anvil, then drops the successful acknowledgement. For each SDK, a deliberately faulty application responds by signing a new payment with the next nonce. The recipient receives two wei instead of one, and the oracle rejects the result.

The repaired reference writes an operation identifier before submission. A new OS process reads the journal, looks up the same transaction, checks canonical inclusion, and records the result. The recovery process receives no signing key or signed transaction and cannot create a replacement payment. The observed recipient receives one wei and the proxy records one raw transaction submission.

| Adapter | Baseline | Deliberately faulty retry | Repaired recovery |
| --- | --- | --- | --- |
| viem | 1 wei, one submission, accepted | 2 wei, two submissions, rejected | 1 wei, one submission, accepted in a new process |
| ethers | 1 wei, one submission, accepted | 2 wei, two submissions, rejected | 1 wei, one submission, accepted in a new process |

These are three reference workflows repeated through two SDKs, not six distinct network requirements. A passing test that rejects the faulty reference is expected; it does not report an SDK vulnerability.

## What remains unproved

- Broad SDK compatibility, real application integration, and behavior across multiple providers or devnet versions. Two fixed live reference transfers do not establish these.
- Provider failover, application crash at every persistence boundary, power-loss durability, general application adapters, fee coverage, and the remaining proposed catalogue.
- Execution by an unaffiliated developer or independent human technical review. Automated execution on both CI platforms is verified above.
- External developer demand, pilot recruitment, internal BNB tool overlap, grant eligibility, award, or payment terms.

The parent demo process remains running while the independent recovery process starts. This establishes keyless recovery in a new process; it does not establish tolerance of a machine crash. The journal uses exclusive creation and atomic replacement but has no filesystem-sync durability guarantee or concurrent-worker lock.

For New L1, the recovery code requires a successful receipt, matching canonical block, the documented execution-finalized height, and receipt/block rechecks. Fixtures and two live development transfers exercise that rule. Its result trusts the configured RPC; it is not an independent consensus proof. A null receipt, elapsed time, or transport failure is never interpreted as failed or finalized payment.

## Live development evidence

Development-only public address: `0x57365d5d38b4a96CF211FaE97797b107cA268d8F`.

The dedicated key is kept in ignored `.env.devnet`; it is absent from public reports and source. Do not send mainnet funds. The applicant requested free development assets through the documented Telegram bot. BSC Testnet balance subsequently showed 0.1 tBNB. No mainnet holdings were purchased and no faucet requirement was bypassed.

The documented bridge submitted one source operation: `0xdb3f817917fb10744034f1c724ad5e8029bf2b1c781ba5028f9696b7dee9520d`. Its source receipt succeeded and destination balance reached 0.0001 development BNB. Availability is not an independent bridge-finality or transfer-attribution proof.

At 2026-12-30T15:22:01.006Z, the live recovery report recorded:

| Adapter | Transaction | Observation |
| --- | --- | --- |
| viem | `0xe7e47cb47b02a089f34496093d253018c5728c06c762b36464cf227dfdd89e24` | One raw submission, one dropped acknowledgement, one delivered wei, keyless recovery, `execution-finalized` |
| ethers | `0x21a5cee960ead656d8a67e5fc673584cdb6a6a00947c9f0b53015d4fa291d083` | One raw submission, one dropped acknowledgement, one delivered wei, keyless recovery, `execution-finalized` |

The local proxy dropped each successful RPC acknowledgement after admission. The independent recovery processes reconciled the saved original hashes. Later read-only rechecks recorded their recipient, nonce, canonical block number/hash, and zero recovery submissions. The live write paths have been exercised for these exact reference operations; they are not independently reviewed or exhaustively tested.
