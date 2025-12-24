const Game = require('../models/Game');
const GameStats = require('../models/GameStats');
const { v4: uuidv4 } = require('uuid');

// Store active game server connections
const gameServers = new Map();

// Heartbeat interval (30 seconds)
const HEARTBEAT_INTERVAL = 30000;
// Consider server dead after (60 seconds)
const HEARTBEAT_TIMEOUT = 60000;

const setupGameServerWebSocket = (wss) => {
  wss.on('connection', (ws, req) => {
    console.log('Game Server WebSocket connection attempt');

    ws.isAlive = true;
    ws.gameId = null;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message);

        // Handle game server registration
        if (data.type === 'register') {
          const { name, description, serverUrl, maxPlayers, metadata } = data;

          if (!name || !description || !serverUrl) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Missing required fields: name, description, serverUrl'
            }));
            return;
          }

          // Generate unique game ID
          const gameId = uuidv4();
          ws.gameId = gameId;

          // Register game in database
          const game = await Game.create({
            gameId,
            name,
            description,
            serverUrl,
            maxPlayers: maxPlayers || 4,
            status: 'online',
            lastHeartbeat: Date.now(),
            metadata: metadata || {}
          });

          gameServers.set(gameId, { ws, lastHeartbeat: Date.now() });

          ws.send(JSON.stringify({
            type: 'registered',
            gameId,
            game
          }));

          console.log(`Game server registered: ${name} (${gameId})`);
        }

        // Handle heartbeat
        else if (data.type === 'heartbeat') {
          if (!ws.gameId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not registered'
            }));
            return;
          }

          // Update heartbeat
          const serverInfo = gameServers.get(ws.gameId);
          if (serverInfo) {
            serverInfo.lastHeartbeat = Date.now();
          }

          await Game.findOneAndUpdate(
            { gameId: ws.gameId },
            { lastHeartbeat: Date.now() }
          );

          ws.send(JSON.stringify({
            type: 'heartbeat_ack'
          }));
        }

        // Handle update game info
        else if (data.type === 'update') {
          if (!ws.gameId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not registered'
            }));
            return;
          }

          const { currentPlayers, status, metadata } = data;

          const updateData = {};
          if (currentPlayers !== undefined) updateData.currentPlayers = currentPlayers;
          if (status) updateData.status = status;
          if (metadata) updateData.metadata = metadata;

          const game = await Game.findOneAndUpdate(
            { gameId: ws.gameId },
            updateData,
            { new: true }
          );

          ws.send(JSON.stringify({
            type: 'updated',
            game
          }));
        }

        // Handle save game stats
        else if (data.type === 'save_stats') {
          if (!ws.gameId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not registered'
            }));
            return;
          }

          const { userId, stats, gamesPlayed, wins, losses, score } = data;

          if (!userId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Missing userId'
            }));
            return;
          }

          // Update or create game stats
          let gameStats = await GameStats.findOne({
            userId,
            gameId: ws.gameId
          });

          if (gameStats) {
            // Update existing stats
            if (stats) {
              for (const [key, value] of Object.entries(stats)) {
                gameStats.stats.set(key, value);
              }
            }
            if (gamesPlayed !== undefined) gameStats.gamesPlayed += gamesPlayed;
            if (wins !== undefined) gameStats.wins += wins;
            if (losses !== undefined) gameStats.losses += losses;
            if (score !== undefined) gameStats.score += score;
            gameStats.lastPlayed = Date.now();

            await gameStats.save();
          } else {
            // Create new stats
            gameStats = await GameStats.create({
              userId,
              gameId: ws.gameId,
              stats: stats || {},
              gamesPlayed: gamesPlayed || 0,
              wins: wins || 0,
              losses: losses || 0,
              score: score || 0
            });
          }

          ws.send(JSON.stringify({
            type: 'stats_saved',
            stats: gameStats
          }));
        }

        // Handle open game session
        else if (data.type === 'open_game') {
          if (!ws.gameId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not registered'
            }));
            return;
          }

          const { sessionId, players, settings } = data;

          ws.send(JSON.stringify({
            type: 'game_opened',
            sessionId,
            players,
            settings,
            gameId: ws.gameId
          }));

          console.log(`Game session opened: ${sessionId} for game ${ws.gameId}`);
        }

        // Handle close game session
        else if (data.type === 'close_game') {
          if (!ws.gameId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not registered'
            }));
            return;
          }

          const { sessionId, reason } = data;

          ws.send(JSON.stringify({
            type: 'game_closed',
            sessionId,
            reason,
            gameId: ws.gameId
          }));

          console.log(`Game session closed: ${sessionId} for game ${ws.gameId}`);
        }

      } catch (error) {
        console.error('Game server WebSocket error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: error.message
        }));
      }
    });

    ws.on('close', async () => {
      if (ws.gameId) {
        console.log(`Game server disconnected: ${ws.gameId}`);

        // Remove from active servers
        gameServers.delete(ws.gameId);

        // Mark as offline in database
        await Game.findOneAndUpdate(
          { gameId: ws.gameId },
          { status: 'offline' }
        );
      }
    });

    ws.on('error', (error) => {
      console.error('Game server WebSocket error:', error);
    });
  });

  // Heartbeat check interval
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (!ws.isAlive) {
        if (ws.gameId) {
          console.log(`Game server timeout: ${ws.gameId}`);
          gameServers.delete(ws.gameId);
          Game.findOneAndUpdate(
            { gameId: ws.gameId },
            { status: 'offline' }
          ).catch(console.error);
        }
        return ws.terminate();
      }

      ws.isAlive = false;
      ws.ping();
    });
  }, HEARTBEAT_INTERVAL);

  // Cleanup dead servers periodically
  const cleanupInterval = setInterval(async () => {
    const now = Date.now();

    for (const [gameId, serverInfo] of gameServers.entries()) {
      if (now - serverInfo.lastHeartbeat > HEARTBEAT_TIMEOUT) {
        console.log(`Removing dead game server: ${gameId}`);
        gameServers.delete(gameId);

        await Game.findOneAndUpdate(
          { gameId },
          { status: 'offline' }
        );
      }
    }
  }, HEARTBEAT_TIMEOUT);

  // Cleanup on server shutdown
  process.on('SIGTERM', () => {
    clearInterval(heartbeatInterval);
    clearInterval(cleanupInterval);
  });
};

module.exports = { setupGameServerWebSocket, gameServers };
