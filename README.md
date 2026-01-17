# Multiplayer Games Platform

A comprehensive multiplayer gaming platform with user authentication, game server management, friends system, and real-time features including chat and game invites.

## Features

- **User Authentication**: Register, login, JWT-based authentication
- **Game Server Management**: WebSocket-based game server registration with auto-removal on disconnect
- **Game Stats Tracking**: Track user performance across different games
- **Friends System**: Add friends, accept/decline requests, view friend lists
- **Live Status**: Real-time online/offline/away/in-game status tracking
- **Real-time Chat**: WebSocket-based chat between friends
- **Game Invites**: Send and receive game invitations with expiration
- **Auto-cleanup**: Automatic removal of inactive game servers

## Tech Stack

- **Backend**: Node.js, Express.js
- **WebSocket**: ws library for real-time communication
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Password Security**: bcryptjs
- **Testing**: Jest, Supertest, MongoDB Memory Server

## Quick Start with Demo Game

Want to see the platform in action? Try the included Tic Tac Toe demo game!

```bash
# Start the platform server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI
npm start

# In another terminal, start the demo game
cd demo-game-tictactoe
npm install
npm start

# Open http://localhost:8080 in two browser windows and play!
```

See [demo-game-tictactoe/README.md](demo-game-tictactoe/README.md) for detailed instructions.

## 🌐 Web Frontend

A modern web interface for user authentication and dashboard is included in the `frontend/` directory.

**Features:**
- Clean login and registration pages
- Protected user dashboard
- Secure JWT authentication
- Responsive design

**Quick Start:**
```bash
# Start the platform server first
npm start

# Serve the frontend (in another terminal)
cd frontend
python3 -m http.server 8000

# Open http://localhost:8000 in your browser
```

See [frontend/README.md](frontend/README.md) for detailed documentation.

## 🐳 Docker Quick Start (Recommended)

The easiest way to run the platform is using Docker Compose!

### Prerequisites
- Docker
- Docker Compose

### Start the Platform

```bash
# Start the platform with MongoDB
docker-compose up -d

# View logs
docker-compose logs -f platform

# The platform will be available at http://localhost:3000
```

### Start the Tic Tac Toe Demo Game

```bash
# In another terminal
docker-compose -f docker-compose.tictactoe.yml up -d

# View logs
docker-compose -f docker-compose.tictactoe.yml logs -f

# Play at http://localhost:8080
```

### Start Everything at Once

```bash
# Start platform and game together
docker-compose up -d && docker-compose -f docker-compose.tictactoe.yml up -d

# Stop everything
docker-compose down && docker-compose -f docker-compose.tictactoe.yml down
```

### Useful Docker Commands

```bash
# Stop services
docker-compose down
docker-compose -f docker-compose.tictactoe.yml down

# Rebuild after code changes
docker-compose up -d --build
docker-compose -f docker-compose.tictactoe.yml up -d --build

# View logs
docker-compose logs -f
docker-compose -f docker-compose.tictactoe.yml logs -f tictactoe

# Clean up volumes (removes database data)
docker-compose down -v
```

### Environment Variables for Docker

You can set environment variables in a `.env` file in the root directory:

```env
JWT_SECRET=your-super-secret-key-change-this
```

If not set, defaults will be used (not recommended for production).

## Installation (Manual Setup)

1. Clone the repository:
```bash
git clone <repository-url>
cd Multiplayer-games
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

4. Configure your environment variables in `.env`:
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/multiplayer-games
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

5. Make sure MongoDB is running:
```bash
# For local MongoDB
mongod
```

6. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "player1",
  "email": "player1@example.com",
  "password": "password123"
}

Response:
{
  "_id": "user_id",
  "username": "player1",
  "email": "player1@example.com",
  "status": "offline",
  "token": "jwt_token"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "player1@example.com",
  "password": "password123"
}

Response:
{
  "_id": "user_id",
  "username": "player1",
  "email": "player1@example.com",
  "status": "online",
  "token": "jwt_token"
}
```

#### Logout
```http
POST /api/auth/logout
Authorization: Bearer {token}

Response:
{
  "message": "Logged out successfully"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer {token}

Response:
{
  "_id": "user_id",
  "username": "player1",
  "email": "player1@example.com",
  "status": "online",
  "lastSeen": "2024-01-01T00:00:00.000Z"
}
```

### Game Endpoints

#### Get All Available Games
```http
GET /api/games
Authorization: Bearer {token}

Response:
[
  {
    "gameId": "uuid",
    "name": "Chess Master",
    "description": "Online chess game",
    "serverUrl": "ws://gameserver:8080",
    "maxPlayers": 2,
    "currentPlayers": 0,
    "status": "online",
    "lastHeartbeat": "2024-01-01T00:00:00.000Z"
  }
]
```

#### Get Game by ID
```http
GET /api/games/:gameId
Authorization: Bearer {token}
```

#### Get User's Stats for All Games
```http
GET /api/games/stats/my-stats
Authorization: Bearer {token}

Response:
[
  {
    "userId": "user_id",
    "gameId": "game_uuid",
    "gamesPlayed": 10,
    "wins": 7,
    "losses": 3,
    "score": 1500,
    "stats": {
      "custom_stat": "value"
    }
  }
]
```

#### Get User's Stats for Specific Game
```http
GET /api/games/:gameId/stats
Authorization: Bearer {token}
```

### Friends Endpoints

#### Send Friend Request
```http
POST /api/friends/request
Authorization: Bearer {token}
Content-Type: application/json

{
  "friendId": "user_id"
}

Response:
{
  "message": "Friend request sent",
  "friendship": {...}
}
```

#### Accept Friend Request
```http
PUT /api/friends/accept/:friendId
Authorization: Bearer {token}

Response:
{
  "message": "Friend request accepted"
}
```

#### Remove Friend
```http
DELETE /api/friends/:friendId
Authorization: Bearer {token}

Response:
{
  "message": "Friend removed"
}
```

#### Get Friends List
```http
GET /api/friends
Authorization: Bearer {token}

Response:
[
  {
    "userId": "user_id",
    "friendId": {
      "_id": "friend_id",
      "username": "friend1",
      "status": "online",
      "lastSeen": "2024-01-01T00:00:00.000Z"
    },
    "status": "accepted",
    "acceptedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### Get Pending Friend Requests
```http
GET /api/friends/requests
Authorization: Bearer {token}
```

### Messages Endpoints

#### Send Message
```http
POST /api/messages
Authorization: Bearer {token}
Content-Type: application/json

{
  "receiverId": "user_id",
  "content": "Hello!"
}

Response:
{
  "senderId": {...},
  "receiverId": {...},
  "content": "Hello!",
  "read": false,
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

#### Get Message History
```http
GET /api/messages/:friendId?limit=50&skip=0
Authorization: Bearer {token}
```

#### Mark Messages as Read
```http
PUT /api/messages/read/:friendId
Authorization: Bearer {token}
```

#### Get Unread Message Count
```http
GET /api/messages/unread/count
Authorization: Bearer {token}

Response:
{
  "count": 5
}
```

### Game Invites Endpoints

#### Send Game Invite
```http
POST /api/invites
Authorization: Bearer {token}
Content-Type: application/json

{
  "receiverId": "user_id",
  "gameId": "game_uuid",
  "sessionId": "session_uuid",
  "message": "Join my game!"
}

Response:
{
  "senderId": {...},
  "receiverId": {...},
  "gameId": "game_uuid",
  "sessionId": "session_uuid",
  "status": "pending",
  "expiresAt": "2024-01-01T00:10:00.000Z"
}
```

#### Get Pending Invites
```http
GET /api/invites
Authorization: Bearer {token}
```

#### Accept Game Invite
```http
PUT /api/invites/:inviteId/accept
Authorization: Bearer {token}
```

#### Decline Game Invite
```http
PUT /api/invites/:inviteId/decline
Authorization: Bearer {token}
```

## WebSocket Documentation

### Client WebSocket

**Endpoint**: `ws://localhost:3000/ws/client`

#### Authentication
First message must authenticate:
```json
{
  "type": "auth",
  "token": "jwt_token"
}

Response:
{
  "type": "auth_success",
  "user": {
    "_id": "user_id",
    "username": "player1",
    "email": "player1@example.com",
    "status": "online"
  }
}
```

#### Send Chat Message
```json
{
  "type": "chat_message",
  "receiverId": "user_id",
  "content": "Hello!"
}

Response (to sender):
{
  "type": "chat_message_sent",
  "message": {...}
}

Response (to receiver):
{
  "type": "chat_message",
  "message": {...}
}
```

#### Send Game Invite
```json
{
  "type": "game_invite",
  "receiverId": "user_id",
  "gameId": "game_uuid",
  "sessionId": "session_uuid",
  "message": "Join me!"
}
```

#### Update Status
```json
{
  "type": "status_update",
  "status": "away"
}

Valid statuses: "online", "away", "in-game"
```

#### Get Online Friends
```json
{
  "type": "get_online_friends"
}

Response:
{
  "type": "online_friends",
  "friends": [
    {
      "_id": "friend_id",
      "username": "friend1",
      "status": "online",
      "isOnline": true
    }
  ]
}
```

#### Events You Receive

**Friend Status Change**:
```json
{
  "type": "friend_status_change",
  "friend": {
    "_id": "friend_id",
    "username": "friend1",
    "status": "online"
  }
}
```

**Game Invite Received**:
```json
{
  "type": "game_invite",
  "invite": {...}
}
```

### Game Server WebSocket

**Endpoint**: `ws://localhost:3000/ws/gameserver`

#### Register Game Server
```json
{
  "type": "register",
  "name": "Chess Master",
  "description": "Online chess game with AI",
  "serverUrl": "ws://gameserver:8080",
  "maxPlayers": 2,
  "metadata": {
    "version": "1.0",
    "features": ["ranked", "casual"]
  }
}

Response:
{
  "type": "registered",
  "gameId": "uuid",
  "game": {...}
}
```

#### Send Heartbeat
```json
{
  "type": "heartbeat"
}

Response:
{
  "type": "heartbeat_ack"
}
```

**Note**: Heartbeats should be sent every 30 seconds. Servers that don't send heartbeats for 60 seconds will be automatically removed.

#### Update Game Info
```json
{
  "type": "update",
  "currentPlayers": 2,
  "status": "online",
  "metadata": {
    "activeGames": 5
  }
}

Response:
{
  "type": "updated",
  "game": {...}
}
```

#### Save Game Stats
```json
{
  "type": "save_stats",
  "userId": "user_id",
  "stats": {
    "accuracy": 95,
    "avgMoveTime": 30
  },
  "gamesPlayed": 1,
  "wins": 1,
  "losses": 0,
  "score": 100
}

Response:
{
  "type": "stats_saved",
  "stats": {...}
}
```

#### Open Game Session
```json
{
  "type": "open_game",
  "sessionId": "session_uuid",
  "players": ["user1", "user2"],
  "settings": {
    "timeLimit": 600,
    "difficulty": "hard"
  }
}

Response:
{
  "type": "game_opened",
  "sessionId": "session_uuid",
  "gameId": "game_uuid"
}
```

#### Close Game Session
```json
{
  "type": "close_game",
  "sessionId": "session_uuid",
  "reason": "completed"
}

Response:
{
  "type": "game_closed",
  "sessionId": "session_uuid",
  "gameId": "game_uuid"
}
```

## Database Models

### User
- username (String, unique, required)
- email (String, unique, required)
- password (String, hashed, required)
- status (Enum: online, offline, away, in-game)
- lastSeen (Date)
- createdAt (Date)

### Game
- gameId (String, unique, required)
- name (String, required)
- description (String, required)
- serverUrl (String, required)
- maxPlayers (Number, default: 4)
- currentPlayers (Number, default: 0)
- status (Enum: online, offline, maintenance)
- lastHeartbeat (Date)
- registeredAt (Date)
- metadata (Map)

### GameStats
- userId (ObjectId, ref: User)
- gameId (String)
- stats (Map)
- gamesPlayed (Number)
- wins (Number)
- losses (Number)
- score (Number)
- lastPlayed (Date)

### Friend
- userId (ObjectId, ref: User)
- friendId (ObjectId, ref: User)
- status (Enum: pending, accepted, blocked)
- requestedBy (ObjectId, ref: User)
- createdAt (Date)
- acceptedAt (Date)

### Message
- senderId (ObjectId, ref: User)
- receiverId (ObjectId, ref: User)
- content (String)
- read (Boolean)
- createdAt (Date)

### GameInvite
- senderId (ObjectId, ref: User)
- receiverId (ObjectId, ref: User)
- gameId (String)
- sessionId (String)
- status (Enum: pending, accepted, declined, expired)
- message (String)
- expiresAt (Date)
- createdAt (Date)

## Project Structure

```
Multiplayer-games/
├── src/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── models/
│   │   ├── User.js              # User model
│   │   ├── Game.js              # Game model
│   │   ├── GameStats.js         # GameStats model
│   │   ├── Friend.js            # Friend model
│   │   ├── Message.js           # Message model
│   │   └── GameInvite.js        # GameInvite model
│   ├── routes/
│   │   ├── auth.js              # Auth routes
│   │   ├── games.js             # Games routes
│   │   ├── friends.js           # Friends routes
│   │   ├── messages.js          # Messages routes
│   │   └── invites.js           # Invites routes
│   ├── websocket/
│   │   ├── clientHandler.js     # Client WebSocket handler
│   │   └── gameServerHandler.js # Game server WebSocket handler
│   ├── utils/
│   │   └── generateToken.js     # JWT token generation
│   └── server.js                # Main server file
├── __tests__/
│   ├── setup/
│   │   └── testDb.js            # Test database setup
│   ├── models/                  # Model unit tests
│   ├── api/                     # API integration tests
│   └── websocket/               # WebSocket tests
├── demo-game-tictactoe/
│   ├── server.js                # Tic Tac Toe game server
│   ├── game-logic.js            # Game rules and logic
│   ├── public/                  # Web client
│   │   ├── index.html
│   │   ├── style.css
│   │   └── game.js
│   └── package.json
├── examples/                    # Example implementations
├── .env.example                 # Environment template
├── .gitignore
├── package.json
└── README.md
```

## Security Features

- Password hashing with bcryptjs
- JWT-based authentication
- Protected routes with middleware
- Input validation
- CORS enabled
- Friendship validation for messaging

## Auto-cleanup Features

- Inactive game servers are automatically removed after 60 seconds without heartbeat
- WebSocket ping/pong for connection health monitoring
- Expired game invites are automatically marked as expired

## Development

### Running in Development Mode
```bash
npm run dev
```

This uses nodemon for automatic server restarts on file changes.

### Running Tests

The project includes comprehensive tests for models, API endpoints, and WebSocket functionality.

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

**Test Coverage**:
- ✅ User model (authentication, validation, password hashing)
- ✅ Game model (registration, heartbeat, metadata)
- ✅ GameStats model (stats tracking, updates)
- ✅ Friend model (friendships, duplicates)
- ✅ Auth API (register, login, JWT)
- ✅ Friends API (add, accept, remove)
- ✅ Game Server WebSocket (register, heartbeat, stats)

Tests use an in-memory MongoDB database, so you don't need MongoDB running to execute tests.

### Environment Variables

- `PORT`: Server port (default: 3000)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT signing
- `JWT_EXPIRES_IN`: JWT expiration time
- `NODE_ENV`: Environment (development/production)

## Demo Game - Tic Tac Toe

The repository includes a fully functional Tic Tac Toe game that demonstrates how to integrate with the platform.

**Features**:
- Real-time multiplayer gameplay
- Automatic matchmaking
- Beautiful responsive UI
- Statistics tracking
- Rematch functionality

**To run**:
```bash
# Make sure the platform is running first
npm start

# In another terminal
cd demo-game-tictactoe
npm install
npm start

# Open http://localhost:8080 in two browsers
```

See the [demo game README](demo-game-tictactoe/README.md) for complete documentation.

## License

ISC

## Support

For issues and questions, please open an issue on the repository.
