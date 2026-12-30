# New L1 Integration Doctor

An open-source proposal for application-level transaction recovery and integration checks for BNB Chain's New L1.

**Status: proposal and technical design. Implementation has not started.** No SDK compatibility, network execution, pilot adoption, or test results are claimed by this repository.

## Purpose

Help application teams check what their software does when a transaction submission is interrupted, receipts are delayed, a provider changes, or an application restarts. Developers would connect an application through a small test adapter and run repeatable checks locally and in CI.

The proposed toolkit complements BNB's protocol examples and established EVM development tools. It focuses on the consuming application's decisions, recovery behavior, and diagnostic evidence.

## Proposed grant

- Request: USD 50,000.
- Delivery: 12-14 calendar weeks from the agreed start, subject to confirmed network access and target versions.
- Output: TypeScript harness and CLI, at least 40 distinct scenarios, two SDK adapters, three reference integrations, JSON/HTML reports, documentation, independent technical review, and handover.
- Networks: development assets only; BSC Testnet baseline and an agreed New L1 devnet deployment.
- Completion: final milestone acceptance and handover. Follow-on work requires a separate scope and budget.
- License: MIT for original project code and documentation; dependencies retain their own licenses.

## Documents

- [Grant application draft](GRANT_APPLICATION.md)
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

No installation command, executable release, demo, endorsement, or grant award is available at this stage.
