import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const confidentialField = /^(private.?key|secret|password|mnemonic|seed|authorization|raw|signed.?transaction|rpc.?credentials)$/i;
const publicHashFields = new Set(['hash', 'transactionHash', 'blockHash', 'observedBlockHash']);

export function reportJson(report: unknown): string {
  return `${JSON.stringify(report, (key, value: unknown) => {
    if (confidentialField.test(key)) return '[REDACTED]';
    if (typeof value !== 'string') return value;
    let text = value.replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]');
    text = text.replace(/https?:\/\/[^\s"<>]+/g, match => {
      try { const url = new URL(match); url.username = ''; url.password = ''; url.search = ''; url.hash = ''; return url.toString(); }
      catch { return '[REDACTED_URL]'; }
    });
    text = text.replace(/0x[0-9a-f]{65,}/gi, '[REDACTED_SIGNED_BYTES]');
    if (!publicHashFields.has(key)) text = text.replace(/0x[0-9a-f]{64}\b/gi, '[REDACTED_32_BYTE_VALUE]');
    return text;
  }, 2)}\n`;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
}

export function reportHtml(report: unknown): string {
  const json = reportJson(report);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>New L1 Integration Doctor — evidence</title><style>body{font:16px/1.6 system-ui,sans-serif;background:#10141c;color:#edf1f8;max-width:1080px;margin:40px auto;padding:24px}h1{color:#f4c64e}p{max-width:85ch}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#192130;padding:24px;border-radius:12px;border:1px solid #354057}a{color:#f4c64e}.tag{display:inline-block;background:#293344;padding:4px 12px;border-radius:20px}</style></head><body><span class="tag">Executed evidence · scope recorded below</span><h1>New L1 Integration Doctor</h1><p>This report records the executed mode and limits. Local EVM results and controlled fixtures do not establish New L1 live transaction recovery or protocol finality. A read-only probe does not transfer funds.</p><pre>${escapeHtml(json)}</pre></body></html>\n`;
}

export async function writeReport(base: string, report: unknown): Promise<{ json: string; html: string }> {
  await mkdir(dirname(base), { recursive: true });
  const json = `${base}.json`;
  const html = `${base}.html`;
  await writeFile(json, reportJson(report));
  await writeFile(html, reportHtml(report));
  return { json, html };
}
