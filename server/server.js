require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const mongoSanitize = require('express-mongo-sanitize');

const connectDB = require('./config/db');
const initSockets = require('./sockets');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const chatRoutes = require('./routes/chatRoutes');
const pushRoutes = require('./routes/pushRoutes');

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(server, {
  cors: { origin: CLIENT_URL, credentials: true },
});

// --- Middleware ---
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(mongoSanitize());

// Serve locally-uploaded images statically (spec 5.4 local fallback).
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Make io accessible to controllers via req.app.get('io').
app.set('io', io);

// --- Routes ---
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', chatRoutes);
app.use('/api/push', pushRoutes);

// --- 404 + error handling ---
app.use((req, res) => res.status(404).json({ message: 'Not found' }));

app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  if (err.message?.includes('Unsupported image type') || err.message?.includes('Unsupported audio type')) {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image exceeds the 10MB limit' });
  }
  res.status(500).json({ message: 'Internal server error' });
});

// --- Sockets ---
initSockets(io);

// --- Start ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`[server] Elite chat API listening on port ${PORT}`);
  });
});
