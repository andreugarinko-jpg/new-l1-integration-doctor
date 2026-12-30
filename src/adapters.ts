import { FetchRequest, JsonRpcProvider, Wallet, keccak256 as ethersHash } from 'ethers';
import { createPublicClient, http, keccak256, rpcSchema } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import type { Address, Hash, Hex } from 'viem';

export type AdapterName = 'viem' | 'ethers';
export interface RpcAdapter {
  readonly name: AdapterName;
  request(method: string, params?: readonly unknown[]): Promise<unknown>;
  close(): void;
}

type DoctorSchema = [{ Method: string; Parameters: unknown[]; ReturnType: unknown }];

export function createAdapter(name: AdapterName, url: string, timeoutMs = 5_000): RpcAdapter {
  if (name === 'viem') {
    const client = createPublicClient({
      rpcSchema: rpcSchema<DoctorSchema>(),
      transport: http(url, { retryCount: 0, timeout: timeoutMs }),
    });
    return {
      name,
      request: (method, params = []) => client.request({ method, params: [...params] }),
      close() {},
    };
  }
  const connection = new FetchRequest(url);
  connection.timeout = timeoutMs;
  const provider = new JsonRpcProvider(connection, undefined, { batchMaxCount: 1, cacheTimeout: -1 });
  return {
    name,
    request: (method, params = []) => provider.send(method, [...params]) as Promise<unknown>,
    close: () => provider.destroy(),
  };
}

export function parseQuantity(value: unknown): bigint {
  if (typeof value !== 'string' || !/^0x[0-9a-f]+$/i.test(value)) throw new Error('INVALID_RPC_QUANTITY');
  return BigInt(value);
}

export async function assertDevelopmentChain(rpc: RpcAdapter, expected: 1105 | 31337): Promise<void> {
  const actual = parseQuantity(await rpc.request('eth_chainId'));
  if (actual !== BigInt(expected)) throw new Error('DEVELOPMENT_CHAIN_MISMATCH');
}

export interface PreparedTransfer {
  raw: Hex;
  hash: Hash;
  from: Address;
  to: Address;
  nonce: number;
  valueWei: string;
}

export async function prepareTransfer(options: {
  adapter: AdapterName;
  rpc: RpcAdapter;
  chainId: 1105 | 31337;
  privateKey: Hex;
  recipient: Address;
  nonce: number;
  value?: bigint;
}): Promise<PreparedTransfer> {
  await assertDevelopmentChain(options.rpc, options.chainId);
  if (!Number.isSafeInteger(options.nonce) || options.nonce < 0) throw new Error('INVALID_NONCE');
  const value = options.value ?? 1n;
  if (value !== 1n) throw new Error('PROTOTYPE_TRANSFERS_EXACTLY_ONE_WEI');
  const account = privateKeyToAccount(options.privateKey);
  let raw: Hex;
  let hash: Hash;
  if (options.adapter === 'viem') {
    raw = await account.signTransaction({
      type: 'legacy', chainId: options.chainId, nonce: options.nonce, to: options.recipient,
      value, gas: 21_000n, gasPrice: 1_000_000_000n,
    });
    hash = keccak256(raw);
  } else {
    const wallet = new Wallet(options.privateKey);
    raw = await wallet.signTransaction({
      type: 0, chainId: options.chainId, nonce: options.nonce, to: options.recipient,
      value, gasLimit: 21_000n, gasPrice: 1_000_000_000n,
    }) as Hex;
    hash = ethersHash(raw) as Hash;
  }
  return { raw, hash, from: account.address, to: options.recipient, nonce: options.nonce, valueWei: value.toString() };
}
