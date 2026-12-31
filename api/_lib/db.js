import mongoose from 'mongoose';

const globalCache = globalThis.__dcmMongooseCache || { conn: null, promise: null, seeded: false };
globalThis.__dcmMongooseCache = globalCache;

export function isMongoConfigured() {
  const uri = String(process.env.MONGODB_URI || '').trim();
  return Boolean(uri && !uri.includes('<DB_USERNAME>') && !uri.includes('<CLUSTER_HOST>'));
}

export function isSeedVerified() {
  return Boolean(globalCache.seeded);
}

export function markSeedVerified(val = true) {
  globalCache.seeded = Boolean(val);
}

export async function connectToDatabase() {
  if (!isMongoConfigured()) {
    const err = new Error(
      'MONGODB_URI is not configured. Please add your MongoDB Atlas connection string to .env (local) or Vercel Environment Variables (production).'
    );
    err.statusCode = 503;
    err.code = 'MONGO_NOT_CONFIGURED';
    throw err;
  }

  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    const uri = String(process.env.MONGODB_URI).trim();
    const dbName = String(process.env.MONGODB_DB_NAME || 'dcm_operations').trim();
    mongoose.set('strictQuery', true);
    globalCache.promise = mongoose
      .connect(uri, {
        dbName,
        bufferCommands: false,
        maxPoolSize: 10,
        minPoolSize: 1,
        serverSelectionTimeoutMS: 8000,
      })
      .then((m) => m)
      .catch((err) => {
        globalCache.promise = null;
        err.statusCode = 503;
        err.code = 'MONGO_CONNECTION_FAILED';
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}
