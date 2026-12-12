import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
const directory = join(
  process.env.LOCALAPPDATA || tmpdir(),
  'EventNest',
  'Backups',
);
mkdirSync(directory, { recursive: true });
const archive = join(directory, `eventnest-users-${Date.now()}.archive.gz`);
const result = spawnSync(
  'mongodump',
  [
    '--uri',
    process.env.MONGODB_URI,
    '--collection',
    'users',
    `--archive=${archive}`,
    '--gzip',
  ],
  { encoding: 'utf8' },
);
if (result.error) throw result.error;
if (result.status !== 0)
  throw new Error(
    'User backup failed; check mongodump compatibility and database access',
  );
console.log(`User backup saved to ${archive}`);
