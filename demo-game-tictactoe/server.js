/**
 * Tic Tac Toe Game Server
 *
 * This server:
 * 1. Registers with the multiplayer platform
 * 2. Handles game sessions
 * 3. Manages game logic
 * 4. Allows players to connect and play
 */

const WebSocket = require('ws');
const http = require('http');
const express = require('express');
const path = require('path');
const TicTacToeGame = require('./game-logic');
const { v4: uuidv4 } = require('uuid');

// Configuration
const GAME_PORT = 8080;
const PLATFORM_WS = 'ws://localhost:3000/ws/gameserver';

// Express app for serving the game client
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);

// WebSocket server for game clients
const gameWss = new WebSocket.Server({ server, path: '/play' });

// Platform connection
let platformWs = null;
let gameId = null;

// Active game sessions: sessionId -> { game, players: { wsConnection, userId, username } }
const sessions = new Map();

// Waiting players looking for a match
const waitingPlayers = [];

/**
 * Connect to the multiplayer platform
 */
function connectToPlatform() {
  console.log('Connecting to multiplayer platform...');

  platformWs = new WebSocket(PLATFORM_WS);

  platformWs.on('open', () => {
    console.log('Connected to platform');

    // Register this game server
    platformWs.send(JSON.stringify({
      type: 'register',
      name: 'Tic Tac Toe',
      description: 'Classic Tic Tac Toe game for 2 players. First to get 3 in a row wins!',
      serverUrl: `ws://localhost:${GAME_PORT}`,
      maxPlayers: 2,
      metadata: {
        version: '1.0.0',
        difficulty: 'easy',
        category: 'strategy'
      }
    }));

    // Start heartbeat
    setInterval(() => {
      if (platformWs.readyState === WebSocket.OPEN) {
        platformWs.send(JSON.stringify({ type: 'heartbeat' }));
      }
    }, 25000);
  });

  platformWs.on('message', (data) => {
    const message = JSON.parse(data);

    if (message.type === 'registered') {
      gameId = message.gameId;
      console.log(`Game registered with ID: ${gameId}`);
    } else if (message.type === 'heartbeat_ack') {
      console.log('Heartbeat acknowledged');
    }
  });

  platformWs.on('error', (error) => {
    console.error('Platform connection error:', error);
  });

  platformWs.on('close', () => {
    console.log('Disconnected from platform');
    // Reconnect after 5 seconds
    setTimeout(connectToPlatform, 5000);
  });
}

/**
 * Handle game client connections
 */
gameWss.on('connection', (ws, req) => {
  console.log('New game client connected');

  let playerInfo = null;
  let sessionId = null;

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);

      switch (message.type) {
        case 'join':
          handlePlayerJoin(ws, message);
          break;

        case 'move':
          handleMove(ws, message);
          break;

        case 'rematch':
          handleRematch(ws, message);
          break;

        case 'leave':
          handlePlayerLeave(ws);
          break;
      }
    } catch (error) {
      console.error('Message handling error:', error);
      ws.send(JSON.stringify({ type: 'error', message: error.message }));
    }
  });

  ws.on('close', () => {
    handlePlayerLeave(ws);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });

  function handlePlayerJoin(ws, message) {
    const { userId, username } = message;

    if (!userId || !username) {
      ws.send(JSON.stringify({ type: 'error', message: 'Missing userId or username' }));
      return;
    }

    playerInfo = { ws, userId, username };

    // Add to waiting players
    waitingPlayers.push(playerInfo);

    console.log(`Player ${username} joined. Waiting players: ${waitingPlayers.length}`);

    // Try to match players
    if (waitingPlayers.length >= 2) {
      const player1 = waitingPlayers.shift();
      const player2 = waitingPlayers.shift();

      startGame(player1, player2);
    } else {
      ws.send(JSON.stringify({
        type: 'waiting',
        message: 'Waiting for another player...'
      }));
    }
  }

  function handleMove(ws, message) {
    const { sessionId, position } = message;

    const session = sessions.get(sessionId);
    if (!session) {
      ws.send(JSON.stringify({ type: 'error', message: 'Session not found' }));
      return;
    }

    // Find which player made the move
    const playerId = session.player1.userId === playerInfo.userId
      ? session.player1.userId
      : session.player2.userId;

    const result = session.game.makeMove(playerId, position);

    if (!result.success) {
      ws.send(JSON.stringify({ type: 'error', message: result.error }));
      return;
    }

    // Broadcast move to both players
    const moveMessage = {
      type: 'move',
      board: result.board,
      currentPlayer: result.currentPlayer,
      position,
      symbol: session.game.getPlayerSymbol(playerId)
    };

    session.player1.ws.send(JSON.stringify(moveMessage));
    session.player2.ws.send(JSON.stringify(moveMessage));

    // Check if game is over
    if (result.gameOver) {
      handleGameOver(sessionId, result);
    }
  }

  function handleRematch(ws, message) {
    // For simplicity, just add them back to waiting
    if (playerInfo) {
      waitingPlayers.push(playerInfo);

      if (waitingPlayers.length >= 2) {
        const player1 = waitingPlayers.shift();
        const player2 = waitingPlayers.shift();
        startGame(player1, player2);
      } else {
        ws.send(JSON.stringify({
          type: 'waiting',
          message: 'Waiting for another player...'
        }));
      }
    }
  }

  function handlePlayerLeave(ws) {
    // Remove from waiting players
    const index = waitingPlayers.findIndex(p => p.ws === ws);
    if (index !== -1) {
      waitingPlayers.splice(index, 1);
    }

    // Find and end any active sessions
    for (const [sid, session] of sessions.entries()) {
      if (session.player1.ws === ws || session.player2.ws === ws) {
        const otherPlayer = session.player1.ws === ws ? session.player2 : session.player1;

        otherPlayer.ws.send(JSON.stringify({
          type: 'opponent_left',
          message: 'Your opponent has left the game'
        }));

        sessions.delete(sid);
        console.log(`Session ${sid} ended due to player disconnect`);
      }
    }
  }
});

/**
 * Start a new game session
 */
function startGame(player1, player2) {
  const sessionId = uuidv4();
  const game = new TicTacToeGame(player1.userId, player2.userId);

  const session = {
    game,
    player1,
    player2,
    startedAt: Date.now()
  };

  sessions.set(sessionId, session);

  console.log(`Starting game: ${player1.username} vs ${player2.username}`);

  // Notify platform
  if (platformWs && platformWs.readyState === WebSocket.OPEN) {
    platformWs.send(JSON.stringify({
      type: 'open_game',
      sessionId,
      players: [player1.userId, player2.userId],
      settings: {
        gameType: 'tic-tac-toe',
        ranked: false
      }
    }));

    // Update player count
    platformWs.send(JSON.stringify({
      type: 'update',
      currentPlayers: sessions.size * 2
    }));
  }

  // Notify both players
  player1.ws.send(JSON.stringify({
    type: 'game_start',
    sessionId,
    symbol: 'X',
    opponent: player2.username,
    currentPlayer: player1.userId
  }));

  player2.ws.send(JSON.stringify({
    type: 'game_start',
    sessionId,
    symbol: 'O',
    opponent: player1.username,
    currentPlayer: player1.userId
  }));
}

/**
 * Handle game over
 */
function handleGameOver(sessionId, result) {
  const session = sessions.get(sessionId);
  if (!session) return;

  const gameOverMessage = {
    type: 'game_over',
    board: result.board,
    winner: result.winner,
    draw: result.draw || false,
    winningLine: result.winningLine
  };

  session.player1.ws.send(JSON.stringify(gameOverMessage));
  session.player2.ws.send(JSON.stringify(gameOverMessage));

  // Save stats to platform
  if (platformWs && platformWs.readyState === WebSocket.OPEN) {
    if (result.winner) {
      const loser = result.winner === session.player1.userId
        ? session.player2.userId
        : session.player1.userId;

      // Winner stats
      platformWs.send(JSON.stringify({
        type: 'save_stats',
        userId: result.winner,
        gamesPlayed: 1,
        wins: 1,
        losses: 0,
        score: 100
      }));

      // Loser stats
      platformWs.send(JSON.stringify({
        type: 'save_stats',
        userId: loser,
        gamesPlayed: 1,
        wins: 0,
        losses: 1,
        score: 0
      }));
    } else {
      // Draw - both players get half points
      platformWs.send(JSON.stringify({
        type: 'save_stats',
        userId: session.player1.userId,
        gamesPlayed: 1,
        wins: 0,
        losses: 0,
        score: 50
      }));

      platformWs.send(JSON.stringify({
        type: 'save_stats',
        userId: session.player2.userId,
        gamesPlayed: 1,
        wins: 0,
        losses: 0,
        score: 50
      }));
    }

    // Close game session on platform
    platformWs.send(JSON.stringify({
      type: 'close_game',
      sessionId,
      reason: 'completed'
    }));

    // Update player count
    platformWs.send(JSON.stringify({
      type: 'update',
      currentPlayers: (sessions.size - 1) * 2
    }));
  }

  // Remove session after 30 seconds
  setTimeout(() => {
    sessions.delete(sessionId);
  }, 30000);

  console.log(`Game over: Session ${sessionId}`);
}

// Start server
server.listen(GAME_PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎮 Tic Tac Toe Game Server                             ║
║                                                           ║
║   Game running on port ${GAME_PORT}                             ║
║   Play at: http://localhost:${GAME_PORT}                      ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);

  // Connect to platform
  connectToPlatform();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Shutting down...');
  if (platformWs) {
    platformWs.close();
  }
  server.close(() => {
    process.exit(0);
  });
});
