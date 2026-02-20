const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function runE2E() {
    console.log('🚀 STARTING END-TO-END FLOW VERIFICATION 🚀\n');

    try {
        // --- STEP 1: REGISTRATION ---
        const username = `hero_${Date.now()}`;
        console.log(`[1] Registering User: ${username}`);
        const regRes = await axios.post(`${API_URL}/auth/register`, {
            username: username,
            email: `${username}@test.com`,
            password: 'password123'
        });
        const { token, user } = regRes.data;
        const config = { headers: { 'Authorization': `Bearer ${token}` } };
        console.log('   ✅ Registered. Token received.');

        // --- STEP 2: LEVEL 1 (CLI) ---
        console.log('\n[2] Checking Level 1 (Expected: CLI)');
        let status = await axios.get(`${API_URL}/game/status`, config);
        let level = status.data;
        console.log(`   Current Level: ${level.title} (${level.type}, ${level.difficulty})`);

        if (level.type !== 'CLI') throw new Error('Level 1 should be CLI');
        // Flag for "Welcome to the Matrix" (usually first)
        const flag1 = 'CTF{RABBIT}';

        console.log(`   Submitting Flag: ${flag1}`);
        let subRes = await axios.post(`${API_URL}/game/submit-flag`, { flag: flag1 }, config);
        console.log(`   ✅ ${subRes.data.message}`);

        // --- STEP 3: LEVEL 2 (PHYSICAL) ---
        console.log('\n[3] Checking Level 2 (Expected: PHYSICAL)');
        status = await axios.get(`${API_URL}/game/status`, config);
        level = status.data;
        console.log(`   Current Level: ${level.title} (${level.type}, ${level.difficulty})`);

        if (level.type !== 'PHYSICAL') throw new Error(`Level 2 should be PHYSICAL, got ${level.type}`);

        // Physical level secrets depend on location.
        // Try the base secret/Library secret as it's usually first.
        const code2 = 'LIB_123_QR';
        console.log(`   Submitting Location Code: ${code2}`);
        subRes = await axios.post(`${API_URL}/game/unlock`, { location_code: code2 }, config);
        console.log(`   ✅ ${subRes.data.message}`);

        // --- STEP 4: LEVEL 3 (CLI) ---
        console.log('\n[4] Checking Level 3 (Expected: CLI)');
        status = await axios.get(`${API_URL}/game/status`, config);
        level = status.data;
        console.log(`   Current Level: ${level.title} (${level.type}, ${level.difficulty})`);

        if (level.type !== 'CLI') throw new Error(`Level 3 should be CLI, got ${level.type}`);

        // "Easy Peasy" flag
        const flag3 = 'CTF{EASY_FLAG}';
        console.log(`   Submitting Flag: ${flag3}`);
        subRes = await axios.post(`${API_URL}/game/submit-flag`, { flag: flag3 }, config);
        console.log(`   ✅ ${subRes.data.message}`);

        // --- STEP 5: LEVEL 4 (MEDIUM PHYSICAL) ---
        console.log('\n[5] Checking Level 4 (Expected: MEDIUM PHYSICAL)');
        status = await axios.get(`${API_URL}/game/status`, config);
        level = status.data;
        console.log(`   Current Level: ${level.title} (${level.type}, ${level.difficulty})`);

        // Check Difficulty Progression
        if (level.difficulty !== 'MEDIUM') throw new Error(`Difficulty should be MEDIUM, got ${level.difficulty}`);
        if (level.type !== 'PHYSICAL') throw new Error(`Level 4 should be PHYSICAL (Alternating rule), got ${level.type}`);

        console.log('\n🎉 E2E TEST PASSED: User progressed from Easy CLI -> Easy Phy -> Easy CLI -> Medium Phy.');

    } catch (error) {
        console.error('❌ E2E Failed:', error.message);
        if (error.response) {
            console.error('   Server Response:', error.response.data);
        }
        process.exit(1);
    }
}

runE2E();
