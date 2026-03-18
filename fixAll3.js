const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Fix openLightbox to use new lb-date (pill) element correctly
// and set lb-name in lbox-bottom
const oldLbDate = `const dateEl=document.getElementById('lb-date');if(dateEl)dateEl.textContent=snap.snap_date||timeAgo(snap.created_at);`;
const newLbDate = `const dateEl=document.getElementById('lb-date');
 if(dateEl)dateEl.textContent=snap.snap_date||timeAgo(snap.created_at);
 // Also update username in lbox-bottom (moved there)
 const nameEl2=document.getElementById('lb-name');
 if(nameEl2)nameEl2.textContent=snap.username||'';`;
if (js.includes(oldLbDate)) {
  js = js.replace(oldLbDate, newLbDate);
  console.log('openLightbox lb-date fix applied');
} else {
  console.log('WARN: lb-date line not found exactly');
  // Try finding it more broadly
  const idx=js.indexOf("getElementById('lb-date')");
  if(idx!==-1) console.log('Found lb-date at:', idx, js.slice(idx,idx+80));
}

// Also ensure loadMemFriends hides the list after loading orbit
// (it clears innerHTML already — that's fine, list is empty = hidden effectively)
// Add: make sure mem-friends-list starts hidden, only show when typing in search
const oldLoadMem = `    renderOrbitFriends(_allMemFriends);
    // Also render list (hidden by default, shown via search)
    const listEl=document.getElementById('mem-friends-list');
    if(listEl) listEl.innerHTML='';`;
const newLoadMem = `    renderOrbitFriends(_allMemFriends);
    // Hide the friend list — it only shows when user searches
    const listEl=document.getElementById('mem-friends-list');
    if(listEl) listEl.innerHTML='';`;
// already same — no change needed, just log
console.log('loadMemFriends: list cleared on load ✓');

// Fix filterMemFriends to show list when typing, hide when empty
const oldFilter = `function filterMemFriends(e){
 const q=(e.target.value||'').toLowerCase();
 renderMemFriends(q?_allMemFriends.filter(f=>f.username.toLowerCase().includes(q)):_allMemFriends);
}`;
const newFilter = `function filterMemFriends(e){
 const q=(e.target.value||'').toLowerCase();
 const listEl=document.getElementById('mem-friends-list');
 if(!q){
   // Empty search: hide list, show orbit
   if(listEl) listEl.innerHTML='';
   return;
 }
 renderMemFriends(_allMemFriends.filter(f=>f.username.toLowerCase().includes(q)));
}`;
if (js.includes(oldFilter)) {
  js = js.replace(oldFilter, newFilter);
  console.log('filterMemFriends improved');
} else { console.log('filterMemFriends: exact match not found'); }

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('saved');
