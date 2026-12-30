# Competitive Landscape and Scope Validation

## BNB's existing material

BNB publishes New L1 protocol demonstrations for transaction tracking, finality, fee behavior, and other features. Its Quick Guide also references an end-to-end scenario suite. That suite's complete coverage, source access, and supported releases have not yet been confirmed for this project.

M1 must obtain or inspect the available suite and map its coverage against the application-level catalogue. Existing examples will be credited and reused only under applicable licenses. The proposal does not claim that protocol testing is missing or that no comparable tooling exists.

A public-source [coverage audit](UPSTREAM_COVERAGE_AUDIT.md) now records the reviewed revision, observed overlap, and the remaining questions. The prototype demonstrates application interruption and reconciliation only; public-source inspection does not establish a gap in internal BNB tooling.

## Established tools

| Tool | Documented role | Proposed relationship |
| --- | --- | --- |
| Foundry/Anvil | Local EVM development, test infrastructure, forks, and traces | Reuse where appropriate; do not treat its local EVM as a complete New L1 simulator |
| Tenderly | Transaction simulation and debugging | Complement with application recovery and CI scenarios; no required dependency on a paid service |
| Ethereum Hive | Integration testing against Ethereum clients | Different primary target: the consuming application and its recovery decisions |
| viem and ethers | Application transaction and RPC integration | Target agreed versions through small test adapters |

## Proposed additional value

Repeatable tests for application behavior after connection loss, delayed receipts, restart, and provider change; a documented adapter boundary; requirement-linked reports; and controlled faulty examples that demonstrate detection.

## Validation gate

Confirm with the BNB technical team that this scope adds useful coverage and does not duplicate an existing or planned deliverable. Public documentation supports the integration problem, but developer demand, internal overlap, partner access, and grant-review activity remain unconfirmed. No pilot partners or BNB endorsement are claimed.

Source links are listed in SOURCES.md.
