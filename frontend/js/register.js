/**
 * Registration page functionality
 */

// Redirect if already authenticated
Auth.redirectIfAuthenticated();

const registerForm = document.getElementById('register-form');
const usernameInput = document.getElementById('username');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirm-password');
const errorMessage = document.getElementById('error-message');
const successMessage = document.getElementById('success-message');
const registerBtn = document.getElementById('register-btn');
const btnText = registerBtn.querySelector('.btn-text');
const btnLoader = registerBtn.querySelector('.btn-loader');

/**
 * Show error message
 */
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    successMessage.classList.remove('show');
}

/**
 * Show success message
 */
function showSuccess(message) {
    successMessage.textContent = message;
    successMessage.classList.add('show');
    errorMessage.classList.remove('show');
}

/**
 * Hide messages
 */
function hideMessages() {
    errorMessage.classList.remove('show');
    successMessage.classList.remove('show');
}

/**
 * Set loading state
 */
function setLoading(loading) {
    if (loading) {
        registerBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoader.style.display = 'flex';
    } else {
        registerBtn.disabled = false;
        btnText.style.display = 'inline';
        btnLoader.style.display = 'none';
    }
}

/**
 * Handle registration form submission
 */
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessages();

    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    // Validation
    if (!username || !email || !password || !confirmPassword) {
        showError('Please fill in all fields');
        return;
    }

    if (username.length < 3) {
        showError('Username must be at least 3 characters');
        return;
    }

    if (password.length < 6) {
        showError('Password must be at least 6 characters');
        return;
    }

    if (password !== confirmPassword) {
        showError('Passwords do not match');
        return;
    }

    setLoading(true);

    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Registration failed');
        }

        // Show success message
        showSuccess('Account created successfully! Redirecting to login...');

        // Store token and user data
        Auth.setToken(data.token);
        Auth.setUser({
            _id: data._id,
            username: data.username,
            email: data.email,
            status: data.status
        });

        // Redirect to dashboard after 1.5 seconds
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);

    } catch (error) {
        console.error('Registration error:', error);
        showError(error.message || 'Registration failed. Please try again.');
    } finally {
        setLoading(false);
    }
});

// Clear messages on input
[usernameInput, emailInput, passwordInput, confirmPasswordInput].forEach(input => {
    input.addEventListener('input', hideMessages);
});
