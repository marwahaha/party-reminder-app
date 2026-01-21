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
  // Process 2-day reminders
  const reminders2d = db.getRsvpsNeedingReminder2d.all();
  console.log(`Found ${reminders2d.length} guests needing 2-day reminder`);

  for (const rsvp of reminders2d) {
    try {
      await sms.sendReminder2Days(rsvp.phone, rsvp.title, rsvp.date_time, rsvp.location);
      db.markReminder2dSent.run(rsvp.id);
      console.log(`2-day reminder sent to ${rsvp.name}`);
    } catch (error) {
      console.error(`Failed to send 2-day reminder to ${rsvp.name}: ${error.message}`);
    }
  }

  // Process 2-hour reminders
  const reminders2h = db.getRsvpsNeedingReminder2h.all();
  console.log(`Found ${reminders2h.length} guests needing 2-hour reminder`);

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
