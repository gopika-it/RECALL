import { app } from './app.js';
import { env, missingRequiredEnv } from './config/env.js';
import { migrate, verifyDatabase } from './config/db.js';

async function start() {
  const missing = missingRequiredEnv();
  if (missing.length > 0) {
    throw new Error(`Missing or invalid required environment variables: ${missing.join(', ')}`);
  }

  await migrate();
  const db = await verifyDatabase();
  console.log(`Database connected=${db.connected} pgvector=${db.pgvector}`);
  if (!db.pgvector) {
    throw new Error('pgvector extension is not available');
  }

  app.listen(env.port, () => {
    console.log(`RECALL backend listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start RECALL backend', err);
  process.exit(1);
});
