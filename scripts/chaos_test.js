const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function runChaos() {
    console.log('💀 STARTING CHAOS MONKEY STRESS TEST 💀\n');

    // 1. Type Juggling: "The Trembling Trim"
    // Sending an integer instead of a string to crash .trim()
    console.log('[1] Attack: Sending Integer Username (expecting 500 crash due to .trim())');
    try {
        await axios.post(`${API_URL}/auth/register`, {
            username: 12345, // Not a string
            email: `chaos_${Date.now()}@test.com`,
            password: 'password123'
        });
        console.log('❌ Failed to crash: Request succeeded?');
    } catch (err) {
        if (err.response) {
            console.log(`✅ Result: ${err.response.status} ${err.response.statusText}`);
            if (err.response.status === 500) console.log('   -> CONFIRMED: Server crashed (TypeError: .trim is not a function)');
            else console.log(`   -> Responded with: ${JSON.stringify(err.response.data)}`);
        } else {
            console.log('❌ Network Error (Server might be down)');
        }
    }

    // 2. Type Juggling: "The Object Injection"
    // Sending an object to bypass validation or crash keyGenerator
    console.log('\n[2] Attack: Sending Object for Email (NoSQL Injection / Generator Crash)');
    try {
        await axios.post(`${API_URL}/auth/login`, {
            email: { "$ne": null }, // NoSQL Injection pattern
            password: 'password123'
        });
        console.log('❌ Failed to crash: Request succeeded?');
    } catch (err) {
        if (err.response) {
            console.log(`✅ Result: ${err.response.status} ${err.response.statusText}`);
            if (err.response.status === 500) console.log('   -> CONFIRMED: Server crashed (TypeError or similar)');
            else console.log(`   -> Responded with: ${JSON.stringify(err.response.data)}`);
        }
    }

    // 3. Boundary Value: "The Payload Bomb"
    // Sending 2MB payload to check body-parser limits
    console.log('\n[3] Attack: Sending 2MB Payload (Denial of Service)');
    try {
        const hugeString = 'A'.repeat(2 * 1024 * 1024); // 2MB
        await axios.post(`${API_URL}/auth/login`, {
            email: 'victim@test.com',
            password: hugeString
        });
        console.log('❌ Request accepted (Risk of DoS)');
    } catch (err) {
        if (err.response) {
            console.log(`✅ Result: ${err.response.status} ${err.response.statusText}`);
            if (err.response.status === 413) console.log('   -> CONFIRMED: Payload Too Large handled correctly');
        }
    }

    // 4. Logic Defiance: "The Nullifier"
    // Sending nulls for required fields
    console.log('\n[4] Attack: Sending Nulls');
    try {
        await axios.post(`${API_URL}/auth/register`, {
            username: null,
            email: null,
            password: null
        });
        console.log('❌ Request succeeded?');
    } catch (err) {
        if (err.response) {
            console.log(`✅ Result: ${err.response.status} ${err.response.statusText}`);
            console.log(`   -> Responded with: ${JSON.stringify(err.response.data)}`);
        }
    }

    console.log('\n💀 CHAOS TEST COMPLETE 💀');
}

runChaos();
