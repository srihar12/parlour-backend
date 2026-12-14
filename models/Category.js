const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    bannerImage: { type: String, default: '' },
    startingPrice: { type: Number, default: 999 },
    sortOrder: { type: Number, default: 1 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.model('Category', categorySchema);