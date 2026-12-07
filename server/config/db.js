const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connects to MongoDB using MONGO_URI, or falls back to mongodb-memory-server
 * in development/test when USE_IN_MEMORY_DB=true and local MongoDB is unavailable.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI;
  const allowInMemory =
    process.env.USE_IN_MEMORY_DB === 'true' && process.env.NODE_ENV !== 'production';

  if (uri) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: allowInMemory ? 2500 : 10000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return { mode: 'external', uri };
    } catch (err) {
      if (!allowInMemory) {
        throw err;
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
  return { mode: 'memory', uri: memUri };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
