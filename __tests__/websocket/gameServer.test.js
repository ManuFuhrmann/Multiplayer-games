const WebSocket = require('ws');
const http = require('http');
const { setupGameServerWebSocket } = require('../../src/websocket/gameServerHandler');
const Game = require('../../src/models/Game');
const GameStats = require('../../src/models/GameStats');
const User = require('../../src/models/User');
const db = require('../setup/testDb');

let server, wss, wsClient, testUser;
const PORT = 9001;

beforeAll(async () => {
  await db.connect();

  // Create test user
  testUser = await new User({
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123'
  }).save();

  // Create HTTP server and WebSocket server
  server = http.createServer();
  wss = new WebSocket.Server({ server, path: '/ws/gameserver' });
  setupGameServerWebSocket(wss);

  await new Promise((resolve) => {
    server.listen(PORT, resolve);
  });
});

beforeEach(async () => {
  await db.clearDatabase();

  // Recreate test user after clearing
  testUser = await new User({
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123'
  }).save();
});

afterEach(() => {
  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    wsClient.close();
  }
});

afterAll(async () => {
  await new Promise((resolve) => {
    wss.close(() => {
      server.close(resolve);
    });
  });
  await db.closeDatabase();
});

describe('Game Server WebSocket Tests', () => {
  test('should register game server', (done) => {
    wsClient = new WebSocket(`ws://localhost:${PORT}/ws/gameserver`);

    wsClient.on('open', () => {
      wsClient.send(JSON.stringify({
        type: 'register',
        name: 'Test Game',
        description: 'A test game',
        serverUrl: 'ws://localhost:8080',
        maxPlayers: 2
      }));
    });

    wsClient.on('message', async (data) => {
      const message = JSON.parse(data);

      if (message.type === 'registered') {
        expect(message.gameId).toBeDefined();
        expect(message.game.name).toBe('Test Game');

        // Verify in database
        const game = await Game.findOne({ gameId: message.gameId });
        expect(game).toBeDefined();
        expect(game.name).toBe('Test Game');

        done();
      }
    });
  });

  test('should handle heartbeat', (done) => {
    wsClient = new WebSocket(`ws://localhost:${PORT}/ws/gameserver`);
    let gameId;

    wsClient.on('open', () => {
      wsClient.send(JSON.stringify({
        type: 'register',
        name: 'Test Game',
        description: 'A test game',
        serverUrl: 'ws://localhost:8080'
      }));
    });

    wsClient.on('message', async (data) => {
      const message = JSON.parse(data);

      if (message.type === 'registered') {
        gameId = message.gameId;

        // Send heartbeat
        wsClient.send(JSON.stringify({
          type: 'heartbeat'
        }));
      } else if (message.type === 'heartbeat_ack') {
        expect(message.type).toBe('heartbeat_ack');
        done();
      }
    });
  });

  test('should update game info', (done) => {
    wsClient = new WebSocket(`ws://localhost:${PORT}/ws/gameserver`);

    wsClient.on('open', () => {
      wsClient.send(JSON.stringify({
        type: 'register',
        name: 'Test Game',
        description: 'A test game',
        serverUrl: 'ws://localhost:8080'
      }));
    });

    wsClient.on('message', async (data) => {
      const message = JSON.parse(data);

      if (message.type === 'registered') {
        // Update game info
        wsClient.send(JSON.stringify({
          type: 'update',
          currentPlayers: 2,
          status: 'online'
        }));
      } else if (message.type === 'updated') {
        expect(message.game.currentPlayers).toBe(2);
        expect(message.game.status).toBe('online');
        done();
      }
    });
  });

  test('should save player stats', (done) => {
    wsClient = new WebSocket(`ws://localhost:${PORT}/ws/gameserver`);
    let gameId;

    wsClient.on('open', () => {
      wsClient.send(JSON.stringify({
        type: 'register',
        name: 'Test Game',
        description: 'A test game',
        serverUrl: 'ws://localhost:8080'
      }));
    });

    wsClient.on('message', async (data) => {
      const message = JSON.parse(data);

      if (message.type === 'registered') {
        gameId = message.gameId;

        // Save stats
        wsClient.send(JSON.stringify({
          type: 'save_stats',
          userId: testUser._id.toString(),
          gamesPlayed: 1,
          wins: 1,
          score: 100
        }));
      } else if (message.type === 'stats_saved') {
        expect(message.stats.userId.toString()).toBe(testUser._id.toString());
        expect(message.stats.gamesPlayed).toBe(1);
        expect(message.stats.wins).toBe(1);

        // Verify in database
        const stats = await GameStats.findOne({
          userId: testUser._id,
          gameId: gameId
        });
        expect(stats).toBeDefined();
        expect(stats.wins).toBe(1);

        done();
      }
    });
  });
});
