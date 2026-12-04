const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgresql://test:test@localhost:6543/test';
process.env.SMTP_HOST = 'smtp.invalid';
process.env.SMTP_USER = 'test@invalid.example';
process.env.SMTP_PASS = 'test-only';
process.env.SMTP_FROM = '"Ereto Namunyak CBO" <eretonamunyak@gmail.com>';

const nodemailer = require('nodemailer');
const sentEmails = [];
nodemailer.createTransport = () => ({
  sendMail: async message => {
    sentEmails.push(message);
    return { accepted: [message.to] };
  }
});

const db = require('../config/db');
const controller = require('../controllers/formController');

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

test('sends contact replies through the official mailbox and records reply status', async () => {
  let repliedStatusSaved = false;
  db.query = async sql => {
    if (sql.startsWith('SELECT id, name, email')) {
      return {
        rows: [{
          id: 8,
          name: '<img src=x>',
          email: 'visitor@example.com',
          subject: 'Partnership inquiry',
          message: '<script>original</script>'
        }],
        rowCount: 1
      };
    }
    if (sql.startsWith('UPDATE contact_messages SET replied_at')) {
      repliedStatusSaved = true;
      return { rows: [], rowCount: 1 };
    }
    throw new Error('Unexpected query');
  };

  const res = createResponse();
  await controller.replyToMessage({
    params: { id: '8' },
    body: { reply: 'Thank you <script>reply</script>' }
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(repliedStatusSaved, true);
  assert.equal(sentEmails.at(-1).to, 'visitor@example.com');
  assert.equal(sentEmails.at(-1).from, process.env.SMTP_FROM);
  assert.match(sentEmails.at(-1).html, /&lt;script&gt;reply&lt;\/script&gt;/);
  assert.doesNotMatch(sentEmails.at(-1).html, /<script>/);
});

test('does not mark a message replied when SMTP is not configured', async () => {
  const configuredHost = process.env.SMTP_HOST;
  process.env.SMTP_HOST = '';
  let repliedStatusSaved = false;
  db.query = async sql => {
    if (sql.startsWith('SELECT id, name, email')) {
      return {
        rows: [{ id: 9, name: 'Visitor', email: 'visitor@example.com', subject: 'Question', message: 'Hello' }],
        rowCount: 1
      };
    }
    if (sql.startsWith('UPDATE contact_messages SET replied_at')) {
      repliedStatusSaved = true;
      return { rows: [], rowCount: 1 };
    }
    throw new Error('Unexpected query');
  };

  try {
    const res = createResponse();
    await controller.replyToMessage({ params: { id: '9' }, body: { reply: 'Response' } }, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.success, false);
    assert.equal(repliedStatusSaved, false);
  } finally {
    process.env.SMTP_HOST = configuredHost;
  }
});
