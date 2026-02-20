const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
    level_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Level'
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    riddle_text: {
        type: String,
        required: true,
        trim: true
    },
    base_flag_secret: {
        type: String,
        required: true,
        trim: true
    },
    active_users: {
        type: Number,
        default: 0
    }
});


locationSchema.index({ level_id: 1 });

const bcrypt = require('bcryptjs');

locationSchema.pre('save', async function () {
    if (this.isModified('base_flag_secret') && this.base_flag_secret) {
        this.base_flag_secret = await bcrypt.hash(this.base_flag_secret, 8);
    }
});

module.exports = mongoose.model('Location', locationSchema);
