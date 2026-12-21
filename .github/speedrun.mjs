// Reads a Pale Seed run from the issue body (a ```json block), checks it and adds it to scores.json.
import fs from 'node:fs';
const out = (k, v) => fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${String(v).replace(/[\r\n]/g, ' ')}\n`);
const fail = (msg) => { out('ok', 'no'); out('msg', `Not added: ${msg}`); process.exit(0); };
const body = process.env.BODY || '';
const m = body.match(/```json\s*([\s\S]*?)```/);
if (!m) fail('no entry found in the issue.');
let e;
try { e = JSON.parse(m[1]); } catch { fail('the entry could not be read.'); }
const name = String(e.name || '').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const time = Number(e.time), build = Number(e.build), seed = String(e.seed || '').slice(0, 40);
if (!name) fail('the name is empty.');
if (!Number.isFinite(time) || time < 60 || time > 36000) fail('the time is out of range.');
if (!Number.isInteger(build) || build < 167) fail('the game version is unknown.');
// the same light seal the game puts on it (speedrun.js): catches hand-edited issues, nothing more
const s = `${name}|${time.toFixed(2)}|${seed}|${build}|pale`;
let h = 2166136261;
for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; }
if (h.toString(36) !== e.seal) fail('the entry was changed after it left the game.');
const list = JSON.parse(fs.readFileSync('scores.json', 'utf8') || '[]');
if (list.some((r) => r.seal === e.seal)) fail('this run is already in the ledger.');
const date = /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : new Date().toISOString().slice(0, 10);
list.push({ name, time, build, seed, date, by: String(process.env.AUTHOR || '').slice(0, 39), seal: e.seal });
list.sort((a, b) => a.time - b.time);
fs.writeFileSync('scores.json', JSON.stringify(list.slice(0, 200), null, 1) + '\n');
const rank = list.findIndex((r) => r.seal === e.seal) + 1;
const mm = Math.floor(time / 60), ss = (time - mm * 60).toFixed(2).padStart(5, '0');
out('ok', 'yes');
out('line', `${name} ${mm}:${ss}`);
out('msg', rank ? `Added to the Pale Ledger: ${name}, ${mm}:${ss}, place ${rank}.` : 'Added, though not among the best 200.');
