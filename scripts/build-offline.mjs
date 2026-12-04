import { build } from 'vite';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

// Produce an ordinary HTML file with the same entry point and calculation worker.
// Chrome blocks cross-file module imports from file: URLs, so bundle everything.
const result = await build({
  configFile: false,
  publicDir: false,
  plugins: [{
    name: 'embed-calculation-worker',
    enforce: 'pre',
    resolveId(id, importer) {
      if (id === './worker.js?worker') return this.resolve('./worker.js?worker&inline', importer);
    }
  }],
  build: {
    write: false,
    assetsInlineLimit: () => true,
    modulePreload: false,
    rollupOptions: {
      input: 'ui/app.js',
      output: { inlineDynamicImports: true }
    }
  }
});
const js = result.output.find(item => item.type === 'chunk').code.replace(/<\/script/gi, '<\\/script');
const css = result.output.find(item => item.fileName.endsWith('.css')).source;
const icon = (await readFile('public/digitshield.svg')).toString('base64');
const hash = createHash('sha256').update(js).digest('base64');
const policy = `default-src 'none'; script-src 'sha256-${hash}'; worker-src blob:; img-src data: blob:; font-src data:; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'`;
const html = (await readFile('index.html', 'utf8'))
  .replace('<head>', () => `<head><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${css}</style>`)
  .replace('href="/digitshield.svg"', () => `href="data:image/svg+xml;base64,${icon}"`)
  .replace('<script type="module" src="/ui/app.js"></script>', () => `<script type="module">${js}</script>`);
await mkdir('dist', { recursive: true });
await writeFile('dist/DigitShield.html', html);
console.log('Open dist/DigitShield.html in your browser.');
