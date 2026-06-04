# TheInk — Blogging Platform

A full-stack blogging platform with user authentication, post management, commenting, and AI writing suggestions.

---

## 📁 Project Structure

```
theink-blog/
├── server.js          ← Express backend (REST API + session auth)
├── package.json       ← Dependencies
├── public/
│   ├── index.html     ← Single-page frontend
│   ├── style.css      ← All styles
│   └── app.js         ← Frontend JavaScript (API calls, rendering)
└── README.md
```

---

## 🚀 Setup & Run in VS Code

### Step 1 — Open the folder in VS Code
```
File → Open Folder → select the `theink-blog` folder
```

### Step 2 — Open the integrated terminal
```
View → Terminal   (or press  Ctrl + `  on Windows/Linux,  Cmd + `  on Mac)
```

### Step 3 — Install dependencies
```bash
npm install
```

### Step 4 — Start the server
```bash
npm run dev
```

You should see:
```
✅  TheInk is running at http://localhost:3000
```

### Step 5 — Open in browser
Visit **http://localhost:3000**

---

## 👤 Demo Accounts

| Email                  | Password  |
|------------------------|-----------|
| elena@example.com      | pass123   |
| james@example.com      | pass123   |
| priya@example.com      | pass123   |

Or register your own account from the sign-in screen.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Authentication** | Register / login / logout with hashed passwords (bcryptjs) |
| **Session management** | express-session keeps you logged in across page refreshes |
| **Create posts** | Title, tag, and full body text |
| **Edit posts** | Only the post author can edit |
| **Delete posts** | Only the post author can delete (removes comments too) |
| **Comment on posts** | Any logged-in user can comment |
| **Delete comments** | Comment owner OR post owner can delete |
| **AI suggestions** | Click "✦ AI suggestions" in the editor for writing tips |
| **Trending sidebar** | Shows posts sorted by recency on the home feed |

---

## 🗂️ API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/register | Create new account |
| POST | /api/login | Sign in |
| POST | /api/logout | Sign out |
| GET  | /api/me | Get current session user |

### Posts
| Method | Path | Description |
|--------|------|-------------|
| GET    | /api/posts | List all posts |
| GET    | /api/posts/:id | Get single post |
| POST   | /api/posts | Create post (auth required) |
| PUT    | /api/posts/:id | Update post (owner only) |
| DELETE | /api/posts/:id | Delete post (owner only) |

### Comments
| Method | Path | Description |
|--------|------|-------------|
| GET    | /api/posts/:id/comments | List comments for a post |
| POST   | /api/posts/:id/comments | Add comment (auth required) |
| DELETE | /api/comments/:id | Delete comment (owner or post owner) |

---

## 🔧 Recommended VS Code Extensions

- **REST Client** (Huachao Mao) — test API endpoints from `.http` files
- **Prettier** — code formatting
- **ESLint** — JavaScript linting

---

## 🔒 Production Notes

This project uses **in-memory storage** (data resets when you restart the server). To make it production-ready:

1. **Database**: Replace the `DB` object in `server.js` with PostgreSQL (via `pg` or Prisma), MongoDB, or SQLite
2. **API key security**: Move the Anthropic API call from the frontend (`app.js`) to a backend route so the key stays server-side
3. **Session secret**: Change `theink-secret-key-change-in-production` to a strong random string and store it in a `.env` file
4. **HTTPS**: Use a reverse proxy (nginx, Caddy) or deploy to a platform like Railway, Render, or Vercel

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| express | Web framework / REST API |
| express-session | Cookie-based session auth |
| bcryptjs | Password hashing |
| uuid | Unique ID generation |
| cors | Cross-origin request handling |
