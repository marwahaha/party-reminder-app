const loading = document.getElementById('loading');
const partyContent = document.getElementById('partyContent');
const errorContent = document.getElementById('errorContent');

const partyTitle = document.getElementById('partyTitle');
const partyDateTime = document.getElementById('partyDateTime');
const partyLocation = document.getElementById('partyLocation');
const partyDescription = document.getElementById('partyDescription');
const guestList = document.getElementById('guestList');

const rsvpForm = document.getElementById('rsvpForm');
const rsvpBtn = document.getElementById('rsvpBtn');
const rsvpSuccess = document.getElementById('rsvpSuccess');
const rsvpError = document.getElementById('rsvpError');
const plusOnesGroup = document.getElementById('plusOnesGroup');

// Get party ID from URL
const urlParams = new URLSearchParams(window.location.search);
const partyId = urlParams.get('id');

// Show/hide plus ones based on status
document.querySelectorAll('input[name="status"]').forEach(radio => {
  radio.addEventListener('change', (e) => {
    plusOnesGroup.style.display = e.target.value === 'going' ? 'block' : 'none';
    if (e.target.value !== 'going') {
      document.getElementById('justMe').checked = true;
    }
  });
});

function formatDateTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

async function loadParty() {
  if (!partyId) {
    showError();
    return;
  }

  try {
    const response = await fetch(`/api/parties/${partyId}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error);
    }

    displayParty(data);
  } catch (error) {
    showError();
  }
}

function displayParty(party) {
  loading.style.display = 'none';
  partyContent.style.display = 'block';

  partyTitle.textContent = party.title;
  partyDateTime.textContent = formatDateTime(party.date_time);
  partyLocation.textContent = party.location || 'TBD';

  if (party.description) {
    partyDescription.textContent = party.description;
    partyDescription.style.display = 'block';
  } else {
    partyDescription.style.display = 'none';
  }

  document.title = `${party.title} - Party Reminder`;

  renderGuestList(party.rsvps);
}

function renderGuestList(rsvps) {
  if (!rsvps || rsvps.length === 0) {
    guestList.innerHTML = '<p class="no-guests">No RSVPs yet. Be the first!</p>';
    return;
  }

  const goingRsvps = rsvps.filter(r => r.status === 'going');
  const totalGoing = goingRsvps.reduce((sum, r) => sum + 1 + (r.plusOnes || 0), 0);

  const html = rsvps.map(rsvp => {
    const plusOnesText = rsvp.plusOnes > 0 ? ` +${rsvp.plusOnes}` : '';
    return `
      <div class="guest-item">
        <span class="guest-name">${escapeHtml(rsvp.name)}${plusOnesText}</span>
        <span class="guest-status ${rsvp.status === 'going' ? 'going' : 'not-going'}">
          ${rsvp.status === 'going' ? 'Going' : 'Not going'}
        </span>
      </div>
    `;
  }).join('');

  guestList.innerHTML = `
    <p style="color: #666; margin-bottom: 12px;">${totalGoing} attending</p>
    ${html}
  `;
}

function showError() {
  loading.style.display = 'none';
  errorContent.style.display = 'block';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

rsvpForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  rsvpBtn.disabled = true;
  rsvpBtn.textContent = 'Submitting...';
  rsvpSuccess.style.display = 'none';
  rsvpError.style.display = 'none';

  const status = document.querySelector('input[name="status"]:checked').value;
  const plusOnesRadio = document.querySelector('input[name="plusOnes"]:checked');
  const formData = {
    name: document.getElementById('name').value,
    phone: document.getElementById('phone').value,
    status: status,
    plusOnes: status === 'going' && plusOnesRadio ? parseInt(plusOnesRadio.value) : 0
  };

  try {
    const response = await fetch(`/api/parties/${partyId}/rsvp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(formData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to submit RSVP');
    }

    rsvpSuccess.textContent = data.message;
    rsvpSuccess.style.display = 'block';
    rsvpForm.reset();
    plusOnesGroup.style.display = 'none';
    document.getElementById('justMe').checked = true;

    // Reload party to update guest list
    loadParty();

  } catch (error) {
    rsvpError.textContent = error.message;
    rsvpError.style.display = 'block';
  } finally {
    rsvpBtn.disabled = false;
    rsvpBtn.textContent = 'Submit RSVP';
  }
});

// Load party on page load
loadParty();
