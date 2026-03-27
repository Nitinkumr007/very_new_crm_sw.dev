const { connectToDb } = require('./server/db');

async function checkASM() {
    try {
        console.log('Connecting to database...');
        const pool = await connectToDb();
        console.log('Querying ASM_Master...');
        const result = await pool.request().query("SELECT ASM_ID, ASM_Name, Mobile FROM ASM_Master");

        console.log('\n--- ASM DATABASE DATA ---');
        if (result.recordset.length === 0) {
            console.log('No ASM records found.');
        } else {
            console.table(result.recordset);
        }
        process.exit(0);
    } catch (err) {
        console.error('\n❌ ERROR:', err);
        process.exit(1);
    }
}

checkASM();
