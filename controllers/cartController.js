const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/appError');
const { effectivePrice, deliveryFor } = require('../utils/pricing');

const MAX_QTY = 99;
const POPULATE_FIELDS = 'name price discountPrice image stock';

// Raw (unpopulated) cart, created on first use
const getRawCart = (userId) =>
  Cart.findOneAndUpdate(
    { userId },
    { $setOnInsert: { products: [] } },
    { upsert: true, new: true }
  );

const populateCart = (cart) => cart.populate('products.product', POPULATE_FIELDS);

// Server computes all prices and totals
const formatCart = (cart) => {
  const items = cart.products
    .filter((i) => i.product) // skip products that were deleted
    .map((i) => {
      const p = i.product;
      const price = effectivePrice(p);
      return {
        productId: p._id,
        name: p.name,
        image: p.image,
        price,
        originalPrice: p.price,
        quantity: i.quantity,
        stock: p.stock,
        lineTotal: price * i.quantity,
      };
    });

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const deliveryCharge = deliveryFor(subtotal);

  return { items, totalItems, subtotal, deliveryCharge, total: subtotal + deliveryCharge };
};

const validQty = (value) => {
  const qty = parseInt(value, 10);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    throw new AppError(`Quantity must be between 1 and ${MAX_QTY}`);
  }
  return qty;
};

const getCart = asyncHandler(async (req, res) => {
  const cart = await getRawCart(req.user._id);
  await populateCart(cart);
  res.json(formatCart(cart));
});

const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = validQty(quantity);
  if (!mongoose.isValidObjectId(productId)) throw new AppError('Invalid product ID');

  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found', 404);
  if (product.stock <= 0) throw new AppError('This product is out of stock');

  const cart = await getRawCart(req.user._id);
  const existing = cart.products.find((i) => i.product.toString() === productId);
  const newQty = (existing ? existing.quantity : 0) + qty;

  if (newQty > product.stock) throw new AppError(`Only ${product.stock} unit(s) available`);
  if (newQty > MAX_QTY) throw new AppError(`Maximum ${MAX_QTY} units per product`);

  if (existing) existing.quantity = newQty;
  else cart.products.push({ product: product._id, quantity: qty });

  cart.updatedAt = new Date();
  await cart.save();
  await populateCart(cart);

  res.status(existing ? 200 : 201).json(formatCart(cart));
});

const updateCartItem = asyncHandler(async (req, res) => {
  const productId = req.params.id;
  if (!mongoose.isValidObjectId(productId)) throw new AppError('Invalid product ID');
  const qty = validQty(req.body.quantity);

  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found', 404);
  if (qty > product.stock) throw new AppError(`Only ${product.stock} unit(s) available`);

  const cart = await getRawCart(req.user._id);
  const item = cart.products.find((i) => i.product.toString() === productId);
  if (!item) throw new AppError('Item not found in cart', 404);

  item.quantity = qty;
  cart.updatedAt = new Date();
  await cart.save();
  await populateCart(cart);

  res.json(formatCart(cart));
});

const removeCartItem = asyncHandler(async (req, res) => {
  const productId = req.params.id;
  if (!mongoose.isValidObjectId(productId)) throw new AppError('Invalid product ID');

  const cart = await getRawCart(req.user._id);
  const before = cart.products.length;
  cart.products = cart.products.filter((i) => i.product.toString() !== productId);
  if (cart.products.length === before) throw new AppError('Item not found in cart', 404);

  cart.updatedAt = new Date();
  await cart.save();
  await populateCart(cart);

  res.json(formatCart(cart));
});

module.exports = { getCart, addToCart, updateCartItem, removeCartItem };
