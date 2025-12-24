const express = require('express');
const router = express.Router();
const Game = require('../models/Game');
const GameStats = require('../models/GameStats');
const { protect } = require('../middleware/auth');

// @route   GET /api/games
// @desc    Get all available games
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const games = await Game.find({ status: 'online' });
    res.json(games);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/games/:gameId
// @desc    Get game by ID
// @access  Private
router.get('/:gameId', protect, async (req, res) => {
  try {
    const game = await Game.findOne({ gameId: req.params.gameId });

    if (!game) {
      return res.status(404).json({ message: 'Game not found' });
    }

    res.json(game);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/games/stats/my-stats
// @desc    Get current user's stats for all games
// @access  Private
router.get('/stats/my-stats', protect, async (req, res) => {
  try {
    const stats = await GameStats.find({ userId: req.user._id })
      .populate('userId', 'username');

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/games/:gameId/stats
// @desc    Get user's stats for a specific game
// @access  Private
router.get('/:gameId/stats', protect, async (req, res) => {
  try {
    const stats = await GameStats.findOne({
      userId: req.user._id,
      gameId: req.params.gameId
    }).populate('userId', 'username');

    if (!stats) {
      return res.status(404).json({ message: 'No stats found for this game' });
    }

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
