// ==========================================
// NEON SNAKE GAME - JavaScript Game Logic
// ==========================================

// Game Configuration
const config = {
    gridSize: 20,
    initialSpeed: 250,  // Much slower start (increased from 150)
    speedIncrease: 8,   // Increase speed by 8ms per level (less aggressive)
    minSpeed: 60,       // Minimum speed cap to prevent being too fast
    canvasWidth: 500,
    canvasHeight: 400,
    minCanvasWidth: 200,
    minCanvasHeight: 160,
    foodCountForSpeedup: 5  // Speed up every 5 food pieces eaten
};

// Colors (Gradient Theme)
const colors = {
    snakeHead: '#9D4EDD',      // Purple
    snakeBody1: '#FF006E',      // Pink
    snakeBody2: '#FB5607',      // Orange
    snakeBody3: '#FFBE0B',      // Yellow
    food: '#FF0000',            // Red
    gridLine: 'rgba(0, 0, 0, 0.05)',
    background: '#90EE90'
};

// Game State
let gameState = {
    snake: [],
    food: null,
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    score: 0,
    highScore: 0,
    gameActive: false,
    gamePaused: false,
    gameSpeed: config.initialSpeed,
    foodEaten: 0,          // Track food eaten for difficulty
    level: 1,              // Current level
    lastSpeedupScore: 0    // Track when last speed increase happened
};

// DOM Elements
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const currentScoreDisplay = document.getElementById('currentScore');
const highScoreDisplay = document.getElementById('highScore');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resumeBtn = document.getElementById('resumeBtn');
const resetBtn = document.getElementById('resetBtn');
const gameOverModal = document.getElementById('gameOverModal');
const finalScoreDisplay = document.getElementById('finalScore');
const bestScoreDisplay = document.getElementById('bestScore');
const playAgainBtn = document.getElementById('playAgainBtn');

let gameLoopInterval = null;

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Initialize the game when the page loads
 */
function initGame() {
    loadHighScore();
    setupCanvasSize();
    resetGameState();
    drawGame();
    setupEventListeners();
    updateScoreDisplay();
}

/**
 * Setup canvas size based on screen size
 */
function setupCanvasSize() {
    const maxWidth = Math.min(window.innerWidth - 60, config.canvasWidth);
    const maxHeight = Math.min(window.innerHeight - 200, config.canvasHeight);
    
    canvas.width = Math.max(maxWidth, config.minCanvasWidth);
    canvas.height = Math.max(maxHeight, config.minCanvasHeight);
}

/**
 * Reset game to initial state
 */
function resetGameState() {
    const headX = Math.floor(canvas.width / config.gridSize / 2);
    const headY = Math.floor(canvas.height / config.gridSize / 2);
    
    gameState.snake = [
        { x: headX, y: headY },
        { x: headX - 1, y: headY },
        { x: headX - 2, y: headY }
    ];
    
    gameState.direction = { x: 1, y: 0 };
    gameState.nextDirection = { x: 1, y: 0 };
    gameState.score = 0;
    gameState.foodEaten = 0;
    gameState.level = 1;
    gameState.lastSpeedupScore = 0;
    gameState.gameActive = false;
    gameState.gamePaused = false;
    gameState.gameSpeed = config.initialSpeed;
    
    generateFood();
    updateScoreDisplay();
    updateButtonStates();
}

/**
 * Load high score from localStorage
 */
function loadHighScore() {
    const saved = localStorage.getItem('snakeHighScore');
    gameState.highScore = saved ? parseInt(saved) : 0;
    highScoreDisplay.textContent = gameState.highScore;
}

/**
 * Save high score to localStorage
 */
function saveHighScore() {
    localStorage.setItem('snakeHighScore', gameState.highScore);
    highScoreDisplay.textContent = gameState.highScore;
}

/**
 * Send high score to backend API
 */
async function updateHighScoreOnBackend(score) {
    try {
        const response = await fetch('/api/highscore', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ score: score })
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.updated) {
                gameState.highScore = data.highScore;
                saveHighScore();
            }
        }
    } catch (error) {
        console.log('Backend not available, using localStorage only');
    }
}

/**
 * Fetch high score from backend API
 */
async function loadHighScoreFromBackend() {
    try {
        const response = await fetch('/api/highscore');
        if (response.ok) {
            const data = await response.json();
            gameState.highScore = Math.max(gameState.highScore, data.highScore);
            highScoreDisplay.textContent = gameState.highScore;
        }
    } catch (error) {
        console.log('Backend not available, using localStorage only');
    }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Keyboard controls
    document.addEventListener('keydown', handleKeyPress);
    
    // Button controls
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', pauseGame);
    resumeBtn.addEventListener('click', resumeGame);
    resetBtn.addEventListener('click', resetGame);
    playAgainBtn.addEventListener('click', playAgain);
    
    // Window resize for responsive canvas
    window.addEventListener('resize', debounce(handleResize, 250));
}

/**
 * Handle keyboard input
 */
function handleKeyPress(event) {
    if (!gameState.gameActive || gameState.gamePaused) return;
    
    const key = event.key.toLowerCase();
    
    // Arrow keys
    if (key === 'arrowup' || key === 'w') {
        event.preventDefault();
        if (gameState.direction.y === 0) {
            gameState.nextDirection = { x: 0, y: -1 };
        }
    } else if (key === 'arrowdown' || key === 's') {
        event.preventDefault();
        if (gameState.direction.y === 0) {
            gameState.nextDirection = { x: 0, y: 1 };
        }
    } else if (key === 'arrowleft' || key === 'a') {
        event.preventDefault();
        if (gameState.direction.x === 0) {
            gameState.nextDirection = { x: -1, y: 0 };
        }
    } else if (key === 'arrowright' || key === 'd') {
        event.preventDefault();
        if (gameState.direction.x === 0) {
            gameState.nextDirection = { x: 1, y: 0 };
        }
    }
}

/**
 * Handle window resize
 */
function handleResize() {
    setupCanvasSize();
    drawGame();
}

/**
 * Debounce utility function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ==========================================
// GAME CONTROLS
// ==========================================

/**
 * Start the game
 */
function startGame() {
    if (gameState.gameActive) return;
    
    gameState.gameActive = true;
    gameState.gamePaused = false;
    updateButtonStates();
    gameLoopInterval = setInterval(gameLoop, gameState.gameSpeed);
}

/**
 * Pause the game
 */
function pauseGame() {
    if (!gameState.gameActive) return;
    gameState.gamePaused = true;
    clearInterval(gameLoopInterval);
    updateButtonStates();
}

/**
 * Resume the game
 */
function resumeGame() {
    if (!gameState.gameActive || !gameState.gamePaused) return;
    gameState.gamePaused = false;
    updateButtonStates();
    gameLoopInterval = setInterval(gameLoop, gameState.gameSpeed);
}

/**
 * Reset the game to initial state
 */
function resetGame() {
    clearInterval(gameLoopInterval);
    resetGameState();
    drawGame();
    gameOverModal.classList.add('hidden');
}

/**
 * Play again after game over
 */
function playAgain() {
    resetGame();
    startGame();
}

/**
 * Update button states based on game state
 */
function updateButtonStates() {
    const isActive = gameState.gameActive;
    const isPaused = gameState.gamePaused;
    
    startBtn.disabled = isActive;
    pauseBtn.disabled = !isActive || isPaused;
    resumeBtn.disabled = !isActive || !isPaused;
    resetBtn.disabled = false;
}

// ==========================================
// GAME LOGIC
// ==========================================

/**
 * Main game loop
 */
function gameLoop() {
    // Update direction
    gameState.direction = gameState.nextDirection;
    
    // Calculate new head position
    const head = gameState.snake[0];
    const cellWidth = canvas.width / config.gridSize;
    const cellHeight = canvas.height / config.gridSize;
    
    const newHead = {
        x: head.x + gameState.direction.x,
        y: head.y + gameState.direction.y
    };
    
    // Check for wall collision
    if (newHead.x < 0 || newHead.x >= config.gridSize || 
        newHead.y < 0 || newHead.y >= config.gridSize) {
        endGame();
        return;
    }
    
    // Check for self collision
    if (gameState.snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        endGame();
        return;
    }
    
    // Add new head
    gameState.snake.unshift(newHead);
    
    // Check if food eaten
    if (newHead.x === gameState.food.x && newHead.y === gameState.food.y) {
        eatFood();
    } else {
        // Remove tail if no food eaten
        gameState.snake.pop();
    }
    
    // Redraw game
    drawGame();
}

/**
 * Handle food consumption
 */
function eatFood() {
    gameState.score += 10;
    gameState.foodEaten += 1;
    updateScoreDisplay();
    
    // Increase difficulty every 5 food pieces eaten
    if (gameState.foodEaten % config.foodCountForSpeedup === 0) {
        gameState.level += 1;
        // Gradually increase speed (decrease milliseconds)
        if (gameState.gameSpeed > config.minSpeed) {
            gameState.gameSpeed -= config.speedIncrease;
            // Ensure we don't go below minimum
            if (gameState.gameSpeed < config.minSpeed) {
                gameState.gameSpeed = config.minSpeed;
            }
            clearInterval(gameLoopInterval);
            gameLoopInterval = setInterval(gameLoop, gameState.gameSpeed);
            
            // Visual feedback for level up
            console.log(`🎮 LEVEL UP! Level ${gameState.level} - Speed: ${gameState.gameSpeed}ms`);
        }
    }
    
    generateFood();
}

/**
 * Generate food at random position
 */
function generateFood() {
    let newFood;
    let isOnSnake = true;
    
    while (isOnSnake) {
        newFood = {
            x: Math.floor(Math.random() * config.gridSize),
            y: Math.floor(Math.random() * config.gridSize)
        };
        
        isOnSnake = gameState.snake.some(segment => 
            segment.x === newFood.x && segment.y === newFood.y
        );
    }
    
    gameState.food = newFood;
}

/**
 * End the game
 */
function endGame() {
    gameState.gameActive = false;
    clearInterval(gameLoopInterval);
    updateButtonStates();
    updateHighScoreOnBackend(gameState.score);
    showGameOverModal();
}

/**
 * Update score display
 */
function updateScoreDisplay() {
    currentScoreDisplay.textContent = gameState.score;
}

// ==========================================
// DRAWING AND RENDERING
// ==========================================

/**
 * Draw the entire game
 */
function drawGame() {
    const cellWidth = canvas.width / config.gridSize;
    const cellHeight = canvas.height / config.gridSize;
    
    // Clear canvas
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (optional, subtle)
    drawGrid(cellWidth, cellHeight);
    
    // Draw food
    drawFood(cellWidth, cellHeight);
    
    // Draw snake
    drawSnake(cellWidth, cellHeight);
}

/**
 * Draw grid lines
 */
function drawGrid(cellWidth, cellHeight) {
    ctx.strokeStyle = colors.gridLine;
    ctx.lineWidth = 0.5;
    
    // Vertical lines
    for (let i = 0; i <= config.gridSize; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellWidth, 0);
        ctx.lineTo(i * cellWidth, canvas.height);
        ctx.stroke();
    }
    
    // Horizontal lines
    for (let i = 0; i <= config.gridSize; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * cellHeight);
        ctx.lineTo(canvas.width, i * cellHeight);
        ctx.stroke();
    }
}

/**
 * Draw snake
 */
function drawSnake(cellWidth, cellHeight) {
    gameState.snake.forEach((segment, index) => {
        const x = segment.x * cellWidth;
        const y = segment.y * cellHeight;
        const padding = 1;
        
        if (index === 0) {
            // Draw head with eyes and glow effect
            drawSnakeHead(x, y, cellWidth, cellHeight, padding);
        } else {
            // Draw body with gradient
            drawSnakeBody(x, y, cellWidth, cellHeight, padding, index);
        }
    });
}

/**
 * Draw snake head with eyes and realistic features
 */
function drawSnakeHead(x, y, cellWidth, cellHeight, padding) {
    const size = cellWidth - padding * 2;
    const centerX = x + cellWidth / 2;
    const centerY = y + cellHeight / 2;
    
    // Strong glow effect
    ctx.shadowColor = colors.snakeHead;
    ctx.shadowBlur = 25;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Head body - rounded rectangle for realism
    ctx.fillStyle = colors.snakeHead;
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size, 4);
    ctx.fill();
    
    // Head highlight for 3D effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size / 3, 2);
    ctx.fill();
    
    // Reset shadow for eyes
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    
    // Eyes based on direction
    const eyeSize = size / 8;
    const eyeDistance = size / 4;
    
    drawSnakeEyes(centerX, centerY, eyeSize, eyeDistance);
}

/**
 * Draw snake eyes based on direction
 */
function drawSnakeEyes(centerX, centerY, eyeSize, eyeDistance) {
    let eyeX1, eyeY1, eyeX2, eyeY2;
    
    // Determine eye positions based on direction
    if (gameState.direction.x === 1) { // Moving right
        eyeX1 = centerX + eyeDistance;
        eyeY1 = centerY - eyeDistance / 2;
        eyeX2 = centerX + eyeDistance;
        eyeY2 = centerY + eyeDistance / 2;
    } else if (gameState.direction.x === -1) { // Moving left
        eyeX1 = centerX - eyeDistance;
        eyeY1 = centerY - eyeDistance / 2;
        eyeX2 = centerX - eyeDistance;
        eyeY2 = centerY + eyeDistance / 2;
    } else if (gameState.direction.y === -1) { // Moving up
        eyeX1 = centerX - eyeDistance / 2;
        eyeY1 = centerY - eyeDistance;
        eyeX2 = centerX + eyeDistance / 2;
        eyeY2 = centerY - eyeDistance;
    } else if (gameState.direction.y === 1) { // Moving down
        eyeX1 = centerX - eyeDistance / 2;
        eyeY1 = centerY + eyeDistance;
        eyeX2 = centerX + eyeDistance / 2;
        eyeY2 = centerY + eyeDistance;
    }
    
    // Draw eyes
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(eyeX1, eyeY1, eyeSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX2, eyeY2, eyeSize, 0, Math.PI * 2);
    ctx.fill();
    
    // Eye shine for realism
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(eyeX1 - eyeSize / 3, eyeY1 - eyeSize / 3, eyeSize / 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX2 - eyeSize / 3, eyeY2 - eyeSize / 3, eyeSize / 3, 0, Math.PI * 2);
    ctx.fill();
}

/**
 * Draw snake body with gradient colors (Purple → Pink → Orange → Yellow)
 */
function drawSnakeBody(x, y, cellWidth, cellHeight, padding, segmentIndex) {
    const size = cellWidth - padding * 2;
    
    // Gradient colors from head to tail
    const bodyColors = [colors.snakeHead, colors.snakeBody1, colors.snakeBody2, colors.snakeBody3];
    const colorIndex = Math.min(Math.floor((segmentIndex / gameState.snake.length) * bodyColors.length), bodyColors.length - 1);
    const bodyColor = bodyColors[colorIndex];
    
    // Calculate color intensity for highlight effect
    const colorIntensity = Math.max(0.5, 1 - (segmentIndex / gameState.snake.length) * 0.5);
    
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size, 3);
    ctx.fill();
    
    // Body highlight for 3D effect
    ctx.fillStyle = `rgba(255, 255, 255, ${colorIntensity * 0.2})`;
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size / 3, 2);
    ctx.fill();
    
    // Subtle glow based on segment position
    if (segmentIndex < 5) {
        ctx.shadowColor = bodyColor;
        ctx.shadowBlur = 8 * (1 - segmentIndex / 5);
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.roundRect(x + padding, y + padding, size, size, 3);
        ctx.fill();
        
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
    }
}

/**
 * Draw food as a red square
 */
function drawFood(cellWidth, cellHeight) {
    const x = gameState.food.x * cellWidth;
    const y = gameState.food.y * cellHeight;
    const padding = 2;
    const size = cellWidth - padding * 2;
    
    // Strong glow effect
    ctx.shadowColor = colors.food;
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Main food square with rounded corners
    ctx.fillStyle = colors.food;
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size, 3);
    ctx.fill();
    
    // Highlight for 3D effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size / 2, 2);
    ctx.fill();
    
    // Border for definition
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + padding, y + padding, size, size, 3);
    ctx.stroke();
    
    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
}

// ==========================================
// MODALS
// ==========================================

/**
 * Show game over modal
 */
function showGameOverModal() {
    finalScoreDisplay.textContent = gameState.score;
    bestScoreDisplay.textContent = gameState.highScore;
    
    // Update high score if current score is higher
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        saveHighScore();
    }
    
    gameOverModal.classList.remove('hidden');
}

// ==========================================
// STARTUP
// ==========================================

// Initialize game when page loads
window.addEventListener('load', initGame);

// Load high score from backend on startup
window.addEventListener('load', loadHighScoreFromBackend);
