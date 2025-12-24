const express = require('express');
const router = express.Router();
const Friend = require('../models/Friend');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// @route   POST /api/friends/request
// @desc    Send friend request
// @access  Private
router.post('/request', protect, async (req, res) => {
  try {
    const { friendId } = req.body;

    // Check if trying to add self
    if (friendId === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot add yourself as friend' });
    }

    // Check if friend exists
    const friendUser = await User.findById(friendId);
    if (!friendUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if friendship already exists
    const existingFriendship = await Friend.findOne({
      $or: [
        { userId: req.user._id, friendId },
        { userId: friendId, friendId: req.user._id }
      ]
    });

    if (existingFriendship) {
      return res.status(400).json({ message: 'Friend request already exists' });
    }

    // Create two-way friendship (pending for both)
    const friendship1 = await Friend.create({
      userId: req.user._id,
      friendId,
      requestedBy: req.user._id,
      status: 'pending'
    });

    const friendship2 = await Friend.create({
      userId: friendId,
      friendId: req.user._id,
      requestedBy: req.user._id,
      status: 'pending'
    });

    res.status(201).json({
      message: 'Friend request sent',
      friendship: friendship1
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/friends/accept/:friendId
// @desc    Accept friend request
// @access  Private
router.put('/accept/:friendId', protect, async (req, res) => {
  try {
    const { friendId } = req.params;

    // Update both friendship records
    await Friend.updateMany(
      {
        $or: [
          { userId: req.user._id, friendId },
          { userId: friendId, friendId: req.user._id }
        ]
      },
      {
        status: 'accepted',
        acceptedAt: Date.now()
      }
    );

    res.json({ message: 'Friend request accepted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   DELETE /api/friends/:friendId
// @desc    Remove friend
// @access  Private
router.delete('/:friendId', protect, async (req, res) => {
  try {
    const { friendId } = req.params;

    await Friend.deleteMany({
      $or: [
        { userId: req.user._id, friendId },
        { userId: friendId, friendId: req.user._id }
      ]
    });

    res.json({ message: 'Friend removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/friends
// @desc    Get user's friends list
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const friends = await Friend.find({
      userId: req.user._id,
      status: 'accepted'
    })
      .populate('friendId', 'username email status lastSeen')
      .sort({ acceptedAt: -1 });

    res.json(friends);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/friends/requests
// @desc    Get pending friend requests
// @access  Private
router.get('/requests', protect, async (req, res) => {
  try {
    // Get requests where user is the receiver
    const requests = await Friend.find({
      userId: req.user._id,
      status: 'pending',
      requestedBy: { $ne: req.user._id }
    })
      .populate('friendId', 'username email status')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
