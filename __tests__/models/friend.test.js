const Friend = require('../../src/models/Friend');
const User = require('../../src/models/User');
const db = require('../setup/testDb');

beforeAll(async () => await db.connect());
afterEach(async () => await db.clearDatabase());
afterAll(async () => await db.closeDatabase());

describe('Friend Model Test', () => {
  let user1, user2;

  beforeEach(async () => {
    user1 = await new User({
      username: 'user1',
      email: 'user1@example.com',
      password: 'password123'
    }).save();

    user2 = await new User({
      username: 'user2',
      email: 'user2@example.com',
      password: 'password123'
    }).save();
  });

  test('should create friend relationship', async () => {
    const friendship = new Friend({
      userId: user1._id,
      friendId: user2._id,
      requestedBy: user1._id,
      status: 'pending'
    });

    const savedFriendship = await friendship.save();

    expect(savedFriendship._id).toBeDefined();
    expect(savedFriendship.userId.toString()).toBe(user1._id.toString());
    expect(savedFriendship.friendId.toString()).toBe(user2._id.toString());
    expect(savedFriendship.status).toBe('pending');
  });

  test('should not create duplicate friendship', async () => {
    await new Friend({
      userId: user1._id,
      friendId: user2._id,
      requestedBy: user1._id
    }).save();

    let error;
    try {
      await new Friend({
        userId: user1._id,
        friendId: user2._id,
        requestedBy: user1._id
      }).save();
    } catch (e) {
      error = e;
    }

    expect(error).toBeDefined();
    expect(error.code).toBe(11000); // Duplicate key error
  });

  test('should accept friend request', async () => {
    const friendship = new Friend({
      userId: user1._id,
      friendId: user2._id,
      requestedBy: user1._id,
      status: 'pending'
    });

    await friendship.save();

    friendship.status = 'accepted';
    friendship.acceptedAt = Date.now();
    await friendship.save();

    const updatedFriendship = await Friend.findById(friendship._id);
    expect(updatedFriendship.status).toBe('accepted');
    expect(updatedFriendship.acceptedAt).toBeDefined();
  });
});
