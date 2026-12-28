import { supabase } from './supabase.js';

const form = document.getElementById('profile-form');
const displayNameInput = document.getElementById('display-name');
const usernameInput = document.getElementById('username');
const avatarUrlInput = document.getElementById('avatar-url');
const avatarPreview = document.getElementById('avatar-preview');
const status = document.getElementById('profile-status');
const saveButton = document.getElementById('save-profile');

let userId = null;

function renderAvatar(url, name) {
  avatarPreview.replaceChildren();
  if (url) {
    const image = document.createElement('img');
    image.src = url;
    image.alt = 'Profile avatar';
    image.onerror = () => {
      avatarPreview.textContent = (name || 'N').trim().charAt(0).toUpperCase();
    };
    avatarPreview.appendChild(image);
  } else {
    avatarPreview.textContent = (name || 'N').trim().charAt(0).toUpperCase();
  }
}

async function loadProfile() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    window.location.href = './index.html';
    return;
  }
  userId = authData.user.id;
  const { data, error } = await supabase.from('profiles')
    .select('username, display_name, avatar_url')
    .eq('id', userId)
    .single();
  if (error) throw error;
  displayNameInput.value = data.display_name || '';
  usernameInput.value = data.username ? '@' + data.username : '';
  avatarUrlInput.value = data.avatar_url || '';
  renderAvatar(data.avatar_url, data.display_name || data.username);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!userId) return;
  const display_name = displayNameInput.value.trim();
  const avatar_url = avatarUrlInput.value.trim();
  if (!display_name) {
    status.textContent = 'Display name cannot be empty.';
    return;
  }
  if (avatar_url && !/^https?:\/\//i.test(avatar_url)) {
    status.textContent = 'Avatar URL must start with http:// or https://.';
    return;
  }
  saveButton.disabled = true;
  status.textContent = 'Saving profile...';
  try {
    const { error } = await supabase.from('profiles')
      .update({ display_name, avatar_url: avatar_url || null })
      .eq('id', userId);
    if (error) throw error;
    renderAvatar(avatar_url, display_name);
    status.textContent = 'Profile saved.';
  } catch (error) {
    status.textContent = error.message || 'Could not save profile.';
  } finally {
    saveButton.disabled = false;
  }
});

loadProfile().catch(error => {
  console.error(error);
  status.textContent = error.message || 'Could not load profile.';
});
