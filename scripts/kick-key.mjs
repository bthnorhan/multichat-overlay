// Asks Kick for its current chat key and rewrites kick.json. Run daily by .github/workflows/kick-key.yml.
import { readFile, writeFile } from 'node:fs/promises';
import { kickConfig } from '../lib.js';

const FILE = new URL('../kick.json', import.meta.url);
// The endpoint is per channel; 668 is a long-standing one and the key was the same for the channels tried.
const ENDPOINT = 'https://web.kick.com/api/v1/realtime/channels/668/chat/connection';

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify({ client: { id: 'multichat-overlay', type: 'web' }, capabilities: { accepted_providers: [{ provider: 'pusher' }] } }),
});
if (!res.ok) throw new Error(`Kick answered ${res.status}`);
const found = kickConfig(await res.json());
if (!found) throw new Error('Kick answer has no usable Pusher key');

const old = JSON.parse(await readFile(FILE, 'utf8').catch(() => '{}'));
const today = new Date().toISOString().slice(0, 10);
const changed = old.key !== found.key || old.cluster !== found.cluster;
// A monthly date bump keeps the repo active, or GitHub turns scheduled workflows off after 60 quiet days.
const stale = !old.checked || Date.parse(today) - Date.parse(old.checked) > 30 * 864e5;
if (changed || stale) await writeFile(FILE, `${JSON.stringify({ ...found, checked: today })}\n`);
console.log(changed ? 'key changed' : stale ? 'date refreshed' : 'unchanged', found);
