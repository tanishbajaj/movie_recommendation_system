# MovieVerse - Personalized Movie Discovery Platform

[![React](https://img.shields.io/badge/React-Library-blueviolet.svg)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Runtime-success.svg)](https://nodejs.org/en/)
[![Express.js](https://img.shields.io/badge/Express.js-Framework-yellowgreen.svg)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Database-orange.svg)](https://www.mongodb.com/)
[![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF.svg)](https://vitejs.dev/)

## ✨ Elevate Your Movie Discovery Experience

MovieVerse is a modern, user-centric web application built with the MERN stack (MongoDB, Express, React, Node.js) and powered by the **OMDb API**. It is designed to provide a seamless and personalized way to explore, organize, and save your favorite movies. 

Unlike standard movie apps that expose API keys on the frontend, MovieVerse features a secure **Backend Proxy Architecture**, hiding the OMDb API key and normalizing external movie data before caching and syncing it to a local MongoDB database.

## 🚀 Key Features & Architecture Context

* **Backend Proxy to OMDb API:** The frontend never talks to OMDb directly. All requests (popular, trending, search) route through the Express backend (`/api/browse/*`), keeping your API keys strictly hidden.
* **Hybrid Database Syncing:** Browse millions of live OMDb movies, but the moment you *Like*, *Watchlist*, or *Review* a movie, it is transparently upserted into the local MongoDB instance using its unique `imdbId`. This enables powerful relational queries (e.g., finding Top Directors based on user reviews).
* **Secure User Authentication:** Robust sign-up and login system with password hashing (bcrypt) and JWT-based session management.
* **Personalized Recommendations:** Discover similar movies using an algorithm that analyzes the genres of the movies you've liked.
* **Responsive & Intuitive Interface:** A beautifully styled, glassmorphism-inspired UI built with pure CSS and React.

---

## 📂 Full Folder Structure

This project is structured as a full-stack monorepo. Here is the context of what each part does:

```text
movie-recommendation-system/
│
├── index.js                  # Main Express Server entry point (starts server, connects to DB)
├── .env                      # Backend environment variables (MongoDB URI, JWT secret, OMDb Key)
├── package.json              # Backend dependencies
│
├── models/                   # Mongoose Database Schemas
│   ├── movie.js              # Movie schema (stores synced OMDb movies, reviews, avg ratings)
│   └── user.js               # User schema (auth, watchlist, liked movies, preferences)
│
├── routes/                   # Express API Routes
│   ├── auth.js               # User auth & profile data (login, signup, get watchlist)
│   ├── browse.js             # OMDb Proxy endpoints (search, popular, trending, top-rated)
│   └── movies.js             # DB Operations (syncing OMDb movies, recommendations, adding reviews, liking)
│
├── middleware/               # Express Middleware
│   └── auth.js               # Validates JWT tokens on protected routes
│
├── services/                 # Business Logic
│   └── recommendationService.js # Algorithm to generate movie recommendations based on user likes
│
└── client/                   # React Frontend (Vite)
    ├── index.html            # Vite HTML template
    ├── package.json          # Frontend dependencies
    ├── vite.config.js        # Vite config (proxies /api to localhost:3000)
    │
    └── src/
        ├── main.jsx          # React DOM entry point
        ├── App.jsx           # App shell & React Router setup (Public/Private routes)
        ├── index.css         # Global CSS, design tokens, and UI styles
        │
        ├── api/              # API Integration
        │   ├── axios.js      # Base axios instance with JWT interceptor
        │   └── omdb.js       # Functions that call the backend proxy (`/api/browse/*`)
        │
        ├── context/          # React Context
        │   └── AuthContext.jsx # Manages global login state and JWT storage
        │
        ├── components/       # Reusable UI Components
        │   ├── Navbar.jsx    # Top navigation bar
        │   └── MovieModal.jsx# Rich modal for movie details, reviews, and syncing
        │
        └── pages/            # Main Route Pages
            ├── Dashboard.jsx # Home page (Popular, Trending, Top Rated tabs + Search)
            ├── Liked.jsx     # User's liked movies grid
            ├── Watchlist.jsx # User's saved watchlist
            ├── TopDirectors.jsx # Aggregated leaderboards calculated from local DB reviews
            ├── Recommendations.jsx # Personalized movie suggestions
            └── Login.jsx / Signup.jsx # Auth pages
```

---

## ⚙️ Getting Started & Setup

Follow these steps to get MovieVerse up and running on your local machine.

### Prerequisites

* [Node.js](https://nodejs.org/en/) (version >= 18)
* [MongoDB](https://www.mongodb.com/try/download/community) (running locally at default `mongodb://localhost:27017` or a cloud instance)
* An API Key from [OMDb API](http://www.omdbapi.com/) (Free tier is sufficient)

### Installation & Execution

1. **Clone the repository & Install Backend Dependencies:**
   ```bash
   git clone <repository-url>
   cd movie-recommendation-system
   npm install
   ```

2. **Configure Backend Environment:**
   Create a `.env` file in the root directory:
   ```env
   MONGO_URI=mongodb://localhost:27017/movieverse
   JWT_SECRET=your_super_secret_jwt_key
   PORT=3000
   OMDB_API_KEY=your_real_omdb_key_here
   ```

3. **Install Frontend Dependencies:**
   ```bash
   cd client
   npm install
   ```

4. **Run Both Servers (Concurrently):**
   Open two terminal windows.
   
   **Terminal 1 (Backend):**
   ```bash
   # From root directory
   npm run start   # OR: node index.js
   ```
   *(Runs on `http://localhost:3000`)*

   **Terminal 2 (Frontend):**
   ```bash
   # From client directory
   npm run dev
   ```
   *(Runs on `http://localhost:5173`)*

5. **Open App:** Navigate to `http://localhost:5173` in your browser.

---

## 🛠️ How Data Flows (Context for Developers)

Because we rely on a public, rate-limited API (OMDb) but need complex user interactions (Reviews, Leaderboards, Likes), we use a **lazy-sync strategy**:

1. **Browsing:** The user searches for "Batman". The React frontend (`omdb.js`) requests `/api/browse/search?q=Batman`. The Express backend securely calls the OMDb API, transforms the data into our standard format, and returns it. No database write occurs yet.
2. **Interaction:** The user clicks on a movie and decides to add it to their Watchlist or write a Review.
3. **Syncing (`/api/movies/sync`):** The React frontend immediately sends the OMDb movie payload to the backend. The backend creates an internal MongoDB `Movie` document (upserted via `imdbId`). 
4. **Action:** Now that the movie exists in our local DB with a real MongoDB `ObjectId`, the Watchlist/Like/Review is attached to this local object securely.
5. **Analytics:** Pages like *Top Directors* strictly query the internal MongoDB to calculate the average ratings from user reviews across all synced movies.
