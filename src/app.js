
import {
  signInWithGoogle,
  getCurrentSession,
  onAuthChange,
  signOut
} from './auth.js';

import { initUserSearch } from './search.js';
import { getMyProfile, saveUsername } from './profile.js';
import { initChat } from './chat.js';
import { supabase } from './supabase.js';

const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const profileSetupScreen = document.getElementById('profile-setup-screen');

const loginButton = document.getElementById('google-login-btn');
const logoutButton = document.getElementById('sign-out-btn');
const deleteAccountButton = document.getElementById('delete-account-btn');
const deleteAccountStatus = document.getElementById('delete-account-status');

const authStatus = document.getElementById('auth-status');
const currentUser = document.getElementById('current-user');

const emptyChat = document.getElementById('empty-chat');
const activeChat = document.getElementById('active-chat');

const chatHeaderName = document.getElementById('chat-header-name');
const chatHeaderUsername = document.getElementById('chat-header-username');
const messagesContainer = document.getElementById('messages-container');
const recentChatsList = document.getElementById('recent-chats-list');
const searchResultsList = document.getElementById('conversations-list');
const searchWrap = document.getElementById('search-wrap');
const searchInput = document.getElementById('user-search-input');
const newChatButton = document.getElementById('new-chat-btn');
const sidebarTitle = document.getElementById('sidebar-title');

const profileForm = document.getElementById('profile-setup-form');
const usernameInput = document.getElementById('username-input');
const usernameStatus = document.getElementById('username-status');
const saveUsernameButton = document.getElementById('save-username-btn');

let searchInitialized = false;
let chatUserId = null;
let openConversation = null;
let currentAuthUser = null;

function showLogin(message = '') {
  authScreen.hidden = false;
  profileSetupScreen.hidden = true;
  appScreen.hidden = true;
  authStatus.textContent = message;
}

function showProfileSetup(user) {
  authScreen.hidden = true;
  appScreen.hidden = true;
  profileSetupScreen.hidden = false;

  currentAuthUser = user;
  usernameInput.value = '';
  usernameStatus.textContent = '';
}

function openChat(user) {
  if (!user?.id) return;
  const params = new URLSearchParams({
    user: user.id,
    username: user.username || '',
    name: user.display_name || user.username || 'Nexa User'
  });
  window.location.href = `./chat.html?${params.toString()}`;
}

function formatChatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  }
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

async function loadRecentChats() {
  recentChatsList.innerHTML = '<p class="muted-text">Loading chats...</p>';
  const { data, error } = await supabase.rpc('get_recent_chats');

  if (error) {
    console.error('Recent chats error:', error);
    recentChatsList.innerHTML = '<p class="muted-text">Could not load chats. Please refresh.</p>';
    return;
  }

  if (!data?.length) {
    recentChatsList.innerHTML = '<p class="muted-text">No chats yet. Tap + New chat to find someone.</p>';
    return;
  }

  recentChatsList.innerHTML = data.map(chat => {
    const name = chat.display_name || chat.username || 'Nexa User';
    const initial = name.charAt(0).toUpperCase();
    const preview = chat.last_message || 'Start a conversation';
    const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    })[char]);
    return `
      <button class="recent-chat-item" type="button" data-chat-user-id="${safe(chat.user_id)}"
        data-chat-username="${safe(chat.username || '')}" data-chat-name="${safe(name)}">
        <span class="avatar-placeholder">${safe(initial)}</span>
        <span class="recent-chat-copy">
          <span class="recent-chat-top">
            <strong>${safe(name)}</strong>
            <span class="recent-chat-time">${safe(formatChatTime(chat.last_message_at))}</span>
          </span>
          <span class="recent-chat-preview">${safe(preview)}</span>
        </span>
      </button>
    `;
  }).join('');
}

function showApp(user, profile) {
  authScreen.hidden = true;
  profileSetupScreen.hidden = true;
  appScreen.hidden = false;

  currentUser.textContent =
    `${profile.display_name || user.email || 'Nexa User'} (@${profile.username})`;

  if (chatUserId !== user.id) {
    openConversation = initChat(user.id);
    chatUserId = user.id;
  }

  if (!searchInitialized) {
    initUserSearch(openChat);
    searchInitialized = true;
  }
  loadRecentChats();
}

async function handleAuthenticatedUser(user) {
  currentAuthUser = user;

  try {
    const profile = await getMyProfile(user.id);

    if (!profile || !profile.username) {
      showProfileSetup(user);
      return;
    }

    showApp(user, profile);
  } catch (error) {
    console.error('Profile loading error:', error);
    showLogin('Unable to load your profile. Please refresh.');
  }
}

newChatButton.addEventListener('click', () => {
  const opening = searchWrap.hidden;
  searchWrap.hidden = !opening;
  searchResultsList.hidden = !opening;
  recentChatsList.hidden = opening;
  newChatButton.setAttribute('aria-expanded', String(opening));
  newChatButton.textContent = opening ? '← Back to chats' : '＋ New chat';
  sidebarTitle.textContent = opening ? 'New chat' : 'Chats';
  if (opening) searchInput.focus();
  else searchInput.value = '';
});

recentChatsList.addEventListener('click', event => {
  const button = event.target.closest('[data-chat-user-id]');
  if (!button) return;
  openChat({
    id: button.dataset.chatUserId,
    username: button.dataset.chatUsername,
    display_name: button.dataset.chatName
  });
});

loginButton.addEventListener('click', async () => {
  loginButton.disabled = true;
  authStatus.textContent = 'Connecting to Google...';

  try {
    await signInWithGoogle();
  } catch (error) {
    authStatus.textContent = error.message;
    loginButton.disabled = false;
  }
});

profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!currentAuthUser) return;

  const username = usernameInput.value.trim().toLowerCase();

  saveUsernameButton.disabled = true;
  usernameStatus.textContent = 'Checking username...';

  try {
    await saveUsername(currentAuthUser, username);

    const profile = await getMyProfile(currentAuthUser.id);

    if (!profile || !profile.username) {
      throw new Error('Profile could not be loaded.');
    }

    showApp(currentAuthUser, profile);
  } catch (error) {
    usernameStatus.textContent = error.message;
  } finally {
    saveUsernameButton.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;

  try {
    await signOut();
    currentAuthUser = null;
    showLogin();
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    logoutButton.disabled = false;
  }
});

deleteAccountButton.addEventListener('click', async () => {
  if (!currentAuthUser) return;

  const confirmed = window.confirm(
    'Permanently delete your Nexa Core account, profile and messages? This cannot be undone.'
  );
  if (!confirmed) return;

  deleteAccountButton.disabled = true;
  deleteAccountStatus.textContent = 'Deleting your account...';

  try {
    const { error } = await supabase.functions.invoke('delete-account', {
      method: 'POST'
    });

    if (error) throw error;

    currentAuthUser = null;
    deleteAccountStatus.textContent = 'Account deleted.';
    await supabase.auth.signOut({ scope: 'local' });
    showLogin('Your Nexa Core account has been deleted.');
  } catch (error) {
    console.error('Account deletion failed:', error);
    deleteAccountStatus.textContent =
      error.message || 'Account deletion failed. Please try again or contact support.';
    deleteAccountButton.disabled = false;
  }
});

onAuthChange((event, session) => {
  if (session?.user) {
    handleAuthenticatedUser(session.user);
  } else {
    currentAuthUser = null;
    showLogin();
  }
});

async function initializeApp() {
  try {
    const session = await getCurrentSession();

    if (session?.user) {
      await handleAuthenticatedUser(session.user);
    } else {
      showLogin();
    }
  } catch (error) {
    console.error(error);
    showLogin('Unable to check login status. Please refresh.');
  }
}

initializeApp();
