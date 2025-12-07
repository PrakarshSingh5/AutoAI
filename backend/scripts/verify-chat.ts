import axios from 'axios';

const API_URL = 'http://localhost:5001/api';

// Mock user token (you might need to adjust this based on your auth setup)
// For this test, we might need to bypass auth or login first.
// Assuming we can login or use a test token if available.
// If auth is strict, we'll need to login first.

async function testChat() {
    try {
        console.log('🚀 Starting Chat Verification...');

        // 1. Register/Login
        console.log('🔑 Registering/Logging in...');
        const email = `test_${Date.now()}@example.com`;
        const password = 'password123';

        try {
            await axios.post(`${API_URL}/auth/register`, {
                email,
                password,
                name: 'Test User'
            });
            console.log('✅ Registered new user');
        } catch (e) {
            console.log('ℹ️ User might already exist, trying login...');
        }

        const loginRes = await axios.post(`${API_URL}/auth/login`, {
            email,
            password
        });
        const token = loginRes.data.token;
        console.log('✅ Logged in');

        const headers = { Authorization: `Bearer ${token}` };

        // 2. Create Conversation
        console.log('📝 Creating new conversation...');
        const createRes = await axios.post(`${API_URL}/chat/new`, {}, { headers });
        const conversationId = createRes.data.id;
        console.log(`✅ Conversation created: ${conversationId}`);

        // 3. Send Message
        console.log('💬 Sending message...');
        const message = "Hello, tell me a joke about programming.";
        const chatRes = await axios.post(`${API_URL}/chat`, {
            conversationId,
            message
        }, { headers });

        console.log('🤖 AI Response:', chatRes.data.content);
        console.log('✅ Message sent and response received');

        // 4. Get History
        console.log('📜 Fetching history...');
        const historyRes = await axios.get(`${API_URL}/chat/${conversationId}`, { headers });
        console.log(`✅ History fetched. Messages count: ${historyRes.data.messages.length}`);

        console.log('🎉 Verification Successful!');
    } catch (error: any) {
        console.error('❌ Verification Failed:', error.response?.data || error.message);
    }
}

testChat();
