# Proposed Scenario Catalogue

This is a proposed design catalogue, not a record of executed tests. M1 validates the requirements, applicability, and distinct acceptance criteria. A count does not establish coverage quality.

Modes: L = live development network; F = controlled fixture; M = mixed live/local interruption. A fixture result is never reported as a live-network observation. The network profile defines which expectations apply.

| ID | Scenario | Expected application-level result | Planned mode |
| --- | --- | --- | --- |
| S01 | Configured chain differs from provider | Stop the workflow before submitting to the wrong network | F/L |
| S02 | Provider is unavailable at startup | Report unavailable access without a payment outcome | F |
| S03 | Required RPC method is unsupported | Report a blocked capability and the affected requirement | F/L |
| S04 | Pending response contains nullable fields | Preserve uncertainty without a parser crash | F/L |
| S05 | Network/client profile changes | Detect drift from the recorded support profile | F/L |
| S06 | Devnet resets between application sessions | Invalidate stale assumptions and require reconciliation | F |
| S07 | HTTP transport returns a non-JSON error | Produce a diagnostic transport result without inventing chain status | F |
| S08 | JSON-RPC success envelope contains an application error | Distinguish RPC error from successful execution | F |
| S09 | Normal native-asset transfer | Track submission through the configured success criteria | L |
| S10 | Normal test-token payment | Verify the expected recipient, asset, amount, and execution evidence | L |
| S11 | Transaction executes with failed receipt status | Report execution failure, not payment success | F/L |
| S12 | Receipt lookup returns null for an unknown hash | Preserve an unknown outcome | F/L |
| S13 | Transaction is ordered but not yet executed | Avoid premature success or failure | F/L |
| S14 | Successful execution is not execution-finalized | Keep the outcome provisional for irreversible actions | F/L |
| S15 | Successful execution reaches the configured finality rule | Report success with the evidence used | L |
| S16 | Ordered transaction later produces a failed receipt | Correctly transition from pending execution to failure | F/L |
| S17 | Early ordering indication differs from canonical inclusion | Reconcile with canonical observations | F |
| S18 | Canonical block identity changes before final settlement | Invalidate provisional evidence and reconcile | F |
| S19 | Receipt is delayed beyond normal polling intervals | Continue bounded recovery without issuing a new payment | F/M |
| S20 | State read reports execution not yet available | Retry according to the agreed rule without reporting stale success | F/L |
| S21 | Submission transport fails before known admission | Record an uncertain submission and reconcile available evidence | F/M |
| S22 | Admission succeeds but its acknowledgement is lost | Recover the original operation without a new payment attempt | M |
| S23 | Request times out while the transaction remains pending | Preserve the pending operation and its diagnostic context | F/M |
| S24 | WebSocket disconnects and reconnects | Catch up through canonical queries and deduplicate updates | F/M |
| S25 | Application restarts during a pending operation | Restore the operation journal and resume observation | F/M |
| S26 | Replacement provider reports node-local unknown | Avoid treating that response as network-wide failure | F/M |
| S27 | Duplicate completion notifications arrive | Process application completion once | F |
| S28 | Another operation uses the same sender nonce | Reconcile the conflict instead of assuming payment success | F/L |
| S29 | A transaction is replaced using the same nonce | Track the competing identifiers and final outcome | F/L |
| S30 | Original node evicts a transaction from local history | Seek canonical evidence before classifying the outcome | F |
| S31 | Provider remains slow beyond a recovery budget | Return an unresolved result with resumable evidence | F |
| S32 | Providers return conflicting observations | Keep the result unresolved under the declared trust rule | F |
| S33 | Display units differ from atomic token units | Verify the exact submitted atomic amount | F/L |
| S34 | Declared gas differs from simulated EVM consumption | Apply the target network's documented charging expectation | L |
| S35 | Transaction exceeds a configured protocol gas cap | Classify rejection and expose the relevant limit | F/L |
| S36 | Fee or balance prerequisites are insufficient | Classify the rejection without inventing a paid outcome | F/L |
| S37 | Application execution reverts after fees are charged | Distinguish fee expenditure from successful value delivery | F/L |
| S38 | Batched observations contain partial errors | Preserve per-operation uncertainty and error details | F |
| S39 | Faulty and repaired reference integrations run in CI | Fail the faulty behavior and pass the repair against the same oracle | F/M |
| S40 | Reports contain sensitive-looking inputs | Exclude credentials, keys, and unbroadcast signed payloads from artifacts | F |

Optional features, fixture-only events, and unavailable network capabilities will be documented explicitly. Live workloads and endpoint limits are agreed before execution.
