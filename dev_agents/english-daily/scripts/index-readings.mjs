import OpenAI from 'openai';
import { fileURLToPath } from 'node:url';
import { loadEnvironment as agentEnvironment } from '../lib/environment.mjs';
import { WritingArchive } from '../lib/archive.mjs';
import { ReadingLibrary } from '../lib/readings.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const env = agentEnvironment(root);
if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not configured');
const archive = new WritingArchive(fileURLToPath(new URL('../.data/writing.sqlite', import.meta.url)));
try {
  const library = new ReadingLibrary(archive);
  const result = await library.ensureIndexed(new OpenAI({ apiKey: env.OPENAI_API_KEY, maxRetries: 0, timeout: 30000 }));
  console.log(JSON.stringify({ event: 'reading_index_ready', ...result }));
} catch (error) {
  console.error(JSON.stringify({ event: 'reading_index_failed', status: error.status || null }));
  process.exitCode = 1;
} finally { await archive.close(); }
