const { sendEscalationEmail } = require('./mailer');
require('dotenv').config();

async function testMail() {
    const testTicket = {
        Ticket_No: 'TEST-12345',
        Subject: 'Test Email from CRM System',
        Description: 'This is a test email to verify the SMTP configuration and escalation system.',
        Created_At: new Date(),
        Status: 'Open',
        Customer_Name: 'Nitin Kumar (Test)',
        Priority: 'High',
        Assigned_User: 'System Admin'
    };

    const testLevel = {
        Level_Name: 'TEST',
        Level_Label: 'Verification Level',
        Email: 'nitin.kumar@gyandhara.com',
        Escalation_Hours: 0
    };

    console.log(`Attempting to send test email to ${testLevel.Email}...`);
    
    try {
        await sendEscalationEmail(testTicket, testLevel, 0.5);
        console.log('✅ Test email sent successfully!');
    } catch (error) {
        console.error('❌ Failed to send test email:', error);
    }
}

testMail();
