# Technical Proposal

## Objective

Provide application teams with repeatable evidence that their New L1 transaction workflow handles uncertain outcomes and interruptions correctly against an agreed, versioned set of requirements.

## Intended users

Payment application developers, wallet integration teams, agent developers, SDK maintainers, and independent integration reviewers.

## Architecture

1. A TypeScript scenario runner loads a versioned network profile and test specification.
2. A documented application adapter exposes submission, status tracking, persistence, and recovery behavior to the runner.
3. SDK adapters target agreed versions of viem and ethers, subject to M1 compatibility confirmation.
4. A controlled local transport layer introduces timeouts, delayed responses, disconnections, and recorded response sequences.
5. Assertions compare application-visible outcomes with the declared scenario oracle.
6. JSON/HTML reports and CI results record evidence and the limits of each result.

The toolkit does not automatically infer the correctness of an arbitrary application without integration through the test adapter.

## Execution modes

- **Live:** bounded development-asset operations against a recorded BSC Testnet or New L1 deployment.
- **Controlled fixture:** deterministic local responses or interrupted transports exercise application behavior. These results do not prove that the network produced the simulated event.
- **Mixed:** combine live observations with local transport interruption, with both parts identified.

Reports separately identify mode, assertion outcome, network/version metadata, and availability. Blocked, unsupported, or inconclusive checks are not successful live results.

## Scenario oracle and evidence

Every scenario records an identifier, documented requirement, applicable network, prerequisites, expected outcome, observation method, and cleanup procedure. Network-specific finality rules are explicit. A timeout, null receipt, node-local unknown status, or elapsed time alone is not sufficient evidence of a failed or finalized transaction.

Evidence includes operation identifiers, transaction identifiers where available, relevant RPC observations, receipt status, canonical block information, timing measurements, and an explanation of what remains unknown. Keys, authorization material, RPC credentials, and unbroadcast signed payloads must be excluded from published artifacts.

## Scope boundaries

The initial release covers standard transaction workflows and application recovery. It does not implement a wallet, custody service, payment protocol, production smart contracts, consensus client, cryptographic primitives, or general-purpose New L1 simulator.

Controlled interruptions apply to the application's local transport or fixture environment. Public infrastructure is not subjected to unapproved stress testing. Native account abstraction, private submission, and optional Gateway behavior are included only if explicitly scoped during M1 with accessible interfaces; otherwise their status is documented.

## Tooling

Node.js and TypeScript, agreed viem/ethers versions, a test framework selected during M1, and Foundry tooling where appropriate. Dependencies and runtime versions will be pinned after execution-based compatibility checks.

Foundry's local EVM does not reproduce all New L1 execution, fee, precompile, or transaction-lifecycle behavior. Fixture or local-EVM success is not a substitute for the applicable live-network check.

## Feasibility and dependencies

M1 confirms endpoint access, development assets, client/deployment versions, supported methods, adapter feasibility, and overlap with BNB's existing examples/scenario suite. BNB Solutions Architecture input is requested for release-specific behavior and reset policy.

A subsequent feasibility prototype has resolved pinned SDK dependencies, completed live read-only New L1 probes through both SDKs, and executed local and live-devnet interruption/recovery references. See [the results](PROTOTYPE_RESULTS.md) for evidence and remaining limits. Full SDK compatibility, pilot demand, independent review, and all proposed milestones remain unverified. The proposed 12-14-week schedule is a planning estimate, not a measured implementation result.

## Outputs

At least 40 distinct documented scenarios; two agreed SDK adapters; three reference integrations; CLI and reusable harness; reports and CI examples; documentation; independent review and remediation; final versioned release and handover. See the scenario catalogue and acceptance document for detail.
