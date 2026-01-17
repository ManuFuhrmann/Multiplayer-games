# Frontend - Multiplayer Games Platform

A clean, modern web interface for the Multiplayer Games Platform with secure authentication and user dashboard.

## Features

- ✅ **User Registration** - Create new accounts with validation
- ✅ **User Login** - Secure JWT-based authentication
- ✅ **Protected Dashboard** - Welcome page after login
- ✅ **Route Protection** - Automatic redirects based on auth state
- ✅ **Responsive Design** - Works on desktop and mobile
- ✅ **Modern UI** - Clean, gradient-based design

## Security Features

### Authentication Flow

1. **Login/Register Pages**
   - Only accessible when NOT authenticated
   - Auto-redirect to dashboard if already logged in
   - Form validation before submission

2. **Dashboard Page**
   - Protected - requires authentication
   - Auto-redirect to login if not authenticated
   - Token validated on every page load

3. **Token Management**
   - JWT stored in localStorage
   - Included in all API requests
   - Removed on logout
   - Auto-logout on 401 responses

### Security Measures

- ✅ Password validation (min 6 characters)
- ✅ Client-side form validation
- ✅ JWT token authentication
- ✅ Automatic session expiration handling
- ✅ Protected routes with redirects
- ✅ HTTPS-ready (when deployed with reverse proxy)
- ✅ No passwords stored in localStorage
- ✅ Secure token transmission

## File Structure

```
frontend/
├── index.html              # Login page (entry point)
├── register.html           # Registration page
├── dashboard.html          # Protected dashboard
├── css/
│   └── style.css          # All styles
├── js/
│   ├── config.js          # API configuration
│   ├── auth.js            # Authentication utilities
│   ├── login.js           # Login page logic
│   ├── register.js        # Registration page logic
│   └── dashboard.js       # Dashboard page logic
└── README.md              # This file
```

## Getting Started

### Method 1: Simple HTTP Server (Development)

```bash
# Make sure the platform server is running
cd ..
npm start

# In another terminal, serve the frontend
cd frontend
python3 -m http.server 8000

# Open http://localhost:8000 in your browser
```

### Method 2: Use Any Static Server

```bash
# Using Node.js http-server
npx http-server frontend -p 8000

# Using PHP
cd frontend
php -S localhost:8000

# Using Python 2
cd frontend
python -m SimpleHTTPServer 8000
```

### Method 3: Docker (Recommended for Production)

See the main README for Docker deployment instructions.

## Configuration

### API Endpoint

Edit `js/config.js` to change the API endpoint:

```javascript
const CONFIG = {
    API_BASE_URL: 'http://localhost:3000/api',  // Change this
    TOKEN_KEY: 'multiplayer_games_token',
    USER_KEY: 'multiplayer_games_user'
};
```

For production, use your actual domain:

```javascript
API_BASE_URL: 'https://api.yourdomain.com/api'
```

## Pages

### Login Page (`index.html`)

**Route:** `/` or `/index.html`

**Access:** Public (redirects to dashboard if authenticated)

**Features:**
- Email and password login
- Form validation
- Loading states
- Error messages
- Link to registration

**API Calls:**
- `POST /api/auth/login`

### Registration Page (`register.html`)

**Route:** `/register.html`

**Access:** Public (redirects to dashboard if authenticated)

**Features:**
- Username, email, password, confirm password
- Client-side validation
- Password match checking
- Loading states
- Success/error messages
- Auto-redirect after successful registration

**API Calls:**
- `POST /api/auth/register`

### Dashboard Page (`dashboard.html`)

**Route:** `/dashboard.html`

**Access:** Protected (requires authentication)

**Features:**
- Welcome message with username
- User information cards
- Account status
- Member since date
- Quick action buttons
- Logout functionality

**API Calls:**
- `GET /api/auth/me` (to fetch latest user data)
- `POST /api/auth/logout` (on logout)

## JavaScript Modules

### `config.js`

Configuration constants:
- `API_BASE_URL` - Backend API endpoint
- `TOKEN_KEY` - localStorage key for JWT
- `USER_KEY` - localStorage key for user data

### `auth.js`

Authentication utilities:
- `setToken(token)` - Store JWT
- `getToken()` - Retrieve JWT
- `removeToken()` - Clear JWT and user data
- `isAuthenticated()` - Check if user is logged in
- `setUser(user)` - Store user data
- `getUser()` - Retrieve user data
- `logout()` - Logout and redirect
- `requireAuth()` - Protect page (redirect if not authenticated)
- `redirectIfAuthenticated()` - Redirect to dashboard if logged in
- `fetch(url, options)` - Make authenticated API request

### `login.js`

Login page functionality:
- Form submission handling
- API login request
- Token storage
- Dashboard redirect
- Error handling

### `register.js`

Registration page functionality:
- Form submission handling
- Client-side validation
- Password matching
- API registration request
- Success message and redirect

### `dashboard.js`

Dashboard page functionality:
- Auth requirement check
- User data loading
- Display user information
- Logout handling
- Back button prevention after logout

## API Integration

### Authentication Flow

```
1. User submits login/register form
   ↓
2. JavaScript makes POST request to API
   ↓
3. API returns JWT token + user data
   ↓
4. Frontend stores token in localStorage
   ↓
5. Frontend redirects to dashboard
   ↓
6. Dashboard checks for token
   ↓
7. Dashboard makes authenticated request
   ↓
8. API validates token
   ↓
9. Dashboard displays user data
```

### Making Authenticated Requests

```javascript
// Using the Auth utility
const response = await Auth.fetch(`${CONFIG.API_BASE_URL}/friends`, {
    method: 'GET'
});

const friends = await response.json();
```

The `Auth.fetch()` method automatically:
- Adds Authorization header with JWT
- Handles 401 responses (auto-logout)
- Includes proper headers

## Customization

### Changing Colors

Edit `css/style.css` root variables:

```css
:root {
    --primary-color: #667eea;      /* Main brand color */
    --secondary-color: #764ba2;    /* Secondary brand color */
    --success-color: #48bb78;      /* Success messages */
    --error-color: #f56565;        /* Error messages */
    /* ... */
}
```

### Adding Pages

1. Create new HTML file
2. Include required scripts:
   ```html
   <script src="js/config.js"></script>
   <script src="js/auth.js"></script>
   <script src="js/your-page.js"></script>
   ```
3. Add auth protection if needed:
   ```javascript
   // In your-page.js
   Auth.requireAuth(); // For protected pages
   // OR
   Auth.redirectIfAuthenticated(); // For public pages
   ```

### Styling

All styles are in `css/style.css`. The design uses:
- CSS Grid for layouts
- Flexbox for components
- CSS variables for theming
- Responsive design with media queries
- Smooth animations and transitions

## Security Best Practices

### Implemented

✅ JWT stored in localStorage (acceptable for most use cases)
✅ Token included in Authorization header
✅ Auto-logout on token expiration
✅ No sensitive data in client storage
✅ HTTPS-ready
✅ Protected routes
✅ Password validation
✅ XSS protection (no eval, no innerHTML)

### For Production

Consider these additional measures:

1. **Use HTTPS** - Always serve over HTTPS in production
2. **Content Security Policy** - Add CSP headers
3. **CORS Configuration** - Restrict API access to your domain
4. **Rate Limiting** - Implement on API server
5. **Input Sanitization** - Already handled by API
6. **HttpOnly Cookies** - Alternative to localStorage (requires API changes)

## Browser Compatibility

Works on:
- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Mobile browsers (iOS Safari, Chrome Android)

Uses modern JavaScript (ES6+) but no build step required.

## Troubleshooting

### "Failed to fetch" error

**Cause:** API server not running or wrong URL

**Solution:**
1. Make sure platform server is running: `npm start`
2. Check `js/config.js` has correct API_BASE_URL
3. Check browser console for CORS errors

### CORS errors

**Cause:** API server not configured for frontend domain

**Solution:**
The platform server has CORS enabled. If still having issues:
1. Check API server is running
2. Verify API_BASE_URL in config.js
3. For production, configure CORS on server for your domain

### Infinite redirect loop

**Cause:** Auth state mismatch

**Solution:**
1. Clear localStorage: `localStorage.clear()`
2. Clear browser cache
3. Try login again

### 401 errors on dashboard

**Cause:** Token expired or invalid

**Solution:**
- Token expires based on JWT_EXPIRES_IN (default 7 days)
- Login again to get new token
- Check API server is running with same JWT_SECRET

## Future Enhancements

Potential features to add:
- Friends management UI
- Real-time chat interface
- Game lobby browser
- User profile editing
- Game statistics dashboard
- WebSocket integration for real-time updates
- Push notifications
- Dark mode toggle
- Remember me checkbox
- Password reset flow

## Contributing

When adding new features:
1. Follow existing code structure
2. Use Auth utilities for authentication
3. Add proper error handling
4. Update this README
5. Test on multiple browsers
6. Ensure responsive design

## License

ISC
