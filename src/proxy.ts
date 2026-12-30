import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface FaultProxy {
  url: string;
  counts: { submittedRawTransactions: number; droppedAcknowledgements: number; observations: number };
  close(): Promise<void>;
}

export async function startFaultProxy(upstream: string): Promise<FaultProxy> {
  const counts = { submittedRawTransactions: 0, droppedAcknowledgements: 0, observations: 0 };
  let dropNextSubmission = true;
  const server = createServer(async (request, response) => {
    try {
      if (request.method !== 'POST') { response.writeHead(405).end(); return; }
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of request) {
        const bytes = Buffer.from(chunk as Uint8Array);
        size += bytes.length;
        if (size > 128_000) { response.writeHead(413).end(); return; }
        chunks.push(bytes);
      }
      const body = Buffer.concat(chunks).toString('utf8');
      const payload = JSON.parse(body) as { method?: string; id?: unknown };
      const submission = payload.method === 'eth_sendRawTransaction';
      if (submission) counts.submittedRawTransactions++;
      else counts.observations++;
      const forwarded = await fetch(upstream, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(10_000) });
      const upstreamBody = await forwarded.text();
      if (submission && dropNextSubmission && forwarded.ok) {
        const accepted = JSON.parse(upstreamBody) as { result?: unknown; error?: unknown };
        if (typeof accepted.result === 'string' && accepted.error === undefined) {
          dropNextSubmission = false;
          counts.droppedAcknowledgements++;
          // The upstream admitted the transaction, but the client loses its acknowledgement.
          response.destroy();
          return;
        }
      }
      response.writeHead(forwarded.status, { 'content-type': 'application/json' });
      response.end(upstreamBody);
    } catch { if (!response.destroyed) response.writeHead(502).end(); }
  });
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const address = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${address.port}`, counts,
    close: () => new Promise<void>((resolve, reject) => { server.close(error => error ? reject(error) : resolve()); server.closeAllConnections(); }),
  };
}
