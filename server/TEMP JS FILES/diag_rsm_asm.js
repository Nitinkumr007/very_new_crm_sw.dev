const { connectToDb } = require('./db');

async function diag() {
    try {
        const pool = await connectToDb();

        console.log('\n--- RSM_Master Status Distribution ---');
        const rsmStatus = await pool.request().query('SELECT Status_ID, COUNT(*) as count FROM RSM_Master GROUP BY Status_ID');
        console.table(rsmStatus.recordset);

        console.log('\n--- RSM_Master Sample ---');
        const rsms = await pool.request().query('SELECT TOP 10 RSM_ID, RSM_Name, Status_ID FROM RSM_Master');
        console.table(rsms.recordset);

        console.log('\n--- ASM_Master Status Distribution ---');
        const asmStatus = await pool.request().query('SELECT Status_ID, COUNT(*) as count FROM ASM_Master GROUP BY Status_ID');
        console.table(asmStatus.recordset);

        console.log('\n--- ASM_Master Sample ---');
        const asms = await pool.request().query('SELECT TOP 10 ASM_ID, ASM_Name, Status_ID FROM ASM_Master');
        console.table(asms.recordset);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

diag();
