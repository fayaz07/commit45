import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const file = path === '/' ? '/index.html' : path;
  if (!/^\/(index\.html|days\/\d{2}\.html|assets\/[\w.-]+)$/.test(file) || !types[extname(file)]) {
    response.writeHead(404).end('Page not found');
    return;
  }
  try {
    const data = await readFile(new URL(`site${file}`, import.meta.url));
    response.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Cache-Control': 'no-cache',
    }).end(data);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end('Could not load file');
  }
}).listen(4545, '127.0.0.1', () => console.log('Commit45 is running at http://127.0.0.1:4545/'));
