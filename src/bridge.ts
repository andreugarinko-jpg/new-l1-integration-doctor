import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createPublicClient, encodeFunctionData, http, keccak256, parseAbi } from 'viem';
import type { Address, Hash, Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { createAdapter, parseQuantity } from './adapters.js';
import { developmentAccount } from './devnet.js';
import { NEWL1_RPC } from './probe.js';

export const BSC_TESTNET_RPC = 'https://bsc-testnet-dataseed.bnbchain.org';
// Published in the official BNB docs at the source revision recorded below.
export const BSC_TESTNET_TOKEN_HUB = '0x89846F3935edAAF1D9343d8C28F32Ff7A4F28215' as Address;
export const BRIDGE_SOURCE = 'https://github.com/bnb-chain/bnb-chain.github.io/blob/5294ff612c81b63b01efd34bc418317b70c2f736/docs/newl1/developers/cross-chain-bridge.md';
const abi = parseAbi([
  'function minDeliveryFee() view returns (uint128)',
  'function maxDeliveryFee() view returns (uint128)',
  'function paused() view returns (bool)',
  'function frozen() view returns (bool)',
  'function transferOut(address recipient, uint128 deliveryFee) payable',
]);

interface BridgeJournal {
  schemaVersion: 1;
  sourceChainId: 97;
  destinationChainId: 1105;
  address: Address;
  hash: Hash;
  amountWei: '100000000000000';
}

export async function bridgeDevelopmentAssets(send: boolean) {
  const account = await developmentAccount();
  const source = createPublicClient({ transport: http(BSC_TESTNET_RPC, { retryCount: 0, timeout: 5_000 }) });
  const destination = createAdapter('viem', NEWL1_RPC);
  const path = resolve('artifacts/private/bridge-operation.json');
  const amount = 100_000_000_000_000n;
  try {
    if (await source.getChainId() !== 97 || parseQuantity(await destination.request('eth_chainId')) !== 1105n) throw new Error('DEVELOPMENT_CHAIN_MISMATCH');
    const code = await source.getCode({ address: BSC_TESTNET_TOKEN_HUB });
    if (!code || code === '0x') throw new Error('DOCUMENTED_BRIDGE_NOT_DEPLOYED');
    const minFee = await source.readContract({ address: BSC_TESTNET_TOKEN_HUB, abi, functionName: 'minDeliveryFee' });
    const maxFee = await source.readContract({ address: BSC_TESTNET_TOKEN_HUB, abi, functionName: 'maxDeliveryFee' });
    const paused = await source.readContract({ address: BSC_TESTNET_TOKEN_HUB, abi, functionName: 'paused' });
    const frozen = await source.readContract({ address: BSC_TESTNET_TOKEN_HUB, abi, functionName: 'frozen' });
    if (minFee > maxFee || minFee > 1_000_000_000_000_000n) throw new Error('BRIDGE_FEE_EXCEEDS_DEVELOPMENT_BUDGET');
    let destinationBalance = parseQuantity(await destination.request('eth_getBalance', [account.address, 'latest']));
    const sourceBalance = await source.getBalance({ address: account.address });
    const context = { sourceChainId: 97, destinationChainId: 1105, address: account.address, sourceBalanceWei: sourceBalance.toString(), destinationBalanceWei: destinationBalance.toString(), amountWei: amount.toString(), minDeliveryFeeWei: minFee.toString(), paused, frozen, contractSource: BRIDGE_SOURCE };
    let journal: BridgeJournal | undefined;
    try { journal = JSON.parse(await readFile(path, 'utf8')) as BridgeJournal; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    if (journal && (journal.schemaVersion !== 1 || journal.sourceChainId !== 97 || journal.destinationChainId !== 1105
      || journal.address.toLowerCase() !== account.address.toLowerCase() || journal.amountWei !== '100000000000000' || !/^0x[0-9a-f]{64}$/i.test(journal.hash))) throw new Error('INVALID_BRIDGE_JOURNAL');
    if (destinationBalance >= amount) return { schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'live-read-only', status: 'destination-already-funded', ...context, submittedTransactionsThisRun: 0 };
    if (!send) return { schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'live-read-only', status: journal ? 'existing-bridge-operation' : sourceBalance >= amount + minFee ? 'ready-for-gas-estimate' : 'blocked-awaiting-bsc-testnet-assets', ...context, submittedTransactionsThisRun: 0 };
    let submittedTransactionsThisRun = 0;
    if (!journal) {
      if (paused || frozen) throw new Error('BRIDGE_NOT_CURRENTLY_AVAILABLE');
      if (sourceBalance < amount + minFee) return { schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'live-read-only', status: 'blocked-awaiting-bsc-testnet-assets', ...context, submittedTransactionsThisRun: 0 };
      const signer = privateKeyToAccount(account.privateKey);
      const estimated = await source.estimateContractGas({ address: BSC_TESTNET_TOKEN_HUB, abi, functionName: 'transferOut', args: [account.address, minFee], value: amount + minFee, account: signer });
      const gas = estimated + estimated / 10n;
      const gasPrice = 1_000_000_000n;
      if (gas > 1_000_000n || sourceBalance < amount + minFee + gas * gasPrice) throw new Error('INSUFFICIENT_BRIDGE_TEST_BUDGET');
      const nonce = await source.getTransactionCount({ address: account.address, blockTag: 'pending' });
      const raw = await signer.signTransaction({ type: 'legacy', chainId: 97, nonce, to: BSC_TESTNET_TOKEN_HUB, value: amount + minFee, gas, gasPrice, data: encodeFunctionData({ abi, functionName: 'transferOut', args: [account.address, minFee] }) });
      journal = { schemaVersion: 1, sourceChainId: 97, destinationChainId: 1105, address: account.address, hash: keccak256(raw), amountWei: '100000000000000' };
      await mkdir(resolve('artifacts/private'), { recursive: true });
      await writeFile(path, `${JSON.stringify(journal, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
      try { await source.request({ method: 'eth_sendRawTransaction', params: [raw as Hex] }); }
      catch { /* Reconcile the persisted hash; do not generate or submit another bridge transfer. */ }
      submittedTransactionsThisRun = 1;
    }
    let sourceStatus = 'pending-or-unknown';
    for (let attempt = 0; attempt < 20; attempt++) {
      try {
        const receipt = await source.getTransactionReceipt({ hash: journal.hash });
        sourceStatus = receipt.status;
        if (receipt.status === 'reverted') break;
      } catch { /* A missing receipt is not a failed bridge transfer. */ }
      destinationBalance = parseQuantity(await destination.request('eth_getBalance', [account.address, 'latest']));
      if (destinationBalance >= amount) break;
      await delay(1_000);
    }
    return { schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'live-devnet', status: destinationBalance >= amount ? 'destination-funded' : 'awaiting-destination-funding', ...context, destinationBalanceWei: destinationBalance.toString(), hash: journal.hash, sourceStatus, submittedTransactionsThisRun,
      limits: ['Development assets only. Destination balance confirms availability, not independent attribution or bridge finality.', 'The source transaction hash is persisted before submission and reused on subsequent invocations.'] };
  } finally { destination.close(); }
}
