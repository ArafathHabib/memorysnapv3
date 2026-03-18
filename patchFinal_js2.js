const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// ═══════════════════════════════════════════
// #4 – loadSnapFriends: camera icon + open snap chat directly (no calendar)
// ═══════════════════════════════════════════
const oldSnapFriends = `  el.innerHTML=friends.map((f,i)=>\`
   <div class="snap-convo-item" style="animation-delay:\${i*.04}s" onclick="openTodayThread(\${f.id},'\${esc(f.username)}')">
    <div class="snap-convo-thumb">
     <div class="img-\${gradClass(f.id)}" style="width:100%;height:100%"></div>
    </div>
    <div class="snap-convo-info">
     <div class="snap-convo-name">\${esc(f.username)}</div>
     <div class="snap-convo-preview">🔥\${f.streak||0} day streak · Tap to view snaps</div>
    </div>
    <button class="snap-msg-btn" onclick="event.stopPropagation();openDM(\${f.id},'\${esc(f.username)}')" title="Chat">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    </button>
   </div>\`).join('');`;

const newSnapFriends = `  el.innerHTML=friends.map((f,i)=>\`
   <div class="snap-convo-item" style="animation-delay:\${i*.04}s" onclick="openSnapChatFull(\${f.id},'\${esc(f.username)}')">
    <div class="snap-convo-av av\${avIdx(f.id)}">
     \${f.is_online?'<div class="snap-convo-online"></div>':''}
     \${(f.username||'?')[0].toUpperCase()}
    </div>
    <div class="snap-convo-info">
     <div class="snap-convo-name">\${esc(f.username)}</div>
     <div class="snap-convo-preview">🔥\${f.streak||0} day streak · Tap to open snaps</div>
    </div>
    <button class="snap-cam-btn" onclick="event.stopPropagation();openDirectSnapModal(\${f.id},'\${esc(f.username)}')" title="Send Snap">
     <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
    </button>
   </div>\`).join('');`;

if (js.includes(oldSnapFriends)) {
  js = js.replace(oldSnapFriends, newSnapFriends);
  console.log('#4 done (snap chat row)');
} else { console.log('WARN: snap friends list not found'); }

// ═══════════════════════════════════════════
// #4 – Add openSnapChatFull (full snap history, no calendar)
// ═══════════════════════════════════════════
const snapChatFullFn = `
// ── OPEN SNAP CHAT (full history, no calendar) ──
async function openSnapChatFull(friendId, friendName){
  memoryThreadFriendId=friendId; memoryThreadFriendName=friendName;
  document.getElementById('mth-title').textContent=friendName+"'s Snaps";
  const modal=document.getElementById('memory-thread-modal');
  modal.classList.add('open'); document.body.style.overflow='hidden';
  // Hide calendar, show day panel directly
  const calGrid=document.getElementById('mth-cal-grid');
  const calHead=document.querySelector('.mth-cal-header');
  if(calGrid) calGrid.style.display='none';
  if(calHead) calHead.style.display='none';
  // Hide month nav (not needed in chat view)
  const mthNav=document.querySelector('.mth-month-nav');
  if(mthNav) mthNav.style.display='none';
  const dayPanel=document.getElementById('mth-day-snaps');
  const listEl=document.getElementById('mth-day-snaps-list');
  // Show day panel immediately with loading state
  if(dayPanel){ dayPanel.style.display='flex'; dayPanel.classList.add('mth-fullscreen'); }
  if(listEl) listEl.innerHTML='<div class="loading"></div>';
  // Set day label
  const dayLbl=document.getElementById('mth-day-label');
  if(dayLbl) dayLbl.textContent='Snap History with '+friendName;
  try{
    const res=await fetch(\`\${API}/snaps/direct-thread/\${friendId}\`,{headers:Auth.headers()});
    const data=await res.json();
    mthDirectSnaps=data.snaps||[];
    mthDirectSnaps.forEach(s=>storeSnap(s));
    const me=Auth.getUser();
    if(!mthDirectSnaps.length){
      if(listEl) listEl.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>No snaps yet!<br>Send one with the camera button 📸</p></div>';
      return;
    }
    // Render all snaps in chronological order with date separators
    let html='';
    let lastDate='';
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
      const img=s.image_url
        ?\`<img class="mth-snap-img" src="\${esc(s.image_url)}" alt="snap" onclick="openLightbox(getSnap(\${s.id}),{readOnly:true})" loading="lazy">\`
        :\`<div class="mth-snap-ph img-\${gradClass(s.id)}" onclick="openLightbox(getSnap(\${s.id}),{readOnly:true})"></div>\`;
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

// Insert before closeMemoryThread
js = js.replace('function closeMemoryThread(){', snapChatFullFn + '\nfunction closeMemoryThread(){');

// ═══════════════════════════════════════════
// Also patch closeMemoryThread to restore calendar visibility
// ═══════════════════════════════════════════
js = js.replace(
  `function closeMemoryThread(){
  document.getElementById('memory-thread-modal').classList.remove('open');
  document.body.style.overflow='';
}`,
  `function closeMemoryThread(){
  document.getElementById('memory-thread-modal').classList.remove('open');
  document.body.style.overflow='';
  // Restore calendar visibility for next openMemoryThread call
  const calGrid=document.getElementById('mth-cal-grid');
  const calHead=document.querySelector('.mth-cal-header');
  const mthNav=document.querySelector('.mth-month-nav');
  if(calGrid) calGrid.style.display='';
  if(calHead) calHead.style.display='';
  if(mthNav) mthNav.style.display='';
}`
);
console.log('#4 done (openSnapChatFull added)');

// ═══════════════════════════════════════════
// #9 – toggleOrbitSearch + filterMemFriends in orbit context
// ═══════════════════════════════════════════
const orbitSearchFn = `
// ── ORBIT SEARCH TOGGLE ──
function toggleOrbitSearch(btn){
  const wrap=document.getElementById('orbit-search-wrap');
  if(!wrap)return;
  const isOpen=wrap.style.display!=='none';
  wrap.style.display=isOpen?'none':'block';
  if(!isOpen){
    const inp=document.getElementById('mem-friend-search');
    if(inp){ inp.value=''; inp.focus(); }
    renderMemFriends(_allMemFriends);
  }
}
`;

js = js.replace('// ── ORBIT SEARCH TOGGLE ──', ''); // remove if exists
js = js.replace('function filterMemFriends(e){', orbitSearchFn + '\nfunction filterMemFriends(e){');
console.log('#9 done (orbit search)');

// ═══════════════════════════════════════════
// #10 – Friends leaderboard: include self + fix empty state
// ═══════════════════════════════════════════
js = js.replace(
  `async function loadLeaderboard(){
 topBar.start();
 const el=document.getElementById('lb-list');
 const podium=document.getElementById('lb-podium');
 el.innerHTML='<div class="loading"></div>';
 if(podium)podium.innerHTML='';
 try{
  const res=await fetch(\`\${API}/users/leaderboard?type=\${lbType}&scope=\${lbScope}\`,{headers:Auth.headers()});`,
  `async function loadLeaderboard(){
 topBar.start();
 const el=document.getElementById('lb-list');
 const podium=document.getElementById('lb-podium');
 el.innerHTML='<div class="loading"></div>';
 if(podium)podium.innerHTML='';
 try{
  // include_self=1 ensures current user appears in friends leaderboard
  const res=await fetch(\`\${API}/users/leaderboard?type=\${lbType}&scope=\${lbScope}&include_self=1\`,{headers:Auth.headers()});`
);

// Also fix the empty state for friends leaderboard
js = js.replace(
  `  if(!rows.length){el.innerHTML='<div class="empty"><p>No data yet. Start snapping! 📸</p></div>';topBar.done();return}`,
  `  if(!rows.length){
    if(lbScope==='friends'){
      el.innerHTML='<div class="empty"><p>No friends on the board yet.<br>Snap daily to rank up! 🔥</p><button class="btn-ghost-sm" style="margin-top:12px" onclick="switchLbScope(\'world\',document.querySelector(\'.lb-scope-tab[data-scope=world]\'))">See World Rankings</button></div>';
    } else {
      el.innerHTML='<div class="empty"><p>No data yet. Start snapping! 📸</p></div>';
    }
    topBar.done();return;
  }`
);
console.log('#10 done (leaderboard)');

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('app.js phase2 saved, lines:', js.split('\n').length);
