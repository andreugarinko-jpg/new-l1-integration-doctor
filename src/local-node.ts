import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const require = createRequire(import.meta.url);

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = (server.address() as AddressInfo).port;
  await new Promise<void>(resolve => server.close(() => resolve()));
  return port;
}

export async function startLocalNode(): Promise<{ url: string; version: string; close(): Promise<void> }> {
  const platform = process.platform === 'win32' ? 'win32-amd64'
    : process.platform === 'linux' ? `linux-${process.arch === 'arm64' ? 'arm64' : 'amd64'}`
      : `darwin-${process.arch === 'arm64' ? 'arm64' : 'amd64'}`;
  const binary = require.resolve(`@foundry-rs/anvil-${platform}/bin/anvil${process.platform === 'win32' ? '.exe' : ''}`);
  const port = await freePort();
  const child = spawn(binary, ['--host', '127.0.0.1', '--port', String(port), '--chain-id', '31337', '--silent'], { stdio: 'ignore', windowsHide: true });
  let launchError = false;
  child.once('error', () => { launchError = true; });
  const exited = new Promise<void>(resolve => child.once('exit', () => resolve()));
  const close = async () => { if (child.exitCode === null && !launchError) { child.kill(); await exited; } };
  const url = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (launchError || child.exitCode !== null) throw new Error('LOCAL_NODE_START_FAILED');
    try {
      const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'web3_clientVersion', params: [] }), signal: AbortSignal.timeout(250) });
      const payload = await response.json() as { result?: unknown };
      if (typeof payload.result === 'string') return { url, version: payload.result, close };
    } catch { /* Wait for the owned local process to bind. */ }
    await delay(50);
  }
  await close();
  throw new Error('LOCAL_NODE_START_TIMEOUT');
}
