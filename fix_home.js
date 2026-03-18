const fs = require('fs');
const path = 'C:\\Users\\user\\Desktop\\MemorySnap\\frontend\\app.js';
let c = fs.readFileSync(path, 'utf8');

// FIX 1: stories - only show friends with public snap today, click opens lightbox only
const oldStories = ` const storiesHTML=friends.map(f=>{
  const snaps=snapsByUser[f.id]||[];
  const todaySnap=snaps.find(s=>s.snap_date===today&&!s.is_direct);
  const initials=(f.username||'?')[0].toUpperCase();
  const hasSnap=!!todaySnap;
  return\`<div class="story-item" onclick="\${hasSnap?\`openLightboxById(\${todaySnap.id})\`:\`openMemoryThread(\${f.id},'\${esc(f.username)}')\`}">
   <div class="story-ring\${hasSnap?'':' unseen'}"><div class="story-av av\${avIdx(f.id)}">\${initials}\${hasSnap&&todaySnap.image_url?\`<img src="\${esc(todaySnap.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;border-radius:50%" onerror="this.remove()">\`||'':''}</div></div>
   <span class="story-name">\${esc(f.username)}</span></div>\`;
 }).join('');
 row.innerHTML=myStory+storiesHTML;`;

const newStories = ` // Only show friends who posted a public snap today — click opens lightbox directly
 const storiesHTML=friends.map(f=>{
  const snaps=snapsByUser[f.id]||[];
  const todaySnap=snaps.find(s=>s.snap_date===today&&!s.is_direct);
  if(!todaySnap)return ''; // no public snap today = skip
  const initials=(f.username||'?')[0].toUpperCase();
  return\`<div class="story-item" onclick="openLightboxById(\${todaySnap.id})">
   <div class="story-ring"><div class="story-av av\${avIdx(f.id)}">\${initials}\${todaySnap.image_url?\`<img src="\${esc(todaySnap.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;border-radius:50%" onerror="this.remove()">\`||'':''}</div></div>
   <span class="story-name">\${esc(f.username)}</span></div>\`;
 }).filter(Boolean).join('');
 row.innerHTML=myStory+storiesHTML;`;

if (!c.includes(oldStories.trim().substring(0, 60))) {
  console.log('OLD not found - trying partial match');
  // find the stories block by markers
  const start = c.indexOf('// Friends stories');
  const end = c.indexOf('\n row.innerHTML=myStory+storiesHTML;', start) + 36;
  if (start > 0 && end > start) {
    c = c.substring(0, start) + newStories.trim().substring(2) + c.substring(end);
    console.log('Replaced via index');
  } else {
    console.log('FAILED to find block');
    process.exit(1);
  }
} else {
  c = c.replace(oldStories, newStories);
  console.log('Replaced via string match');
}

// FIX 2: feed card - move feed-card-user OUTSIDE of feed-card-img (above image, inside feed-post-card)
const oldCard = `return\`<div class="feed-post-card" style="animation-delay:\${i*.06}s">
  <div class="feed-card-img" onclick="openLightboxById(\${s.id})">\${img}<div class="feed-card-overlay"></div>
   <div class="feed-card-bottom"><div class="feed-card-user">
    <div class="feed-card-av av\${avIdx(s.user_id)}" onclick="event.stopPropagation();viewProfile('\${esc(s.username)}')">\${initials}</div>
    <div><div class="feed-card-name">\${esc(s.username)}</div><div class="feed-card-time">\${timeAgo(s.created_at)}</div></div>
    <div class="feed-card-streak">🔥\${s.streak||0}d</div>
   </div></div></div>`;

const newCard = `return\`<div class="feed-post-card" style="animation-delay:\${i*.06}s">
  <div class="feed-card-user" onclick="viewProfile('\${esc(s.username)}')">
   <div class="feed-card-av av\${avIdx(s.user_id)}">\${initials}</div>
   <div><div class="feed-card-name">\${esc(s.username)}</div><div class="feed-card-time">\${timeAgo(s.created_at)}</div></div>
   <div class="feed-card-streak">🔥\${s.streak||0}d</div>
  </div>
  <div class="feed-card-img" onclick="openLightboxById(\${s.id})">\${img}<div class="feed-card-overlay"></div></div>`;

if (c.includes(oldCard.substring(0, 80))) {
  c = c.replace(oldCard, newCard);
  console.log('Feed card replaced');
} else {
  console.log('Feed card old not found, trying partial...');
  const si = c.indexOf('return`<div class="feed-post-card"');
  const ei = c.indexOf('\n  ${s.caption?', si);
  if (si > 0 && ei > si) {
    const old2 = c.substring(si, ei);
    c = c.substring(0, si) + newCard + c.substring(ei);
    console.log('Feed card replaced via index, old was:', old2.substring(0,80));
  }
}

fs.writeFileSync(path, c, 'utf8');
console.log('Done. Lines:', c.split('\n').length);
