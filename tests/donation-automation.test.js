const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../config/db');
const paystack = require('../config/paystack');
const mailer = require('../config/mailer');
const { paystackWebhook } = require('../controllers/donationController');

test('Paystack webhook automatically verifies a donation and retries failed receipt delivery', async () => {
  const donation = {
    id: 21,
    donor_name: 'Donor',
    donor_email: 'donor@example.com',
    donor_phone: '0712345678',
    amount: 500,
    currency: 'KES',
    project_id: null,
    payment_reference: 'ERETO-AUTO',
    payment_provider: 'paystack',
    payment_status: 'PENDING',
    receipt_number: null,
    receipt_email_sent_at: null
  };
  const originalGetOne = db.getOne;
  const originalQuery = db.query;
  const originalVerifySignature = paystack.verifyWebhookSignature;
  const originalVerifyTransaction = paystack.verifyTransaction;
  const originalSendDonationReceipt = mailer.sendDonationReceipt;
  const originalConsoleError = console.error;
  let receiptAttempts = 0;
  console.error = () => {};

  db.getOne = async sql => {
    if (/SELECT \* FROM donations/.test(sql)) return { ...donation };
    if (/SELECT title FROM projects/.test(sql)) return null;
    throw new Error(`Unexpected query: ${sql}`);
  };
  db.query = async sql => {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    if (/^UPDATE donations SET payment_status/.test(normalized)) {
      if (donation.payment_status === 'COMPLETED') return { rowCount: 0 };
      donation.payment_status = 'COMPLETED';
      return { rowCount: 1 };
    }
    if (/^INSERT INTO transactions/.test(normalized)) return { rowCount: 1 };
    if (/^UPDATE donations SET receipt_email_sent_at/.test(normalized)) {
      donation.receipt_email_sent_at = new Date().toISOString();
      return { rowCount: 1 };
    }
    throw new Error(`Unexpected query: ${normalized}`);
  };
  paystack.verifyWebhookSignature = () => true;
  paystack.verifyTransaction = async () => ({
    status: 'success',
    reference: donation.payment_reference,
    amount: 50000,
    currency: 'KES',
    channel: 'card'
  });
  mailer.sendDonationReceipt = async () => {
    receiptAttempts += 1;
    if (receiptAttempts === 1) throw new Error('Temporary SMTP failure');
  };

  const makeRequest = () => ({
    rawBody: Buffer.from('{}'),
    get: name => name === 'x-paystack-signature' ? 'verified' : undefined,
    body: {
      event: 'charge.success',
      data: { reference: donation.payment_reference }
    }
  });
  const makeResponse = () => ({
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    sendStatus(code) {
      this.statusCode = code;
      return this;
    }
  });

  try {
    const firstResponse = makeResponse();
    await paystackWebhook(makeRequest(), firstResponse);
    assert.equal(firstResponse.statusCode, 500);
    assert.equal(donation.payment_status, 'COMPLETED');
    assert.equal(donation.receipt_email_sent_at, null);

    const retryResponse = makeResponse();
    await paystackWebhook(makeRequest(), retryResponse);
    assert.equal(retryResponse.statusCode, 200);
    assert.equal(receiptAttempts, 2);
    assert.ok(donation.receipt_email_sent_at);
  } finally {
    db.getOne = originalGetOne;
    db.query = originalQuery;
    paystack.verifyWebhookSignature = originalVerifySignature;
    paystack.verifyTransaction = originalVerifyTransaction;
    mailer.sendDonationReceipt = originalSendDonationReceipt;
    console.error = originalConsoleError;
  }
});
