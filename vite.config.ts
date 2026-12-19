import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));
const BUILD = new Date().toISOString();
// návod v aplikácii sa musí aktualizovať s každou verziou
if (!readFileSync('./src/lib/help.ts', 'utf8').includes(`HELP_VERSION = '${pkg.version}'`)) throw new Error(`src/lib/help.ts nie je aktualizovaný pre verziu ${pkg.version}`);
const versionFile = {
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: pkg.version, build: BUILD }) });
  }
};
// do sw.js doplní zoznam súborov appky, aby sa uložili hneď pri prvom otvorení
let built: string[] = [];
const precache = {
  name: 'precache',
  apply: 'build' as const,
  writeBundle(_: unknown, bundle: Record<string, unknown>) {
    built = Object.keys(bundle).filter((f) => f !== 'version.json');
  },
  closeBundle() {
    const files = ['./', ...built, 'questions.json', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
    const sw = readFileSync('dist/sw.js', 'utf8')
      .replace("const BUILD = 'dev';", `const BUILD = '${BUILD}';`)
      .replace('const FILES = [];', `const FILES = ${JSON.stringify([...new Set(files)])};`);
    writeFileSync('dist/sw.js', sw);
  }
};
export default defineConfig({
  base: './',
  plugins: [svelte(), versionFile, precache],
  build: { target: 'es2020' },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_TIME__: JSON.stringify(BUILD),
    __COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? '').slice(0, 7) || 'lokálne')
  }
});
