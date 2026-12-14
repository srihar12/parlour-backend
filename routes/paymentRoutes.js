const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');

// Helper to initialize Razorpay safely using Test or Live keys from environment variables
const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error('Razorpay API keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are missing in environment variables.');
  }

  return new Razorpay({ key_id, key_secret });
};

// 1. Create a Razorpay Order for the advance deposit
router.post('/create-order', async (req, res) => {
  try {
    const amountInRupees = Number(req.body.amount);
    if (!amountInRupees || amountInRupees <= 0) {
      return res.status(400).json({ message: 'Valid advance amount is required.' });
    }

    const razorpay = getRazorpayInstance();

    const order = await razorpay.orders.create({
      amount: Math.round(amountInRupees * 100), // Convert INR to paise
      currency: 'INR',
      receipt: `parlour_rcpt_${Date.now()}`,
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      mode: process.env.RAZORPAY_KEY_ID.startsWith('rzp_live_') ? 'live' : 'test',
    });
  } catch (err) {
    console.error('Razorpay create-order error:', err);
    res.status(500).json({ message: err.message || 'Could not create payment order.' });
  }
});

// 2. Verify Payment Signature after Checkout completes
router.post('/verify', (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ verified: false, message: 'Missing payment verification details.' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ verified: false, message: 'Invalid payment signature.' });
    }

    res.json({
      verified: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
    });
  } catch (err) {
    console.error('Razorpay verify error:', err);
    res.status(500).json({ verified: false, message: err.message });
  }
});

module.exports = router;