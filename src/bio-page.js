import { supabase } from './supabase.js';

const form = document.getElementById('bio-form');
const bioInput = document.getElementById('bio-input');
const count = document.getElementById('bio-count');
const status = document.getElementById('bio-status');
const saveButton = document.getElementById('save-bio');
let userId = null;

bioInput.addEventListener('input', () => {
  count.textContent = bioInput.value.length + ' / 160';
});

async function loadBio() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    window.location.href = './index.html';
    return;
  }
  userId = authData.user.id;
  const { data, error } = await supabase.from('profiles')
    .select('bio')
    .eq('id', userId)
    .single();
  if (error) throw error;
  bioInput.value = data.bio || '';
  count.textContent = bioInput.value.length + ' / 160';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!userId) return;
  saveButton.disabled = true;
  status.textContent = 'Saving bio...';
  try {
    const { error } = await supabase.from('profiles')
      .update({ bio: bioInput.value.trim() || null })
      .eq('id', userId);
    if (error) throw error;
    status.textContent = 'Bio saved.';
  } catch (error) {
    status.textContent = error.message || 'Could not save bio.';
  } finally {
    saveButton.disabled = false;
  }
});

loadBio().catch(error => {
  console.error(error);
  status.textContent = error.message || 'Could not load bio.';
});
