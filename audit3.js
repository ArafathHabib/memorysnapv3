var js=require('fs').readFileSync('frontend/app.js','utf8');

// Check leaderboard MAIN loadLeaderboard fetch (not mini)
var mainLb=js.indexOf('async function loadLeaderboard(){');
console.log('=== loadLeaderboard fetch ===');
var chunk=js.slice(mainLb,mainLb+500);
console.log(chunk);

// Check openSnapChatFull exists
console.log('\nopenSnapChatFull:', js.includes('function openSnapChatFull')? 'OK' : 'MISSING');

// Verify snap-cam-btn opens chat, not modal
var camBtn=js.indexOf('snap-cam-btn');
console.log('\n=== snap-cam-btn ===');
console.log(js.slice(camBtn,camBtn+150));

// Check closeDM snap panel restoration 
var closeDM=js.indexOf('function closeDM(){');
console.log('\n=== closeDM ===');
console.log(js.slice(closeDM,closeDM+500));

// Check #3: orbit mem-friends-list hidden, renderMemFriends used for search only
var memFrList=js.indexOf('function renderMemFriends');
console.log('\n=== renderMemFriends ===');
console.log(js.slice(memFrList,memFrList+400));
