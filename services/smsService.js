// services/smsService.js
const twilio = require('twilio');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

/**
 * Sends an SMS alert to an agent or logs a mock alert to the console if Twilio is unconfigured.
 * @param {string} toPhone - Recipient phone number in international format (+234...)
 * @param {string} messageBody - The SMS message content
 */
async function sendSMSAlert(toPhone, messageBody) {
  // Safe Fallback: If Twilio credentials are missing, simulate sending SMS without crashing
  if (!accountSid || !authToken || !twilioPhone) {
    console.log('\n--------------------------------------------------');
    console.log('[SMS Fallback / Mock Alert Delivered]');
    console.log(`To: ${toPhone}`);
    console.log(`Message: ${messageBody}`);
    console.log('--------------------------------------------------\n');
    
    return { 
      success: true, 
      mocked: true, 
      recipient: toPhone,
      message: messageBody 
    };
  }

  // Real Twilio Delivery
  try {
    const client = twilio(accountSid, authToken);
    const message = await client.messages.create({
      body: messageBody,
      from: twilioPhone,
      to: toPhone
    });

    console.log(`[Twilio SMS Sent Successfully] SID: ${message.sid}`);
    return { success: true, sid: message.sid, mocked: false };
  } catch (error) {
    console.error('[Twilio SMS Error]:', error.message);
    return { success: false, error: error.message, mocked: false };
  }c
}

module.exports = { sendSMSAlert };