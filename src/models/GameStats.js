const mongoose = require('mongoose');

const gameStatsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  gameId: {
    type: String,
    required: true
  },
  stats: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  gamesPlayed: {
    type: Number,
    default: 0
  },
  wins: {
    type: Number,
    default: 0
  },
  losses: {
    type: Number,
    default: 0
  },
  score: {
    type: Number,
    default: 0
  },
  lastPlayed: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index for efficient queries
gameStatsSchema.index({ userId: 1, gameId: 1 }, { unique: true });

module.exports = mongoose.model('GameStats', gameStatsSchema);
