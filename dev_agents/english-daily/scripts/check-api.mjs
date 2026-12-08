import { loadEnvironment as agentEnvironment } from '../lib/environment.mjs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const env = agentEnvironment(fileURLToPath(new URL('../', import.meta.url)));
if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is unavailable.');
for (const endpoint of ['/v1/models', '/v1/agents?limit=1']) {
  try {
    const response = await fetch(`https://api.openai.com${endpoint}`, {
      headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'OpenAI-Beta': 'agents=v1' },
      signal: AbortSignal.timeout(20000)
    });
    const body = await response.json();
    const result = { endpoint, status: response.status, ok: response.ok };
    if (response.ok && endpoint === '/v1/models') result.available_models = body.data.map(m => m.id).filter(id => /^gpt-(6|5)|^text-embedding-3-small$/.test(id)).slice(0, 20);
    if (!response.ok) result.error_code = typeof body.error?.code === 'string' && /^[\w-]+$/.test(body.error.code) ? body.error.code : 'request_rejected';
    console.log(JSON.stringify(result));
  } catch {
    console.log(JSON.stringify({ endpoint, ok: false, error: 'network_or_timeout' }));
    process.exitCode = 1;
  }
}
