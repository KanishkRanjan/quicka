
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const gameRoutes = require('./routes/gameRoutes');

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

require('dotenv').config();

const app = express();

app.use(helmet());

const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5000,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Global API rate limit exceeded. Please wait.'
});
app.use(globalLimiter);

app.use(cors());
app.use(express.json());

// Auth Rate Limiter (Key by Account, not IP)
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // Limit per account/email
    keyGenerator: (req, res) => {
        // Use email or username if available to limit per-account attempts.
        // Fallback to IP only if body is empty (prevent complete bypass)
        return req.body.email || req.body.username || ipKeyGenerator(req, res);
    },
    message: 'Too many attempts for this account, please try again after 15 minutes',
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/auth', authLimiter, authRoutes);

const gameLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 30,
    keyGenerator: (req, res) => {
        return req.headers['x-access-token'] || req.headers['authorization'] || ipKeyGenerator(req, res);
    },
    message: 'Too many requests, please slow down.',
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/game', gameLimiter, gameRoutes);

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

app.get('/', (_, res) => {
    try {
        const guidePath = path.join(__dirname, '../API_USER_GUIDE.md');
        const markdown = fs.readFileSync(guidePath, 'utf8');
        const htmlContent = marked(markdown);

        const html = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>CTF API Documentation</title>
                <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.2.0/github-markdown.min.css">
                <style>
                    body {
                        box-sizing: border-box;
                        min-width: 200px;
                        max-width: 980px;
                        margin: 0 auto;
                        padding: 45px;
                    }
                    @media (max-width: 767px) {
                        body {
                            padding: 15px;
                        }
                    }
                </style>
            </head>
            <body class="markdown-body">
                ${htmlContent}
            </body>
            </html>
        `;
        res.send(html);
    } catch (error) {
        console.error('Error serving documentation:', error);
        res.status(500).send('Error loading documentation.');
    }
});

app.use((req, res, next) => {
    res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        message: err.message || 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err : {}
    });
});


module.exports = app;
