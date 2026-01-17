/**
 * Authentication utility functions
 * Handles token management and user session
 */

const Auth = {
    /**
     * Store authentication token
     */
    setToken(token) {
        localStorage.setItem(CONFIG.TOKEN_KEY, token);
    },

    /**
     * Get authentication token
     */
    getToken() {
        return localStorage.getItem(CONFIG.TOKEN_KEY);
    },

    /**
     * Remove authentication token
     */
    removeToken() {
        localStorage.removeItem(CONFIG.TOKEN_KEY);
        localStorage.removeItem(CONFIG.USER_KEY);
    },

    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        return !!this.getToken();
    },

    /**
     * Store user data
     */
    setUser(user) {
        localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(user));
    },

    /**
     * Get user data
     */
    getUser() {
        const user = localStorage.getItem(CONFIG.USER_KEY);
        return user ? JSON.parse(user) : null;
    },

    /**
     * Logout user
     */
    async logout() {
        const token = this.getToken();

        if (token) {
            try {
                // Call logout API
                await fetch(`${CONFIG.API_BASE_URL}/auth/logout`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
            } catch (error) {
                console.error('Logout API error:', error);
            }
        }

        // Clear local storage
        this.removeToken();

        // Redirect to login
        window.location.href = 'index.html';
    },

    /**
     * Protect page - redirect to login if not authenticated
     */
    requireAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = 'index.html';
            return false;
        }
        return true;
    },

    /**
     * Redirect to dashboard if already authenticated
     */
    redirectIfAuthenticated() {
        if (this.isAuthenticated()) {
            window.location.href = 'dashboard.html';
            return true;
        }
        return false;
    },

    /**
     * Make authenticated API request
     */
    async fetch(url, options = {}) {
        const token = this.getToken();

        if (!token) {
            throw new Error('No authentication token');
        }

        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            ...options.headers
        };

        const response = await fetch(url, {
            ...options,
            headers
        });

        // If unauthorized, logout
        if (response.status === 401) {
            this.removeToken();
            window.location.href = 'index.html';
            throw new Error('Session expired');
        }

        return response;
    }
};

// Make Auth available globally
window.Auth = Auth;
