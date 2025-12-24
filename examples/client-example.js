/**
 * Example Client Implementation
 *
 * This shows how a game client can connect to the platform,
 * authenticate, and use real-time features like chat and invites.
 */

const WebSocket = require('ws');
const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';
const WS_URL = 'ws://localhost:3000/ws/client';

class GameClient {
  constructor() {
    this.ws = null;
    this.token = null;
    this.user = null;
  }

  /**
   * Register a new user
   */
  async register(username, email, password) {
    try {
      const response = await axios.post(`${API_BASE}/auth/register`, {
        username,
        email,
        password
      });

      this.token = response.data.token;
      this.user = response.data;
      console.log('Registered successfully:', this.user);

      return response.data;
    } catch (error) {
      console.error('Registration failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Login existing user
   */
  async login(email, password) {
    try {
      const response = await axios.post(`${API_BASE}/auth/login`, {
        email,
        password
      });

      this.token = response.data.token;
      this.user = response.data;
      console.log('Logged in successfully:', this.user);

      return response.data;
    } catch (error) {
      console.error('Login failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Connect to WebSocket server
   */
  connectWebSocket() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(WS_URL);

      this.ws.on('open', () => {
        console.log('WebSocket connected');

        // Authenticate
        this.ws.send(JSON.stringify({
          type: 'auth',
          token: this.token
        }));
      });

      this.ws.on('message', (data) => {
        const message = JSON.parse(data);
        console.log('Received:', message);

        switch (message.type) {
          case 'auth_success':
            console.log('WebSocket authenticated');
            resolve();
            break;

          case 'chat_message':
            console.log(`New message from ${message.message.senderId.username}: ${message.message.content}`);
            break;

          case 'game_invite':
            console.log(`Game invite from ${message.invite.senderId.username}`);
            console.log(`Game: ${message.invite.gameId}, Session: ${message.invite.sessionId}`);
            break;

          case 'friend_status_change':
            console.log(`Friend ${message.friend.username} is now ${message.friend.status}`);
            break;

          case 'error':
            console.error('WebSocket error:', message.message);
            break;
        }
      });

      this.ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        reject(error);
      });

      this.ws.on('close', () => {
        console.log('WebSocket disconnected');
      });
    });
  }

  /**
   * Get all available games
   */
  async getGames() {
    try {
      const response = await axios.get(`${API_BASE}/games`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      console.log('Available games:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get games:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get user's game stats
   */
  async getMyStats() {
    try {
      const response = await axios.get(`${API_BASE}/games/stats/my-stats`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      console.log('My stats:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get stats:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Send friend request
   */
  async addFriend(friendId) {
    try {
      const response = await axios.post(`${API_BASE}/friends/request`,
        { friendId },
        { headers: { Authorization: `Bearer ${this.token}` } }
      );

      console.log('Friend request sent');
      return response.data;
    } catch (error) {
      console.error('Failed to send friend request:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get friends list
   */
  async getFriends() {
    try {
      const response = await axios.get(`${API_BASE}/friends`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      console.log('Friends:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to get friends:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Send chat message via WebSocket
   */
  sendChatMessage(receiverId, content) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.ws.send(JSON.stringify({
      type: 'chat_message',
      receiverId,
      content
    }));
  }

  /**
   * Send game invite via WebSocket
   */
  sendGameInvite(receiverId, gameId, sessionId, message) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.ws.send(JSON.stringify({
      type: 'game_invite',
      receiverId,
      gameId,
      sessionId,
      message
    }));
  }

  /**
   * Update status
   */
  updateStatus(status) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.ws.send(JSON.stringify({
      type: 'status_update',
      status
    }));
  }

  /**
   * Get online friends
   */
  getOnlineFriends() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.ws.send(JSON.stringify({
      type: 'get_online_friends'
    }));
  }

  /**
   * Disconnect
   */
  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

// Example usage
async function main() {
  const client = new GameClient();

  try {
    // Login or register
    await client.login('player1@example.com', 'password123');
    // OR: await client.register('player1', 'player1@example.com', 'password123');

    // Connect WebSocket
    await client.connectWebSocket();

    // Get available games
    await client.getGames();

    // Get my stats
    await client.getMyStats();

    // Get friends
    await client.getFriends();

    // Get online friends
    client.getOnlineFriends();

    // Update status
    client.updateStatus('in-game');

    // Send chat message (replace with actual friend ID)
    // client.sendChatMessage('friend_user_id', 'Hello!');

    // Send game invite (replace with actual IDs)
    // client.sendGameInvite('friend_user_id', 'game_uuid', 'session_uuid', 'Join my game!');

  } catch (error) {
    console.error('Error:', error);
  }
}

// Uncomment to run the example
// main();

module.exports = GameClient;
