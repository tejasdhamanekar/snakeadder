// ==========================================
// NEON SNAKE GAME - Express Backend Server
// ==========================================

const express = require('express');
const path = require('path');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// STATE MANAGEMENT
// ==========================================

/**
 * In-memory storage for high score
 * In a production app, you would use a database
 */
let highScore = 0;

// ==========================================
// MIDDLEWARE
// ==========================================

/**
 * Serve static files from the public folder
 */
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Parse JSON request bodies
 */
app.use(express.json());

// ==========================================
// API ROUTES
// ==========================================

/**
 * GET /api/highscore
 * Returns the current high score
 * 
 * Response:
 * {
 *   "highScore": number
 * }
 */
app.get('/api/highscore', (req, res) => {
    res.json({
        highScore: highScore
    });
});

/**
 * POST /api/highscore
 * Updates the high score if the provided score is higher
 * 
 * Request body:
 * {
 *   "score": number
 * }
 * 
 * Response:
 * {
 *   "highScore": number,
 *   "updated": boolean
 * }
 * 
 * Error responses (400):
 * {
 *   "error": "Invalid request"
 * }
 */
app.post('/api/highscore', (req, res) => {
    // Validate request body
    if (!req.body || typeof req.body.score !== 'number') {
        return res.status(400).json({
            error: 'Invalid request. Please provide a valid score number in the request body.'
        });
    }

    const { score } = req.body;

    // Validate score is a non-negative number
    if (score < 0 || !Number.isInteger(score)) {
        return res.status(400).json({
            error: 'Invalid score. Score must be a non-negative integer.'
        });
    }

    // Update high score if current score is higher
    const updated = score > highScore;
    if (updated) {
        highScore = score;
    }

    // Return response
    res.json({
        highScore: highScore,
        updated: updated
    });
});

// ==========================================
// STATIC FILE SERVING
// ==========================================

/**
 * Serve index.html for root path
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==========================================
// ERROR HANDLING
// ==========================================

/**
 * 404 Not Found handler
 */
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found'
    });
});

// ==========================================
// SERVER STARTUP
// ==========================================

/**
 * Start the Express server
 */
app.listen(PORT, () => {
    console.log(`╔════════════════════════════════════════╗`);
    console.log(`║   🎮 NEON SNAKE GAME SERVER RUNNING 🎮  ║`);
    console.log(`║                                        ║`);
    console.log(`║   🌐 http://localhost:${PORT}                  ║`);
    console.log(`║                                        ║`);
    console.log(`║   Press Ctrl+C to stop the server      ║`);
    console.log(`╚════════════════════════════════════════╝`);
});
