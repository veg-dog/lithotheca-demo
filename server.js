const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8765;
const ROOT = path.resolve(__dirname);
const ROOT_PREFIX = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

function createGeoServer() {
  return http.createServer((req, res) => {
    const rawUrl = (req.url || '/').split('?')[0];
    let decodedUrl;
    try {
      decodedUrl = decodeURIComponent(rawUrl);
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Bad Request');
    }

    const relPath = decodedUrl === '/' ? 'index.html' : decodedUrl.replace(/^[/\\]+/, '');
    const filePath = path.resolve(ROOT, relPath);

    if (filePath !== ROOT && !filePath.startsWith(ROOT_PREFIX)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }

    fs.stat(filePath, (err, stats) => {
      if (err || !stats || !stats.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not found');
      }

      const ext = path.extname(filePath).toLowerCase();
      const headers = {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff'
      };
      if (relPath.startsWith('assets/') || relPath.startsWith('assets\\') || relPath.startsWith('vendor/') || relPath.startsWith('vendor\\')) {
        headers['Cache-Control'] = 'public, max-age=86400';
      }
      res.writeHead(200, headers);

      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        }
        res.end();
      });
      stream.pipe(res);
    });
  });
}

if (require.main === module) {
  createGeoServer().listen(PORT, '127.0.0.1', () => {
    console.log(`1 in 4.6 Billion running at http://localhost:${PORT}`);
  });
}

module.exports = { createGeoServer, ROOT };
