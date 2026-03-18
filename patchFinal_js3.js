const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Normalize to \n for easier patching, then restore at end
const hasWinEndings = js.includes('\r\n');

// ── #7+#8: Remove friend rows, inject suggestions after first post ──
// Find the exact block with \r\n
const old7 = `el.innerHTML='';
  // Feed cards + friend rows mixed
  const feedHTML=snaps.filter(s=>!s.is_direct).slice(0,6).map((s,i)=>buildFeedCard(s,i)).join('');
  const friendsHTML=friends.map((f,i)=>{
   const todaySnap=(snapsByUser[f.id]||[]).find(s=>s.snap_date===today&&!s.is_direct);
   return buildFriendRow(f,i,todaySnap);
  }).join('');
  el.innerHTML=feedHTML+friendsHTML;
  // Friend suggestions
  loadFriendSuggestions();`;

const new7 = `el.innerHTML='';
  // Feed posts only — no friend rows. Suggestions after first post.
  const publicSnaps=snaps.filter(s=>!s.is_direct).slice(0,12);
  let feedHTML='';
  publicSnaps.forEach((s,i)=>{
   feedHTML+=buildFeedCard(s,i);
   if(i===0){
    feedHTML+='<div id="inline-suggestions-slot"></div>';
   }
  });
  el.innerHTML=feedHTML;
  loadFriendSuggestions(true);`;

// Try with \r\n
const old7crlf = old7.replace(/\n/g, '\r\n');
if (js.includes(old7crlf)) {
  js = js.replace(old7crlf, new7);
  console.log('#7+#8 done (CRLF match)');
} else if (js.includes(old7)) {
  js = js.replace(old7, new7);
  console.log('#7+#8 done (LF match)');
} else {
  // Regex approach
  js = js.replace(
    /el\.innerHTML='';\s*\/\/ Feed cards \+ friend rows mixed[\s\S]*?loadFriendSuggestions\(\);/,
    new7
  );
  console.log('#7+#8 done (regex match)');
}

// ── #8: loadFriendSuggestions with inline param ──
const old8 = /async function loadFriendSuggestions\(\)\{[\s\S]*?\}(?=\s*\/\/ ──)/;
const new8 = `async function loadFriendSuggestions(inline=false){
 try{
  const res=await fetch(\`\${API}/snaps/discover\`,{headers:Auth.headers()});
  const data=await res.json();
  const users=(data.accounts||[]).slice(0,8);
  if(!users.length) return;
  const suggHtml=\`<div class="inline-sugg-block">
   <div class="sugg-header"><span class="sugg-title">&#128101; People You May Know</span></div>
   <div class="sugg-scroll">\${users.map(u=>\`
    <div class="sugg-card" onclick="viewProfile('\${esc(u.username)}')">
     <div class="sugg-av av\${avIdx(u.id)}">\${(u.username||'?')[0].toUpperCase()}</div>
     <div class="sugg-name">\${esc(u.username)}</div>
     <div class="sugg-streak">\u{1F525}\${u.streak||0}d</div>
     <button class="sugg-add-btn" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">Add</button>
    </div>\`).join('')}
   </div>
  </div>\`;
  if(inline){
    const slot=document.getElementById('inline-suggestions-slot');
    if(slot){slot.outerHTML=suggHtml;}
  } else {
    const section=document.getElementById('friend-suggestions');
    if(section){section.innerHTML=suggHtml;section.style.display='block';}
  }
 }catch(e){console.error('sugg:',e)}
}`;

if (old8.test(js)) {
  js = js.replace(old8, new8);
  console.log('#8 done (loadFriendSuggestions)');
} else { console.log('WARN: loadFriendSuggestions regex not matched'); }

// ── #4: loadSnapFriends redesign ──
const old4 = /el\.innerHTML=friends\.map\(\(f,i\)=>`\s*<div class="snap-convo-item"[\s\S]*?\.join\(''\);(?=\s*\}catch)/;
const new4 = `el.innerHTML=friends.map((f,i)=>\`
   <div class="snap-convo-item" style="animation-delay:\${i*.04}s" onclick="openSnapChatFull(\${f.id},'\${esc(f.username)}')">
    <div class="snap-convo-av av\${avIdx(f.id)}" style="position:relative">
     \${f.is_online?'<div class="snap-convo-online"></div>':''}
     \${(f.username||'?')[0].toUpperCase()}
    </div>
    <div class="snap-convo-info">
     <div class="snap-convo-name">\${esc(f.username)}</div>
     <div class="snap-convo-preview">\u{1F525}\${f.streak||0} day streak · Tap to view snaps</div>
    </div>
    <button class="snap-cam-btn" onclick="event.stopPropagation();openDirectSnapModal(\${f.id},'\${esc(f.username)}')" title="Send Snap">
     <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
    </button>
   </div>\`).join('');`;

if (old4.test(js)) {
  js = js.replace(old4, new4);
  console.log('#4 done (snap convo row)');
} else { console.log('WARN: snap convo row not matched'); }

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('saved, lines:', js.split('\n').length);
