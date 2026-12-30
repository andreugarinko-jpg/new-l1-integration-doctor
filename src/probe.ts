import { createAdapter, parseQuantity } from './adapters.js';
import type { AdapterName } from './adapters.js';

export const NEWL1_RPC = 'https://newl1-devnet-rpc.bnbchain.org/';
export const NEWL1_SOURCE = 'https://docs.bnbchain.org/newl1/get-started/network-info/';

export async function probeNetwork(url = NEWL1_RPC) {
  const observations = [];
  for (const name of ['viem', 'ethers'] as AdapterName[]) {
    const adapter = createAdapter(name, url);
    try {
      const chainId = parseQuantity(await adapter.request('eth_chainId'));
      if (chainId !== 1105n) throw new Error('DEVELOPMENT_CHAIN_MISMATCH');
      const clientVersion = await adapter.request('web3_clientVersion');
      const executedHeight = parseQuantity(await adapter.request('eth_blockNumber'));
      const finalizedHeight = parseQuantity(await adapter.request('eth_blockNumber', ['finalized']));
      const latestBlock = await adapter.request('eth_getBlockByNumber', ['latest', false]);
      if (!latestBlock || typeof latestBlock !== 'object') throw new Error('INVALID_LATEST_BLOCK');
      const block = latestBlock as Record<string, unknown>;
      observations.push({
        adapter: name, status: 'pass', chainId: Number(chainId),
        clientVersion: typeof clientVersion === 'string' ? clientVersion.slice(0, 250) : 'unavailable',
        executedHeight: executedHeight.toString(), finalizedHeight: finalizedHeight.toString(),
        blockHash: typeof block.hash === 'string' ? block.hash : null,
      });
    } catch (error) {
      observations.push({ adapter: name, status: 'blocked', reason: error instanceof Error && error.message === 'DEVELOPMENT_CHAIN_MISMATCH' ? error.message : 'RPC_PROBE_FAILED' });
    } finally { adapter.close(); }
  }
  return {
    schemaVersion: 1, generatedAt: new Date().toISOString(), mode: 'live-read-only',
    network: 'New L1 devnet', expectedChainId: 1105, endpointSource: NEWL1_SOURCE,
    runtime: process.version, observations,
    limits: ['No live transaction was submitted by this probe.', 'Reported finality heights are RPC observations, not independent consensus verification.'],
  };
}
