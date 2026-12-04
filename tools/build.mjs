import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => readFile(path.join(root, 'src', file), 'utf8');
const scripts = ['commissions.js', 'career.js', 'models.js', 'geometry.js', 'surface.js', 'frontiers.js', 'shipyard.js', 'arena.js', 'duel-art.js', 'world.js', 'audio.js', 'duel-hud.js', 'battle.js', 'journal.js', 'title.js', 'main.js'];
const styles = ['game.css', 'title.css', 'battle.css', 'journal.css'];
const css = (await Promise.all(styles.map(read))).join('\n');
const js = (await Promise.all(scripts.map(read))).join('\n;\n').replace(/<\/script/gi, '<\\/script');
const html = (await read('shell.html')).replace('/* STYLES */', () => css).replace('/* GAME */', () => js);
const target = path.join(root, 'RANCHER_FRONTIERS.html');
await writeFile(target + '.tmp', html);
await rename(target + '.tmp', target);
console.log(`Built RANCHER_FRONTIERS.html (${Buffer.byteLength(html).toLocaleString()} bytes)`);
