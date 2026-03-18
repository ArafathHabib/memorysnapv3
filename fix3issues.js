const fs=require('fs');
let js=fs.readFileSync('frontend/app.js','utf8');
let css=fs.readFileSync('frontend/styles.css','utf8');

// ══════════════════════════
// FIX 2: closeMemoryThread → ensure snap panel shown, DM thread hidden
// ══════════════════════════
const oldCloseMem=js.slice(js.indexOf('function closeMemoryThread(){'), js.indexOf('function closeMemoryThread(){')+js.slice(js.indexOf('function closeMemoryThread(){')).indexOf('}\n')+2);
const newCloseMem=`function closeMemoryThread(){
  document.getElementById('memory-thread-modal').classList.remove('open');
  document.body.style.overflow='';
  // Restore calendar visibility for next openMemoryThread call
  const calGrid=document.getElementById('mth-cal-grid');
  const calHead=document.querySelector('.mth-cal-header');
  const mthNav=document.querySelector('.mth-month-nav');
  if(calGrid) calGrid.style.display='';
  if(calHead) calHead.style.display='';
  if(mthNav) mthNav.style.display='';
  const dp=document.getElementById('mth-day-snaps');
  if(dp){dp.style.display='none';dp.classList.remove('mth-fullscreen');}
  // Ensure messages tab is in correct state (snap panel visible, DM thread hidden)
  const dmThread=document.getElementById('dm-thread');
  if(dmThread && dmThread.style.display!=='none'){
    // A DM was open - restore DM view
  } else {
    // No DM open - restore snap panel
    const snapPanel=document.getElementById('snap-panel');
    const chatPanel=document.getElementById('chat-panel');
    if(snapPanel) snapPanel.style.display='block';
    if(chatPanel) chatPanel.style.display='none';
    if(dmThread) dmThread.style.display='none';
  }
}
`;
const closeMemStart=js.indexOf('function closeMemoryThread(){');
const closeMemEnd=js.indexOf('\n\n// ── COMMENT MODAL', closeMemStart);
if(closeMemStart!==-1 && closeMemEnd!==-1){
  js=js.slice(0,closeMemStart)+newCloseMem+js.slice(closeMemEnd);
  console.log('Fix2: closeMemoryThread updated');
} else {
  // fallback: use regex
  js=js.replace(/function closeMemoryThread\(\)\{[\s\S]*?\}\n/,newCloseMem);
  console.log('Fix2: closeMemoryThread (regex)');
}

// Also fix openSnapChatFull to ensure messages tab visible and DM thread hidden
const openSCFStart=js.indexOf('async function openSnapChatFull(friendId, friendName){');
if(openSCFStart!==-1){
  const firstLine=js.slice(openSCFStart,openSCFStart+200);
  if(!firstLine.includes('dm-thread')){
    js=js.replace(
      'async function openSnapChatFull(friendId, friendName){\n  memoryThreadFriendId=friendId;',
      `async function openSnapChatFull(friendId, friendName){
  // Ensure we're on messages tab with snap panel showing (no blank DM)
  const dmThread=document.getElementById('dm-thread');
  if(dmThread) dmThread.style.display='none';
  const snapPanel=document.getElementById('snap-panel');
  if(snapPanel) snapPanel.style.display='block';
  // Make messages tab active if not already
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.slink,.mnav').forEach(l=>l.classList.toggle('active',l.dataset.tab==='messages'));
  const tabEl=document.getElementById('tab-messages');if(tabEl)tabEl.classList.add('active');
  memoryThreadFriendId=friendId;`
    );
    console.log('Fix2b: openSnapChatFull patched');
  }
}

fs.writeFileSync('frontend/app.js',js,'utf8');
console.log('app.js saved');

// ══════════════════════════
// FIX 1: Orbit avatar CSS - add proper transform positioning
// FIX 3: Love button CSS - compact, same height, proper row
// ══════════════════════════
const newCss=`
/* ══ FIX 1: Orbit avatars - centered around search icon ══ */
.orbit-container {
  position: relative;
  width: 300px; height: 300px;
  margin: 0 auto 1rem;
  flex-shrink: 0;
}
.orbit-ring { position: absolute; border-radius: 50%; border: 1px dashed var(--bd2); pointer-events: none; }
.orbit-ring-1 { inset: 18px; }
.orbit-ring-2 { inset: 60px; }
.orbit-center {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 58px; height: 58px;
  border-radius: 50% !important;
  background: var(--acc);
  border: none;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; z-index: 4;
  box-shadow: 0 0 0 6px var(--acc-d), 0 0 24px var(--acc-g);
  transition: transform .2s, box-shadow .2s;
}
.orbit-center:hover { transform: translate(-50%,-50%) scale(1.1); box-shadow: 0 0 0 8px var(--acc-d), 0 0 32px var(--acc-g); }
.orbit-avatar {
  position: absolute;
  top: 50%; left: 50%;
  width: 46px; height: 46px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 17px; font-weight: 700;
  cursor: pointer;
  border: 2px solid var(--bd2);
  transition: transform .15s;
  z-index: 2;
  /* Position in a circle: rotate by angle, move outward 110px, counter-rotate text */
  transform:
    translate(-50%,-50%)
    rotate(var(--orbit-angle))
    translateX(110px)
    rotate(calc(-1 * var(--orbit-angle)));
  animation: orbitBob 3s ease-in-out infinite;
  animation-delay: calc(var(--orbit-angle) * 8ms);
}
.orbit-avatar:hover {
  transform:
    translate(-50%,-50%)
    rotate(var(--orbit-angle))
    translateX(110px)
    rotate(calc(-1 * var(--orbit-angle)))
    scale(1.18);
  border-color: var(--acc);
  z-index: 5;
}
@keyframes orbitBob {
  0%,100% { margin-top: 0px; }
  50%      { margin-top: -3px; }
}

/* ══ FIX 3: Love button — same row, compact, NOT shown on own profile ══ */
.profile-actions-below {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0 4px;
  width: 100%;
  flex-wrap: nowrap;
}
.profile-acts-btns {
  display: flex; gap: 8px; flex: 1;
  align-items: center; flex-wrap: wrap;
}
/* Friend + Message buttons */
.profile-acts-btns .btn-primary,
.profile-acts-btns .btn-outline,
.profile-acts-btns .btn-friends,
.profile-acts-btns .btn-ghost-sm {
  height: 38px;
  display: flex; align-items: center; justify-content: center;
  padding: 0 18px; font-size: 13px; font-weight: 600;
  border-radius: 50px; white-space: nowrap;
  min-width: auto; width: auto;
}
/* Love button: icon + count only, same height */
.profile-love-side-btn {
  display: flex; align-items: center; justify-content: center;
  gap: 4px;
  height: 38px; padding: 0 14px;
  background: var(--rose-d);
  border: 1px solid rgba(251,113,133,0.3);
  border-radius: 50px;
  font-size: 13px; font-weight: 700;
  color: var(--rose);
  cursor: pointer; transition: all .15s;
  flex-shrink: 0; white-space: nowrap;
}
.profile-love-side-btn:hover,
.profile-love-side-btn.loved {
  background: var(--rose); color: white; border-color: var(--rose);
}
.profile-love-side-btn i { font-size: 13px; }
`;
fs.writeFileSync('frontend/styles.css', fs.readFileSync('frontend/styles.css','utf8')+newCss,'utf8');
console.log('CSS appended');
