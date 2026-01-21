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
    const editToken = crypto.randomUUID();
    db.createParty.run(id, editToken, title, description || '', location || '', dateTime);

    res.status(201).json({
      id,
      title,
      description,
      location,
      dateTime,
      link: `/party.html?id=${id}`,
      editLink: `/edit.html?token=${editToken}`
    });
  } catch (error) {
    console.error('Error creating party:', error);
    res.status(500).json({ error: 'Failed to create party' });
  }
});

// Get party by edit token (for editing)
router.get('/edit/:token', (req, res) => {
  try {
    const party = db.getPartyByEditToken.get(req.params.token);

    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    const rsvps = db.getRsvpsByPartyId.all(party.id);

    res.json({
      id: party.id,
      title: party.title,
      description: party.description,
      location: party.location,
      date_time: party.date_time,
      created_at: party.created_at,
      rsvps: rsvps.map(r => ({
        id: r.id,
        name: r.name,
        status: r.status,
        plusOnes: r.plus_ones || 0,
        message: r.message || '',
        phone: r.phone ? '***' + r.phone.slice(-4) : null,
        createdAt: r.created_at
      }))
    });
  } catch (error) {
    console.error('Error getting party for edit:', error);
    res.status(500).json({ error: 'Failed to get party' });
  }
});

// Update party by edit token
router.put('/edit/:token', (req, res) => {
  try {
    const { title, description, location, dateTime } = req.body;

    if (!title || !dateTime) {
      return res.status(400).json({ error: 'Title and date/time are required' });
    }

    const party = db.getPartyByEditToken.get(req.params.token);
    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    db.updateParty.run(title, description || '', location || '', dateTime, req.params.token);

    res.json({
      id: party.id,
      title,
      description,
      location,
      dateTime,
      message: 'Party updated successfully'
    });
  } catch (error) {
    console.error('Error updating party:', error);
    res.status(500).json({ error: 'Failed to update party' });
  }
});

// Delete RSVP by edit token
router.delete('/edit/:token/rsvp/:rsvpId', (req, res) => {
  try {
    const party = db.getPartyByEditToken.get(req.params.token);
    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    const result = db.deleteRsvp.run(req.params.rsvpId, party.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'RSVP not found' });
    }

    res.json({ message: 'RSVP deleted' });
  } catch (error) {
    console.error('Error deleting RSVP:', error);
    res.status(500).json({ error: 'Failed to delete RSVP' });
  }
});

// Get party by ID (public - no edit token) - must be last due to :id wildcard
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
        plusOnes: r.plus_ones || 0,
        message: r.message || '',
        createdAt: r.created_at
      }))
    });
  } catch (error) {
    console.error('Error getting party:', error);
    res.status(500).json({ error: 'Failed to get party' });
  }
});

module.exports = router;
