const GameStats = require('../../src/models/GameStats');
const User = require('../../src/models/User');
const db = require('../setup/testDb');

beforeAll(async () => await db.connect());
afterEach(async () => await db.clearDatabase());
afterAll(async () => await db.closeDatabase());

describe('GameStats Model Test', () => {
  let testUser;

  beforeEach(async () => {
    testUser = await new User({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123'
    }).save();
  });

  test('should create and save game stats successfully', async () => {
    const statsData = {
      userId: testUser._id,
      gameId: 'test-game-123',
      gamesPlayed: 5,
      wins: 3,
      losses: 2,
      score: 1500
    };

    const stats = new GameStats(statsData);
    const savedStats = await stats.save();

    expect(savedStats._id).toBeDefined();
    expect(savedStats.userId.toString()).toBe(testUser._id.toString());
    expect(savedStats.gameId).toBe(statsData.gameId);
    expect(savedStats.gamesPlayed).toBe(5);
    expect(savedStats.wins).toBe(3);
  });

  test('should not save duplicate user-game combination', async () => {
    const statsData = {
      userId: testUser._id,
      gameId: 'test-game-123',
      gamesPlayed: 5
    };

    await new GameStats(statsData).save();

    let error;
    try {
      await new GameStats(statsData).save();
    } catch (e) {
      error = e;
    }

    expect(error).toBeDefined();
    expect(error.code).toBe(11000); // Duplicate key error
  });

  test('should store custom stats', async () => {
    const stats = new GameStats({
      userId: testUser._id,
      gameId: 'test-game-123',
      stats: {
        accuracy: 95,
        avgMoveTime: 30
      }
    });

    await stats.save();

    const savedStats = await GameStats.findOne({
      userId: testUser._id,
      gameId: 'test-game-123'
    });

    expect(savedStats.stats.get('accuracy')).toBe(95);
    expect(savedStats.stats.get('avgMoveTime')).toBe(30);
  });

  test('should update existing stats', async () => {
    const stats = new GameStats({
      userId: testUser._id,
      gameId: 'test-game-123',
      gamesPlayed: 5,
      wins: 3,
      score: 1500
    });

    await stats.save();

    stats.gamesPlayed += 1;
    stats.wins += 1;
    stats.score += 100;
    await stats.save();

    const updatedStats = await GameStats.findOne({
      userId: testUser._id,
      gameId: 'test-game-123'
    });

    expect(updatedStats.gamesPlayed).toBe(6);
    expect(updatedStats.wins).toBe(4);
    expect(updatedStats.score).toBe(1600);
  });
});
