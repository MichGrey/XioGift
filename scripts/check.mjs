import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
for (const name of ['content', 'shapes', 'roses', 'portal', 'photo-galaxy', 'scene', 'app']) new vm.Script(fs.readFileSync(path.join(root, `js/${name}.js`), 'utf8'), { filename: `${name}.js` });
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!fs.existsSync(path.join(root, 'assets/decor/rose-crimson.png'))) throw Error('Falta la textura decorativa de rosas.');
if (!fs.existsSync(path.join(root, 'assets/decor/rose-garden.png'))) throw Error('Falta el fondo del jardín de fotos.');
for (const match of html.matchAll(/(?:src|href)="((?:js|css|assets)\/[^"#]+)"/g)) {
  if (!fs.existsSync(path.join(root, match[1].split('?')[0]))) throw Error(`Recurso inexistente: ${match[1]}`);
}
const context = { window: {} }; vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'js/content.js'), 'utf8'), context);
const config = context.window.SITE_CONTENT;
for (const field of ['historia', 'palabras', 'poemas', 'motivos', 'planes', 'detalles', 'fotos', 'videos']) {
  if (!Array.isArray(config[field])) throw Error(`${field} debe ser una lista.`);
}
console.log('Sintaxis JavaScript, referencias locales y estructura de contenido: correctas.');
