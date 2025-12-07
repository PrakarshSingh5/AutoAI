// Quick script to check users in database
import prisma from './src/database/prismaClient.js';

async function checkUsers() {
    console.log('\n📊 Checking users in database...\n');

    const users = await prisma.user.findMany({
        select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
        }
    });

    if (users.length === 0) {
        console.log('❌ No users found in database!');
        console.log('👉 Please sign up to create a user account\n');
    } else {
        console.log(`✅ Found ${users.length} user(s):\n`);
        users.forEach((user, index) => {
            console.log(`${index + 1}. ${user.email}`);
            console.log(`   ID: ${user.id}`);
            console.log(`   Name: ${user.name || 'N/A'}`);
            console.log(`   Created: ${user.createdAt}`);
            console.log('');
        });
    }

    await prisma.$disconnect();
}

checkUsers().catch(console.error);
