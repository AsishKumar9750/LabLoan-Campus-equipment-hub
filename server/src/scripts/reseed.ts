import 'dotenv/config';
import mongoose from 'mongoose';
import { reseedDatabase } from '../db/seed.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labloan';

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    throw new Error('Refusing to reseed database in production without --force flag.');
  }

  await mongoose.connect(MONGODB_URI);
  console.log(`Connected to MongoDB at ${MONGODB_URI}`);

  try {
    const summary = await reseedDatabase();
    console.log('Database reseeded successfully:');
    console.log(`  departments:   ${summary.departments}`);
    console.log(`  labs:          ${summary.labs}`);
    console.log(`  users:         ${summary.users}`);
    console.log(`  equipment:     ${summary.equipment}`);
    console.log(`  bookings:      ${summary.bookings}`);
    console.log(`  damageReports: ${summary.damageReports}`);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

main().catch((err) => {
  console.error('Failed to reseed database:', err);
  process.exitCode = 1;
});
