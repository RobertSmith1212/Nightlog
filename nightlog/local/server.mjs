// Local mode: no AWS, no sign-in. Data is saved to local/data.json.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, insights } from '../backend/logic.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.join(here, '..', 'web');
const dataFile = path.join(here, 'data.json');
const PORT = process.env.PORT || 3000;

const load = () => { try { return JSON.parse(fs.readFileSync(dataFile, 'utf8')); } catch { return {}; } };
const save = (d) => fs.writeFileSync(dataFile, JSON.stringify(d, null, 2));
const send = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/config.json') return send(res, 200, { api: '/api', local: true });

  if (url.pathname.startsWith('/api/entries')) {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const data = load();
      if (req.method === 'PUT') {
        let e;
        try { e = validate(JSON.parse(body || '{}')); } catch { return send(res, 400, { error: 'Invalid request.' }); }
        if (typeof e === 'string') return send(res, 400, { error: e });
        data[e.date] = e; save(data);
        return send(res, 200, e);
      }
      if (req.method === 'GET') {
        const entries = Object.values(data).sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
        return send(res, 200, { entries, insights: insights(entries) });
      }
      if (req.method === 'DELETE') {
        delete data[decodeURIComponent(url.pathname.split('/').pop())]; save(data);
        return send(res, 200, { ok: true });
      }
      send(res, 405, { error: 'Method not allowed' });
    });
    return;
  }

  const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const full = path.join(webDir, file);
  if (!full.startsWith(webDir) || !fs.existsSync(full)) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': types[path.extname(full)] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
}).listen(PORT, () => console.log(`Nightlog running at http://localhost:${PORT}`));
