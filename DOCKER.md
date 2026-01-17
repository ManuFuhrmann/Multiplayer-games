# Docker Deployment Guide

This guide covers running the Multiplayer Games Platform using Docker and Docker Compose.

## Architecture

The platform consists of three Docker Compose configurations:

1. **docker-compose.yml**: Platform server + MongoDB
2. **docker-compose.frontend.yml**: Web frontend (nginx)
3. **docker-compose.tictactoe.yml**: Tic Tac Toe game server

All services communicate through a shared Docker network.

## Prerequisites

- Docker 20.10+
- Docker Compose 2.0+

## Quick Start

### 1. Start the Platform

```bash
# Clone the repository
git clone <repository-url>
cd Multiplayer-games

# Start platform and MongoDB
docker-compose up -d

# Check logs
docker-compose logs -f platform
```

The platform will be available at:
- API: http://localhost:3000
- WebSocket (Clients): ws://localhost:3000/ws/client
- WebSocket (Game Servers): ws://localhost:3000/ws/gameserver

### 2. Start the Game Server

```bash
# In the same directory
docker-compose -f docker-compose.tictactoe.yml up -d

# Check logs
docker-compose -f docker-compose.tictactoe.yml logs -f tictactoe
```

The game will be available at:
- Game UI: http://localhost:8080

### 3. Start the Frontend (Optional)

```bash
# In the same directory
docker-compose -f docker-compose.frontend.yml up -d

# Check logs
docker-compose -f docker-compose.frontend.yml logs -f frontend
```

The frontend will be available at:
- Web UI: http://localhost:8000

### 4. Play the Game

1. Open http://localhost:8080 in two different browser windows
2. Enter different user IDs in each window
3. Join the game and play!

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# JWT Secret (REQUIRED for production)
JWT_SECRET=your-very-long-and-secure-random-secret-key

# JWT Expiration
JWT_EXPIRES_IN=7d

# Node Environment
NODE_ENV=production
```

**Important**: Change `JWT_SECRET` in production!

### Port Configuration

Default ports:
- Platform: 3000
- MongoDB: 27017
- Tic Tac Toe: 8080

To change ports, edit the respective `docker-compose.yml` files.

## Services

### Platform Service

**Container Name**: `multiplayer-games-platform`

**Endpoints**:
- HTTP API: http://localhost:3000/api
- Health Check: http://localhost:3000/health
- Client WebSocket: ws://localhost:3000/ws/client
- Game Server WebSocket: ws://localhost:3000/ws/gameserver

**Dependencies**: MongoDB

**Health Check**: Checks `/health` endpoint every 30 seconds

### MongoDB Service

**Container Name**: `multiplayer-games-mongodb`

**Port**: 27017

**Volume**: `mongodb_data` (persistent storage)

**Health Check**: Pings database every 10 seconds

### Tic Tac Toe Service

**Container Name**: `tictactoe-game-server`

**Port**: 8080

**Dependencies**: Platform service (via network)

## Managing Services

### Start Services

```bash
# Start platform
docker-compose up -d

# Start game server
docker-compose -f docker-compose.tictactoe.yml up -d

# Start both
docker-compose up -d && docker-compose -f docker-compose.tictactoe.yml up -d
```

### Stop Services

```bash
# Stop platform
docker-compose down

# Stop game server
docker-compose -f docker-compose.tictactoe.yml down

# Stop both
docker-compose down && docker-compose -f docker-compose.tictactoe.yml down
```

### View Logs

```bash
# Platform logs
docker-compose logs -f platform

# MongoDB logs
docker-compose logs -f mongodb

# Game server logs
docker-compose -f docker-compose.tictactoe.yml logs -f tictactoe

# All platform logs
docker-compose logs -f
```

### Restart Services

```bash
# Restart platform
docker-compose restart platform

# Restart game server
docker-compose -f docker-compose.tictactoe.yml restart tictactoe
```

### Rebuild After Code Changes

```bash
# Rebuild platform
docker-compose up -d --build platform

# Rebuild game server
docker-compose -f docker-compose.tictactoe.yml up -d --build tictactoe
```

## Data Persistence

### MongoDB Data

MongoDB data is stored in a Docker volume named `mongodb_data`. This volume persists even when containers are stopped.

**Backup database**:
```bash
docker exec multiplayer-games-mongodb mongodump --out=/backup
docker cp multiplayer-games-mongodb:/backup ./mongodb-backup
```

**Restore database**:
```bash
docker cp ./mongodb-backup multiplayer-games-mongodb:/backup
docker exec multiplayer-games-mongodb mongorestore /backup
```

### Clean Up (Remove All Data)

```bash
# Stop and remove containers, networks, and volumes
docker-compose down -v
docker-compose -f docker-compose.tictactoe.yml down -v
```

## Networking

Both services connect through the `multiplayer-network` bridge network.

**Network Details**:
- Name: `multiplayer-games_multiplayer-network`
- Driver: bridge
- Services can communicate using container names

**Example**: The game server connects to the platform using:
```
ws://platform:3000/ws/gameserver
```

However, in the current setup, the game server connects via `localhost` since it needs to connect from outside the container network.

## Troubleshooting

### Platform won't start

```bash
# Check logs
docker-compose logs platform

# Check if MongoDB is healthy
docker-compose ps

# Restart services
docker-compose restart
```

### MongoDB connection issues

```bash
# Check MongoDB health
docker-compose ps mongodb

# View MongoDB logs
docker-compose logs mongodb

# Ensure MongoDB is ready before platform starts
docker-compose up -d mongodb
# Wait 10 seconds
docker-compose up -d platform
```

### Game server can't connect to platform

```bash
# Ensure platform is running
docker-compose ps

# Check platform logs
docker-compose logs platform

# Verify network connectivity
docker network inspect multiplayer-games_multiplayer-network
```

### Port conflicts

If ports 3000, 8080, or 27017 are in use:

```bash
# Find process using port
lsof -i :3000
lsof -i :8080
lsof -i :27017

# Kill process or change ports in docker-compose.yml
```

### Rebuild everything from scratch

```bash
# Stop everything
docker-compose down -v
docker-compose -f docker-compose.tictactoe.yml down -v

# Remove images
docker rmi multiplayer-games-platform multiplayer-games-tictactoe

# Rebuild and start
docker-compose up -d --build
docker-compose -f docker-compose.tictactoe.yml up -d --build
```

## Production Deployment

### Security Checklist

- ✅ Change `JWT_SECRET` to a strong random value
- ✅ Use environment variables for sensitive data
- ✅ Don't expose MongoDB port (27017) publicly
- ✅ Use HTTPS/WSS with a reverse proxy (nginx, Traefik)
- ✅ Set `NODE_ENV=production`
- ✅ Enable firewall rules
- ✅ Regular database backups
- ✅ Monitor container health

### Reverse Proxy Example (nginx)

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /ws/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

### Docker Compose Production Example

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7
    restart: always
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
    volumes:
      - /data/mongodb:/data/db
    # Don't expose port publicly

  platform:
    build: .
    restart: always
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://admin:${MONGO_PASSWORD}@mongodb:27017/multiplayer-games?authSource=admin
      - JWT_SECRET=${JWT_SECRET}
    ports:
      - "3000:3000"
    depends_on:
      - mongodb
```

## Monitoring

### Health Checks

All services have health checks configured:

```bash
# Check service health
docker-compose ps

# Healthy services show (healthy) status
```

### Resource Usage

```bash
# View resource usage
docker stats

# View specific service
docker stats multiplayer-games-platform
```

### Logs Analysis

```bash
# Follow logs with timestamps
docker-compose logs -f --timestamps

# View last 100 lines
docker-compose logs --tail=100

# Export logs to file
docker-compose logs > platform-logs.txt
```

## Scaling

To run multiple game servers:

```bash
# Create additional compose files
cp docker-compose.tictactoe.yml docker-compose.tictactoe2.yml

# Edit ports in docker-compose.tictactoe2.yml
# Change port 8080 to 8081

# Start both game servers
docker-compose -f docker-compose.tictactoe.yml up -d
docker-compose -f docker-compose.tictactoe2.yml up -d
```

## Development with Docker

### Live Reload

For development, mount source code as volumes:

```yaml
services:
  platform:
    volumes:
      - ./src:/app/src
    command: npm run dev
```

### Running Tests

```bash
# Run tests in container
docker-compose exec platform npm test

# Run tests with coverage
docker-compose exec platform npm run test:coverage
```

## Support

For issues and questions:
- Check logs: `docker-compose logs`
- Review this guide
- Open an issue on the repository
