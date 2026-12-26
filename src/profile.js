
import { supabase } from './supabase.js';

export async function getMyProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveUsername(user, username) {
  const cleanUsername = username.trim().toLowerCase();

  if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
    throw new Error(
      'Username must be 3-20 characters using letters, numbers or underscores.'
    );
  }

  const { data: existing, error: checkError } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', cleanUsername)
    .maybeSingle();

  if (checkError) throw checkError;

  if (existing && existing.id !== user.id) {
    throw new Error('This username is already taken.');
  }

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    cleanUsername;

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      username: cleanUsername,
      display_name: displayName,
      avatar_url: user.user_metadata?.avatar_url || null
    });

  if (error) throw error;
}
