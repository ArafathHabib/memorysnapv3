const fs = require('fs');
let js  = fs.readFileSync('frontend/app.js',     'utf8');
let html = fs.readFileSync('frontend/index.html', 'utf8');
let css  = fs.readFileSync('frontend/styles.css', 'utf8');

// ══════════════════════════════════════
// FIX 1: Add openSnapChatFull
// ══════════════════════════════════════
if (!js.includes('function openSnapChatFull')) {
  const snapChatFn = `
// ── OPEN SNAP CHAT FULL (no calendar — direct history) ──
async function openSnapChatFull(friendId, friendName){
  memoryThreadFriendId=friendId; memoryThreadFriendName=friendName;
  document.getElementById('mth-title').textContent=friendName+"'s Snaps";
  const modal=document.getElementById('memory-thread-modal');
  modal.classList.add('open'); document.body.style.overflow='hidden';
  // Hide calendar, show only the day-snaps panel
  const calGrid=document.getElementById('mth-cal-grid');
  const calHead=document.querySelector('.mth-cal-header');
  const mthNav=document.querySelector('.mth-month-nav');
  if(calGrid) calGrid.style.display='none';
  if(calHead) calHead.style.display='none';
  if(mthNav)  mthNav.style.display='none';
  const dayPanel=document.getElementById('mth-day-snaps');
  const listEl=document.getElementById('mth-day-snaps-list');
  if(dayPanel){ dayPanel.style.display='flex'; dayPanel.classList.add('mth-fullscreen'); }
  if(listEl) listEl.innerHTML='<div class="loading"></div>';
  const dayLbl=document.getElementById('mth-day-label');
  if(dayLbl) dayLbl.textContent='Snap History with '+friendName;
  try{
    const res=await fetch(\`\${API}/snaps/direct-thread/\${friendId}\`,{headers:Auth.headers()});
    const data=await res.json();
    mthDirectSnaps=data.snaps||[];
    mthDirectSnaps.forEach(s=>storeSnap(s));
    const me=Auth.getUser();
    if(!mthDirectSnaps.length){
      if(listEl) listEl.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>No snaps yet!<br>Use the camera button to send one 📸</p></div>';
      return;
    }
    let html=''; let lastDate='';
    mthDirectSnaps.forEach(s=>{
      if(s.snap_date!==lastDate){
        const lbl=new Date(s.snap_date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
        html+=\`<div class="mth-date-sep">\${lbl}</div>\`;
        lastDate=s.snap_date;
      }
      const isMe=me&&String(s.user_id)===String(me.id);
      const side=isMe?'mine':'theirs';
      const label=isMe?'You':esc(friendName);
      const ai=avIdx(s.user_id||0);
      const onclick=\`openLightbox(getSnap(\${s.id}),{readOnly:true})\`;
      const img=s.image_url
        ?\`<img class="mth-snap-img" src="\${esc(s.image_url)}" alt="snap" onclick="\${onclick}" loading="lazy">\`
        :\`<div class="mth-snap-ph img-\${gradClass(s.id)}" onclick="\${onclick}"></div>\`;
      const av=\`<div class="mth-snap-av av\${ai}">\${label[0].toUpperCase()}</div>\`;
      const time=\`<div class="mth-snap-time">\${timeAgo(s.created_at)}</div>\`;
      html+=\`<div class="mth-snap-bubble \${side}">
        \${side==='theirs'?av:''}
        <div>\${img}\${time}</div>
        \${side==='mine'?av:''}
      </div>\`;
    });
    if(listEl){ listEl.innerHTML=html; listEl.scrollTop=listEl.scrollHeight; }
  }catch(e){ if(listEl) listEl.innerHTML='<div class="empty"><p>Could not load snaps.</p></div>'; console.error(e); }
}
`;
  js += snapChatFn;
  console.log('Fix 1: openSnapChatFull added');
} else {
  console.log('Fix 1: openSnapChatFull already present');
}

fs.writeFileSync('frontend/app.js', js, 'utf8');

// ══════════════════════════════════════
// FIX 2: Lightbox HTML — close left, date right
// ══════════════════════════════════════
const oldTopBar = `  <div class="lbox-top-bar">
    <div class="lbox-user-row" onclick="openSnapProfile()" style="cursor:pointer">
     <div class="lb-user-info">
      <div class="lb-uname" id="lb-name"></div>
      <div class="lb-date" id="lb-date"></div>
     </div>
    </div>
    <button class="lbox-close" onclick="closeLightbox()">
     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
   </div>`;
const newTopBar = `  <div class="lbox-top-bar">
    <button class="lbox-close" onclick="closeLightbox()">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>
    </button>
    <div class="lbox-date-pill" id="lb-date"></div>
   </div>`;
if (html.includes(oldTopBar)) {
  html = html.replace(oldTopBar, newTopBar);
  console.log('Fix 2: lightbox top bar fixed');
} else { console.log('Fix 2: top bar not found — check manually'); }

// Also fix the lb-name reference - show it in lbox-bottom instead
const oldUserRow = `  <!-- BOTTOM PANEL – below image, no fade -->
  <div class="lbox-bottom">
   <div id="lb-add-profile-row" style="display:none;padding:4px 0">`;
const newUserRow = `  <!-- BOTTOM PANEL – below image, no fade -->
  <div class="lbox-bottom">
   <div class="lbox-bottom-user" onclick="openSnapProfile()" style="cursor:pointer">
    <div class="lb-uname" id="lb-name"></div>
   </div>
   <div id="lb-add-profile-row" style="display:none;padding:4px 0">`;
if (html.includes(oldUserRow)) {
  html = html.replace(oldUserRow, newUserRow);
  console.log('Fix 2b: username moved to lbox-bottom');
} else { console.log('Fix 2b: bottom user row not found'); }

fs.writeFileSync('frontend/index.html', html, 'utf8');

// ══════════════════════════════════════
// FIX 3: CSS — lbox bg = var(--bg), orbit list hidden, lightbox top-bar
// ══════════════════════════════════════
// Replace #000 bg in lbox-card and lbox-img-wrap with var(--bg)
css = css.replace(
  '.lbox-card {\n  background: #000;',
  '.lbox-card {\n  background: var(--bg);'
);
css = css.replace(
  '.lbox-img-wrap {\n  flex: 1; min-height: 0; position: relative;\n  display: flex; align-items: center; justify-content: center;\n  background: #000; overflow: hidden;\n}',
  '.lbox-img-wrap {\n  flex: 1; min-height: 0; position: relative;\n  display: flex; align-items: center; justify-content: center;\n  background: var(--bg); overflow: hidden;\n}'
);
console.log('Fix 3: lbox bg -> var(--bg)');

// Append new CSS rules
const extraCss = `
/* ── Lightbox: top-bar redesign (close left, date right) ── */
.lbox-top-bar {
  position: absolute; top: 0; left: 0; right: 0; z-index: 10;
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px 48px;
  background: linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, transparent 100%);
  pointer-events: none;
}
.lbox-top-bar > * { pointer-events: all; }
.lbox-close {
  background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.2);
  border-radius: 50%; width: 34px; height: 34px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: white; transition: all .15s; flex-shrink: 0;
}
.lbox-close:hover { background: rgba(0,0,0,0.75); }
.lbox-date-pill {
  background: rgba(0,0,0,0.42); color: rgba(255,255,255,.9);
  font-size: 11px; font-weight: 600; border-radius: 20px; padding: 4px 12px;
  flex-shrink: 0; white-space: nowrap;
}
/* Username in lbox-bottom */
.lbox-bottom-user {
  padding: 4px 0 8px;
  border-bottom: 1px solid var(--bd);
  margin-bottom: 8px;
}
.lb-uname { font-size: 14px; font-weight: 600; color: var(--t1); }
/* Remove old lb-streak */
.lb-streak { display: none !important; }
/* Orbit: hide friend list by default */
.mem-friends-list { min-height: 0; }
/* Orbit: floating avatars animation */
@keyframes orbitFloat {
  0%,100% { transform: translate(-50%,-50%) rotate(var(--orbit-angle)) translateX(110px) rotate(calc(-1 * var(--orbit-angle))) translateY(0); }
  50%      { transform: translate(-50%,-50%) rotate(var(--orbit-angle)) translateX(110px) rotate(calc(-1 * var(--orbit-angle))) translateY(-4px); }
}
.orbit-avatar { animation: orbitFloat 3s ease-in-out infinite; animation-delay: calc(var(--orbit-angle) * 0.01s); }
`;
css += extraCss;
fs.writeFileSync('frontend/styles.css', css, 'utf8');
console.log('Fix 3: CSS updated');

console.log('\nAll fixes applied.');
