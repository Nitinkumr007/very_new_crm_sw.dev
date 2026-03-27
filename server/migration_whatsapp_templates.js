const { connectToDb } = require('./db');

async function migrate() {
    console.log('Starting migration: Create WhatsApp_Template_Master');
    try {
        const pool = await connectToDb();

        // 1. Create Table
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'WhatsApp_Template_Master')
            BEGIN
                CREATE TABLE WhatsApp_Template_Master (
                    Template_ID INT PRIMARY KEY IDENTITY(1,1),
                    Template_Name NVARCHAR(255) NOT NULL,
                    Content NVARCHAR(MAX) NOT NULL,
                    Category NVARCHAR(100),
                    Status_ID INT DEFAULT 1,
                    Created_At DATETIME DEFAULT GETDATE(),
                    Updated_At DATETIME DEFAULT GETDATE()
                )
            END
        `);
        console.log('Table WhatsApp_Template_Master ensured.');

        // 2. Seed Initial Templates
        const templates = [
            {
                name: 'Ticket Created - Customer',
                content: 'Hello {{customer_name}}, your ticket #{{ticket_id}} for {{complaint_type}} has been registered. Our representative will contact you shortly.',
                category: 'Notification'
            },
            {
                name: 'Ticket Assigned - ASM',
                content: 'New ticket #{{ticket_id}} assigned to you. Subject: {{subject}}. Customer: {{customer_name}}. Please take immediate action.',
                category: 'Alert'
            },
            {
                name: 'Resolution Update',
                content: 'Hi {{customer_name}}, we are happy to inform you that your ticket #{{ticket_id}} has been resolved. Remarks: {{remarks}}.',
                category: 'Update'
            }
        ];

        for (const t of templates) {
            await pool.request()
                .input('name', t.name)
                .input('content', t.content)
                .input('category', t.category)
                .query(`
                    IF NOT EXISTS (SELECT * FROM WhatsApp_Template_Master WHERE Template_Name = @name)
                    BEGIN
                        INSERT INTO WhatsApp_Template_Master (Template_Name, Content, Category)
                        VALUES (@name, @content, @category)
                    END
                `);
        }
        console.log('Initial templates seeded.');

        console.log('Migration completed successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
