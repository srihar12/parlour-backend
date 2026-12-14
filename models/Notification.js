const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    type: { type: String, default: 'new_booking' },
    title: { type: String, default: 'New Studio Alert' },
    message: { type: String, required: true },
    targetSection: { type: String, default: 'appointments' },
    read: { type: Boolean, default: false },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model('Notification', notificationSchema);