// Ban and Unban on the admin Users page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { banUser, fetchBannedUserIds, unbanUser } from '../lib/admin/userBans.js';

function rpcClient(error = null) {
  const calls = [];
  return { calls, rpc: async (name, params) => (calls.push([name, params]), { error }) };
}

function listClient(result) {
  return { from: () => ({ select: () => ({ eq: async () => result }) }) };
}

test('ban calls the shared block function with a trimmed reason', async () => {
  const client = rpcClient();
  assert.deepEqual(await banUser(client, 'u1', '  spam '), { ok: true });
  assert.deepEqual(client.calls, [['admin_block_user', { p_user_id: 'u1', p_reason: 'spam' }]]);
});

test('an empty reason is sent as null', async () => {
  const client = rpcClient();
  await banUser(client, 'u1', '  ');
  assert.equal(client.calls[0][1].p_reason, null);
});

test('unban calls the shared unblock function', async () => {
  const client = rpcClient();
  assert.deepEqual(await unbanUser(client, 'u1'), { ok: true });
  assert.deepEqual(client.calls, [['admin_unblock_user', { p_user_id: 'u1' }]]);
});

test('a refusal from the database is reported, not hidden', async () => {
  const client = rpcClient({ message: 'Admins cannot be blocked' });
  assert.deepEqual(await banUser(client, 'u1', ''), { ok: false, error: 'Admins cannot be blocked' });
  assert.equal((await unbanUser(client, 'u1')).ok, false);
});

test('the banned list is a set of user ids, and a failed read throws', async () => {
  const ids = await fetchBannedUserIds(listClient({ data: [{ value: 'u1' }], error: null }));
  assert.deepEqual([...ids], ['u1']);
  await assert.rejects(fetchBannedUserIds(listClient({ data: null, error: { message: 'no' } })), /no/);
});
