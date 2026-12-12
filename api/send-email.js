// POST /api/send-email  { email, name, paymentId, orderId, signature }
// Checks that the Razorpay payment is real, then sends the post-purchase email
// through Resend. Runs on the server only, so the keys in .env are never exposed
// to the browser. Works with server.js locally and as a Vercel serverless function.

const crypto = require('crypto');
const { createRateLimiter, readJson, reply } = require('./_utils');

const RESEND_URL = 'https://api.resend.com/emails';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INSTAGRAM_URL = 'https://www.instagram.com/inversematrlx/';
const TELEGRAM_URL = 'https://t.me/INVERSEMATRIX';
const SUPPORT_EMAIL = 'ethicalinverse@gmail.com';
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

// The congratulations email. Links are shown as clickable words, never as raw
// addresses. Email apps ignore stylesheets, so every style is written inline.
function buildEmail(name, driveLink) {
  const heading = name ? `Congratulations, ${name}!` : 'Congratulations!';
  const safeHeading = escapeHtml(heading);
  const linkStyle = 'color:#ccff00;font-weight:bold;text-decoration:underline;';

  // Until COURSE_DRIVE_LINK is set, buyers are told the link is coming
  const accessHtml = driveLink
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;"><tr>
<td bgcolor="#ccff00" style="border-radius:10px;"><a href="${escapeHtml(driveLink)}" target="_blank" style="display:inline-block;padding:16px 28px;font-size:17px;font-weight:bold;color:#000000;text-decoration:none;">Open Your Course</a></td>
</tr></table>
<p style="margin:16px 0 0;font-size:14px;line-height:1.6;color:#a8a8a8;">Your course is on Google Drive. This link is only for you, so please don't share it.</p>`
    : `<p style="margin:0;font-size:16px;line-height:1.6;color:#f0f0f0;">We are getting your course link ready. You will receive it by email within 24 hours.</p>`;
  const accessText = driveLink
    ? `Open your course (Google Drive): ${driveLink}\nIt is only for you, so please don't share it.`
    : 'We are getting your course link ready. You will receive it by email within 24 hours.';

  return {
    subject: 'Congratulations on joining Ethical Hacking Mastery!',
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>Congratulations on joining Ethical Hacking Mastery!</title>
</head>
<body style="margin:0;padding:0;background-color:#0d0d0d;">
<div style="display:none;max-height:0;overflow:hidden;">Your payment is confirmed. Welcome to the course!</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0d0d0d" style="background-color:#0d0d0d;font-family:Arial,Helvetica,sans-serif;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#1a1a1a" style="max-width:520px;background-color:#1a1a1a;border:1px solid #2a2a2a;border-radius:16px;">
<tr><td align="center" style="padding:28px 24px 0;font-size:18px;font-weight:bold;color:#ffffff;">INVERSE<span style="color:#ccff00;">MATRIX</span></td></tr>
<tr><td align="center" style="padding:28px 24px 0;">
<h1 style="margin:0;font-size:28px;line-height:1.25;color:#ffffff;">${safeHeading}</h1>
<p style="margin:16px 0 0;font-size:16px;line-height:1.6;color:#f0f0f0;">Your payment is confirmed. You now have lifetime access to <strong>Ethical Hacking Mastery</strong>. Welcome aboard!</p>
</td></tr>
<tr><td align="center" style="padding:28px 24px;">${accessHtml}</td></tr>
<tr><td align="center" style="padding:24px;border-top:1px solid #2a2a2a;">
<p style="margin:0 0 12px;font-size:16px;font-weight:bold;color:#ffffff;">Stay connected with us</p>
<p style="margin:0;font-size:16px;line-height:2;color:#f0f0f0;"><a href="${INSTAGRAM_URL}" target="_blank" style="${linkStyle}">Instagram INVERSE MATRIX</a><br><a href="${TELEGRAM_URL}" target="_blank" style="${linkStyle}">Telegram INVERSE MATRIX</a></p>
</td></tr>
<tr><td align="center" style="padding:20px 24px 28px;border-top:1px solid #2a2a2a;font-size:14px;line-height:1.6;color:#a8a8a8;">Need help? Just reply to this email.</td></tr>
</table>
</td></tr></table>
</body>
</html>`,
    // Shown only by apps that can't display the designed version
    text: `${heading}

Your payment is confirmed. You now have lifetime access to Ethical Hacking Mastery. Welcome aboard!

${accessText}

Instagram: ${INSTAGRAM_URL}
Telegram: ${TELEGRAM_URL}

Need help? Just reply to this email.

INVERSE MATRIX`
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

  const { subject, html, text } = buildEmail(name, (process.env.COURSE_DRIVE_LINK || '').trim());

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
        reply_to: SUPPORT_EMAIL, // the hello@ address can send but not receive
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
