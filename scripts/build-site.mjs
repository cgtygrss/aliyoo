import { rm, mkdir, copyFile } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('dist', { recursive: true, force: true });
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });

await build({
  entryPoints: ['worker/index.ts'],
  outfile: 'dist/server/index.js',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  loader: { '.html': 'text', '.jpg': 'dataurl', '.png': 'dataurl', '.svg': 'text', '.webmanifest': 'text' },
  legalComments: 'none',
  minify: true,
});

await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
console.log('Alıyoo Worker paketi hazır.');
