// server/escalation.js — Ticket Escalation Scheduler
const { connectToDb } = require('./db');
const { sendEscalationEmail } = require('./mailer');

const CHECK_INTERVAL_MS = 15 * 60 * 1000; // Run every 15 minutes

async function runEscalationCheck() {
    let pool;
    try {
        pool = await connectToDb();

        // 1. Get all active escalation levels
        const levelsResult = await pool.request().query(`
            SELECT Escalation_ID, Level_Name, Level_Label, Email, Escalation_Hours
            FROM Escalation_Matrix
            WHERE Is_Active = 1
            ORDER BY Escalation_Hours ASC
        `);
        const levels = levelsResult.recordset;

        if (!levels.length) return; // No levels configured

        // 2. Get all pending tickets (Open or In Progress) with hours pending
        const ticketsResult = await pool.request().query(`
            SELECT
                t.Ticket_ID,
                t.Ticket_No,
                t.Subject,
                t.Description,
                t.Status,
                t.Priority,
                t.Customer_Name,
                t.customer_number,
                t.asm_name,
                t.rsm_name,
                t.Created_At,
                u.Full_Name AS Assigned_User,
                DATEDIFF(MINUTE, t.Created_At, GETDATE()) / 60.0 AS Hours_Pending
            FROM Ticket_Master t
            LEFT JOIN User_Master u ON t.Assigned_To = u.User_ID
            WHERE t.Status IN ('Open', 'In Progress')
        `);
        const tickets = ticketsResult.recordset;

        if (!tickets.length) return; // No pending tickets

        console.log(`[Escalation] Checking ${tickets.length} pending ticket(s) against ${levels.length} level(s)...`);

        for (const ticket of tickets) {
            for (const level of levels) {
                const hoursPending = parseFloat(ticket.Hours_Pending);

                // Check if threshold crossed
                if (hoursPending < level.Escalation_Hours) continue;

                // Check if already escalated at this level for this ticket
                const alreadyEscalated = await pool.request()
                    .input('ticketId', ticket.Ticket_ID)
                    .input('levelName', level.Level_Name)
                    .query(`
                        SELECT TOP 1 Log_ID FROM Escalation_Log
                        WHERE Ticket_ID = @ticketId AND Level_Name = @levelName
                    `);

                if (alreadyEscalated.recordset.length > 0) continue; // Already sent

                // Send the escalation email
                let emailStatus = 'Sent';
                try {
                    await sendEscalationEmail(ticket, level, hoursPending);
                    console.log(`[Escalation] ✅ ${level.Level_Name} email sent for ${ticket.Ticket_No} (${hoursPending.toFixed(1)} hrs pending) → ${level.Email}`);
                } catch (emailErr) {
                    emailStatus = 'Failed';
                    console.error(`[Escalation] ❌ Failed to send ${level.Level_Name} email for ${ticket.Ticket_No}:`, emailErr.message);
                }

                // Log the escalation attempt (success or failure)
                await pool.request()
                    .input('ticketId', ticket.Ticket_ID)
                    .input('ticketNo', ticket.Ticket_No)
                    .input('levelName', level.Level_Name)
                    .input('escalatedTo', level.Email)
                    .input('hoursPending', hoursPending)
                    .input('emailStatus', emailStatus)
                    .query(`
                        INSERT INTO Escalation_Log
                            (Ticket_ID, Ticket_No, Level_Name, Escalated_To, Hours_Pending, Email_Status)
                        VALUES
                            (@ticketId, @ticketNo, @levelName, @escalatedTo, @hoursPending, @emailStatus)
                    `);
            }
        }

    } catch (err) {
        console.error('[Escalation] Scheduler error:', err.message);
    }
}

function startEscalationScheduler() {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn('[Escalation] ⚠ SMTP_USER / SMTP_PASS not set in .env — escalation emails disabled.');
        return;
    }

    console.log(`[Escalation] Scheduler started. Checking every ${CHECK_INTERVAL_MS / 60000} minutes.`);

    // Run immediately on startup, then on interval
    runEscalationCheck();
    setInterval(runEscalationCheck, CHECK_INTERVAL_MS);
}

module.exports = { startEscalationScheduler };
