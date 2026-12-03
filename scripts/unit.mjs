// Unit tests must never inherit hosting credentials, mail settings or proxy flags.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
const env = Object.fromEntries(['PATH','HOME','TMPDIR','TEMP','TMP','SystemRoot','CI'].filter(key=>process.env[key]).map(key=>[key,process.env[key]]));
env.NODE_ENV = 'test';
const files = readdirSync('tests').filter(name=>name.endsWith('.test.mjs')).sort().map(name=>`tests/${name}`);
if (!files.length) throw new Error('No unit tests found.');
const result = spawnSync(process.execPath, ['--test', ...files], { env, stdio:'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
