import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { createAdapter, parseQuantity, prepareTransfer } from './adapters.js';
import type { AdapterName } from './adapters.js';
import { startLocalNode } from './local-node.js';
import { startFaultProxy } from './proxy.js';
import { recover, submitOnce } from './recovery.js';

const runFile = promisify(execFile);

export interface DemoCase {
  adapter: AdapterName;
  scenario: 'baseline' | 'lost-acknowledgement-unsafe-retry' | 'lost-acknowledgement-durable-recovery';
  expectedOracle: 'pass' | 'reject';
  oraclePassed: boolean;
  deliveredWei: string;
  rawSubmissionRequests: number;
  acknowledgementsDropped: number;
  state: string;
  hash: string;
  applicationRecovery: 'same-process' | 'new-process-from-journal' | 'unsafe-new-payment';
}

export async function runDemo() {
  const node = await startLocalNode();
  const runDirectory = resolve('artifacts/private', `demo-${randomUUID()}`);
  await mkdir(runDirectory, { recursive: true });
  const cases: DemoCase[] = [];
  try {
    for (const name of ['viem', 'ethers'] as AdapterName[]) {
      for (const scenario of ['baseline', 'lost-acknowledgement-unsafe-retry', 'lost-acknowledgement-durable-recovery'] as const) {
        const key = generatePrivateKey();
        const account = privateKeyToAccount(key);
        const recipient = privateKeyToAccount(generatePrivateKey()).address;
        const direct = createAdapter(name, node.url);
        const proxy = scenario === 'baseline' ? null : await startFaultProxy(node.url);
        const submission = createAdapter(name, proxy?.url ?? node.url, 1_000);
        const journal = resolve(runDirectory, `${name}-${scenario}.json`);
        try {
          await direct.request('anvil_setBalance', [account.address, '0xde0b6b3a7640000']);
          const transfer = await prepareTransfer({ adapter: name, rpc: direct, chainId: 31337, privateKey: key, recipient, nonce: 0 });
          let state: string;
          let recovery: DemoCase['applicationRecovery'];
          if (scenario === 'lost-acknowledgement-unsafe-retry') {
            try { await submission.request('eth_sendRawTransaction', [transfer.raw]); }
            catch { /* Deliberately faulty example: the application treats uncertainty as failure. */ }
            const duplicate = await prepareTransfer({ adapter: name, rpc: direct, chainId: 31337, privateKey: key, recipient, nonce: 1 });
            await submission.request('eth_sendRawTransaction', [duplicate.raw]);
            state = 'unsafe-new-payment-submitted';
            recovery = 'unsafe-new-payment';
          } else {
            const submitted = await submitOnce(submission, transfer, 31337, journal);
            if (scenario === 'lost-acknowledgement-durable-recovery') {
              if (submitted.state !== 'uncertain') throw new Error('FAULT_DID_NOT_PRODUCE_UNCERTAINTY');
              // A new OS process receives only a journal path and a development RPC URL.
              // The signing key and raw transaction remain exclusively in this process.
              const childReport = resolve(runDirectory, `${name}-recovered`);
              await runFile(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('./cli.ts', import.meta.url)), 'recover', '--adapter', name, '--rpc', node.url, '--journal', journal, '--out', childReport], { windowsHide: true, timeout: 20_000, maxBuffer: 128_000 });
              const child = JSON.parse(await readFile(`${childReport}.json`, 'utf8')) as { operation: { state: string } };
              state = child.operation.state;
              recovery = 'new-process-from-journal';
            } else {
              state = (await recover(direct, journal)).state;
              recovery = 'same-process';
            }
          }
          const delivered = parseQuantity(await direct.request('eth_getBalance', [recipient, 'latest']));
          const expectedOracle = scenario === 'lost-acknowledgement-unsafe-retry' ? 'reject' : 'pass';
          const rawRequests = proxy?.counts.submittedRawTransactions ?? 1;
          const oraclePassed = delivered === 1n && rawRequests === 1 && state === 'included-local';
          cases.push({ adapter: name, scenario, expectedOracle, oraclePassed, deliveredWei: delivered.toString(), rawSubmissionRequests: rawRequests, acknowledgementsDropped: proxy?.counts.droppedAcknowledgements ?? 0, state, hash: transfer.hash, applicationRecovery: recovery });
        } finally { submission.close(); direct.close(); await proxy?.close(); }
      }
    }
    const demonstrated = cases.length === 6 && cases.every(item => item.oraclePassed === (item.expectedOracle === 'pass'));
    return {
      schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'local-evm',
      network: { chainId: 31337, clientVersion: node.version, finalityRule: 'canonical local inclusion only' },
      runtime: process.version, demonstrated, cases,
      limits: ['No New L1 or BSC testnet transaction is demonstrated by this local run.', 'Anvil is not a New L1 simulator.', 'The unsafe reference intentionally creates two one-wei local payments; the recovery reference creates one.'],
    };
  } finally { await node.close(); }
}
