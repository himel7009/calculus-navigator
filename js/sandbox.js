/**
 * Visual Sandbox - Interactive Graphing
 * Uses Chart.js for function visualization with point tracking
 */

let chart = null;
let currentGraph = 'parabola';
let currentX = 0;
let showTangent = false;

// Graph configurations
const graphConfigs = {
    parabola: {
        name: 'Parabola',
        formula: 'f(x) = x²',
        fn: x => x * x,
        derivative: x => 2 * x,
        derivativeFormula: "f'(x) = 2x",
        integral: "∫f(x)dx = x³/3 + C",
        description: "A parabola opens upward. The output grows quadratically as x moves away from zero. This shape appears in projectile motion and optimization problems.",
        calculusExplanation: "The derivative tells us the slope at any point. At x = 0, the slope is 0 (minimum point).",
        color: 'rgba(99, 102, 241, 1)',
        bgColor: 'rgba(99, 102, 241, 0.1)'
    },
    cubic: {
        name: 'Cubic',
        formula: 'f(x) = x³',
        fn: x => x * x * x,
        derivative: x => 3 * x * x,
        derivativeFormula: "f'(x) = 3x²",
        integral: "∫f(x)dx = x⁴/4 + C",
        description: "A cubic function has an S-shape, crossing through the origin. It grows faster than quadratic for large x values.",
        calculusExplanation: "The derivative is always non-negative (3x² ≥ 0), meaning the function is always increasing or flat at x = 0.",
        color: 'rgba(16, 185, 129, 1)',
        bgColor: 'rgba(16, 185, 129, 0.1)'
    },
    sine: {
        name: 'Sine Wave',
        formula: 'f(x) = sin(x)',
        fn: x => Math.sin(x),
        derivative: x => Math.cos(x),
        derivativeFormula: "f'(x) = cos(x)",
        integral: "∫f(x)dx = -cos(x) + C",
        description: "The sine wave oscillates between -1 and 1. It's fundamental in physics, describing waves, sound, and periodic motion.",
        calculusExplanation: "The derivative of sine is cosine. Where sine reaches its peak (max/min), the slope (cos) is zero.",
        color: 'rgba(245, 158, 11, 1)',
        bgColor: 'rgba(245, 158, 11, 0.1)'
    },
    exponential: {
        name: 'Exponential',
        formula: 'f(x) = eˣ',
        fn: x => Math.exp(x),
        derivative: x => Math.exp(x),
        derivativeFormula: "f'(x) = eˣ",
        integral: "∫f(x)dx = eˣ + C",
        description: "Exponential growth! The function equals its own derivative. Used in population growth, compound interest, and radioactive decay.",
        calculusExplanation: "The unique property of eˣ: it equals its own derivative! The slope at any point equals the height at that point.",
        color: 'rgba(239, 68, 68, 1)',
        bgColor: 'rgba(239, 68, 68, 0.1)'
    }
};

document.addEventListener('DOMContentLoaded', () => {
    initSandbox();
    CalcNav.incrementSandboxUse();
});

function initSandbox() {
    // Initialize chart
    createChart();

    // Setup graph type buttons
    setupGraphButtons();

    // Setup slider
    setupSlider();

    // Setup tangent toggle
    setupTangentToggle();

    // Update info panel
    updateInfoPanel();
}

function createChart() {
    const ctx = document.getElementById('graphCanvas').getContext('2d');
    const config = graphConfigs[currentGraph];

    // Generate data points
    const { labels, data, pointData } = generateGraphData(config.fn);

    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: config.name,
                    data: data,
                    borderColor: config.color,
                    backgroundColor: config.bgColor,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0
                },
                {
                    label: 'Current Point',
                    data: pointData,
                    borderColor: '#f59e0b',
                    backgroundColor: '#f59e0b',
                    borderWidth: 0,
                    pointRadius: 10,
                    pointHoverRadius: 12,
                    showLine: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 300
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    enabled: true,
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#94a3b8',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: false
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    position: 'center',
                    min: -5,
                    max: 5,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawTicks: false
                    },
                    ticks: {
                        color: '#94a3b8',
                        stepSize: 1
                    }
                },
                y: {
                    type: 'linear',
                    position: 'center',
                    min: -10,
                    max: 10,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawTicks: false
                    },
                    ticks: {
                        color: '#94a3b8',
                        stepSize: 2
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

function generateGraphData(fn) {
    const labels = [];
    const data = [];
    const pointData = [];

    // Generate main curve
    for (let x = -5; x <= 5; x += 0.1) {
        const y = fn(x);
        labels.push(x.toFixed(1));
        data.push({ x: x, y: Math.max(-10, Math.min(10, y)) }); // Clamp values
    }

    // Generate current point
    const currentY = fn(currentX);
    for (let x = -5; x <= 5; x += 0.1) {
        if (Math.abs(x - currentX) < 0.05) {
            pointData.push({ x: currentX, y: currentY });
        } else {
            pointData.push(null);
        }
    }

    return { labels, data, pointData };
}

function updateChart() {
    const config = graphConfigs[currentGraph];
    const { data, pointData } = generateGraphData(config.fn);

    // Update main curve
    chart.data.datasets[0].data = data;
    chart.data.datasets[0].borderColor = config.color;
    chart.data.datasets[0].backgroundColor = config.bgColor;
    chart.data.datasets[0].label = config.name;

    // Update point
    chart.data.datasets[1].data = pointData;

    // Handle tangent line
    if (showTangent) {
        addTangentLine(config);
    } else {
        // Remove tangent if exists
        if (chart.data.datasets.length > 2) {
            chart.data.datasets.pop();
        }
    }

    chart.update('none');

    // Update point values
    const y = config.fn(currentX);
    document.getElementById('x-value').textContent = currentX.toFixed(2);
    document.getElementById('y-value').textContent = y.toFixed(2);
}

function addTangentLine(config) {
    const y = config.fn(currentX);
    const slope = config.derivative(currentX);

    // Calculate tangent line points (y - y1 = m(x - x1))
    const tangentData = [];
    for (let x = currentX - 2; x <= currentX + 2; x += 0.1) {
        const tangentY = slope * (x - currentX) + y;
        tangentData.push({ x: x, y: Math.max(-10, Math.min(10, tangentY)) });
    }

    // Add or update tangent dataset
    if (chart.data.datasets.length > 2) {
        chart.data.datasets[2].data = tangentData;
    } else {
        chart.data.datasets.push({
            label: 'Tangent Line',
            data: tangentData,
            borderColor: 'rgba(239, 68, 68, 0.8)',
            borderWidth: 2,
            borderDash: [5, 5],
            fill: false,
            pointRadius: 0,
            tension: 0
        });
    }
}

function setupGraphButtons() {
    const buttons = document.querySelectorAll('[data-graph]');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            currentGraph = btn.dataset.graph;
            updateChart();
            updateInfoPanel();
            CalcNav.incrementSandboxUse();
        });
    });
}

function setupSlider() {
    const slider = document.getElementById('x-slider');
    const sliderValue = document.getElementById('slider-value');

    slider.addEventListener('input', (e) => {
        currentX = parseFloat(e.target.value);
        sliderValue.textContent = `x = ${currentX.toFixed(1)}`;
        updateChart();
        updateCalculusExplanation();
    });
}

function setupTangentToggle() {
    const toggle = document.getElementById('show-tangent');
    toggle.addEventListener('change', (e) => {
        showTangent = e.target.checked;
        updateChart();
    });
}

function updateInfoPanel() {
    const config = graphConfigs[currentGraph];

    document.getElementById('function-formula').textContent = config.formula;
    document.getElementById('function-description').textContent = config.description;
    document.getElementById('derivative-formula').textContent = config.derivativeFormula;
    document.getElementById('integral-formula').textContent = config.integral;
    document.getElementById('calculus-explanation').textContent = config.calculusExplanation;
}

function updateCalculusExplanation() {
    const config = graphConfigs[currentGraph];
    const slope = config.derivative(currentX);
    const y = config.fn(currentX);

    let explanation = '';

    switch (currentGraph) {
        case 'parabola':
            if (Math.abs(currentX) < 0.1) {
                explanation = "At x ≈ 0, the slope is nearly 0. This is the minimum point of the parabola!";
            } else if (currentX > 0) {
                explanation = `At x = ${currentX.toFixed(1)}, the slope is ${slope.toFixed(2)} (positive, going up).`;
            } else {
                explanation = `At x = ${currentX.toFixed(1)}, the slope is ${slope.toFixed(2)} (negative, going down).`;
            }
            break;
        case 'cubic':
            explanation = `At x = ${currentX.toFixed(1)}, the slope is ${slope.toFixed(2)}. Notice it's always ≥ 0!`;
            break;
        case 'sine':
            if (Math.abs(slope) < 0.1) {
                explanation = "The slope is near 0 — this is a peak or trough of the wave!";
            } else {
                explanation = `At x = ${currentX.toFixed(1)}, slope = cos(${currentX.toFixed(1)}) ≈ ${slope.toFixed(2)}`;
            }
            break;
        case 'exponential':
            explanation = `At x = ${currentX.toFixed(1)}: y = ${y.toFixed(2)} and slope = ${slope.toFixed(2)}. They're equal!`;
            break;
    }

    document.getElementById('calculus-explanation').textContent = explanation;
}
