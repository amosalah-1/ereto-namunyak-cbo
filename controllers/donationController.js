/**
 * Ereto Namunyak CBO - Donation & Payment Controller
 */

const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const pesapal = require('../config/pesapal');
const paystack = require('../config/paystack');
const mailer = require('../config/mailer');

/**
 * Public: Initialize a Paystack donation transaction
 */
async function createDonationOrder(req, res) {
  try {
    const { donor_name, donor_email, donor_phone, amount, message, project_id } = req.body;

    if (
      typeof donor_name !== 'string' || !donor_name.trim() ||
      typeof donor_email !== 'string' || !donor_email.trim() ||
      typeof donor_phone !== 'string' || !donor_phone.trim() ||
      amount === undefined || amount === null || amount === ''
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide donor name, email, phone number, and contribution amount.'
      });
    }

    const numericAmount = Number(amount);
    if (
      !Number.isFinite(numericAmount) ||
      numericAmount < 10 ||
      !Number.isSafeInteger(Math.round(numericAmount * 100))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid donation amount of at least KES 10.'
      });
    }

    const paymentReference = `ERETO-${Date.now()}-${uuidv4().substring(0, 6).toUpperCase()}`;
    const currency = (process.env.PAYSTACK_CURRENCY || 'KES').toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      return res.status(500).json({ success: false, message: 'PAYSTACK_CURRENCY must be a three-letter currency code.' });
    }

    // Get project title if specified
    let projectTitle = 'General Community Empowerment';
    let validProjectId = null;
    if (project_id) {
      const proj = await db.getOne('SELECT id, title FROM projects WHERE id = $1', [project_id]);
      if (proj) {
        projectTitle = proj.title;
        validProjectId = proj.id;
      }
    }

    // Insert pending donation record into database
    await db.query(
      `INSERT INTO donations 
       (donor_name, donor_email, donor_phone, amount, currency, message, project_id, payment_reference, payment_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING')`,
      [
        donor_name.trim(),
        donor_email.toLowerCase().trim(),
        donor_phone.trim(),
        numericAmount,
        currency,
        message ? message.trim() : null,
        validProjectId,
        paymentReference
      ]
    );

    const callbackUrl = process.env.PAYSTACK_CALLBACK_URL || `${process.env.APP_URL || 'http://localhost:5000'}/payment-callback.html`;
    const orderResult = await paystack.initializeTransaction({
      reference: paymentReference,
      amount: numericAmount,
      currency,
      email: donor_email.toLowerCase().trim(),
      callbackUrl,
      metadata: {
        donation_reference: paymentReference,
        project_title: projectTitle
      }
    });

    return res.json({
      success: true,
      message: 'Donation order initiated successfully.',
      redirect_url: orderResult.authorization_url,
      reference: orderResult.reference
    });
  } catch (err) {
    console.error('[Create Donation Error]', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Unable to initiate Paystack payment. Please try again.'
    });
  }
}

/**
 * Pesapal IPN (Instant Payment Notification) Webhook Listener
 * Triggered by Pesapal server-to-server whenever transaction state changes
 */
async function pesapalIpn(req, res) {
  try {
    const orderTrackingId = req.query.OrderTrackingId || req.body.OrderTrackingId;
    const orderMerchantReference = req.query.OrderMerchantReference || req.body.OrderMerchantReference;
    const orderNotificationType = req.query.OrderNotificationType || req.body.OrderNotificationType || 'IPN';

    console.log(`[Pesapal IPN Received] TrackingId: ${orderTrackingId}, Ref: ${orderMerchantReference}`);

    if (!orderTrackingId) {
      return res.status(400).send('Missing OrderTrackingId');
    }

    // Verify transaction status directly with Pesapal
    const statusData = await pesapal.getTransactionStatus(orderTrackingId);
    console.log('[Pesapal IPN Status Result]', statusData);

    const isCompleted =
      statusData.payment_status_description === 'Completed' ||
      statusData.status_code === 1 ||
      statusData.status === '200' && statusData.payment_status_description?.toLowerCase() === 'completed';

    const isFailed =
      statusData.payment_status_description === 'Failed' ||
      statusData.status_code === 2;

    const newStatus = isCompleted ? 'COMPLETED' : (isFailed ? 'FAILED' : 'PENDING');

    // Retrieve existing donation record
    const donation = await db.getOne(
      'SELECT * FROM donations WHERE pesapal_order_tracking_id = $1 OR pesapal_merchant_reference = $2',
      [orderTrackingId, orderMerchantReference]
    );

    if (donation) {
      const receiptNumber = donation.receipt_number || `REC-${Date.now().toString().slice(-6)}`;

      await db.query(
        `UPDATE donations
         SET payment_status = $1, payment_method = $2, receipt_number = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [newStatus, statusData.payment_method || 'Pesapal', receiptNumber, donation.id]
      );

      // Record transaction history
      await db.query(
        `INSERT INTO transactions
         (donation_id, merchant_reference, order_tracking_id, amount, currency, status, payment_account, raw_response)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          donation.id,
          orderMerchantReference || donation.pesapal_merchant_reference,
          orderTrackingId,
          statusData.amount || donation.amount,
          statusData.currency || 'KES',
          newStatus,
          statusData.payment_account || null,
          JSON.stringify(statusData)
        ]
      );

      // If status changed to COMPLETED, update project raised amount and send receipt
      if (isCompleted && donation.payment_status !== 'COMPLETED') {
        if (donation.project_id) {
          await db.query(
            'UPDATE projects SET raised_amount = raised_amount + $1 WHERE id = $2',
            [donation.amount, donation.project_id]
          );
        }

        // Fetch project name if any
        let projName = 'General Community Fund';
        if (donation.project_id) {
          const proj = await db.getOne('SELECT title FROM projects WHERE id = $1', [donation.project_id]);
          if (proj) projName = proj.title;
        }

        // Send email receipt
        await mailer.sendDonationReceipt({
          donorName: donation.donor_name,
          donorEmail: donation.donor_email,
          amount: donation.amount,
          currency: donation.currency || 'KES',
          merchantReference: donation.pesapal_merchant_reference,
          receiptNumber,
          projectTitle: projName
        });
      }
    }

    // Pesapal IPN standard response format
    const ipnResponse = {
      orderNotificationType: orderNotificationType,
      orderTrackingId: orderTrackingId,
      orderMerchantReference: orderMerchantReference,
      status: 200
    };

    return res.status(200).json(ipnResponse);
  } catch (err) {
    console.error('[Pesapal IPN Error]', err);
    return res.status(500).json({ error: 'IPN Processing Error', message: err.message });
  }
}

/**
 * Paystack webhook. The transaction is verified against Paystack before its
 * status is applied to a donation record.
 */
async function paystackWebhook(req, res) {
  try {
    const signature = req.get('x-paystack-signature');
    if (!paystack.verifyWebhookSignature(req.rawBody, signature)) {
      return res.status(401).json({ success: false, message: 'Invalid Paystack webhook signature.' });
    }

    const event = req.body;
    if (!event || !['charge.success', 'charge.failed'].includes(event.event)) {
      return res.sendStatus(200);
    }

    const reference = event.data && event.data.reference;
    if (!reference) {
      return res.status(400).json({ success: false, message: 'Webhook transaction reference is missing.' });
    }

    const donation = await db.getOne(
      'SELECT * FROM donations WHERE payment_reference = $1',
      [reference]
    );
    if (!donation) {
      return res.sendStatus(200);
    }

    const transaction = await paystack.verifyTransaction(reference);
    const amountInSubunits = Math.round(Number(donation.amount) * 100);
    if (
      transaction.reference !== donation.payment_reference ||
      Number(transaction.amount) !== amountInSubunits ||
      String(transaction.currency).toUpperCase() !== String(donation.currency).toUpperCase()
    ) {
      console.error('[Paystack Webhook] Transaction details do not match donation:', reference);
      return res.status(400).json({ success: false, message: 'Paystack transaction details do not match the donation.' });
    }

    await applyPaystackTransaction(donation, transaction);
    return res.sendStatus(200);
  } catch (err) {
    console.error('[Paystack Webhook Error]', err);
    return res.status(500).json({ success: false, message: 'Unable to process Paystack webhook.' });
  }
}

async function applyPaystackTransaction(donation, transaction) {
  const status = transaction.status === 'success'
    ? 'COMPLETED'
    : ['failed', 'abandoned'].includes(transaction.status)
      ? 'FAILED'
      : 'PENDING';
  const receiptNumber = status === 'COMPLETED'
    ? (donation.receipt_number || `REC-${Date.now().toString().slice(-6)}`)
    : null;
  const eligiblePaymentStatus = status === 'COMPLETED'
    ? "payment_status <> 'COMPLETED'"
    : "payment_status = 'PENDING'";
  const result = await db.query(
    `UPDATE donations
     SET payment_status = $1,
         payment_method = $2,
         receipt_number = COALESCE(receipt_number, $3),
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $4 AND ${eligiblePaymentStatus}`,
    [status, transaction.channel || 'Paystack', receiptNumber, donation.id]
  );

  if (!result.rowCount) {
    return;
  }

  await db.query(
    `INSERT INTO transactions
     (donation_id, merchant_reference, order_tracking_id, amount, currency, status, payment_account, raw_response)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      donation.id,
      donation.payment_reference,
      donation.payment_reference,
      Number(transaction.amount) / 100,
      transaction.currency,
      status,
      transaction.channel || null,
      JSON.stringify(transaction)
    ]
  );

  if (status !== 'COMPLETED') {
    return;
  }

  if (donation.project_id) {
    await db.query(
      'UPDATE projects SET raised_amount = raised_amount + $1 WHERE id = $2',
      [donation.amount, donation.project_id]
    );
  }

  const project = donation.project_id
    ? await db.getOne('SELECT title FROM projects WHERE id = $1', [donation.project_id])
    : null;
  await mailer.sendDonationReceipt({
    donorName: donation.donor_name,
    donorEmail: donation.donor_email,
    amount: donation.amount,
    currency: donation.currency || 'KES',
    merchantReference: donation.payment_reference,
    receiptNumber: receiptNumber || donation.receipt_number,
    projectTitle: project?.title || 'General Community Fund'
  });
}

/**
 * Public & Admin: Verify Payment Status
 * Called by frontend callback or admin manual verification button
 */
async function verifyPayment(req, res) {
  try {
    const reference = req.query.reference || req.query.trxref;
    const { orderTrackingId, merchantReference } = req.query;
    if (!reference && !orderTrackingId && !merchantReference) {
      return res.status(400).json({
        success: false,
        message: 'A payment reference is required.'
      });
    }

    const donation = await db.getOne(
      `SELECT d.*, p.title AS project_title
       FROM donations d
       LEFT JOIN projects p ON d.project_id = p.id
       WHERE ($1 IS NOT NULL AND d.payment_reference = $1)
          OR ($2 IS NOT NULL AND d.pesapal_order_tracking_id = $2)
          OR ($3 IS NOT NULL AND d.pesapal_merchant_reference = $3)`,
      [reference || null, orderTrackingId || null, merchantReference || null]
    );

    if (!donation) {
      return res.status(404).json({ success: false, message: 'Donation record not found.' });
    }

    if (donation.payment_reference) {
      const transaction = await paystack.verifyTransaction(donation.payment_reference);
      const amountInSubunits = Math.round(Number(donation.amount) * 100);
      if (
        transaction.reference !== donation.payment_reference ||
        Number(transaction.amount) !== amountInSubunits ||
        String(transaction.currency).toUpperCase() !== String(donation.currency).toUpperCase()
      ) {
        return res.status(400).json({ success: false, message: 'Paystack transaction details do not match the donation.' });
      }

      await applyPaystackTransaction(donation, transaction);
      const updatedDonation = await db.getOne(
        'SELECT d.*, p.title AS project_title FROM donations d LEFT JOIN projects p ON d.project_id = p.id WHERE d.id = $1',
        [donation.id]
      );
      return res.json({ success: true, donation: updatedDonation, paystack_status: transaction });
    }

    const statusData = await pesapal.getTransactionStatus(orderTrackingId || donation.pesapal_order_tracking_id);
    const isCompleted = statusData.payment_status_description === 'Completed' ||
      statusData.status_code === 1 ||
      (statusData.status === '200' && statusData.payment_status_description?.toLowerCase() === 'completed');
    const isFailed = statusData.payment_status_description === 'Failed' || statusData.status_code === 2;
    const newStatus = isCompleted ? 'COMPLETED' : (isFailed ? 'FAILED' : 'PENDING');
    const receiptNumber = donation.receipt_number || (isCompleted ? `REC-${Date.now().toString().slice(-6)}` : null);

    await db.query(
      `UPDATE donations
       SET payment_status = $1, payment_method = $2, receipt_number = COALESCE(receipt_number, $3), updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND payment_status = 'PENDING'`,
      [newStatus, statusData.payment_method || donation.payment_method || 'Pesapal', receiptNumber, donation.id]
    );
    if (isCompleted && donation.payment_status !== 'COMPLETED') {
      if (donation.project_id) {
        await db.query('UPDATE projects SET raised_amount = raised_amount + $1 WHERE id = $2', [donation.amount, donation.project_id]);
      }
      await mailer.sendDonationReceipt({
        donorName: donation.donor_name,
        donorEmail: donation.donor_email,
        amount: donation.amount,
        currency: donation.currency || 'KES',
        merchantReference: donation.pesapal_merchant_reference,
        receiptNumber,
        projectTitle: donation.project_title || 'General Community Fund'
      });
    }

    donation.payment_status = newStatus;
    donation.receipt_number = receiptNumber;
    donation.payment_method = statusData.payment_method || donation.payment_method || 'Pesapal';
    return res.json({ success: true, donation, pesapal_status: statusData });
  } catch (err) {
    console.error('[Verify Payment Error]', err);
    return res.status(500).json({ success: false, message: err.message || 'Unable to verify payment.' });
  }
}

/**
 * Admin: Get all donations with filters
 */
async function getAdminDonations(req, res) {
  try {
    const { status, search } = req.query;

    let sql = `
      SELECT d.*, p.title AS project_title
      FROM donations d
      LEFT JOIN projects p ON d.project_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      params.push(status.toUpperCase());
      sql += ` AND d.payment_status = $${params.length}`;
    }

    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(d.donor_name) LIKE $${params.length} OR LOWER(d.donor_email) LIKE $${params.length} OR LOWER(COALESCE(d.payment_reference, d.pesapal_merchant_reference)) LIKE $${params.length} OR LOWER(d.donor_phone) LIKE $${params.length})`;
    }

    sql += ` ORDER BY d.id DESC`;

    const result = await db.query(sql, params);
    return res.json({ success: true, count: result.rowCount, data: result.rows });
  } catch (err) {
    console.error('[Admin Get Donations Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve donation records.' });
  }
}

/**
 * Admin: Get raw transaction logs
 */
async function getAdminTransactions(req, res) {
  try {
    const result = await db.query('SELECT * FROM transactions ORDER BY id DESC LIMIT 100');
    return res.json({ success: true, count: result.rowCount, data: result.rows });
  } catch (err) {
    console.error('[Admin Get Transactions Error]', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve transactions.' });
  }
}

module.exports = {
  createDonationOrder,
  pesapalIpn,
  paystackWebhook,
  verifyPayment,
  getAdminDonations,
  getAdminTransactions
};
