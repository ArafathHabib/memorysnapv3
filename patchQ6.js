const fs = require('fs');
let js = fs.readFileSync('frontend/app.js', 'utf8');
// Fix double {{ in leaderboard fetch
js = js.replace(
  '`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}&include_self=1`,{{headers:Auth.headers()})',
  '`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}&include_self=1`,{headers:Auth.headers()})'
);
fs.writeFileSync('frontend/app.js', js, 'utf8');
console.log('fixed');
