// Bygger en publiceringsklar version i dist/:
//   dist/client – filerna till webbhotellet (med ?v=<version> så att gamla filer aldrig hänger kvar)
//   dist/server – Node-servern till Docker
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { transform } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SOCKET_PATH = process.env.KALABALIK_SOCKET_PATH || '/kalabalik-mp/socket.io';
const now = new Date();
const TS = process.env.KALABALIK_VERSION || now.toISOString().replace(/[-:T]/g, '').slice(0, 12);

const rm = (p) => fs.rmSync(p, { recursive: true, force: true });
const copy = (from, to) => fs.cpSync(from, to, { recursive: true });

rm(DIST);
const client = path.join(DIST, 'client');
const server = path.join(DIST, 'server');

// Klienten
copy(path.join(ROOT, 'public'), client);
copy(path.join(ROOT, 'server/games'), path.join(client, 'sim')); // spelkoden körs även i klientens förhandsvisningar
copy(path.join(ROOT, 'server/data'), path.join(client, 'data'));
fs.mkdirSync(path.join(client, 'vendor'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'node_modules/socket.io-client/dist/socket.io.esm.min.js'), path.join(client, 'vendor/socket.io.esm.min.js'));
fs.writeFileSync(path.join(client, 'js/config.js'),
  `// Skapad av tools/build.mjs\nexport const SOCKET_URL = '';\nexport const SOCKET_PATH = '${SOCKET_PATH}';\nexport const VERSION = '${TS}';\n`);

{ const f = path.join(client, 'js/fel.js'), s = fs.readFileSync(f, 'utf8'), b = s.replace("TILL = '/fel', VERSION = 'lokal'", `TILL = '${SOCKET_PATH.replace(/\/socket\.io$/, '')}/fel', VERSION = '${TS}'`); if (b === s) throw new Error('fel.js: hittade inte adressen'); fs.writeFileSync(f, b); }

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
let n = 0;
for (const f of walk(client)) {
  if (f.endsWith('.html')) {
    let s = fs.readFileSync(f, 'utf8');
    s = s.replace(/(<(?:script|link)\b[^>]*\b(?:src|href)=")([^"?#]+\.(?:js|css))(")/g, (m, a, url, b) => { n++; return `${a}${url}?v=${TS}${b}`; });
    fs.writeFileSync(f, s);
  } else if (f.endsWith('.js') && !f.includes(`${path.sep}vendor${path.sep}`)) {
    let s = fs.readFileSync(f, 'utf8');
    s = s.replace(/(\bfrom\s*['"])(\.{1,2}\/[^'"?]+\.js)(['"])/g, (m, a, url, b) => { n++; return `${a}${url}?v=${TS}${b}`; });
    s = s.replace(/(\bimport\s*['"])(\.{1,2}\/[^'"?]+\.js)(['"])/g, (m, a, url, b) => { n++; return `${a}${url}?v=${TS}${b}`; });
    fs.writeFileSync(f, s);
  }
}

// Översätt till äldre JavaScript och CSS, så att även gamla Chromecast-versioner av Chrome förstår, och krymp filerna
for (const f of walk(client)) if (/\.(js|css)$/.test(f)) {
  const r = await transform(fs.readFileSync(f, 'utf8'), { loader: f.endsWith('.css') ? 'css' : 'js', target: 'chrome66', minify: true, charset: 'utf8', supported: { 'dynamic-import': true, 'import-meta': true } });
  fs.writeFileSync(f, r.code);
}

fs.writeFileSync(path.join(client, 'version.json'), JSON.stringify({ version: TS }));

// Servern
fs.mkdirSync(server, { recursive: true });
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(server, 'package.json'), JSON.stringify({
  name: pkg.name, version: pkg.version, private: true, type: 'module',
  scripts: { start: 'node server/server.js' }, dependencies: pkg.dependencies,
}, null, 2));
if (fs.existsSync(path.join(ROOT, 'package-lock.json'))) fs.copyFileSync(path.join(ROOT, 'package-lock.json'), path.join(server, 'package-lock.json'));
copy(path.join(ROOT, 'server'), path.join(server, 'server'));
fs.writeFileSync(path.join(DIST, 'VERSION'), TS);

console.log(`Byggde version ${TS}: ${n} länkar fick ?v=, socket-adress ${SOCKET_PATH}`);
