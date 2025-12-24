# Examples

This directory contains example implementations for integrating with the Multiplayer Games Platform.

## Installation

```bash
cd examples
npm install
```

## Client Example

The `client-example.js` file shows how to:
- Register and login users
- Connect to the platform via WebSocket
- Send and receive chat messages
- Send and receive game invites
- Track friend status changes
- Get available games and stats

### Usage

```javascript
const GameClient = require('./client-example');

const client = new GameClient();

// Register
await client.register('username', 'email@example.com', 'password');

// Or login
await client.login('email@example.com', 'password');

// Connect WebSocket
await client.connectWebSocket();

// Get games
await client.getGames();

// Send chat
client.sendChatMessage('friend_id', 'Hello!');

// Update status
client.updateStatus('in-game');
```

## Game Server Example

The `gameserver-example.js` file shows how to:
- Register a game server with the platform
- Send heartbeats to stay connected
- Open and close game sessions
- Save player statistics
- Update game information

### Usage

```javascript
const GameServer = require('./gameserver-example');

const server = new GameServer(
  'My Game',
  'Game description',
  'ws://localhost:8080',
  4 // max players
);

// Connect
await server.connect();

// Open session
server.openGameSession(
  'session-id',
  ['player1_id', 'player2_id'],
  { timeLimit: 600 }
);

// Save stats
server.savePlayerStats('player1_id', {
  gamesPlayed: 1,
  wins: 1,
  score: 100
});

// Close session
server.closeGameSession('session-id', 'completed');
```

## Running the Examples

Make sure the main platform server is running first:

```bash
# In the root directory
npm start
```

Then run the examples:

```bash
# Run client example
npm run client

# Run game server example
npm run server
```

## Notes

- Replace placeholder IDs (user_id, friend_id, etc.) with actual values from your database
- Make sure MongoDB is running
- The platform server must be running on `http://localhost:3000`
- These are simplified examples for demonstration purposes
