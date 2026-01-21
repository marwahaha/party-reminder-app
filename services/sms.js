const twilio = require('twilio');

let client = null;
let fromNumber = null;

function initTwilio() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (accountSid && authToken && fromNumber) {
    client = twilio(accountSid, authToken);
    console.log('Twilio initialized successfully');
    return true;
  } else {
    console.log('Twilio credentials not configured - SMS will be logged only');
    return false;
  }
}

async function sendSms(to, message) {
  console.log(`SMS to ${to}: ${message}`);

  if (!client) {
    console.log('(Twilio not configured - message not actually sent)');
    return { success: true, mock: true };
  }

  try {
    const result = await client.messages.create({
      body: message,
      from: fromNumber,
      to: to
    });
    console.log(`SMS sent successfully: ${result.sid}`);
    return { success: true, sid: result.sid };
  } catch (error) {
    console.error(`Failed to send SMS: ${error.message}`);
    return { success: false, error: error.message };
  }
}

function formatDateTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

async function sendConfirmation(phone, partyTitle, partyDateTime, partyLocation) {
  const dateStr = formatDateTime(partyDateTime);
  const message = `You're confirmed for "${partyTitle}"! See you ${dateStr} at ${partyLocation}. We'll send you reminders before the event.`;
  return sendSms(phone, message);
}

async function sendReminder2Days(phone, partyTitle, partyDateTime, partyLocation) {
  const dateStr = formatDateTime(partyDateTime);
  const message = `Reminder: "${partyTitle}" is in 2 days! ${dateStr} at ${partyLocation}. See you there!`;
  return sendSms(phone, message);
}

async function sendReminder2Hours(phone, partyTitle, partyDateTime, partyLocation) {
  const message = `"${partyTitle}" starts in 2 hours at ${partyLocation}. See you soon!`;
  return sendSms(phone, message);
}

module.exports = {
  initTwilio,
  sendSms,
  sendConfirmation,
  sendReminder2Days,
  sendReminder2Hours
};
