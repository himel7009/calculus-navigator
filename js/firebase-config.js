// Firebase Configuration
// =====================
// Calculus Navigator - Firebase Integration

const firebaseConfig = {
    apiKey: "AIzaSyBL1OxXF_8zw1lvCnqn-8uD1MN8Y7zWjt0",
    authDomain: "calnav-ad80c.firebaseapp.com",
    projectId: "calnav-ad80c",
    storageBucket: "calnav-ad80c.firebasestorage.app",
    messagingSenderId: "86966113804",
    appId: "1:86966113804:web:389d1477467d83811c0029",
    measurementId: "G-MMF10WDHD4"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const db = firebase.firestore();

// Auth state observer - runs on every page
auth.onAuthStateChanged((user) => {
    if (user) {
        // User is signed in
        window.currentUser = user;

        window.dispatchEvent(new CustomEvent('calcnav:auth', { detail: user }));

        // Update UI if needed
        if (typeof updateAuthUI === 'function') {
            updateAuthUI(user);
        }
    } else {
        // User is signed out
        console.log('User logged out');
        window.currentUser = null;
        window.dispatchEvent(new CustomEvent('calcnav:auth', { detail: null }));

        // Redirect to login if on protected page
        // (Netlify serves /dashboard as well as /dashboard.html)
        const protectedPages = ['dashboard', 'skill-tree', 'practice'];
        const currentPage = window.location.pathname.split('/').pop().replace(/\.html$/, '');

        if (protectedPages.includes(currentPage)) {
            window.location.href = 'login.html';
        }
    }
});

console.log('Firebase initialized successfully!');
