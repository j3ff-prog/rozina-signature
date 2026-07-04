/*
  Rozina Signature Living — Backend Server
  Run: node server.js
  Open: http://localhost:3000
*/

const express = require('express');
const multer  = require('multer');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');
const crypto  = require('crypto');

const app  = express();
const PORT = process.env.PORT || 3000;
const DB   = path.join(__dirname, 'db.json');

/* ── Middleware ── */
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));          // serves index.html, admin.html, css/, js/
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ── Image upload (multer) ── */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename:    (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = crypto.randomBytes(10).toString('hex') + ext;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },   // 8 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  }
});

/* ── DB helpers ── */
function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB, 'utf8'));
  } catch {
    return { products: [], orders: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB, JSON.stringify(data, null, 2), 'utf8');
}

function uid() {
  return 'prod-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex');
}

function orderUid() {
  return 'ORD-' + Date.now().toString(36).toUpperCase();
}

/* ════════════════════════════════
   PRODUCTS API
   ════════════════════════════════ */

/* GET /api/products  — optionally filter by ?category=beds */
app.get('/api/products', (req, res) => {
  const db = readDB();
  let list = db.products || [];
  if (req.query.category && req.query.category !== 'all') {
    list = list.filter(p => p.category === req.query.category);
  }
  res.json(list);
});

/* GET /api/products/:id */
app.get('/api/products/:id', (req, res) => {
  const db = readDB();
  const p  = (db.products || []).find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  res.json(p);
});

/* POST /api/products  (multipart — image upload optional) */
app.post('/api/products', upload.single('image'), (req, res) => {
  const { name, category, description, price, oldPrice, stock, featured, isNew, imageUrl } = req.body;

  if (!name || !category || !description || !price || stock === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  let image = imageUrl || '';
  if (req.file) {
    image = '/uploads/' + req.file.filename;
  }

  const db = readDB();
  const product = {
    id:          uid(),
    name:        name.trim(),
    category,
    description: description.trim(),
    price:       Number(price),
    oldPrice:    oldPrice ? Number(oldPrice) : null,
    stock:       Number(stock),
    image,
    featured:    featured === 'true' || featured === true,
    isNew:       isNew === 'true' || isNew === true,
    createdAt:   Date.now(),
  };

  db.products.unshift(product);
  writeDB(db);
  res.status(201).json(product);
});

/* PUT /api/products/:id */
app.put('/api/products/:id', upload.single('image'), (req, res) => {
  const db  = readDB();
  const idx = (db.products || []).findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });

  const old = db.products[idx];
  const { name, category, description, price, oldPrice, stock, featured, isNew, imageUrl } = req.body;

  let image = old.image;
  if (req.file) {
    image = '/uploads/' + req.file.filename;
    /* delete old uploaded file if it was a local upload */
    if (old.image && old.image.startsWith('/uploads/')) {
      const oldPath = path.join(__dirname, old.image);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
  } else if (imageUrl !== undefined) {
    image = imageUrl || '';
  }

  db.products[idx] = {
    ...old,
    name:        (name || old.name).trim(),
    category:    category    || old.category,
    description: (description || old.description).trim(),
    price:       price  !== undefined ? Number(price)  : old.price,
    oldPrice:    oldPrice ? Number(oldPrice) : null,
    stock:       stock  !== undefined ? Number(stock)  : old.stock,
    image,
    featured:    featured !== undefined ? (featured === 'true' || featured === true) : old.featured,
    isNew:       isNew    !== undefined ? (isNew    === 'true' || isNew    === true) : old.isNew,
    updatedAt:   Date.now(),
  };

  writeDB(db);
  res.json(db.products[idx]);
});

/* DELETE /api/products/:id */
app.delete('/api/products/:id', (req, res) => {
  const db  = readDB();
  const idx = (db.products || []).findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });

  const [removed] = db.products.splice(idx, 1);
  /* clean up uploaded image */
  if (removed.image && removed.image.startsWith('/uploads/')) {
    const filePath = path.join(__dirname, removed.image);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }

  writeDB(db);
  res.json({ success: true });
});

/* ════════════════════════════════
   ORDERS API
   ════════════════════════════════ */

/* POST /api/orders */
app.post('/api/orders', (req, res) => {
  const { customer, items, total, note } = req.body;
  if (!customer || !items || !items.length) {
    return res.status(400).json({ error: 'Missing order data' });
  }

  const db = readDB();

  /* decrement stock */
  for (const item of items) {
    const idx = db.products.findIndex(p => p.id === item.productId);
    if (idx !== -1) {
      db.products[idx].stock = Math.max(0, db.products[idx].stock - item.qty);
    }
  }

  const order = {
    id:        orderUid(),
    customer,
    items,
    total:     Number(total),
    note:      note || '',
    status:    'pending',
    createdAt: Date.now(),
  };

  if (!db.orders) db.orders = [];
  db.orders.unshift(order);
  writeDB(db);
  res.status(201).json(order);
});

/* GET /api/orders */
app.get('/api/orders', (req, res) => {
  const db = readDB();
  res.json(db.orders || []);
});

/* PUT /api/orders/:id/status */
app.put('/api/orders/:id/status', (req, res) => {
  const db  = readDB();
  const idx = (db.orders || []).findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });
  db.orders[idx].status = req.body.status || db.orders[idx].status;
  writeDB(db);
  res.json(db.orders[idx]);
});

/* ── Image upload endpoint (standalone, for base64 fallback) ── */
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: '/uploads/' + req.file.filename });
});

/* ── Catch-all: serve index for unknown routes ── */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  ✓ Rozina Signature Living running at http://localhost:${PORT}`);
  console.log(`  ✓ Admin panel at http://localhost:${PORT}/admin.html\n`);
});
