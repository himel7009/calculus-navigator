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
        console.log('User logged in:', user.uid);
        window.currentUser = user;

        // Update UI if needed
        if (typeof updateAuthUI === 'function') {
            updateAuthUI(user);
        }
    } else {
        // User is signed out
        console.log('User logged out');
        window.currentUser = null;

        // Redirect to login if on protected page
        const protectedPages = ['dashboard.html', 'skill-tree.html', 'practice.html'];
        const currentPage = window.location.pathname.split('/').pop();

        if (protectedPages.includes(currentPage)) {
            window.location.href = 'login.html';
        }
    }
});

console.log('Firebase initialized successfully!');
