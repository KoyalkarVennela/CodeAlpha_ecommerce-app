const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/appError');
const { CATEGORIES } = require('../utils/constants');
const { escapeRegex, toInt } = require('../utils/validators');

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1 },
  name: { name: 1 },
};

const getProducts = asyncHandler(async (req, res) => {
  const { search, category, minPrice, maxPrice, sort = 'newest', page = 1, limit = 12 } = req.query;
  const filter = {};

  if (search) {
    const rx = new RegExp(escapeRegex(String(search).slice(0, 100)), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { category: rx }];
  }

  if (category) {
    if (!CATEGORIES.includes(category)) throw new AppError('Invalid category');
    filter.category = category;
  }

  const priceFilter = {};
  if (minPrice !== undefined && minPrice !== '') {
    const v = Number(minPrice);
    if (!(v >= 0)) throw new AppError('minPrice must be a positive number');
    priceFilter.$gte = v;
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    const v = Number(maxPrice);
    if (!(v >= 0)) throw new AppError('maxPrice must be a positive number');
    priceFilter.$lte = v;
  }
  if (Object.keys(priceFilter).length) filter.price = priceFilter;

  const pageNum = Math.max(1, toInt(page, 1));
  const perPage = Math.min(50, Math.max(1, toInt(limit, 12)));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(SORT_OPTIONS[sort] || SORT_OPTIONS.newest)
      .skip((pageNum - 1) * perPage)
      .limit(perPage)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({ products, total, page: pageNum, pages: Math.ceil(total / perPage) });
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) throw new AppError('Product not found', 404);
  res.json(product);
});

const getCategories = asyncHandler(async (req, res) => {
  const counts = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const categories = CATEGORIES.map((name) => ({
    name,
    count: (counts.find((c) => c._id === name) || { count: 0 }).count,
  }));
  res.json({ categories });
});

module.exports = { getProducts, getProductById, getCategories };
