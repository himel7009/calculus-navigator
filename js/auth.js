/**
 * Authentication Module - Firebase Version
 * Handles login, registration, guest mode, and session management with Firebase
 */

// ===== Firebase Auth Module =====
const Auth = {
    // Check if user is logged in (synchronous check using cached state)
    isLoggedIn() {
        return window.currentUser !== null && window.currentUser !== undefined;
    },

    // Get current user (Firebase user object)
    getCurrentUser() {
        return window.currentUser || null;
    },

    // Get current user ID
    getCurrentUserId() {
        return window.currentUser?.uid || null;
    },

    // Register new user with email/password
    async register(name, email, password) {
        try {
            // Create user with Firebase Auth
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;

            // Update display name
            await user.updateProfile({ displayName: name });

            // Initialize user document in Firestore
            await FirebaseDB.initializeUser(user.uid, {
                name: name,
                email: email
            });

            return { success: true, user: user };
        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, error: this.getErrorMessage(error.code) };
        }
    },

    // Login with email/password
    async login(email, password, remember = false) {
        try {
            // Set persistence based on remember me
            const persistence = remember
                ? firebase.auth.Auth.Persistence.LOCAL
                : firebase.auth.Auth.Persistence.SESSION;

            await auth.setPersistence(persistence);

            // Sign in
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            const user = userCredential.user;

            // Update last login in Firestore
            await FirebaseDB.initializeUser(user.uid, {
                name: user.displayName,
                email: user.email
            });

            return { success: true, user: user };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: this.getErrorMessage(error.code) };
        }
    },

    // Guest login (anonymous auth)
    async guestLogin() {
        try {
            const userCredential = await auth.signInAnonymously();
            const user = userCredential.user;

            // Initialize guest user in Firestore
            await FirebaseDB.initializeUser(user.uid, {
                name: 'Guest Navigator',
                email: null
            });

            return { success: true, user: user };
        } catch (error) {
            console.error('Guest login error:', error);
            return { success: false, error: this.getErrorMessage(error.code) };
        }
    },

    // Logout
    async logout() {
        try {
            await auth.signOut();
            window.location.href = 'login.html';
        } catch (error) {
            console.error('Logout error:', error);
        }
    },

    // Email a password reset link
    async resetPassword(email) {
        try {
            await auth.sendPasswordResetEmail(email);
            return { success: true };
        } catch (error) {
            // Do not reveal whether an address has an account
            if (error.code === 'auth/user-not-found') return { success: true };
            console.error('Password reset error:', error);
            return { success: false, error: this.getErrorMessage(error.code) };
        }
    },

    // Convert error codes to user-friendly messages
    getErrorMessage(code) {
        const errors = {
            'auth/email-already-in-use': 'This email is already registered',
            'auth/invalid-email': 'Invalid email address',
            'auth/operation-not-allowed': 'This way of signing in is not enabled',
            'auth/admin-restricted-operation': 'This way of signing in is not enabled',
            'auth/weak-password': 'Password should be at least 6 characters',
            'auth/user-disabled': 'This account has been disabled',
            'auth/user-not-found': 'No account found with this email',
            'auth/wrong-password': 'Incorrect password',
            'auth/invalid-credential': 'Incorrect email or password',
            'auth/invalid-login-credentials': 'Incorrect email or password',
            'auth/missing-email': 'Enter your email address first',
            'auth/too-many-requests': 'Too many failed attempts. Please try again later',
            'auth/network-request-failed': 'Network error. Check your connection'
        };
        return errors[code] || 'An error occurred. Please try again.';
    },

    // Check if current user is a guest
    isGuest() {
        return window.currentUser?.isAnonymous || false;
    },

    // Require login (redirect if not logged in)
    requireLogin() {
        // This will be handled by firebase-config.js onAuthStateChanged
        if (!this.isLoggedIn()) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }
};

// ===== UI Functions =====

// Toggle password visibility
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}

// Switch auth tabs
function setupAuthTabs() {
    const tabs = document.querySelectorAll('.auth-tab');
    const forms = document.querySelectorAll('.auth-form');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;

            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            forms.forEach(form => {
                form.classList.remove('active');
                if (form.id === `${targetTab}-form`) {
                    form.classList.add('active');
                }
            });

            // Clear error messages
            document.querySelectorAll('.error-message, .success-message').forEach(el => {
                el.classList.remove('show');
            });
        });
    });
}

// Handle login form
function setupLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const remember = document.getElementById('remember-me')?.checked || false;

        // Show loading state
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="loading-spinner"></span> Logging in...';
        submitBtn.disabled = true;

        const result = await Auth.login(email, password, remember);

        if (result.success) {
            showMessage('login-success', 'Login successful! Redirecting...');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            showMessage('login-error', result.error);
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// Handle register form
function setupRegisterForm() {
    const form = document.getElementById('register-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const confirm = document.getElementById('register-confirm').value;

        // Validate passwords match
        if (password !== confirm) {
            showMessage('register-error', 'Passwords do not match');
            return;
        }

        // Validate password length
        if (password.length < 6) {
            showMessage('register-error', 'Password must be at least 6 characters');
            return;
        }

        // Show loading state
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="loading-spinner"></span> Creating account...';
        submitBtn.disabled = true;

        const result = await Auth.register(name, email, password);

        if (result.success) {
            showMessage('register-success', 'Account created! Redirecting...');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        } else {
            showMessage('register-error', result.error);
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// "Forgot password?" link
function setupPasswordReset() {
    const link = document.getElementById('forgot-password');
    if (!link) return;

    link.addEventListener('click', async (e) => {
        e.preventDefault();
        document.querySelectorAll('.error-message, .success-message').forEach(el => el.classList.remove('show'));

        const email = document.getElementById('login-email').value.trim();
        if (!email) {
            showMessage('login-error', 'Enter your email above, then click "Forgot password?" again');
            return;
        }

        const result = await Auth.resetPassword(email);
        if (result.success) {
            showMessage('login-success', 'If that email has an account, a reset link is on its way');
        } else {
            showMessage('login-error', result.error);
        }
    });
}

// Guest login handler
async function guestLogin() {
    const result = await Auth.guestLogin();
    if (result.success) {
        window.location.href = 'dashboard.html';
    } else {
        showMessage('login-error', result.error);
    }
}

// Show message
function showMessage(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) {
        el.textContent = message;
        el.classList.add('show');
    }
}

// Update auth UI based on user state
function updateAuthUI(user) {
    // This can be called by firebase-config.js when auth state changes
    const navUserName = document.getElementById('nav-user-name');
    const navUserAvatar = document.getElementById('nav-user-avatar');

    if (user && navUserName) {
        navUserName.textContent = user.displayName || 'Navigator';
    }

    if (user && navUserAvatar) {
        const initial = (user.displayName || 'N').charAt(0).toUpperCase();
        navUserAvatar.textContent = initial;
    }
}

// Initialize auth page
document.addEventListener('DOMContentLoaded', () => {
    setupAuthTabs();
    setupLoginForm();
    setupRegisterForm();
    setupPasswordReset();
});

// Make updateAuthUI available globally
window.updateAuthUI = updateAuthUI;
