import { execFile } from 'node:child_process';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import type { DemoCase } from '../src/demo.js';

const run = promisify(execFile);
const privateRoot = resolve('artifacts/private');
await mkdir(privateRoot, { recursive: true });
const report = JSON.parse(await readFile('artifacts/reports/local-recovery-demo.json', 'utf8')) as { generatedAt: string; demonstrated: boolean; network: { clientVersion: string }; cases: DemoCase[] };
const probe = JSON.parse(await readFile('artifacts/reports/newl1-probe.json', 'utf8')) as { generatedAt: string; observations: { adapter: string; status: string; clientVersion?: string }[] };
const live = JSON.parse(await readFile('artifacts/reports/newl1-devnet-proof.json', 'utf8')) as { generatedAt: string; status: string; cases: { adapter: string; status: string; hash: string; state: string; deliveredWei: string }[] };
const tests = await readFile('artifacts/reports/tests.junit.xml', 'utf8');
const testCount = (tests.match(/<testcase\s/g) ?? []).length;
const failureCount = (tests.match(/<failure(?:\s|>)/g) ?? []).length;
const dependencies = JSON.parse(await readFile('package.json', 'utf8')) as { dependencies: Record<string, string> };
const toolRequire = createRequire(resolve('artifacts/private/video-tools/package.json'));
const ffmpeg: string = process.env.FFMPEG_PATH ?? toolRequire('ffmpeg-static');
const fontSource = process.env.DOCTOR_VIDEO_FONT ?? (process.platform === 'win32' ? 'C:/Windows/Fonts/consola.ttf' : '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf');
await copyFile(fontSource, resolve(privateRoot, 'video-font.ttf'));

function result(adapter: string, scenario: DemoCase['scenario']): DemoCase {
  const found = report.cases.find(item => item.adapter === adapter && item.scenario === scenario);
  if (!found) throw new Error('Missing executed demo case');
  return found;
}
const viemUnsafe = result('viem', 'lost-acknowledgement-unsafe-retry');
const viemSafe = result('viem', 'lost-acknowledgement-durable-recovery');
const ethersUnsafe = result('ethers', 'lost-acknowledgement-unsafe-retry');
const ethersSafe = result('ethers', 'lost-acknowledgement-durable-recovery');
const slides = [
  ['NEW L1 INTEGRATION DOCTOR', 'Executed prototype evidence', `Recorded reports: ${report.generatedAt}`, '', 'Application-level transaction recovery', 'Silent evidence walkthrough - not a screen recording'],
  ['LIVE NETWORK READS', 'New L1 devnet | chain ID 1105', ...probe.observations.map(item => `${item.adapter}: ${item.status} | ${item.clientVersion ?? 'unavailable'}`), '', 'This probe submitted no live transaction.'],
  ['THE FAILURE WE EXERCISE', '1. Client signs a one-wei development transfer.', '2. Node accepts it.', '3. Local proxy drops the acknowledgement.', '4. The client must reconcile the uncertain outcome.', '', 'The proxy does not disrupt public infrastructure.'],
  ['VIEM: UNSAFE REFERENCE', `Raw submissions: ${viemUnsafe.rawSubmissionRequests}`, `Recipient received: ${viemUnsafe.deliveredWei} wei | intended: 1 wei`, `Oracle result: ${viemUnsafe.oraclePassed ? 'PASS' : 'REJECT - duplicate payment detected'}`, '', 'The faulty application signs a new payment after uncertainty.'],
  ['VIEM: DURABLE RECOVERY', `Raw submissions: ${viemSafe.rawSubmissionRequests}`, `Recipient received: ${viemSafe.deliveredWei} wei`, `State: ${viemSafe.state}`, `Recovery: ${viemSafe.applicationRecovery}`, '', 'A new process resumes the saved operation hash.'],
  ['ETHERS: UNSAFE REFERENCE', `Raw submissions: ${ethersUnsafe.rawSubmissionRequests}`, `Recipient received: ${ethersUnsafe.deliveredWei} wei | intended: 1 wei`, `Oracle result: ${ethersUnsafe.oraclePassed ? 'PASS' : 'REJECT - duplicate payment detected'}`, '', 'Same application error, independently exercised SDK.'],
  ['ETHERS: DURABLE RECOVERY', `Raw submissions: ${ethersSafe.rawSubmissionRequests}`, `Recipient received: ${ethersSafe.deliveredWei} wei`, `State: ${ethersSafe.state}`, `Recovery: ${ethersSafe.applicationRecovery}`, '', 'Recovery requires no signing key in the new process.'],
  ['AUTOMATED VERIFICATION', `Executed tests: ${testCount} | failures: ${failureCount}`, `Local node: ${report.network.clientVersion}`, `viem ${dependencies.dependencies.viem} | ethers ${dependencies.dependencies.ethers}`, '', 'Checks cover uncertainty, canonical mismatch, finality', 'rechecks, wrong-chain rejection, and report redaction.'],
  ['LIVE NEW L1 TRANSACTION RECOVERY', `Executed: ${live.generatedAt} | ${live.status}`, ...live.cases.flatMap(item => [`${item.adapter}: ${item.state} | received ${item.deliveredWei} wei`, item.hash]), '', 'Both resumed the original hash in a keyless new process.'],
  ['SCOPE OF THIS EVIDENCE', 'Anvil is a local EVM, not a New L1 simulator.', 'Local inclusion is not New L1 execution finality.', 'New L1 reads and one-wei recovery were executed live.', 'Live results trust the configured RPC observations.', '', 'The prototype does not implement all 40 proposed scenarios.'],
  ['UPSTREAM COVERAGE AUDIT', 'Official BNB protocol examples were inspected.', 'Docs revision: 5294ff612c81b63b01efd34bc418317b70c2f736', 'A full scenario suite is referenced but not available', 'in the reviewed New L1 documentation directory.', '', 'Additional scope: application interruption + CI evidence.'],
  ['REVIEW THE EXECUTED ARTIFACTS', 'Source, audit, reports, and reproduction instructions:', '', 'github.com/andreugarinko-jpg/new-l1-integration-doctor', '', `Local demonstration: ${report.demonstrated ? 'PASS' : 'CHECK REPORT'}`, 'Grant proposal: USD 50,000 | MIT source'],
];
for (let index = 0; index < slides.length; index++) {
  const lines = slides[index]!;
  await writeFile(resolve(privateRoot, `video-title-${index}.txt`), lines[0]!);
  await writeFile(resolve(privateRoot, `video-body-${index}.txt`), lines.slice(1).join('\n'));
}
const filters = slides.flatMap((_, index) => {
  const start = index * 10;
  const end = start + 10;
  return [
    `drawtext=fontfile=artifacts/private/video-font.ttf:textfile=artifacts/private/video-title-${index}.txt:expansion=none:fontsize=42:fontcolor=0xf4c64e:x=80:y=70:enable='gte(t,${start})*lt(t,${end})'`,
    `drawtext=fontfile=artifacts/private/video-font.ttf:textfile=artifacts/private/video-body-${index}.txt:expansion=none:fontsize=27:fontcolor=0xedf1f8:x=80:y=175:line_spacing=15:enable='gte(t,${start})*lt(t,${end})'`,
  ];
});
await mkdir('artifacts/demo', { recursive: true });
const output = 'artifacts/demo/evidence-walkthrough.mp4';
await run(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x10141c:s=1280x720:r=15:d=120', '-vf', filters.join(','), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', output], { windowsHide: true, maxBuffer: 1_000_000 });
console.log(JSON.stringify({ video: output, durationSeconds: 120, audio: false, sourceMode: 'executed-report-walkthrough', testCount, failureCount }));
