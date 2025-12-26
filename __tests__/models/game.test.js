const Game = require('../../src/models/Game');
const db = require('../setup/testDb');

beforeAll(async () => await db.connect());
afterEach(async () => await db.clearDatabase());
afterAll(async () => await db.closeDatabase());

describe('Game Model Test', () => {
  test('should create and save game successfully', async () => {
    const gameData = {
      gameId: 'test-game-123',
      name: 'Test Game',
      description: 'A test game',
      serverUrl: 'ws://localhost:8080'
    };

    const game = new Game(gameData);
    const savedGame = await game.save();

    expect(savedGame._id).toBeDefined();
    expect(savedGame.gameId).toBe(gameData.gameId);
    expect(savedGame.name).toBe(gameData.name);
    expect(savedGame.maxPlayers).toBe(4); // Default
    expect(savedGame.currentPlayers).toBe(0); // Default
    expect(savedGame.status).toBe('online'); // Default
  });

  test('should not save game without required fields', async () => {
    const game = new Game({ name: 'Test Game' });

    let error;
    try {
      await game.save();
    } catch (e) {
      error = e;
    }

    expect(error).toBeDefined();
    expect(error.errors.gameId).toBeDefined();
    expect(error.errors.description).toBeDefined();
    expect(error.errors.serverUrl).toBeDefined();
  });

  test('should update game heartbeat', async () => {
    const game = new Game({
      gameId: 'test-game-123',
      name: 'Test Game',
      description: 'A test game',
      serverUrl: 'ws://localhost:8080'
    });

    await game.save();

    const oldHeartbeat = game.lastHeartbeat;

    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 10));

    game.lastHeartbeat = Date.now();
    await game.save();

    expect(game.lastHeartbeat.getTime()).toBeGreaterThan(oldHeartbeat.getTime());
  });

  test('should update current players', async () => {
    const game = new Game({
      gameId: 'test-game-123',
      name: 'Test Game',
      description: 'A test game',
      serverUrl: 'ws://localhost:8080'
    });

    await game.save();

    game.currentPlayers = 2;
    await game.save();

    const updatedGame = await Game.findOne({ gameId: 'test-game-123' });
    expect(updatedGame.currentPlayers).toBe(2);
  });

  test('should store metadata', async () => {
    const game = new Game({
      gameId: 'test-game-123',
      name: 'Test Game',
      description: 'A test game',
      serverUrl: 'ws://localhost:8080',
      metadata: {
        version: '1.0',
        features: 'ranked,casual'
      }
    });

    await game.save();

    const savedGame = await Game.findOne({ gameId: 'test-game-123' });
    expect(savedGame.metadata.get('version')).toBe('1.0');
    expect(savedGame.metadata.get('features')).toBe('ranked,casual');
  });
});
