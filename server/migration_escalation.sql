-- Escalation Matrix Migration
-- Run this in SQL Server Management Studio against your CRM database

-- ═══════════════════════════════════════════════════════
-- TABLE 1: Escalation_Matrix
-- Stores configurable L1-L4 escalation levels
-- ═══════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Escalation_Matrix')
BEGIN
    CREATE TABLE [dbo].[Escalation_Matrix] (
        [Escalation_ID]    INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [Level_Name]       VARCHAR(10)   NOT NULL,   -- L1, L2, L3, L4
        [Level_Label]      VARCHAR(100)  NOT NULL,   -- e.g. "Support Supervisor"
        [Email]            VARCHAR(500)  NOT NULL,   -- comma-separated for multiple
        [Escalation_Hours] INT           NOT NULL,   -- hours after ticket creation
        [Is_Active]        BIT           DEFAULT 1,
        [Created_At]       DATETIME      DEFAULT GETDATE(),
        [Updated_At]       DATETIME      NULL
    );

    -- Seed default levels (update emails before going live)
    INSERT INTO [dbo].[Escalation_Matrix] (Level_Name, Level_Label, Email, Escalation_Hours) VALUES
        ('L1', 'Support Supervisor', 'supervisor@gyandhara.com', 4),
        ('L2', 'Support Manager',    'manager@gyandhara.com',   8),
        ('L3', 'Regional Head',      'regional@gyandhara.com',  24),
        ('L4', 'Managing Director',  'md@gyandhara.com',        48);

    PRINT 'Escalation_Matrix table created and seeded.';
END
ELSE
    PRINT 'Escalation_Matrix already exists — skipped.';
GO

-- ═══════════════════════════════════════════════════════
-- TABLE 2: Escalation_Log
-- Audit trail for every escalation email sent
-- ═══════════════════════════════════════════════════════
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Escalation_Log')
BEGIN
    CREATE TABLE [dbo].[Escalation_Log] (
        [Log_ID]         INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        [Ticket_ID]      INT           NOT NULL,
        [Ticket_No]      VARCHAR(20)   NOT NULL,
        [Level_Name]     VARCHAR(10)   NOT NULL,
        [Escalated_To]   VARCHAR(500)  NOT NULL,
        [Escalated_At]   DATETIME      DEFAULT GETDATE(),
        [Hours_Pending]  DECIMAL(10,2) NOT NULL,
        [Email_Status]   VARCHAR(20)   DEFAULT 'Sent'  -- Sent / Failed
    );
    PRINT 'Escalation_Log table created.';
END
ELSE
    PRINT 'Escalation_Log already exists — skipped.';
GO
