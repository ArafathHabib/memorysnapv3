const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');
let html = fs.readFileSync('frontend/index.html', 'utf8');

// ═══ FIX 1: Camera btn → open snap chat ═══
js = js.replace(
  'event.stopPropagation();openDirectSnapModal(${f.id},\'${esc(f.username)}\')\" title="Send Snap"',
  'event.stopPropagation();openSnapChatFull(${f.id},\'${esc(f.username)}\')\" title="Open Snap Chat"'
);
console.log('Fix1:', js.includes('openSnapChatFull(${f.id}') ? 'done' : 'NOT FOUND');

// ═══ FIX 2: closeMemoryThread — also reset day panel ═══
js = js.replace(
  "  if(mthNav) mthNav.style.display='';\n}",
  "  if(mthNav) mthNav.style.display='';\n  const dp=document.getElementById('mth-day-snaps');\n  if(dp){dp.style.display='none';dp.classList.remove('mth-fullscreen');}\n}"
);
console.log('Fix2:', js.includes("dp.classList.remove('mth-fullscreen')") ? 'done' : 'NOT FOUND');

// ═══ FIX 3: Orbit avatars + search → memory mode ═══
const old3a = `async function loadMemFriends(){
 const el=document.getElementById('mem-friends-list');if(!el)return;
 try{
  const res=await fetch(\`\${API}/users/friends\`,{headers:Auth.headers()});
  const data=await res.json();
  _allMemFriends=data.friends||[];
  renderMemFriends(_allMemFriends);
 }catch{}
}`;
const new3a = `async function loadMemFriends(){
  try{
    const res=await fetch(\`\${API}/users/friends\`,{headers:Auth.headers()});
    const data=await res.json();
    _allMemFriends=data.friends||[];
    renderOrbitFriends(_allMemFriends);
    // Also render list (hidden by default, shown via search)
    const listEl=document.getElementById('mem-friends-list');
    if(listEl) listEl.innerHTML='';
  }catch{}
}

function renderOrbitFriends(friends){
  const container=document.getElementById('orbit-friends');
  if(!container) return;
  if(!friends.length){ container.innerHTML=''; return; }
  const cap=Math.min(friends.length,10);
  container.innerHTML=friends.slice(0,cap).map((f,i)=>{
    const angle=(i/cap)*360;
    return '<div class="orbit-avatar av'+avIdx(f.id)+'" style="--orbit-angle:'+angle+'deg" onclick="openMemoryThread('+f.id+',\''+esc(f.username)+'\')" title="'+esc(f.username)+'">'+
      (f.username||'?')[0].toUpperCase()+
    '</div>';
  }).join('');
}`;
if (js.includes(old3a.slice(0,80))) {
  js = js.replace(old3a, new3a);
  console.log('Fix3a done');
} else {
  // regex approach
  js = js.replace(/async function loadMemFriends\(\)\{[\s\S]*?renderMemFriends\(_allMemFriends\);\s*\}catch\{\}\s*\}/, new3a);
  console.log('Fix3a regex');
}

// toggleOrbitSearch → go to search page in memory mode
const old3b = `function toggleOrbitSearch(btn){
  const wrap=document.getElementById('orbit-search-wrap');
  if(!wrap)return;
  const isOpen=wrap.style.display!=='none';
  wrap.style.display=isOpen?'none':'block';
  if(!isOpen){
    const inp=document.getElementById('mem-friend-search');
    if(inp){ inp.value=''; inp.focus(); }
    renderMemFriends(_allMemFriends);
  }
}`;
const new3b = `let _searchMemoryMode=false;
function toggleOrbitSearch(btn){
  _searchMemoryMode=true;
  switchTab('search');
  setTimeout(()=>document.getElementById('search-input')?.focus(),150);
}`;
if (js.includes('function toggleOrbitSearch')) {
  js = js.replace(/let _searchMemoryMode=false;\nfunction toggleOrbitSearch[\s\S]*?\}/, new3b);
  if (!js.includes('let _searchMemoryMode')) js = js.replace('function toggleOrbitSearch', new3b.replace('function toggleOrbitSearch', '\nfunction _old_toggleOrbitSearch'));
  // Simpler: just replace the whole block
  js = js.replace(old3b, new3b);
  console.log('Fix3b done:', js.includes('_searchMemoryMode=true') ? 'OK' : 'check');
}

// Reset memory mode when leaving search tab
if (!js.includes('_searchMemoryMode=false')) {
  js = js.replace(
    " search:()=>{_searchMemoryMode=false;",
    " search:()=>{/* already has reset */"
  );
  // Add it fresh
  js = js.replace(
    " search:()=>setTimeout(()=>document.getElementById('search-input')?.focus(),100),",
    " search:()=>{_searchMemoryMode=false;setTimeout(()=>document.getElementById('search-input')?.focus(),100);document.getElementById('search-results').innerHTML='';const si=document.getElementById('search-input');if(si)si.value='';},\n"
  );
}
console.log('Fix3b reset:', js.includes("_searchMemoryMode=false") ? 'OK' : 'check');

// doSearch: show Memory btn for friends when in memory mode, hide non-friends
const old3c = `   let btnTxt='Add',btnCls='add-friend-btn';
   if(u.follow_status==='pending'){btnTxt='Requested';btnCls='add-friend-btn pending'}
   else if(u.follow_status==='accepted'){btnTxt='✓ Friends';btnCls='add-friend-btn added'}
   return\`<div class="search-item" style="animation-delay:\${i*.04}s" onclick="viewProfile('\${esc(u.username)}')">
    <div class="search-av av\${avIdx(u.id)}">\${esc((u.username||'?')[0].toUpperCase())}</div>
    <div class="search-info">
     <div class="search-name">\${esc(u.username)}</div>
     <div class="search-bio">\${esc(u.bio||'No bio')} · 🔥\${u.streak||0}d</div>
    </div>
    \${memBtn}
   </div>\`;`;
// If it still has old form
const old3c_orig = `   let btnTxt='Add',btnCls='add-friend-btn';
   if(u.follow_status==='pending'){btnTxt='Requested';btnCls='add-friend-btn pending'}
   else if(u.follow_status==='accepted'){btnTxt='✓ Friends';btnCls='add-friend-btn added'}
   return\`<div class="search-item" style="animation-delay:\${i*.04}s" onclick="viewProfile('\${esc(u.username)}')">
    <div class="search-av av\${avIdx(u.id)}">\${esc((u.username||'?')[0].toUpperCase())}</div>
    <div class="search-info">
     <div class="search-name">\${esc(u.username)}</div>
     <div class="search-bio">\${esc(u.bio||'No bio')} · 🔥\${u.streak||0}d</div>
    </div>
    <button class="\${btnCls}" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">\${btnTxt}</button>
   </div>\`;`;
const new3c = `   const isFriend=u.follow_status==='accepted';
   if(_searchMemoryMode && !isFriend) return '';
   const actionBtn=_searchMemoryMode
     ? \`<button class="mem-memory-btn" onclick="event.stopPropagation();openMemoryThread(\${u.id},'\${esc(u.username)}')" >Memory</button>\`
     : (\`<button class="add-friend-btn \${u.follow_status==='pending'?'pending':isFriend?'added':''}" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">\${u.follow_status==='pending'?'Requested':isFriend?'Friends ✓':'Add'}</button>\`);
   return\`<div class="search-item" style="animation-delay:\${i*.04}s" onclick="viewProfile('\${esc(u.username)}')">
    <div class="search-av av\${avIdx(u.id)}">\${esc((u.username||'?')[0].toUpperCase())}</div>
    <div class="search-info">
     <div class="search-name">\${esc(u.username)}</div>
     <div class="search-bio">\${esc(u.bio||'No bio')} · 🔥\${u.streak||0}d</div>
    </div>
    \${actionBtn}
   </div>\`;`;
if (js.includes(old3c_orig)) {
  js = js.replace(old3c_orig, new3c);
  console.log('Fix3c done (orig)');
} else if (js.includes(old3c)) {
  js = js.replace(old3c, new3c);
  console.log('Fix3c done (new)');
} else {
  console.log('Fix3c WARN - using regex');
  js = js.replace(/let btnTxt='Add',btnCls='add-friend-btn';[\s\S]*?<\/div>\`\`;/, new3c);
}

// ═══ FIX 7: Leaderboard URL ═══
js = js.replace(
  /const res=await fetch\(`\$\{API\}\/users\/leaderboard\?type=\$\{lbType\}&scope=\$\{lbScope\}`,/,
  'const res=await fetch(`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}&include_self=1`,{'
);
if (!js.includes('include_self=1')) {
  js = js.replace(
    '`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}`',
    '`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}&include_self=1`'
  );
}
console.log('Fix7:', js.includes('include_self') ? 'done' : 'NOT FOUND');

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('app.js saved, lines:', js.split('\n').length);
