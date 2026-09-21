// Test end-to-end del percorso guidato in un browser reale (Chrome headless).
// Non fa parte di `npm test` perché richiede Chrome installato: si esegue con
// `npm run test:e2e`. Serve a intercettare bug di orchestrazione del DOM che i
// test sotto Node non possono vedere (es. sezioni ridisegnate senza svuotare
// il contenitore, che duplicava le domande).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = resolve(fileURLToPath(new URL('..', import.meta.url)));

const TIPI = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const ATTESE = [
  'opzioni iniziali: 0',
  'tappa orizzonte, domande h3: 1',
  'dopo selezione orizzonte, opzioni: 4',
  'tappa tolleranza, domande h3: 1',
  'dopo selezione tolleranza, opzioni: 4',
  'tappa capacita, domande h3: 3',
  'opzioni capacita: 12',
  'dopo fondo emergenza, opzioni: 12',
  'selezione stabilita reddito: OK',
  'dopo stabilita reddito, opzioni: 12',
  'dopo debiti, opzioni: 12',
  'Continua abilitato: true',
  'contiene "Sei un profilo": true',
];

function trovaChrome() {
  const candidati = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidati.find((p) => existsSync(p)) ?? null;
}

function avviaServer() {
  const server = createServer(async (req, res) => {
    try {
      const percorso = join(RADICE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      const dati = await readFile(percorso);
      res.writeHead(200, { 'Content-Type': TIPI[extname(percorso)] ?? 'application/octet-stream' });
      res.end(dati);
    } catch {
      res.writeHead(404);
      res.end('non trovato');
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function eseguiChrome(chrome, url) {
  return new Promise((ok, ko) => {
    const processo = spawn(chrome, [
      '--headless', '--disable-gpu', '--no-sandbox',
      '--virtual-time-budget=5000', '--dump-dom', url,
    ], { stdio: ['ignore', 'pipe', 'ignore'] });

    let html = '';
    processo.stdout.on('data', (d) => { html += d; });
    processo.on('error', ko);
    processo.on('close', () => ok(html));
  });
}

function estraiEsito(html) {
  const match = html.match(/id="esito"[^>]*>([\s\S]*?)<\/div>/);
  return match ? match[1] : '';
}

const chrome = trovaChrome();
if (!chrome) {
  console.log('SKIP: Chrome non trovato. Imposta CHROME_PATH per eseguire il test e2e.');
  process.exit(0);
}

const server = await avviaServer();
const porta = server.address().port;
const html = await eseguiChrome(chrome, `http://127.0.0.1:${porta}/e2e/percorso.html`);
server.close();

const esito = estraiEsito(html);
const mancanti = ATTESE.filter((attesa) => !esito.includes(attesa));
const fallite = esito.split('\n').filter((riga) => /FALLITA|NON TROVATO|ECCEZIONE/.test(riga));

if (mancanti.length || fallite.length) {
  console.error('Test e2e FALLITO');
  for (const m of mancanti) console.error(`  manca: ${m}`);
  for (const f of fallite) console.error(`  ${f}`);
  console.error('\nOutput completo:\n' + esito);
  process.exit(1);
}

console.log('Test e2e superato: percorso guidato senza duplicazioni e con selezioni funzionanti.');
