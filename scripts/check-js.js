import fs from 'fs';
import path from 'path';
import { transformSync } from 'esbuild';

const ignoredDirs = new Set(['node_modules', 'dist', '.git']);
const checkedFiles = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignoredDirs.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) {
      const source = fs.readFileSync(fullPath, 'utf8');
      transformSync(source, {
        loader: entry.name.endsWith('.jsx') ? 'jsx' : 'js',
        jsx: 'automatic',
        sourcefile: fullPath,
      });
      checkedFiles.push(fullPath);
    }
  }
}

walk('.');
console.log(`Verified ${checkedFiles.length} JavaScript/JSX files with zero syntax errors.`);
