const cron = require('node-cron');
const db = require('../db/database');
const sms = require('./sms');

function startScheduler() {
  // Run every 15 minutes
  cron.schedule('*/15 * * * *', async () => {
    console.log('Running reminder check...');
    await processReminders();
  });

  console.log('Reminder scheduler started (runs every 15 minutes)');
}

async function processReminders() {
  // Process 1-week reminders for "maybe" RSVPs
  const reminders1w = db.getRsvpsNeedingReminder1w.all();
  console.log(`Found ${reminders1w.length} maybe guests needing 1-week reminder`);

  for (const rsvp of reminders1w) {
    try {
      await sms.sendReminder1Week(rsvp.phone, rsvp.title, rsvp.date_time, rsvp.location);
      db.markReminder1wSent.run(rsvp.id);
      console.log(`1-week reminder sent to ${rsvp.name}`);
    } catch (error) {
      console.error(`Failed to send 1-week reminder to ${rsvp.name}: ${error.message}`);
    }
  }

  // Process 2-hour reminders for "going" RSVPs
  const reminders2h = db.getRsvpsNeedingReminder2h.all();
  console.log(`Found ${reminders2h.length} going guests needing 2-hour reminder`);

  for (const rsvp of reminders2h) {
    try {
      await sms.sendReminder2Hours(rsvp.phone, rsvp.title, rsvp.date_time, rsvp.location);
      db.markReminder2hSent.run(rsvp.id);
      console.log(`2-hour reminder sent to ${rsvp.name}`);
    } catch (error) {
      console.error(`Failed to send 2-hour reminder to ${rsvp.name}: ${error.message}`);
    }
  }
}

module.exports = {
  startScheduler,
  processReminders
};
