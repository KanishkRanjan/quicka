
const mongoose = require('mongoose');

const levelSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        trim: true
    },
    type: {
        type: String,
        enum: ['CLI', 'PHYSICAL'],
        required: true
    },
    difficulty: {
        type: String,
        enum: ['EASY', 'MEDIUM', 'HARD', 'VERY_HARD'],
        default: 'EASY'
    },
    base_flag_secret: {
        type: String,
        trim: true
    },
    riddle_text: {
        type: String,
        trim: true
    },
    docker_image: {
        type: String,
        trim: true
    }
});

const bcrypt = require('bcryptjs');

levelSchema.pre('save', async function () {
    if (this.isModified('base_flag_secret') && this.base_flag_secret) {
        this.base_flag_secret = await bcrypt.hash(this.base_flag_secret, 8);
    }
});

module.exports = mongoose.model('Level', levelSchema);
