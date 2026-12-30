import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import type { Address, Hash } from 'viem';
import { assertDevelopmentChain, parseQuantity } from './adapters.js';
import type { PreparedTransfer, RpcAdapter } from './adapters.js';

export type OperationState = 'prepared' | 'submitted' | 'uncertain' | 'unresolved' | 'executed-reverted' | 'included-local' | 'execution-finalized';
export interface Operation {
  schemaVersion: 1;
  chainId: 1105 | 31337;
  hash: Hash;
  from: Address;
  to: Address;
  nonce: number;
  valueWei: '1';
  state: OperationState;
  observedBlockNumber?: string;
  observedBlockHash?: string;
}

const addressPattern = /^0x[0-9a-f]{40}$/i;
const hashPattern = /^0x[0-9a-f]{64}$/i;
const states: OperationState[] = ['prepared', 'submitted', 'uncertain', 'unresolved', 'executed-reverted', 'included-local', 'execution-finalized'];

export function validateOperation(value: unknown): Operation {
  if (!value || typeof value !== 'object') throw new Error('INVALID_OPERATION_JOURNAL');
  const record = value as Record<string, unknown>;
  const permitted = new Set(['schemaVersion', 'chainId', 'hash', 'from', 'to', 'nonce', 'valueWei', 'state', 'observedBlockNumber', 'observedBlockHash']);
  if (Object.keys(record).some(key => !permitted.has(key))) throw new Error('UNEXPECTED_JOURNAL_FIELD');
  if (record.schemaVersion !== 1 || (record.chainId !== 1105 && record.chainId !== 31337)
    || typeof record.hash !== 'string' || !hashPattern.test(record.hash)
    || typeof record.from !== 'string' || !addressPattern.test(record.from)
    || typeof record.to !== 'string' || !addressPattern.test(record.to)
    || !Number.isSafeInteger(record.nonce) || (record.nonce as number) < 0
    || record.valueWei !== '1' || !states.includes(record.state as OperationState)) throw new Error('INVALID_OPERATION_JOURNAL');
  if (record.observedBlockNumber !== undefined) parseQuantity(record.observedBlockNumber);
  if (record.observedBlockHash !== undefined && (typeof record.observedBlockHash !== 'string' || !hashPattern.test(record.observedBlockHash))) throw new Error('INVALID_BLOCK_HASH');
  return record as unknown as Operation;
}

export async function saveOperation(path: string, operation: Operation): Promise<void> {
  validateOperation(operation);
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.tmp`;
  await writeFile(temporary, `${JSON.stringify(operation, null, 2)}\n`, { mode: 0o600 });
  await rename(temporary, path);
}

export async function loadOperation(path: string): Promise<Operation> {
  return validateOperation(JSON.parse(await readFile(path, 'utf8')));
}

export async function submitOnce(rpc: RpcAdapter, transfer: PreparedTransfer, chainId: 1105 | 31337, journal: string): Promise<Operation> {
  await assertDevelopmentChain(rpc, chainId);
  const operation: Operation = {
    schemaVersion: 1, chainId, hash: transfer.hash, from: transfer.from, to: transfer.to,
    nonce: transfer.nonce, valueWei: '1', state: 'prepared',
  };
  // Persist the locally computed identifier before a request can reach the network.
  // Never write keys or signed transaction bytes to the operation journal.
  validateOperation(operation);
  await mkdir(dirname(journal), { recursive: true });
  await writeFile(journal, `${JSON.stringify(operation, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  try {
    const admittedHash = await rpc.request('eth_sendRawTransaction', [transfer.raw]);
    operation.state = typeof admittedHash === 'string' && admittedHash.toLowerCase() === transfer.hash.toLowerCase() ? 'submitted' : 'uncertain';
  } catch {
    // Transport errors may contain signed bytes, so their text is not retained.
    operation.state = 'uncertain';
  }
  await saveOperation(journal, operation);
  return operation;
}

type Receipt = { transactionHash: string; blockHash: string; blockNumber: string; status: string };
function parseReceipt(value: unknown, expected: Hash): Receipt | null {
  if (value === null) return null;
  if (!value || typeof value !== 'object') throw new Error('INVALID_RECEIPT');
  const receipt = value as Record<string, unknown>;
  if (typeof receipt.transactionHash !== 'string' || receipt.transactionHash.toLowerCase() !== expected.toLowerCase()
    || typeof receipt.blockHash !== 'string' || !hashPattern.test(receipt.blockHash)
    || typeof receipt.blockNumber !== 'string' || (receipt.status !== '0x1' && receipt.status !== '0x0')) throw new Error('INVALID_RECEIPT');
  parseQuantity(receipt.blockNumber);
  return receipt as unknown as Receipt;
}

async function observe(rpc: RpcAdapter, operation: Operation): Promise<Operation> {
  const receipt = parseReceipt(await rpc.request('eth_getTransactionReceipt', [operation.hash]), operation.hash);
  if (receipt === null) return { ...operation, state: 'unresolved' };
  const blockValue = await rpc.request('eth_getBlockByNumber', [receipt.blockNumber, false]);
  if (!blockValue || typeof blockValue !== 'object') return { ...operation, state: 'unresolved' };
  const block = blockValue as Record<string, unknown>;
  if (typeof block.hash !== 'string' || block.hash.toLowerCase() !== receipt.blockHash.toLowerCase()) return { ...operation, state: 'unresolved' };
  const observed = { ...operation, observedBlockNumber: receipt.blockNumber, observedBlockHash: receipt.blockHash };
  if (receipt.status === '0x0') return { ...observed, state: 'executed-reverted' };
  if (operation.chainId === 31337) return { ...observed, state: 'included-local' };
  // New L1's documented execution-finalized height is a custom optional parameter.
  const finalized = parseQuantity(await rpc.request('eth_blockNumber', ['finalized']));
  if (parseQuantity(receipt.blockNumber) > finalized) return { ...observed, state: 'unresolved' };
  // Recheck the receipt and canonical block after reading the finalized height.
  const checkedReceipt = parseReceipt(await rpc.request('eth_getTransactionReceipt', [operation.hash]), operation.hash);
  const checkedBlock = await rpc.request('eth_getBlockByNumber', [receipt.blockNumber, false]);
  if (!checkedReceipt || checkedReceipt.status !== '0x1' || checkedReceipt.blockNumber !== receipt.blockNumber
    || checkedReceipt.blockHash.toLowerCase() !== receipt.blockHash.toLowerCase()
    || !checkedBlock || typeof checkedBlock !== 'object'
    || typeof (checkedBlock as Record<string, unknown>).hash !== 'string'
    || ((checkedBlock as Record<string, unknown>).hash as string).toLowerCase() !== receipt.blockHash.toLowerCase()) return { ...observed, state: 'unresolved' };
  return { ...observed, state: 'execution-finalized' };
}

export async function recover(rpc: RpcAdapter, journal: string, options: { attempts?: number; delayMs?: number } = {}): Promise<Operation> {
  let operation = await loadOperation(journal);
  await assertDevelopmentChain(rpc, operation.chainId);
  const attempts = options.attempts ?? 20;
  const delayMs = options.delayMs ?? 250;
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 120 || delayMs < 0 || delayMs > 5_000) throw new Error('INVALID_RECOVERY_BUDGET');
  for (let attempt = 0; attempt < attempts; attempt++) {
    try { operation = await observe(rpc, operation); }
    catch { operation = { ...operation, state: 'unresolved' }; }
    await saveOperation(journal, operation);
    if (['included-local', 'execution-finalized', 'executed-reverted'].includes(operation.state)) return operation;
    if (attempt + 1 < attempts) await delay(delayMs);
  }
  return operation;
}
