const express = require('express');
const router = express.Router();
const { connectToDb } = require('./db');
const nodemailer = require('nodemailer');

// ----------------------------------------------------
// 1. SMTP Config
// ----------------------------------------------------
router.get('/smtp', async (req, res) => {
    try {
        const pool = await connectToDb();
        const result = await pool.request().query('SELECT TOP 1 * FROM SMTP_Config');
        res.json(result.recordset[0] || {});
    } catch (err) {
        console.error('Error fetching SMTP config:', err);
        res.status(500).json({ message: 'Error fetching SMTP config' });
    }
});

router.post('/smtp', async (req, res) => {
    const { host, port, user, pass, fromEmail, scheduleTime } = req.body;
    try {
        const pool = await connectToDb();
        
        // Test connection before saving if testing is requested, or just test immediately
        if (req.query.test === 'true') {
            const transporter = nodemailer.createTransport({
                host, port: parseInt(port), secure: parseInt(port) === 465,
                auth: { user, pass }, tls: { rejectUnauthorized: false }
            });
            await transporter.verify(); // Wil throw if failed
            if (req.query.onlyTest === 'true') {
                return res.json({ message: 'Connection successful!' });
            }
        }

        const existing = await pool.request().query('SELECT TOP 1 Config_ID FROM SMTP_Config');
        
        if (existing.recordset.length > 0) {
            await pool.request()
                .input('host', host)
                .input('port', port)
                .input('user', user)
                .input('pass', pass)
                .input('fromEmail', fromEmail)
                .input('sched', scheduleTime || '10:00:00')
                .query(`
                    UPDATE TOP(1) SMTP_Config 
                    SET SMTP_Host=@host, SMTP_Port=@port, SMTP_User=@user, 
                        SMTP_Pass=@pass, From_Email=@fromEmail, Daily_Schedule_Time=@sched, Updated_At=GETDATE()
                `);
        } else {
            await pool.request()
                .input('host', host)
                .input('port', port)
                .input('user', user)
                .input('pass', pass)
                .input('fromEmail', fromEmail)
                .input('sched', scheduleTime || '10:00:00')
                .query(`
                    INSERT INTO SMTP_Config (SMTP_Host, SMTP_Port, SMTP_User, SMTP_Pass, From_Email, Daily_Schedule_Time) 
                    VALUES (@host, @port, @user, @pass, @fromEmail, @sched)
                `);
        }
        res.json({ message: 'SMTP Configuration saved successfully' });
    } catch (err) {
        console.error('Error saving SMTP config:', err);
        res.status(500).json({ message: 'Error saving config or verification failed. Check credentials.' });
    }
});

// ----------------------------------------------------
// 2. Escalation Matrix Levels Configuration
// ----------------------------------------------------
router.get('/escalation', async (req, res) => {
    try {
        const pool = await connectToDb();
        const result = await pool.request().query('SELECT * FROM Escalation_Matrix ORDER BY Escalation_Hours ASC');
        res.json(result.recordset);
    } catch (err) {
        console.error('Error fetching Escalation Matrix:', err);
        res.status(500).json({ message: 'Error fetching escalation matrix' });
    }
});

router.post('/escalation/:levelName', async (req, res) => {
    const { levelName } = req.params;
    const { email, ccEmail, subjectTemplate, bodyTemplate, escalationHours, isActive, levelLabel } = req.body;
    
    try {
        const pool = await connectToDb();
        const existing = await pool.request()
            .input('lvl', levelName)
            .query('SELECT TOP 1 Level_Name FROM Escalation_Matrix WHERE Level_Name=@lvl');
            
        if (existing.recordset.length > 0) {
            await pool.request()
                .input('lvl', levelName).input('lbl', levelLabel)
                .input('email', email).input('cc', ccEmail)
                .input('subj', subjectTemplate).input('body', bodyTemplate)
                .input('hrs', escalationHours).input('act', isActive ? 1 : 0)
                .query(`
                    UPDATE Escalation_Matrix 
                    SET Level_Label=@lbl, Email=@email, CC_Email=@cc, 
                        Subject_Template=@subj, Body_Template=@body, 
                        Escalation_Hours=@hrs, Is_Active=@act, Updated_At=GETDATE()
                    WHERE Level_Name=@lvl
                `);
        } else {
            await pool.request()
                .input('lvl', levelName).input('lbl', levelLabel)
                .input('email', email).input('cc', ccEmail)
                .input('subj', subjectTemplate).input('body', bodyTemplate)
                .input('hrs', escalationHours).input('act', isActive ? 1 : 0)
                .query(`
                    INSERT INTO Escalation_Matrix (Level_Name, Level_Label, Email, CC_Email, Subject_Template, Body_Template, Escalation_Hours, Is_Active)
                    VALUES (@lvl, @lbl, @email, @cc, @subj, @body, @hrs, @act)
                `);
        }
        res.json({ message: 'Escalation Level saved successfully' });
    } catch (err) {
        console.error('Error updating Escalation Matrix:', err);
        res.status(500).json({ message: 'Error updating escalation level' });
    }
});

// ----------------------------------------------------
// 3. Mail Broadcast Logs & Manual Triggers
// ----------------------------------------------------
router.get('/mail-logs', async (req, res) => {
    try {
        const pool = await connectToDb();
        const result = await pool.request().query('SELECT TOP 100 * FROM Mail_Broadcast_Log ORDER BY Sent_At DESC');
        res.json(result.recordset);
    } catch (err) {
        console.error('Error fetching Mail Logs:', err);
        res.status(500).json({ message: 'Error fetching mail logs' });
    }
});

const { getSummaryData, buildEmailHtml, sendLevelSummary } = require('./escalation_summary');

router.post('/escalation-preview/:levelName', async (req, res) => {
    try {
        const { levelName } = req.params;
        const summaries = await getSummaryData();
        const levelData = summaries.find(l => l.Level_Name === levelName);
        
        if (!levelData) return res.status(404).json({ message: 'Level not found or not active.' });
        if (levelData.tickets.length === 0) return res.json({ message: 'No tickets pending for this level', html: '<p>Zero pending tickets</p>' });
        
        // Temporarily override template if user is tweaking it in the frontend
        if (req.body.bodyTemplate) levelData.Body_Template = req.body.bodyTemplate;

        const html = buildEmailHtml(levelData, levelData.tickets);
        res.json({ html });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.post('/escalation-send/:levelName', async (req, res) => {
    try {
        const { levelName } = req.params;
        const summaries = await getSummaryData();
        const levelData = summaries.find(l => l.Level_Name === levelName);
        
        if (!levelData) return res.status(404).json({ message: 'Level not found.' });
        if (levelData.tickets.length === 0) return res.status(400).json({ message: 'Cannot send empty summary (0 tickets).' });
        
        await sendLevelSummary(levelData, levelData.tickets, true);
        res.json({ message: 'Summary email broadcasted successfully.' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
