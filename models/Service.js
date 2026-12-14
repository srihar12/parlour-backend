const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Hair Care', 'Skin Care', 'Body Care', 'Bridal & Makeup', 'Special Treatments'],
    required: true 
  },
  price: { type: Number, required: true },
  duration: { type: String, required: true }, // e.g., "60 mins"
  description: { type: String, required: true },
  benefits: [{ type: String }], // Array of bullet-point benefits
  image: { type: String, required: true }, // Image URL
  rating: { type: Number, default: 5 }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);