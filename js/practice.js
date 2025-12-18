/**
 * Practice Mode - Error Detective Logic
 * Handles problem loading, step selection, and validation
 */

// Problems data (embedded for simplicity, could also fetch from JSON)
let problemsData = [];
let currentProblemIndex = 0;
let currentTopic = 'all';
let filteredProblems = [];
let streak = 0;
let hasAnswered = false;

document.addEventListener('DOMContentLoaded', async () => {
    await loadProblems();
    initPractice();
});

// Load problems from JSON file
async function loadProblems() {
    try {
        const response = await fetch('data/problems.json');
        const data = await response.json();
        problemsData = data.problems;
        filteredProblems = [...problemsData];
    } catch (error) {
        console.error('Failed to load problems:', error);
        // Fallback to embedded data if fetch fails
        problemsData = getEmbeddedProblems();
        filteredProblems = [...problemsData];
    }
}

// Fallback embedded problems
function getEmbeddedProblems() {
    return [
        {
            id: "lim_001",
            topic: "limits",
            difficulty: "easy",
            title: "Basic Limit Evaluation",
            question: "Find the limit as x approaches 2:",
            steps: [
                { step: 1, content: "lim(x→2) (x² - 4)/(x - 2)", isError: false },
                { step: 2, content: "= lim(x→2) (x + 2)(x - 2)/(x - 2)", isError: false },
                { step: 3, content: "= lim(x→2) (x + 2)", isError: false },
                { step: 4, content: "= 2 + 2 = 5", isError: true }
            ],
            errorStepIndex: 4,
            explanation: "Arithmetic error! 2 + 2 = 4, not 5. The correct answer is 4."
        },
        {
            id: "lim_002",
            topic: "limits",
            difficulty: "easy",
            title: "Direct Substitution",
            question: "Evaluate the limit:",
            steps: [
                { step: 1, content: "lim(x→3) (x² + 1)", isError: false },
                { step: 2, content: "= 3² + 1", isError: false },
                { step: 3, content: "= 6 + 1 = 7", isError: true }
            ],
            errorStepIndex: 3,
            explanation: "3² = 9, not 6. The correct answer is 9 + 1 = 10."
        },
        {
            id: "der_001",
            topic: "derivatives",
            difficulty: "easy",
            title: "Power Rule Application",
            question: "Find the derivative of f(x) = x³:",
            steps: [
                { step: 1, content: "f(x) = x³", isError: false },
                { step: 2, content: "f'(x) = 3x²", isError: false },
                { step: 3, content: "Wait, let me recalculate...", isError: false },
                { step: 4, content: "f'(x) = 3x³", isError: true }
            ],
            errorStepIndex: 4,
            explanation: "Step 2 was correct! d/dx(x³) = 3x². The student changed the correct answer incorrectly."
        }
    ];
}

function initPractice() {
    // Update score display
    updateScoreDisplay();

    // Setup topic filter
    setupTopicFilter();

    // Setup hint button
    document.getElementById('hint-btn').addEventListener('click', showHint);

    // Setup next button
    document.getElementById('next-btn').addEventListener('click', nextProblem);

    // Setup restart button
    document.getElementById('restart-btn')?.addEventListener('click', restartPractice);

    // Check URL for topic parameter
    const urlParams = new URLSearchParams(window.location.search);
    const topicParam = urlParams.get('topic');
    if (topicParam && ['limits', 'derivatives', 'integrals'].includes(topicParam)) {
        filterByTopic(topicParam);
    }

    // Load first problem
    loadProblem();
}

function setupTopicFilter() {
    const filterBtns = document.querySelectorAll('#topic-filter .control-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterByTopic(btn.dataset.topic);
        });
    });
}

function filterByTopic(topic) {
    currentTopic = topic;
    currentProblemIndex = 0;

    if (topic === 'all') {
        filteredProblems = [...problemsData];
    } else {
        filteredProblems = problemsData.filter(p => p.topic === topic);
    }

    // Update active button
    const filterBtns = document.querySelectorAll('#topic-filter .control-btn');
    filterBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.topic === topic);
    });

    // Show problem card, hide completion
    document.getElementById('problem-card').classList.remove('hidden');
    document.getElementById('completion-card').classList.add('hidden');

    loadProblem();
}

function loadProblem() {
    if (filteredProblems.length === 0) {
        showNoProblem();
        return;
    }

    if (currentProblemIndex >= filteredProblems.length) {
        showCompletion();
        return;
    }

    const problem = filteredProblems[currentProblemIndex];
    hasAnswered = false;

    // Update UI
    document.getElementById('problem-topic').textContent = problem.topic.toUpperCase();
    document.getElementById('problem-difficulty').textContent =
        problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1);
    document.getElementById('problem-title').textContent = problem.title;
    document.getElementById('problem-question').textContent = problem.question;

    // Update progress
    updateProgress();

    // Render steps
    renderSteps(problem);

    // Hide feedback and next button
    document.getElementById('feedback').classList.remove('show', 'success', 'error');
    document.getElementById('next-btn').style.display = 'none';
    document.getElementById('hint-btn').style.display = 'inline-flex';
}

function renderSteps(problem) {
    const container = document.getElementById('step-list');
    container.innerHTML = problem.steps.map(step => `
        <div class="step-item" data-step="${step.step}">
            <div class="step-number">${step.step}</div>
            <div class="step-content">${step.content}</div>
        </div>
    `).join('');

    // Add click handlers
    container.querySelectorAll('.step-item').forEach(item => {
        item.addEventListener('click', () => selectStep(item, problem));
    });
}

function selectStep(stepElement, problem) {
    if (hasAnswered) return;

    // Remove previous selection
    document.querySelectorAll('.step-item').forEach(item => {
        item.classList.remove('selected');
    });

    // Add selection to clicked step
    stepElement.classList.add('selected');

    const selectedStep = parseInt(stepElement.dataset.step);
    checkAnswer(selectedStep, problem);
}

function checkAnswer(selectedStep, problem) {
    hasAnswered = true;
    const isCorrect = selectedStep === problem.errorStepIndex;
    const feedback = document.getElementById('feedback');
    const feedbackIcon = document.getElementById('feedback-icon');
    const feedbackTitle = document.getElementById('feedback-title');
    const feedbackText = document.getElementById('feedback-text');

    // Update step styles
    document.querySelectorAll('.step-item').forEach(item => {
        const step = parseInt(item.dataset.step);
        if (step === problem.errorStepIndex) {
            item.classList.add('correct');
            item.classList.remove('selected');
        } else if (step === selectedStep && !isCorrect) {
            item.classList.add('wrong');
        }
    });

    if (isCorrect) {
        streak++;
        CalcNav.recordQuizAttempt(problem.id, true);

        feedbackIcon.textContent = '✅';
        feedbackTitle.textContent = 'Excellent Detective Work!';
        feedbackText.textContent = problem.explanation;
        feedback.classList.remove('error');
        feedback.classList.add('success', 'show');

        // Update topic progress
        updateTopicProgress(problem.topic);
    } else {
        streak = 0;
        CalcNav.recordQuizAttempt(problem.id, false);

        feedbackIcon.textContent = '❌';
        feedbackTitle.textContent = 'Not quite right...';
        feedbackText.textContent = `The error was in Step ${problem.errorStepIndex}. ${problem.explanation}`;
        feedback.classList.remove('success');
        feedback.classList.add('error', 'show');
    }

    // Update streak display
    document.getElementById('streak').textContent = streak;
    updateScoreDisplay();

    // Show next button, hide hint
    document.getElementById('next-btn').style.display = 'inline-flex';
    document.getElementById('hint-btn').style.display = 'none';
}

function updateTopicProgress(topic) {
    const user = CalcNav.getUser();
    const progress = user.progress[topic];

    // Each correct quiz answer adds 10% (max 100%)
    const newCompletion = Math.min(100, progress.completion + 10);
    CalcNav.updateProgress(topic, newCompletion);
}

function showHint() {
    const problem = filteredProblems[currentProblemIndex];
    const errorStep = problem.steps.find(s => s.isError);

    // Highlight steps that are NOT the error (process of elimination)
    const hints = [
        "Look carefully at the arithmetic...",
        "Check if the formulas are applied correctly...",
        "Is there a sign error somewhere?",
        "The error is likely a simple calculation mistake."
    ];

    const randomHint = hints[Math.floor(Math.random() * hints.length)];

    // Show hint in a temporary notification
    const notification = document.createElement('div');
    notification.className = 'fixed top-24 right-4 glass-card p-4 z-50';
    notification.innerHTML = `
        <div class="flex items-center gap-3">
            <span class="text-2xl">💡</span>
            <div>
                <div class="font-bold text-accent">Hint</div>
                <div class="text-sm">${randomHint}</div>
            </div>
        </div>
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100px)';
        notification.style.transition = 'all 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function nextProblem() {
    currentProblemIndex++;
    loadProblem();
}

function updateProgress() {
    const total = filteredProblems.length;
    const current = currentProblemIndex + 1;
    const percent = (current / total) * 100;

    document.getElementById('problem-counter').textContent = `${current} / ${total}`;
    document.getElementById('progress-bar').style.width = `${percent}%`;
}

function updateScoreDisplay() {
    const user = CalcNav.getUser();
    document.getElementById('score').textContent = user.totalScore;
}

function showCompletion() {
    document.getElementById('problem-card').classList.add('hidden');
    document.getElementById('completion-card').classList.remove('hidden');
}

function showNoProblem() {
    document.getElementById('problem-title').textContent = 'No problems available';
    document.getElementById('problem-question').textContent = 'Select a different topic or check back later!';
    document.getElementById('step-list').innerHTML = '';
}

function restartPractice() {
    currentProblemIndex = 0;
    streak = 0;
    document.getElementById('streak').textContent = '0';

    // Shuffle problems for variety
    filteredProblems = filteredProblems.sort(() => Math.random() - 0.5);

    document.getElementById('problem-card').classList.remove('hidden');
    document.getElementById('completion-card').classList.add('hidden');

    loadProblem();
}
