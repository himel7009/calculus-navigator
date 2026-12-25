/**
 * Calculus Navigator - Core Application Logic
 * Handles user data, navigation, and shared functionality
 */

// ===== User Data Management =====
const CalcNav = {
    // Default user profile structure
    defaultUser: {
        id: 'user_' + Date.now(),
        name: 'Navigator',
        createdAt: new Date().toISOString(),
        progress: {
            limits: { status: 'active', completion: 0, lessonsCompleted: [] },
            derivatives: { status: 'locked', completion: 0, lessonsCompleted: [] },
            integrals: { status: 'locked', completion: 0, lessonsCompleted: [] }
        },
        badges: [],
        quizAttempts: [],
        totalScore: 0,
        currentMission: {
            topic: 'limits',
            lesson: 'Introduction to Limits',
            url: 'practice.html'
        }
    },

    // Badge definitions
    badges: [
        {
            id: 'first_steps',
            name: 'First Steps',
            icon: '👣',
            description: 'Complete your first lesson',
            requirement: { type: 'lessons', count: 1 }
        },
        {
            id: 'limit_breaker',
            name: 'Limit Breaker',
            icon: '🎯',
            description: 'Complete all Limits lessons',
            requirement: { type: 'topic_complete', topic: 'limits' }
        },
        {
            id: 'derivative_master',
            name: 'Derivative Master',
            icon: '🚀',
            description: 'Complete all Derivatives lessons',
            requirement: { type: 'topic_complete', topic: 'derivatives' }
        },
        {
            id: 'integral_genius',
            name: 'Integral Genius',
            icon: '🧠',
            description: 'Complete all Integrals lessons',
            requirement: { type: 'topic_complete', topic: 'integrals' }
        },
        {
            id: 'error_hunter',
            name: 'Error Hunter',
            icon: '🔍',
            description: 'Find 5 errors correctly',
            requirement: { type: 'errors_found', count: 5 }
        },
        {
            id: 'perfectionist',
            name: 'Perfectionist',
            icon: '⭐',
            description: 'Get 10 problems correct in a row',
            requirement: { type: 'streak', count: 10 }
        },
        {
            id: 'explorer',
            name: 'Explorer',
            icon: '🗺️',
            description: 'Visit all sections of the app',
            requirement: { type: 'pages_visited', count: 5 }
        },
        {
            id: 'graph_wizard',
            name: 'Graph Wizard',
            icon: '📊',
            description: 'Use the Visual Sandbox 10 times',
            requirement: { type: 'sandbox_uses', count: 10 }
        }
    ],

    // Initialize or load user
    init() {
        let user = this.getUser();
        if (!user) {
            // Deep copy, so progress never leaks back into the template
            user = JSON.parse(JSON.stringify(this.defaultUser));
            this.saveUser(user);
        }
        this.trackPageVisit();
        this.trackDailyStreak();
        return this.getUser();
    },

    // Get user from localStorage
    getUser() {
        try {
            const data = localStorage.getItem('calcnav_user');
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Saved progress could not be read:', error);
            return null;
        }
    },

    // Save user to localStorage
    saveUser(user) {
        localStorage.setItem('calcnav_user', JSON.stringify(user));
        // progress-sync.js listens for this to copy progress to the account
        window.dispatchEvent(new CustomEvent('calcnav:saved'));
    },

    // Update user progress for a topic
    updateProgress(topic, completion, lessonId = null) {
        const user = this.getUser();
        if (!user.progress[topic]) return;

        user.progress[topic].completion = Math.max(0, Math.min(100, completion));

        if (lessonId && !user.progress[topic].lessonsCompleted.includes(lessonId)) {
            user.progress[topic].lessonsCompleted.push(lessonId);
        }

        // Check if topic is complete
        if (completion >= 100) {
            user.progress[topic].status = 'completed';
            this.unlockNextTopic(user, topic);
        } else if (user.progress[topic].status === 'completed') {
            // A lesson was unticked: the topic is open again
            user.progress[topic].status = 'active';
        }

        this.saveUser(user);
        this.checkBadges(user);
        return user;
    },

    // Unlock the next topic in sequence
    unlockNextTopic(user, completedTopic) {
        const sequence = ['limits', 'derivatives', 'integrals'];
        const currentIndex = sequence.indexOf(completedTopic);

        if (currentIndex < sequence.length - 1) {
            const nextTopic = sequence[currentIndex + 1];
            if (user.progress[nextTopic].status === 'locked') {
                user.progress[nextTopic].status = 'active';
                user.currentMission = {
                    topic: nextTopic,
                    lesson: `Introduction to ${nextTopic.charAt(0).toUpperCase() + nextTopic.slice(1)}`,
                    url: 'practice.html'
                };
            }
        }
    },

    // Calculate overall completion percentage
    getOverallCompletion() {
        const user = this.getUser();
        if (!user) return 0;

        const topics = ['limits', 'derivatives', 'integrals'];
        const total = topics.reduce((sum, topic) => sum + user.progress[topic].completion, 0);
        return Math.round(total / topics.length);
    },

    // Record a quiz attempt
    recordQuizAttempt(problemId, isCorrect) {
        const user = this.getUser();

        user.quizAttempts.push({
            problemId,
            isCorrect,
            timestamp: new Date().toISOString()
        });

        if (isCorrect) {
            user.totalScore += 10;
            user.currentStreak = (user.currentStreak || 0) + 1;
            user.bestStreak = Math.max(user.bestStreak || 0, user.currentStreak);
        } else {
            user.currentStreak = 0;
        }

        this.saveUser(user);
        this.checkBadges(user);
        return user;
    },

    // Check and award badges
    checkBadges(user) {
        const correctAttempts = user.quizAttempts.filter(a => a.isCorrect).length;
        const completedLessons = Object.values(user.progress)
            .reduce((sum, p) => sum + p.lessonsCompleted.length, 0);

        this.badges.forEach(badge => {
            if (user.badges.includes(badge.id)) return;

            let earned = false;
            const req = badge.requirement;

            switch (req.type) {
                case 'lessons':
                    earned = completedLessons >= req.count;
                    break;
                case 'topic_complete':
                    earned = user.progress[req.topic]?.status === 'completed';
                    break;
                case 'errors_found':
                    earned = correctAttempts >= req.count;
                    break;
                case 'streak':
                    earned = (user.bestStreak || 0) >= req.count;
                    break;
                case 'pages_visited':
                    earned = (user.pagesVisited?.length || 0) >= req.count;
                    break;
                case 'sandbox_uses':
                    earned = (user.sandboxUses || 0) >= req.count;
                    break;
            }

            if (earned) {
                user.badges.push(badge.id);
                this.showBadgeNotification(badge);
            }
        });

        this.saveUser(user);
    },

    // Track page visits for Explorer badge
    trackPageVisit() {
        const user = this.getUser();
        if (!user) return;

        // Netlify also serves pages without .html, so count both as one page
        const currentPage = (window.location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');

        user.pagesVisited = [...new Set((user.pagesVisited || []).map(page => page.replace(/\.html$/, '')))];

        if (!user.pagesVisited.includes(currentPage)) {
            user.pagesVisited.push(currentPage);
            this.saveUser(user);
            this.checkBadges(user);
        }
    },

    // Count consecutive days with a visit, for the dashboard
    trackDailyStreak() {
        const user = this.getUser();
        if (!user) return;

        const dayKey = date => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
        const now = new Date();
        const today = dayKey(now);
        if (user.lastActiveDay === today) return;

        const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
        user.dayStreak = user.lastActiveDay === yesterday ? (user.dayStreak || 0) + 1 : 1;
        user.lastActiveDay = today;
        this.saveUser(user);
    },

    // Increment sandbox usage counter
    incrementSandboxUse() {
        const user = this.getUser();
        user.sandboxUses = (user.sandboxUses || 0) + 1;
        this.saveUser(user);
        this.checkBadges(user);
    },

    // Show badge notification
    showBadgeNotification(badge) {
        const notification = document.createElement('div');
        notification.className = 'fixed top-24 right-4 glass-card p-4 z-50 animate-slideIn';
        notification.innerHTML = `
            <div class="flex items-center gap-3">
                <span class="text-3xl">${badge.icon}</span>
                <div>
                    <div class="font-bold text-accent">Badge Earned!</div>
                    <div class="text-sm">${badge.name}</div>
                </div>
            </div>
        `;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100px)';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    },

    // Get badge by ID
    getBadge(id) {
        return this.badges.find(b => b.id === id);
    },

    // Reset user data (for testing)
    resetUser() {
        localStorage.removeItem('calcnav_user');
        return this.init();
    }
};

// Initialize app on page load
document.addEventListener('DOMContentLoaded', () => {
    CalcNav.init();
    console.log('🧭 Calculus Navigator initialized');
});

// Add smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const href = this.getAttribute('href');
        // A bare "#" is not a valid selector and would throw
        const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});
