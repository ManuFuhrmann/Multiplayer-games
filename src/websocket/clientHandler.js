const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const GameInvite = require('../models/GameInvite');
const Friend = require('../models/Friend');

// Store active client connections
const clients = new Map();

const setupClientWebSocket = (wss) => {
  wss.on('connection', async (ws, req) => {
    console.log('Client WebSocket connection attempt');

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message);

        // Handle authentication
        if (data.type === 'auth') {
          const token = data.token;

          if (!token) {
            ws.send(JSON.stringify({ type: 'error', message: 'No token provided' }));
            ws.close();
            return;
          }

          try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select('-password');

            if (!user) {
              ws.send(JSON.stringify({ type: 'error', message: 'User not found' }));
              ws.close();
              return;
            }

            // Store connection
            ws.userId = user._id.toString();
            clients.set(user._id.toString(), ws);

            // Update user status
            user.status = 'online';
            user.lastSeen = Date.now();
            await user.save();

            ws.send(JSON.stringify({
              type: 'auth_success',
              user: {
                _id: user._id,
                username: user.username,
                email: user.email,
                status: user.status
              }
            }));

            // Notify friends of status change
            await notifyFriendsStatusChange(user._id, 'online');

            console.log(`Client authenticated: ${user.username}`);
          } catch (error) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid token' }));
            ws.close();
          }
        }

        // Handle chat message
        else if (data.type === 'chat_message') {
          if (!ws.userId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          const { receiverId, content } = data;

          // Check friendship
          const friendship = await Friend.findOne({
            userId: ws.userId,
            friendId: receiverId,
            status: 'accepted'
          });

          if (!friendship) {
            ws.send(JSON.stringify({ type: 'error', message: 'Can only message friends' }));
            return;
          }

          // Save message
          const msg = await Message.create({
            senderId: ws.userId,
            receiverId,
            content
          });

          const populatedMsg = await Message.findById(msg._id)
            .populate('senderId', 'username')
            .populate('receiverId', 'username');

          // Send to receiver if online
          const receiverWs = clients.get(receiverId);
          if (receiverWs && receiverWs.readyState === 1) {
            receiverWs.send(JSON.stringify({
              type: 'chat_message',
              message: populatedMsg
            }));
          }

          // Confirm to sender
          ws.send(JSON.stringify({
            type: 'chat_message_sent',
            message: populatedMsg
          }));
        }

        // Handle game invite
        else if (data.type === 'game_invite') {
          if (!ws.userId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          const { receiverId, gameId, sessionId, message: inviteMessage } = data;

          const invite = await GameInvite.create({
            senderId: ws.userId,
            receiverId,
            gameId,
            sessionId,
            message: inviteMessage,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000)
          });

          const populatedInvite = await GameInvite.findById(invite._id)
            .populate('senderId', 'username')
            .populate('receiverId', 'username');

          // Send to receiver if online
          const receiverWs = clients.get(receiverId);
          if (receiverWs && receiverWs.readyState === 1) {
            receiverWs.send(JSON.stringify({
              type: 'game_invite',
              invite: populatedInvite
            }));
          }

          ws.send(JSON.stringify({
            type: 'invite_sent',
            invite: populatedInvite
          }));
        }

        // Handle status update
        else if (data.type === 'status_update') {
          if (!ws.userId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          const { status } = data;
          const validStatuses = ['online', 'away', 'in-game'];

          if (!validStatuses.includes(status)) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid status' }));
            return;
          }

          const user = await User.findById(ws.userId);
          user.status = status;
          user.lastSeen = Date.now();
          await user.save();

          ws.send(JSON.stringify({
            type: 'status_updated',
            status
          }));

          // Notify friends
          await notifyFriendsStatusChange(ws.userId, status);
        }

        // Handle get online friends
        else if (data.type === 'get_online_friends') {
          if (!ws.userId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          const friends = await Friend.find({
            userId: ws.userId,
            status: 'accepted'
          }).populate('friendId', 'username status lastSeen');

          const onlineFriends = friends.map(f => ({
            _id: f.friendId._id,
            username: f.friendId.username,
            status: f.friendId.status,
            lastSeen: f.friendId.lastSeen,
            isOnline: clients.has(f.friendId._id.toString())
          }));

          ws.send(JSON.stringify({
            type: 'online_friends',
            friends: onlineFriends
          }));
        }

      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ type: 'error', message: error.message }));
      }
    });

    ws.on('close', async () => {
      if (ws.userId) {
        console.log(`Client disconnected: ${ws.userId}`);
        clients.delete(ws.userId);

        // Update user status
        const user = await User.findById(ws.userId);
        if (user) {
          user.status = 'offline';
          user.lastSeen = Date.now();
          await user.save();

          // Notify friends
          await notifyFriendsStatusChange(ws.userId, 'offline');
        }
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });
};

// Helper function to notify friends of status changes
async function notifyFriendsStatusChange(userId, status) {
  try {
    const friends = await Friend.find({
      friendId: userId,
      status: 'accepted'
    });

    const user = await User.findById(userId).select('username');

    for (const friend of friends) {
      const friendWs = clients.get(friend.userId.toString());
      if (friendWs && friendWs.readyState === 1) {
        friendWs.send(JSON.stringify({
          type: 'friend_status_change',
          friend: {
            _id: userId,
            username: user.username,
            status
          }
        }));
      }
    }
  } catch (error) {
    console.error('Error notifying friends:', error);
  }
}

module.exports = { setupClientWebSocket, clients };
