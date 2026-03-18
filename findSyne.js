var fs=require('fs');
var html=fs.readFileSync('frontend/design-demo.html','utf8');
var idx=html.indexOf('Syne');
console.log('Remaining Syne at idx:',idx);
console.log(html.slice(idx-50,idx+80));
