# DURO® Footwear | Premium Lifestyle & Performance Shoes

[![GitHub Pages](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0b3c74?style=for-the-badge&logo=github)](https://goniosman.github.io/DURO.com/)
[![Made for Bangladesh](https://img.shields.io/badge/Market-Bangladesh%20%F0%9F%87%A7%F0%9F%87%A9-green?style=for-the-badge)](https://goniosman.github.io/DURO.com/)
[![Currency BDT](https://img.shields.io/badge/Currency-BDT%20(%E0%A7%B3)-blue?style=for-the-badge)](https://goniosman.github.io/DURO.com/)

**DURO®** is an international-grade, performance-engineered footwear brand crafted specifically for the dynamic lifestyle of Bangladesh. Featuring ergonomic dual-density footbeds, breathable 3D Flyknit mesh, water-resistant synthetic leather, and high-grip textured treads.

---

## 🌐 Live Website

- **Production URL:** [https://goniosman.github.io/DURO.com/](https://goniosman.github.io/DURO.com/)
- **Repository:** [https://github.com/goniosman/DURO.com](https://github.com/goniosman/DURO.com)

---

## ✨ Key Features

### 🛍️ Storefront & Customer Experience
- **Bangladesh-Focused E-Commerce:** Clean English interface, standard Bangladeshi shoe sizes (`38, 40, 41, 42, 43, 44, 45`), and pricing in BDT (`৳`).
- **Interactive Shoe Quick View & Modal:** High-resolution multi-angle image gallery (view images, side, top, sole angles), interactive size picker, and detailed tech specifications.
- **Dynamic Category Filtering & Sorting:** Fast filtering across Running, Retro Sneakers, Loafers, Walking, Gym, Clogs, and Sandal categories with sorting by price, rating, and popularity.
- **Smart Cart Drawer & Instant Checkout:** Real-time subtotal calculation, delivery zone selection (`Inside Dhaka ৳80`, `Sub-Dhaka ৳120`, `Outside Dhaka ৳150`), and automated promo code discounts.
- **Cash on Delivery with Advance Delivery Verification:** Seamless 2-step checkout requiring advance delivery fee payment via **bKash** or **Nagad** with authentic Transaction ID (TrxID) validation.
- **Real-time Order Status:** Orders are automatically submitted under **`Waiting for Admin Approval`** status with order tracking codes (`DURO-XXXXXX`).

### 🛡️ Admin Control Center (Store Management)
- **Role-Based Authentication:** Protected administrative dashboard accessible via authorized credentials (`admin@duro.com` / authorized Gmail).
- **Orders Management & Approval:**
  - Real-time order monitoring with customer mobile, delivery address, ordered shoe models, sizes, advance paid TrxID, and COD balance.
  - One-click order approval (`✓ Approve`) transitioning orders from `Waiting Approval` to `Confirmed`.
  - Order status updates (`Waiting for Approval`, `Confirmed`, `Delivered`, `Cancelled`).
- **Catalog Management:** Add new shoe releases, edit existing products, update multi-angle image URLs, and manage pricing.
- **Customer Reviews Hub:** Manage and approve verified customer feedback and star ratings.

---

## 🛠️ Technology Stack

- **Frontend:** Semantic HTML5, Vanilla JavaScript (ES6+), CSS3 with modern glassmorphism and custom design tokens.
- **Icons & Typography:** FontAwesome 6 Pro icons, Google Fonts (Plus Jakarta Sans & Outfit).
- **Persistence:** LocalStorage & SessionStorage state management for cart, wishlist, authentic orders, and custom catalog.
- **Hosting & Deployment:** GitHub Pages with automated CI/CD deployment workflow.

---

## 🚀 Local Development Setup

To run this project locally on your computer:

```bash
# 1. Clone the repository
git clone https://github.com/goniosman/DURO.com.git

# 2. Navigate to project directory
cd DURO.com

# 3. Start a local HTTP server
# Using Python:
python -m http.server 5500

# Or using Node.js npx:
npx serve .
```

Open your browser and navigate to:
```
http://localhost:5500/
```

---

## 🔐 Administrative Access

- **Admin Login Email:** `admin@duro.com` (or click *"Store Manager & Admin Portal Access"* in the sign-in modal or footer)
- **Features:** Order approval, catalog edits, live inventory, and reviews management.

---

## 📄 License & Brand Rights

All footwear designs, digital branding assets, and trademarks belong to **DURO® Footwear Bangladesh**. Designed for modern comfort and endurance.
