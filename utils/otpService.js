const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendOTP(email, otp, name) {
    const msg = {
        to: email,
        from: {
            email: 'yashagrahari1998@gmail.com',
            name: 'Library Management System'
        },
        subject: 'Your OTP for Login',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
                <h2 style="color: #667eea;">Hello ${name}! 👋</h2>
                <p style="font-size: 16px;">Your OTP for login is:</p>
                <div style="background: #f5f5f5; padding: 20px; text-align: center; border-radius: 5px; margin: 20px 0;">
                    <h1 style="color: #667eea; letter-spacing: 8px; margin: 0; font-size: 36px;">${otp}</h1>
                </div>
                <p style="color: #666;">This OTP is valid for <strong>10 minutes</strong>.</p>
                <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
                <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
                <small style="color: #666;">Library Management System</small>
            </div>
        `
    };
    
    try {
        const response = await sgMail.send(msg);
        console.log('✅ Email sent successfully!');
        console.log('Response:', response[0].statusCode);
        return true;
    } catch (error) {
        console.error('❌ SendGrid Error:', error.message);
        
        // Detailed error logging
        if (error.response) {
            console.error('Status:', error.response.statusCode);
            console.error('Body:', error.response.body);
            console.error('Errors:', JSON.stringify(error.response.body.errors, null, 2));
        }
        
        return false;
    }
}

async function testEmail() {
    console.log('🧪 Testing SendGrid connection...');
    const testOTP = generateOTP();
    const result = await sendOTP('yashagrahari1998@gmail.com', testOTP, 'Test User');
    if (result) {
        console.log('✅ Test email sent! Check your inbox.');
        console.log('🔢 Test OTP:', testOTP);
    } else {
        console.log('❌ Test email failed. Check errors above.');
    }
}

// testEmail();

module.exports = { generateOTP, sendOTP };