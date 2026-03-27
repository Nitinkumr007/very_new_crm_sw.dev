const { connectToDb } = require('./server/db');

async function checkASM() {
    try {
        const pool = await connectToDb();
        const result = await pool.request().query("SELECT ASM_Name, Mobile FROM ASM_Master");
        console.log('--- ASM LIST ---');
        console.log(JSON.stringify(result.recordset, null, 2));
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkASM();
