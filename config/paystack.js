/**
 * Paystack transaction API integration.
 */

const crypto = require('crypto');

const API_URL = 'https://api.paystack.co';

function getSecretKey() {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured.');
  }
  return secretKey;
}

async function requestPaystack(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  const responseText = await response.text();
  let payload;

  try {
    payload = JSON.parse(responseText);
  } catch {
    throw new Error('Paystack returned an invalid response.');
  }

  if (!response.ok || !payload.status) {
    throw new Error(payload.message || `Paystack request failed (${response.status}).`);
  }

  return payload.data;
}

async function initializeTransaction({
  reference,
  amount,
  currency = 'KES',
  email,
  callbackUrl,
  metadata
}) {
  const amountInSubunits = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(amountInSubunits) || amountInSubunits < 1) {
    throw new Error('Donation amount must be a positive number.');
  }

  return requestPaystack('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      reference,
      amount: String(amountInSubunits),
      currency,
      email,
      callback_url: callbackUrl,
      channels: ['card', 'mobile_money'],
      metadata: JSON.stringify(metadata)
    })
  });
}

async function verifyTransaction(reference) {
  return requestPaystack(`/transaction/verify/${encodeURIComponent(reference)}`);
}

function verifyWebhookSignature(rawBody, signature) {
  if (!Buffer.isBuffer(rawBody) || typeof signature !== 'string' || !/^[a-f0-9]{128}$/i.test(signature)) {
    return false;
  }

  const expected = crypto
    .createHmac('sha512', getSecretKey())
    .update(rawBody)
    .digest();

  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

module.exports = {
  initializeTransaction,
  verifyTransaction,
  verifyWebhookSignature
};
