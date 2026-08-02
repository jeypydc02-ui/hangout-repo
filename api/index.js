// Vercel serverless entry point. Vercel automatically loads any
// Environment Variables set in the project dashboard — no dotenv needed
// here in production. It's kept as a no-op fallback for local testing
// of this exact file, if ever needed.
try {
  require('dotenv').config();
} catch (_) {
  // dotenv not available in some environments — safe to ignore
}

const app = require('../app');

module.exports = app;
