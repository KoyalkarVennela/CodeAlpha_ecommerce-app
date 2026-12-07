require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const User = require('../models/User');

const img = (text) => `https://placehold.co/600x600/png?text=${encodeURIComponent(text)}`;

const products = [
  { name: 'Wireless Noise-Cancelling Headphones', description: 'Over-ear Bluetooth headphones with active noise cancellation and 30-hour battery life.', category: 'Electronics', price: 4999, discountPrice: 3499, image: img('Headphones'), stock: 25, rating: 4.6 },
  { name: 'Smart Fitness Watch', description: 'Heart-rate and SpO2 tracking, GPS, and water resistance up to 50 meters.', category: 'Electronics', price: 3299, discountPrice: 2599, image: img('Smart Watch'), stock: 18, rating: 4.3 },
  { name: 'Portable Bluetooth Speaker', description: 'Compact waterproof speaker with deep bass and 12-hour playtime.', category: 'Electronics', price: 1899, discountPrice: null, image: img('Speaker'), stock: 40, rating: 4.4 },
  { name: 'Classic Cotton Oxford Shirt', description: 'Breathable 100% cotton shirt with a tailored slim fit for everyday wear.', category: 'Fashion', price: 1499, discountPrice: 999, image: img('Oxford Shirt'), stock: 60, rating: 4.2 },
  { name: 'Slim Fit Denim Jeans', description: 'Stretch denim jeans with a comfortable mid-rise and durable finish.', category: 'Fashion', price: 2199, discountPrice: 1799, image: img('Denim Jeans'), stock: 35, rating: 4.1 },
  { name: 'Leather Crossbody Bag', description: 'Genuine leather bag with adjustable strap and multiple compartments.', category: 'Accessories', price: 2499, discountPrice: 1999, image: img('Crossbody Bag'), stock: 12, rating: 4.5 },
  { name: 'Polarized Sunglasses', description: 'UV400 polarized lenses with a lightweight metal frame.', category: 'Accessories', price: 1299, discountPrice: null, image: img('Sunglasses'), stock: 50, rating: 4.0 },
  { name: 'Ceramic Table Lamp', description: 'Minimalist ceramic base lamp with a linen shade and warm LED bulb included.', category: 'Home & Living', price: 2799, discountPrice: 2199, image: img('Table Lamp'), stock: 15, rating: 4.7 },
  { name: 'Aroma Diffuser', description: 'Ultrasonic essential oil diffuser with ambient light and auto shut-off.', category: 'Home & Living', price: 1599, discountPrice: 1199, image: img('Diffuser'), stock: 30, rating: 4.3 },
  { name: 'Hydrating Face Serum', description: 'Lightweight serum with hyaluronic acid for all-day hydration.', category: 'Beauty', price: 899, discountPrice: 649, image: img('Face Serum'), stock: 80, rating: 4.4 },
  { name: 'Matte Lipstick Set', description: 'Set of three long-wear matte lipsticks in everyday shades.', category: 'Beauty', price: 1199, discountPrice: 899, image: img('Lipstick Set'), stock: 45, rating: 4.2 },
  { name: 'Yoga Mat with Carry Strap', description: 'Non-slip 6mm TPE yoga mat with alignment lines and carry strap.', category: 'Sports', price: 1399, discountPrice: 999, image: img('Yoga Mat'), stock: 55, rating: 4.6 },
];

const run = async () => {
  await connectDB();

  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`Seeded ${products.length} products`);

  const demo = await User.findOne({ email: 'demo@shopease.com' });
  if (!demo) {
    await User.create({
      fullName: 'Demo User',
      email: 'demo@shopease.com',
      phone: '9876543210',
      password: await bcrypt.hash('Demo@1234', 12),
      address: { street: '12 Park Street', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001' },
    });
    console.log('Created demo user: demo@shopease.com / Demo@1234');
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
