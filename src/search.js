
import { searchUsers } from './users.js';

const searchInput = document.getElementById('user-search-input');
const resultsContainer = document.getElementById('conversations-list');

let searchTimer = null;
let activeSearch = 0;

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[char]);
}

function renderMessage(message) {
  resultsContainer.innerHTML = `
    <p class="muted-text">${escapeHTML(message)}</p>
  `;
}

function renderUsers(users) {
  if (!users.length) {
    renderMessage('No users found.');
    return;
  }

  resultsContainer.innerHTML = users.map(user => {
    const name = user.display_name || user.username || 'Nexa User';
    const username = user.username
      ? `@${user.username}`
      : 'No username';

    const initial = name.charAt(0).toUpperCase();

    return `
      <button
        class="conversation-item"
        type="button"
        data-user-id="${escapeHTML(user.id)}"
      >
        <div class="avatar-placeholder">
          ${escapeHTML(initial)}
        </div>

        <div class="conv-info">
          <h4>${escapeHTML(name)}</h4>
          <span>${escapeHTML(username)}</span>
        </div>
      </button>
    `;
  }).join('');
}

async function performSearch(query) {
  const searchId = ++activeSearch;

  renderMessage('Searching...');

  try {
    const users = await searchUsers(query);

    // Ignore older results if a newer search has started.
    if (searchId !== activeSearch) return;

    renderUsers(users);
  } catch (error) {
    if (searchId !== activeSearch) return;

    console.error('Search error:', error);
    renderMessage('Unable to search users. Please try again.');
  }
}

export function initUserSearch(onUserSelect) {
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);

    const query = searchInput.value.trim();

    searchTimer = setTimeout(() => {
      performSearch(query);
    }, 300);
  });

  resultsContainer.addEventListener('click', event => {
    const button = event.target.closest('[data-user-id]');

    if (!button) return;

    const userId = button.dataset.userId;

    // Find the selected user from the latest search results.
    const username = button.querySelector('.conv-info span')?.textContent || '';
    const displayName = button.querySelector('.conv-info h4')?.textContent || '';

    onUserSelect?.({
      id: userId,
      username: username.replace(/^@/, ''),
      display_name: displayName
    });
  });

  renderMessage('Search for people to start a conversation.');
}
