const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, default: 'Seasonal Offer' },
    offerType: { type: String, default: 'Seasonal Offer' },
    discountText: { type: String, default: '15% OFF' }, // e.g., "20% OFF" or "₹999 Only"
    discountLabel: { type: String, default: '15% OFF' },
    description: { type: String, default: '' },
    bannerImage: { type: String, default: '' },
    image: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    applicableServiceIds: { type: [String], default: [] },
    discountType: { type: String, default: 'percentage' },
    discountValue: { type: Number, default: 15 },
    originalPrice: { type: Number, default: 0 },
    discountedPrice: { type: Number, default: 0 },
    startDate: { type: String, default: '' },
    expiryDate: { type: String, default: '' },
    validUntil: { type: String, default: '' },
    status: { type: String, default: 'Active' },
    isActive: { type: Boolean, default: true },
    includedServiceName: { type: String, default: '' },
    includedServiceSlug: { type: String, default: '' },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model('Offer', offerSchema);