/**
 * Ereto Namunyak CBO - Email Notification Service (Nodemailer)
 * Sends branded transaction receipts, password reset links, and application confirmations.
 */

const nodemailer = require('nodemailer');
const db = require('./db');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    transporter = nodemailer.createTransport({
      host: host,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user, pass }
    });
  } else {
    // Development fallback using JSON transport or Ethereal
    transporter = nodemailer.createTransport({
      streamTransport: true,
      newline: 'windows',
      buffer: true
    });
    console.log('[Mailer] Operating in safe development mode (emails logged to console/buffer)');
  }
  return transporter;
}

const BRAND_HEADER = `
  <div style="background-color: #176B45; padding: 25px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="color: #FFFFFF; margin: 0; font-size: 24px; font-family: 'Helvetica Neue', Arial, sans-serif; letter-spacing: 0.5px;">
      ERETO NAMUNYAK CBO
    </h1>
    <p style="color: #F4B942; margin: 5px 0 0; font-size: 14px; font-weight: bold;">
      Empowering Communities &bull; Restoring Hope &bull; Building Resilient Futures
    </p>
  </div>
`;

const DEFAULT_CONTACT_ADDRESS = 'P.O BOX 82 00205, Magadi, Kenya';

function getBrandFooter(contactAddress = DEFAULT_CONTACT_ADDRESS) {
  return `
    <div style="background-color: #F8FAF9; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; font-size: 12px; color: #666; border-top: 1px solid #E8F5E9;">
      <p style="margin: 0 0 6px;">Ereto Namunyak Community-Based Organization</p>
      <p style="margin: 0 0 6px;">${escapeEmailHtml(contactAddress)} &bull; Tel: 0719584657</p>
    </div>
  `;
}

/**
 * Send Donation Confirmation Receipt
 */
async function sendDonationReceipt({ donorName, donorEmail, amount, currency, merchantReference, receiptNumber, projectTitle, date }) {
  if (!process.env.SMTP_HOST?.trim() || !process.env.SMTP_USER?.trim() || !process.env.SMTP_PASS?.trim()) {
    const error = new Error('SMTP is not configured for donation receipts.');
    error.code = 'SMTP_NOT_CONFIGURED';
    throw error;
  }

  const mail = getTransporter();
  const html = `
    <div style="max-width: 600px; margin: 0 auto; font-family: 'Helvetica Neue', Arial, sans-serif; background: #ffffff; border: 1px solid #e1e7e4; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
      ${BRAND_HEADER}
      <div style="padding: 30px; color: #2d3748; line-height: 1.6;">
        <h2 style="color: #176B45; margin-top: 0;">Official Donation Receipt</h2>
        <p>Dear <strong>${donorName}</strong>,</p>
        <p>Aheg (Thank you)! On behalf of Ereto Namunyak CBO and the pastoralist communities we serve, we gratefully acknowledge your generous donation.</p>
        
        <div style="background: #E8F5E9; border-left: 4px solid #176B45; padding: 18px; margin: 25px 0; border-radius: 4px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="padding: 6px 0; color: #555;">Receipt Number:</td>
              <td style="padding: 6px 0; font-weight: bold; text-align: right; color: #176B45;">${receiptNumber || merchantReference}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #555;">Amount Contributed:</td>
              <td style="padding: 6px 0; font-weight: bold; text-align: right; font-size: 16px; color: #176B45;">${currency} ${Number(amount).toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #555;">Designated Cause:</td>
              <td style="padding: 6px 0; text-align: right;">${projectTitle || 'General Community Development Fund'}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #555;">Date:</td>
              <td style="padding: 6px 0; text-align: right;">${date || new Date().toLocaleDateString('en-KE')}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; color: #555;">Payment Gateway:</td>
              <td style="padding: 6px 0; text-align: right;">Paystack Secure Payment</td>
            </tr>
          </table>
        </div>

        <p style="font-size: 14px; color: #4a5568;">Your contribution directly funds education scholarships, indigenous tree planting, women economic empowerment, and mobility support for persons with special needs.</p>
        <p style="margin-top: 25px;">With deepest gratitude,<br><strong>Peter Shuel</strong><br>Founder, Ereto Namunyak CBO</p>
      </div>
      ${getBrandFooter()}
    </div>
  `;

  try {
    const info = await mail.sendMail({
      from: process.env.SMTP_FROM || '"Ereto Namunyak CBO" <eretonamunyak@gmail.com>',
      to: donorEmail,
      subject: `Donation Receipt - ${receiptNumber || merchantReference} | Ereto Namunyak CBO`,
      html
    });
    console.log(`[Mailer] Sent donation receipt to ${donorEmail}`);
    return info;
  } catch (err) {
    console.error('[Mailer Error - Receipt]', err.message);
    throw err;
  }
}

/**
 * Send Password Reset Link to Administrator
 */
async function sendPasswordResetEmail({ email, name, resetUrl }) {
  const mail = getTransporter();
  const addressSetting = await db.getOne(
    'SELECT setting_value FROM website_settings WHERE setting_key = $1',
    ['contact_address']
  );
  const footer = getBrandFooter(addressSetting?.setting_value || DEFAULT_CONTACT_ADDRESS);
  const html = `
    <div style="max-width: 600px; margin: 0 auto; font-family: 'Helvetica Neue', Arial, sans-serif; background: #ffffff; border: 1px solid #e1e7e4; border-radius: 8px; overflow: hidden;">
      ${BRAND_HEADER}
      <div style="padding: 30px; color: #2d3748; line-height: 1.6;">
        <h2 style="color: #176B45; margin-top: 0;">Admin Password Reset Request</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>A request was received to reset the password for your administrator account on the Ereto Namunyak Management System.</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #176B45; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Reset Your Password
          </a>
        </div>
        
        <p style="font-size: 13px; color: #718096;">
          If the button above does not work, copy and paste this link into your browser:<br>
          <a href="${resetUrl}" style="color: #176B45; word-break: break-all;">${resetUrl}</a>
        </p>
        <p style="font-size: 13px; color: #e53e3e;">
          This link will expire in 1 hour. If you did not request this password reset, please notify the Super Administrator immediately.
        </p>
      </div>
      ${footer}
    </div>
  `;

  try {
    const info = await mail.sendMail({
      from: process.env.SMTP_FROM || '"Ereto Namunyak Admin" <eretonamunyak@gmail.com>',
      to: email,
      subject: `Password Reset Request - Ereto Namunyak Admin Portal`,
      html
    });
    console.log(`[Mailer] Password reset email dispatched to ${email}`);
    return info;
  } catch (err) {
    console.error('[Mailer Error - Reset]', err.message);
    throw err;
  }
}

/**
 * Send Application Confirmation (Volunteer or Member)
 */
async function sendApplicationConfirmation({ type, fullName, email }) {
  const mail = getTransporter();
  const isVol = type === 'volunteer';
  const roleTitle = isVol ? 'Volunteer' : 'Member';
  const html = `
    <div style="max-width: 600px; margin: 0 auto; font-family: 'Helvetica Neue', Arial, sans-serif; background: #ffffff; border: 1px solid #e1e7e4; border-radius: 8px; overflow: hidden;">
      ${BRAND_HEADER}
      <div style="padding: 30px; color: #2d3748; line-height: 1.6;">
        <h2 style="color: #176B45; margin-top: 0;">Application Received</h2>
        <p>Dear <strong>${fullName}</strong>,</p>
        <p>Thank you for your application to join Ereto Namunyak CBO as a <strong>${roleTitle}</strong>!</p>
        <p>Our coordination team is currently reviewing your submission. One of our community coordinators will contact you via email or phone shortly with the next steps.</p>
        
        <div style="background-color: #E8F5E9; padding: 15px; border-radius: 6px; margin: 20px 0;">
          <p style="margin: 0; font-size: 14px; color: #176B45;">
            <strong>"Ereto Namunyak"</strong> is a Maasai expression signifying mutual assistance, blessing, and uplifting one another. We are thrilled to welcome your energy to our mission.
          </p>
        </div>

        <p>Warm regards,<br><strong>Felix Siatoi</strong><br>Executive Coordinator, Ereto Namunyak CBO</p>
      </div>
      ${getBrandFooter()}
    </div>
  `;

  try {
    await mail.sendMail({
      from: process.env.SMTP_FROM || '"Ereto Namunyak CBO" <eretonamunyak@gmail.com>',
      to: email,
      subject: `Application Confirmation - ${roleTitle} | Ereto Namunyak CBO`,
      html
    });
  } catch (err) {
    console.error('[Mailer Error - App]', err.message);
  }
}

function escapeEmailHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

/**
 * Send an administrator's reply to a contact inquiry from the official mailbox.
 */
async function sendContactReply({ recipientName, recipientEmail, subject, originalMessage, reply }) {
  if (!process.env.SMTP_HOST?.trim() || !process.env.SMTP_USER?.trim() || !process.env.SMTP_PASS?.trim()) {
    const error = new Error('SMTP is not configured.');
    error.code = 'SMTP_NOT_CONFIGURED';
    throw error;
  }

  const to = String(recipientEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    const error = new Error('Contact message has an invalid recipient email.');
    error.code = 'INVALID_RECIPIENT_EMAIL';
    throw error;
  }

  const from = process.env.SMTP_FROM?.trim() || '"Ereto Namunyak CBO" <eretonamunyak@gmail.com>';
  const safeSubject = String(subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200) || 'Your inquiry';
  const safeName = escapeEmailHtml(recipientName || 'there');
  const safeReply = escapeEmailHtml(reply).replace(/\r\n|\r|\n/g, '<br>');
  const safeOriginalMessage = escapeEmailHtml(originalMessage || '').replace(/\r\n|\r|\n/g, '<br>');
  const mail = getTransporter();

  return mail.sendMail({
    from,
    replyTo: from,
    to,
    subject: `Re: ${safeSubject} | Ereto Namunyak CBO`,
    text: `Dear ${recipientName || 'there'},\n\n${reply}\n\nKind regards,\nEreto Namunyak CBO Secretariat\n\nOriginal inquiry:\n${originalMessage || ''}`,
    html: `
      <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; color: #2d3748; line-height: 1.6; border: 1px solid #e1e7e4; border-radius: 8px; overflow: hidden;">
        ${BRAND_HEADER}
        <div style="padding: 30px;">
          <p>Dear <strong>${safeName}</strong>,</p>
          <div>${safeReply}</div>
          <p style="margin-top: 24px;">Kind regards,<br><strong>Ereto Namunyak CBO Secretariat</strong></p>
          <hr style="border: 0; border-top: 1px solid #e1e7e4; margin: 24px 0;">
          <p style="font-size: 13px; color: #666;"><strong>Your original inquiry:</strong></p>
          <div style="font-size: 13px; color: #666;">${safeOriginalMessage}</div>
        </div>
        ${getBrandFooter()}
      </div>
    `
  });
}

module.exports = {
  sendDonationReceipt,
  sendPasswordResetEmail,
  sendApplicationConfirmation,
  sendContactReply
};
