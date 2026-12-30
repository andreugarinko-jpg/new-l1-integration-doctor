# Public Upstream Coverage Audit

Reviewed: 2026-12-30. Finding: there is a plausible application-recovery contribution, but public-source inspection alone does not establish demand or rule out duplication with internal tooling.

## Audit boundary

Source: [bnb-chain/bnb-chain.github.io, revision 5294ff612c81b63b01efd34bc418317b70c2f736](https://github.com/bnb-chain/bnb-chain.github.io/tree/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1). A sparse checkout of the 28 Markdown files under `docs/newl1` was inspected for integration requirements, referenced examples, network information, and available scenario tooling. This was a documentation audit, not a review of every BNB repository, internal tool, protocol implementation, or SDK codebase.

The [Quick Guide](https://github.com/bnb-chain/bnb-chain.github.io/blob/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1/developers/quick-guide.md#reference) references an end-to-end scenario suite through its Examples link. The [reviewed Examples page](https://github.com/bnb-chain/bnb-chain.github.io/blob/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1/developers/examples.md) provides protocol-oriented demonstrations. No standalone full-suite package, test runner, or complete suite source was identified in the reviewed directory. Its availability elsewhere remains unconfirmed.

## Coverage mapping

| Area | Observed upstream material | This prototype | Remaining work |
| --- | --- | --- | --- |
| Chain lifecycle | [Receipt, execution, and execution-finality guidance](https://github.com/bnb-chain/bnb-chain.github.io/blob/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1/developers/transaction-lifecycle.md) | Conservative receipt/block/finality reconciliation, fixture-tested and exercised with two live development transfers | Broader coverage and deployment/version agreement |
| RPC access | Documented [network](https://github.com/bnb-chain/bnb-chain.github.io/blob/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1/get-started/network-info.md) and [RPC API](https://github.com/bnb-chain/bnb-chain.github.io/blob/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1/developers/api/rpc-api-list.md) | Live read-only calls through two pinned SDKs | Broader method compatibility and provider/reset policy |
| Lost submission acknowledgement | Lifecycle guidance explains how to track transaction state | Faulty retry rejected locally; original hash reconciled in a new process locally and on the live devnet | Confirm overlap with the referenced suite; independently repeat and broaden checks |
| Local execution | [Foundry limits](https://github.com/bnb-chain/bnb-chain.github.io/blob/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1/developers/foundry.md) | Reuses Anvil and labels its results local | No full New L1 simulation is claimed |
| Fees and optional features | Examples cover several protocol behaviors | Outside the executed recovery demo | Scope against existing tooling before implementing |
| Evidence and repeatability | Documentation snippets and tracking examples | Runnable references, JSON/HTML, JUnit, CI configuration | Independent reproduction, reusable external-application boundary |

The additional value offered is a test of the **consuming application's decision after uncertainty**, with a failing reference and a repaired reference. It is not a new finality algorithm, a chain simulator, a claim of missing protocol testing, or evidence that these exact checks are absent from BNB's internal suite.

## Questions requiring BNB technical input

1. Where is the referenced end-to-end suite, what license applies, and which application interruption/recovery cases does it already cover?
2. Which devnet release and version range should the grant target, and how are breaking RPC changes and chain resets communicated?
3. Is another endpoint available for an agreed provider-failover check, and how should node-local pool status be interpreted across providers?
4. Which integration failures recur in actual onboarding, and would two SDK adapters plus application-level evidence reduce that work?
5. Who can confirm acceptance criteria and help identify pilot teams without implying guaranteed adoption?

No outreach has been sent to technical reviewers or pilot teams. A positive need/overlap answer is still needed before treating this as a validated USD 50,000 scope. If an equivalent suite already exists, contribution or integration into it is preferable to a duplicate project.
