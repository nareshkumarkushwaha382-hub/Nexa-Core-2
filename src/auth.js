import { supabase } from './supabase.js';

const WEB_REDIRECT_URL = window.location.origin + window.location.pathname;
const NATIVE_REDIRECT_URL = 'com.nexacore.app://auth-callback';

const isNativeApp = () =>
  Boolean(window.Capacitor?.isNativePlatform?.());

let nativePluginsPromise;

async function getNativePlugins() {
  if (!nativePluginsPromise) {
    nativePluginsPromise = Promise.all([
      import('https://cdn.jsdelivr.net/npm/@capacitor/app@8.0.0/+esm'),
      import('https://cdn.jsdelivr.net/npm/@capacitor/browser@8.0.0/+esm')
    ]).then(([appModule, browserModule]) => ({
      App: appModule.App,
      Browser: browserModule.Browser
    }));
  }

  return nativePluginsPromise;
}

async function handleNativeCallback(url) {
  if (!url?.startsWith(NATIVE_REDIRECT_URL)) return;

  const { Browser } = await getNativePlugins();
  const callbackUrl = new URL(url);
  const code = callbackUrl.searchParams.get('code');
  const errorDescription =
    callbackUrl.searchParams.get('error_description') ||
    callbackUrl.searchParams.get('error');

  await Browser.close();

  if (errorDescription) {
    console.error('Google sign-in failed:', errorDescription);
    return;
  }

  if (!code) {
    console.error('OAuth callback did not contain an authorization code.');
    return;
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error('Could not complete Google sign-in:', error);
  }
}

async function setupNativeDeepLinks() {
  if (!isNativeApp()) return;

  const { App } = await getNativePlugins();

  await App.addListener('appUrlOpen', ({ url }) => {
    handleNativeCallback(url).catch(error => {
      console.error('Native sign-in callback error:', error);
    });
  });

  const launch = await App.getLaunchUrl();

  if (launch?.url) {
    await handleNativeCallback(launch.url);
  }
}

const nativeReady = setupNativeDeepLinks().catch(error => {
  console.error('Could not initialize Android deep links:', error);
});

// Google login
export async function signInWithGoogle() {
  const native = isNativeApp();

  if (native) {
    await nativeReady;
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: native ? NATIVE_REDIRECT_URL : WEB_REDIRECT_URL,
      skipBrowserRedirect: native
    }
  });

  if (error) {
    throw error;
  }

  if (native) {
    if (!data?.url) {
      throw new Error('Google sign-in URL was not returned.');
    }

    const { Browser } = await getNativePlugins();
    await Browser.open({ url: data.url });
  }
}

// Get current session
export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
}

// Listen for authentication changes
export function onAuthChange(callback) {
  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });

  return subscription;
}

// Logout
export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}
