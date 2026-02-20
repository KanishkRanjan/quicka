const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function runSecurityTest() {
    try {
        console.log('--- Starting Shared IP Security Verification ---');

        // 1. Rate Limit Isolation Test
        // We will simulate User A spamming and getting blocked.
        // User B (same IP) should still be able to login.

        const userA = `userA_${Date.now()}@test.com`;
        const userB = `userB_${Date.now()}@test.com`;

        console.log(`\n[Test] Simulating spam on Account A: ${userA}`);

        // Spam User A (Limit is 20)
        let blockedA = false;
        for (let i = 1; i <= 25; i++) {
            try {
                await axios.post(`${API_URL}/auth/login`, {
                    email: userA,
                    password: 'wrongpassword'
                });
                process.stdout.write('.');
            } catch (err) {
                if (err.response && err.response.status === 429) {
                    console.log(`\n✅ Account A blocked at request ${i} (Expected).`);
                    blockedA = true;
                    break;
                }
            }
        }

        if (!blockedA) {
            console.error('\n❌ FAILED: Account A was never blocked!');
            process.exit(1);
        }

        // Try User B (Same IP, different email)
        console.log(`\n[Test] Checking Account B (Same IP): ${userB}`);
        try {
            await axios.post(`${API_URL}/auth/login`, {
                email: userB,
                password: 'wrongpassword'
            });
            // Result should be 401 (Invalid Password) or 404, NOT 429
            console.log('✅ Account B request went through (Not blocked).');
        } catch (err) {
            if (err.response && err.response.status === 429) {
                console.error('❌ FAILED: Account B was blocked by IP limiting!');
                process.exit(1);
            }
            if (err.response && (err.response.status === 401 || err.response.status === 404)) {
                console.log('✅ Account B request blocked by logic (401/404), not Rate Limit. Success.');
            }
        }

        console.log('\n\n--- Shared IP Verification PASSED ---');

    } catch (error) {
        console.error('\n❌ Test execution error:', error.message);
        process.exit(1);
    }
}

runSecurityTest();
