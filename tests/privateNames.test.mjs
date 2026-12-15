// Checks that the admin screens get people's full names from user_private,
// where the tat-logue migration 20261215190000_move_name_private.sql
// moves them (users.full_name becomes '' for everyone), falling back to
// users.full_name and then the username; and that no public page reads
// user_private. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import {
  ID_CHUNK_SIZE,
  PAGE_SIZE,
  fetchPrivateNames,
  nameFor,
  searchPrivateNameIds,
  withPrivateName,
} from '../lib/admin/privateNames.js';

// A stand-in for the Supabase client: records each query's calls and answers
// it with respond(calls), which returns { data, error }.
function stubClient(respond) {
  const queries = [];
  const client = {
    from(table) {
      const calls = [['from', table]];
      queries.push(calls);
      const builder = {
        then(resolve, reject) {
          return Promise.resolve(respond(calls)).then(resolve, reject);
        },
      };
      for (const method of ['select', 'in', 'ilike', 'limit', 'order', 'range', 'eq']) {
        builder[method] = (...args) => {
          calls.push([method, ...args]);
          return builder;
        };
      }
      return builder;
    },
  };
  return { client, queries };
}

const arg = (calls, method) => calls.find(([name]) => name === method)?.slice(1);
const quietly = async (fn) => {
  const original = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = original;
  }
};

const rows = [
  { id: 'a', full_name: 'Ada Lovelace' },
  { id: 'b', full_name: null },
  { id: 'c', full_name: '  ' },
  { id: 'd', full_name: ' Dee Dee ' },
];

test('fetchPrivateNames reads only id and full_name from user_private for the ids', async () => {
  const { client, queries } = stubClient(() => ({ data: rows, error: null }));
  const names = await fetchPrivateNames(client, ['a', 'b', 'c', 'd', 'a']);
  assert.deepEqual([...names], [['a', 'Ada Lovelace'], ['d', 'Dee Dee']]);
  assert.equal(queries.length, 1);
  assert.deepEqual(queries[0][0], ['from', 'user_private']);
  assert.deepEqual(arg(queries[0], 'select'), ['id, full_name']);
  assert.deepEqual(arg(queries[0], 'in'), ['id', ['a', 'b', 'c', 'd']]);
});

test('fetchPrivateNames splits long id lists into several requests', async () => {
  const ids = Array.from({ length: ID_CHUNK_SIZE * 2 + 5 }, (_, i) => `u${i}`);
  const { client, queries } = stubClient((calls) => ({
    data: arg(calls, 'in')[1].map((id) => ({ id, full_name: `Name ${id}` })),
    error: null,
  }));
  const names = await fetchPrivateNames(client, ids);
  assert.equal(queries.length, 3);
  assert.ok(queries.every((calls) => arg(calls, 'in')[1].length <= ID_CHUNK_SIZE));
  assert.equal(names.size, ids.length);
  assert.equal(names.get('u204'), 'Name u204');
});

test('fetchPrivateNames with no ids pages through every row', async () => {
  const all = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => ({ id: `u${i}`, full_name: `N${i}` }));
  const { client, queries } = stubClient((calls) => {
    const [from, to] = arg(calls, 'range');
    return { data: all.slice(from, to + 1), error: null };
  });
  const names = await fetchPrivateNames(client);
  assert.equal(queries.length, 2);
  assert.deepEqual(arg(queries[0], 'order'), ['id', { ascending: true }]);
  assert.equal(arg(queries[0], 'in'), undefined);
  assert.equal(names.size, all.length);
});

test('before the migration (no full_name column) the helpers return nothing', async () => {
  const missingColumn = { code: '42703', message: 'column user_private.full_name does not exist' };
  const { client } = stubClient(() => ({ data: null, error: missingColumn }));
  let logged = 0;
  const original = console.error;
  console.error = () => logged++;
  try {
    assert.equal((await fetchPrivateNames(client, ['a'])).size, 0);
    assert.equal((await fetchPrivateNames(client)).size, 0);
    assert.deepEqual(await searchPrivateNameIds(client, 'ada', 8), []);
  } finally {
    console.error = original;
  }
  assert.equal(logged, 0, 'the expected pre-migration error is not logged');
});

test('other read errors give an empty result too', async () => {
  const { client } = stubClient(() => ({ data: null, error: { code: '42501', message: 'denied' } }));
  assert.equal((await quietly(() => fetchPrivateNames(client, ['a']))).size, 0);
  assert.deepEqual(await quietly(() => searchPrivateNameIds(client, 'ada', 8)), []);
});

test('searchPrivateNameIds matches the term inside user_private.full_name', async () => {
  const { client, queries } = stubClient(() => ({ data: [{ id: 'a' }, { id: 'd' }], error: null }));
  assert.deepEqual(await searchPrivateNameIds(client, 'lov', 8), ['a', 'd']);
  assert.deepEqual(queries[0][0], ['from', 'user_private']);
  assert.deepEqual(arg(queries[0], 'select'), ['id']);
  assert.deepEqual(arg(queries[0], 'ilike'), ['full_name', '%lov%']);
  assert.deepEqual(arg(queries[0], 'limit'), [8]);
});

test('names come from user_private, then users.full_name, then the fallback', () => {
  const names = new Map([['a', 'Ada Lovelace']]);
  assert.equal(nameFor(names, 'a', '', 'ada'), 'Ada Lovelace');
  assert.equal(nameFor(names, 'a', 'Old Name', 'ada'), 'Ada Lovelace');
  assert.equal(nameFor(names, 'b', 'Old Name', 'bob'), 'Old Name');
  assert.equal(nameFor(names, 'b', '', 'bob'), 'bob');
  assert.equal(nameFor(names, 'b', '', null), null);
  assert.equal(nameFor(names, 'b', null), null);
  assert.deepEqual(withPrivateName({ id: 'a', full_name: '', username: 'ada' }, names), {
    id: 'a',
    full_name: 'Ada Lovelace',
    username: 'ada',
  });
  assert.equal(withPrivateName({ id: 'b', full_name: '' }, names).full_name, null);
  assert.equal(withPrivateName({ id: 'b', full_name: 'Bob B' }, names).full_name, 'Bob B');
});

// Each exported admin query that reads full_name from users must also read
// the private name. Splits the source into its exported functions.
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
function exportedFunctions(source) {
  const parts = source.split(/^export (?:async )?function /m).slice(1);
  return new Map(parts.map((part) => [part.match(/^\w+/)[0], part.split(/^}/m)[0]]));
}

test('every admin query that reads users.full_name also reads user_private names', () => {
  const expected = {
    '../lib/admin/crm.ts': ['fetchCrmOwners', 'fetchLinkedUser', 'searchAppUsers'],
    '../lib/admin/queries.ts': ['fetchTeamMembers', 'fetchUsers', 'fetchArtists'],
  };
  for (const [file, names] of Object.entries(expected)) {
    const source = read(file);
    assert.match(source, /from '\.\/privateNames'/, `${file} imports the helper`);
    const readers = [...exportedFunctions(source)]
      .filter(([, body]) => /from\('users'\)/.test(body) && /full_name/.test(body))
      .map(([name]) => name);
    assert.deepEqual(readers.sort(), [...names].sort(), file);
    for (const [name, body] of exportedFunctions(source)) {
      if (!names.includes(name)) continue;
      assert.match(body, /fetchPrivateNames\(supabase/, `${name} reads private names`);
    }
  }
  const search = exportedFunctions(read('../lib/admin/crm.ts')).get('searchAppUsers');
  assert.match(search, /searchPrivateNameIds\(supabase/, 'searchAppUsers searches private names');
  assert.match(search, /id\.in\./, 'searchAppUsers adds the matching ids to its users filter');
});

test('no public page, component or library reads user_private', () => {
  const offenders = [];
  const walk = (dir) => {
    for (const entry of readdirSync(new URL(dir, import.meta.url))) {
      const path = `${dir}/${entry}`;
      if (statSync(new URL(path, import.meta.url)).isDirectory()) {
        if (!/^\.\.\/(app|components|lib)\/admin$/.test(path)) walk(path);
      } else if (/\.(tsx?|jsx?|mjs)$/.test(entry)) {
        if (/user_private|privateNames/.test(read(path))) offenders.push(path);
      }
    }
  };
  for (const dir of ['../app', '../components', '../lib']) walk(dir);
  assert.deepEqual(offenders, []);
});
