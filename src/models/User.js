
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password_hash: {
        type: String,
        required: true
    },
    current_level_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Level'
    },
    current_difficulty: {
        type: String,
        enum: ['EASY', 'MEDIUM', 'HARD', 'VERY_HARD'],
        default: 'EASY'
    },
    completed_counts: {
        EASY: { type: Number, default: 0 },
        MEDIUM: { type: Number, default: 0 },
        HARD: { type: Number, default: 0 },
        VERY_HARD: { type: Number, default: 0 }
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
