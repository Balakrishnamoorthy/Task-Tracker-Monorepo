import mongoose from 'mongoose';

/**
 * Connect to MongoDB Atlas using Mongoose.
 * Defaults to the `task_tracker` database when the URI omits a database name.
 * @param {string} uri - MongoDB connection string.
 */
export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  const hasDbInUri = /mongodb(?:\+srv)?:\/\/[^/]+\/[^?]+/.test(uri);
  const options = hasDbInUri ? {} : { dbName: 'task_tracker' };

  const conn = await mongoose.connect(uri, options);
  console.log(`MongoDB connected: ${conn.connection.host} (db: ${conn.connection.name})`);
  return conn;
}
