const QRCode = require('qrcode');

// Your UPI ID (replace with actual)
const UPI_ID = '9891456914@slc'; // or yourname@upi
const MERCHANT_NAME = 'College Library';

/**
 * Generate UPI Payment QR Code
 * @param {number} amount - Amount in rupees
 * @param {string} studentName - Student name
 * @param {string} transactionNote - Payment description
 * @returns {Promise<string>} - Base64 QR code image
 */
async function generatePaymentQR(amount, studentName, transactionNote) {
    // UPI Payment URL Format
    const upiUrl = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${amount}&cu=INR&tn=${encodeURIComponent(transactionNote)}`;
    
    try {
        // Generate QR code as Data URL (base64)
        const qrCodeDataURL = await QRCode.toDataURL(upiUrl, {
            width: 300,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });
        
        return qrCodeDataURL;
    } catch (err) {
        console.error('QR Code generation error:', err);
        throw new Error('Failed to generate payment QR code');
    }
}

/**
 * Generate payment link for mobile apps
 */
function generatePaymentLink(amount, studentName, transactionNote) {
    return `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${amount}&cu=INR&tn=${encodeURIComponent(transactionNote)}`;
}

module.exports = {
    generatePaymentQR,
    generatePaymentLink
};