const mongoose = require('mongoose');
const {MongoStore} = require('connect-mongo');
const { env, validateEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');
const { seedDefaults } = require('./utils/seedDefaults');

async function start() {
  validateEnv();
  await connectDB();
  await seedDefaults();

  const store = MongoStore.create({ client: mongoose.connection.getClient(), collectionName: 'sessions', ttl: 60 * 60 * 8 });
  const app = createApp({ sessionStore: store });
  const server = app.listen(env.port, () => console.log(`[server] http://localhost:${env.port} (${env.isProd ? 'production' : 'development'})`));

  const shutdown = () => server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((e) => {
  console.error('[fatal]', e.message);
  process.exit(1);
});
