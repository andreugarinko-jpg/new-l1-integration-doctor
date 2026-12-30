import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import type { Hex } from 'viem';
import { assertDevelopmentChain, createAdapter, parseQuantity, prepareTransfer } from './adapters.js';
import type { AdapterName } from './adapters.js';
import { NEWL1_RPC } from './probe.js';
import { startFaultProxy } from './proxy.js';
import { loadOperation, submitOnce } from './recovery.js';

const runFile = promisify(execFile);
const keyHeader = '# Dedicated development-only New L1 Integration Doctor key. Never fund on mainnet.';

export async function developmentAccount() {
  const path = resolve('.env.devnet');
  try { await readFile(path); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    await writeFile(path, `${keyHeader}\nNEWL1_DEVNET_PRIVATE_KEY=${generatePrivateKey()}\n`, { flag: 'wx', mode: 0o600 });
  }
  const content = await readFile(path, 'utf8');
  const match = /^NEWL1_DEVNET_PRIVATE_KEY=(0x[0-9a-f]{64})$/m.exec(content);
  if (!content.startsWith(keyHeader) || !match?.[1]) throw new Error('UNEXPECTED_DEVNET_KEY_FILE');
  const privateKey = match[1] as Hex;
  return { privateKey, address: privateKeyToAccount(privateKey).address };
}

export async function runDevnetProof(send: boolean) {
  const account = await developmentAccount();
  const observer = createAdapter('viem', NEWL1_RPC);
  try {
    await assertDevelopmentChain(observer, 1105);
    const balance = parseQuantity(await observer.request('eth_getBalance', [account.address, 'latest']));
    const funding = {
      address: account.address, network: 'New L1 devnet', chainId: 1105,
      balanceWei: balance.toString(), requestedDevelopmentBalanceWei: '100000000000000',
      minimumBalanceForTwoTransfersWei: '42000000000002',
      source: 'https://docs.bnbchain.org/newl1/get-started/network-info/',
    };
    if (!send) return { schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'live-read-only', status: balance >= 42_000_000_000_002n ? 'ready' : 'blocked-awaiting-development-assets', funding, submittedTransactions: 0 };
    await mkdir(resolve('artifacts/private'), { recursive: true });
    const cases = [];
    for (const name of ['viem', 'ethers'] as AdapterName[]) {
      const journal = resolve('artifacts/private', `devnet-${name}.json`);
      let existing = false;
      try {
        const previous = await loadOperation(journal);
        if (previous.from.toLowerCase() !== account.address.toLowerCase() || previous.chainId !== 1105) throw new Error('DEVNET_JOURNAL_OWNER_MISMATCH');
        existing = true;
      } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
      let submittedThisRun = false;
      let droppedAcknowledgements: number | null = null;
      let rawSubmissionRequests: number | null = null;
      if (!existing) {
        const currentBalance = parseQuantity(await observer.request('eth_getBalance', [account.address, 'latest']));
        if (currentBalance < 21_000_000_000_001n) {
          cases.push({ adapter: name, status: 'blocked-awaiting-development-assets', submittedThisRun: false });
          continue;
        }
        const nonce = Number(parseQuantity(await observer.request('eth_getTransactionCount', [account.address, 'latest'])));
        const recipient = privateKeyToAccount(generatePrivateKey()).address;
        const transfer = await prepareTransfer({ adapter: name, rpc: observer, chainId: 1105, privateKey: account.privateKey, recipient, nonce });
        const proxy = await startFaultProxy(NEWL1_RPC);
        const submission = createAdapter(name, proxy.url, 5_000);
        try {
          await submitOnce(submission, transfer, 1105, journal);
          submittedThisRun = true;
          droppedAcknowledgements = proxy.counts.droppedAcknowledgements;
          rawSubmissionRequests = proxy.counts.submittedRawTransactions;
        } finally { submission.close(); await proxy.close(); }
      }
      const childOutput = resolve('artifacts/private', `devnet-${name}-recovery`);
      try {
        await runFile(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('./cli.ts', import.meta.url)), 'recover', '--adapter', name, '--rpc', NEWL1_RPC, '--journal', journal, '--out', childOutput], { windowsHide: true, timeout: 45_000, maxBuffer: 128_000 });
      } catch { /* Preserve and report the existing operation; never replace it with a new payment. */ }
      const operation = await loadOperation(journal);
      const delivered = parseQuantity(await observer.request('eth_getBalance', [operation.to, 'latest']));
      cases.push({ adapter: name, status: operation.state === 'execution-finalized' && delivered === 1n ? 'pass' : 'unresolved', submittedThisRun,
        droppedAcknowledgements, rawSubmissionRequests, hash: operation.hash, state: operation.state,
        deliveredWei: delivered.toString(), applicationRecovery: 'new-process-from-journal' });
    }
    return { schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'live-devnet', status: cases.length === 2 && cases.every(item => item.status === 'pass') ? 'pass' : 'blocked-or-unresolved', funding, cases,
      limits: ['Development assets only; each newly submitted transaction transfers one wei.', 'Recovery depends on the configured RPC and its canonical/finality observations.', 'Existing operation journals are resumed without submitting replacement payments.'] };
  } finally { observer.close(); }
}
