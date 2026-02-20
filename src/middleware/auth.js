
const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
    const token = req.headers['x-access-token'] || req.headers['authorization'];

    if (!token) {
        return res.status(403).json({ message: 'No token provided' });
    }

    const tokenString = token.startsWith('Bearer ') ? token.slice(7, token.length) : token;

    if (!process.env.JWT_SECRET) {
        console.error('FATAL: JWT_SECRET is not defined.');
        return res.status(500).json({ message: 'Internal Server Error' });
    }

    try {
        const decoded = jwt.verify(tokenString, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
};

module.exports = verifyToken;
