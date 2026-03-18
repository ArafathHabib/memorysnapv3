const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');
let html = fs.readFileSync('frontend/index.html', 'utf8');

// ═══ FIX 1: Camera btn in snap chat → open snap chat, not send modal ═══
js = js.replace(
  `    <button class="snap-cam-btn" onclick="event.stopPropagation();openDirectSnapModal(${f.id},'${esc(f.username)}')" title="Send Snap">`,
  `    <button class="snap-cam-btn" onclick="event.stopPropagation();openSnapChatFull(${f.id},'${esc(f.username)}')" title="Open Snap Chat">`
);
// Use regex to be safe with the template literal
js = js.replace(
  /event\.stopPropagation\(\);openDirectSnapModal\(\$\{f\.id\},'.*?'\)" title="Send Snap">/,
  `event.stopPropagation();openSnapChatFull(${String.raw`${f.id}`},'${String.raw`${esc(f.username)}`}')" title="Open Snap Chat">`
);
console.log('Fix 1 attempted');

// ═══ FIX 2: closeMemoryThread → restore messages tab properly ═══
js = js.replace(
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
}`,
  `function closeMemoryThread(){
  document.getElementById('memory-thread-modal').classList.remove('open');
  document.body.style.overflow='';
  // Restore calendar visibility
  const calGrid=document.getElementById('mth-cal-grid');
  const calHead=document.querySelector('.mth-cal-header');
  const mthNav=document.querySelector('.mth-month-nav');
  if(calGrid) calGrid.style.display='';
  if(calHead) calHead.style.display='';
  if(mthNav) mthNav.style.display='';
  // Also restore day snaps panel
  const dayPanel=document.getElementById('mth-day-snaps');
  if(dayPanel){ dayPanel.style.display='none'; dayPanel.classList.remove('mth-fullscreen'); }
}`
);
console.log('Fix 2: closeMemoryThread updated');

// ═══ FIX 3: Orbit — floating avatars, no list rows, search → search page ═══
// loadMemFriends: build orbit avatars + hide list
js = js.replace(
  `async function loadMemFriends(){
 const el=document.getElementById('mem-friends-list');if(!el)return;
 try{
  const res=await fetch(\`\${API}/users/friends\`,{headers:Auth.headers()});
  const data=await res.json();
  _allMemFriends=data.friends||[];
  renderMemFriends(_allMemFriends);
 }catch{}
}`,
  `async function loadMemFriends(){
  try{
    const res=await fetch(\`\${API}/users/friends\`,{headers:Auth.headers()});
    const data=await res.json();
    _allMemFriends=data.friends||[];
    renderOrbitFriends(_allMemFriends);
    renderMemFriends(_allMemFriends);
  }catch{}
}

function renderOrbitFriends(friends){
  const container=document.getElementById('orbit-friends');
  if(!container)return;
  const count=friends.length;
  if(!count){container.innerHTML='';return;}
  const cap=Math.min(count,10);
  container.innerHTML=friends.slice(0,cap).map((f,i)=>{
    const angle=(i/cap)*360;
    const r=1; // radius ratio — CSS handles pixel radius
    return \`<div class="orbit-avatar av\${avIdx(f.id)}" style="--orbit-angle:\${angle}deg" onclick="openMemoryThread(\${f.id},'\${esc(f.username)}')" title="\${esc(f.username)}">
      \${(f.username||'?')[0].toUpperCase()}
    </div>\`;
  }).join('');
}`
);

// toggleOrbitSearch → switch to search tab with memory-mode flag
js = js.replace(
  `function toggleOrbitSearch(btn){
  const wrap=document.getElementById('orbit-search-wrap');
  if(!wrap)return;
  const isOpen=wrap.style.display!=='none';
  wrap.style.display=isOpen?'none':'block';
  if(!isOpen){
    const inp=document.getElementById('mem-friend-search');
    if(inp){ inp.value=''; inp.focus(); }
    renderMemFriends(_allMemFriends);
  }
}`,
  `function toggleOrbitSearch(btn){
  // Go to search page, but show only friends with Memory button
  switchTab('search');
  setTimeout(()=>{ document.getElementById('search-input')?.focus(); },150);
  _searchMemoryMode=true;
}
let _searchMemoryMode=false;`
);

// Patch doSearch to show Memory button when in memory mode
js = js.replace(
  `   let btnTxt='Add',btnCls='add-friend-btn';
   if(u.follow_status==='pending'){btnTxt='Requested';btnCls='add-friend-btn pending'}
   else if(u.follow_status==='accepted'){btnTxt='✓ Friends';btnCls='add-friend-btn added'}
   return\`<div class="search-item" style="animation-delay:\${i*.04}s" onclick="viewProfile('\${esc(u.username)}')">
    <div class="search-av av\${avIdx(u.id)}">\${esc((u.username||'?')[0].toUpperCase())}</div>
    <div class="search-info">
     <div class="search-name">\${esc(u.username)}</div>
     <div class="search-bio">\${esc(u.bio||'No bio')} · 🔥\${u.streak||0}d</div>
    </div>
    <button class="\${btnCls}" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">\${btnTxt}</button>
   </div>\`;`,
  `   const isFriend=u.follow_status==='accepted';
   const memBtn=_searchMemoryMode&&isFriend
     ? \`<button class="mem-memory-btn" onclick="event.stopPropagation();openMemoryThread(\${u.id},'\${esc(u.username)}')" >Memory</button>\`
     : (\`<button class="add-friend-btn \${u.follow_status==='pending'?'pending':u.follow_status==='accepted'?'added':''}" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">\${u.follow_status==='pending'?'Requested':u.follow_status==='accepted'?'✓ Friends':'Add'}</button>\`);
   if(_searchMemoryMode&&!isFriend) return '';
   return\`<div class="search-item" style="animation-delay:\${i*.04}s" onclick="viewProfile('\${esc(u.username)}')">
    <div class="search-av av\${avIdx(u.id)}">\${esc((u.username||'?')[0].toUpperCase())}</div>
    <div class="search-info">
     <div class="search-name">\${esc(u.username)}</div>
     <div class="search-bio">\${esc(u.bio||'No bio')} · 🔥\${u.streak||0}d</div>
    </div>
    \${memBtn}
   </div>\`;`
);

// Reset _searchMemoryMode when switching away from search
js = js.replace(
  ` search:()=>setTimeout(()=>document.getElementById('search-input')?.focus(),100),`,
  ` search:()=>{_searchMemoryMode=false;setTimeout(()=>document.getElementById('search-input')?.focus(),100);},`
);
console.log('Fix 3 done');

// ═══ FIX 7: Leaderboard — fix URL, ensure it actually loads ═══
js = js.replace(
  `  const res=await fetch(\`\${API}/users/leaderboard?type=\${lbType}&scope=\${lbScope}\`,{headers:Auth.headers()});`,
  `  const url=\`\${API}/users/leaderboard?type=\${lbType}&scope=\${lbScope}&include_self=1\`;
  const res=await fetch(url,{headers:Auth.headers()});`
);
console.log('Fix 7 done');

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('app.js saved, lines:', js.split('\n').length);
