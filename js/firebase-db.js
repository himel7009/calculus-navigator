// Firebase Database Helper Functions
// ==================================
// Handles all Firestore operations for user data

const FirebaseDB = {
    // Initialize user document when they first sign up
    async initializeUser(userId, userData) {
        try {
            const userRef = db.collection('users').doc(userId);
            const doc = await userRef.get();

            if (!doc.exists) {
                // Create new user document
                await userRef.set({
                    profile: {
                        name: userData.name || 'Navigator',
                        email: userData.email || '',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        lastLogin: firebase.firestore.FieldValue.serverTimestamp()
                    },
                    progress: {
                        overall: 0,
                        limits: { completed: [], progress: 0 },
                        derivatives: { completed: [], progress: 0 },
                        integrals: { completed: [], progress: 0 }
                    },
                    stats: {
                        totalScore: 0,
                        practiceAttempts: 0,
                        correctAnswers: 0,
                        currentStreak: 0,
                        bestStreak: 0
                    },
                    badges: {},
                    settings: {
                        theme: 'dark'
                    }
                });
                console.log('New user document created');
            } else {
                // Update last login
                await userRef.update({
                    'profile.lastLogin': firebase.firestore.FieldValue.serverTimestamp()
                });
            }
            return true;
        } catch (error) {
            console.error('Error initializing user:', error);
            return false;
        }
    },

    // Get user data
    async getUserData(userId) {
        try {
            const doc = await db.collection('users').doc(userId).get();
            if (doc.exists) {
                return doc.data();
            }
            return null;
        } catch (error) {
            console.error('Error getting user data:', error);
            return null;
        }
    },

    // Update user profile
    async updateProfile(userId, profileData) {
        try {
            await db.collection('users').doc(userId).update({
                'profile.name': profileData.name
            });
            return true;
        } catch (error) {
            console.error('Error updating profile:', error);
            return false;
        }
    },

    // Save lesson completion
    async saveLessonCompletion(userId, topic, lessonIndex) {
        try {
            const userRef = db.collection('users').doc(userId);
            const doc = await userRef.get();
            const data = doc.data();

            // Get current completed lessons for this topic
            const completed = data.progress[topic]?.completed || [];

            // Add lesson if not already completed
            if (!completed.includes(lessonIndex)) {
                completed.push(lessonIndex);

                // Calculate new progress percentage
                const totalLessons = this.getLessonCount(topic);
                const progress = Math.round((completed.length / totalLessons) * 100);

                // Update Firestore
                await userRef.update({
                    [`progress.${topic}.completed`]: completed,
                    [`progress.${topic}.progress`]: progress
                });

                // Recalculate overall progress
                await this.updateOverallProgress(userId);
            }
            return true;
        } catch (error) {
            console.error('Error saving lesson:', error);
            return false;
        }
    },

    // Remove lesson completion (toggle off)
    async removeLessonCompletion(userId, topic, lessonIndex) {
        try {
            const userRef = db.collection('users').doc(userId);
            const doc = await userRef.get();
            const data = doc.data();

            let completed = data.progress[topic]?.completed || [];
            completed = completed.filter(i => i !== lessonIndex);

            const totalLessons = this.getLessonCount(topic);
            const progress = Math.round((completed.length / totalLessons) * 100);

            await userRef.update({
                [`progress.${topic}.completed`]: completed,
                [`progress.${topic}.progress`]: progress
            });

            await this.updateOverallProgress(userId);
            return true;
        } catch (error) {
            console.error('Error removing lesson:', error);
            return false;
        }
    },

    // Get lesson count for a topic
    getLessonCount(topic) {
        const lessonCounts = {
            limits: 5,
            derivatives: 6,
            integrals: 5
        };
        return lessonCounts[topic] || 5;
    },

    // Update overall progress
    async updateOverallProgress(userId) {
        try {
            const doc = await db.collection('users').doc(userId).get();
            const data = doc.data();

            const limitsProgress = data.progress.limits?.progress || 0;
            const derivativesProgress = data.progress.derivatives?.progress || 0;
            const integralsProgress = data.progress.integrals?.progress || 0;

            const overall = Math.round((limitsProgress + derivativesProgress + integralsProgress) / 3);

            await db.collection('users').doc(userId).update({
                'progress.overall': overall
            });

            return overall;
        } catch (error) {
            console.error('Error updating overall progress:', error);
            return 0;
        }
    },

    // Update practice stats
    async updatePracticeStats(userId, isCorrect, score) {
        try {
            const userRef = db.collection('users').doc(userId);
            const doc = await userRef.get();
            const data = doc.data();

            const updates = {
                'stats.practiceAttempts': firebase.firestore.FieldValue.increment(1),
                'stats.totalScore': firebase.firestore.FieldValue.increment(score)
            };

            if (isCorrect) {
                updates['stats.correctAnswers'] = firebase.firestore.FieldValue.increment(1);
                updates['stats.currentStreak'] = firebase.firestore.FieldValue.increment(1);

                // Check if new best streak
                const currentStreak = (data.stats?.currentStreak || 0) + 1;
                if (currentStreak > (data.stats?.bestStreak || 0)) {
                    updates['stats.bestStreak'] = currentStreak;
                }
            } else {
                updates['stats.currentStreak'] = 0;
            }

            await userRef.update(updates);
            return true;
        } catch (error) {
            console.error('Error updating practice stats:', error);
            return false;
        }
    },

    // Award badge
    async awardBadge(userId, badgeId) {
        try {
            const userRef = db.collection('users').doc(userId);
            const doc = await userRef.get();
            const data = doc.data();

            // Check if badge already earned
            if (data.badges && data.badges[badgeId]) {
                return false; // Already has badge
            }

            await userRef.update({
                [`badges.${badgeId}`]: {
                    earnedAt: firebase.firestore.FieldValue.serverTimestamp()
                }
            });

            return true;
        } catch (error) {
            console.error('Error awarding badge:', error);
            return false;
        }
    },

    // Get user badges
    async getBadges(userId) {
        try {
            const doc = await db.collection('users').doc(userId).get();
            if (doc.exists) {
                return doc.data().badges || {};
            }
            return {};
        } catch (error) {
            console.error('Error getting badges:', error);
            return {};
        }
    }
};

// Make available globally
window.FirebaseDB = FirebaseDB;
