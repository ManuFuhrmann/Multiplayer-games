const express = require('express');
const router = express.Router();
const GameInvite = require('../models/GameInvite');
const Friend = require('../models/Friend');
const { protect } = require('../middleware/auth');

// @route   POST /api/invites
// @desc    Send game invite to friend
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { receiverId, gameId, sessionId, message } = req.body;

    // Check if users are friends
    const friendship = await Friend.findOne({
      userId: req.user._id,
      friendId: receiverId,
      status: 'accepted'
    });

    if (!friendship) {
      return res.status(403).json({ message: 'Can only invite friends' });
    }

    // Create invite (expires in 10 minutes)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const invite = await GameInvite.create({
      senderId: req.user._id,
      receiverId,
      gameId,
      sessionId,
      message,
      expiresAt
    });

    const populatedInvite = await GameInvite.findById(invite._id)
      .populate('senderId', 'username')
      .populate('receiverId', 'username');

    res.status(201).json(populatedInvite);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/invites
// @desc    Get user's pending invites
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const now = new Date();

    // Auto-expire old invites
    await GameInvite.updateMany(
      {
        receiverId: req.user._id,
        status: 'pending',
        expiresAt: { $lt: now }
      },
      { status: 'expired' }
    );

    const invites = await GameInvite.find({
      receiverId: req.user._id,
      status: 'pending',
      expiresAt: { $gte: now }
    })
      .populate('senderId', 'username status')
      .sort({ createdAt: -1 });

    res.json(invites);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/invites/:inviteId/accept
// @desc    Accept game invite
// @access  Private
router.put('/:inviteId/accept', protect, async (req, res) => {
  try {
    const invite = await GameInvite.findById(req.params.inviteId);

    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }

    if (invite.receiverId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (invite.expiresAt < new Date()) {
      invite.status = 'expired';
      await invite.save();
      return res.status(400).json({ message: 'Invite has expired' });
    }

    invite.status = 'accepted';
    await invite.save();

    const populatedInvite = await GameInvite.findById(invite._id)
      .populate('senderId', 'username')
      .populate('receiverId', 'username');

    res.json(populatedInvite);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/invites/:inviteId/decline
// @desc    Decline game invite
// @access  Private
router.put('/:inviteId/decline', protect, async (req, res) => {
  try {
    const invite = await GameInvite.findById(req.params.inviteId);

    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }

    if (invite.receiverId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    invite.status = 'declined';
    await invite.save();

    res.json({ message: 'Invite declined' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
