const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Friend = require('../models/Friend');
const { protect } = require('../middleware/auth');

// @route   POST /api/messages
// @desc    Send a message
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { receiverId, content } = req.body;

    // Check if users are friends
    const friendship = await Friend.findOne({
      userId: req.user._id,
      friendId: receiverId,
      status: 'accepted'
    });

    if (!friendship) {
      return res.status(403).json({ message: 'Can only message friends' });
    }

    const message = await Message.create({
      senderId: req.user._id,
      receiverId,
      content
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('senderId', 'username')
      .populate('receiverId', 'username');

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/messages/:friendId
// @desc    Get message history with a friend
// @access  Private
router.get('/:friendId', protect, async (req, res) => {
  try {
    const { friendId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;

    const messages = await Message.find({
      $or: [
        { senderId: req.user._id, receiverId: friendId },
        { senderId: friendId, receiverId: req.user._id }
      ]
    })
      .populate('senderId', 'username')
      .populate('receiverId', 'username')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    res.json(messages.reverse());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/messages/read/:friendId
// @desc    Mark messages as read
// @access  Private
router.put('/read/:friendId', protect, async (req, res) => {
  try {
    const { friendId } = req.params;

    await Message.updateMany(
      {
        senderId: friendId,
        receiverId: req.user._id,
        read: false
      },
      { read: true }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/messages/unread/count
// @desc    Get unread message count
// @access  Private
router.get('/unread/count', protect, async (req, res) => {
  try {
    const count = await Message.countDocuments({
      receiverId: req.user._id,
      read: false
    });

    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
