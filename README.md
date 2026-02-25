# Canteen Management System - Project Setup Complete ✅

## Project Structure
```
canteen/
├── Server.js                 # Main server file with all routes
├── package.json             # Project dependencies
├── Public/                  # Static files
│   └── images/
└── views/
    ├── dashBoard.ejs        # Home page with menu items
    ├── login.ejs            # Login page
    ├── signup.ejs           # Signup page
    ├── Header.ejs           # Header component (reusable)
    ├── footer.ejs           # Footer component (reusable)
    
```

## Theme & Styling
- **Framework**: Tailwind CSS v2.2.19 (CDN)
- **Color Scheme**: 
  - Primary: Blue gradient (`from-blue-600 to-blue-800`)
  - Secondary: Gray (`bg-gray-50`, `bg-gray-100`)
  - Accent: Green for prices
- **Typography**: Professional and clean
- **Components**: Consistent across all pages

## Available Routes

### GET Routes
- `/` - Dashboard (Home page with menu items)
- `/login` - Login form page
- `/signup` - Signup form page

### POST Routes
- `/signup` - Handle signup form submission
- `/login` - Handle login form submission

## Features Implemented
✅ Consistent Tailwind CSS theme across all pages
✅ Responsive navigation header
✅ Professional footer
✅ Login and signup forms with proper styling
✅ Dashboard with 6 menu items (Burger, Pasta, Salad, Noodles, Coffee, Cake)
✅ Clean and organized Server.js with all routes
✅ Removed unnecessary code and CSS file references
✅ 404 error handling

## To Run the Project

1. Navigate to project directory:
   ```bash
   cd C:\Users\HP\Desktop\canteen
   ```

2. Install dependencies (if not already installed):
   ```bash
   npm install
   ```

3. Start the server:
   ```bash
   node Server.js
   ```
   Or with nodemon (for development):
   ```bash
   npm run dev
   ```

4. Open in browser:
   - Home: http://localhost:3000
   - Login: http://localhost:3000/login
   - Signup: http://localhost:3000/signup

## Form Data Handling
- Signup form captures: username, email, password
- Login form captures: email, password
- Both forms log data to console (ready for backend implementation)
- Redirects after submission: signup → login, login → home

## Next Steps (Optional)
- Add database integration (MongoDB/MySQL)
- Implement authentication (JWT)
- Add order management functionality
- Create admin dashboard
- Add payment gateway integration
