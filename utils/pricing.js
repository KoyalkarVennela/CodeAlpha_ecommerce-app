// Server-side price rules. The frontend never decides prices.
const FREE_DELIVERY_THRESHOLD = 999;
const DELIVERY_CHARGE = 49;

const effectivePrice = (product) =>
  product.discountPrice != null && product.discountPrice < product.price
    ? product.discountPrice
    : product.price;

const deliveryFor = (subtotal) =>
  subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;

module.exports = { effectivePrice, deliveryFor, FREE_DELIVERY_THRESHOLD, DELIVERY_CHARGE };
