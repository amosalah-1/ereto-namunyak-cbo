const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgresql://test:test@localhost:6543/test';

const db = require('../config/db');
const contentController = require('../controllers/contentController');

function createResponse() {
  return {
    headers: {},
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    }
  };
}

test('hides the registration number from public settings but retains it for admins', async () => {
  db.query = async () => ({
    rows: [
      { setting_key: 'site_name', setting_value: 'Ereto Namunyak CBO' },
      { setting_key: 'reg_number', setting_value: 'CBO/KJD/2022/0488' }
    ]
  });

  const publicResponse = createResponse();
  await contentController.getPublicSettings({}, publicResponse);
  assert.equal(publicResponse.body.data.reg_number, undefined);
  assert.equal(publicResponse.body.raw.some(row => row.setting_key === 'reg_number'), false);

  const adminResponse = createResponse();
  await contentController.getSettings({}, adminResponse);
  assert.equal(adminResponse.body.data.reg_number, 'CBO/KJD/2022/0488');
});
