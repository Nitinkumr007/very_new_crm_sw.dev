const { connectToDb } = require('./db');

async function fixData() {
    try {
        const pool = await connectToDb();

        console.log('Updating RSM_Master Status_ID from 1 to 5...');
        // Note: msnodesqlv8 result format differs, let's just check the state after
        await pool.request().query('UPDATE RSM_Master SET Status_ID = 5 WHERE Status_ID = 1');

        console.log('Updating ASM_Master Status_ID from 1 to 5...');
        await pool.request().query('UPDATE ASM_Master SET Status_ID = 5 WHERE Status_ID = 1');

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

fixData();
