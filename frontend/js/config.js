/**
 * Configuration
 * Update API_BASE_URL to match your platform server
 */

const CONFIG = {
    // Change this if your platform runs on a different host/port
    API_BASE_URL: 'http://localhost:3000/api',

    // Token storage key
    TOKEN_KEY: 'multiplayer_games_token',

    // User data storage key
    USER_KEY: 'multiplayer_games_user'
};

// Make CONFIG available globally
window.CONFIG = CONFIG;
