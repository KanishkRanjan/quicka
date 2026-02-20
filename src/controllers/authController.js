const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, Progress, Level } = require('../models');

exports.register = async (req, res) => {
    try {
        let { username, email, password } = req.body;

        // Strict Type Check: Ensure inputs are strings
        if (typeof username !== 'string') username = '';
        if (typeof email !== 'string') email = '';
        if (typeof password !== 'string') password = '';

        if (username) username = username.trim();
        if (email) email = email.trim().toLowerCase();

        if (!username || username.length < 3) {
            return res.status(400).json({ message: 'Username must be at least 3 characters long.' });
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: 'Invalid email format.' });
        }
        if (!password || password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
        }

        const password_hash = await bcrypt.hash(password, 8);

        const firstLevel = await Level.findOne({ difficulty: 'EASY', type: 'CLI' }).sort({ _id: 1 });

        let firstLevelId = null;
        if (firstLevel) {
            firstLevelId = firstLevel._id;
        }

        const user = await User.create({
            username,
            email,
            password_hash,
            current_level_id: firstLevelId
        });

        if (firstLevelId) {
            await Progress.create({
                user_id: user._id,
                level_id: firstLevelId,
                status: 'IN_PROGRESS'
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not defined');
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
            expiresIn: 86400
        });

        res.status(201).json({ auth: true, token, user: { id: user._id, username: user.username, current_level: user.current_level_id } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error registering user', error: error.message });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const passwordIsValid = await bcrypt.compare(password, user.password_hash);
        if (!passwordIsValid) {
            return res.status(401).json({ auth: false, token: null, message: 'Invalid Password' });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
            expiresIn: 86400
        });

        res.status(200).json({ auth: true, token, user: { id: user._id, username: user.username, current_level: user.current_level_id } });
    } catch (error) {
        res.status(500).json({ message: 'Error logging in', error: error.message });
    }
};
