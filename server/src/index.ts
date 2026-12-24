import 'dotenv/config';
import { connectMongo } from './db/index.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);
const USE_IN_MEMORY = process.env.USE_IN_MEMORY_MONGO === 'true';

async function start() {
  let uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labloan';

  if (USE_IN_MEMORY) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    console.log('[LabLoan] Using in-memory MongoDB instance');
  }

  await connectMongo(uri);
  console.log(`[LabLoan] Connected to MongoDB`);

  await seedDatabase();
  console.log('[LabLoan] Seed check complete');

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[LabLoan] API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[LabLoan] Failed to start server:', err);
  process.exit(1);
});
