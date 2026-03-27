const { connectToDb } = require('./db');
const nodemailer = require('nodemailer');

async function getSmtpTransporter() {
    const pool = await connectToDb();
    const result = await pool.request().query('SELECT TOP 1 * FROM SMTP_Config');
    if (!result.recordset.length) throw new Error("SMTP Configuration missing.");

    const config = result.recordset[0];
    const transporter = nodemailer.createTransport({
        host: config.SMTP_Host,
        port: parseInt(config.SMTP_Port),
        secure: parseInt(config.SMTP_Port) === 465,
        auth: {
            user: config.SMTP_User,
            pass: config.SMTP_Pass
        },
        tls: { rejectUnauthorized: false }
    });
    return { transporter, config };
}

// Helper to get pending tickets aggregated by Level
async function getSummaryData() {
    const pool = await connectToDb();

    const levelsResult = await pool.request().query('SELECT * FROM Escalation_Matrix WHERE Is_Active=1 ORDER BY Escalation_Hours DESC');
    const levels = levelsResult.recordset;

    if (!levels.length) return [];

    const ticketsResult = await pool.request().query(`
        SELECT 
            t.Ticket_ID, t.Ticket_No, t.Subject, t.Status, t.Priority, 
            t.Customer_Name, t.asm_name, t.rsm_name, t.Created_At,
            u.Full_Name AS Assigned_User,
            DATEDIFF(MINUTE, t.Created_At, GETDATE()) / 60.0 AS Hours_Pending
        FROM Ticket_Master t
        LEFT JOIN User_Master u ON t.Assigned_To = u.User_ID
        WHERE t.Status IN ('Open', 'In Progress')
    `);
    const tickets = ticketsResult.recordset;

    // Map tickets to their highest active level
    const summaryByLevel = levels.map(l => ({ ...l, tickets: [] }));

    for (const ticket of tickets) {
        const hp = parseFloat(ticket.Hours_Pending);
        // levels are sorted DESC, so the first one it's greater than is its max level
        const assignedLevel = summaryByLevel.find(l => hp >= l.Escalation_Hours);
        if (assignedLevel) {
            assignedLevel.tickets.push(ticket);
        }
    }

    return summaryByLevel; // Array of levels with nested `.tickets`
}

function generateTableHtml(tickets) {
    if (!tickets || tickets.length === 0) return '<p>No pending tickets at this level.</p>';
    
    let html = `
    <table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; font-size: 12px;">
        <tr style="background-color: #f1f5f9; color: #334155; text-align: left;">
            <th>Ticket No</th>
            <th>Subject</th>
            <th>Customer</th>
            <th>Priority</th>
            <th>Assigned</th>
            <th>Pending Hours</th>
        </tr>
    `;

    for (const t of tickets) {
        const priorityColor = t.Priority === 'High' || t.Priority === 'Urgent' ? '#ef4444' : '#64748b';
        html += `
        <tr>
            <td style="font-weight: bold; color: #0284c7;">${t.Ticket_No}</td>
            <td>${t.Subject || 'N/A'}</td>
            <td>${t.Customer_Name || 'N/A'}</td>
            <td style="color: ${priorityColor}; font-weight: bold;">${t.Priority || 'N/A'}</td>
            <td>${t.Assigned_User || 'Unassigned'}</td>
            <td style="font-weight: bold; color: #dc2626;">${parseFloat(t.Hours_Pending).toFixed(1)} hrs</td>
        </tr>`;
    }

    html += `</table>`;
    return html;
}

// Generate the whole email HTML for preview or sending
function buildEmailHtml(level, tickets) {
    const tableHtml = generateTableHtml(tickets);
    
    let body = level.Body_Template || '';
    body = body.replace(/\{\{TicketTable\}\}/gi, tableHtml);
    body = body.replace(/\{\{LevelName\}\}/gi, level.Level_Name);
    body = body.replace(/\{\{Date\}\}/gi, new Date().toLocaleDateString());
    body = body.replace(/\{\{TicketCount\}\}/gi, tickets.length.toString());

    return `
    <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b;">
            ${body}
        </body>
    </html>
    `;
}

// Core send function
async function sendLevelSummary(level, tickets, isManual = false) {
    if (!level.Email) {
        throw new Error(`No "To" email configured for level ${level.Level_Name}`);
    }

    const { transporter, config } = await getSmtpTransporter();
    const htmlObj = buildEmailHtml(level, tickets);
    
    let subject = level.Subject_Template || `Pending Tickets Summary - ${level.Level_Name}`;
    subject = subject.replace(/\{\{TicketCount\}\}/gi, tickets.length.toString());
    subject = subject.replace(/\{\{Date\}\}/gi, new Date().toLocaleDateString());

    const recipients = level.Email.split(',').map(e => e.trim());
    const cc = level.CC_Email ? level.CC_Email.split(',').map(e => e.trim()) : [];

    let status = 'Sent';
    let errorMessage = '';

    try {
        await transporter.sendMail({
            from: config.From_Email || `"CRM System" <${config.SMTP_User}>`,
            to: recipients.join(', '),
            cc: cc.join(', '),
            subject: isManual ? `[Manual] ${subject}` : subject,
            html: htmlObj
        });
        console.log(`[Summary Mail] Success -> sent ${level.Level_Name} summary (${tickets.length} tickets).`);
    } catch (err) {
        status = 'Failed';
        errorMessage = err.message;
        console.error(`[Summary Mail] Error -> ${level.Level_Name}:`, err.message);
    }

    // Log the event
    try {
        const pool = await connectToDb();
        await pool.request()
            .input('lvl', level.Level_Name)
            .input('tix', tickets.length)
            .input('to', recipients.join(', '))
            .input('cc', cc.join(', '))
            .input('status', status)
            .input('err', errorMessage)
            .query(`
                INSERT INTO Mail_Broadcast_Log (Level_Name, Total_Tickets_Included, To_Email, CC_Email, Status, Error_Message)
                VALUES (@lvl, @tix, @to, @cc, @status, @err)
            `);
    } catch (logErr) {
        console.error('Failed to write Mail_Broadcast_Log:', logErr);
    }

    if (status === 'Failed') throw new Error(errorMessage);
}

// ----------------------------------------------------
// CRON SCHEDULER
// ----------------------------------------------------
let lastRunDateStr = '';

async function checkAndSendDailySummaries() {
    try {
        const pool = await connectToDb();
        const cfgResult = await pool.request().query('SELECT TOP 1 Daily_Schedule_Time FROM SMTP_Config');
        if (!cfgResult.recordset.length) return;
        
        let dbTimeStr = cfgResult.recordset[0].Daily_Schedule_Time; // Typically '10:00:00.0000000' from DB depending on driver
        if (!dbTimeStr) return;
        
        // Convert JS time to check
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        
        // Parse DB time
        // If it's a JS Date object returned by the driver
        let targetHours = 10, targetMinutes = 0;
        if (dbTimeStr instanceof Date) {
            targetHours = dbTimeStr.getUTCHours();
            targetMinutes = dbTimeStr.getUTCMinutes();
        } else if (typeof dbTimeStr === 'string') {
            const parts = dbTimeStr.split(':');
            targetHours = parseInt(parts[0], 10);
            targetMinutes = parseInt(parts[1], 10);
        }

        // Have we already run today?
        if (lastRunDateStr === dateStr) return; 

        const currentHours = now.getHours();
        const currentMinutes = now.getMinutes();

        // If current time passes the trigger time
        // e.g., trigger is 10:00, current is 10:01
        if (currentHours > targetHours || (currentHours === targetHours && currentMinutes >= targetMinutes)) {
            console.log(`[Summary Mail] Triggering daily broadcast... (Target: ${targetHours}:${targetMinutes})`);
            lastRunDateStr = dateStr; // mark as run for today
            
            const summaryByLevel = await getSummaryData();
            for (const level of summaryByLevel) {
                // Only send if there are tickets, or maybe always send?
                // Usually summaries are sent if there are tickets.
                if (level.tickets.length > 0) {
                    await sendLevelSummary(level, level.tickets, false).catch(e => console.error("Summary error:", e));
                }
            }
        }
    } catch (e) {
        console.error('[Summary Mail] Scheduler Error:', e);
    }
}

function startSummaryScheduler() {
    console.log('[Summary Mail] Starting cron listener (1 min interval).');
    setInterval(checkAndSendDailySummaries, 60 * 1000); // Check every minute
    // do a check immediately just in case
    setTimeout(checkAndSendDailySummaries, 5000);
}

module.exports = {
    getSummaryData,
    buildEmailHtml,
    sendLevelSummary,
    startSummaryScheduler
};
