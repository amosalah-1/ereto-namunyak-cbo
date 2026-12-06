const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../config/db');
const paystack = require('../config/paystack');
const { createDonationOrder } = require('../controllers/donationController');

test('uses the public request host when callback configuration points to localhost', async () => {
  const originalAppUrl = process.env.APP_URL;
  const originalCallbackUrl = process.env.PAYSTACK_CALLBACK_URL;
  const originalQuery = db.query;
  const originalInitializeTransaction = paystack.initializeTransaction;

  process.env.APP_URL = 'http://localhost:5000';
  process.env.PAYSTACK_CALLBACK_URL = 'http://localhost:5000/payment-callback.html';
  db.query = async () => ({ rowCount: 1 });
  let transactionOptions;
  paystack.initializeTransaction = async options => {
    transactionOptions = options;
    return {
      authorization_url: 'https://checkout.paystack.com/test',
      reference: options.reference
    };
  };

  try {
    const req = {
      protocol: 'https',
      get: name => name === 'host' ? 'ereto.example' : undefined,
      body: {
        donor_name: 'Test Donor',
        donor_email: 'donor@example.com',
        donor_phone: '0712345678',
        amount: 500
      }
    };
    const res = {
      json(body) {
        this.body = body;
        return this;
      },
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      }
    };

    await createDonationOrder(req, res);

    assert.equal(res.body.success, true);
    assert.equal(transactionOptions.callbackUrl, 'https://ereto.example/payment-callback.html');
  } finally {
    db.query = originalQuery;
    paystack.initializeTransaction = originalInitializeTransaction;
    if (originalAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = originalAppUrl;
    if (originalCallbackUrl === undefined) delete process.env.PAYSTACK_CALLBACK_URL;
    else process.env.PAYSTACK_CALLBACK_URL = originalCallbackUrl;
  }
});
