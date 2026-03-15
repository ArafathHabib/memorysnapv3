# MemorySnap 📸

A daily photo memory social app. Snap once a day, share with friends, build streaks, and relive your memories.

## Features

- 📸 **Daily Snap** — post one photo per day to your profile
- 👥 **Friends** — send/accept friend requests, see friends' daily snaps
- 💬 **Messages** — direct messaging with friends
- 🔥 **Streaks** — build daily snap streaks with friends
- 📅 **Memories** — calendar view of your past snaps
- 🏆 **Leaderboard** — compete on streaks, snaps, and likes
- 🔔 **Notifications** — real-time push notifications
- 🛡️ **Content Moderation** — automatic NSFW/adult content detection on all uploads
- 🔐 **OTP Auth** — secure email OTP verification on login and registration
- 🌐 **Google OAuth** — sign in with Google

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | Vanilla JS, HTML5, CSS3, PWA |
| Backend | Node.js, Express |
| Database | SQLite (via sql.js) |
| Auth | JWT + bcrypt + Email OTP |
| File Upload | Multer |
| Content Moderation | NSFWJS + TensorFlow.js + Jimp |
| Email | Nodemailer (Gmail) |

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/ArafathHabib/MemorySnap.git
cd MemorySnap
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

Create a `.env` file in the root:

```env
PORT=3000
JWT_SECRET=your_secret_key_here
NODE_ENV=development
APP_URL=http://localhost:3000

# Gmail (for OTP emails and password reset)
GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=your_app_password

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_google_client_id
```

> **Gmail App Password:** Go to Google Account → Security → 2-Step Verification → App passwords

### 4. Run

```bash
npm start
```

Open **http://localhost:3000**

### Development (auto-reload)

```bash
npm run dev
```

## Content Moderation

All image uploads (snaps + profile pictures) are automatically scanned for adult/explicit content using **NSFWJS** running locally — no API keys, no rate limits, 100% free.

Blocked categories: `Porn` (>40%), `Hentai` (>40%), `Sexy` (>75%)

## Project Structure

```
MemorySnap/
├── backend/
│   ├── db.js              # SQLite database layer
│   ├── email.js           # Email sending (OTP + reset)
│   ├── moderation.js      # NSFW content detection
│   ├── server.js          # Express server entry point
│   ├── middleware/
│   │   └── auth.js        # JWT middleware
│   └── routes/
│       ├── auth.js        # Register, login, OTP, Google OAuth
│       ├── snaps.js       # Snap CRUD, likes, comments
│       ├── users.js       # Profiles, friends, search
│       ├── messages.js    # Direct messaging
│       └── buddies.js     # Snap buddies / streaks
├── frontend/
│   ├── index.html         # Main SPA
│   ├── app.js             # App logic
│   ├── auth.js            # Auth flow (OTP, Google)
│   └── styles.css         # All styles
├── uploads/               # User uploaded images (gitignored)
├── database/              # SQLite DB file (gitignored)
└── package.json
```

## License

MIT
