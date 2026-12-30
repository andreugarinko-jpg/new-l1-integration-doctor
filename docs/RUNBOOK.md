# Prototype Runbook

## Local checks

Install Node.js 24 and npm. From the repository root:

```sh
npm ci
npm run typecheck
npm run test:report
npm run demo
```

The official Anvil binary for the host platform is an optional npm dependency. Windows x64 was executed locally; Linux and Windows CI are configured. Other platform/architecture combinations have not been verified. This is a source-run prototype, not a published npm package.

The test runner exercises 17 checks. The demo starts and stops its own localhost-only node and fault proxy. It uses disposable local keys only, writes private operation journals beneath ignored `artifacts/private/`, and emits publishable JSON/HTML beneath `artifacts/reports/`. It introduces no fault into public infrastructure.

Expected outcome: six cases with `demonstrated: true`. In each SDK's deliberately faulty case, `oraclePassed: false` is the correct rejection. The repaired case must record one raw submission, one delivered wei, and `applicationRecovery: new-process-from-journal`.

## Read-only New L1 probe

```sh
npm run probe
npm run devnet
npm run doctor -- bridge
```

`probe` calls the documented New L1 devnet at `https://newl1-devnet-rpc.bnbchain.org/`. `devnet` prepares a dedicated ignored development key if absent and reports its public address/balance. `bridge` reads the documented BSC Testnet TokenHub and balances. None of these commands broadcasts a transaction without `--send`.

Exit code 2 means blocked or unresolved; it is not a successful live proof. Reports include their observation timestamps. Availability, fees, client versions, and balances can change after the recorded observation.

## Free development assets

Use only a dedicated development account. Never fund this workflow on mainnet, paste keys into a site, or commit `.env.devnet`. The [official BNB faucet documentation](https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/) identifies its Telegram support bot as an alternative funding channel.

For the currently prepared development account, the request text is:

> I would like to get 0.001 tBNB on BSC Testnet (chain ID 97) to 0x57365d5d38b4a96CF211FaE97797b107cA268d8F for New L1 integration testing.

Send only to the official account linked from those docs: [@bnbchain_official_bot](https://t.me/bnbchain_official_bot). A fresh clone creates a different dedicated account, so substitute its public address. The applicant submitted this request and free test assets arrived; the recorded live proof is no longer blocked on funding.

After assets arrive, the following commands attempt development-only writes:

```sh
npm run doctor -- bridge --send
npm run devnet -- --send
```

The bridge path checks source chain 97, destination 1105, published contract code, fee bounds, balance, and gas estimate. It transfers 0.0001 test BNB plus the queried delivery fee and source gas. The observed minimum fee was 0.0003 test BNB. The source transaction hash is persisted before broadcast; subsequent runs reconcile the same operation instead of creating another. Destination balance establishes availability only, not bridge finality or independent attribution. The [recorded source operation](../artifacts/reports/bridge-proof.json) succeeded and assets became available on New L1.

The live proof transfers one wei per SDK to disposable development recipients, deliberately loses the successful acknowledgement locally, and starts a keyless recovery process. Existing journals are resumed. Do not delete journals to resolve uncertainty or create a replacement transfer. If no receipt/finality evidence is available, preserve the unresolved result; a timeout does not establish failure.

Readiness commands and `--send` commands write separate report files. The committed [live proof](../artifacts/reports/newl1-devnet-proof.json) records the first executed submissions; later runs with those journals reconcile existing hashes and report no new submission. For a read-only recheck of either journal, use:

```sh
npm run doctor -- recover --adapter viem --rpc https://newl1-devnet-rpc.bnbchain.org/ --journal artifacts/private/devnet-viem.json --out artifacts/reports/newl1-viem-recovery
npm run doctor -- recover --adapter ethers --rpc https://newl1-devnet-rpc.bnbchain.org/ --journal artifacts/private/devnet-ethers.json --out artifacts/reports/newl1-ethers-recovery
```

The live-write paths are prototypes, not audited wallet or bridge tooling. Their tests do not establish production suitability. All writes are confined by chain checks to the documented development networks.

## Reports and video

JSON/HTML reports redact known credential fields, URL authentication/query values, and signed bytes. Review artifacts before publishing; the formatter is not a general secret-detection guarantee. CI uploads only named local reports and JUnit output, never the private directory or environment files.

Inspected reports from the completed Windows/Ubuntu CI run are preserved under `artifacts/reports/ci/`, with source commit, artifact digests, and verification results in `verification.json`. These are historical snapshots of that implementation commit. They demonstrate local-EVM execution on GitHub runners; live-devnet results are stored separately. CI uploads have a 14-day retention period, while the committed copies remain in repository history.

The committed [MP4](../artifacts/demo/evidence-walkthrough.mp4) is a silent walkthrough of actual executed reports. To regenerate it, provide an FFmpeg build with `drawtext` through `FFMPEG_PATH`, a font through `DOCTOR_VIDEO_FONT` if the default is unavailable, and first generate the demo, probe, live-devnet proof, and JUnit files. Then run `npm run video`. The renderer also recognizes an optional `ffmpeg-static` installation in ignored `artifacts/private/video-tools`; that tool is not a project or CI dependency.
