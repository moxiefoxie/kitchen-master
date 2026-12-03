import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const run = spawnSync('npm', ['audit', '--json'], { encoding: 'utf8', maxBuffer: 10_000_000 });
let report;
try { report = JSON.parse(run.stdout); } catch { throw new Error('Dependency audit did not return JSON; refusing to treat it as a pass.'); }
if (report.error || !report.metadata?.vulnerabilities || !report.vulnerabilities) throw new Error('Dependency audit unavailable; retry after checking registry access.');
const baseline = JSON.parse(readFileSync(new URL('../audit-baseline.json', import.meta.url), 'utf8'));
const accepted = new Map(baseline.advisories.map(a => [a.url, a.severity]));
const advisories = new Map(Object.values(report.vulnerabilities).flatMap(v => v.via.filter(a => typeof a === 'object').map(a => [a.url, a])));
const unexpected = [...advisories.values()].filter(a => accepted.get(a.url) !== a.severity || a.severity === 'critical');
console.log('Raw npm audit counts:', JSON.stringify(report.metadata.vulnerabilities));
for (const a of advisories.values()) console.log(`${accepted.has(a.url) ? 'DOCUMENTED, STILL OPEN' : 'NEW'} ${a.severity} ${a.url}`);
if (unexpected.length) { console.error('Affected packages:', Object.entries(report.vulnerabilities).filter(([,v]) => v.via.some(a => typeof a === 'object' && unexpected.some(u => u.url === a.url))).map(([name,v]) => ({name,range:v.range,nodes:v.nodes})));  console.error('Dependency gate failed. Review new or escalated findings; do not blindly refresh the baseline.'); process.exit(1); }
if (advisories.size) console.log(`No new findings beyond ${baseline.rationale}. This is not a clean audit.`);
else console.log('Dependency gate passed with no advisories.');
