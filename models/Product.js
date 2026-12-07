const mongoose = require('mongoose');
const { CATEGORIES } = require('../utils/constants');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 150 },
    description: { type: String, required: [true, 'Description is required'], maxlength: 2000 },
    category: { type: String, required: true, enum: { values: CATEGORIES, message: 'Invalid category' } },
    price: { type: Number, required: true, min: [0, 'Price cannot be negative'] },
    discountPrice: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: function (v) {
          return v == null || v < this.price;
        },
        message: 'Discount price must be less than the price',
      },
    },
    image: { type: String, required: true },
    stock: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

productSchema.index({ category: 1, price: 1 });

module.exports = mongoose.model('Product', productSchema);
