import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile('dist/server/index.js', 'utf8');
const manifest = JSON.parse(await readFile('dist/.openai/hosting.json', 'utf8'));
assert.equal(manifest.project_id, 'appgprj_6ab4a940a4088191b7a138066f9b4f36');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const worker = await import(moduleUrl);
assert.equal(typeof worker.default?.fetch, 'function');
console.log('Worker ESM doğrulandı.');
