import { getCurrentSession } from './auth.js';
import { initChat, clearCurrentConversationLocally, getCurrentConversationSettings } from './chat.js';

const params = new URLSearchParams(window.location.search);
const recipientId = params.get('user');
const username = params.get('username') || '';
const displayName = params.get('name') || username || 'Nexa User';

const status = document.getElementById('chat-page-status');
const backButton = document.getElementById('back-to-chats');
const settingsToggle = document.getElementById('chat-settings-toggle');
const settingsPanel = document.getElementById('chat-settings-panel');
const clearButton = document.getElementById('clear-chat-btn');
const wallpaperInput = document.getElementById('chat-wallpaper-url');
const applyWallpaperButton = document.getElementById('apply-wallpaper-btn');
const removeWallpaperButton = document.getElementById('remove-wallpaper-btn');
const settingsStatus = document.getElementById('chat-settings-status');
const messages = document.getElementById('messages-container');
const themeButtons = [...document.querySelectorAll('[data-chat-theme]')];

let settingsKey = null;

backButton.addEventListener('click', () => {
  window.location.href = './index.html';
});

settingsToggle.addEventListener('click', () => {
  const opening = settingsPanel.hidden;
  settingsPanel.hidden = !opening;
  settingsToggle.setAttribute('aria-expanded', String(opening));
});

function saveChatSettings(settings) {
  if (!settingsKey) return;
  localStorage.setItem(settingsKey, JSON.stringify(settings));
}

function readChatSettings() {
  if (!settingsKey) return {};
  try { return JSON.parse(localStorage.getItem(settingsKey) || '{}'); }
  catch { return {}; }
}

function applyChatSettings() {
  const settings = readChatSettings();
  messages.dataset.chatTheme = settings.theme || 'default';
  messages.style.backgroundImage = settings.wallpaper
    ? 'linear-gradient(#08111dcc, #08111dcc), url("' + settings.wallpaper.replace(/["\\]/g, '') + '")'
    : '';
  messages.style.backgroundSize = settings.wallpaper ? 'cover' : '';
  messages.style.backgroundPosition = settings.wallpaper ? 'center' : '';
  wallpaperInput.value = settings.wallpaper || '';
  themeButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.chatTheme === (settings.theme || 'default')));
  });
}

clearButton.addEventListener('click', () => {
  if (!window.confirm('Clear this chat from this device? The other person will still keep their messages.')) return;
  clearCurrentConversationLocally();
  settingsStatus.textContent = 'Chat history cleared on this device.';
});

applyWallpaperButton.addEventListener('click', () => {
  const url = wallpaperInput.value.trim();
  if (!/^https:\/\//i.test(url)) {
    settingsStatus.textContent = 'Enter a valid HTTPS image URL.';
    return;
  }
  const settings = readChatSettings();
  settings.wallpaper = url;
  saveChatSettings(settings);
  applyChatSettings();
  settingsStatus.textContent = 'Wallpaper applied to this chat.';
});

removeWallpaperButton.addEventListener('click', () => {
  const settings = readChatSettings();
  delete settings.wallpaper;
  saveChatSettings(settings);
  applyChatSettings();
  settingsStatus.textContent = 'Custom wallpaper removed.';
});

themeButtons.forEach(button => {
  button.addEventListener('click', () => {
    const settings = readChatSettings();
    settings.theme = button.dataset.chatTheme;
    saveChatSettings(settings);
    applyChatSettings();
    settingsStatus.textContent = 'Chat theme updated.';
  });
});

async function startChatPage() {
  if (!recipientId) {
    status.textContent = 'No conversation was selected.';
    return;
  }

  try {
    const session = await getCurrentSession();
    if (!session?.user) {
      window.location.href = './index.html';
      return;
    }

    settingsKey = `nexa-chat-settings-${session.user.id}-${recipientId}`;
    const openConversation = initChat(session.user.id);
    await openConversation({
      id: recipientId,
      username,
      display_name: displayName
    });
    applyChatSettings();
  } catch (error) {
    console.error('Could not open chat page:', error);
    status.textContent = 'Could not open this conversation. Please return to Chats.';
  }
}

startChatPage();
