
const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    level_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Level',
        required: true
    },
    status: {
        type: String,
        enum: ['LOCKED', 'IN_PROGRESS', 'COMPLETED'],
        default: 'LOCKED'
    },
    unlocked_at: {
        type: Date,
        default: Date.now
    },
    completed_at: {
        type: Date
    },
    assigned_location_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Location'
    }
});

progressSchema.index({ user_id: 1, level_id: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);
