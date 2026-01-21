const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'party.db'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS parties (
    id TEXT PRIMARY KEY,
    edit_token TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    date_time TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS rsvps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    party_id TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    status TEXT NOT NULL CHECK (status IN ('going', 'maybe', 'not_going')),
    plus_ones INTEGER DEFAULT 0,
    message TEXT,
    reminder_1w INTEGER DEFAULT 0,
    reminder_2h INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (party_id) REFERENCES parties(id)
  );
`);

// Migrations
try {
  db.exec(`ALTER TABLE rsvps ADD COLUMN message TEXT`);
} catch (e) {}

try {
  db.exec(`ALTER TABLE rsvps ADD COLUMN reminder_1w INTEGER DEFAULT 0`);
} catch (e) {}

// Migration: Update CHECK constraint to allow 'maybe' status
// SQLite doesn't support altering constraints, so we recreate the table
try {
  const tableInfo = db.prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name='rsvps'`).get();
  if (tableInfo && tableInfo.sql && !tableInfo.sql.includes("'maybe'")) {
    db.exec(`
      CREATE TABLE rsvps_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        party_id TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT,
        status TEXT NOT NULL CHECK (status IN ('going', 'maybe', 'not_going')),
        plus_ones INTEGER DEFAULT 0,
        message TEXT,
        reminder_1w INTEGER DEFAULT 0,
        reminder_2h INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (party_id) REFERENCES parties(id)
      );
      INSERT INTO rsvps_new SELECT id, party_id, name, phone, status, plus_ones, message,
        COALESCE(reminder_1w, reminder_2d, 0), reminder_2h, created_at FROM rsvps;
      DROP TABLE rsvps;
      ALTER TABLE rsvps_new RENAME TO rsvps;
    `);
    console.log('Migrated rsvps table to support maybe status');
  }
} catch (e) {
  console.log('Migration note:', e.message);
}

// Party functions
const createParty = db.prepare(`
  INSERT INTO parties (id, edit_token, title, description, location, date_time)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const getPartyById = db.prepare(`
  SELECT id, title, description, location, date_time, created_at FROM parties WHERE id = ?
`);

const getPartyByEditToken = db.prepare(`
  SELECT * FROM parties WHERE edit_token = ?
`);

const updateParty = db.prepare(`
  UPDATE parties SET title = ?, description = ?, location = ?, date_time = ?
  WHERE edit_token = ?
`);

// RSVP functions
const createRsvp = db.prepare(`
  INSERT INTO rsvps (party_id, name, phone, status, plus_ones, message)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const getRsvpsByPartyId = db.prepare(`
  SELECT * FROM rsvps WHERE party_id = ?
`);

const getRsvpByPhone = db.prepare(`
  SELECT * FROM rsvps WHERE party_id = ? AND phone = ?
`);

const updateRsvp = db.prepare(`
  UPDATE rsvps SET name = ?, status = ?, plus_ones = ?, message = ? WHERE id = ?
`);

// 1 week reminder for "maybe" RSVPs
const getRsvpsNeedingReminder1w = db.prepare(`
  SELECT r.*, p.title, p.date_time, p.location
  FROM rsvps r
  JOIN parties p ON r.party_id = p.id
  WHERE r.phone IS NOT NULL
    AND r.phone != ''
    AND r.status = 'maybe'
    AND r.reminder_1w = 0
    AND datetime(p.date_time) > datetime('now')
    AND datetime(p.date_time) <= datetime('now', '+7 days', '+15 minutes')
`);

// 2 hour reminder for "going" RSVPs
const getRsvpsNeedingReminder2h = db.prepare(`
  SELECT r.*, p.title, p.date_time, p.location
  FROM rsvps r
  JOIN parties p ON r.party_id = p.id
  WHERE r.phone IS NOT NULL
    AND r.phone != ''
    AND r.status = 'going'
    AND r.reminder_2h = 0
    AND datetime(p.date_time) > datetime('now')
    AND datetime(p.date_time) <= datetime('now', '+2 hours', '+15 minutes')
`);

const markReminder1wSent = db.prepare(`
  UPDATE rsvps SET reminder_1w = 1 WHERE id = ?
`);

const markReminder2hSent = db.prepare(`
  UPDATE rsvps SET reminder_2h = 1 WHERE id = ?
`);

const deleteRsvp = db.prepare(`
  DELETE FROM rsvps WHERE id = ? AND party_id = ?
`);

module.exports = {
  db,
  createParty,
  getPartyById,
  getPartyByEditToken,
  updateParty,
  createRsvp,
  getRsvpsByPartyId,
  getRsvpByPhone,
  updateRsvp,
  deleteRsvp,
  getRsvpsNeedingReminder1w,
  getRsvpsNeedingReminder2h,
  markReminder1wSent,
  markReminder2hSent
};
