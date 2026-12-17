const http = require('http');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]', 'utf8');

function readTasks() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2), 'utf8');
}
function send(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/tasks' && req.method === 'GET') {
      return send(res, 200, readTasks());
    }

    if (url.pathname === '/api/tasks' && req.method === 'POST') {
      try {
        const body = await readBody(req);
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        if (!title) return send(res, 400, { error: 'Task title is required.' });
        const tasks = readTasks();
        const task = { id: randomUUID(), title: title.slice(0, 200), completed: false, createdAt: new Date().toISOString() };
        tasks.unshift(task);
        writeTasks(tasks);
        return send(res, 201, task);
      } catch (error) {
        return send(res, 400, { error: error.message });
      }
    }

    const match = url.pathname.match(/^\/api\/tasks\/([a-f0-9-]+)$/i);
    if (match) {
      const id = match[1];
      const tasks = readTasks();
      const index = tasks.findIndex(task => task.id === id);
      if (index === -1) return send(res, 404, { error: 'Task not found.' });

      if (req.method === 'PATCH') {
        try {
          const body = await readBody(req);
          if (typeof body.title === 'string') {
            const title = body.title.trim();
            if (!title) return send(res, 400, { error: 'Task title cannot be empty.' });
            tasks[index].title = title.slice(0, 200);
          }
          if (typeof body.completed === 'boolean') tasks[index].completed = body.completed;
          writeTasks(tasks);
          return send(res, 200, tasks[index]);
        } catch (error) {
          return send(res, 400, { error: error.message });
        }
      }

      if (req.method === 'DELETE') {
        const [removed] = tasks.splice(index, 1);
        writeTasks(tasks);
        return send(res, 200, removed);
      }
    }
    return send(res, 405, { error: 'Method not allowed.' });
  }

  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const filePath = path.resolve(PUBLIC, requested);
  if (!filePath.startsWith(PUBLIC + path.sep) && filePath !== path.join(PUBLIC, 'index.html')) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(filePath, (error, content) => {
    if (error) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(filePath).toLowerCase();
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, () => console.log(`To-Do app running at http://localhost:${PORT}`));
