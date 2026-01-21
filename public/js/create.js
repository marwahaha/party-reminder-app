const form = document.getElementById('createPartyForm');
const submitBtn = document.getElementById('submitBtn');
const successMessage = document.getElementById('successMessage');
const errorMessage = document.getElementById('errorMessage');
const partyLinkInput = document.getElementById('partyLink');
const editLinkInput = document.getElementById('editLink');

// Set default date to today at 7pm
const dateTimeInput = document.getElementById('dateTime');
const today = new Date();
today.setHours(19, 0, 0, 0);
const localDateTime = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
dateTimeInput.value = localDateTime;

// Set minimum date to now
const now = new Date();
now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
dateTimeInput.min = now.toISOString().slice(0, 16);

// Set default location
document.getElementById('location').value = 'my place';

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating...';
  successMessage.style.display = 'none';
  errorMessage.style.display = 'none';

  const formData = {
    title: document.getElementById('title').value,
    dateTime: document.getElementById('dateTime').value,
    location: document.getElementById('location').value,
    description: document.getElementById('description').value
  };

  try {
    const response = await fetch('/api/parties', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(formData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create party');
    }

    partyLinkInput.value = window.location.origin + data.link;
    editLinkInput.value = window.location.origin + data.editLink;
    successMessage.style.display = 'block';
    form.reset();

  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.style.display = 'block';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create Party';
  }
});

function copyLink(inputId) {
  const input = document.getElementById(inputId);
  input.select();
  document.execCommand('copy');

  const copyBtn = input.nextElementSibling;
  const originalText = copyBtn.textContent;
  copyBtn.textContent = 'Copied!';
  setTimeout(() => {
    copyBtn.textContent = originalText;
  }, 2000);
}
