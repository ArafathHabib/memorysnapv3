var js=require('fs').readFileSync('frontend/app.js','utf8');
var html=require('fs').readFileSync('frontend/index.html','utf8');
var css=require('fs').readFileSync('frontend/styles.css','utf8');

// Check 1: full loadSnapFriends cam button
var sfIdx=js.indexOf("class=\"snap-cam-btn\"");
console.log('=== Cam btn onclick ===');
console.log(js.slice(sfIdx,sfIdx+200));

// Check 7: full leaderboard URL
var lbFetch=js.indexOf("users/leaderboard?");
console.log('\n=== Leaderboard fetch ===');
console.log(js.slice(lbFetch,lbFetch+120));

// Check 8: lightbox lbox-bottom in HTML
var lbBot=html.indexOf('lbox-bottom');
console.log('\n=== lbox-bottom in HTML ===');
console.log(html.slice(lbBot-10,lbBot+600));

// Check 4: feed-card-overlay in CSS  
var overlayIdx=css.lastIndexOf('feed-card-overlay');
console.log('\n=== feed-card-overlay CSS ===');
console.log(css.slice(overlayIdx,overlayIdx+200));

// Check 5: feed-card-img CSS
var fcImg=css.lastIndexOf('.feed-card-img ');
console.log('\n=== feed-card-img CSS ===');
console.log(css.slice(fcImg,fcImg+200));

// Check 8: lbox-card CSS (last occurrence)
var lbCardCss=css.lastIndexOf('.lbox-card {');
console.log('\n=== lbox-card CSS ===');
console.log(css.slice(lbCardCss,lbCardCss+300));

// Check 3: orbit center CSS
var orbitCenterCss=css.lastIndexOf('.orbit-center {');
console.log('\n=== orbit-center CSS ===');
console.log(css.slice(orbitCenterCss,orbitCenterCss+200));
