// POST /api/send-email  { email, name, paymentId, orderId, signature }
// Checks that the Razorpay payment is real, then sends the post-purchase email
// through Resend. Runs on the server only, so the keys in .env are never exposed
// to the browser. Works with server.js locally and as a Vercel serverless function.

const crypto = require('crypto');
const { createRateLimiter, readJson, reply } = require('./_utils');

const RESEND_URL = 'https://api.resend.com/emails';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isRateLimited = createRateLimiter(5);

// Razorpay signs "order_id|payment_id" with your key secret. Only Razorpay and
// this server know the secret, so a matching signature proves the payment is real.
function isPaymentVerified({ orderId, paymentId, signature }, secret) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const given = String(signature);
  return given.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function buildEmail(name, driveLink) {
  const displayName = name || 'there';
  const safeName = escapeHtml(displayName);

  if (driveLink) {
    const safeLink = escapeHtml(driveLink);
    return {
      subject: 'Your Ethical Hacking Mastery course access',
      html: `<p>Hello ${safeName},</p>
<p>Thanks for joining Ethical Hacking Mastery. Here is your course link:</p>
<p><a href="${safeLink}">${safeLink}</a></p>
<p>— INVERSE MATRIX</p>`,
      text: `Hello ${displayName},\n\nThanks for joining Ethical Hacking Mastery. Here is your course link:\n${driveLink}\n\n— INVERSE MATRIX`
    };
  }

  // Test email until COURSE_DRIVE_LINK is set in .env
  return {
    subject: 'Hello from INVERSE MATRIX',
    html: `<p>Hello ${safeName},</p><p>Your email is confirmed.</p><p>— INVERSE MATRIX</p>`,
    text: `Hello ${displayName},\n\nYour email is confirmed.\n\n— INVERSE MATRIX`
  };
}

module.exports = async function sendEmail(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'Method not allowed.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!apiKey || !razorpaySecret) {
    const missing = [!apiKey && 'RESEND_API_KEY', !razorpaySecret && 'RAZORPAY_KEY_SECRET'].filter(Boolean);
    console.error('send-email: missing environment variable(s):', missing.join(', '));
    return reply(res, 500, { error: 'Email is not set up on the server yet.' });
  }

  if (isRateLimited(req)) {
    return reply(res, 429, { error: 'Too many attempts. Wait a few minutes and try again.' });
  }

  let body;
  try {
    body = await readJson(req);
  } catch {
    return reply(res, 400, { error: 'Invalid request.' });
  }

  const email = String(body.email || '').trim();
  const name = String(body.name || '').trim().slice(0, 100);
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return reply(res, 400, { error: 'Please enter a valid email address.' });
  }

  if (!isPaymentVerified(body, razorpaySecret)) {
    return reply(res, 403, { error: 'We could not verify your payment. Please contact support.' });
  }

  const { subject, html, text } = buildEmail(name, process.env.COURSE_DRIVE_LINK);

  try {
    const response = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'INVERSE MATRIX <hello@ethicalinverse.space>',
        to: [email],
        subject,
        html,
        text
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error('Resend error:', response.status, data);
      return reply(res, 502, { error: 'Could not send the email. Please try again.' });
    }
    return reply(res, 200, { ok: true, id: data.id });
  } catch (err) {
    console.error('Resend request failed:', err);
    return reply(res, 502, { error: 'Could not send the email. Please try again.' });
  }
};
