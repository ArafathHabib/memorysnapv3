const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Fix the orbit avatar syntax error
const badOrbit = js.indexOf("return '<div class=\"orbit-avatar");
if (badOrbit !== -1) {
  // Find the end of renderOrbitFriends function
  const fnStart = js.lastIndexOf('function renderOrbitFriends', badOrbit);
  const fnEnd = js.indexOf('\n}', badOrbit) + 2;
  const newFn = `function renderOrbitFriends(friends){
  const container=document.getElementById('orbit-friends');
  if(!container) return;
  if(!friends.length){ container.innerHTML=''; return; }
  const cap=Math.min(friends.length,10);
  container.innerHTML=friends.slice(0,cap).map(function(f,i){
    const angle=(i/cap)*360;
    const initial=(f.username||'?')[0].toUpperCase();
    return '<div class="orbit-avatar av'+avIdx(f.id)+'" style="--orbit-angle:'+angle+'deg" onclick="openMemoryThread('+f.id+',\\''+esc(f.username)+'\\')" title="'+esc(f.username)+'">'+initial+'</div>';
  }).join('');
}`;
  js = js.slice(0, fnStart) + newFn + js.slice(fnEnd);
  console.log('orbit syntax fixed');
}

// Fix 2 - closeMemoryThread - find it and add the reset
const closeMthIdx = js.indexOf('function closeMemoryThread(){');
if (closeMthIdx !== -1) {
  const closeMthEnd = js.indexOf('\n}', closeMthIdx) + 2;
  const newClose = `function closeMemoryThread(){
  document.getElementById('memory-thread-modal').classList.remove('open');
  document.body.style.overflow='';
  const calGrid=document.getElementById('mth-cal-grid');
  const calHead=document.querySelector('.mth-cal-header');
  const mthNav=document.querySelector('.mth-month-nav');
  if(calGrid) calGrid.style.display='';
  if(calHead) calHead.style.display='';
  if(mthNav) mthNav.style.display='';
  const dp=document.getElementById('mth-day-snaps');
  if(dp){dp.style.display='none';dp.classList.remove('mth-fullscreen');}
}`;
  js = js.slice(0, closeMthIdx) + newClose + js.slice(closeMthEnd);
  console.log('Fix2 done');
}

// Fix 3c — doSearch memory mode (regex)
// Check current state
const searchIdx = js.indexOf('return`<div class="search-item"');
if (searchIdx !== -1) {
  // Find the return statement block
  const blockStart = js.lastIndexOf('\n   ', searchIdx);
  const blockEnd = js.indexOf('`;\n  ', searchIdx) + 3;
  console.log('search block found, length:', blockEnd - blockStart);
} else {
  console.log('search block not found');
}

// Simpler direct patch of doSearch
const idx3c = js.indexOf('let btnTxt=');
if (idx3c !== -1) {
  const end3c = js.indexOf('`;\n  ', idx3c) + 3;
  const new3c = `   const isFriend=u.follow_status==='accepted';
   if(window._searchMemoryMode && !isFriend) return '';
   const actionBtn=window._searchMemoryMode
     ? \`<button class="mem-memory-btn" onclick="event.stopPropagation();openMemoryThread(\${u.id},'\${esc(u.username)}')">Memory</button>\`
     : \`<button class="add-friend-btn \${u.follow_status==='pending'?'pending':isFriend?'added':''}" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">\${u.follow_status==='pending'?'Requested':isFriend?'✓ Friends':'Add'}</button>\`;
   return\`<div class="search-item" style="animation-delay:\${i*.04}s" onclick="viewProfile('\${esc(u.username)}')">
    <div class="search-av av\${avIdx(u.id)}">\${esc((u.username||'?')[0].toUpperCase())}</div>
    <div class="search-info">
     <div class="search-name">\${esc(u.username)}</div>
     <div class="search-bio">\${esc(u.bio||'No bio')} · 🔥\${u.streak||0}d</div>
    </div>
    \${actionBtn}
   </div>\``;
  js = js.slice(0, idx3c) + new3c + js.slice(end3c);
  console.log('Fix3c direct done');
} else {
  console.log('Fix3c: let btnTxt not found');
}

// Also use window._searchMemoryMode consistently
js = js.replace(/_searchMemoryMode=true/g, 'window._searchMemoryMode=true');
js = js.replace(/_searchMemoryMode=false/g, 'window._searchMemoryMode=false');
js = js.replace(/if\(_searchMemoryMode/g, 'if(window._searchMemoryMode');

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('saved, lines:', js.split('\n').length);
