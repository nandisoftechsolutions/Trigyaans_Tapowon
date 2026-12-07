import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    preferredTime: { type: String, default: '' },
    message: { type: String, default: '', maxlength: 1000 },
    callType: { type: String, default: '45-minute discovery call' },
    consent: { type: Boolean, default: false },

    /* 🆕 Clarity Quiz — 3 questions from the booking flow */
    quizAnswers: {
      stuckArea: {
        type: String,
        default: '',
        maxlength: 200,
      },
      patternDuration: {
        type: String,
        default: '',
        maxlength: 100,
      },
      investmentRange: {
        type: String,
        default: '',
        maxlength: 100,
      },
    },

    /* Payment fields */
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    razorpayOrderId: { type: String, default: '', index: true },
    razorpayPaymentId: { type: String, default: '' },
    amountPaid: { type: Number, default: 0 },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Booking', bookingSchema);