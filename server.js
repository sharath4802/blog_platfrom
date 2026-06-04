const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

// ─── In-memory database ───────────────────────────────────────────────────────
const DB = {
  users: [],
  posts: [],
  comments: []
};

// Seed some sample data
function seedData() {
  const password = bcrypt.hashSync('pass123', 10);
  DB.users.push(
    { id: 'u1', name: 'Elena Markov',  email: 'elena@example.com', password },
    { id: 'u2', name: 'James Osei',    email: 'james@example.com', password },
    { id: 'u3', name: 'Priya Sharma',  email: 'priya@example.com', password }
  );

  const now = Date.now();
  DB.posts.push(
    {
      id: 'p1', authorId: 'u2',
      title: 'The Quiet Revolution in Deep Learning',
      tag: 'Technology',
      body: `Artificial intelligence has been reshaping our world for decades, but the changes happening in the last five years have been of a different order of magnitude.\n\nThe transformer architecture, introduced in 2017, changed everything. Before transformers, neural networks struggled to maintain context over long sequences. After transformers, models could suddenly reason about entire documents.\n\nWhat makes the current moment particularly interesting is not just the capability leap, but the speed of adoption. Previous technological revolutions took generations to diffuse through society. AI is moving in years, sometimes months.\n\nThe implications for labor, creativity, and human meaning are profound and still poorly understood.`,
      timestamp: now - 172800000
    },
    {
      id: 'p2', authorId: 'u3',
      title: 'Walking the Camino: A Journey Without Destination',
      tag: 'Travel',
      body: `It's a strange thing to walk for a month with the same thirty people. By the end, you know their blisters, their heartbreaks, why they left their jobs, what they're going home to.\n\nI started in Saint-Jean-Pied-de-Port in early October, when the summer pilgrims had thinned and the mornings were cold and sharp. On the first day I climbed the Pyrenees in fog so thick I could barely see my feet.\n\nThat decision — to walk without a plan — turned out to be the whole point. The Camino teaches you to hold plans loosely. Rain comes. Blisters force rest days.\n\nWhat does the Camino mean? Different things to different people. For me, it was a kind of permission — to move slowly, to be uncertain, to not know what comes next.`,
      timestamp: now - 86400000
    },
    {
      id: 'p3', authorId: 'u1',
      title: 'How Silence Became My Most Productive Habit',
      tag: 'Productivity',
      body: `I used to fill every gap with noise. Podcasts during commutes, music while cooking, videos in the background of anything. The silence felt threatening.\n\nThree years ago, on a particularly bad week, my headphones broke. I went a day without them and something unexpected happened: I thought clearly for the first time in months.\n\nResearch on mind-wandering suggests that our brains do important work when we're not actively engaged — forming memories, processing emotions, making creative connections.\n\nI started protecting silence deliberately. Morning walks without headphones. Meals without screens. The irony is that doing less made me more effective at the things I actually care about.`,
      timestamp: now - 43200000
    }
  );

  DB.comments.push(
    { id: 'c1', postId: 'p1', authorId: 'u1', text: 'Fascinating perspective. The speed of adoption argument is what I find most compelling — previous paradigm shifts gave societies time to adapt culturally and institutionally.', timestamp: now - 86400000 },
    { id: 'c2', postId: 'p1', authorId: 'u3', text: 'Great piece. The transformer success was also a bet on scale — that simply making models bigger would unlock emergent capabilities. That turned out to be more right than almost anyone expected.', timestamp: now - 72000000 },
    { id: 'c3', postId: 'p2', authorId: 'u2', text: 'The Camino completely changed my relationship with uncertainty. Walking it was one of the best decisions of my life.', timestamp: now - 43200000 }
  );
}
seedData();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'theink-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

// Auth middleware
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

// ─── Auth Routes ──────────────────────────────────────────────────────────────
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'All fields are required' });
  if (DB.users.find(u => u.email === email))
    return res.status(409).json({ error: 'Email already registered' });

  const user = { id: uuidv4(), name, email, password: bcrypt.hashSync(password, 10) };
  DB.users.push(user);
  req.session.userId = user.id;
  res.json({ id: user.id, name: user.name, email: user.email });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = DB.users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(401).json({ error: 'Invalid email or password' });
  req.session.userId = user.id;
  res.json({ id: user.id, name: user.name, email: user.email });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  if (!req.session.userId) return res.json(null);
  const user = DB.users.find(u => u.id === req.session.userId);
  if (!user) return res.json(null);
  res.json({ id: user.id, name: user.name, email: user.email });
});

// ─── Post Routes ──────────────────────────────────────────────────────────────
app.get('/api/posts', (req, res) => {
  const posts = DB.posts
    .sort((a, b) => b.timestamp - a.timestamp)
    .map(p => {
      const author = DB.users.find(u => u.id === p.authorId) || { name: 'Unknown' };
      const commentCount = DB.comments.filter(c => c.postId === p.id).length;
      return { ...p, authorName: author.name, commentCount };
    });
  res.json(posts);
});

app.get('/api/posts/:id', (req, res) => {
  const post = DB.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const author = DB.users.find(u => u.id === post.authorId) || { name: 'Unknown' };
  const commentCount = DB.comments.filter(c => c.postId === post.id).length;
  res.json({ ...post, authorName: author.name, commentCount });
});

app.post('/api/posts', requireAuth, (req, res) => {
  const { title, tag, body } = req.body;
  if (!title || !body) return res.status(400).json({ error: 'Title and body required' });
  const post = { id: uuidv4(), authorId: req.session.userId, title, tag: tag || 'General', body, timestamp: Date.now() };
  DB.posts.push(post);
  const author = DB.users.find(u => u.id === post.authorId);
  res.status(201).json({ ...post, authorName: author.name, commentCount: 0 });
});

app.put('/api/posts/:id', requireAuth, (req, res) => {
  const post = DB.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.authorId !== req.session.userId) return res.status(403).json({ error: 'Forbidden' });
  const { title, tag, body } = req.body;
  if (title) post.title = title;
  if (tag)   post.tag   = tag;
  if (body)  post.body  = body;
  post.timestamp = Date.now();
  const author = DB.users.find(u => u.id === post.authorId);
  const commentCount = DB.comments.filter(c => c.postId === post.id).length;
  res.json({ ...post, authorName: author.name, commentCount });
});

app.delete('/api/posts/:id', requireAuth, (req, res) => {
  const idx = DB.posts.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Post not found' });
  if (DB.posts[idx].authorId !== req.session.userId) return res.status(403).json({ error: 'Forbidden' });
  DB.posts.splice(idx, 1);
  // remove associated comments
  DB.comments.splice(0, DB.comments.length, ...DB.comments.filter(c => c.postId !== req.params.id));
  res.json({ ok: true });
});

// ─── Comment Routes ───────────────────────────────────────────────────────────
app.get('/api/posts/:id/comments', (req, res) => {
  const comments = DB.comments
    .filter(c => c.postId === req.params.id)
    .sort((a, b) => a.timestamp - b.timestamp)
    .map(c => {
      const author = DB.users.find(u => u.id === c.authorId) || { name: 'Unknown' };
      return { ...c, authorName: author.name };
    });
  res.json(comments);
});

app.post('/api/posts/:id/comments', requireAuth, (req, res) => {
  const post = DB.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Comment text required' });
  const comment = { id: uuidv4(), postId: req.params.id, authorId: req.session.userId, text: text.trim(), timestamp: Date.now() };
  DB.comments.push(comment);
  const author = DB.users.find(u => u.id === comment.authorId);
  res.status(201).json({ ...comment, authorName: author.name });
});

app.delete('/api/comments/:id', requireAuth, (req, res) => {
  const idx = DB.comments.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Comment not found' });
  const comment = DB.comments[idx];
  const post = DB.posts.find(p => p.id === comment.postId);
  const isCommentOwner = comment.authorId === req.session.userId;
  const isPostOwner = post && post.authorId === req.session.userId;
  if (!isCommentOwner && !isPostOwner) return res.status(403).json({ error: 'Forbidden' });
  DB.comments.splice(idx, 1);
  res.json({ ok: true });
});

// ─── Serve frontend ───────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n✅  TheInk is running at http://localhost:${PORT}\n`);
  console.log('   Test accounts:');
  console.log('   • elena@example.com / pass123');
  console.log('   • james@example.com  / pass123');
  console.log('   • priya@example.com  / pass123\n');
});
