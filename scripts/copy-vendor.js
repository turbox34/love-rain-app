import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const srcDir = path.join(ROOT_DIR, 'node_modules', 'three', 'build');
const destDir = path.join(ROOT_DIR, 'public', 'vendor', 'three');

fs.mkdirSync(destDir, { recursive: true });

for (const file of ['three.module.min.js', 'three.core.min.js']) {
  const src = path.join(srcDir, file);
  const dest = path.join(destDir, file);
  if (!fs.existsSync(src)) {
    console.error(`Missing Three.js build file: ${src}`);
    process.exit(1);
  }
  fs.copyFileSync(src, dest);
}

console.log('Copied Three.js static assets to public/vendor/three/');
