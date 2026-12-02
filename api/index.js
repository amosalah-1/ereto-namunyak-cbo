const app = require('../server');
const db = require('../config/db');

let databaseInitialization;

module.exports = async (req, res) => {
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
    return res.status(500).json({
      success: false,
      message: 'The application could not initialize its database.'
    });
  }
};
