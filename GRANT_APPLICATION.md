# BNB Chain Grant Application Draft

> Submitted proposal baseline, 2026-12-30. The body below preserves the proposal's status at submission. Subsequent feasibility work and executed results are recorded separately in [PROTOTYPE_RESULTS.md](docs/PROTOTYPE_RESULTS.md); they do not represent completion of the proposed milestones.

## Project name

New L1 Integration Doctor

## Brief company / project description

An independent developer-led open-source project focused on application integration reliability in the BNB Chain ecosystem. The proposed toolkit helps teams reproduce interrupted transaction workflows, distinguish uncertain outcomes from failures, and repeat integration checks locally and in CI.

## Segment

Infrastructure/Tools

## Requested grant

USD 50,000

## Technical documentation

[Technical proposal](https://github.com/andreugarinko-jpg/new-l1-integration-doctor/blob/main/docs/TECHNICAL_PROPOSAL.md)

## Grant project summary

New L1 Integration Doctor is an open-source toolkit for application teams adopting BNB Chain's New L1. It will turn documented transaction-lifecycle requirements into repeatable application-level checks for status handling, delayed receipts, connection interruptions, provider changes, restart recovery, and relevant fee/RPC assumptions.

Deliverables include a reusable TypeScript harness and CLI, at least 40 distinct scenarios, two SDK adapters, three reference integrations, JSON/HTML reports, CI examples, documentation, independent technical review, and handover. Original project code and documentation will be MIT licensed.

BSC Testnet will provide a comparison baseline. New L1 checks will target an agreed deployment and client version. All transaction execution will use development assets. Reports will separate live execution, controlled simulations, blocked checks, and unsupported features.

The proposal complements existing SDKs, BNB protocol examples, and EVM testing tools. Implementation has not started; this application does not claim a working product or completed pilot integrations.

## Grant project milestones

M1, weeks 1-2, $10,000: agree requirements and versions; map existing BNB examples/scenario tooling; demonstrate baseline scenarios; confirm adapter feasibility and measurable acceptance criteria.

M2, weeks 3-6, $15,000: deliver the harness and CLI, at least 25 documented scenarios, controlled interruption fixtures, and initial reports.

M3, weeks 7-10, $15,000: expand to at least 40 scenarios; deliver two agreed SDK adapters, three reference integrations, and CI examples. Recruit pilot users and incorporate available feedback.

M4, weeks 11-14, $10,000: complete independent technical review and remediation; publish v1, final evidence, documentation, and handover, including independent setup verification.

Budget: engineering/integrations/documentation 680h x $60 = $40,800; handover/setup verification 40h x $60 = $2,400; independent review estimate $5,000; development infrastructure/CI estimate $1,800. Total $50,000.

Review deadlines, remediation rounds, target versions, and network-dependent criteria will be agreed before implementation. The project concludes at final acceptance and handover; subsequent work requires a separate scope and budget.

## Ecosystem benefit

Application teams will receive a shared way to detect integration regressions before release, repeat checks after dependency or provider changes, and produce reproducible evidence for SDK and infrastructure maintainers.

The toolkit will focus on what a consuming application does after uncertain submissions or interrupted connections, rather than treating an RPC timeout or missing receipt as proof of failure. Each check will identify its documented requirement, tested versions, expected and observed behavior, and reproduction steps.

Success will be evidenced by distinct documented checks, demonstrated adapters and reference integrations, independent execution, technical review, and pilot feedback where obtained. Pilot participation is a recruitment target; no partnerships or adoption figures are claimed.

## Grant project innovation

The contribution is an executable application-level integration checklist combined with controlled interruption and recovery scenarios, reusable SDK adapters, and actionable CI reports for New L1.

Controlled faulty reference integrations will demonstrate that the suite detects the errors it claims to cover. Repaired versions will demonstrate the expected behavior. Every check will record its requirement and supported versions.

M1 will map existing BNB examples and scenario tooling to the proposed scope, so that funding targets additional application-level coverage. The project does not claim to be the first or only blockchain testing toolkit.

## Competitive landscape

BNB publishes New L1 protocol demonstrations, and its Quick Guide references an end-to-end scenario suite. The scope and availability of that suite need confirmation with the protocol team. New L1 Integration Doctor will focus on the consuming application's recovery decisions, interruption handling, SDK integration, and CI evidence.

Foundry/Anvil provides local EVM testing infrastructure. Tenderly provides transaction simulation and debugging. Ethereum Hive tests client integration and compatibility. Established tools will be reused where appropriate; the proposal is not a replacement blockchain simulator or client conformance framework.

## Team background

The proposed lead is an independent developer based in Latvia, with availability of up to 70 hours per week for the project. Implementation would be AI-assisted, with an independent EVM technical review included in the budget. The reviewer has not yet been selected. No additional team members or affiliations are claimed.

## Completion

The grant funds a defined release and handover. Acceptance is against agreed criteria and recorded versions. Review deadlines and remediation rounds will be agreed before work starts. Subsequent maintenance, hosting, support, or compatibility updates require a separately agreed scope and budget.

## Applicant contact

Project lead: Andrejs Ugarinko.

Email: andre.ugarinko@gmail.com

Telegram: [@UgaLabs](https://t.me/UgaLabs)

Applicant eligibility, legal status, profile links, and funding/token history must be entered accurately in the BNB application form.
