const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Fix filterMemFriends with regex
js = js.replace(
  /function filterMemFriends\(e\)\{[\s\S]*?\}/,
  `function filterMemFriends(e){
 const q=(e.target.value||'').toLowerCase();
 const listEl=document.getElementById('mem-friends-list');
 if(!q){ if(listEl) listEl.innerHTML=''; return; }
 renderMemFriends(_allMemFriends.filter(f=>f.username.toLowerCase().includes(q)));
}`
);
fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('filterMemFriends fixed');
