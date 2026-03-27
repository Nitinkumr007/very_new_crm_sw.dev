// server/mailer.js — Nodemailer email sender
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for 587
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
    tls: { rejectUnauthorized: false }
});

/**
 * Send escalation email for a pending ticket
 * @param {Object} ticket - Ticket record from DB
 * @param {Object} level  - Escalation level record { Level_Name, Level_Label, Email, Escalation_Hours }
 * @param {number} hoursPending - How long the ticket has been pending
 */
async function sendEscalationEmail(ticket, level, hoursPending) {
    const recipients = level.Email.split(',').map(e => e.trim()).filter(Boolean);

    const hrStr = hoursPending >= 24
        ? `${Math.floor(hoursPending / 24)}d ${Math.round(hoursPending % 24)}h`
        : `${hoursPending.toFixed(1)} hrs`;

    const priorityColors = {
        High: '#ef4444', Urgent: '#dc2626', Medium: '#f59e0b', Low: '#10b981'
    };
    const priorityColor = priorityColors[ticket.Priority] || '#6366f1';

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#4f46e5,#6366f1);padding:32px;text-align:center;">
            <div style="width:56px;height:56px;background:rgba(255,255,255,0.2);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;">
              <span style="font-size:28px;">⚠️</span>
            </div>
            <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">Ticket Escalation Alert</h1>
            <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;font-weight:600;">
              ${level.Level_Name} — ${level.Level_Label}
            </p>
          </td>
        </tr>

        <!-- Ticket Info -->
        <tr>
          <td style="padding:32px;">
            <div style="background:#fef3c7;border:1px solid #fde68a;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
              <p style="margin:0;font-size:13px;color:#92400e;font-weight:600;">
                ⏰ This ticket has been pending for <strong>${hrStr}</strong> without resolution.
                Immediate action is required.
              </p>
            </div>

            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td colspan="2" style="padding:14px 20px;border-bottom:1px solid #e2e8f0;">
                  <span style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Ticket Details</span>
                </td>
              </tr>
              ${[
                ['Ticket No', `<strong style="color:#4f46e5;">${ticket.Ticket_No}</strong>`],
                ['Subject', ticket.Subject],
                ['Customer', `${ticket.Customer_Name || 'N/A'} ${ticket.customer_number ? '· ' + ticket.customer_number : ''}`],
                ['Status', ticket.Status],
                ['Priority', `<span style="color:${priorityColor};font-weight:700;">${ticket.Priority}</span>`],
                ['Assigned To', ticket.Assigned_User || 'Unassigned'],
                ['ASM', ticket.asm_name || 'N/A'],
                ['RSM', ticket.rsm_name || 'N/A'],
                ['Created At', new Date(ticket.Created_At).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })],
                ['Pending For', `<strong style="color:#dc2626;">${hrStr}</strong>`],
              ].map(([label, value]) => `
              <tr>
                <td style="padding:12px 20px;border-bottom:1px solid #f1f5f9;width:35%;font-size:12px;font-weight:600;color:#64748b;">${label}</td>
                <td style="padding:12px 20px;border-bottom:1px solid #f1f5f9;font-size:13px;color:#1e293b;">${value}</td>
              </tr>`).join('')}
            </table>

            ${ticket.Description ? `
            <div style="margin-top:20px;background:#f8fafc;border-radius:10px;padding:16px 20px;border-left:4px solid #6366f1;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;">Description</p>
              <p style="margin:0;font-size:13px;color:#374151;line-height:1.6;">${ticket.Description}</p>
            </div>` : ''}

            <div style="text-align:center;margin-top:28px;">
              <a href="${process.env.APP_URL || 'http://localhost:5173'}/tickets"
                 style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:700;letter-spacing:0.5px;">
                View Ticket in CRM →
              </a>
            </div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;padding:20px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="margin:0;font-size:11px;color:#94a3b8;">
              This is an automated escalation notification from <strong>Gyandhara Industries CRM</strong>.<br>
              Escalation triggered at ${level.Level_Name} threshold of ${level.Escalation_Hours} hours.
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

    await transporter.sendMail({
        from: process.env.MAIL_FROM || `"Gyandhara CRM" <${process.env.SMTP_USER}>`,
        to: recipients.join(', '),
        subject: `[ESCALATION - ${level.Level_Name}] Ticket ${ticket.Ticket_No} Pending for ${hrStr}`,
        html,
    });
}

module.exports = { sendEscalationEmail };
