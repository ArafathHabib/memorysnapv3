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

## Deploy On Railway

MemorySnap can run as a single Railway service (frontend + backend together).

### 1. Push your code to GitHub

Railway deploys directly from your repository.

### 2. Create a Railway project

1. Go to Railway dashboard and create a new project.
2. Choose Deploy from GitHub repo.
3. Select this repository.

The repo includes `railway.json`, so Railway will use `npm start` automatically.

### 3. Add environment variables

Use values from `.env.railway.example` and set these in Railway Variables:

- `NODE_ENV=production`
- `JWT_SECRET=<long-random-secret>`
- `APP_URL=<your-railway-public-url>`
- `GMAIL_USER=<gmail-address>`
- `GMAIL_APP_PASSWORD=<gmail-app-password>`
- `GOOGLE_CLIENT_ID=<optional>`

### 4. Add persistent storage (important)

Without a volume, uploads and DB will reset on restarts/redeploys.

1. In Railway, add a Volume to the service.
2. Mount path: `/data`
3. Add/update variables:
	- `DATABASE_PATH=/data/memorysnap.db`
	- `UPLOAD_DIR=/data/uploads`

### 5. Redeploy and verify

After setting variables and volume:

1. Trigger a redeploy in Railway.
2. Open your app URL.
3. Check health endpoint:

```text
https://<your-domain>/api/health
```

Expected response:

```json
{"status":"ok","time":"..."}
```

### Railway Notes

- `PORT` is provided by Railway automatically (the app already supports this).
- Update `APP_URL` to your final Railway domain so password reset links are correct.
- If Gmail is not configured, OTP/reset still works in development mode with console hints.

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
