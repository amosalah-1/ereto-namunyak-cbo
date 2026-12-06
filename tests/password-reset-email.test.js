const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgresql://test:test@localhost:6543/test';
process.env.SMTP_HOST = 'smtp.invalid';
process.env.SMTP_USER = 'test@invalid.example';
process.env.SMTP_PASS = 'test-only';

const sentEmails = [];
const nodemailer = require('nodemailer');
nodemailer.createTransport = () => ({
  sendMail: async message => {
    sentEmails.push(message);
    return { accepted: [message.to] };
  }
});

const db = require('../config/db');
db.getOne = async (sql, params) => {
  assert.match(sql, /website_settings/);
  assert.deepEqual(params, ['contact_address']);
  return { setting_value: 'P.O BOX 82 00205, Magadi, Kenya' };
};

const mailer = require('../config/mailer');

test('uses the current admin-configured address in password reset email footer', async () => {
  await mailer.sendPasswordResetEmail({
    email: 'admin@example.com',
    name: 'Admin',
    resetUrl: 'https://example.com/admin/login?reset_token=test'
  });

  const html = sentEmails.at(-1).html;
  assert.match(html, /P\.O BOX 82 00205, Magadi, Kenya/);
  assert.doesNotMatch(html, /P\.O\. Box 128 - 01100/);
});

test('uses the organization address in donation receipt footer', async () => {
  await mailer.sendDonationReceipt({
    donorName: 'Donor',
    donorEmail: 'donor@example.com',
    amount: 1000,
    currency: 'KES',
    merchantReference: 'ERETO-TEST',
    receiptNumber: 'REC-TEST',
    projectTitle: 'Community Fund'
  });

  assert.match(sentEmails.at(-1).html, /P\.O BOX 82 00205, Magadi, Kenya/);
  assert.match(sentEmails.at(-1).from, /eretonamunyak@gmail\.com/);
});

test('does not silently buffer donation receipts when SMTP is unavailable', async () => {
  const smtpSettings = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'].map(key => process.env[key]);
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;

  try {
    await assert.rejects(
      mailer.sendDonationReceipt({
        donorName: 'Donor',
        donorEmail: 'donor@example.com',
        amount: 1000,
        currency: 'KES',
        merchantReference: 'ERETO-TEST',
        receiptNumber: 'REC-TEST',
        projectTitle: 'Community Fund'
      }),
      { code: 'SMTP_NOT_CONFIGURED' }
    );
  } finally {
    ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'].forEach((key, index) => {
      if (smtpSettings[index] === undefined) delete process.env[key];
      else process.env[key] = smtpSettings[index];
    });
  }
});
