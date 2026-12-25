/**
 * Skill Tree - Visual Roadmap Logic
 * Renders the node-based skill tree with unlock progression
 */

document.addEventListener('DOMContentLoaded', () => {
    initSkillTree();
});

// Topic data with lessons
const topicsData = {
    integrals: {
        id: 'integrals',
        name: 'Integrals',
        icon: '🧠',
        description: 'Calculate areas and accumulated quantities',
        gradient: 'from-emerald-500 to-cyan-500',
        lessons: [
            { id: 'int_1', name: 'What is Integration?', duration: '10 min' },
            { id: 'int_2', name: 'Basic Antiderivatives', duration: '15 min' },
            { id: 'int_3', name: 'Definite Integrals', duration: '20 min' },
            { id: 'int_4', name: 'Area Under Curves', duration: '15 min' }
        ]
    },
    derivatives: {
        id: 'derivatives',
        name: 'Derivatives',
        icon: '🚀',
        description: 'Master rates of change and slopes',
        gradient: 'from-primary to-secondary',
        lessons: [
            { id: 'der_1', name: 'What is a Derivative?', duration: '10 min' },
            { id: 'der_2', name: 'Power Rule', duration: '12 min' },
            { id: 'der_3', name: 'Chain Rule', duration: '18 min' },
            { id: 'der_4', name: 'Applications', duration: '15 min' }
        ]
    },
    limits: {
        id: 'limits',
        name: 'Limits',
        icon: '🎢',
        description: 'Understand approaching values',
        gradient: 'from-accent to-orange-500',
        lessons: [
            { id: 'lim_1', name: 'Introduction to Limits', duration: '8 min' },
            { id: 'lim_2', name: 'One-Sided Limits', duration: '10 min' },
            { id: 'lim_3', name: 'Limits at Infinity', duration: '12 min' },
            { id: 'lim_4', name: 'Continuity', duration: '15 min' }
        ]
    }
};

function initSkillTree() {
    const user = CalcNav.getUser();
    if (!user) return;

    renderSkillTree(user);
    renderProgressSummary(user);
}

// Redraw when saved progress arrives from the account
window.addEventListener('calcnav:progress', initSkillTree);

function renderSkillTree(user) {
    const container = document.getElementById('skill-tree');
    if (!container) return;

    // Order: limits (first) -> derivatives (second) -> integrals (third)
    const topicsOrder = ['limits', 'derivatives', 'integrals'];

    container.innerHTML = topicsOrder.map((topicId, index) => {
        const topic = topicsData[topicId];
        const progress = user.progress[topicId];
        const statusClass = progress.status;

        // Determine connector status
        const nextTopic = topicsOrder[index + 1];
        let connectorClass = '';
        if (nextTopic) {
            const nextProgress = user.progress[nextTopic];
            if (progress.status === 'completed') {
                connectorClass = 'completed';
            } else if (progress.status === 'active') {
                connectorClass = 'active';
            }
        }

        // Build the card HTML
        let cardHTML = `
            <div class="skill-card glass-card ${statusClass}" data-topic="${topicId}">
                <div class="skill-header">
                    <div class="skill-icon-wrapper bg-gradient-to-br ${topic.gradient}">
                        ${topic.icon}
                    </div>
                    <div class="skill-info">
                        <h3 class="skill-title">${topic.name}</h3>
                        <p class="skill-desc">${topic.description}</p>
                        <!-- Inline progress bar -->
                        <div class="flex items-center gap-3 mt-2">
                            <div class="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                                <div class="h-full bg-gradient-to-r ${topic.gradient} transition-all duration-500" 
                                     style="width: ${progress.completion}%"></div>
                            </div>
                            <span class="text-sm font-bold w-12 text-right">${progress.completion}%</span>
                        </div>
                    </div>
                    <div class="skill-progress-section">
                        <span class="skill-status-badge ${statusClass}">${getStatusLabel(statusClass)}</span>
                    </div>
                </div>
                
                <!-- Lessons Grid -->
                <div class="skill-lessons">
                    ${topic.lessons.map(lesson => {
            const isCompleted = progress.lessonsCompleted.includes(lesson.id);
            const isLocked = progress.status === 'locked';
            const lessonClass = isLocked ? 'locked' : (isCompleted ? 'completed' : '');

            return `
                            <div class="lesson-chip ${lessonClass}" data-lesson="${lesson.id}">
                                <span>${isCompleted ? '✅' : (isLocked ? '🔒' : '⭕')}</span>
                                <span class="flex-1 truncate">${lesson.name}</span>
                                <span class="lesson-duration">${lesson.duration}</span>
                            </div>
                        `;
        }).join('')}
                </div>
                
                <!-- Action Button -->
                <div class="skill-action">
                    ${renderActionButton(progress, topicId)}
                </div>
            </div>
        `;

        // Add connector between nodes (except after last)
        if (nextTopic) {
            cardHTML += `
                <div class="connector-line">
                    <div class="connector-arrow ${connectorClass}">↓</div>
                </div>
            `;
        }

        return cardHTML;
    }).join('');

    // Add click handlers for lesson items
    addLessonClickHandlers(user);
}

function getStatusLabel(status) {
    switch (status) {
        case 'completed': return '✨ Mastered';
        case 'active': return '🔥 Active';
        case 'locked': return '🔒 Locked';
        default: return status;
    }
}

function renderActionButton(progress, topicId) {
    if (progress.status === 'locked') {
        return `
            <button class="w-full py-3 px-4 bg-gray-700/50 text-gray-500 rounded-xl cursor-not-allowed flex items-center justify-center gap-2" disabled>
                🔒 Complete previous topic to unlock
            </button>
        `;
    } else if (progress.status === 'completed') {
        return `
            <a href="practice.html?topic=${topicId}" class="block w-full py-3 px-4 bg-emerald-500/20 text-emerald-400 rounded-xl text-center hover:bg-emerald-500/30 transition-colors flex items-center justify-center gap-2">
                🔄 Review & Practice
            </a>
        `;
    } else {
        return `
            <a href="practice.html?topic=${topicId}" class="block w-full py-3 px-4 bg-gradient-to-r from-primary to-secondary text-white rounded-xl text-center hover:opacity-90 transition-opacity flex items-center justify-center gap-2 font-semibold">
                🚀 Continue Learning
            </a>
        `;
    }
}

function addLessonClickHandlers(user) {
    document.querySelectorAll('.lesson-chip:not(.locked)').forEach(item => {
        item.style.cursor = 'pointer';
        item.addEventListener('click', () => {
            const lessonId = item.dataset.lesson;
            const topicNode = item.closest('.skill-card');
            const topicId = topicNode.dataset.topic;

            // Toggle lesson completion (for demo)
            toggleLessonCompletion(topicId, lessonId);
        });
    });
}

function toggleLessonCompletion(topicId, lessonId) {
    const user = CalcNav.getUser();
    const progress = user.progress[topicId];

    if (progress.lessonsCompleted.includes(lessonId)) {
        // Remove completion
        progress.lessonsCompleted = progress.lessonsCompleted.filter(id => id !== lessonId);
    } else {
        // Add completion
        progress.lessonsCompleted.push(lessonId);
    }

    // Calculate new completion percentage
    const totalLessons = topicsData[topicId].lessons.length;
    const completedLessons = progress.lessonsCompleted.length;
    const lessonCompletion = Math.round((completedLessons / totalLessons) * 100);

    // Practice also earns completion, so unticking a lesson must not erase it
    const newCompletion = Math.max(lessonCompletion, progress.practice || 0);

    CalcNav.saveUser(user);
    CalcNav.updateProgress(topicId, newCompletion);

    // Re-render the tree
    const updatedUser = CalcNav.getUser();
    renderSkillTree(updatedUser);
    renderProgressSummary(updatedUser);
}

function renderProgressSummary(user) {
    const topicsCompleted = document.getElementById('topics-completed');
    const lessonsCompleted = document.getElementById('lessons-completed');

    const completedTopics = Object.values(user.progress).filter(p => p.status === 'completed').length;
    const completedLessons = Object.values(user.progress)
        .reduce((sum, p) => sum + p.lessonsCompleted.length, 0);

    if (topicsCompleted) topicsCompleted.textContent = completedTopics;
    if (lessonsCompleted) lessonsCompleted.textContent = completedLessons;
}
