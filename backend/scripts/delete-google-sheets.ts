// Run this script to manually delete Google Sheets credentials
// Usage: npx ts-node scripts/delete-google-sheets.ts

import prisma from '../src/database/prismaClient';

async function deleteGoogleSheets() {
    try {
        const result = await prisma.userService.deleteMany({
            where: {
                serviceName: 'google_sheets'
            }
        });

        console.log(`✅ Deleted ${result.count} Google Sheets connection(s)`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

deleteGoogleSheets();
