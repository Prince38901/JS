/**
 * Full-Stack Note-Taking App (Single File)
 * ---------------------------------------------------
 * Run: 
 *   1. npm install express mongoose bcrypt jsonwebtoken dotenv
 *   2. node app.js
 * ---------------------------------------------------
 */

require('dotenv').config();
const express     = require('express');
const mongoose    = require('mongoose');
const bcrypt      = require('bcrypt');
const jwt         = require('jsonwebtoken');
const path        = require('path');

// ---------------------------
// Configuration
// ---------------------------
const app       = express();
const PORT      = process.env.PORT || 3000;
const JWT_SECRET= process.env.JWT_SECRET || 'change_this';
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/notesapp';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------------------------
// Mongoose Models
// ---------------------------
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  tier:     { type: String, enum: ['free','standard','premium'], default: 'free' },
  price:    { type: Number, default: 0 }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

const noteSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:     { type: String, required: true },
  content:   { type: String },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Note = mongoose.model('Note', noteSchema);

// ---------------------------
// Helpers & Middleware
// ---------------------------
function calculatePrice(tier) {
  if (tier === 'standard') return 9.99;
  if (tier === 'premium')  return 19.99;
  return 0;
}

async function auth(req, res, next) {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ msg: 'No token provided' });
  try {
    const { id } = jwt.verify(token, JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user) throw new Error();
    next();
  } catch {
    res.status(401).json({ msg: 'Invalid token' });
  }
}

// ---------------------------
// Routes: Authentication
// ---------------------------
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, tier } = req.body;
    const price = calculatePrice(tier);
    const user = new User({ name, email, password, tier, price });
    await user.save();
    const token = jwt.sign({ id: user._id }, JWT_SECRET);
    res.json({ token, user: { id: user._id, name, email, tier, price } });
  } catch (err) {
    res.status(400).json({ msg: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) throw new Error('Invalid credentials');
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new Error('Invalid credentials');
    const token = jwt.sign({ id: user._id }, JWT_SECRET);
    res.json({ token });
  } catch {
    res.status(400).json({ msg: 'Invalid credentials' });
  }
});

// ---------------------------
// Routes: Notes CRUD (protected)
// ---------------------------
app.get('/api/notes', auth, async (req, res) => {
  const notes = await Note.find({ user: req.user._id });
  res.json(notes);
});

app.post('/api/notes', auth, async (req, res) => {
  const note = new Note({ ...req.body, user: req.user._id });
  await note.save();
  res.json(note);
});

app.put('/api/notes/:id', auth, async (req, res) => {
  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    req.body,
    { new: true }
  );
  res.json(note);
});

app.delete('/api/notes/:id', auth, async (req, res) => {
  await Note.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ msg: 'Deleted' });
});

// ---------------------------
// Serve Front-End
// ---------------------------
app.get('/', (req, res) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>NotesApp</title>
  <link
    href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
    rel="stylesheet"
  >
</head>
<body>
<nav class="navbar navbar-expand-lg navbar-dark bg-primary">
  <a class="navbar-brand" href="#">NotesApp</a>
  <div class="ms-auto">
    <button onclick="showLogin()" class="btn btn-outline-light me-2">Login</button>
    <button onclick="showRegister()" class="btn btn-light">Register</button>
  </div>
</nav>
<div class="container my-4" id="app"></div>

<!-- Modals & Forms -->
<div id="modalContainer"></div>

<script>
const API_URL = '';
async function api(path, opts={}) {
  const token = localStorage.getItem('token');
  opts.headers = {
    'Content-Type':'application/json',
    ...(token && { 'Authorization':'Bearer '+token })
  };
  const res = await fetch(API_URL+path, { ...opts, body: opts.body&&JSON.stringify(opts.body) });
  return res.json();
}

function showRegister() {
  modal(\`
    <h5>Register</h5>
    <input id="name" placeholder="Name" class="form-control my-2"/>
    <input id="email" placeholder="Email" class="form-control my-2"/>
    <input id="password" type="password" placeholder="Password" class="form-control my-2"/>
    <select id="tier" class="form-select my-2">
      <option value="free">Free</option>
      <option value="standard">Standard</option>
      <option value="premium">Premium</option>
    </select>
    <button onclick="register()" class="btn btn-primary">Submit</button>
  \`);
}

function showLogin() {
  modal(\`
    <h5>Login</h5>
    <input id="email" placeholder="Email" class="form-control my-2"/>
    <input id="password" type="password" placeholder="Password" class="form-control my-2"/>
    <button onclick="login()" class="btn btn-primary">Login</button>
  \`);
}

function modal(html) {
  document.getElementById('modalContainer').innerHTML = \`
    <div class="modal-backdrop show"></div>
    <div class="modal show d-block" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content p-4">\${html}</div>
      </div>
    </div>
  \`;
}

async function register() {
  const body = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    password: document.getElementById('password').value,
    tier: document.getElementById('tier').value
  };
  const { token } = await api('/api/register', { method: 'POST', body });
  localStorage.setItem('token', token);
  closeModal(); loadNotes();
}

async function login() {
  const body = {
    email: document.getElementById('email').value,
    password: document.getElementById('password').value
  };
  const { token } = await api('/api/login', { method: 'POST', body });
  localStorage.setItem('token', token);
  closeModal(); loadNotes();
}

function closeModal() {
  document.getElementById('modalContainer').innerHTML = '';
}

async function loadNotes() {
  const notes = await api('/api/notes');
  const html = notes.map(n => \`
    <div class="card mb-3">
      <div class="card-body">
        <h5>\${n.title}</h5>
        <p>\${n.content}</p>
        <button onclick="edit('\${n._id}', '\${n.title}', '\${n.content}')" class="btn btn-sm btn-warning">Edit</button>
        <button onclick="del('\${n._id}')" class="btn btn-sm btn-danger">Delete</button>
      </div>
    </div>
  \`).join('') + '<button onclick="newNote()" class="btn btn-success">New Note</button>';
  document.getElementById('app').innerHTML = html;
}

function newNote() {
  modal(\`
    <h5>New Note</h5>
    <input id="nt" placeholder="Title" class="form-control my-2"/>
    <textarea id="nc" placeholder="Content" class="form-control my-2"></textarea>
    <button onclick="create()" class="btn btn-primary">Save</button>
  \`);
}

async function create() {
  await api('/api/notes', {
    method: 'POST',
    body: { title: document.getElementById('nt').value, content: document.getElementById('nc').value }
  });
  closeModal(); loadNotes();
}

function edit(id, t, c) {
  modal(\`
    <h5>Edit Note</h5>
    <input id="et" value="\${t}" class="form-control my-2"/>
    <textarea id="ec" class="form-control my-2">\${c}</textarea>
    <button onclick="update('\${id}')" class="btn btn-primary">Update</button>
  \`);
}

async function update(id) {
  await api('/api/notes/'+id, {
    method: 'PUT',
    body: { title: document.getElementById('et').value, content: document.getElementById('ec').value }
  });
  closeModal(); loadNotes();
}

async function del(id) {
  if (!confirm('Delete?')) return;
  await api('/api/notes/'+id, { method: 'DELETE' });
  loadNotes();
}

// Auto-load if logged in
if (localStorage.getItem('token')) loadNotes();
</script>
</body>
</html>`;

  res.send(html);
});

// ---------------------------
// Start Server
// ---------------------------
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
