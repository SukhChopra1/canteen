# Canteen App Implementation Plan

## Epic 1: Authentication & Security
- [x] Registration - Already exists
- [x] Secure Login (JWT) - Already exists
- [x] Role Identification - Already exists
- [ ] Password Recovery - Add email-based password reset

## Epic 2: Student Ordering Experience
- [ ] Menu Browsing with Categories (Breakfast, Lunch, Snacks, Drinks)
- [ ] Dietary Filters (Veg/Non-Veg)
- [ ] Cart Management (add, modify quantities)
- [ ] Quick Re-order (Frequent Orders)
- [ ] Scheduled Pickup (select pickup time)

## Epic 3: Payments & Wallet
- [ ] Digital Wallet (track balance without payment gateway)
- [ ] Transaction History
- [ ] Low Balance Alert

## Epic 4: Admin Operations & Inventory
- [ ] Live Order Queue (sorted by pickup time)
- [ ] Status Toggles (Received → Preparing → Ready)
- [ ] Stock Management (Out of Stock toggle)
- [ ] Menu Editor (add/edit items, change prices)

## Epic 5: Real-time Notifications
- [ ] New Order Alert
- [ ] Order Ready Notification
- [ ] Broadcast Messages

## Epic 6: Analytics & Data Visualization
- [ ] Sales Overview (bar chart)
- [ ] Popularity Graph (pie chart)
- [ ] Peak Hour Heatmap

## Implementation Order:
1. Set up data files (orders.json, wallet.json)
2. Enhance Server.js with all routes
3. Create route files (products, orders, wallet, admin)
4. Update models
5. Enhance views (cart, order history, wallet, admin features)
6. Add analytics
7. Add notifications
