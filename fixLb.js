const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');

// Fix the leaderboard empty state - need to escape single quotes properly in onclick
js = js.replace(
  `el.innerHTML='<div class="empty"><p>No friends on the board yet.<br>Snap daily to rank up! \uD83D\uDD25</p><button class="btn-ghost-sm" style="margin-top:12px" onclick="lbScope=\'world\';loadLeaderboard()">See World Rankings</button></div>';`,
  `el.innerHTML="<div class='empty'><p>No friends on the board yet.<br>Snap daily to rank up! \uD83D\uDD25</p><button class='btn-ghost-sm' style='margin-top:12px' onclick='lbScope=\\"world\\";loadLeaderboard()'>See World Rankings</button></div>";`
);

fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('leaderboard syntax fixed');
