var js=require('fs').readFileSync('frontend/app.js','utf8');
var html=require('fs').readFileSync('frontend/index.html','utf8');
var css=require('fs').readFileSync('frontend/styles.css','utf8');

// Check if openSnapChatFull exists
var idx=js.indexOf('async function openSnapChatFull');
console.log('openSnapChatFull at idx:', idx);
if(idx===-1){
  // Maybe it's defined differently
  var idx2=js.indexOf('function openSnapChatFull');
  console.log('  (without async):', idx2);
}

// Check loadMemFriends - does it call renderOrbitFriends?
var lmf=js.indexOf('async function loadMemFriends');
console.log('\n=== loadMemFriends ===');
console.log(js.slice(lmf,lmf+350));

// Check lbox-card bg color in CSS
var lbCardLast=css.lastIndexOf('.lbox-card {');
console.log('\n=== lbox-card bg ===');
console.log(css.slice(lbCardLast,lbCardLast+200));

// Check lbox-top-bar structure - should have CLOSE btn left, DATE right
var lboxTopHtml=html.indexOf('lbox-top-bar');
console.log('\n=== lbox-top-bar HTML ===');
console.log(html.slice(lboxTopHtml,lboxTopHtml+500));

// Check lbox-img-wrap CSS - should center image
var imgWrapCss=css.lastIndexOf('.lbox-img-wrap {');
console.log('\n=== lbox-img-wrap CSS ===');
console.log(css.slice(imgWrapCss,imgWrapCss+200));

// Check mem-friends-list - hidden by default in CSS or HTML?
var memListHtml=html.indexOf('mem-friends-list');
console.log('\n=== mem-friends-list in HTML ===');
console.log(html.slice(memListHtml-10,memListHtml+100));
