const mongoose = require('mongoose');

const siteSettingsSchema = new mongoose.Schema(
  {
    // Website Content
    bannerTitle: { type: String, default: 'Welcome to Our Beauty Parlour' },
    bannerSubtitle: { type: String, default: 'Luxury hair, skin & bridal care' },
    bannerImage: { type: String, default: '' },
    aboutText: { type: String, default: '' },
    phone: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    // Time Slot & Booking Rules
    workingHours: { type: String, default: '09:00 AM - 08:00 PM' },
    timeSlots: {
      type: [String],
      default: [
        '09:00 AM - 10:30 AM',
        '10:30 AM - 12:00 PM',
        '12:00 PM - 01:30 PM',
        '02:30 PM - 04:00 PM',
        '04:00 PM - 05:30 PM',
        '05:30 PM - 07:00 PM',
      ],
    },
    maxCustomersPerSlot: { type: Number, default: 3 },
    advancePercentage: { type: Number, default: 20 }, // e.g., 20% advance payment
    // Admin Owner Credentials
    adminAccount: {
      name: { type: String, default: '' },
      email: { type: String, default: '' },
      passwordHash: { type: String, default: '' },
      createdAt: { type: Date },
      updatedAt: { type: Date },
    },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);