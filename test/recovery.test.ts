import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import type { Address, Hash } from 'viem';
import { parseQuantity, prepareTransfer } from '../src/adapters.js';
import type { RpcAdapter } from '../src/adapters.js';
import { loadOperation, recover, saveOperation, submitOnce, validateOperation } from '../src/recovery.js';
import type { Operation } from '../src/recovery.js';

const root = resolve('artifacts/private');
const ownedDirectories: string[] = [];
const transactionHash = `0x${'11'.repeat(32)}` as Hash;
const blockHash = `0x${'22'.repeat(32)}`;
const operation: Operation = {
  schemaVersion: 1, chainId: 1105, hash: transactionHash,
  from: `0x${'33'.repeat(20)}` as Address, to: `0x${'44'.repeat(20)}` as Address,
  nonce: 0, valueWei: '1', state: 'uncertain',
};
const receipt = { transactionHash, blockHash, blockNumber: '0x10', status: '0x1' };

async function journal(): Promise<string> {
  await mkdir(root, { recursive: true });
  const directory = await mkdtemp(join(root, 'test-'));
  ownedDirectories.push(directory);
  const path = join(directory, 'operation.json');
  await saveOperation(path, operation);
  return path;
}

afterEach(async () => {
  for (const directory of ownedDirectories.splice(0)) {
    if (dirname(resolve(directory)) !== root || !basename(directory).startsWith('test-')) throw new Error('UNSAFE_TEST_CLEANUP');
    await rm(directory, { recursive: true, force: true });
  }
});

function fixture(handler: (method: string, call: number) => unknown): { rpc: RpcAdapter; calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    rpc: { name: 'viem', close() {}, async request(method) { calls.push(method); return handler(method, calls.filter(item => item === method).length); } },
  };
}

test('a null receipt stays unresolved and recovery never submits a transaction', async () => {
  const { rpc, calls } = fixture(method => method === 'eth_chainId' ? '0x451' : null);
  const result = await recover(rpc, await journal(), { attempts: 2, delayMs: 0 });
  assert.equal(result.state, 'unresolved');
  assert.equal(calls.includes('eth_sendRawTransaction'), false);
  assert.equal(calls.filter(item => item === 'eth_getTransactionReceipt').length, 2);
});

test('a non-canonical receipt block cannot establish success', async () => {
  const { rpc } = fixture(method => method === 'eth_chainId' ? '0x451' : method === 'eth_getTransactionReceipt' ? receipt : { hash: `0x${'55'.repeat(32)}` });
  assert.equal((await recover(rpc, await journal(), { attempts: 1 })).state, 'unresolved');
});

test('an executed transaction above execution-finalized height remains unresolved', async () => {
  const { rpc } = fixture(method => method === 'eth_chainId' ? '0x451' : method === 'eth_getTransactionReceipt' ? receipt : method === 'eth_blockNumber' ? '0xf' : { hash: blockHash });
  assert.equal((await recover(rpc, await journal(), { attempts: 1 })).state, 'unresolved');
});

test('successful receipt, execution-finalized height, and canonical recheck establish the declared RPC-based result', async () => {
  const { rpc, calls } = fixture(method => method === 'eth_chainId' ? '0x451' : method === 'eth_getTransactionReceipt' ? receipt : method === 'eth_blockNumber' ? '0x10' : { hash: blockHash });
  assert.equal((await recover(rpc, await journal(), { attempts: 1 })).state, 'execution-finalized');
  assert.equal(calls.filter(item => item === 'eth_getTransactionReceipt').length, 2);
  assert.equal(calls.filter(item => item === 'eth_getBlockByNumber').length, 2);
});

test('a receipt change during finality recheck prevents success', async () => {
  const { rpc } = fixture((method, call) => method === 'eth_chainId' ? '0x451' : method === 'eth_getTransactionReceipt' ? (call === 1 ? receipt : null) : method === 'eth_blockNumber' ? '0x10' : { hash: blockHash });
  assert.equal((await recover(rpc, await journal(), { attempts: 1 })).state, 'unresolved');
});

test('a receipt for a different transaction cannot establish success', async () => {
  const { rpc } = fixture(method => method === 'eth_chainId' ? '0x451' : { ...receipt, transactionHash: `0x${'66'.repeat(32)}` });
  assert.equal((await recover(rpc, await journal(), { attempts: 1 })).state, 'unresolved');
});

test('execution reversion is never classified as successful payment', async () => {
  const { rpc } = fixture(method => method === 'eth_chainId' ? '0x451' : method === 'eth_getTransactionReceipt' ? { ...receipt, status: '0x0' } : { hash: blockHash });
  assert.equal((await recover(rpc, await journal(), { attempts: 1 })).state, 'executed-reverted');
});

test('network errors preserve resumable evidence without storing exception text', async () => {
  const path = await journal();
  const { rpc } = fixture(method => { if (method === 'eth_chainId') return '0x451'; throw new Error('sensitive-error-text'); });
  assert.equal((await recover(rpc, path, { attempts: 1 })).state, 'unresolved');
  assert.equal((await readFile(path, 'utf8')).includes('sensitive-error-text'), false);
  assert.equal((await loadOperation(path)).hash, transactionHash);
});

test('a mainnet or wrong-chain response stops recovery before receipt polling', async () => {
  const { rpc, calls } = fixture(() => '0x1');
  await assert.rejects(recover(rpc, await journal()), /DEVELOPMENT_CHAIN_MISMATCH/);
  assert.deepEqual(calls, ['eth_chainId']);
});

test('journals reject secret fields and invalid network identifiers', () => {
  assert.throws(() => validateOperation({ ...operation, privateKey: 'not-permitted' }), /UNEXPECTED_JOURNAL_FIELD/);
  assert.throws(() => validateOperation({ ...operation, chainId: 1 }), /INVALID_OPERATION_JOURNAL/);
});

test('reusing an existing operation journal cannot broadcast a new transfer', async () => {
  const { rpc, calls } = fixture(() => '0x451');
  await assert.rejects(submitOnce(rpc, { raw: '0x01', hash: transactionHash, from: operation.from, to: operation.to, nonce: 0, valueWei: '1' }, 1105, await journal()));
  assert.equal(calls.includes('eth_sendRawTransaction'), false);
});

test('signing helper rejects a wrong chain before signing or broadcasting', async () => {
  const { rpc, calls } = fixture(() => '0x1');
  const key = generatePrivateKey();
  await assert.rejects(prepareTransfer({ adapter: 'viem', rpc, chainId: 1105, privateKey: key, recipient: privateKeyToAccount(generatePrivateKey()).address, nonce: 0 }), /DEVELOPMENT_CHAIN_MISMATCH/);
  assert.deepEqual(calls, ['eth_chainId']);
});

test('malformed quantities cannot be interpreted as block heights', () => {
  for (const value of [null, 10, '12', '0x', '-0x1', '0xz']) assert.throws(() => parseQuantity(value), /INVALID_RPC_QUANTITY/);
});
