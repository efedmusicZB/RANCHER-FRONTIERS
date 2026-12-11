import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pocketIcon } from './pocket-icon.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = async (file) => (await readFile(path.join(root, 'src', file), 'utf8')).replace(/\r\n/g,'\n');
const scripts = ['convoy.js', 'homesteads.js', 'commissions.js', 'wildlife.js', 'mischara.js', 'planet.js', 'overland.js', 'landscape.js', 'career.js', 'voyage.js', 'models.js', 'wildlife-art.js', 'geometry.js', 'surface.js', 'frontiers.js', 'shipyard.js', 'arena.js', 'duel-art.js', 'navigation.js', 'moorings.js', 'raising-art.js', 'world.js', 'sea-view.js', 'audio.js', 'duel-hud.js', 'battle.js', 'journal.js', 'title.js', 'touch.js', 'main.js'];
const styles = ['game.css', 'title.css', 'battle.css', 'journal.css', 'mobile.css', 'voyage.css'];
const css = (await Promise.all(styles.map(read))).join('\n');
const js = (await Promise.all(scripts.map(read))).join('\n;\n').replace(/<\/script/gi, '<\\/script');
const html = (await read('shell.html')).replace('/* STYLES */', () => css).replace('/* GAME */', () => js);
const target = path.join(root, 'RANCHER_FRONTIERS.html');
await writeFile(target + '.tmp', html);
await rename(target + '.tmp', target);
console.log(`Built RANCHER_FRONTIERS.html (${Buffer.byteLength(html).toLocaleString()} bytes)`);
const folder=path.join(root,'mobile');
await mkdir(folder,{recursive:true});
const head=[
  '<meta name="application-name" content="Pocket Pals">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  '<link rel="manifest" href="./frontiers.webmanifest" crossorigin="use-credentials">',
  '<link rel="apple-touch-icon" href="./apple-touch-icon.png">',
  '<link rel="icon" type="image/png" href="./icon-192.png">'
].join('\n');
const install=await read('pocket-install.js');
const hosted=html.replace("img-src data: blob:","img-src 'self' data: blob:").replace("connect-src 'none'","connect-src 'self'; worker-src 'self'; manifest-src 'self'")
  .replace('</head>',head+'\n</head>').replace('</body>',()=>'<script>'+install+'</script>\n</body>');
const manifest=JSON.stringify({
  id:'./',name:'Pocket Pals',short_name:'Pocket Pals',lang:'en',
  description:'Raise a partner and take the travelling Ranch to new shores.',
  start_url:'./',scope:'./',display:'standalone',background_color:'#163e46',theme_color:'#123c42',
  icons:[192,512].map(size=>({src:'./icon-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any maskable'}))
},null,2)+'\n';
const files=new Map([['index.html',hosted],['frontiers.webmanifest',manifest]]);
for(const size of [180,192,512])files.set(size===180?'apple-touch-icon.png':'icon-'+size+'.png',pocketIcon(size));
const worker=await read('pocket-worker.js'),hash=createHash('sha256').update(worker);
for(const data of files.values())hash.update(data);
const buildId=hash.digest('hex').slice(0,16);
const digests=Object.fromEntries([...files].map(([name,data])=>[name,createHash('sha256').update(data).digest('hex')]));
files.set('sw.js',worker.replace('__BUILD__',buildId).replace('__ASSETS__',JSON.stringify(digests)));
for(const [name,data] of files){
  for(const output of [root,folder]){
    const file=path.join(output,name);await writeFile(file+'.tmp',data);await rename(file+'.tmp',file);
  }
}
console.log('Built mobile/index.html and offline app '+buildId);
