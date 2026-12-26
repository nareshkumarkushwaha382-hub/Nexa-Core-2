import { supabase } from './supabase.js';

export async function searchUsers(query = '') {
  const { data, error } = await supabase.rpc(
    'search_profiles',
    {
      search_query: query.trim()
    }
  );

  if (error) {
    console.error('User search failed:', error);
    throw error;
  }

  return data || [];
}
