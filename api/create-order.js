// POST /api/create-order  { name, email }
// Creates the Razorpay order on the server, so the price can't be changed in the
// browser. Razorpay only auto-captures payments that belong to an order, and the
// order is what lets /api/send-email verify the payment afterwards.

const { createRateLimiter, readJson, reply } = require('./_utils');

const PRICE_PAISE = 4900; // ₹49
const isRateLimited = createRateLimiter(10);

module.exports = async function createOrder(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'Method not allowed.' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    // The checkout falls back to opening Razorpay without an order when it sees this code
    return reply(res, 503, {
      error: 'Payments are not set up on the server yet.',
      code: 'PAYMENTS_NOT_CONFIGURED'
    });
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

  try {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: PRICE_PAISE,
        currency: 'INR',
        receipt: `course_${Date.now()}`,
        notes: {
          course: 'Ethical Hacking Mastery',
          name: String(body.name || '').slice(0, 100),
          email: String(body.email || '').slice(0, 254)
        }
      })
    });

    const order = await response.json().catch(() => ({}));
    if (!response.ok || !order.id) {
      console.error('Razorpay order error:', response.status, order);
      return reply(res, 502, { error: 'Could not start the payment. Please try again.' });
    }
    return reply(res, 200, {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId
    });
  } catch (err) {
    console.error('Razorpay request failed:', err);
    return reply(res, 502, { error: 'Could not start the payment. Please try again.' });
  }
};
