require('dotenv').config();
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { validateAuthConfig } = require('./middleware/auth');
const { seedDatabase } = require('./utils/seedData');

const PORT = process.env.PORT || 5000;

async function startServer() {
  validateAuthConfig();
  const dbInfo = await connectDB();

  // Auto-seed sample listings ONLY in non-production environments
  if (
    process.env.NODE_ENV !== 'production' &&
    (dbInfo.mode === 'memory' || process.env.AUTO_SEED === 'true')
  ) {
    const seedRes = await seedDatabase({ reset: false });
    if (!seedRes.skipped) {
      console.log('Seeded initial properties, users, bookings, and reviews:', seedRes);
    }
  }

  const server = app.listen(PORT, () => {
    console.log(
      `StayScape API running on port ${PORT} (${process.env.NODE_ENV || 'development'})`
    );
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}. Shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error('Forced shutdown after timeout.');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (err) => {
    console.error('Unhandled rejection:', err);
    shutdown('unhandledRejection');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
