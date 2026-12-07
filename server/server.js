require('dotenv').config();
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seedData');

const PORT = process.env.PORT || 5000;

async function startServer() {
  const dbInfo = await connectDB();

  // Auto-seed sample listings if database is empty in dev/in-memory mode
  if (dbInfo.mode === 'memory' || process.env.AUTO_SEED === 'true') {
    const seedRes = await seedDatabase({ reset: false });
    if (!seedRes.skipped) {
      console.log('Seeded initial properties, users, bookings, and reviews:', seedRes);
    }
  }

  const server = app.listen(PORT, () => {
    console.log(`StayScape API running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  const shutdown = async () => {
    console.log('Shutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
