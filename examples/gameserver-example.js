/**
 * Example Game Server Implementation
 *
 * This shows how a game server can register with the platform,
 * maintain heartbeat, and report game statistics.
 */

const WebSocket = require('ws');

const WS_URL = 'ws://localhost:3000/ws/gameserver';

class GameServer {
  constructor(name, description, serverUrl, maxPlayers = 4) {
    this.name = name;
    this.description = description;
    this.serverUrl = serverUrl;
    this.maxPlayers = maxPlayers;
    this.ws = null;
    this.gameId = null;
    this.heartbeatInterval = null;
    this.activeSessions = new Map();
  }

  /**
   * Connect to the platform and register
   */
  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(WS_URL);

      this.ws.on('open', () => {
        console.log('Connected to platform');

        // Register the game server
        this.ws.send(JSON.stringify({
          type: 'register',
          name: this.name,
          description: this.description,
          serverUrl: this.serverUrl,
          maxPlayers: this.maxPlayers,
          metadata: {
            version: '1.0.0',
            features: ['ranked', 'casual'],
            engine: 'custom'
          }
        }));
      });

      this.ws.on('message', (data) => {
        const message = JSON.parse(data);
        console.log('Received:', message);

        switch (message.type) {
          case 'registered':
            this.gameId = message.gameId;
            console.log(`Game registered with ID: ${this.gameId}`);
            this.startHeartbeat();
            resolve(message);
            break;

          case 'heartbeat_ack':
            console.log('Heartbeat acknowledged');
            break;

          case 'updated':
            console.log('Game info updated');
            break;

          case 'stats_saved':
            console.log('Stats saved for user:', message.stats.userId);
            break;

          case 'game_opened':
            console.log('Game session opened:', message.sessionId);
            break;

          case 'game_closed':
            console.log('Game session closed:', message.sessionId);
            break;

          case 'error':
            console.error('Platform error:', message.message);
            break;
        }
      });

      this.ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        reject(error);
      });

      this.ws.on('close', () => {
        console.log('Disconnected from platform');
        this.stopHeartbeat();
      });
    });
  }

  /**
   * Start sending heartbeats every 30 seconds
   */
  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({
          type: 'heartbeat'
        }));
      }
    }, 30000); // 30 seconds
  }

  /**
   * Stop heartbeat
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Update game information (current players, status, etc.)
   */
  updateGameInfo(currentPlayers, status = 'online', metadata = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.ws.send(JSON.stringify({
      type: 'update',
      currentPlayers,
      status,
      metadata: {
        ...metadata,
        activeSessions: this.activeSessions.size
      }
    }));
  }

  /**
   * Open a new game session
   */
  openGameSession(sessionId, players, settings) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.activeSessions.set(sessionId, {
      players,
      settings,
      startedAt: Date.now()
    });

    this.ws.send(JSON.stringify({
      type: 'open_game',
      sessionId,
      players,
      settings
    }));

    // Update player count
    this.updateGameInfo(this.getTotalPlayers());
  }

  /**
   * Close a game session
   */
  closeGameSession(sessionId, reason = 'completed') {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.activeSessions.delete(sessionId);

    this.ws.send(JSON.stringify({
      type: 'close_game',
      sessionId,
      reason
    }));

    // Update player count
    this.updateGameInfo(this.getTotalPlayers());
  }

  /**
   * Save game statistics for a player
   */
  savePlayerStats(userId, stats) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }

    this.ws.send(JSON.stringify({
      type: 'save_stats',
      userId,
      stats: stats.custom || {},
      gamesPlayed: stats.gamesPlayed || 0,
      wins: stats.wins || 0,
      losses: stats.losses || 0,
      score: stats.score || 0
    }));
  }

  /**
   * Get total number of players across all sessions
   */
  getTotalPlayers() {
    let total = 0;
    for (const session of this.activeSessions.values()) {
      total += session.players.length;
    }
    return total;
  }

  /**
   * Disconnect from platform
   */
  disconnect() {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
    }
  }
}

// Example usage
async function main() {
  const gameServer = new GameServer(
    'Chess Master',
    'Real-time online chess game with AI and multiplayer support',
    'ws://localhost:8080',
    2
  );

  try {
    // Connect and register
    await gameServer.connect();

    console.log('Game server is running...');

    // Simulate opening a game session after 5 seconds
    setTimeout(() => {
      const sessionId = 'session-' + Date.now();
      gameServer.openGameSession(
        sessionId,
        ['user1_id', 'user2_id'],
        {
          timeLimit: 600,
          difficulty: 'medium',
          ranked: true
        }
      );

      // Simulate closing the session after 30 seconds
      setTimeout(() => {
        gameServer.closeGameSession(sessionId, 'completed');

        // Save stats for both players
        gameServer.savePlayerStats('user1_id', {
          gamesPlayed: 1,
          wins: 1,
          losses: 0,
          score: 100,
          custom: {
            accuracy: 95,
            avgMoveTime: 25
          }
        });

        gameServer.savePlayerStats('user2_id', {
          gamesPlayed: 1,
          wins: 0,
          losses: 1,
          score: 50,
          custom: {
            accuracy: 87,
            avgMoveTime: 30
          }
        });
      }, 30000);
    }, 5000);

  } catch (error) {
    console.error('Error:', error);
  }
}

// Uncomment to run the example
// main();

module.exports = GameServer;
