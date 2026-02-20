require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/database');
const { Level } = require('./models');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {

        await connectDB();

        const levelCount = await Level.countDocuments();

        if (levelCount === 0) {
            console.log("Database empty. Run 'npm run seed' to initialize data.");
        }

        app.listen(PORT, () => {
            console.log(`Server running on port http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Server Error:', error);
        process.exit(1);
    }
};

startServer();
