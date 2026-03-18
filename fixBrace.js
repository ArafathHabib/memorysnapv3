const fs=require('fs');
let js=fs.readFileSync('frontend/app.js','utf8');
// Remove the extra lone } on line ~877
// Find the pattern: two consecutive closing braces with blank line
js=js.replace(/  \}\n\}\n\n\/\/ ── COMMENT MODAL/,'  }\n}\n\n// ── COMMENT MODAL');
fs.writeFileSync('frontend/app.js',js,'utf8');
console.log('fixed');
