const { connectToDb } = require('./db');
async function checkASM() {
    try {
        const pool = await connectToDb();
        const result = await pool.request().query("SELECT ASM_ID, ASM_Name, Status_ID FROM ASM_Master");
        console.table(result.recordset);
        
        const statusRes = await pool.request().query("SELECT * FROM Status_Master");
        console.log("\nAvailable Statuses:");
        console.table(statusRes.recordset);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
checkASM();
