const crypto = require('crypto');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/appError');
const { effectivePrice, deliveryFor } = require('../utils/pricing');
const { isValidPhone, isValidPostal } = require('../utils/validators');
const { PAYMENT_METHODS, CANCELLABLE_STATUSES } = require('../utils/constants');

const ADDRESS_FIELDS = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode'];
const LABELS = {
  fullName: 'Customer name',
  phone: 'Contact number',
  street: 'Delivery address',
  city: 'City',
  state: 'State',
  postalCode: 'Postal code',
};

const generateOrderId = () =>
  `ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

const validateAddress = (input = {}) => {
  const address = {};
  for (const field of ADDRESS_FIELDS) {
    const value = String(input[field] ?? '').trim();
    if (!value) throw new AppError(`${LABELS[field]} is required`);
    address[field] = value;
  }
  if (!isValidPhone(address.phone)) throw new AppError('Please enter a valid contact number');
  if (!isValidPostal(address.postalCode)) throw new AppError('Please enter a valid postal code');
  return address;
};

const createOrder = asyncHandler(async (req, res) => {
  const shippingAddress = validateAddress(req.body.shippingAddress);
  const paymentMethod = req.body.paymentMethod || 'COD';

  if (!PAYMENT_METHODS.includes(paymentMethod)) throw new AppError('Invalid payment method');
  if (paymentMethod === 'ONLINE') {
    throw new AppError('Online payment is not configured yet. Please choose Cash on Delivery.');
  }

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart || cart.products.length === 0) throw new AppError('Your cart is empty');

  // Stock is reserved atomically per product; reserved units are returned if anything fails
  const reserved = [];
  try {
    const orderItems = [];

    for (const item of cart.products) {
      const qty = item.quantity;
      const product = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );

      if (!product) {
        const existing = await Product.findById(item.product);
        throw new AppError(
          existing
            ? `Insufficient stock for "${existing.name}". Only ${existing.stock} left.`
            : 'A product in your cart is no longer available'
        );
      }

      reserved.push({ id: product._id, qty });
      const price = effectivePrice(product); // price from the database, never from the client
      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price,
        quantity: qty,
        lineTotal: price * qty,
      });
    }

    const subtotal = orderItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const deliveryCharge = deliveryFor(subtotal);

    const order = await Order.create({
      orderId: generateOrderId(),
      userId: req.user._id,
      products: orderItems,
      shippingAddress,
      subtotal,
      deliveryCharge,
      totalAmount: subtotal + deliveryCharge,
      paymentMethod,
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
    });

    cart.products = [];
    cart.updatedAt = new Date();
    await cart.save();

    res.status(201).json({ message: 'Order placed successfully', order });
  } catch (err) {
    await Promise.all(
      reserved.map((r) => Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } }))
    );
    throw err;
  }
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ orders });
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, userId: req.user._id }).lean();
  if (!order) throw new AppError('Order not found', 404); // 404 also hides other users' orders
  res.json(order);
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, orderStatus: { $in: CANCELLABLE_STATUSES } },
    { $set: { orderStatus: 'Cancelled' } },
    { new: true }
  );

  if (!order) {
    const exists = await Order.exists({ _id: req.params.id, userId: req.user._id });
    if (!exists) throw new AppError('Order not found', 404);
    throw new AppError('This order can no longer be cancelled');
  }

  await Promise.all(
    order.products.map((p) => Product.updateOne({ _id: p.product }, { $inc: { stock: p.quantity } }))
  );

  res.json({ message: 'Order cancelled and stock restored', order });
});

module.exports = { createOrder, getMyOrders, getOrderById, cancelOrder };
