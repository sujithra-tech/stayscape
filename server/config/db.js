const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connects to MongoDB using MONGO_URI (required in production),
 * or falls back to mongodb-memory-server only in non-production when USE_IN_MEMORY_DB=true.
 */
async function connectDB() {
  const isProd = process.env.NODE_ENV === 'production';
  const uri = process.env.MONGO_URI;
  const allowInMemory = !isProd && process.env.USE_IN_MEMORY_DB === 'true';

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime error:', err.message);
  });

  if (uri) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: allowInMemory ? 2500 : 15000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return { mode: 'external' };
    } catch (err) {
      if (!allowInMemory) {
        throw new Error(`MongoDB connection failed: ${err.message}`);
      }
      console.warn(
        `External MongoDB unavailable (${err.message}). Starting local mongodb-memory-server...`
      );
    }
  } else if (!allowInMemory) {
    throw new Error('MONGO_URI environment variable is required in production.');
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'stayscape_airbnb' },
  });
  const memUri = memoryServer.getUri();
  const conn = await mongoose.connect(memUri);
  console.log(`In-memory MongoDB started: ${conn.connection.host}/${conn.connection.name}`);
  return { mode: 'memory' };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
