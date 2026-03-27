-- 1. Create SMTP Global Setting Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[SMTP_Config]') AND type in (N'U'))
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
END
GO

-- 2. Alter Escalation_Matrix to add Template and CC fields
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Escalation_Matrix]') AND name = 'CC_Email')
BEGIN
    ALTER TABLE [dbo].[Escalation_Matrix] ADD [CC_Email] [varchar](500) NULL;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Escalation_Matrix]') AND name = 'Subject_Template')
BEGIN
    ALTER TABLE [dbo].[Escalation_Matrix] ADD [Subject_Template] [varchar](500) NULL;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[Escalation_Matrix]') AND name = 'Body_Template')
BEGIN
    ALTER TABLE [dbo].[Escalation_Matrix] ADD [Body_Template] [nvarchar](max) NULL;
END
GO

-- 3. Create Mail_Broadcast_Log for tracking Sent Summaries
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Mail_Broadcast_Log]') AND type in (N'U'))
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
END
GO
