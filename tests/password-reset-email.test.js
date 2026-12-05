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
  return { setting_value: 'P.O. Box 82, 00205' };
};

const mailer = require('../config/mailer');

test('uses the current admin-configured address in password reset email footer', async () => {
  await mailer.sendPasswordResetEmail({
    email: 'admin@example.com',
    name: 'Admin',
    resetUrl: 'https://example.com/admin/login?reset_token=test'
  });

  const html = sentEmails.at(-1).html;
  assert.match(html, /P\.O\. Box 82, 00205/);
  assert.doesNotMatch(html, /P\.O\. Box 128 - 01100/);
});
