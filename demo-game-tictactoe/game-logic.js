/**
 * Tic Tac Toe Game Logic
 */

class TicTacToeGame {
  constructor(player1Id, player2Id) {
    this.player1Id = player1Id;
    this.player2Id = player2Id;
    this.board = Array(9).fill(null); // 3x3 board as flat array
    this.currentPlayer = player1Id; // Player 1 (X) starts
    this.winner = null;
    this.gameOver = false;
    this.moveCount = 0;
  }

  /**
   * Make a move at the specified position
   */
  makeMove(playerId, position) {
    // Validate move
    if (this.gameOver) {
      return { success: false, error: 'Game is over' };
    }

    if (playerId !== this.currentPlayer) {
      return { success: false, error: 'Not your turn' };
    }

    if (position < 0 || position > 8) {
      return { success: false, error: 'Invalid position' };
    }

    if (this.board[position] !== null) {
      return { success: false, error: 'Position already taken' };
    }

    // Make the move
    const symbol = playerId === this.player1Id ? 'X' : 'O';
    this.board[position] = symbol;
    this.moveCount++;

    // Check for winner
    this.winner = this.checkWinner();

    // Check for draw
    if (!this.winner && this.moveCount === 9) {
      this.gameOver = true;
      return {
        success: true,
        board: this.board,
        gameOver: true,
        winner: null,
        draw: true
      };
    }

    // Check if game is won
    if (this.winner) {
      this.gameOver = true;
      return {
        success: true,
        board: this.board,
        gameOver: true,
        winner: this.winner,
        winningLine: this.getWinningLine()
      };
    }

    // Switch player
    this.currentPlayer = this.currentPlayer === this.player1Id ? this.player2Id : this.player1Id;

    return {
      success: true,
      board: this.board,
      currentPlayer: this.currentPlayer,
      gameOver: false
    };
  }

  /**
   * Check if there's a winner
   */
  checkWinner() {
    const lines = [
      [0, 1, 2], // Top row
      [3, 4, 5], // Middle row
      [6, 7, 8], // Bottom row
      [0, 3, 6], // Left column
      [1, 4, 7], // Middle column
      [2, 5, 8], // Right column
      [0, 4, 8], // Diagonal \
      [2, 4, 6]  // Diagonal /
    ];

    for (const [a, b, c] of lines) {
      if (this.board[a] &&
          this.board[a] === this.board[b] &&
          this.board[a] === this.board[c]) {
        // Return the player ID, not the symbol
        return this.board[a] === 'X' ? this.player1Id : this.player2Id;
      }
    }

    return null;
  }

  /**
   * Get the winning line positions
   */
  getWinningLine() {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6]
    ];

    for (const line of lines) {
      const [a, b, c] = line;
      if (this.board[a] &&
          this.board[a] === this.board[b] &&
          this.board[a] === this.board[c]) {
        return line;
      }
    }

    return null;
  }

  /**
   * Get current game state
   */
  getState() {
    return {
      board: this.board,
      currentPlayer: this.currentPlayer,
      winner: this.winner,
      gameOver: this.gameOver,
      moveCount: this.moveCount,
      player1: this.player1Id,
      player2: this.player2Id
    };
  }

  /**
   * Get player symbol
   */
  getPlayerSymbol(playerId) {
    if (playerId === this.player1Id) return 'X';
    if (playerId === this.player2Id) return 'O';
    return null;
  }
}

module.exports = TicTacToeGame;
