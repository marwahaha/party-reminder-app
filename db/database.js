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
    status TEXT NOT NULL CHECK (status IN ('going', 'not_going')),
    plus_ones INTEGER DEFAULT 0,
    message TEXT,
    reminder_2d INTEGER DEFAULT 0,
    reminder_2h INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (party_id) REFERENCES parties(id)
  );
`);

// Migration: Add message column if it doesn't exist
try {
  db.exec(`ALTER TABLE rsvps ADD COLUMN message TEXT`);
} catch (e) {
  // Column already exists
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

const getRsvpsNeedingReminder2d = db.prepare(`
  SELECT r.*, p.title, p.date_time, p.location
  FROM rsvps r
  JOIN parties p ON r.party_id = p.id
  WHERE r.phone IS NOT NULL
    AND r.phone != ''
    AND r.status = 'going'
    AND r.reminder_2d = 0
    AND datetime(p.date_time) > datetime('now')
    AND datetime(p.date_time) <= datetime('now', '+2 days', '+15 minutes')
`);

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

const markReminder2dSent = db.prepare(`
  UPDATE rsvps SET reminder_2d = 1 WHERE id = ?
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
  getRsvpsNeedingReminder2d,
  getRsvpsNeedingReminder2h,
  markReminder2dSent,
  markReminder2hSent
};
