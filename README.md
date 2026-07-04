# Rozina Signature Living — Website

## ─── PROJECT STRUCTURE ───────────────────────────

```
rozina/
├── server.js          ← Node.js/Express backend
├── db.json            ← Product & order database (flat file)
├── package.json       ← Dependencies
├── index.html         ← Storefront
├── admin.html         ← Admin dashboard
├── uploads/           ← Uploaded product images (auto-created)
├── images/
│   └── rozinalogo.jpeg
├── css/
│   ├── style.css
│   └── admin.css
└── js/
    ├── data.js        ← API client (talks to server.js)
    ├── main.js        ← Storefront logic
    └── admin.js       ← Admin logic
```

---

## ─── RUNNING LOCALLY ─────────────────────────────

### Requirements
- Node.js v16 or higher (https://nodejs.org)

### Steps

1. Open a terminal inside the `rozina` folder
2. Install dependencies (first time only):
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Open your browser:
   - **Storefront:** http://localhost:3000
   - **Admin panel:** http://localhost:3000/admin.html

---

## ─── ADMIN PANEL ─────────────────────────────────

URL: http://localhost:3000/admin.html

Default login credentials:
```
Username: admin
Password: rozina2025
```

To change the password, open `js/admin.js` and find this line near the top:
```js
const CREDS = { user: 'admin', pass: 'rozina2025' };
```
Change to your preferred credentials.

### What admin can do:
- Add, edit, delete products
- Upload product images (drag & drop or browse)
- Set prices, stock quantities, categories
- Mark items as Featured or New
- View and update order statuses (Pending → Confirmed → Delivered)

---

## ─── DEPLOYING (Railway / Render / VPS) ──────────

This site needs a Node.js server — it CANNOT be deployed to Vercel
as a static site because it uses a backend (server.js).

### Deploy on Railway (recommended):
1. Go to https://railway.app
2. Click "New Project" → "Deploy from GitHub repo"
3. Push this folder to a GitHub repo first, then connect it
4. Railway will auto-detect Node.js and run `npm start`
5. Your site will get a public URL like https://rozina.up.railway.app

### Deploy on Render:
1. Go to https://render.com
2. New → Web Service → connect your GitHub repo
3. Build command: `npm install`
4. Start command: `node server.js`
5. Free tier available

### Important after deployment:
Open `js/main.js` and find the WhatsApp number:
```js
const WHATSAPP_NUMBER = '254700000000';
```
Replace with the client's actual WhatsApp number (digits only, with country code).

---

## ─── UPDATING CONTACT DETAILS ────────────────────

Open `index.html` and search for:
- `+254 700 000 000` → replace with real phone number
- `hello@rozinaliving.co.ke` → replace with real email
- `Nairobi, Kenya` → update address if needed

---

## ─── DATA STORAGE ────────────────────────────────

All products and orders are stored in `db.json`.
This file is updated automatically when the admin adds/edits/deletes products
or when customers place orders.

Back up `db.json` regularly to avoid data loss.
On Railway/Render free tiers, the filesystem resets on redeploy —
for permanent storage, upgrade to a paid plan or migrate to MongoDB/Supabase.
