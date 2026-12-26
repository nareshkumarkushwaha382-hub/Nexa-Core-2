
import {
  signInWithGoogle,
  getCurrentSession,
  onAuthChange,
  signOut
} from './auth.js';

import { initUserSearch } from './search.js';
import { getMyProfile, saveUsername } from './profile.js';

const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const profileSetupScreen = document.getElementById('profile-setup-screen');

const loginButton = document.getElementById('google-login-btn');
const logoutButton = document.getElementById('sign-out-btn');

const authStatus = document.getElementById('auth-status');
const currentUser = document.getElementById('current-user');

const emptyChat = document.getElementById('empty-chat');
const activeChat = document.getElementById('active-chat');

const chatHeaderName = document.getElementById('chat-header-name');
const chatHeaderUsername = document.getElementById('chat-header-username');
const messagesContainer = document.getElementById('messages-container');

const profileForm = document.getElementById('profile-setup-form');
const usernameInput = document.getElementById('username-input');
const usernameStatus = document.getElementById('username-status');
const saveUsernameButton = document.getElementById('save-username-btn');

let searchInitialized = false;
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

function showApp(user, profile) {
  authScreen.hidden = true;
  profileSetupScreen.hidden = true;
  appScreen.hidden = false;

  currentUser.textContent =
    `${profile.display_name || user.email || 'Nexa User'} (@${profile.username})`;

  if (!searchInitialized) {
    initUserSearch(openChat);
    searchInitialized = true;
  }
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
