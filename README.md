# Urbanbite Project Map

## 1) Core Entry Point
- `Server.js`: Main Express app and route mounting. Renders pages and handles core routing.
- `package.json`: Dependencies and scripts (`start`, `dev`, `build-css`).

## 2) Configuration
- `config/db.js`: Mongoose connection helper (uses `MONGO_URI`).
- `config/mongoClient.js`: Native MongoClient wrapper for MongoDB connection.

## 3) Middleware
- `middleware/auth.js`: JWT auth middleware (`authenticateJWT`) and role gating (`requireRole`).

## 4) Routes
- `routes/auth.js`: User register/login endpoints, JWT cookie creation, password reset (`/auth/forgot-password`, `/auth/reset-password`).
- `routes/products.js`: Product listing and filters, admin product CRUD (MongoDB model and stock toggle).
- `routes/orders.js`: Order creation/pickup-time/status update, frequent orders, admin pending queue, real-time notifications events.
- `routes/wallet.js`: Wallet balance, top-up/deduct, transactions, low-balance thresholds and alert endpoint.
- `routes/admin.js`: Admin analytics endpoints, user list, broadcast notifications and push via socket.io.

## 5) Models
- `models/User.js`: JSON-backed user model methods (save/find/update in `data/users.json`).
- `models/Product.js`: JSON-backed product model methods (save/find/update in `views/products.json`).
- `models/Order.js`: Mongoose order schema (not used by JSON routes currently).
- `models/Transaction.js`: Mongoose transaction schema (not used by JSON routes currently).

## 6) Data Files
- `data/users.json`: Stored users.
- `data/orders.json`: Stored orders.
- `data/wallet.json`: User wallet balances.
- `data/transactions.json`: Wallet transaction history.
- `data/broadcast.json`: Admin broadcast messages.
- `views/products.json`: Product inventory seed data.

## 7) Views (`ejs`)
- `views/dashBoard.ejs`
- `views/login.ejs`
- `views/signup.ejs`
- `views/adminDashboard.ejs`
- `views/cart.ejs`
- `views/orders.ejs`
- `views/wallet.ejs`
- `views/orderSuccess.ejs`
- `views/Header.ejs`
- `views/footer.ejs`

## 8) Public Assets
- `Public/style.css`: Tailwind input stylesheet.
- `Public/output.css`: Compiled Tailwind output.
- `Public/images/`: static images.

## 9) Utility Scripts
- `scripts/seed.js` and `seed/seed.js`: Seeding scripts for initial data.
- `TODO.md`: Developer tasks and future improvements.

## 10) Notes
- App predominantly uses file-system JSON persistence (not database) for core functions.
- Admin/auth uses JWT cookie and route middleware for role-based access.
