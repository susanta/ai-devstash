// Prints the Context7 MCP auth header for `headersHelper` in .mcp.json,
// reading CONTEXT7_API_KEY from the project's .env so the key stays out of git.
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const envPath = new URL('../.env', import.meta.url);
const { CONTEXT7_API_KEY } = parseEnv(readFileSync(envPath, 'utf8'));

if (!CONTEXT7_API_KEY) {
  console.error('CONTEXT7_API_KEY is not set in .env');
  process.exit(1);
}

process.stdout.write(JSON.stringify({ Authorization: `Bearer ${CONTEXT7_API_KEY}` }));
