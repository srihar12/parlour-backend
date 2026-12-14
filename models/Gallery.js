const mongoose = require('mongoose');

const gallerySchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['Salon', 'BeforeAfter'], default: 'Salon' },
  imageUrl: { type: String, required: true },       // Main image (or "After" image)
  beforeImageUrl: { type: String },                 // Used if type === 'BeforeAfter'
  category: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Gallery', gallerySchema);