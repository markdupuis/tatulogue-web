// System Messages: important pop-ups shown inside the app to every user until
// each person presses OK. Never a direct message. The
// tables and functions are in the app's repository (Tat-logue migration
// 20261229120000_system_messages.sql); the functions refuse anyone who isn't an admin.

// Same limits as the database.
export const TITLE_MAX = 80;
export const BODY_MAX = 2000;

const NOT_SET_UP = 'System Messages are not switched on in the database yet.';

function errorText(error) {
  // PostgREST's code for a function that doesn't exist.
  return error.code === 'PGRST202' ? NOT_SET_UP : error.message;
}

/** The log: every message sent, newest first. */
export async function fetchSystemMessages(client) {
  const { data, error } = await client.rpc('admin_system_messages');
  return error ? { messages: [], error: errorText(error) } : { messages: data ?? [], error: null };
}

/** How many accounts a message sent now goes to. Null if it can't be read. */
export async function countAccounts(client) {
  const { count, error } = await client.from('users_public').select('id', { count: 'exact', head: true });
  return error ? null : count;
}

export async function sendSystemMessage(client, title, body) {
  const p_title = title.trim();
  const p_body = body.trim();
  if (!p_title || !p_body) return { ok: false, error: 'Write a title and a message first.' };
  const { error } = await client.rpc('send_system_message', { p_title, p_body });
  return error ? { ok: false, error: errorText(error) } : { ok: true };
}

/** Stops showing it to anyone who hasn't pressed OK yet. */
export async function endSystemMessage(client, id) {
  const { error } = await client.rpc('end_system_message', { p_message_id: id });
  return error ? { ok: false, error: errorText(error) } : { ok: true };
}
