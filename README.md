# ShopEase – Full Stack E-commerce

Stack: HTML5 / CSS3 / Vanilla JS (frontend) · Node.js / Express / JWT / bcrypt (backend) · MongoDB / Mongoose (database)

## Folder structure

```
ecommerce-app/
├── backend/            Express API + MongoDB
│   ├── config/         Database connection
│   ├── models/         Mongoose schemas (User, Product, Cart, Order)
│   ├── middleware/     JWT auth, error handling, rate limiting
│   ├── utils/          Helpers (validators, pricing, constants, error class)
│   ├── controllers/    Business logic
│   ├── routes/         REST route definitions
│   ├── seed/           Sample product + demo user seed script
│   ├── server.js       App entry point
│   ├── package.json
│   └── .env.example
├── database/           (MongoDB runs here; schemas live in backend/models)
└── frontend/           Static site served by Express
    ├── index.html      Login page (first page)
    ├── pages/          register, home, product, cart, checkout, orders, order, profile
    ├── css/styles.css
    └── js/             api.js, ui.js, auth.js + one script per page
```

## Setup (step by step)

1. Install Node.js 18+ and MongoDB Community Server (or use MongoDB Atlas).
2. Start MongoDB locally (`mongod`) or copy your Atlas connection string.
3. Configure environment:
   ```bash
   cd backend
   cp .env.example .env        # Windows: copy .env.example .env
   ```
   Edit `.env`: set `MONGO_URI` and a long random `JWT_SECRET`.
4. Install dependencies:
   ```bash
   npm install
   ```
5. Seed sample data (12 products + demo user):
   ```bash
   npm run seed
   ```
6. Start the server:
   ```bash
   npm run dev      # development (auto-restart)  or:  npm start
   ```
7. Open http://localhost:3000 – you will see the Login page.
   Demo login: `demo@shopease.com` / `Demo@1234` (or register a new account).

## API endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/register | No | Register user |
| POST | /api/auth/login | No | Login, returns JWT |
| GET | /api/auth/me | Yes | Current user |
| POST | /api/auth/logout | Yes | Logout |
| GET | /api/products | Yes | List/search/filter/sort products |
| GET | /api/products/categories | Yes | Categories with counts |
| GET | /api/products/:id | Yes | Product details |
| GET | /api/cart | Yes | Get cart |
| POST | /api/cart | Yes | Add item `{productId, quantity}` |
| PUT | /api/cart/:productId | Yes | Set quantity `{quantity}` |
| DELETE | /api/cart/:productId | Yes | Remove item |
| POST | /api/orders | Yes | Place order `{shippingAddress, paymentMethod}` |
| GET | /api/orders/my-orders | Yes | Order history |
| GET | /api/orders/:id | Yes | Order details (owner only) |
| PUT | /api/orders/:id/cancel | Yes | Cancel order (restores stock) |
| GET | /api/users/profile | Yes | Profile |
| PUT | /api/users/profile | Yes | Update name, phone, address |
| PUT | /api/users/change-password | Yes | Change password |

Product list query params: `search`, `category`, `minPrice`, `maxPrice`, `sort` (`newest`, `price_asc`, `price_desc`, `rating`, `name`), `page`, `limit`.

## Notes and limitations

- Online payment is intentionally disabled (no gateway configured). Cash on Delivery works end to end. To add Razorpay/Stripe, add keys to `.env` and implement the payment step in `controllers/orderController.js`.
- "Forgot Password" shows a notice; email-based reset needs an SMTP service.
- Order status changes (Confirmed, Shipped, Delivered) are meant for an admin tool; for now update `orderStatus` in MongoDB directly.
- Tokens are stored in `localStorage` (Remember Me) or `sessionStorage`. Logout clears them. Tokens expire in 1 day, or 30 days with Remember Me.
