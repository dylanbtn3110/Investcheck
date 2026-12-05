/* Copia el sitio estático a dist/ para publicarlo en Netlify.
   No compila nada: solo deja fuera lo que no es del sitio (pruebas, funciones, node_modules). */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

const OUT = 'dist';
const ROOT_FILES = /\.(html|webmanifest)$|^sw\.js$|^robots\.txt$/;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

for (const file of readdirSync('.')) {
  if (ROOT_FILES.test(file)) cpSync(file, `${OUT}/${file}`);
}
if (existsSync('assets')) {
  cpSync('assets', `${OUT}/assets`, { recursive: true, filter: (src) => !src.endsWith('.md') });
}

console.log(`Sitio copiado a ${OUT}/: ${readdirSync(OUT).join(', ')}`);
