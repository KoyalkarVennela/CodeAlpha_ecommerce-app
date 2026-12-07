const express = require('express');
const { getProducts, getProductById, getCategories } = require('../controllers/productController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // shopping features require login
router.get('/categories', getCategories); // must be before /:id
router.get('/', getProducts);
router.get('/:id', getProductById);

module.exports = router;
