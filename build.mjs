// Empaqueta extensión Sin Barreras (dist/) y banco de pruebas visual (dist/test-harness/ y test-harness/).
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/popup', { recursive: true });
mkdirSync('dist/sidepanel', { recursive: true });
mkdirSync('dist/fonts', { recursive: true });
mkdirSync('dist/icons', { recursive: true });
mkdirSync('dist/colortest', { recursive: true });
mkdirSync('dist/test-harness', { recursive: true });

const common = { bundle: true, target: 'chrome110', sourcemap: false, logLevel: 'info', legalComments: 'none' };

await build({
  ...common,
  entryPoints: {
    background: 'src/extension/background.ts',
    content: 'src/extension/content.ts',
    'popup/popup': 'src/extension/popup/popup.ts',
    'sidepanel/sidepanel': 'src/extension/sidepanel/sidepanel.ts',
    'colortest/colortest': 'src/extension/colortest/colortest.ts',
  },
  outdir: 'dist',
  format: 'iife',
});

await build({
  ...common,
  entryPoints: { harness: 'test-harness/harness.ts' },
  outdir: 'dist/test-harness',
  format: 'iife',
});

cpSync('src/extension/manifest.json', 'dist/manifest.json');
cpSync('src/extension/popup/popup.html', 'dist/popup/popup.html');
cpSync('src/extension/popup/popup.css', 'dist/popup/popup.css');
cpSync('src/extension/sidepanel/sidepanel.html', 'dist/sidepanel/sidepanel.html');
cpSync('src/extension/sidepanel/sidepanel.css', 'dist/sidepanel/sidepanel.css');
cpSync('src/extension/colortest/colortest.html', 'dist/colortest/colortest.html');
cpSync('src/extension/colortest/colortest.css', 'dist/colortest/colortest.css');
cpSync('src/extension/icons', 'dist/icons', { recursive: true });
cpSync('test-harness/index.html', 'dist/test-harness/index.html');
cpSync('test-harness/harness.css', 'dist/test-harness/harness.css');
cpSync('dist/test-harness/harness.js', 'test-harness/harness.js');

// Fuentes empaquetadas localmente (SIL OFL); sin CDN.
const fonts = [
  ['@fontsource/atkinson-hyperlegible', 'atkinson-hyperlegible-latin-400-normal.woff2'],
  ['@fontsource/atkinson-hyperlegible', 'atkinson-hyperlegible-latin-700-normal.woff2'],
  ['@fontsource/inter', 'inter-latin-400-normal.woff2'],
  ['@fontsource/inter', 'inter-latin-700-normal.woff2'],
];
for (const [pkg, file] of fonts) {
  const src = `node_modules/${pkg}/files/${file}`;
  if (!existsSync(src)) throw new Error(`Falta la fuente ${src}`);
  cpSync(src, `dist/fonts/${file}`);
  cpSync(src, `dist/test-harness/${file}`);
  cpSync(src, `test-harness/${file}`);
}
console.log('OK → dist/');
