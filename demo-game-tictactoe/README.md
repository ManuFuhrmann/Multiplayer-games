# Tic Tac Toe Demo Game

A fully functional multiplayer Tic Tac Toe game that integrates with the Multiplayer Games Platform.

## Features

- Real-time multiplayer gameplay
- Automatic matchmaking
- Beautiful, responsive UI
- Game statistics tracking
- Win/Loss/Draw detection
- Rematch functionality

## How It Works

1. **Game Server**: Connects to the multiplayer platform and registers as a game
2. **Matchmaking**: Automatically matches players when they join
3. **Game Logic**: Enforces Tic Tac Toe rules and detects winners
4. **Statistics**: Reports game results to the platform for stats tracking

## Installation

```bash
cd demo-game-tictactoe
npm install
```

## Running the Game

**Important**: Make sure the main multiplayer platform server is running first!

```bash
# In the root directory, start the platform
cd ..
npm start

# In another terminal, start the game server
cd demo-game-tictactoe
npm start
```

The game will be available at: `http://localhost:8080`

## How to Play

1. **Start the Platform Server**: The game server needs the platform to be running
2. **Start the Game Server**: Run `npm start` in the demo-game-tictactoe directory
3. **Open Two Browser Windows**: To play against yourself for testing
4. **Enter Player Details**:
   - User ID: Use your user ID from the platform (or any unique ID for testing)
   - Username: Enter your display name
5. **Click Join Game**: You'll be matched with another player
6. **Play**: Click cells to make your moves
7. **Rematch**: After the game ends, click "Play Again" to find a new match

## Testing with Two Players

To test the game locally:

1. Open `http://localhost:8080` in one browser window
2. Open `http://localhost:8080` in another browser window (or incognito mode)
3. Enter different user IDs in each window
4. Join the game in both windows
5. You'll be matched together and can play!

## Game Rules

- Players take turns placing X or O on a 3x3 grid
- First player to get 3 in a row (horizontal, vertical, or diagonal) wins
- If all 9 squares are filled with no winner, the game is a draw

## Integration with Platform

The game server:

- Registers with the platform on startup
- Sends heartbeats every 25 seconds
- Reports game sessions (open/close)
- Saves player statistics (wins/losses/score)
- Updates current player count
- Automatically reconnects if disconnected

## Architecture

```
demo-game-tictactoe/
├── server.js              # Game server (WebSocket + Express)
├── game-logic.js          # Tic Tac Toe game rules
├── public/
│   ├── index.html         # Game UI
│   ├── style.css          # Styles
│   └── game.js            # Client-side game logic
├── package.json
└── README.md
```

## WebSocket Protocol

### Client -> Server

**Join Game**:
```json
{
  "type": "join",
  "userId": "user123",
  "username": "Player1"
}
```

**Make Move**:
```json
{
  "type": "move",
  "sessionId": "session-uuid",
  "position": 0
}
```

**Request Rematch**:
```json
{
  "type": "rematch"
}
```

### Server -> Client

**Waiting**:
```json
{
  "type": "waiting",
  "message": "Waiting for another player..."
}
```

**Game Start**:
```json
{
  "type": "game_start",
  "sessionId": "session-uuid",
  "symbol": "X",
  "opponent": "Player2",
  "currentPlayer": "user123"
}
```

**Move**:
```json
{
  "type": "move",
  "board": ["X", null, null, ...],
  "currentPlayer": "user456",
  "position": 0,
  "symbol": "X"
}
```

**Game Over**:
```json
{
  "type": "game_over",
  "board": ["X", "O", "X", ...],
  "winner": "user123",
  "draw": false,
  "winningLine": [0, 1, 2]
}
```

## Customization

You can easily customize this game:

- **Styling**: Edit `public/style.css`
- **Game Rules**: Modify `game-logic.js`
- **UI/UX**: Update `public/index.html` and `public/game.js`
- **Server Logic**: Customize `server.js`

## Troubleshooting

**Game server won't start**:
- Make sure the platform server is running on port 3000
- Check that port 8080 is available

**Can't connect to game**:
- Verify the game server is running
- Check browser console for errors
- Make sure WebSocket connections are not blocked

**Players not matching**:
- Make sure both players have joined
- Check the server console for errors
- Verify the platform connection is active

## Creating Your Own Game

Use this as a template to create your own multiplayer game:

1. Copy the demo-game-tictactoe directory
2. Modify `game-logic.js` with your game rules
3. Update the UI in the `public/` directory
4. Adjust server logic in `server.js`
5. Update game registration details (name, description)
6. Test and deploy!

## License

ISC
