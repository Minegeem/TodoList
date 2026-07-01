const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();

app.use('/jsp', createProxyMiddleware({
    target: 'https://edt-consult.univ-eiffel.fr',
    changeOrigin: true,
    pathRewrite: (path, req) => '/jsp' + path,
    headers: {
        'Connection': 'close',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
}));

app.use(cors());
app.use(express.json());

const db = new sqlite3.Database('./todo.db', (err) => {
    if (err) console.error("Erreur BDD :", err.message);
    else console.log('Base de données SQLite connectée.');
});

db.run(`CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    parent_id INTEGER DEFAULT NULL,
    FOREIGN KEY (parent_id) REFERENCES todos (id) ON DELETE CASCADE
)`);

app.get('/api/todos', (req, res) => {
    db.all('SELECT * FROM todos', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/todos', (req, res) => {
    const { title, parent_id } = req.body;
    db.run('INSERT INTO todos (title, parent_id) VALUES (?, ?)', [title, parent_id || null], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, title, completed: 0, parent_id: parent_id || null });
    });
});

app.put('/api/todos/:id', (req, res) => {
    const { completed } = req.body;
    db.run('UPDATE todos SET completed = ? WHERE id = ?', [completed, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.delete('/api/todos/:id', (req, res) => {
    db.run('DELETE FROM todos WHERE id = ?', req.params.id, (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

const angularDistPath = path.join(__dirname, 'dist', 'todoListweb', 'browser');

app.use(express.static(angularDistPath));

app.get(/(.*)/, (req, res) => {
    res.sendFile(path.join(angularDistPath, 'index.html'));
});

app.listen(3000, () => console.log('Serveur unique (IHM + API + Proxy) actif sur http://localhost:3000'));