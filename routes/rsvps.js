const express = require('express');
const db = require('../db/database');
const sms = require('../services/sms');

const router = express.Router();

// Submit RSVP for a party
router.post('/:partyId/rsvp', async (req, res) => {
  try {
    const { partyId } = req.params;
    const { name, phone, status, plusOnes } = req.body;

    if (!name || !status) {
      return res.status(400).json({ error: 'Name and status are required' });
    }

    if (!['going', 'not_going'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "going" or "not_going"' });
    }

    const plusOnesCount = Math.max(0, Math.min(10, parseInt(plusOnes) || 0));

    // Check party exists
    const party = db.getPartyById.get(partyId);
    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }

    // Create RSVP
    const result = db.createRsvp.run(partyId, name, phone || null, status, plusOnesCount);

    // Send confirmation SMS if phone provided and going
    if (phone && status === 'going') {
      await sms.sendConfirmation(phone, party.title, party.date_time, party.location);
    }

    res.status(201).json({
      id: result.lastInsertRowid,
      partyId,
      name,
      status,
      plusOnes: plusOnesCount,
      message: phone && status === 'going'
        ? 'RSVP confirmed! Check your phone for a confirmation text.'
        : 'RSVP confirmed!'
    });
  } catch (error) {
    console.error('Error creating RSVP:', error);
    res.status(500).json({ error: 'Failed to submit RSVP' });
  }
});

module.exports = router;
