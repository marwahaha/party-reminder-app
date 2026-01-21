const loading = document.getElementById('loading');
const editContent = document.getElementById('editContent');
const errorContent = document.getElementById('errorContent');
const form = document.getElementById('editPartyForm');
const submitBtn = document.getElementById('submitBtn');
const successMessage = document.getElementById('successMessage');
const errorMessage = document.getElementById('errorMessage');
const guestList = document.getElementById('guestList');
const shareLink = document.getElementById('shareLink');

const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get('token');

let partyId = null;

async function loadParty() {
  if (!token) {
    showError();
    return;
  }

  try {
    const response = await fetch(`/api/parties/edit/${token}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error);
    }

    partyId = data.id;
    displayParty(data);
  } catch (error) {
    showError();
  }
}

function displayParty(party) {
  loading.style.display = 'none';
  editContent.style.display = 'block';

  document.getElementById('title').value = party.title;
  document.getElementById('location').value = party.location || '';
  document.getElementById('description').value = party.description || '';

  // Format date for datetime-local input
  const date = new Date(party.date_time);
  const localDateTime = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  document.getElementById('dateTime').value = localDateTime;

  shareLink.value = window.location.origin + '/party.html?id=' + party.id;

  document.title = `Edit: ${party.title} - Party Reminder`;

  renderGuestList(party.rsvps);
}

function renderGuestList(rsvps) {
  if (!rsvps || rsvps.length === 0) {
    guestList.innerHTML = '<p class="no-guests">No RSVPs yet.</p>';
    return;
  }

  const statusOrder = { going: 0, maybe: 1, not_going: 2 };
  const sortedRsvps = [...rsvps].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

  const goingRsvps = rsvps.filter(r => r.status === 'going');
  const maybeRsvps = rsvps.filter(r => r.status === 'maybe');
  const notGoingRsvps = rsvps.filter(r => r.status === 'not_going');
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
          ${rsvp.phone ? `<span style="color: #999; font-size: 14px;"> (${rsvp.phone})</span>` : ''}
          ${messageHtml}
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span class="guest-status ${statusClass}">
            ${statusText}
          </span>
          <button type="button" onclick="deleteRsvp(${rsvp.id})" class="delete-btn" title="Delete RSVP">x</button>
        </div>
      </div>
    `;
  }).join('');

  guestList.innerHTML = `
    <p style="color: #666; margin-bottom: 12px;">${totalGoing} going, ${maybeRsvps.length} maybe, ${notGoingRsvps.length} not going</p>
    ${html}
  `;
}

async function deleteRsvp(rsvpId) {
  if (!confirm('Delete this RSVP?')) return;

  try {
    const response = await fetch(`/api/parties/edit/${token}/rsvp/${rsvpId}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to delete RSVP');
    }

    loadParty();
  } catch (error) {
    alert(error.message);
  }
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

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';
  successMessage.style.display = 'none';
  errorMessage.style.display = 'none';

  const formData = {
    title: document.getElementById('title').value,
    dateTime: document.getElementById('dateTime').value,
    location: document.getElementById('location').value,
    description: document.getElementById('description').value
  };

  try {
    const response = await fetch(`/api/parties/edit/${token}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(formData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to update party');
    }

    successMessage.style.display = 'block';
    setTimeout(() => {
      successMessage.style.display = 'none';
    }, 3000);

  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.style.display = 'block';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Changes';
  }
});

function copyLink() {
  shareLink.select();
  document.execCommand('copy');

  const copyBtn = shareLink.nextElementSibling;
  const originalText = copyBtn.textContent;
  copyBtn.textContent = 'Copied!';
  setTimeout(() => {
    copyBtn.textContent = originalText;
  }, 2000);
}

loadParty();
