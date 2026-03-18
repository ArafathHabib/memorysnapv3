var js=require('fs').readFileSync('frontend/app.js','utf8');
var idx=js.indexOf('async function doSearch');
console.log('doSearch at line:',js.slice(0,idx).split('\n').length);
console.log(js.slice(idx,idx+300));
