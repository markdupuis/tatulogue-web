// Bans from the admin Users page. They use the same block list and database
// functions as the app (Tat-logue migration 20261208120000, #342): a ban signs
// the person out everywhere, stops them signing in, and keeps their email and
// username from being used again. The functions refuse anyone who isn't an admin.

/** Ids of every banned account. Throws if the list can't be read. */
export async function fetchBannedUserIds(client) {
  const { data, error } = await client
    .from('platform_blocklist')
    .select('value')
    .eq('kind', 'user');
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((row) => row.value));
}

export async function banUser(client, userId, reason) {
  const { error } = await client.rpc('admin_block_user', {
    p_user_id: userId,
    p_reason: reason.trim() || null,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function unbanUser(client, userId) {
  const { error } = await client.rpc('admin_unblock_user', { p_user_id: userId });
  return error ? { ok: false, error: error.message } : { ok: true };
}
