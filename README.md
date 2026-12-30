# New L1 Integration Doctor

An open-source prototype for application-level transaction recovery and integration checks for BNB Chain's New L1.

**Status: executed feasibility prototype, 2026-12-30.** Local failure-and-recovery demonstrations and live New L1 devnet transaction recovery pass through pinned viem and ethers adapters. No completed pilot, independent review, grant award, or production readiness is claimed.

## Executed evidence

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript check | Pass | `npm run typecheck` |
| Automated tests | 17 passed, 0 failed on Windows / Node 24.16.0 | [JUnit report](artifacts/reports/tests.junit.xml) |
| Clean-checkout CI | Windows and Ubuntu pass installation, typecheck, 17 tests each, and the six-case local demonstration | [Completed run](https://github.com/andreugarinko-jpg/new-l1-integration-doctor/actions/runs/52780208334), [archived verification](artifacts/reports/ci/verification.json) |
| Local SDK demonstration | Six cases: baseline, faulty retry, repaired recovery for each SDK | [JSON report](artifacts/reports/local-recovery-demo.json) |
| New L1 devnet reads | viem and ethers pass; chain 1105, client `newl1/v0.1.3` | [RPC observations](artifacts/reports/newl1-probe.json) |
| Live devnet transfer recovery | Both SDKs: one wei, one raw submission, one dropped acknowledgement, keyless new-process recovery, RPC-observed execution finality | [Live proof](artifacts/reports/newl1-devnet-proof.json) |
| Test-asset bridge | BSC Testnet source receipt successful; development assets available on New L1 | [Bridge proof](artifacts/reports/bridge-proof.json) |
| Upstream overlap | Public documentation inspected at a recorded revision; internal suite coverage unconfirmed | [Coverage audit](docs/UPSTREAM_COVERAGE_AUDIT.md) |

The faulty local application signs a **second** one-wei payment after a lost acknowledgement; the oracle rejects its two-wei result. The repaired example persists the original operation hash before broadcast and reconciles it in a new OS process without a signing key. It sends once and delivers one wei. This is a deliberately constructed application error, not a reported defect in either SDK or BNB infrastructure.

**Anvil is a local EVM, not a New L1 simulator.** Local inclusion is reported as `included-local`; it is never labelled New L1 execution finality. The read-only probe sends no transaction. The 17 tests are not the proposed 40-scenario grant deliverable.

Live recovery evidence includes the original transaction identifiers, recipients, nonces, and canonical block observations: [viem](artifacts/reports/newl1-viem-recovery.json), [ethers](artifacts/reports/newl1-ethers-recovery.json). The `execution-finalized` result relies on the configured RPC's receipt, canonical-block, and documented execution-finalized-height observations; it is not an independent consensus proof.

## Run the prototype

Prerequisite: Node.js 24 and npm. Tested locally on Windows with Node 24.16.0 and in successful Windows/Ubuntu GitHub Actions runs. The platform-specific official Anvil dependency is installed through npm; no separate Foundry install is required.

```sh
npm ci
npm run typecheck
npm test
npm run demo
```

`demo` launches an isolated local Anvil process, uses disposable local accounts, and produces JSON/HTML reports under `artifacts/reports/`. It does not use a wallet or public-network funds. `npm run probe` separately performs read-only requests against the documented New L1 devnet endpoint.

- [Executed results and limits](docs/PROTOTYPE_RESULTS.md)
- [Reproduction and development-assets runbook](docs/RUNBOOK.md)
- [Two-minute evidence walkthrough](artifacts/demo/evidence-walkthrough.mp4) — silent report walkthrough, not a screen recording
- [Reviewer update draft](docs/REVIEWER_UPDATE.md)

The CLI is a feasibility prototype with fixed reference workflows; a general-purpose application adapter API, provider failover, the full catalogue, three integrations, and independent review remain future work.

## Purpose

Help application teams check what their software does when a transaction submission is interrupted, receipts are delayed, a provider changes, or an application restarts. The proposed full release would let developers connect applications through a small test adapter and run repeatable checks locally and in CI.

The proposed toolkit complements BNB's protocol examples and established EVM development tools. It focuses on the consuming application's decisions, recovery behavior, and diagnostic evidence.

## Proposed grant

- Request: USD 50,000.
- Delivery: 12-14 calendar weeks from the agreed start, subject to confirmed network access and target versions.
- Output: TypeScript harness and CLI, at least 40 distinct scenarios, two SDK adapters, three reference integrations, JSON/HTML reports, documentation, independent technical review, and handover.
- Networks: development assets only; BSC Testnet baseline and an agreed New L1 devnet deployment.
- Completion: final milestone acceptance and handover. Follow-on work requires a separate scope and budget.
- License: MIT for original project code and documentation; dependencies retain their own licenses.

## Documents

- [Submitted proposal baseline](GRANT_APPLICATION.md)
- [Technical proposal](docs/TECHNICAL_PROPOSAL.md)
- [Scenario catalogue](docs/SCENARIO_CATALOGUE.md)
- [Competitive landscape](docs/COMPETITIVE_LANDSCAPE.md)
- [Delivery and acceptance](docs/DELIVERY_AND_ACCEPTANCE.md)
- [Sources and verification status](docs/SOURCES.md)
- [Contributing and integration feedback](CONTRIBUTING.md)
- [Contact](CONTACT.md)

## Contact

Project lead: **Andrejs Ugarinko**.

- Email: [andre.ugarinko@gmail.com](mailto:andre.ugarinko@gmail.com)
- Telegram: [@UgaLabs](https://t.me/UgaLabs)

Original project materials use the MIT license. Anvil and other dependencies retain their respective licenses. No endorsement or grant award is claimed.
