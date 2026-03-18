var js=require('fs').readFileSync('frontend/app.js','utf8');
console.log('openSnapChatFull:', js.includes('function openSnapChatFull')?'OK':'MISSING');
console.log('filterMemFriends empty branch:', js.includes("if(!q){ if(listEl) listEl.innerHTML")?'OK':'MISSING');
console.log('lbox bg var(--bg):', js.includes("background: var(--bg)")||require('fs').readFileSync('frontend/styles.css','utf8').includes("background: var(--bg)")?'OK':'CHECK CSS');
var css=require('fs').readFileSync('frontend/styles.css','utf8');
console.log('lbox-card var(--bg):', css.includes(".lbox-card {\n  background: var(--bg)")?'OK':'MISSING');
console.log('lbox-date-pill:', css.includes('.lbox-date-pill')?'OK':'MISSING');
console.log('lbox-bottom-user:', css.includes('.lbox-bottom-user')||require('fs').readFileSync('frontend/index.html','utf8').includes('lbox-bottom-user')?'OK':'CHECK');
