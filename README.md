# 🏨 NeighbourNest - Hotel & Vacation Stay Booking Website

NeighbourNest is a modern full-stack vacation stay & hotel booking platform that allows users to explore, review, add, and book properties with ease.

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase (Auth & Firestore)** with graceful offline/local-storage fallbacks.

---

## 🚀 Features

- 🏠 **User Authentication** (Firebase Auth: Email/Password & Google, plus instant Demo Account)
- 🔍 **Interactive Search & Category Filters** (Beach, Mountain, City, Waterfront, Heritage, Camping, etc.)
- 📍 **Dual Interactive Maps** (Interactive Leaflet / OpenStreetMap by default, with optional Mapbox GL integration)
- ➕ **Self-Service Listing Management** (`/listings/new` to create properties with instant image preview, custom pricing, and coordinates)
- 📝 **Leave Reviews & Ratings** (5-star ratings with real-time feedback)
- 💰 **Taxes & Pricing Toggle** (Real-time 18% GST calculation switch)
- 📱 **Modern Glassmorphic UI** (Tailwind CSS, fully responsive on mobile, tablet & desktop)
- ⚡ **Zero Setup Local Fallback** (Works out of the box with sample places even before Firebase credentials are added)

---

## 💻 Tech Stack

- **Framework**: Next.js 16 (App Router with Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4 & Lucide React icons
- **Database & Auth**: Firebase Auth, Cloud Firestore & Cloud Storage
- **Mapping**: Leaflet / OpenStreetMap & Mapbox GL

---

## 🛠️ Quickstart

1. Clone or open the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. (Optional) Configure Firebase in `.env.local`:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.
