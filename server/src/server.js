import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { assertDatabaseEnv, env } from './config/env.js';

async function startServer() {
  assertDatabaseEnv();
  await connectDB(env.mongodbUri);
  console.log('Connected to MongoDB');

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`OpsPulse API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start OpsPulse server:', err.message);
  process.exit(1);
});
