import 'dotenv/config';
import mongoose from 'mongoose';
import { removeUserPhone } from '../src/migrations/removeUserPhone.js';

const argumentsList = process.argv.slice(2);
const apply = argumentsList.includes('--apply');
if (
  argumentsList.some(
    (argument) => argument !== '--apply' && argument !== '--dry-run',
  )
) {
  throw new Error('Use --dry-run or --apply');
}
if (apply && argumentsList.includes('--dry-run')) {
  throw new Error('Choose either --dry-run or --apply');
}
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');

await mongoose.connect(process.env.MONGODB_URI);
try {
  await removeUserPhone(mongoose.connection.db, { apply, log: console.log });
} finally {
  await mongoose.disconnect();
}
