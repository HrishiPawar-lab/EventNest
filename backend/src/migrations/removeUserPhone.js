export async function removeUserPhone(
  database,
  { apply = false, log = () => {} } = {},
) {
  const exists = await database.listCollections({ name: 'users' }).hasNext();
  if (!exists) {
    log('The users collection does not exist; no migration is needed.');
    return;
  }

  const users = database.collection('users');
  const phoneFields = {
    $or: [
      { phoneNumber: { $exists: true } },
      { 'verification.phoneVerified': { $exists: true } },
    ],
  };
  const indexes = (await users.indexes()).filter((index) =>
    Object.hasOwn(index.key, 'phoneNumber'),
  );
  const unsupported = indexes.filter(
    (index) =>
      Object.keys(index.key).length !== 1 || index.key.phoneNumber !== 1,
  );
  if (unsupported.length) {
    throw new Error(
      'A compound or nonstandard phone index needs manual review.',
    );
  }

  const count = await users.countDocuments(phoneFields);
  log(`User documents with phone fields: ${count}`);
  log(
    `Phone indexes: ${indexes.map((index) => index.name).join(', ') || 'none'}`,
  );

  if (!apply) {
    log('Dry run only. Back up users and pause writes before using --apply.');
    return;
  }

  await users.updateMany(phoneFields, {
    $unset: { phoneNumber: '', 'verification.phoneVerified': '' },
  });
  for (const index of indexes) await users.dropIndex(index.name);
  const remaining = await users.countDocuments(phoneFields);
  if (remaining !== 0)
    throw new Error(`Phone fields remain on ${remaining} user documents.`);
  log('Phone fields and indexes removed.');
}
