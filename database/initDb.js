require('dotenv').config();

const db = require('../config/db');

async function initializeDatabase() {
  try {
    await db.initDatabase();
    console.log('Database initialized successfully.');
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exitCode = 1;
  } finally {
    await db.close();
  }
}

initializeDatabase();
