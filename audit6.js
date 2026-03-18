var fs=require('fs');
var js=fs.readFileSync('frontend/app.js','utf8');
var html=fs.readFileSync('frontend/index.html','utf8');
var css=fs.readFileSync('frontend/styles.css','utf8');

// Check profile HTML - profile-actions-below structure
var i=html.indexOf('profile-actions-below');
console.log('=== profile-actions-below HTML ===');
console.log(html.slice(i,i+500));

// Check orbit-avatar CSS (should use --orbit-angle + translateX)
var oc=css.lastIndexOf('.orbit-avatar {');
console.log('\n=== orbit-avatar CSS ===');
console.log(css.slice(oc,oc+400));

// Check openSnapChatFull back button behavior
var i2=js.indexOf('async function openSnapChatFull');
console.log('\n=== openSnapChatFull start ===');
console.log(js.slice(i2,i2+200));

// Check if closeMemoryThread restores messages
var i3=js.indexOf('function closeMemoryThread(){');
console.log('\n=== closeMemoryThread ===');
console.log(js.slice(i3,i3+400));
