# MemorySnap — Segment Structure

## Design System
- **Theme:** B&W Editorial — Pure black/white, hairline borders, square corners (--r1–r4: 0px)
- **Font:** Plus Jakarta Sans
- **Tokens:** --bg, --s1–s4, --t1–t3, --bd/bd2/bd3, --acc, --rose, --green
- **Files:** `styles.css` (base system) + `fixes.css` (targeted overrides)

---

## Segments

| Folder | HTML | CSS | JS | Description |
|--------|------|-----|----|-------------|
| `core` | — | `core.css` | `core.js` | Shared utils, tokens, shell, nav, modal, toast |
| `home` | `home.html` | `home.css` | `home.js` | Feed, stories, people you may know |
| `snap-post` | `snap-post.html` | `snap-post.css` | `snap-post.js` | Camera, post, send to friends |
| `snap-chat` | `snap-chat.html` | `snap-chat.css` | `snap-chat.js` | Friend list, snap history, direct snap modal |
| `dm-chat` | _(inside snap-chat.html)_ | `dm-chat.css` | `dm-chat.js` | DM thread, conversations, message requests |
| `personal-memory` | `personal-memory.html` | — | `personal-memory.js` | Calendar grid, monthly mosaic |
| `friends-memory` | _(inside personal-memory.html)_ | `friends-memory.css` | `friends-memory.js` | Friend list, memory thread modal |
| `discover` | `discover.html` | `discover.css` | `discover.js` | Grid, accounts, nearby |
| `leaderboard` | `leaderboard.html` | `leaderboard.css` | `leaderboard.js` | Podium, ranked rows, scope/type tabs |
| `profile` | `profile.html` | `profile.css` | `profile.js` | Avatar, stats, snap grid, love/views |
| `search` | `search.html` | `search.css` | `search.js` | User search results |
| `notifications` | _(modal via openModal)_ | `notifications.css` | `notifications.js` | Notification list, friend request actions |
| `settings` | `settings.html` | `settings.css` | `settings.js` | Theme, identity, privacy, bio |
| `lightbox` | `lightbox.html` | `lightbox.css` | `lightbox.js` | Fullscreen snap, like/comment, comment modal |
| `auth` | `auth-modal.html` | `auth.css` | `auth.js` | Login, register, forgot password |

---

## How The Segment Workflow Works

**Single source of truth:**
- `app.js` — all JS (loaded by index.html)
- `styles.css` — base design system (never edit)
- `fixes.css` — targeted CSS overrides

**Segment files are editing workspaces:**
1. When we work on e.g. `home` → edit `segments/home/home.js` + `home.css`
2. When done → copy the fixed functions back into `app.js`
3. CSS fixes go into `fixes.css` (not the segment CSS files)

**index.html loads:**
- `styles.css` → base styles
- `fixes.css` → overrides
- `auth.js` → Auth class
- `app.js` → all JS

---

## Working Segment-by-Segment

When fixing a segment:
1. Edit only `segments/<name>/<name>.html`, `.css`, `.js`
2. CSS overrides go in `fixes.css` (never touch `styles.css`)
3. Test by restarting server: `node backend/server.js`
4. One segment at a time — tell me which to start

---

## Current Status

| Segment | Status |
|---------|--------|
| Core / Shell | ✅ Working |
| Auth | ✅ Working |
| Home | ⚠️ Needs review |
| Snap Post | ⚠️ Needs review |
| Snap Chat | ⚠️ Needs review |
| DM Chat | ⚠️ Needs review |
| Personal Memory | ⚠️ Needs review |
| Friends Memory | ⚠️ Needs review |
| Discover | ⚠️ Needs review |
| Leaderboard | ⚠️ Needs review |
| Profile | ⚠️ Needs review |
| Search | ⚠️ Needs review |
| Notifications | ⚠️ Needs review |
| Settings | ⚠️ Needs review |
| Lightbox | ⚠️ Needs review |
