/**
 * Dashboard page functionality
 */

// Require authentication - redirect to login if not authenticated
if (!Auth.requireAuth()) {
    // Will redirect to login page
    throw new Error('Not authenticated');
}

const usernameDisplay = document.getElementById('username-display');
const userEmail = document.getElementById('user-email');
const userStatus = document.getElementById('user-status');
const memberSince = document.getElementById('member-since');
const userInfo = document.getElementById('user-info');
const logoutBtn = document.getElementById('logout-btn');

/**
 * Load user data and display
 */
async function loadUserData() {
    try {
        // Get user from localStorage first
        const cachedUser = Auth.getUser();

        if (cachedUser) {
            displayUserData(cachedUser);
        }

        // Fetch fresh user data from API
        const response = await Auth.fetch(`${CONFIG.API_BASE_URL}/auth/me`);

        if (!response.ok) {
            throw new Error('Failed to fetch user data');
        }

        const user = await response.json();

        // Update cached user
        Auth.setUser(user);

        // Display user data
        displayUserData(user);

    } catch (error) {
        console.error('Error loading user data:', error);

        // If API fails, try to use cached data
        const cachedUser = Auth.getUser();
        if (cachedUser) {
            displayUserData(cachedUser);
        } else {
            // If no cached data, logout
            Auth.logout();
        }
    }
}

/**
 * Display user data on the page
 */
function displayUserData(user) {
    usernameDisplay.textContent = user.username;
    userEmail.textContent = user.email;
    userInfo.textContent = user.email;

    // Format status
    const statusMap = {
        'online': '🟢 Online',
        'offline': '⚫ Offline',
        'away': '🟡 Away',
        'in-game': '🎮 In Game'
    };
    userStatus.textContent = statusMap[user.status] || user.status;

    // Format member since date
    if (user.createdAt) {
        const date = new Date(user.createdAt);
        memberSince.textContent = date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } else {
        memberSince.textContent = 'Recently';
    }
}

/**
 * Handle logout
 */
logoutBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to logout?')) {
        await Auth.logout();
    }
});

// Load user data on page load
loadUserData();

// Prevent back button after logout
window.addEventListener('pageshow', (event) => {
    if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
        if (!Auth.isAuthenticated()) {
            window.location.href = 'index.html';
        }
    }
});
