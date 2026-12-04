/** Zero-dependency local server. No accounts, remote API, or production deployment. */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.json':'application/json; charset=utf-8' };
const port = Number(process.env.PORT || 4173);
const server = createServer(async (req,res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    let pathname = decodeURIComponent(u.pathname);
    if (pathname === '/') pathname = '/index.html';
    if (pathname.includes('\0') || pathname.includes('\\')) throw Object.assign(new Error('Bad request'),{status:400});
    const target = resolve(root, '.' + pathname);
    if (!(target === root || target.startsWith(root + sep))) throw Object.assign(new Error('Forbidden'),{status:403});
    const info = await stat(target);
    if (!info.isFile()) throw Object.assign(new Error('Not found'),{status:404});
    const ext = extname(target).toLowerCase();
    if (!mime[ext]) throw Object.assign(new Error('Unsupported media'),{status:404});
    const buffer = await readFile(target);
    res.writeHead(200, { 'Content-Type':mime[ext], 'Content-Length':buffer.length, 'X-Content-Type-Options':'nosniff', 'Cache-Control':'no-cache' });
    if (req.method === 'HEAD') res.end(); else res.end(buffer);
  } catch (error) {
    const status = error.status || (error.code === 'ENOENT' ? 404 : 500);
    res.writeHead(status, {'Content-Type':'text/plain; charset=utf-8'});
    res.end(status === 404 ? 'Page not found' : status === 403 ? 'Forbidden' : status === 400 ? 'Bad request' : 'Server error');
  }
});
server.listen(port, '127.0.0.1', () => console.log(`SupplyShipper running at http://127.0.0.1:${port}/`));
