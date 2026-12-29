import app from './src/app.js';
import { env, validateEnv } from './src/config/env.js';
import { connectDB } from './src/config/db.js';

async function startServer() {
  validateEnv();
  await connectDB(env.MONGODB_URI);

  app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
