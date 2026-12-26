import {
  signInWithGoogle,
  getCurrentSession,
  onAuthChange,
  signOut
} from './auth.js';

const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');

const loginButton = document.getElementById('google-login-btn');
const logoutButton = document.getElementById('sign-out-btn');

const authStatus = document.getElementById('auth-status');
const currentUser = document.getElementById('current-user');

function showLogin(message = '') {
  authScreen.hidden = false;
  appScreen.hidden = true;
  authStatus.textContent = message;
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
