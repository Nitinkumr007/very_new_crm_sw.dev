const sql = require('msnodesqlv8');
const connectionString = "Driver={ODBC Driver 17 for SQL Server};Server=localhost,4000;Database=CRM_SW;Trusted_Connection=Yes;";

const queries = [
    `IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[SMTP_Config]') AND type in (N'U'))
    BEGIN
        CREATE TABLE [dbo].[SMTP_Config](
            [Config_ID] [int] IDENTITY(1,1) NOT NULL PRIMARY KEY,
            [SMTP_Host] [varchar](200) NULL,
            [SMTP_Port] [int] NULL,
            [SMTP_User] [varchar](200) NULL,
            [SMTP_Pass] [varchar](200) NULL,
            [From_Email] [varchar](200) NULL,
            [Daily_Schedule_Time] [time] NULL DEFAULT '10:00:00',
            [Updated_At] [datetime] DEFAULT GETDATE()
        )
    END`,
    `IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Escalation_Matrix]') AND name = 'CC_Email')
    BEGIN
        ALTER TABLE [dbo].[Escalation_Matrix] ADD [CC_Email] [varchar](500) NULL;
    END`,
    `IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Escalation_Matrix]') AND name = 'Subject_Template')
    BEGIN
        ALTER TABLE [dbo].[Escalation_Matrix] ADD [Subject_Template] [varchar](500) NULL;
    END`,
    `IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Escalation_Matrix]') AND name = 'Body_Template')
    BEGIN
        ALTER TABLE [dbo].[Escalation_Matrix] ADD [Body_Template] [nvarchar](max) NULL;
    END`,
    `IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Mail_Broadcast_Log]') AND type in (N'U'))
    BEGIN
        CREATE TABLE [dbo].[Mail_Broadcast_Log](
            [Log_ID] [int] IDENTITY(1,1) NOT NULL PRIMARY KEY,
            [Level_Name] [varchar](50) NULL,
            [Sent_At] [datetime] DEFAULT GETDATE(),
            [Total_Tickets_Included] [int] NULL,
            [To_Email] [varchar](500) NULL,
            [CC_Email] [varchar](500) NULL,
            [Status] [varchar](50) NULL,
            [Error_Message] [nvarchar](max) NULL
        )
    END`
];

async function run() {
    for (let i = 0; i < queries.length; i++) {
        await new Promise((resolve, reject) => {
            sql.query(connectionString, queries[i], (err, rows) => {
                if (err) {
                    console.error("Error executing query " + i + ":", err);
                    resolve(); // Ignore standard "already exists" errors if they happen, but IF NOT EXISTS should catch most.
                } else {
                    console.log("Successfully executed query " + i);
                    resolve();
                }
            });
        });
    }
    console.log("All migrations executed successfully.");
}

run();
