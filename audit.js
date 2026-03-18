var js=require('fs').readFileSync('frontend/app.js','utf8');
var html=require('fs').readFileSync('frontend/index.html','utf8');

// Check 1: camera icon in loadSnapFriends
var sfIdx=js.indexOf('function loadSnapFriends');
console.log('\n=== CHECK 1: loadSnapFriends cam btn ===');
console.log(js.slice(sfIdx,sfIdx+800));

// Check 2: closeDM
var cdIdx=js.indexOf('function closeDM(){');
console.log('\n=== CHECK 2: closeDM ===');
console.log(js.slice(cdIdx,cdIdx+400));

// Check 3: orbit
var orbitIdx=js.indexOf('function renderOrbitFriends');
console.log('\n=== CHECK 3: renderOrbitFriends ===');
console.log(js.slice(orbitIdx,orbitIdx+400));
var togOrbit=js.indexOf('function toggleOrbitSearch');
console.log('\n=== CHECK 3b: toggleOrbitSearch ===');
console.log(js.slice(togOrbit,togOrbit+200));

// Check 7: leaderboard fetch URL
var lbIdx=js.indexOf('async function loadLeaderboard');
console.log('\n=== CHECK 7: leaderboard ===');
console.log(js.slice(lbIdx,lbIdx+200));

// Check 8: lightbox HTML structure
var lbHtml=html.indexOf('<!-- LIGHTBOX -->');
console.log('\n=== CHECK 8: lightbox HTML ===');
console.log(html.slice(lbHtml,lbHtml+1200));
