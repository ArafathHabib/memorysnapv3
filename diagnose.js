const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Fix #10 - syntax error in leaderboard empty state
js = js.replace(
  `    if(lbScope==='friends'){
      el.innerHTML='<div class="empty"><p>No friends on the board yet.<br>Snap daily to rank up! 🔥</p><button class="btn-ghost-sm" style="margin-top:12px" onclick="switchLbScope(\'world\',document.querySelector(\'.lb-scope-tab[data-scope=world]\'))">See World Rankings</button></div>';
    } else {`,
  `    if(lbScope==='friends'){
      el.innerHTML='<div class="empty"><p>No friends on the board yet.<br>Snap daily to rank up! \uD83D\uDD25</p><button class="btn-ghost-sm" style="margin-top:12px" onclick="lbScope=\'world\';loadLeaderboard()">See World Rankings</button></div>';
    } else {`
);

// Check for what the actual home render block looks like
const homeIdx = js.indexOf('el.innerHTML=\'\';');
if (homeIdx !== -1) {
  console.log('Found el.innerHTML line at index:', homeIdx);
  console.log(JSON.stringify(js.slice(homeIdx, homeIdx+400)));
} else {
  // Look for the feed rendering
  const feedIdx = js.indexOf('feedHTML+friendsHTML');
  if (feedIdx !== -1) {
    console.log('Found feedHTML+friendsHTML at:', feedIdx);
    console.log(JSON.stringify(js.slice(Math.max(0,feedIdx-300), feedIdx+100)));
  } else {
    const idx2 = js.indexOf('buildFeedCard(s,i)');
    console.log('buildFeedCard at:', idx2);
    if (idx2 !== -1) console.log(JSON.stringify(js.slice(Math.max(0,idx2-200), idx2+200)));
  }
}

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('saved');
