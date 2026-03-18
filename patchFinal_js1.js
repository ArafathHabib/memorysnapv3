const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// ═══════════════════════════════════════════
// #2 – Fix renderProfile: set stat-loves AND hide love btn for own profile
// ═══════════════════════════════════════════
js = js.replace(
  `const loveBtn=document.getElementById('profile-love-btn');
 document.getElementById('profile-love-count').textContent=loveCount||0;
 if(isMe){loveBtn.style.display='none'}
 else{loveBtn.style.display='flex';loveBtn.classList.toggle('loved',!!iLoved)}`,
  `const loveBtn=document.getElementById('profile-love-btn');
 // Update both the side button count AND the stat count
 const lcEl=document.getElementById('profile-love-count');
 const slEl=document.getElementById('stat-loves');
 if(lcEl)lcEl.textContent=loveCount||0;
 if(slEl)slEl.textContent=loveCount||0;
 if(isMe){
   if(loveBtn)loveBtn.style.display='none';
 } else {
   if(loveBtn){loveBtn.style.display='flex';loveBtn.classList.toggle('loved',!!iLoved);}
 }`
);
console.log('#2 done (love count)');

// ═══════════════════════════════════════════
// #7 & #8 – loadHome: remove friend rows, put suggestions after 1st post
// ═══════════════════════════════════════════
const oldHomeRender = `  el.innerHTML='';
  // Feed cards + friend rows mixed
  const feedHTML=snaps.filter(s=>!s.is_direct).slice(0,6).map((s,i)=>buildFeedCard(s,i)).join('');
  const friendsHTML=friends.map((f,i)=>{
   const todaySnap=(snapsByUser[f.id]||[]).find(s=>s.snap_date===today&&!s.is_direct);
   return buildFriendRow(f,i,todaySnap);
  }).join('');
  el.innerHTML=feedHTML+friendsHTML;
  // Friend suggestions
  loadFriendSuggestions();`;

const newHomeRender = `  el.innerHTML='';
  // Feed posts only — no friend rows. Suggestions injected after 1st post.
  const publicSnaps=snaps.filter(s=>!s.is_direct).slice(0,12);
  let feedHTML='';
  publicSnaps.forEach((s,i)=>{
    feedHTML+=buildFeedCard(s,i);
    if(i===0){
      // Inject "People you may know" placeholder after first post (filled by loadFriendSuggestions)
      feedHTML+='<div id="inline-suggestions-slot"></div>';
    }
  });
  el.innerHTML=feedHTML;
  loadFriendSuggestions(true);`;

if (js.includes(oldHomeRender)) {
  js = js.replace(oldHomeRender, newHomeRender);
  console.log('#7+#8 done (home feed)');
} else { console.log('WARN: home render block not found'); }

// ═══════════════════════════════════════════
// #8 – loadFriendSuggestions: inject into inline slot when inline=true
// ═══════════════════════════════════════════
const oldSuggFn = `async function loadFriendSuggestions(){
 try{
  const res=await fetch(\`\${API}/users/discover?limit=8\`,{headers:Auth.headers()});
  const data=await res.json();
  const users=(data.accounts||data.users||[]).slice(0,8);
  const section=document.getElementById('friend-suggestions');
  const listEl=document.getElementById('friend-suggestions-list');
  if(!users.length||!section){return}
  section.style.display='block';
  listEl.innerHTML=users.map(u=>\`
   <div class="sugg-card" onclick="viewProfile('\${esc(u.username)}')">
    <div class="sugg-av av\${avIdx(u.id)}">\${(u.username||'?')[0].toUpperCase()}</div>
    <div class="sugg-name">\${esc(u.username)}</div>
    <div class="sugg-streak">🔥\${u.streak||0}d</div>
    <button class="sugg-add-btn" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">Add</button>
   </div>\`).join('');
 }catch{}
}`;

const newSuggFn = `async function loadFriendSuggestions(inline=false){
 try{
  const res=await fetch(\`\${API}/snaps/discover\`,{headers:Auth.headers()});
  const data=await res.json();
  const users=(data.accounts||[]).slice(0,8);
  if(!users.length) return;
  const suggHtml=\`<div class="inline-sugg-block">
   <div class="sugg-header"><span class="sugg-title">👥 People You May Know</span></div>
   <div class="sugg-scroll">\${users.map(u=>\`
    <div class="sugg-card" onclick="viewProfile('\${esc(u.username)}')">
     <div class="sugg-av av\${avIdx(u.id)}">\${(u.username||'?')[0].toUpperCase()}</div>
     <div class="sugg-name">\${esc(u.username)}</div>
     <div class="sugg-streak">🔥\${u.streak||0}d</div>
     <button class="sugg-add-btn" onclick="event.stopPropagation();toggleFollowById(this,\${u.id})">Add</button>
    </div>\`).join('')}
   </div>
  </div>\`;
  if(inline){
    const slot=document.getElementById('inline-suggestions-slot');
    if(slot){slot.innerHTML=suggHtml;}
  } else {
    const section=document.getElementById('friend-suggestions');
    if(section){section.innerHTML=suggHtml;section.style.display='block';}
  }
 }catch{}
}`;

if (js.includes(oldSuggFn)) {
  js = js.replace(oldSuggFn, newSuggFn);
  console.log('#8 done (suggestions inline)');
} else { console.log('WARN: loadFriendSuggestions not found'); }

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('app.js phase1 saved');
