const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const SITE_DIR = path.join(__dirname, '..');
const countries = JSON.parse(fs.readFileSync(path.join(__dirname, 'countries.json'), 'utf8'));

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

function sendJson(res, status, data) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff'
    });
    res.end(JSON.stringify(data));
}

function handleApi(url, res) {
    const parts = url.pathname.split('/').filter(Boolean); // ['api', 'countries', 'IT']

    if (parts[1] !== 'countries' || parts.length > 3) {
        sendJson(res, 404, { error: 'Не знайдено' });
        return;
    }

    if (parts.length === 2) {
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const result = q === ''
            ? countries
            : countries.filter(c => c.name.toLowerCase().includes(q) || c.nameUk.toLowerCase().includes(q));
        sendJson(res, 200, result);
        return;
    }

    const code = parts[2].toUpperCase();
    const country = countries.find(c => c.code === code);
    if (!country) {
        sendJson(res, 404, { error: `Країну з кодом ${parts[2]} не знайдено` });
        return;
    }
    sendJson(res, 200, country);
}

function serveStatic(url, res) {
    let rel;
    try {
        rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname);
    } catch (err) {
        sendJson(res, 400, { error: 'Некоректна адреса' });
        return;
    }
    const filePath = path.normalize(path.join(SITE_DIR, rel));
    const firstDir = path.relative(SITE_DIR, filePath).split(path.sep)[0];

    // назовні виходити не можна, службові теки теж не віддаємо
    const forbidden = !filePath.startsWith(SITE_DIR) ||
        ['server', 'node_modules', '.git'].includes(firstDir) || firstDir.startsWith('.');

    if (forbidden) {
        sendJson(res, 404, { error: 'Не знайдено' });
        return;
    }

    fs.readFile(filePath, (err, content) => {
        if (err) {
            sendJson(res, 404, { error: 'Не знайдено' });
            return;
        }
        const type = MIME[path.extname(filePath)] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
        res.end(content);
    });
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Дозволено лише GET' });
        return;
    }

    if (url.pathname.startsWith('/api/')) {
        handleApi(url, res);
    } else {
        serveStatic(url, res);
    }
});

server.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));