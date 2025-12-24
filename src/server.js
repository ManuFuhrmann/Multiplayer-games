require('dotenv').config();
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const connectDatabase = require('./config/database');
const { setupClientWebSocket } = require('./websocket/clientHandler');
const { setupGameServerWebSocket } = require('./websocket/gameServerHandler');

// Initialize Express app
const app = express();
const server = http.createServer(app);

// WebSocket servers
// Client WebSocket on /ws/client
const clientWss = new WebSocket.Server({
  server,
  path: '/ws/client'
});

// Game Server WebSocket on /ws/gameserver
const gameServerWss = new WebSocket.Server({
  server,
  path: '/ws/gameserver'
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Connect to database
connectDatabase();

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/games', require('./routes/games'));
app.use('/api/friends', require('./routes/friends'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/invites', require('./routes/invites'));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Multiplayer Games Platform API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      games: '/api/games',
      friends: '/api/friends',
      messages: '/api/messages',
      invites: '/api/invites'
    },
    websockets: {
      client: '/ws/client',
      gameServer: '/ws/gameserver'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Setup WebSocket handlers
setupClientWebSocket(clientWss);
setupGameServerWebSocket(gameServerWss);

// Start server
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎮 Multiplayer Games Platform Server                   ║
║                                                           ║
║   Server running on port ${PORT}                            ║
║                                                           ║
║   📡 API Endpoints:                                       ║
║      http://localhost:${PORT}/api/auth                       ║
║      http://localhost:${PORT}/api/games                      ║
║      http://localhost:${PORT}/api/friends                    ║
║      http://localhost:${PORT}/api/messages                   ║
║      http://localhost:${PORT}/api/invites                    ║
║                                                           ║
║   🔌 WebSocket Endpoints:                                 ║
║      ws://localhost:${PORT}/ws/client                        ║
║      ws://localhost:${PORT}/ws/gameserver                    ║
║                                                           ║
║   Environment: ${process.env.NODE_ENV || 'development'}                              ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

module.exports = server;
