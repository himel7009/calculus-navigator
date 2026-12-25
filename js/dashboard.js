/**
 * Dashboard - Command Center Logic
 * Renders user progress, badges, and current mission
 */

document.addEventListener('DOMContentLoaded', () => {
    initDashboard();
});

// Redraw when saved progress arrives from the account
window.addEventListener('calcnav:progress', initDashboard);

function initDashboard() {
    const user = CalcNav.getUser();
    if (!user) {
        console.error('User not found');
        return;
    }

    renderUserInfo(user);
    renderProgressRadar(user);
    renderCurrentMission(user);
    renderBadges(user);
    renderTopicProgress(user);
    renderStats(user);
}

// Render user name and welcome message
function renderUserInfo(user) {
    const userName = document.getElementById('user-name');
    const welcomeMsg = document.getElementById('welcome-message');
    const userMenu = document.getElementById('user-menu');

    if (userName) {
        userName.textContent = user.name === 'Navigator' ? 'Navigator' : `Navigator ${user.name}`;
    }

    if (welcomeMsg) {
        const completion = CalcNav.getOverallCompletion();
        if (completion === 0) {
            welcomeMsg.textContent = "Ready to begin your calculus adventure?";
        } else if (completion < 30) {
            welcomeMsg.textContent = "Great start! Keep exploring the world of calculus.";
        } else if (completion < 70) {
            welcomeMsg.textContent = "You're making excellent progress, Navigator!";
        } else if (completion < 100) {
            welcomeMsg.textContent = "Almost there! The finish line is in sight!";
        } else {
            welcomeMsg.textContent = "🎉 Congratulations! You've conquered calculus!";
        }
    }

    if (userMenu) {
        const initial = user.name.charAt(0).toUpperCase();
        userMenu.innerHTML = `
            <span class="text-sm text-gray-400 hidden sm:inline" id="nav-user-name"></span>
            <div class="w-8 h-8 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center text-sm font-bold" id="nav-user-avatar"></div>
            <button onclick="Auth.logout()" class="text-sm text-gray-400 hover:text-red-400 transition-colors flex items-center gap-1" title="Logout">
                🚪 <span class="hidden sm:inline">Logout</span>
            </button>
        `;
        // Names are typed by people, so set them as text, never as HTML
        document.getElementById('nav-user-name').textContent = user.name;
        document.getElementById('nav-user-avatar').textContent = initial;
    }
}

// Render the circular progress chart
function renderProgressRadar(user) {
    const progressRing = document.getElementById('progress-ring');
    const progressPercent = document.getElementById('progress-percent');

    if (!progressRing || !progressPercent) return;

    const completion = CalcNav.getOverallCompletion();
    const circumference = 2 * Math.PI * 65; // radius = 65
    const offset = circumference - (completion / 100) * circumference;

    // Animate the progress ring
    setTimeout(() => {
        progressRing.style.strokeDashoffset = offset;
    }, 100);

    // Animate the percentage number
    animateValue(progressPercent, 0, completion, 1000);
}

// Animate a number from start to end
function animateValue(element, start, end, duration) {
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const value = Math.floor(start + (end - start) * easeOutQuart(progress));
        element.textContent = value;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// Easing function for smooth animation
function easeOutQuart(x) {
    return 1 - Math.pow(1 - x, 4);
}

// Render current mission based on user progress
function renderCurrentMission(user) {
    const missionIcon = document.getElementById('mission-icon');
    const missionTopic = document.getElementById('mission-topic');
    const missionTitle = document.getElementById('mission-title');
    const missionDesc = document.getElementById('mission-desc');
    const missionBtn = document.getElementById('mission-btn');

    const missions = {
        limits: {
            icon: '🎢',
            topic: 'LIMITS',
            title: 'Introduction to Limits',
            desc: 'Learn what limits are and why they\'re fundamental to calculus.',
            btnText: '🚀 Start Mission'
        },
        derivatives: {
            icon: '🚀',
            topic: 'DERIVATIVES',
            title: 'Understanding Derivatives',
            desc: 'Discover how derivatives help us understand rates of change.',
            btnText: '🚀 Continue Journey'
        },
        integrals: {
            icon: '🧠',
            topic: 'INTEGRALS',
            title: 'Mastering Integrals',
            desc: 'Learn to find areas and accumulate quantities with integrals.',
            btnText: '🚀 Final Challenge'
        }
    };

    // Find current active topic
    let currentTopic = 'limits';
    for (const [topic, data] of Object.entries(user.progress)) {
        if (data.status === 'active') {
            currentTopic = topic;
            break;
        }
    }

    // Check if all complete
    const allComplete = Object.values(user.progress).every(p => p.status === 'completed');

    if (allComplete) {
        if (missionIcon) missionIcon.textContent = '🏆';
        if (missionTopic) missionTopic.textContent = 'COMPLETED';
        if (missionTitle) missionTitle.textContent = 'All Missions Complete!';
        if (missionDesc) missionDesc.textContent = 'Congratulations! You\'ve mastered all calculus topics. Keep practicing to maintain your skills!';
        if (missionBtn) {
            missionBtn.textContent = '🔍 Practice Mode';
            missionBtn.href = 'practice.html';
        }
    } else {
        const mission = missions[currentTopic];
        if (missionIcon) missionIcon.textContent = mission.icon;
        if (missionTopic) missionTopic.textContent = mission.topic;
        if (missionTitle) missionTitle.textContent = mission.title;
        if (missionDesc) missionDesc.textContent = mission.desc;
        if (missionBtn) missionBtn.textContent = mission.btnText;
    }
}

// Render all badges (earned and locked)
function renderBadges(user) {
    const container = document.getElementById('badges-container');
    const badgesCount = document.getElementById('badges-count');

    if (!container) return;

    const earnedCount = user.badges.length;
    const totalCount = CalcNav.badges.length;

    if (badgesCount) {
        badgesCount.textContent = `${earnedCount}/${totalCount} earned`;
    }

    container.innerHTML = CalcNav.badges.map(badge => {
        const isEarned = user.badges.includes(badge.id);
        return `
            <div class="badge-item ${isEarned ? 'earned' : 'locked'}" title="${badge.description}">
                <span>${badge.icon}</span>
                <div class="badge-tooltip">
                    <strong>${badge.name}</strong><br>
                    ${badge.description}
                </div>
            </div>
        `;
    }).join('');
}

// Render topic progress bars
function renderTopicProgress(user) {
    const topics = ['limits', 'derivatives', 'integrals'];

    topics.forEach(topic => {
        const bar = document.getElementById(`${topic}-bar`);
        const percent = document.getElementById(`${topic}-percent`);
        const status = document.getElementById(`${topic}-status`);

        const progress = user.progress[topic];

        if (bar) {
            setTimeout(() => {
                bar.style.width = `${progress.completion}%`;
            }, 300);
        }

        if (percent) {
            animateValue(percent, 0, progress.completion, 800);
        }

        if (status) {
            const statusText = progress.status.charAt(0).toUpperCase() + progress.status.slice(1);
            status.textContent = statusText;

            // Add color based on status
            status.classList.remove('text-emerald-400', 'text-accent', 'text-gray-500');
            if (progress.status === 'completed') {
                status.classList.add('text-emerald-400');
            } else if (progress.status === 'active') {
                status.classList.add('text-accent');
            } else {
                status.classList.add('text-gray-500');
            }
        }
    });
}

// Render quick stats
function renderStats(user) {
    const statLessons = document.getElementById('stat-lessons');
    const statScore = document.getElementById('stat-score');
    const statBadges = document.getElementById('stat-badges');

    const streakCount = document.getElementById('streak-count');
    if (streakCount) streakCount.textContent = user.dayStreak || 0;

    const totalLessons = Object.values(user.progress)
        .reduce((sum, p) => sum + p.lessonsCompleted.length, 0);

    if (statLessons) animateValue(statLessons, 0, totalLessons, 600);
    if (statScore) animateValue(statScore, 0, user.totalScore, 800);
    if (statBadges) animateValue(statBadges, 0, user.badges.length, 400);
}
