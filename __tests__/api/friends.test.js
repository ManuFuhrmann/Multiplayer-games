const request = require('supertest');
const db = require('../setup/testDb');

let app, token1, token2, user1Id, user2Id;

beforeAll(async () => {
  await db.connect();

  process.env.JWT_SECRET = 'test-secret';
  process.env.JWT_EXPIRES_IN = '7d';

  const express = require('express');
  const cors = require('cors');

  app = express();
  app.use(cors());
  app.use(express.json());

  app.use('/api/auth', require('../../src/routes/auth'));
  app.use('/api/friends', require('../../src/routes/friends'));
});

beforeEach(async () => {
  await db.clearDatabase();

  // Create two test users
  const res1 = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'user1',
      email: 'user1@example.com',
      password: 'password123'
    });

  token1 = res1.body.token;
  user1Id = res1.body._id;

  const res2 = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'user2',
      email: 'user2@example.com',
      password: 'password123'
    });

  token2 = res2.body.token;
  user2Id = res2.body._id;
});

afterAll(async () => await db.closeDatabase());

describe('Friends API Tests', () => {
  describe('POST /api/friends/request', () => {
    test('should send friend request', async () => {
      const res = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: user2Id });

      expect(res.statusCode).toBe(201);
      expect(res.body.message).toBe('Friend request sent');
    });

    test('should not add self as friend', async () => {
      const res = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: user1Id });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Cannot add yourself as friend');
    });

    test('should not send duplicate friend request', async () => {
      await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: user2Id });

      const res = await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: user2Id });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Friend request already exists');
    });
  });

  describe('PUT /api/friends/accept/:friendId', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: user2Id });
    });

    test('should accept friend request', async () => {
      const res = await request(app)
        .put(`/api/friends/accept/${user1Id}`)
        .set('Authorization', `Bearer ${token2}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toBe('Friend request accepted');
    });
  });

  describe('GET /api/friends', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: user2Id });

      await request(app)
        .put(`/api/friends/accept/${user1Id}`)
        .set('Authorization', `Bearer ${token2}`);
    });

    test('should get friends list', async () => {
      const res = await request(app)
        .get('/api/friends')
        .set('Authorization', `Bearer ${token1}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
      expect(res.body[0].friendId.username).toBe('user2');
    });
  });

  describe('DELETE /api/friends/:friendId', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/friends/request')
        .set('Authorization', `Bearer ${token1}`)
        .send({ friendId: user2Id });

      await request(app)
        .put(`/api/friends/accept/${user1Id}`)
        .set('Authorization', `Bearer ${token2}`);
    });

    test('should remove friend', async () => {
      const res = await request(app)
        .delete(`/api/friends/${user2Id}`)
        .set('Authorization', `Bearer ${token1}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toBe('Friend removed');

      const friendsRes = await request(app)
        .get('/api/friends')
        .set('Authorization', `Bearer ${token1}`);

      expect(friendsRes.body.length).toBe(0);
    });
  });
});
