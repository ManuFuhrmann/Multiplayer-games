/**
 * Tic Tac Toe Game Client
 */

class TicTacToeClient {
    constructor() {
        this.ws = null;
        this.userId = null;
        this.username = null;
        this.sessionId = null;
        this.mySymbol = null;
        this.currentPlayer = null;
        this.board = Array(9).fill(null);
        this.gameActive = false;

        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        // Screens
        this.loginScreen = document.getElementById('login-screen');
        this.waitingScreen = document.getElementById('waiting-screen');
        this.gameScreen = document.getElementById('game-screen');
        this.gameoverScreen = document.getElementById('gameover-screen');

        // Elements
        this.gameBoard = document.getElementById('game-board');
        this.cells = document.querySelectorAll('.cell');
        this.statusMessage = document.getElementById('status-message');
        this.yourSymbol = document.getElementById('your-symbol');
        this.opponentName = document.getElementById('opponent-name');
        this.resultMessage = document.getElementById('result-message');
        this.finalBoard = document.getElementById('final-board');
        this.connectionStatus = document.getElementById('connection-status');
        this.connectionText = document.getElementById('connection-text');

        // Forms and buttons
        this.loginForm = document.getElementById('login-form');
        this.rematchBtn = document.getElementById('rematch-btn');
    }

    attachEventListeners() {
        // Login form
        this.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const userId = document.getElementById('userId').value;
            const username = document.getElementById('username').value;
            this.connect(userId, username);
        });

        // Game board clicks
        this.cells.forEach((cell, index) => {
            cell.addEventListener('click', () => this.handleCellClick(index));
        });

        // Rematch button
        this.rematchBtn.addEventListener('click', () => {
            this.requestRematch();
        });
    }

    connect(userId, username) {
        this.userId = userId;
        this.username = username;

        console.log('Connecting to game server...');
        this.ws = new WebSocket('ws://localhost:8080/play');

        this.ws.onopen = () => {
            console.log('Connected to game server');
            this.updateConnectionStatus(true);

            // Join the game
            this.ws.send(JSON.stringify({
                type: 'join',
                userId: this.userId,
                username: this.username
            }));
        };

        this.ws.onmessage = (event) => {
            const message = JSON.parse(event.data);
            this.handleMessage(message);
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            alert('Failed to connect to game server. Make sure it is running.');
        };

        this.ws.onclose = () => {
            console.log('Disconnected from game server');
            this.updateConnectionStatus(false);
        };
    }

    handleMessage(message) {
        console.log('Received:', message);

        switch (message.type) {
            case 'waiting':
                this.showWaitingScreen();
                break;

            case 'game_start':
                this.handleGameStart(message);
                break;

            case 'move':
                this.handleMove(message);
                break;

            case 'game_over':
                this.handleGameOver(message);
                break;

            case 'opponent_left':
                alert(message.message);
                this.resetGame();
                break;

            case 'error':
                console.error('Error:', message.message);
                alert('Error: ' + message.message);
                break;
        }
    }

    showWaitingScreen() {
        this.loginScreen.classList.add('hidden');
        this.waitingScreen.classList.remove('hidden');
        this.gameScreen.classList.add('hidden');
        this.gameoverScreen.classList.add('hidden');
    }

    handleGameStart(message) {
        this.sessionId = message.sessionId;
        this.mySymbol = message.symbol;
        this.currentPlayer = message.currentPlayer;
        this.gameActive = true;
        this.board = Array(9).fill(null);

        // Update UI
        this.yourSymbol.textContent = this.mySymbol;
        this.yourSymbol.className = `symbol ${this.mySymbol}`;
        this.opponentName.textContent = message.opponent;

        // Clear board
        this.cells.forEach(cell => {
            cell.textContent = '';
            cell.className = 'cell';
        });

        this.updateStatus();

        // Show game screen
        this.loginScreen.classList.add('hidden');
        this.waitingScreen.classList.add('hidden');
        this.gameScreen.classList.remove('hidden');
        this.gameoverScreen.classList.add('hidden');
    }

    handleCellClick(index) {
        if (!this.gameActive) return;
        if (this.board[index] !== null) return;
        if (this.currentPlayer !== this.userId) return;

        // Send move to server
        this.ws.send(JSON.stringify({
            type: 'move',
            sessionId: this.sessionId,
            position: index
        }));
    }

    handleMove(message) {
        this.board = message.board;
        this.currentPlayer = message.currentPlayer;

        // Update cell
        const cell = this.cells[message.position];
        cell.textContent = message.symbol;
        cell.classList.add(message.symbol, 'taken');

        this.updateStatus();
    }

    handleGameOver(message) {
        this.gameActive = false;
        this.board = message.board;

        // Update final board display
        const finalCells = this.finalBoard.querySelectorAll('.cell');
        message.board.forEach((symbol, index) => {
            if (symbol) {
                finalCells[index].textContent = symbol;
                finalCells[index].classList.add(symbol);
            }
        });

        // Highlight winning line
        if (message.winningLine) {
            message.winningLine.forEach(index => {
                this.cells[index].classList.add('winning');
                finalCells[index].classList.add('winning');
            });
        }

        // Update result message
        if (message.draw) {
            this.resultMessage.textContent = "It's a Draw!";
        } else if (message.winner === this.userId) {
            this.resultMessage.textContent = '🎉 You Won!';
        } else {
            this.resultMessage.textContent = '😔 You Lost!';
        }

        // Show game over screen
        setTimeout(() => {
            this.gameScreen.classList.add('hidden');
            this.gameoverScreen.classList.remove('hidden');
        }, 1500);
    }

    updateStatus() {
        if (this.currentPlayer === this.userId) {
            this.statusMessage.textContent = 'Your turn';
            this.cells.forEach(cell => {
                if (!cell.classList.contains('taken')) {
                    cell.classList.remove('disabled');
                }
            });
        } else {
            this.statusMessage.textContent = "Opponent's turn";
            this.cells.forEach(cell => {
                if (!cell.classList.contains('taken')) {
                    cell.classList.add('disabled');
                }
            });
        }
    }

    requestRematch() {
        // Clear final board
        const finalCells = this.finalBoard.querySelectorAll('.cell');
        finalCells.forEach(cell => {
            cell.textContent = '';
            cell.className = 'cell small';
        });

        this.ws.send(JSON.stringify({
            type: 'rematch'
        }));

        this.showWaitingScreen();
    }

    resetGame() {
        this.sessionId = null;
        this.mySymbol = null;
        this.currentPlayer = null;
        this.board = Array(9).fill(null);
        this.gameActive = false;

        this.loginScreen.classList.remove('hidden');
        this.waitingScreen.classList.add('hidden');
        this.gameScreen.classList.add('hidden');
        this.gameoverScreen.classList.add('hidden');
    }

    updateConnectionStatus(connected) {
        const statusDot = this.connectionStatus.querySelector('.status-dot');

        if (connected) {
            statusDot.classList.add('connected');
            this.connectionText.textContent = 'Connected';
        } else {
            statusDot.classList.remove('connected');
            this.connectionText.textContent = 'Disconnected';
        }
    }
}

// Initialize the game client when page loads
document.addEventListener('DOMContentLoaded', () => {
    new TicTacToeClient();
});
