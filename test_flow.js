
const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function runTest() {
    try {
        console.log("--- Starting CTF API Test ---");

        // 1. Register
        const username = `user_${Date.now()}`;
        console.log(`\n1. Registering user: ${username}`);
        const registerRes = await axios.post(`${API_URL}/auth/register`, {
            username: username,
            email: `${username}@example.com`,
            password: 'password123'
        });
        const { token, user } = registerRes.data;
        console.log("   Success! Token received.");
        console.log("   User ID:", user.id);

        // 2. Get Status (Level 1)
        console.log("\n2. Checking Status (Level 1)");
        const statusRes1 = await axios.get(`${API_URL}/game/status`, {
            headers: { 'x-access-token': token }
        });
        console.log("   Current Level:", statusRes1.data.title);
        console.log("   Docker Command:", statusRes1.data.docker_command);

        if (statusRes1.data.level_id !== 1) throw new Error("Expected Level 1");

        // 3. Simulate Docker Init
        console.log("\n3. Simulating Docker Init");
        // Extract user_token from the command for realism, but we know it's base64(userId)
        const userToken = Buffer.from(user.id).toString('base64');
        const dockerRes = await axios.post(`${API_URL}/docker/init`, {
            user_token: userToken,
            machine_id: 'docker-container-123'
        });
        const { setup_string, flag } = dockerRes.data;
        console.log("   Setup String:", setup_string);
        console.log("   Hidden Flag:", flag);

        // 4. Submit Flag
        console.log("\n4. Submitting Flag");
        const submitRes = await axios.post(`${API_URL}/game/submit-flag`, {
            flag: flag
        }, {
            headers: { 'x-access-token': token }
        });
        console.log("   Response:", submitRes.data.message);

        // 5. Get Status (Level 2 - Physical)
        console.log("\n5. Checking Status (Level 2)");
        const statusRes2 = await axios.get(`${API_URL}/game/status`, {
            headers: { 'x-access-token': token }
        });
        console.log("   Current Level:", statusRes2.data.title);
        console.log("   Type:", statusRes2.data.type);

        if (statusRes2.data.level_id !== 2) throw new Error("Expected Level 2");

        // 6. Submit Physical QR
        console.log("\n6. Submitting QR Code");
        // We know the secret from server.js seeding: 'LIB_123_QR'
        const unlockRes = await axios.post(`${API_URL}/game/unlock`, {
            location_code: 'LIB_123_QR'
        }, {
            headers: { 'x-access-token': token }
        });
        console.log("   Response:", unlockRes.data.message);

        // 7. Get Status (Level 3)
        console.log("\n7. Checking Status (Level 3)");
        const statusRes3 = await axios.get(`${API_URL}/game/status`, {
            headers: { 'x-access-token': token }
        });
        console.log("   Current Level:", statusRes3.data.title);

        if (statusRes3.data.level_id !== 3) throw new Error("Expected Level 3");

        console.log("\n--- TEST PASSED SUCCESSFULLY ---");

    } catch (error) {
        console.error("\n!!! TEST FAILED !!!");
        if (error.response) {
            console.error("Status:", error.response.status);
            console.error("Data:", error.response.data);
        } else {
            console.error(error.message);
        }
        process.exit(1);
    }
}

runTest();
