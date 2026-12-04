import express from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import Booking from '../models/Booking.js';

const router = express.Router();

/* =========================================================
   INIT RAZORPAY
   ========================================================= */
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/* =========================================================
   CREATE ORDER
   POST /api/razorpay/create-order
   ========================================================= */
router.post('/create-order', async (req, res, next) => {
  try {
    const { amount, currency = 'INR', receipt, notes = {} } = req.body;

    if (!amount || !Number.isInteger(amount) || amount < 100) {
      return res.status(400).json({
        message: 'Invalid amount. Must be an integer >= 100 paise.',
      });
    }

    const ALLOWED_AMOUNTS = [19900]; // ₹199
    if (!ALLOWED_AMOUNTS.includes(amount)) {
      return res.status(400).json({
        message: 'Amount not permitted for this service.',
      });
    }

    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
      notes: {
        ...notes,
        source: 'trigyaans-tapowon-web',
      },
    });

    res.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error('[Razorpay create-order]', err);
    next(err);
  }
});

/* =========================================================
   VERIFY PAYMENT
   POST /api/razorpay/verify
   ========================================================= */
router.post('/verify', async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      customer = {},
      bookingId,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing payment verification fields.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const isValid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(razorpay_signature, 'hex')
    );

    if (!isValid) {
      console.warn('[Razorpay verify] Invalid signature', {
        razorpay_order_id,
        razorpay_payment_id,
      });
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed (invalid signature).',
      });
    }

    let paymentDetails = null;
    try {
      paymentDetails = await razorpay.payments.fetch(razorpay_payment_id);
    } catch (fetchErr) {
      console.warn(
        '[Razorpay verify] Could not fetch payment:',
        fetchErr.message
      );
    }

    if (paymentDetails) {
      if (paymentDetails.order_id !== razorpay_order_id) {
        return res
          .status(400)
          .json({ success: false, message: 'Order ID mismatch.' });
      }
      if (
        paymentDetails.status !== 'captured' &&
        paymentDetails.status !== 'authorized'
      ) {
        return res.status(400).json({
          success: false,
          message: `Payment not completed. Status: ${paymentDetails.status}`,
        });
      }
    }

    if (bookingId) {
      try {
        await Booking.findByIdAndUpdate(bookingId, {
          $set: {
            paymentStatus: 'paid',
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
            amountPaid: paymentDetails?.amount ?? 19900,
            paidAt: new Date(),
          },
        });
      } catch (dbErr) {
        console.error('[Razorpay verify] Booking update failed:', dbErr);
      }
    }

    res.json({
      success: true,
      message: 'Payment verified successfully.',
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
    });
  } catch (err) {
    console.error('[Razorpay verify]', err);
    next(err);
  }
});

/* =========================================================
   WEBHOOK (optional but recommended for production)
   ========================================================= */
router.post('/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(500).json({ message: 'Webhook secret not configured' });
    }

    const receivedSignature = req.headers['x-razorpay-signature'];
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.body)
      .digest('hex');

    if (receivedSignature !== expectedSignature) {
      console.warn('[Razorpay webhook] Invalid signature');
      return res.status(400).json({ message: 'Invalid signature' });
    }

    const event = JSON.parse(req.body.toString());
    console.log('[Razorpay webhook] Event:', event.event);

    if (event.event === 'payment.captured') {
      const payment = event.payload.payment.entity;
      try {
        await Booking.findOneAndUpdate(
          { razorpayOrderId: payment.order_id },
          {
            $set: {
              paymentStatus: 'paid',
              razorpayPaymentId: payment.id,
              amountPaid: payment.amount,
              paidAt: new Date(),
            },
          }
        );
      } catch (e) {
        console.error('[webhook payment.captured] DB failed:', e);
      }
    } else if (event.event === 'payment.failed') {
      const payment = event.payload.payment.entity;
      try {
        await Booking.findOneAndUpdate(
          { razorpayOrderId: payment.order_id },
          { $set: { paymentStatus: 'failed' } }
        );
      } catch (e) {
        console.error('[webhook payment.failed] DB failed:', e);
      }
    }

    res.json({ status: 'ok' });
  } catch (err) {
    console.error('[Razorpay webhook]', err);
    res.status(500).json({ message: 'Webhook processing failed' });
  }
});

export default router;