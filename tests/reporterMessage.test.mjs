// Messaging a reporter from the admin Bug Reports page (#416).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendReporterMessage } from '../lib/admin/reporterMessage.js';

function fakeClient({ me = 'admin', errors = {} } = {}) {
  const writes = [];
  const result = (table) => ({ error: errors[table] ? { message: errors[table] } : null });
  return {
    writes,
    auth: { getSession: async () => ({ data: { session: me ? { user: { id: me } } : null } }) },
    rpc: async (name, params) => {
      writes.push([name, params]);
      return errors.rpc ? { data: null, error: { message: errors.rpc } } : { data: 'admin_u1', error: null };
    },
    from: (table) => ({
      insert: async (row) => (writes.push([table, row]), result(table)),
      update: (row) => ({ eq: async (_, id) => (writes.push([table, { id, ...row }]), result(table)) }),
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: { display_name: null, username: 'mark_admin' } }) }),
      }),
    }),
  };
}

test('writes the conversation, message, preview and notification', async () => {
  const client = fakeClient();
  assert.deepEqual(await sendReporterMessage(client, 'u1', '  Thanks, fixed!  '), { ok: true });
  assert.deepEqual(client.writes, [
    ['get_or_create_conversation', { p_user1_id: 'admin', p_user2_id: 'u1' }],
    ['messages', { conversation_id: 'admin_u1', sender_id: 'admin', content: 'Thanks, fixed!' }],
    ['conversations', { id: 'admin_u1', last_message: 'Thanks, fixed!' }],
    [
      'notifications',
      {
        user_id: 'u1',
        actor_id: 'admin',
        type: 'message',
        entity_type: 'conversation',
        entity_id: 'admin_u1',
        message: 'mark_admin: Thanks, fixed!',
      },
    ],
  ]);
});

test('sends nothing when empty, signed out, or to yourself', async () => {
  for (const [client, to, text] of [
    [fakeClient(), 'u1', '   '],
    [fakeClient({ me: null }), 'u1', 'hi'],
    [fakeClient(), 'admin', 'hi'],
  ]) {
    assert.equal((await sendReporterMessage(client, to, text)).ok, false);
    assert.deepEqual(client.writes, []);
  }
});

test('a refused message is reported and nobody is notified', async () => {
  const client = fakeClient({ errors: { messages: 'refused' } });
  assert.deepEqual(await sendReporterMessage(client, 'u1', 'hi'), { ok: false, error: 'refused' });
  assert.ok(!client.writes.some(([table]) => table === 'notifications'));
  assert.equal((await sendReporterMessage(fakeClient({ errors: { rpc: 'no' } }), 'u1', 'hi')).error, 'no');
});

test('a failed notification still counts as sent, with a warning', async () => {
  const res = await sendReporterMessage(fakeClient({ errors: { notifications: 'x' } }), 'u1', 'hi');
  assert.equal(res.ok, true);
  assert.match(res.warning, /notification/);
});
