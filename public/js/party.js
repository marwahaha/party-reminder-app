const loading = document.getElementById('loading');
const partyContent = document.getElementById('partyContent');
const errorContent = document.getElementById('errorContent');

const partyTitle = document.getElementById('partyTitle');
const partyDateTime = document.getElementById('partyDateTime');
const partyLocation = document.getElementById('partyLocation');
const partyDescription = document.getElementById('partyDescription');
const guestList = document.getElementById('guestList');

const phoneForm = document.getElementById('phoneForm');
const rsvpForm = document.getElementById('rsvpForm');
const rsvpTitle = document.getElementById('rsvpTitle');
const rsvpBtn = document.getElementById('rsvpBtn');
const rsvpSuccess = document.getElementById('rsvpSuccess');
const rsvpError = document.getElementById('rsvpError');

const urlParams = new URLSearchParams(window.location.search);
const partyId = urlParams.get('id');
const prefilledPhone = urlParams.get('phone');

let currentPhone = null;
let existingRsvpId = null;
let isEditMode = false;

function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return '+1' + digits;
  } else if (digits.length === 11 && digits[0] === '1') {
    return '+' + digits;
  }
  return null;
}

function formatPhoneDisplay(phone) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
  } else if (digits.length === 11 && digits[0] === '1') {
    return `(${digits.slice(1,4)}) ${digits.slice(4,7)}-${digits.slice(7)}`;
  }
  return phone;
}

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
    return false;
  }

  try {
    const response = await fetch(`/api/parties/${partyId}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error);
    }

    displayParty(data);
    return true;
  } catch (error) {
    showError();
    return false;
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

  const statusOrder = { going: 0, maybe: 1, not_going: 2 };
  const sortedRsvps = [...rsvps].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

  const goingRsvps = rsvps.filter(r => r.status === 'going');
  const totalGoing = goingRsvps.reduce((sum, r) => sum + 1 + (r.plusOnes || 0), 0);

  const html = sortedRsvps.map(rsvp => {
    const plusOnesText = rsvp.plusOnes > 0 ? ` +${rsvp.plusOnes}` : '';
    const messageHtml = rsvp.message ? `<div class="guest-message">"${escapeHtml(rsvp.message)}"</div>` : '';
    const statusClass = rsvp.status === 'going' ? 'going' : (rsvp.status === 'maybe' ? 'maybe' : 'not-going');
    const statusText = rsvp.status === 'going' ? 'Going' : (rsvp.status === 'maybe' ? 'Maybe' : 'Not going');
    return `
      <div class="guest-item">
        <div class="guest-info">
          <span class="guest-name">${escapeHtml(rsvp.name)}${plusOnesText}</span>
          ${messageHtml}
        </div>
        <span class="guest-status ${statusClass}">
          ${statusText}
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

// Step 1: Phone number submission
phoneForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const phoneBtn = document.getElementById('phoneBtn');
  rsvpError.style.display = 'none';

  const rawPhone = document.getElementById('phone').value;
  currentPhone = normalizePhone(rawPhone);

  if (!currentPhone) {
    rsvpError.textContent = 'Please enter a valid 10-digit US phone number';
    rsvpError.style.display = 'block';
    return;
  }

  phoneBtn.disabled = true;
  phoneBtn.textContent = 'Checking...';

  try {
    const response = await fetch(`/api/parties/${partyId}/rsvp/check?phone=${encodeURIComponent(currentPhone)}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to check phone');
    }

    // Update URL with phone number
    const newUrl = new URL(window.location);
    newUrl.searchParams.set('phone', currentPhone);
    history.replaceState(null, '', newUrl);

    phoneForm.style.display = 'none';
    rsvpForm.style.display = 'block';

    if (data.exists) {
      // Edit mode
      isEditMode = true;
      existingRsvpId = data.rsvp.id;
      rsvpTitle.textContent = 'Plans changed?';
      rsvpBtn.textContent = 'Update RSVP';

      // Fill in existing data
      document.getElementById('name').value = data.rsvp.name;
      document.getElementById('message').value = data.rsvp.message || '';
      if (data.rsvp.status === 'going') {
        document.getElementById('going').checked = true;
      } else if (data.rsvp.status === 'maybe') {
        document.getElementById('maybe').checked = true;
      } else {
        document.getElementById('notGoing').checked = true;
      }
      if (data.rsvp.plusOnes > 0) {
        document.getElementById('plusOne').checked = true;
      } else {
        document.getElementById('justMe').checked = true;
      }
    } else {
      // New RSVP mode
      isEditMode = false;
      existingRsvpId = null;
      rsvpTitle.textContent = 'RSVP';
      rsvpBtn.textContent = 'Submit RSVP';
    }

  } catch (error) {
    rsvpError.textContent = error.message;
    rsvpError.style.display = 'block';
    phoneBtn.disabled = false;
    phoneBtn.textContent = 'Continue';
  }
});

// Step 2: RSVP submission
rsvpForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  rsvpBtn.disabled = true;
  rsvpBtn.textContent = isEditMode ? 'Updating...' : 'Submitting...';
  rsvpSuccess.style.display = 'none';
  rsvpError.style.display = 'none';

  const status = document.querySelector('input[name="status"]:checked').value;
  const plusOnesRadio = document.querySelector('input[name="plusOnes"]:checked');
  const formData = {
    name: document.getElementById('name').value,
    phone: currentPhone,
    status: status,
    plusOnes: plusOnesRadio ? parseInt(plusOnesRadio.value) : 0,
    message: document.getElementById('message').value
  };

  try {
    let response;
    if (isEditMode) {
      response = await fetch(`/api/parties/${partyId}/rsvp/${existingRsvpId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
    } else {
      response = await fetch(`/api/parties/${partyId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to submit RSVP');
    }

    rsvpSuccess.textContent = data.message;
    rsvpSuccess.style.display = 'block';
    rsvpForm.style.display = 'none';

    loadParty();

  } catch (error) {
    rsvpError.textContent = error.message;
    rsvpError.style.display = 'block';
  } finally {
    rsvpBtn.disabled = false;
    rsvpBtn.textContent = isEditMode ? 'Update RSVP' : 'Submit RSVP';
  }
});

async function handlePrefilledPhone() {
  if (!prefilledPhone) return;

  const normalized = normalizePhone(prefilledPhone);
  if (!normalized) return;

  currentPhone = normalized;

  try {
    const response = await fetch(`/api/parties/${partyId}/rsvp/check?phone=${encodeURIComponent(currentPhone)}`);
    const data = await response.json();

    if (!response.ok) return;

    phoneForm.style.display = 'none';
    rsvpForm.style.display = 'block';

    if (data.exists) {
      isEditMode = true;
      existingRsvpId = data.rsvp.id;
      rsvpTitle.textContent = 'Plans changed?';
      rsvpBtn.textContent = 'Update RSVP';

      document.getElementById('name').value = data.rsvp.name;
      document.getElementById('message').value = data.rsvp.message || '';
      if (data.rsvp.status === 'going') {
        document.getElementById('going').checked = true;
      } else if (data.rsvp.status === 'maybe') {
        document.getElementById('maybe').checked = true;
      } else {
        document.getElementById('notGoing').checked = true;
      }
      if (data.rsvp.plusOnes > 0) {
        document.getElementById('plusOne').checked = true;
      } else {
        document.getElementById('justMe').checked = true;
      }
    } else {
      isEditMode = false;
      existingRsvpId = null;
      rsvpTitle.textContent = 'RSVP';
      rsvpBtn.textContent = 'Submit RSVP';
    }
  } catch (error) {
    // If prefilled phone check fails, show the normal phone form
  }
}

loadParty().then(success => {
  if (success) handlePrefilledPhone();
});
