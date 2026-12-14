const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true },
    serviceId: { type: String, required: false },
    serviceName: { type: String, default: 'Signature Salon Ritual' },
    city: { type: String, default: 'Chennai' },
    avatar: { type: String, default: '' },
    date: { type: String },
    rating: { type: Number, min: 1, max: 5, required: true, default: 5 },
    comment: { type: String },
    description: { type: String },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Hidden'],
      default: 'Pending',
    },
    featuredOnSite: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model('Review', reviewSchema);