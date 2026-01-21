const express = require('express');
const db = require('../db/database');
const sms = require('../services/sms');

const router = express.Router();

// Check if phone has RSVP'd
router.get('/:partyId/rsvp/check', (req, res) => {
  try {
    const { partyId } = req.params;
    const { phone } = req.query;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const party = db.getPartyById.get(partyId);
    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    const rsvp = db.getRsvpByPhone.get(partyId, phone);

    if (rsvp) {
      res.json({
        exists: true,
        rsvp: {
          id: rsvp.id,
          name: rsvp.name,
          status: rsvp.status,
          plusOnes: rsvp.plus_ones || 0,
          message: rsvp.message || ''
        }
      });
    } else {
      res.json({ exists: false });
    }
  } catch (error) {
    console.error('Error checking RSVP:', error);
    res.status(500).json({ error: 'Failed to check RSVP' });
  }
});

// Submit RSVP for a party
router.post('/:partyId/rsvp', async (req, res) => {
  try {
    const { partyId } = req.params;
    const { name, phone, status, plusOnes, message } = req.body;

    if (!name || !status || !phone) {
      return res.status(400).json({ error: 'Name, phone, and status are required' });
    }

    if (!['going', 'maybe', 'not_going'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "going", "maybe", or "not_going"' });
    }

    const plusOnesCount = Math.max(0, Math.min(10, parseInt(plusOnes) || 0));

    const party = db.getPartyById.get(partyId);
    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    // Check if already RSVP'd
    const existing = db.getRsvpByPhone.get(partyId, phone);
    if (existing) {
      return res.status(400).json({ error: 'Phone number already has an RSVP' });
    }

    const rsvpMessage = message ? message.trim().slice(0, 500) : null;
    const result = db.createRsvp.run(partyId, name, phone, status, plusOnesCount, rsvpMessage);

    if (status === 'going') {
      await sms.sendConfirmation(phone, party.title, party.date_time, party.location);
    }

    res.status(201).json({
      id: result.lastInsertRowid,
      partyId,
      name,
      status,
      plusOnes: plusOnesCount,
      message: status === 'going'
        ? 'RSVP confirmed! Check your phone for a confirmation text.'
        : 'RSVP confirmed!'
    });
  } catch (error) {
    console.error('Error creating RSVP:', error);
    res.status(500).json({ error: 'Failed to submit RSVP' });
  }
});

// Update RSVP
router.put('/:partyId/rsvp/:rsvpId', async (req, res) => {
  try {
    const { partyId, rsvpId } = req.params;
    const { name, status, plusOnes, message } = req.body;

    if (!name || !status) {
      return res.status(400).json({ error: 'Name and status are required' });
    }

    if (!['going', 'maybe', 'not_going'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "going", "maybe", or "not_going"' });
    }

    const plusOnesCount = Math.max(0, Math.min(10, parseInt(plusOnes) || 0));

    const party = db.getPartyById.get(partyId);
    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    const rsvpMessage = message ? message.trim().slice(0, 500) : null;
    db.updateRsvp.run(name, status, plusOnesCount, rsvpMessage, rsvpId);

    res.json({
      id: rsvpId,
      name,
      status,
      plusOnes: plusOnesCount,
      message: 'RSVP updated!'
    });
  } catch (error) {
    console.error('Error updating RSVP:', error);
    res.status(500).json({ error: 'Failed to update RSVP' });
  }
});

module.exports = router;
