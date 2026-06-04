/* ─── TheInk — Frontend App (app.js) ─────────────────────────────────────── */

const AVATAR_COLORS = ['#c2440e','#2d6a4f','#1a5276','#7d3c98','#b8860b','#2e4053'];

let currentUser   = null;
let currentPost   = null;
let isLoginMode   = true;
let editingPostId = null;

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
function avatarColor(name) {
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
function initials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}
function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60)    return 'just now';
  if (s < 3600)  return Math.floor(s / 60)   + 'm ago';
  if (s < 86400) return Math.floor(s / 3600)  + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
}
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
}

/* ─── API wrapper ─────────────────────────────────────────────────────────── */
async function api(method, path, body) {
  const opts = {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' }
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

/* ─── Navigation bar ──────────────────────────────────────────────────────── */
function updateNav() {
  const nav = document.getElementById('nav-actions');
  if (!currentUser) {
    nav.innerHTML = `<button class="btn btn-ghost btn-sm" onclick="showPage('auth')">Sign in</button>`;
    return;
  }
  const c = avatarColor(currentUser.name);
  nav.innerHTML = `
    <span class="nav-username">${currentUser.name}</span>
    <div class="avatar avatar-sm" style="background:${c}">${initials(currentUser.name)}</div>
    <button class="btn btn-ghost btn-sm" onclick="logout()">Sign out</button>`;
}

/* ─── Auth ────────────────────────────────────────────────────────────────── */
function toggleAuth() {
  isLoginMode = !isLoginMode;
  document.getElementById('auth-title').textContent  = isLoginMode ? 'Welcome back'   : 'Create account';
  document.getElementById('auth-sub').textContent    = isLoginMode ? 'Sign in to your account' : 'Join TheInk today';
  document.getElementById('auth-btn').textContent    = isLoginMode ? 'Sign in'         : 'Create account';
  document.getElementById('signup-fields').style.display = isLoginMode ? 'none' : 'block';
  document.getElementById('auth-switch').innerHTML   = isLoginMode
    ? `Don't have an account? <a onclick="toggleAuth()">Create one</a>`
    : `Already have an account? <a onclick="toggleAuth()">Sign in</a>`;
  document.getElementById('auth-error').style.display = 'none';
}

async function handleAuth() {
  const email    = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const errEl    = document.getElementById('auth-error');
  errEl.style.display = 'none';

  if (!email || !password) {
    errEl.textContent = 'Please fill in all fields.';
    errEl.style.display = 'block';
    return;
  }

  try {
    if (isLoginMode) {
      currentUser = await api('POST', '/api/login', { email, password });
    } else {
      const name = document.getElementById('reg-name').value.trim();
      if (!name) { errEl.textContent = 'Please enter your name.'; errEl.style.display = 'block'; return; }
      currentUser = await api('POST', '/api/register', { name, email, password });
    }
    updateNav();
    goHome();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}

async function logout() {
  await api('POST', '/api/logout');
  currentUser = null;
  updateNav();
  showPage('auth');
}

/* ─── Home / Feed ─────────────────────────────────────────────────────────── */
async function goHome() {
  if (!currentUser) { showPage('auth'); return; }
  showPage('home');
  await renderFeed();
}

async function renderFeed() {
  const listEl     = document.getElementById('posts-list');
  const trendingEl = document.getElementById('trending-list');
  listEl.innerHTML = `<div class="loading"><div class="spinner"></div> Loading stories…</div>`;

  const posts = await api('GET', '/api/posts');

  if (!posts.length) {
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📝</div>
        <div class="empty-text">No stories yet</div>
        <div class="empty-sub">Be the first to write something.</div>
        <button class="btn btn-primary btn-sm" onclick="goEditor()">Write a story</button>
      </div>`;
    trendingEl.innerHTML = '';
    return;
  }

  listEl.innerHTML = posts.map(p => {
    const c       = avatarColor(p.authorName);
    const excerpt = p.body.replace(/\n/g, ' ').slice(0, 200) + '…';
    const mins    = Math.max(1, Math.ceil(p.body.split(' ').length / 200));
    return `
      <div class="post-card" onclick="openPost('${p.id}')">
        <div class="post-meta">
          <div class="avatar avatar-md" style="background:${c}">${initials(p.authorName)}</div>
          <div>
            <div class="post-author-name">${p.authorName}</div>
            <div class="post-date">${timeAgo(p.timestamp)}</div>
          </div>
        </div>
        <div class="post-title">${p.title}</div>
        <div class="post-excerpt">${excerpt}</div>
        <div class="post-footer">
          <span class="post-tag">${p.tag}</span>
          <div class="post-stats">
            <span>💬 ${p.commentCount}</span>
            <span>📖 ${mins} min</span>
          </div>
        </div>
      </div>`;
  }).join('');

  trendingEl.innerHTML = posts.slice(0, 4).map(p => `
    <div class="trending-item" onclick="openPost('${p.id}')">
      <div class="trending-item-title">${p.title}</div>
      <div class="trending-item-meta">${p.authorName} · ${timeAgo(p.timestamp)}</div>
    </div>`).join('');
}

/* ─── Post Detail ─────────────────────────────────────────────────────────── */
async function openPost(id) {
  showPage('post');
  document.getElementById('post-detail-content').innerHTML = `<div class="loading"><div class="spinner"></div> Loading…</div>`;
  document.getElementById('comments-list').innerHTML = '';

  currentPost = await api('GET', `/api/posts/${id}`);
  renderPostDetail();
  await renderComments();
}

function renderPostDetail() {
  const p       = currentPost;
  const c       = avatarColor(p.authorName);
  const isOwner = currentUser && currentUser.id === p.authorId;
  const bodyHtml = p.body.split('\n\n').map(para => `<p>${para}</p>`).join('');
  const date    = new Date(p.timestamp).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  document.getElementById('post-detail-content').innerHTML = `
    <h1 class="post-detail-title">${p.title}</h1>
    <div class="post-detail-meta">
      <div class="avatar avatar-lg" style="background:${c}">${initials(p.authorName)}</div>
      <div>
        <div style="font-size:14px;font-weight:500">${p.authorName}</div>
        <div style="font-size:12px;color:var(--ink3)">${date}</div>
      </div>
      <span class="tag-pill" style="margin-left:auto">${p.tag}</span>
      ${isOwner ? `
        <div class="post-actions">
          <button class="btn btn-outline btn-sm" onclick="goEditor('${p.id}')">Edit</button>
          <button class="btn btn-danger" onclick="deletePost('${p.id}')">Delete</button>
        </div>` : ''}
    </div>
    <div class="post-detail-body">${bodyHtml}</div>`;
}

async function renderComments() {
  const comments = await api('GET', `/api/posts/${currentPost.id}/comments`);
  document.getElementById('comments-count-title').textContent = `Comments (${comments.length})`;

  document.getElementById('comments-list').innerHTML = comments.length
    ? comments.map(c => {
        const cv       = avatarColor(c.authorName);
        const canDel   = currentUser && (currentUser.id === c.authorId || currentUser.id === currentPost.authorId);
        return `
          <div class="comment-item">
            <div class="avatar avatar-md" style="background:${cv}">${initials(c.authorName)}</div>
            <div class="comment-body">
              <div class="comment-header">
                <span class="comment-author">${c.authorName}</span>
                <span class="comment-time">${timeAgo(c.timestamp)}</span>
                ${canDel ? `<button class="comment-delete" onclick="deleteComment('${c.id}')">✕ delete</button>` : ''}
              </div>
              <div class="comment-text">${c.text}</div>
            </div>
          </div>`;
      }).join('')
    : `<div style="text-align:center;padding:2rem;color:var(--ink3);font-size:14px">
         No comments yet. Be the first to share your thoughts.
       </div>`;
}

async function submitComment() {
  if (!currentUser) { showToast('Please sign in to comment'); return; }
  const text = document.getElementById('comment-input').value.trim();
  if (!text) return;
  await api('POST', `/api/posts/${currentPost.id}/comments`, { text });
  document.getElementById('comment-input').value = '';
  currentPost = await api('GET', `/api/posts/${currentPost.id}`);
  await renderComments();
  showToast('Comment posted!');
}

async function deleteComment(id) {
  await api('DELETE', `/api/comments/${id}`);
  currentPost = await api('GET', `/api/posts/${currentPost.id}`);
  await renderComments();
  showToast('Comment deleted');
}

/* ─── Editor ──────────────────────────────────────────────────────────────── */
async function goEditor(postId) {
  editingPostId = postId || null;
  const post = postId ? await api('GET', `/api/posts/${postId}`) : null;

  document.getElementById('editor-title').value = post ? post.title : '';
  document.getElementById('editor-tag').value   = post ? post.tag   : '';
  document.getElementById('editor-body').value  = post ? post.body  : '';
  document.getElementById('editing-label').textContent = post ? 'Editing post' : '';
  document.getElementById('publish-btn').textContent   = post ? 'Update story'  : 'Publish story';
  document.getElementById('ai-hint-box').style.display = 'none';
  showPage('editor');
}

async function deletePost(id) {
  if (!confirm('Delete this post? This cannot be undone.')) return;
  await api('DELETE', `/api/posts/${id}`);
  showToast('Post deleted');
  goHome();
}

async function publishPost() {
  const title = document.getElementById('editor-title').value.trim();
  const tag   = document.getElementById('editor-tag').value.trim();
  const body  = document.getElementById('editor-body').value.trim();

  if (!title || !body) { showToast('Please add a title and content'); return; }

  if (editingPostId) {
    await api('PUT', `/api/posts/${editingPostId}`, { title, tag: tag || 'General', body });
    showToast('Story updated!');
  } else {
    await api('POST', '/api/posts', { title, tag: tag || 'General', body });
    showToast('Story published!');
  }
  goHome();
}

/* ─── AI Writing Suggestions ──────────────────────────────────────────────── */
async function getAISuggestion() {
  const title   = document.getElementById('editor-title').value.trim();
  const body    = document.getElementById('editor-body').value.trim();
  const hintBox = document.getElementById('ai-hint-box');

  if (!title && !body) {
    hintBox.innerHTML = '<b>Tip:</b> Add a title or some content first so I can give you relevant suggestions.';
    hintBox.style.display = 'block';
    return;
  }

  hintBox.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><div class="spinner"></div> Thinking of suggestions…</div>`;
  hintBox.style.display = 'block';

  try {
    const prompt = `You are a helpful writing editor. A blogger is working on an article.

Title: "${title || '(untitled)'}"
Content so far: "${body.slice(0, 600) || '(empty)'}"

Give 2–3 concise, specific, actionable writing suggestions to improve their draft. Focus on structure, clarity, or compelling angles. Keep suggestions brief and practical. Format as a short bulleted list.`;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 400,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await res.json();
    const text = data.content?.[0]?.text || 'No suggestions available.';
    hintBox.innerHTML = `
      <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.5px;color:#7a5c00">
        ✦ AI Writing Suggestions
      </strong><br><br>
      ${text.replace(/\n/g, '<br>')}`;
  } catch {
    hintBox.innerHTML = 'Unable to get suggestions right now. Make sure the server is running and try again.';
  }
}

/* ─── Init ────────────────────────────────────────────────────────────────── */
(async function init() {
  try {
    currentUser = await api('GET', '/api/me');
  } catch { /* not logged in */ }
  updateNav();
  if (currentUser) goHome();
})();
