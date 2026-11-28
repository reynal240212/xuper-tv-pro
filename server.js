'use strict';

/**
 * XUPER TV WEB & SMART TV SERVER (Hisense VIDAA / PC Browser Edition)
 * Sirve la interfaz exacta de Xuper Desktop (carpeta ui/) y el motor de
 * resolución de películas VOD, series y canales en vivo (carpeta service/)
 * a través de HTTP en el puerto 8080 (accesible en PC y en el TV por Wi-Fi).
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

process.env.XUPER_FFMPEG_PATH = path.join(__dirname, 'bin', 'ffmpeg.exe');
process.env.XUPER_DESKTOP_TRANSCODE = '1';
process.env.XUPER_RELAY_PORT = process.env.XUPER_RELAY_PORT || '8788';

const { createService } = require('./desktop/service.cjs');
const service = createService();

const UI_ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.m3u8': 'application/vnd.apple.mpegurl'
};

function getLocalLanIp() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        candidates.push({ name, address: net.address });
      }
    }
  }
  const lan = candidates.find((c) => /^192\.168\./.test(c.address)) ||
              candidates.find((c) => /^10\./.test(c.address)) ||
              candidates[0];
  return (lan && lan.address) || '127.0.0.1';
}

const server = http.createServer(async (req, res) => {
  // Cabeceras CORS abiertas para que tanto file:// como el navegador del TV Hisense VIDAA puedan conectarse
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Range');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  // 1. Endpoint RPC del servicio Xuper/Magis: POST /api/service
  if (parsedUrl.pathname === '/api/service' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      if (body.length < 131072) body += chunk;
    });
    req.on('end', async () => {
      try {
        const data = JSON.parse(body || '{}');
        const method = String(data.method || '');
        const payload = data.payload && typeof data.payload === 'object' ? data.payload : {};
        if (!service.methods.includes(method)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ returnValue: false, errorText: 'Método no permitido: ' + method }));
          return;
        }
        const result = await service.call(method, payload);
        const reqHost = String(req.headers.host || '').split(':')[0];
        let jsonOut = JSON.stringify(result);
        if (reqHost && reqHost !== 'localhost' && reqHost !== '127.0.0.1') {
          jsonOut = jsonOut.replace(/http:\/\/127\.0\.0\.1:(\d+)/g, 'http://' + reqHost + ':$1');
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(jsonOut);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ returnValue: false, errorText: err.message || 'Error interno' }));
      }
    });
    return;
  }

  // 1b. Proxy ligero de imágenes con Referer (para portadas de AnimeFLV)
  if (parsedUrl.pathname === '/api/img' && req.method === 'GET') {
    const targetUrl = String(parsedUrl.searchParams.get('url') || '');
    if (!/^https:\/\/animeflv\.or\.at\//i.test(targetUrl)) {
      res.writeHead(400);
      res.end('Bad image url');
      return;
    }
    try {
      const imgRes = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
          'Referer': 'https://animeflv.or.at/'
        }
      });
      if (!imgRes.ok) {
        res.writeHead(imgRes.status);
        res.end();
        return;
      }
      const buf = Buffer.from(await imgRes.arrayBuffer());
      res.writeHead(200, {
        'Content-Type': imgRes.headers.get('content-type') || 'image/jpeg',
        'Cache-Control': 'public, max-age=86400'
      });
      res.end(buf);
    } catch (e) {
      res.writeHead(502);
      res.end();
    }
    return;
  }

  // 2. Servir archivos estáticos de la carpeta ui/
  let relPath = decodeURIComponent(parsedUrl.pathname);
  if (relPath === '/' || relPath === '/index.html') {
    relPath = '/index.html';
  }

  const safePath = path.resolve(UI_ROOT, '.' + relPath);
  if (!safePath.startsWith(UI_ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(safePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(safePath).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const lanIp = getLocalLanIp();
  console.log('============================================================');
  console.log(' XUPER TV WEB & HISENSE VIDAA SERVER ACTIVO');
  console.log(' -> En tu PC:               http://localhost:' + PORT + '/?screen=home');
  console.log(' -> En tu TV Hisense VIDAA: http://' + lanIp + ':' + PORT + '/?screen=home');
  console.log('============================================================');
});
