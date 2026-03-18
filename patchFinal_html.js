const fs = require('fs');

// ── READ FILES ──
let html = fs.readFileSync('frontend/index.html', 'utf8');
let js   = fs.readFileSync('frontend/app.js',     'utf8');

// ═══════════════════════════════════════════
// HTML CHANGES
// ═══════════════════════════════════════════

// #5 – Remove "Messages" page title
html = html.replace(
  `<div id="msg-tab-header">
     <div class="page-head">
      <h1 class="page-title">Messages</h1>
      <button class="msg-request-btn" id="msg-request-btn" onclick="openMessageRequests()" style="display:none">Requests <span id="msg-request-count" class="req-badge">0</span></button>
     </div>`,
  `<div id="msg-tab-header">
     <div class="page-head" style="margin-bottom:.5rem">
      <button class="msg-request-btn" id="msg-request-btn" onclick="openMessageRequests()" style="display:none">Requests <span id="msg-request-count" class="req-badge">0</span></button>
     </div>`
);
console.log('#5a done (remove Messages title)');

// #5 – Remove "Memories" page title (keep the section, remove h1)
html = html.replace(
  `<section id="tab-memories" class="tab">
    <div class="page-head">
     <h1 class="page-title">Memories</h1>
    </div>`,
  `<section id="tab-memories" class="tab">`
);
console.log('#5b done (remove Memories title)');

// #2 – Fix duplicate id="profile-love-count" in stats → rename to stat-loves
html = html.replace(
  `<div class="pstat"><span class="pstat-n" id="profile-love-count" style="color:var(--rose)">0</span><span class="pstat-l">LOVES ❤️</span></div>`,
  `<div class="pstat"><span class="pstat-n" id="stat-loves" style="color:var(--rose)">0</span><span class="pstat-l">LOVES ❤️</span></div>`
);
console.log('#2 done (fix duplicate id)');

// #6 – Lightbox: move top bar INSIDE img wrap + restructure for overlay
// Find and replace the lightbox section
const oldLbox = `<!-- LIGHTBOX -->
<!-- POINT 17: feed-card-user moved to top of image with glassmorphism, no border-radius on post -->
<div id="lightbox" class="overlay lbox-overlay" onclick="if(event.target===this)closeLightbox()">
 <div class="lbox-card" onclick="event.stopPropagation()">
  <!-- TOP BAR with glassmorphism over the image -->
  <div class="lbox-top-bar">
   <div class="lbox-user-row" onclick="openSnapProfile()" style="cursor:pointer">
    <div class="lb-user-info">
     <div class="lb-uname" id="lb-name"></div>
     <div class="lb-date" id="lb-date"></div>
    </div>
   </div>
   <button class="lbox-close" onclick="closeLightbox()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
  </div>
  <div class="lbox-img-wrap" id="lightbox-img"></div>
  <!-- BOTTOM PANEL -->
  <div class="lbox-bottom">
   <p class="lb-caption" id="lb-caption"></p>
   <div id="lb-add-profile-row" style="display:none;margin-bottom:8px">
    <button class="btn-ghost-sm" onclick="addSnapToProfile()" id="lb-add-profile-btn" style="font-size:12px;padding:6px 14px">＋ Add to Profile</button>
   </div>
   <div class="lbox-acts">
    <button class="lbox-act-btn lbox-love-btn" id="lb-like-btn" data-snap="" onclick="toggleLbLike(this)">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" id="lb-like-icon" style="color:rgba(255,255,255,0.6)"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
     <span id="lb-like-count">0</span>
    </button>
    <button class="lbox-act-btn" id="lbox-comment-btn" onclick="openCommentModal(document.getElementById('lb-like-btn').dataset.snap)">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
     Comment
    </button>
    <button class="lbox-act-btn" onclick="downloadSnapImage()">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
     Save
    </button>
   </div>
  </div>
 </div>
</div>`;

const newLbox = `<!-- LIGHTBOX -->
<div id="lightbox" class="overlay lbox-overlay" onclick="if(event.target===this)closeLightbox()">
 <div class="lbox-card" onclick="event.stopPropagation()">
  <!-- Image fills the card; top bar is overlaid inside -->
  <div class="lbox-img-wrap" id="lightbox-img" style="position:relative">
   <!-- TOP fade overlay with user info + close -->
   <div class="lbox-top-bar">
    <div class="lbox-user-row" onclick="openSnapProfile()" style="cursor:pointer">
     <div class="lb-user-info">
      <div class="lb-uname" id="lb-name"></div>
      <div class="lb-date" id="lb-date"></div>
     </div>
    </div>
    <button class="lbox-close" onclick="closeLightbox()">
     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
   </div>
   <!-- Caption sits mid/low on image -->
   <p class="lb-caption" id="lb-caption"></p>
  </div>
  <!-- BOTTOM PANEL – below image, no fade -->
  <div class="lbox-bottom">
   <div id="lb-add-profile-row" style="display:none;padding:4px 0">
    <button class="btn-ghost-sm" onclick="addSnapToProfile()" id="lb-add-profile-btn" style="font-size:12px">＋ Add to Profile</button>
   </div>
   <div class="lbox-acts">
    <button class="lbox-act-btn lbox-love-btn" id="lb-like-btn" data-snap="" onclick="toggleLbLike(this)">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" id="lb-like-icon" style="color:rgba(255,255,255,0.5)"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
     <span id="lb-like-count">0</span>
    </button>
    <button class="lbox-act-btn" id="lbox-comment-btn" onclick="openCommentModal(document.getElementById('lb-like-btn').dataset.snap)">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
     Comment
    </button>
    <button class="lbox-act-btn" onclick="downloadSnapImage()">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
     Save
    </button>
   </div>
  </div>
 </div>
</div>`;

if (html.includes('<!-- LIGHTBOX -->')) {
  html = html.replace(oldLbox, newLbox);
  console.log('#6 done (lightbox top fade)');
} else { console.log('WARN: lightbox not found'); }

// #9 – Orbit: hide search wrap by default, make center icon toggle it
html = html.replace(
  `<div class="orbit-center" onclick="switchTab('search')">
       <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      </div>`,
  `<div class="orbit-center" onclick="toggleOrbitSearch(this)">
       <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      </div>`
);
// Hide orbit search wrap by default
html = html.replace(
  `<div class="orbit-search-wrap">`,
  `<div class="orbit-search-wrap" id="orbit-search-wrap" style="display:none">`
);
console.log('#9 done (orbit search toggle)');

// #4 – Snap chat rows: use camera icon
html = html.replace(
  `<button class="sc-tab active" id="sc-tab-snap" onclick="switchSnapChatTab('snap')">
       <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
       Snaps
      </button>`,
  `<button class="sc-tab active" id="sc-tab-snap" onclick="switchSnapChatTab('snap')">
       <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
       Snap Chat
      </button>`
);
console.log('#4 done (snap chat tab label)');

fs.writeFileSync('frontend/index.html', html, 'utf8');
console.log('index.html saved');
