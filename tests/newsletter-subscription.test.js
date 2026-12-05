const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgresql://test:test@localhost:6543/test';

const db = require('../config/db');
const formController = require('../controllers/formController');

function createResponse() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('subscribes an email using a boolean-compatible active value', async () => {
  let executedQuery;
  let queryParams;
  db.query = async (sql, params) => {
    executedQuery = sql;
    queryParams = params;
    return { rows: [], rowCount: 1 };
  };

  const res = createResponse();
  await formController.submitNewsletter({
    body: { email: '  Subscriber@Example.com  ' }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.match(executedQuery, /VALUES \(\$1, TRUE\)/i);
  assert.deepEqual(queryParams, ['subscriber@example.com']);
});
