
const { User, Level, Progress, Location } = require('../models');
const bcrypt = require('bcryptjs');

const nextLevel = async (user) => {
    const difficulties = ['EASY', 'MEDIUM', 'HARD', 'VERY_HARD'];
    let currentDiffIndex = difficulties.indexOf(user.current_difficulty);
    let nextDifficulty = user.current_difficulty;

    // Determine if difficulty should increase
    // Note: completed_counts is an object, effectively a snapshot from the user doc passed in
    if (user.completed_counts[user.current_difficulty] >= 3 && currentDiffIndex < difficulties.length - 1) {
        currentDiffIndex++;
        nextDifficulty = difficulties[currentDiffIndex];
    }

    let requiredType = 'CLI';

    const lastProgress = await Progress.findOne({
        user_id: user._id,
        status: 'COMPLETED'
    }).sort({ completed_at: -1 });

    if (lastProgress) {
        const lastLevel = await Level.findById(lastProgress.level_id);
        if (lastLevel) {
            if (lastLevel.type === 'CLI') {
                requiredType = 'PHYSICAL';
            } else {
                requiredType = 'CLI';
            }
        }
    }

    const potentialLevels = await Level.find({
        difficulty: nextDifficulty,
        type: requiredType
    });

    const completedProgress = await Progress.find({ user_id: user._id, status: 'COMPLETED' });
    const completedLevelIds = completedProgress.map(p => p.level_id);

    // Filter out completed levels
    const availableLevels = potentialLevels.filter(l => !completedLevelIds.some(id => id.equals(l._id)));

    if (availableLevels.length > 0) {
        const randomLevel = availableLevels[Math.floor(Math.random() * availableLevels.length)];
        return { nextLevelId: randomLevel._id, nextDifficulty };
    }

    return { nextLevelId: 'FINISHED', nextDifficulty };
};

const assignLocation = async (user, level) => {
    const locations = await Location.find({ level_id: level._id }).sort({ active_users: 1 });

    if (locations.length === 0) return 'NO_LOCATIONS_AVAILABLE';

    const bestLocation = locations[0];

    await Location.findByIdAndUpdate(bestLocation._id, { $inc: { active_users: 1 } });

    return bestLocation._id;
};

const ensureActiveLevel = async (user) => {
    let level = null;
    if (user.current_level_id) {
        level = await Level.findById(user.current_level_id);
    }

    if (!level) {
        // Atomic assignment loop to handle race conditions
        const { nextLevelId, nextDifficulty } = await nextLevel(user);

        if (nextLevelId === 'FINISHED') return { finished: true };

        // Try to atomically set the level IF it's still null. 
        // If another request beat us to it, this update will fail to find a doc.
        const updatedUser = await User.findOneAndUpdate(
            { _id: user._id, current_level_id: null },
            {
                $set: {
                    current_level_id: nextLevelId,
                    current_difficulty: nextDifficulty
                }
            },
            { new: true }
        );

        if (updatedUser) {
            // We successfully assigned the level
            level = await Level.findById(nextLevelId);
            // Update the local user object to reflect changes for downstream logic
            user.current_level_id = nextLevelId;
            user.current_difficulty = nextDifficulty;
        } else {
            // Race condition: Level was assigned by another request in parallel.
            // Fetch the user again to get the assigned level.
            const freshUser = await User.findById(user._id);
            if (freshUser.current_level_id) {
                level = await Level.findById(freshUser.current_level_id);
                // Update local user object
                user.current_level_id = freshUser.current_level_id;
                user.current_difficulty = freshUser.current_difficulty;
            }
        }

        if (!level) return { notFound: true };
    }

    return { level };
};

const attemptLocationAssignment = async (user, level, progressOrData) => {
    const assignedId = await assignLocation(user, level);
    if (assignedId !== 'NO_LOCATIONS_AVAILABLE') {
        if (progressOrData.save) {
            progressOrData.assigned_location_id = assignedId;
            await progressOrData.save();
        } else {
            progressOrData.assigned_location_id = assignedId;
        }
        return true;
    } else {
        console.warn(`[WARN] No locations available for Level ${level._id} (User ${user._id}). Falling back to default.`);
        return false;
    }
};

exports.getStatus = async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { level: activeLevel, finished, notFound } = await ensureActiveLevel(user);

        if (finished) {
            return res.json({ message: 'Congratulations! You have completed all available levels.' });
        }
        if (notFound) {
            return res.status(404).json({ message: 'Level not found' });
        }

        let progress = await Progress.findOne({
            user_id: user._id,
            level_id: activeLevel._id
        });

        if (!progress) {
            const progressData = {
                user_id: user._id,
                level_id: activeLevel._id,
                status: 'IN_PROGRESS'
            };
            if (activeLevel.type === 'PHYSICAL') {
                await attemptLocationAssignment(user, activeLevel, progressData);
            }

            progress = await Progress.create(progressData);
        } else if (activeLevel.type === 'PHYSICAL' && !progress.assigned_location_id) {
            await attemptLocationAssignment(user, activeLevel, progress);
        }

        const response = {
            level_id: activeLevel._id,
            title: activeLevel.title,
            type: activeLevel.type,
            difficulty: activeLevel.difficulty,
            status: progress.status,
        };

        if (activeLevel.type === 'PHYSICAL') {
            if (progress.assigned_location_id) {
                const location = await Location.findById(progress.assigned_location_id);
                if (location) {
                    response.riddle_text = location.riddle_text;
                } else {
                    response.riddle_text = activeLevel.riddle_text;
                }
            } else {
                response.riddle_text = activeLevel.riddle_text;
            }
        } else {
            response.riddle_text = activeLevel.riddle_text;
        }

        if (activeLevel.type === 'CLI') {
            response.docker_image = activeLevel.docker_image;
            response.docker_command = `docker run -it ${activeLevel.docker_image}`;
        }

        res.json(response);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching status', error: error.message });
    }
};

exports.unlockPhysical = async (req, res) => {
    try {
        const { location_code } = req.body;
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const currentLevel = await Level.findById(user.current_level_id);

        if (!currentLevel || currentLevel.type !== 'PHYSICAL') {
            return res.status(400).json({ message: 'Current level is not a physical challenge' });
        }

        let expectedSecretHash = currentLevel.base_flag_secret;

        const progress = await Progress.findOne({
            user_id: user._id,
            level_id: currentLevel._id
        });

        if (progress && progress.assigned_location_id) {
            const location = await Location.findById(progress.assigned_location_id);
            if (location) {
                expectedSecretHash = location.base_flag_secret;
            }
        }

        const isMatch = await bcrypt.compare(location_code, expectedSecretHash);

        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid location code' });
        }

        // Atomic Update: Only complete if status is IN_PROGRESS
        const updatedProgress = await Progress.findOneAndUpdate(
            {
                user_id: user._id,
                level_id: currentLevel._id,
                status: 'IN_PROGRESS'
            },
            { status: 'COMPLETED', completed_at: new Date() },
            { new: true }
        );

        if (updatedProgress) {
            // First time completing this level
            if (progress.assigned_location_id) {
                await Location.findByIdAndUpdate(progress.assigned_location_id, { $inc: { active_users: -1 } });
            }

            // Atomically increment counts and clear current level
            await User.findByIdAndUpdate(user._id, {
                $inc: { [`completed_counts.${currentLevel.difficulty}`]: 1 },
                $set: { current_level_id: null }
            });

            // Re-fetch user to get updated state for nextLevel calculation
            const updatedUser = await User.findById(user._id);

            const { nextLevelId } = await nextLevel(updatedUser);

            if (nextLevelId !== 'FINISHED') {
                // We rely on ensureActiveLevel or the next request to actually assign it, 
                // OR we can assign it here. For consistency with old logic, let's assign if possible.
                // But nextLevel is now side-effect free.
                // To keep it simple: The user is now level-less. 
                // The next call to getStatus will assign the level via ensureActiveLevel.

                // However, the frontend might expect 'next_level' in the response.
                // We can optimistically return what *would* be the next level, or just trigger assignment.
                const { level: assignedLevel } = await ensureActiveLevel(updatedUser);

                if (assignedLevel) {
                    res.json({ message: 'Level completed! Next level unlocked.', next_level: assignedLevel._id });
                } else {
                    res.json({ message: 'Congratulations! You have completed the available levels.' });
                }
            } else {
                res.json({ message: 'Congratulations! You have completed the available levels.' });
            }
        } else {
            // Already completed (idempotent success response)
            const { level: assignedLevel } = await ensureActiveLevel(user);
            if (assignedLevel) {
                res.json({ message: 'Level already completed. Next level unlocked.', next_level: assignedLevel._id });
            } else {
                res.json({ message: 'Congratulations! You have completed the available levels.' });
            }
        }

    } catch (error) {
        res.status(500).json({ message: 'Error unlocking level', error: error.message });
    }
};

exports.submitFlag = async (req, res) => {
    try {
        const { flag } = req.body;
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const currentLevel = await Level.findById(user.current_level_id);

        if (!currentLevel || currentLevel.type !== 'CLI') {
            return res.status(400).json({ message: 'Current level is not a CLI challenge' });
        }

        const progress = await Progress.findOne({
            user_id: user._id,
            level_id: currentLevel._id
        });

        if (!progress) {
            return res.status(400).json({ message: 'No active session.' });
        }

        const isMatch = await bcrypt.compare(flag, currentLevel.base_flag_secret);

        if (!isMatch) {
            return res.status(400).json({ message: 'Incorrect flag' });
        }

        // Atomic Update: Only complete if status is IN_PROGRESS
        const updatedProgress = await Progress.findOneAndUpdate(
            {
                user_id: user._id,
                level_id: currentLevel._id,
                status: 'IN_PROGRESS'
            },
            { status: 'COMPLETED', completed_at: new Date() },
            { new: true }
        );

        if (updatedProgress) {
            // Atomically increment counts and clear current level
            await User.findByIdAndUpdate(user._id, {
                $inc: { [`completed_counts.${currentLevel.difficulty}`]: 1 },
                $set: { current_level_id: null }
            });

            // Re-fetch user to get updated state for nextLevel calculation
            const updatedUser = await User.findById(user._id);

            const { nextLevelId } = await nextLevel(updatedUser);

            if (nextLevelId !== 'FINISHED') {
                const { level: assignedLevel } = await ensureActiveLevel(updatedUser);
                if (assignedLevel) {
                    res.json({ message: 'Correct! Next level unlocked.', next_level: assignedLevel._id });
                } else {
                    res.json({ message: 'Congratulations! You have completed the available levels.' });
                }
            } else {
                res.json({ message: 'Congratulations! You have completed the available levels.' });
            }
        } else {
            // Idempotent success
            const { level: assignedLevel } = await ensureActiveLevel(user);
            if (assignedLevel) {
                res.json({ message: 'Flag already submitted. Next level unlocked.', next_level: assignedLevel._id });
            } else {
                res.json({ message: 'Congratulations! You have completed the available levels.' });
            }
        }

    } catch (error) {
        res.status(500).json({ message: 'Error submitting flag', error: error.message });
    }
};
