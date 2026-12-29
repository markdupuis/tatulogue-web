// The admin System Messages page: pop-ups to every user.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countAccounts, endSystemMessage, fetchSystemMessages, sendSystemMessage } from '../lib/admin/systemMessages.js';

function fakeClient({ data = null, error = null, count = null } = {}) {
  const calls = [];
  return {
    calls,
    rpc: async (name, params) => (calls.push([name, params]), { data, error }),
    from: (table) => ({ select: async () => (calls.push([table]), { count, error }) }),
  };
}

test('sends the trimmed title and message', async () => {
  const client = fakeClient();
  assert.deepEqual(await sendSystemMessage(client, ' Hi ', '\nOne\n\nTwo\n'), { ok: true });
  assert.deepEqual(client.calls, [['send_system_message', { p_title: 'Hi', p_body: 'One\n\nTwo' }]]);
});

test('sends nothing without a title or a message', async () => {
  const client = fakeClient();
  assert.equal((await sendSystemMessage(client, ' ', 'x')).ok, false);
  assert.equal((await sendSystemMessage(client, 'x', ' \n')).ok, false);
  assert.deepEqual(client.calls, []);
});

test('stops one by its id', async () => {
  const client = fakeClient();
  assert.deepEqual(await endSystemMessage(client, 'p1'), { ok: true });
  assert.deepEqual(client.calls, [['end_system_message', { p_message_id: 'p1' }]]);
});

test('errors are reported, and a missing function is explained', async () => {
  const refused = fakeClient({ error: { message: 'Only admins' } });
  assert.deepEqual(await sendSystemMessage(refused, 'a', 'b'), { ok: false, error: 'Only admins' });
  assert.deepEqual(await fetchSystemMessages(refused), { messages: [], error: 'Only admins' });
  assert.equal(await countAccounts(refused), null);
  const missing = fakeClient({ error: { code: 'PGRST202', message: 'Could not find the function' } });
  assert.match((await fetchSystemMessages(missing)).error, /not switched on/);
});
