import assert from 'node:assert/strict';
import { test } from 'node:test';
import { removeUserPhone } from '../src/migrations/removeUserPhone.js';

function databaseHarness(
  indexes = [
    { name: 'phoneNumber_unique_when_present', key: { phoneNumber: 1 } },
  ],
) {
  const user = {
    email: 'person@example.com',
    phoneNumber: '+14155552671',
    verification: { emailVerified: true, phoneVerified: true },
  };
  let currentIndexes = indexes;
  const calls = { updates: 0, drops: [] };
  const collection = {
    indexes: async () => currentIndexes,
    countDocuments: async () =>
      Number('phoneNumber' in user || 'phoneVerified' in user.verification),
    updateMany: async (_filter, update) => {
      calls.updates += 1;
      assert.deepEqual(update, {
        $unset: { phoneNumber: '', 'verification.phoneVerified': '' },
      });
      delete user.phoneNumber;
      delete user.verification.phoneVerified;
    },
    dropIndex: async (name) => {
      calls.drops.push(name);
      currentIndexes = currentIndexes.filter((index) => index.name !== name);
    },
  };
  const database = {
    listCollections: () => ({ hasNext: async () => true }),
    collection: () => collection,
  };
  return { database, user, calls };
}

test('phone migration previews without changing data and applies idempotently', async () => {
  const { database, user, calls } = databaseHarness();
  const messages = [];
  await removeUserPhone(database, { log: (message) => messages.push(message) });
  assert.equal(calls.updates, 0);
  assert.equal(user.phoneNumber, '+14155552671');
  assert.ok(
    messages.some((message) =>
      message.includes('User documents with phone fields: 1'),
    ),
  );

  await removeUserPhone(database, { apply: true });
  assert.equal(calls.updates, 1);
  assert.deepEqual(calls.drops, ['phoneNumber_unique_when_present']);
  assert.equal(user.phoneNumber, undefined);
  assert.deepEqual(user.verification, { emailVerified: true });

  await removeUserPhone(database, { apply: true });
  assert.deepEqual(calls.drops, ['phoneNumber_unique_when_present']);
});

test('phone migration stops for a compound index before changing user data', async () => {
  const { database, user, calls } = databaseHarness([
    { name: 'phone_compound', key: { phoneNumber: 1, email: 1 } },
  ]);
  await assert.rejects(
    removeUserPhone(database, { apply: true }),
    /manual review/,
  );
  assert.equal(calls.updates, 0);
  assert.equal(user.phoneNumber, '+14155552671');
});
