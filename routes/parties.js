const express = require('express');
const crypto = require('crypto');
const db = require('../db/database');

const router = express.Router();

// Create a new party
router.post('/', (req, res) => {
  try {
    const { title, description, location, dateTime } = req.body;

    if (!title || !dateTime) {
      return res.status(400).json({ error: 'Title and date/time are required' });
    }

    const id = crypto.randomUUID();
    db.createParty.run(id, title, description || '', location || '', dateTime);

    res.status(201).json({
      id,
      title,
      description,
      location,
      dateTime,
      link: `/party.html?id=${id}`
    });
  } catch (error) {
    console.error('Error creating party:', error);
    res.status(500).json({ error: 'Failed to create party' });
  }
});

// Get party by ID
router.get('/:id', (req, res) => {
  try {
    const party = db.getPartyById.get(req.params.id);

    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    const rsvps = db.getRsvpsByPartyId.all(req.params.id);

    res.json({
      ...party,
      rsvps: rsvps.map(r => ({
        id: r.id,
        name: r.name,
        status: r.status,
        createdAt: r.created_at
      }))
    });
  } catch (error) {
    console.error('Error getting party:', error);
    res.status(500).json({ error: 'Failed to get party' });
  }
});

module.exports = router;
