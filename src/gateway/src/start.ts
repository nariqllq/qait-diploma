import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { connectGemini } from './connect.ts';
import { RunStore } from './store.ts';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const PORT = Number(process.env.PORT || 4300);
const DATA = join(process.env.DATA_DIR || fileURLToPath(new URL('../data', import.meta.url)), 'runs.json');
/** Set in the Dockerfile: the server is reachable from outside. */
const PUBLIC = process.env.QAIT_PUBLIC === '1';
const password = process.env.SITE_PASSWORD;

if (PUBLIC && (password ?? '').length < 12) {
  console.error('Set SITE_PASSWORD (12 characters or more). A public server does not start without it.');
  process.exit(1);
}

const connect = (key: string) => connectGemini(key, MODEL);
const envKey = process.env.GEMINI_API_KEY;
const connection = envKey
  ? await connect(envKey).catch((error: Error) => {
      console.error(`GEMINI_API_KEY was not used: ${error.message}`);
      return undefined;
    })
  : undefined;

const app = createApp({ store: new RunStore(DATA), connect, ...(connection ? { connection } : {}), ...(password ? { password } : {}) });
// Every review spends the owner's key, so only a server with a password listens outside this computer.
app.listen(PORT, PUBLIC ? '::' : '127.0.0.1', (error) => {
  if (error) {
    console.error(`Could not start on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(PUBLIC ? `QAIT is running on port ${PORT}, password required` : `QAIT is running: http://localhost:${PORT}`);
  console.log(connection ? `Model: ${MODEL}` : 'No model yet: add a Gemini key on the page.');
  console.log('Press Ctrl+C to stop.');
});
