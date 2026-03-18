const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// ── FIX renderProfile: replace the broken else block ──
// The else block was corrupted with doSearch + openSnapChatFull code
// Find the exact broken section
const brokenStart = js.indexOf(' } else {\n     const isFriend=u.follow_status');
const brokenEnd = js.indexOf('\nfunction closeMemoryThread(){');
if (brokenStart !== -1 && brokenEnd !== -1) {
  const fixedElse = ` } else {
  let btnTxt='Add Friend',btnCls='btn-primary';
  if(followStatus==='pending'){btnTxt='Requested';btnCls='btn-outline'}
  else if(followStatus==='accepted'&&isFollowing){btnTxt='Friends';btnCls='btn-friends'}
  acts.innerHTML=\`
   <button class="\${btnCls}" style="width:auto;padding:9px 20px;font-size:13px;min-width:auto" data-uid="\${user.id}" onclick="toggleFollow(this)">\${btnTxt}</button>
   <button class="btn-ghost-sm" onclick="openDM(\${user.id},'\${esc(user.username)}')">Message</button>\`;
 }
 // Grid
 const grid=document.getElementById('profile-grid');
 if(!canView){grid.innerHTML='<div class="empty" style="grid-column:1/-1"><div class="empty-icon">🔒</div><p>This profile is private.</p></div>';return;}
 if(!snaps?.length){grid.innerHTML='<div class="empty" style="grid-column:1/-1"><p>No snaps yet.</p></div>';return}
 grid.innerHTML=snaps.map((s,i)=>{
  storeSnap(s);
  const img=s.image_url
   ?\`<img src="\${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" loading="lazy">\`
   :\`<div class="img-\${gradClass(s.id)}" style="width:100%;height:100%;position:absolute;inset:0"></div>\`;
  const del=isMe?\`<button class="pgrid-delete" onclick="event.stopPropagation();deleteSnap(\${s.id},this)">🗑</button>\`:'';
  return\`<div class="pgrid-item" style="animation-delay:\${i*.03}s;position:relative" onclick="openLightboxById(\${s.id})">\${img}<div class="pgrid-date">\${s.snap_date?.slice(5)||''}</div>\${del}</div>\`;
 }).join('');
}
`;
  js = js.slice(0, brokenStart) + fixedElse + js.slice(brokenEnd);
  console.log('renderProfile fixed');
} else {
  console.log('WARN: broken section not found', brokenStart, brokenEnd);
}

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('phase1 saved, lines:', js.split('\n').length);
