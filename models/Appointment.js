const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    bookingId: { type: String },
    customerName: { type: String, required: true },
    phone: { type: String, required: true },
    customerPhone: { type: String },
    email: { type: String },
    customerEmail: { type: String },
    serviceId: { type: String, required: false },
    serviceName: { type: String, required: true },
    date: { type: String, required: true }, // Format: "YYYY-MM-DD"
    timeSlot: { type: String, required: true }, // e.g., "10:00 AM - 11:00 AM"
    previousDate: { type: String },
    previousTimeSlot: { type: String },
    rescheduledByAdmin: { type: Boolean, default: false },
    rescheduledAt: { type: Date },
    totalAmount: { type: Number, required: true, default: 0 },
    advancePaid: { type: Number, default: 0 },
    paymentId: { type: String }, // Razorpay payment ID
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Advance Paid', 'Fully Paid', 'Paid', 'Refunded'],
      default: 'Pending',
    },
    status: {
      type: String,
      enum: ['Confirmed', 'Rescheduled', 'Completed', 'Cancelled'],
      default: 'Confirmed',
    },
    bookingStatus: {
      type: String,
      default: 'Confirmed',
    },
    notes: { type: String },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model('Appointment', appointmentSchema);