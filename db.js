const mongoose = require('mongoose');

// Serverless functions (like on Vercel) can run "cold" on every request,
// so we cache the connection promise and reuse it across warm invocations
// instead of reconnecting every single time.
let cachedConnection = null;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!cachedConnection) {
    cachedConnection = mongoose
      .connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 8000,
      })
      .then((conn) => {
        console.log('MongoDB connected');
        return conn;
      })
      .catch((err) => {
        cachedConnection = null; // allow the next request to retry
        throw err;
      });
  }

  return cachedConnection;
}

module.exports = connectToDatabase;
