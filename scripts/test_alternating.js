const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function runTest() {
    try {
        // 1. Register User (with spaces to test trim)
        const username = `  testuser_${Date.now()}  `;
        const email = `  TEST${Date.now()}@Example.com  `;
        console.log(`Registering user: '${username}' with email '${email}'`);

        const registerRes = await axios.post(`${API_URL}/auth/register`, {
            username: username,
            email: email,
            password: 'password123'
        });
        const registeredUser = registerRes.data.user;
        if (registeredUser.username !== username.trim()) {
            throw new Error(`Username not trimmed! Expected '${username.trim()}', got '${registeredUser.username}'`);
        }
        console.log('User registered and trimmed.');

        const token = registerRes.data.token;
        const config = { headers: { 'Authorization': `Bearer ${token}` } };

        // 2. Check First Level (Should be CLI)
        let statusRes = await axios.get(`${API_URL}/game/status`, config);
        console.log(`Level 1 Type: ${statusRes.data.type} (Expected: CLI)`);
        if (statusRes.data.type !== 'CLI') throw new Error('First level must be CLI');

        // 3. Complete CLI Level
        // We know the secret is in seed.js or we can cheat? 
        // We need the secret for the specific level.
        // For CLI "Welcome to the Matrix", secret is "sudo_root_flag"
        // For "Bash Basics", secret is "grep_is_good"

        let secret = '';
        if (statusRes.data.title === 'Welcome to the Matrix') secret = 'CTF{RABBIT}';
        else if (statusRes.data.title === 'Easy Peasy') secret = 'CTF{EASY_FLAG}';
        else throw new Error(`Unknown CLI level: ${statusRes.data.title}`);

        console.log(`Submitting flag: ${secret}`);
        await axios.post(`${API_URL}/game/submit-flag`, { flag: secret }, config);
        console.log('Level 1 Completed.');

        // 4. Check Second Level (Should be PHYSICAL)
        statusRes = await axios.get(`${API_URL}/game/status`, config);
        console.log(`Level 2 Type: ${statusRes.data.type} (Expected: PHYSICAL)`);
        if (statusRes.data.type !== 'PHYSICAL') throw new Error('Second level must be PHYSICAL');

        // 5. Complete Physical Level
        // "Campus Hunt" Locations:
        // Library -> LIB_123_QR
        // Gym -> GYM_456_QR
        // Cafeteria -> CAFE_789_QR

        if (statusRes.data.riddle_text.includes('Library') || statusRes.data.riddle_text.includes('history')) secret = 'LIB_123_QR';
        else if (statusRes.data.riddle_text.includes('Cafeteria') || statusRes.data.riddle_text.includes('hunger')) secret = 'CAFE_789_QR';
        else if (statusRes.data.riddle_text.includes('Gym') || statusRes.data.riddle_text.includes('squat')) secret = 'GYM_456_QR';
        else secret = 'LIB_123_QR'; // Fallback if no location assigned or default

        console.log(`Submitting location code: ${secret}`);
        await axios.post(`${API_URL}/game/unlock`, { location_code: secret }, config);
        console.log('Level 2 Completed.');

        // 6. Check Third Level (Should be CLI)
        statusRes = await axios.get(`${API_URL}/game/status`, config);
        console.log(`Level 3 Type: ${statusRes.data.type} (Expected: CLI)`);
        if (statusRes.data.type !== 'CLI') throw new Error('Third level must be CLI');

        console.log('TEST PASSED: Alternating sequence verified.');

    } catch (error) {
        console.error('TEST FAILED:', error.response ? error.response.data : error.message);
    }
}

runTest();
