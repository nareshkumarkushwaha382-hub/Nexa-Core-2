
import {
  signInWithGoogle,
  getCurrentSession,
  onAuthChange,
  signOut
} from './auth.js';

import { initUserSearch } from './search.js';

const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');

const loginButton = document.getElementById('google-login-btn');
const logoutButton = document.getElementById('sign-out-btn');

const authStatus = document.getElementById('auth-status');
const currentUser = document.getElementById('current-user');

const emptyChat = document.getElementById('empty-chat');
const activeChat = document.getElementById('active-chat');

const chatHeaderName = document.getElementById('chat-header-name');
const chatHeaderUsername = document.getElementById('chat-header-username');
const messagesContainer = document.getElementById('messages-container');

let searchInitialized = false;
let selectedUser = null;

function showLogin(message = '') {
  authScreen.hidden = false;
  appScreen.hidden = true;
  authStatus.textContent = message;
}

function openChat(user) {
  selectedUser = user;

  emptyChat.hidden = true;
  activeChat.hidden = false;

  chatHeaderName.textContent =
    user.display_name || user.username || 'Nexa User';

  chatHeaderUsername.textContent =
    user.username ? `@${user.username}` : '';

  messagesContainer.replaceChildren();

  const placeholder = document.createElement('p');
  placeholder.className = 'muted-text';
  placeholder.textContent = 'Conversation selected. Messages will appear here.';

  messagesContainer.appendChild(placeholder);
}

function showApp(user) {
  authScreen.hidden = true;
  appScreen.hidden = false;

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email ||
    'Nexa User';

  currentUser.textContent = `Signed in as ${displayName}`;

  if (!searchInitialized) {
    initUserSearch(openChat);
    searchInitialized = true;
  }
}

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

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;

  try {
    await signOut();
    selectedUser = null;
    showLogin();
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    logoutButton.disabled = false;
  }
});

onAuthChange((event, session) => {
  if (session?.user) {
    showApp(session.user);
  } else {
    showLogin();
  }
});

async function initializeApp() {
  try {
    const session = await getCurrentSession();

    if (session?.user) {
      showApp(session.user);
    } else {
      showLogin();
    }
  } catch (error) {
    showLogin('Unable to check login status. Please refresh.');
    console.error(error);
  }
}

initializeApp();
