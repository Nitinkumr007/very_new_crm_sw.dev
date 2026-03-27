const sql = require('msnodesqlv8');
const connectionString = "Driver={ODBC Driver 17 for SQL Server};Server=localhost,4000;Database=CRM_SW;Trusted_Connection=Yes;";

async function checkASM() {
    console.log('Connecting to DB...');
    sql.query(connectionString, "SELECT ASM_Name, Mobile FROM ASM_Master", (err, rows) => {
        if (err) {
            console.error('Error:', err);
            process.exit(1);
        } else {
            console.log('--- ASM LIST ---');
            console.log(JSON.stringify(rows, null, 2));
            process.exit(0);
        }
    });
}

checkASM();
