/**
 * Vercel Function entry point. Wraps the Express app and makes startup failures
 * visible (missing env vars, database problems) instead of an opaque crash.
 */

function findConfigProblems() {
  const problems = [];
  const dbUrl = process.env.DATABASE_URL || '';
  const secret = process.env.SESSION_SECRET || '';

  if (!/^postgres(ql)?:\/\//.test(dbUrl)) {
    problems.push('DATABASE_URL is missing or is not a postgres:// connection string');
  }
  if (secret.length < 32) {
    problems.push('SESSION_SECRET is missing or shorter than 32 characters');
  }
  return problems;
}

let app;
let db;
let startupError;

try {
  const problems = findConfigProblems();
  if (problems.length) {
    const err = new Error(`Server is not configured: ${problems.join('; ')}. Set them in Vercel > Project Settings > Environment Variables and redeploy.`);
    err.isConfigError = true;
    throw err;
  }
  app = require('../server');
  db = require('../config/db');
} catch (err) {
  startupError = err;
  console.error('[Vercel Startup Error]', err);
}

let databaseInitialization;

// Plain Node response helper (Express has not taken over the response yet at this point).
function sendError(res, message) {
  res.statusCode = 500;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ success: false, message }));
}

module.exports = async (req, res) => {
  if (startupError) {
    return sendError(
      res,
      startupError.isConfigError ? startupError.message : 'The application failed to start. Check the function logs.'
    );
  }

  try {
    if (!databaseInitialization) {
      databaseInitialization = db.initDatabase().catch((err) => {
        databaseInitialization = undefined;
        throw err;
      });
    }
    await databaseInitialization;
    return app(req, res);
  } catch (err) {
    console.error('[Vercel Function Error]', err);
    return sendError(
      res,
      'The application could not initialize its database. Check DATABASE_URL (use the Supabase pooler URL) and the function logs.'
    );
  }
};
