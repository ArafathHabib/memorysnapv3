var fs=require('fs');
var js=fs.readFileSync('frontend/app.js','utf8');
var html=fs.readFileSync('frontend/index.html','utf8');

// Check 1: orbit container HTML
var orbitHtml=html.indexOf('orbit-container');
console.log('=== orbit HTML ===');
console.log(html.slice(orbitHtml,orbitHtml+800));

// Check 1: renderOrbitFriends
var i=js.indexOf('function renderOrbitFriends');
console.log('\n=== renderOrbitFriends ===');
console.log(js.slice(i,i+600));

// Check 2: openSnapChatFull close / back
var i2=js.indexOf('function closeDM');
console.log('\n=== closeDM ===');
console.log(js.slice(i2,i2+400));

// Check 2: TAB_ACTIONS messages
var i3=js.indexOf('messages:()=>{');
console.log('\n=== TAB_ACTIONS messages ===');
console.log(js.slice(i3,i3+500));

// Check 3: renderProfile love button section
var i4=js.indexOf('profile-love-btn');
console.log('\n=== love-btn in renderProfile ===');
console.log(js.slice(i4,i4+400));
